# Doubt Desk

A MERN app where students post academic doubts and teachers answer them. Doubts sent over chat get lost; here each one has an owner, a subject and a status: **Open → Answered → Resolved**.

## Features

- Student registration and login (JWT), with separate student and teacher roles
- Students post doubts, edit or delete them while Open, and resolve them once Answered
- Teachers see all doubts and answer open ones
- Status counts, status and subject filters, title search and pagination
- Server-side validation, ownership checks and login rate limiting
- API integration tests

## Tech stack

- **Frontend:** React, Vite, React Router
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Other:** JSON Web Tokens, bcryptjs, Jest, Supertest

## Architecture

```
React client  --REST + Bearer token-->  Express API  --Mongoose-->  MongoDB

client/src/   api/  context/  components/  pages/
server/src/   routes/  validators/  middleware/  controllers/  models/
```

A request passes through authentication, role check and validation before reaching a controller. The collections are `users` and `doubts`; each doubt stores its single answer inside it.

### API

| Method and path | Who | Purpose |
|---|---|---|
| POST `/api/auth/register`, `/api/auth/login` | Anyone | Create a student account, log in |
| GET `/api/auth/me` | Logged in | Current user |
| GET `/api/doubts`, `/api/doubts/stats`, `/api/doubts/:id` | Logged in | List, counts, detail (students see only their own) |
| POST `/api/doubts` | Student | Post a doubt |
| PATCH, DELETE `/api/doubts/:id` | Owner | Edit or delete while Open |
| POST `/api/doubts/:id/answer` | Teacher | Answer an Open doubt |
| PATCH `/api/doubts/:id/resolve` | Owner | Resolve an Answered doubt |
| GET `/api/health` | Anyone | Server and database status |

## Setup

You need Node.js 22.12 or later and MongoDB running locally.

```bash
git clone https://github.com/mdnaseeransari/Doubt-Desk.git
cd Doubt-Desk/server
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

In `server/.env`, set `JWT_SECRET` (32 characters or more) and the `TEACHER_*` values. Then create the teacher account. Teachers cannot self-register.

```bash
node scripts/seedTeacher.js
```

## Run

```bash
# terminal 1
cd server
npm run dev

# terminal 2
cd client
npm install
npm run dev
```

Open http://localhost:5173.

## Testing

With MongoDB running:

```bash
cd server
npm test
```

7 integration tests cover registration and login, validation, ownership, roles and status transitions. They use a separate `doubt-desk-test` database. The frontend was checked with lint, build and manual testing.

## Screenshots

### Login
![Login](docs/screenshots/01-login.png)

### Student dashboard
![Student dashboard](docs/screenshots/02-student-dashboard.png)

### Ask a doubt
![Ask a doubt](docs/screenshots/03-new-doubt.png)

### Teacher answering
![Teacher answering](docs/screenshots/04-teacher-answer.png)

### Teacher queue
![Teacher queue](docs/screenshots/05-teacher-queue.png)

## Design decisions

| Decision | Reason |
|---|---|
| No admin role; teachers come from a seed script | Less to build and test |
| Edit and delete only while Open | An answered doubt stays intact |
| Registration with a `role` field is rejected | One clear rule, so students cannot become teachers |
| Escaped regex for title search, not a text index | A text index does not match partial words |
| Subject chosen from a fixed list | The subject filter matches exactly |
| Token kept in localStorage | Simple for this scope (see limitations) |

## AI development experience

I used the Code0 (CodeZero) VS Code extension with GitHub Copilot as the provider, mostly in Planned mode, so I could review each plan before any code changed. It was most useful for planning and building one slice at a time. Its output still needed checking: one run wrote no code, and the first test run failed. I also used another AI assistant (Claude) for guidance, code review and debugging.

### 1. Planning the architecture
- **How Code0 helped:** proposed the schemas, REST API, permissions and folder structure.
- **What I verified:** reviewed the plan and had it revised (admin role removed, edit/delete, search and counts added, role rule fixed, search method changed).
- **Outcome:** an agreed plan, built in slices.

### 2. Authentication API
- **How Code0 helped:** built the user model, register/login, JWT middleware and teacher seed script.
- **What I verified:** the first run only installed packages, so I asked again for the code. I then seeded a teacher and logged in as both roles.
- **Outcome:** working role-based login.

### 3. Doubt APIs
- **How Code0 helped:** built the model, validators, routes and conditional status updates, and fixed a Mongoose deprecation warning.
- **What I verified:** Code0 skipped runtime checks, so I ran post, answer, resolve and counts from PowerShell, and confirmed a resolved doubt cannot be deleted.
- **Outcome:** the full workflow works.

### 4. React client
- **How Code0 helped:** built the login and doubt screens, fixed a session bug and removed duplicated code.
- **What I verified:** tried the screens in the browser as student and teacher. Code review had shown that an unreachable server logged users out.
- **Outcome:** the saved token is now removed only on a 401 response.

### 5. API tests
- **How Code0 helped:** wrote the Jest and Supertest suite.
- **What I verified:** all 7 tests first failed with a database connection timeout. The cause was Jest blocking an import used by the MongoDB driver; running Jest with `--experimental-vm-modules` fixed it.
- **Outcome:** 7 of 7 tests pass.

## Known limitations

- A token in localStorage could be stolen if the site had an XSS flaw.
- No password reset; re-running the seed script does not change a teacher's password.
- One answer per doubt, with no reopening, attachments or notifications.
- Title search scans titles, which is fine only at small scale.
- No automated frontend tests.
- Not deployed; runs locally.
