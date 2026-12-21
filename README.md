# BugTrail

**A MERN issue tracker for small engineering teams.** Create projects, log bugs, features and tasks, and move them across a Kanban board with drag and drop. Built for the Frigga Cloud Software Developer Intern assessment.

## The problem it solves

Small teams often track bugs in chat messages and spreadsheets, so nobody knows what is overdue or who is working on what. BugTrail gives them one board per project, with priorities, due dates, labels, comments and a live summary of open and overdue work.

## Features

- Register and log in (JWT authentication, bcrypt password hashing)
- Projects with a short key; issues are numbered automatically (`CLD-1`, `CLD-2`, ...)
- Issues with type (bug / feature / task), priority, status, labels, due date and description
- Kanban board with drag and drop between To do, In progress, In review and Done
- Search by title and filter by priority and type
- Project summary: total, open and overdue issues plus a priority breakdown (MongoDB aggregation)
- Comments on issues (you can delete only your own)
- Validation on client and server, with field-level error messages
- Every user only sees their own projects and issues (ownership checks on every route)
- Optional assignee on every issue, shown on the board card and in the issue dialog

## Technologies

| Layer | Tools |
|---|---|
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express, JWT, bcryptjs, express-validator, helmet, express-rate-limit |
| Frontend | React 18, React Router, Vite, plain CSS |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```
bugtrail/
├── server/
│   └── src/
│       ├── config/        database connection
│       ├── models/        User, Project, Issue (Mongoose schemas)
│       ├── controllers/   business logic (auth, projects, issues)
│       ├── routes/        URL -> controller mapping + validation rules
│       ├── middleware/    auth (JWT), validate, central error handler
│       ├── utils/         AppError, asyncHandler
│       ├── tests/         API integration tests
│       ├── app.js         Express app (used by tests)
│       ├── server.js      starts DB + HTTP server
│       └── seed.js        demo data
└── client/
    └── src/
        ├── pages/         AuthPage, Projects, Board
        ├── components/    Navbar, IssueCard, IssueModal
        ├── context/       AuthContext, ToastContext
        └── api.js         fetch wrapper (adds token, normalises errors)
```

Request flow: React -> `api.js` -> Express route -> validation middleware -> auth middleware -> controller -> Mongoose -> MongoDB. Any thrown error goes to one error handler that returns clean JSON.

### API summary

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Create account / log in |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/projects` | List / create projects |
| GET, PATCH, DELETE | `/api/projects/:id` | One project (delete also removes its issues) |
| GET | `/api/projects/:id/stats` | Dashboard numbers |
| GET, POST | `/api/projects/:projectId/issues` | List (with `status`, `priority`, `type`, `q`) / create issues |
| GET, PATCH, DELETE | `/api/issues/:id` | One issue |
| POST, DELETE | `/api/issues/:id/comments[/:commentId]` | Comments |

## Setup and installation

**You need:** Node.js 18 or newer, and MongoDB (pick one):

1. **MongoDB installed locally** (Community Server), or
2. **Docker:** run `docker compose up -d` in the project root, or
3. **MongoDB Atlas (free):** create a cluster and put its connection string in `server/.env` as `MONGO_URI`.

```bash
# 1. install everything (root, server and client)
npm run install:all

# 2. configure the server (a ready-to-use file already exists; edit if needed)
#    server/.env  ->  PORT, MONGO_URI, JWT_SECRET, CLIENT_URL
#    You can recreate it from server/.env.example

# 3. (optional) load demo data: demo@bugtrail.dev / Demo@1234
npm run seed
```

## Running the application

Run the tests (the default run uses an in-memory MongoDB and downloads a MongoDB binary the first time):

```bash
npm test
```

If the download is slow or blocked, run the tests against a local MongoDB instead (PowerShell). They use a separate `bugtrail_test` database that is cleared before and after the run:

```powershell
$env:TEST_MONGO_URI="mongodb://127.0.0.1:27017/bugtrail_test"
npm test
```

## Testing

17 automated API tests cover: registration, duplicate email, weak password, login, protected routes, project and issue creation, sequential issue keys, validation errors, search and filters, status updates, the assignee field (saved, and rejected above 50 characters), comments, dashboard stats, cross-user access protection, invalid ids and cascade deletion. I also tested the UI manually: sign up, log in, create a project, create and edit issues, drag between columns, filters, comments, assignee, and delete flows.

## Known limitations

-- Projects belong to one owner; there is no team sharing (the assignee is a free-text name, not a linked user)
- Drag and drop moves issues between columns but does not save the order inside a column
- JWT is stored in `localStorage` (simple, but an httpOnly cookie would be safer in production)
- No password reset or email verification
- Drag and drop uses the browser's HTML5 API, so it does not work on touch screens (issues can still be moved with the Edit dialog)

## Screenshots

![Login](docs/login.png)
![Projects](docs/projects.png)
![Board](docs/board.png)
![Issue dialog](docs/issue.png)

## AI development experience

The project scaffold was generated with an AI assistant (Claude). I then ran it, read the code, tested it, and made changes to it. I used the Code0 VS Code extension (OpenRouter free model, "asks first" mode) for the tasks below.

### Tasks where I used Code0

1. **Understanding the authentication flow**
   - Prompt: asked Code0 to explain authentication from the React login form to the protected Express routes.
   - How it helped: it listed the files involved (`AuthPage.jsx`, `AuthContext.jsx`, `api.js`, `middleware/auth.js`, `authController.js`, `User.js`) and described the JWT flow.
   - What I verified: I opened each file and checked the explanation against the code. It was accurate.

2. **Planning a new feature (issue assignee)**
   - Prompt: asked Code0 for a plan to add an optional assignee field (max 50 characters).
   - How it helped: it read the model, validators, controller, card and modal, and wrote a step-by-step plan.
   - What I verified: the first plan said the controller needed no change, but `assignee` was missing from the `EDITABLE` list in `issueController.js`, so the field would have been silently ignored. I asked it to revise the plan, and approved the corrected version.

3. **Plan approval and branch workflow**
   - How it helped: after I approved the plan, Code0 created the branch `code0/add-assignee-to-issue` and split the work into six tasks.
   - What I verified: I reviewed the plan and the task list before approving, and checked that the validation rule belonged inside `issueRules`.

4. **Implementation and verification**
   - What happened: the free-model daily quota ran out before Code0 could edit files, so I made the six planned changes myself (model, validation, `EDITABLE` list, card, modal, test).
   - What I verified: I added a test that saves an assignee and rejects one over 50 characters, ran all 17 tests, and checked create, edit, refresh and the 50-character limit in the browser. I also found the card did not show the assignee until I fixed `IssueCard.jsx`.

### Other debugging (done without Code0)

The test suite timed out because the in-memory MongoDB download was too slow on my connection. I added an optional `TEST_MONGO_URI` setting so tests can run against a local MongoDB test database.