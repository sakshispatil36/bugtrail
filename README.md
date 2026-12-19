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

```bash
npm run dev
```

This starts the API on http://localhost:5050 and the React app on http://localhost:5173. Open the second link.

Run the tests (uses an in-memory MongoDB, so your data is not touched; the first run downloads a MongoDB binary):

```bash
npm test
```

## Testing

16 automated API tests cover: registration, duplicate email, weak password, login, protected routes, project and issue creation, sequential issue keys, validation errors, search and filters, status updates, comments, dashboard stats, cross-user access protection, invalid ids and cascade deletion. I also tested the UI manually: sign up, log in, create a project, create and edit issues, drag between columns, filters, comments, delete flows, and an expired token.

## Known limitations

- Projects belong to one owner; there is no team sharing or assignee field yet
- Drag and drop moves issues between columns but does not save the order inside a column
- JWT is stored in `localStorage` (simple, but an httpOnly cookie would be safer in production)
- No password reset or email verification
- Drag and drop uses the browser's HTML5 API, so it does not work on touch screens (issues can still be moved with the Edit dialog)

## Screenshots

> Add your own screenshots here after running the app (login page, projects list, board, issue dialog).
>
> `![Board](docs/board.png)`

## AI development experience: Code0

> **Fill this section in with your real experience.** Write what you actually did in the Code0 VS Code extension. The examples below show the format; replace the text with your own prompts, what Code0 produced, and what you checked yourself.

I used the Code0 VS Code extension as a pair programmer for understanding code, writing first drafts and debugging. I reviewed everything it produced and ran it myself before keeping it.

### Tasks where I used Code0

1. **Understanding / designing the data model**
   - How Code0 helped: _e.g. suggested separating Project and Issue collections and using a counter for issue numbers._
   - What I verified: _e.g. read the Mongoose docs for `$inc`, tested two quick issue creations for unique numbers._
   - Outcome: _e.g. `Project.issueCounter` incremented atomically._
2. **Creating API endpoints and validation**
   - How Code0 helped: _..._
   - What I verified: _e.g. tried invalid input in Postman and the test suite._
   - Outcome: _..._
3. **Building a React component**
   - How Code0 helped: _e.g. first draft of the Kanban board / drag and drop._
   - What I verified: _..._
   - Outcome: _..._
4. **Debugging**
   - How Code0 helped: _..._
   - What I verified: _..._
   - Outcome: _..._
5. **Testing / refactoring**
   - How Code0 helped: _..._
   - What I verified: _..._
   - Outcome: _..._
