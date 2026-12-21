process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let mongod;
let token;
let projectId;
let issueId;

const auth = (t = token) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  if (process.env.TEST_MONGO_URI) {
    // Use a local MongoDB (a separate test database) instead of downloading one
    await mongoose.connect(process.env.TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
});

afterAll(async () => {
  if (process.env.TEST_MONGO_URI) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('Auth', () => {
  const user = { name: 'Sakshi Patil', email: 'Sakshi@Example.com', password: 'Secret123' };

  test('registers a user, lowercases email and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('sakshi@example.com');
    expect(res.body.user.password).toBeUndefined();
    token = res.body.token;
  });

  test('rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });

  test('rejects weak password with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Bob', email: 'b@b.com', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('password');
  });

  test('logs in with correct credentials and rejects wrong ones', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'sakshi@example.com', password: 'Secret123' });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'sakshi@example.com', password: 'nope1234' });
    expect(bad.status).toBe(401);
  });

  test('protected routes require a valid token', async () => {
    expect((await request(app).get('/api/projects')).status).toBe(401);
    expect((await request(app).get('/api/projects').set(auth('garbage'))).status).toBe(401);
  });
});

describe('Projects & issues', () => {
  test('creates a project and uppercases the key', async () => {
    const res = await request(app).post('/api/projects').set(auth()).send({ name: 'Web App', key: 'web' });
    expect(res.status).toBe(201);
    expect(res.body.project.key).toBe('WEB');
    projectId = res.body.project._id;
  });

  test('rejects an invalid project key', async () => {
    const res = await request(app).post('/api/projects').set(auth()).send({ name: 'X Project', key: '12' });
    expect(res.status).toBe(400);
  });

  test('creates issues with sequential keys', async () => {
    const a = await request(app).post(`/api/projects/${projectId}/issues`).set(auth())
      .send({ title: 'Fix login bug', type: 'bug', priority: 'high', labels: ['auth'] });
    const b = await request(app).post(`/api/projects/${projectId}/issues`).set(auth())
      .send({ title: 'Add search', type: 'feature', dueDate: '2020-01-01' });
    expect(a.status).toBe(201);
    expect(a.body.issue.key).toBe('WEB-1');
    expect(b.body.issue.key).toBe('WEB-2');
    issueId = a.body.issue._id;
  });

  test('validates issue input', async () => {
    const res = await request(app).post(`/api/projects/${projectId}/issues`).set(auth())
      .send({ title: 'ab', priority: 'urgent' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['title', 'priority']));
  });

  test('filters and searches issues', async () => {
    const bugs = await request(app).get(`/api/projects/${projectId}/issues?type=bug`).set(auth());
    expect(bugs.body.issues).toHaveLength(1);
    const search = await request(app).get(`/api/projects/${projectId}/issues?q=SEARCH`).set(auth());
    expect(search.body.issues).toHaveLength(1);
    expect(search.body.issues[0].title).toBe('Add search');
  });

  test('updates issue status (what drag-and-drop does)', async () => {
    const res = await request(app).patch(`/api/issues/${issueId}`).set(auth()).send({ status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.issue.status).toBe('in_progress');
  });
  test('saves an assignee and rejects one over 50 characters', async () => {
  const ok = await request(app).patch(`/api/issues/${issueId}`).set(auth()).send({ assignee: 'Sakshi' });
  expect(ok.status).toBe(200);
  expect(ok.body.issue.assignee).toBe('Sakshi');
  const bad = await request(app).patch(`/api/issues/${issueId}`).set(auth()).send({ assignee: 'x'.repeat(51) });
  expect(bad.status).toBe(400);
});

  test('adds and deletes a comment', async () => {
    const add = await request(app).post(`/api/issues/${issueId}/comments`).set(auth()).send({ text: 'Looking into it' });
    expect(add.status).toBe(201);
    const commentId = add.body.issue.comments[0]._id;
    const del = await request(app).delete(`/api/issues/${issueId}/comments/${commentId}`).set(auth());
    expect(del.body.issue.comments).toHaveLength(0);
  });

  test('returns dashboard stats including overdue count', async () => {
    const res = await request(app).get(`/api/projects/${projectId}/stats`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.overdue).toBe(1);
    expect(res.body.byStatus.in_progress).toBe(1);
  });

  test("another user cannot see or change someone else's data", async () => {
    const other = await request(app).post('/api/auth/register')
      .send({ name: 'Other User', email: 'other@example.com', password: 'Secret123' });
    const t = other.body.token;
    expect((await request(app).get(`/api/projects/${projectId}`).set(auth(t))).status).toBe(404);
    expect((await request(app).patch(`/api/issues/${issueId}`).set(auth(t)).send({ title: 'Hacked' })).status).toBe(404);
    expect((await request(app).get('/api/projects').set(auth(t))).body.projects).toHaveLength(0);
  });

  test('invalid ids return 400 and unknown routes 404', async () => {
    expect((await request(app).get('/api/projects/not-an-id').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/nothing')).status).toBe(404);
  });

  test('deleting a project removes its issues', async () => {
    const del = await request(app).delete(`/api/projects/${projectId}`).set(auth());
    expect(del.status).toBe(204);
    expect(await mongoose.model('Issue').countDocuments({ project: projectId })).toBe(0);
  });
});
