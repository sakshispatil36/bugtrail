// Creates a demo account with a sample project: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Issue = require('./models/Issue');

const day = 24 * 60 * 60 * 1000;
const sample = [
  ['Login fails on Safari after token refresh', 'bug', 'critical', 'in_progress', ['auth', 'frontend'], -1],
  ['Add dark mode toggle to settings', 'feature', 'low', 'todo', ['ui'], 10],
  ['Pipeline: cache npm dependencies in CI', 'task', 'medium', 'in_review', ['devops', 'ci'], 3],
  ['Memory leak in websocket reconnect handler', 'bug', 'high', 'todo', ['backend', 'performance'], 2],
  ['Write onboarding docs for new interns', 'task', 'low', 'done', ['docs'], null],
  ['Export issues to CSV', 'feature', 'medium', 'todo', ['export'], 14],
  ['Rate-limit public API endpoints', 'task', 'high', 'done', ['security'], null],
  ['Dashboard chart overlaps on small screens', 'bug', 'medium', 'in_review', ['ui'], -3],
];

(async () => {
  await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bugtrail');
  await User.deleteOne({ email: 'demo@bugtrail.dev' });
  const user = await User.create({ name: 'Demo User', email: 'demo@bugtrail.dev', password: 'Demo@1234' });
  const project = await Project.create({
    name: 'Cloud Platform', key: 'CLD', description: 'Core services and CI/CD pipelines', owner: user._id,
  });
  let n = 0;
  for (const [title, type, priority, status, labels, due] of sample) {
    n += 1;
    await Issue.create({
      project: project._id, number: n, title, type, priority, status, labels,
      dueDate: due === null ? null : new Date(Date.now() + due * day),
      description: 'Sample issue created by the seed script.',
      reporter: user._id,
    });
  }
  await Project.findByIdAndUpdate(project._id, { issueCounter: n });
  console.log('Seeded. Login with demo@bugtrail.dev / Demo@1234');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
