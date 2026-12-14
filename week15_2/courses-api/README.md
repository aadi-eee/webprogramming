# Courses REST API (Gachon University)

```bash
npm install
npm start        # http://localhost:3000
```

| Method | Route | What it does |
|---|---|---|
| GET | /api/health | Health check and course count |
| GET | /api/courses | Return all courses (supports `?dept=CS`) |
| GET | /api/courses/:code | Return one course by code (`404` if missing) |
| POST | /api/courses | Create a course (`code`, `name`, `credits` required -> `400` / `409` / `201`) |
| PATCH | /api/courses/:code | Update course fields (`code` cannot change) |
| DELETE | /api/courses/:code | Delete a course (`404` if missing) |
| POST | /api/courses/reset | Restore the initial sample courses |
