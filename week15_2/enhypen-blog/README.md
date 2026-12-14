# ENHYPEN Digital Journal · Capstone Blog

Full-stack **Simple Blog** capstone built with **React + Vite** on the frontend and an **Express REST API + `posts.json` file storage** on the backend, styled as an espresso-and-sage ring-binder scrapbook journal.

## Run Locally

### 1. Install & start the Express API (`localhost:3001`)
```bash
cd server
npm install
npm start
```

### 2. Install & build (or dev-run) the React frontend (`localhost:5173`)
```bash
cd client
npm install
npm run build   # builds client/dist (served automatically by Express at http://localhost:3001)
# or:
npm run dev     # Vite dev server with /api proxy
```

## API Routes (`server/server.js` → `server/data/posts.json`)
| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | API & `posts.json` status |
| GET | `/api/posts` | List posts (`?tag=`, `?era=`, `?q=`) |
| GET | `/api/posts/:id` | Get one post by ID |
| POST | `/api/posts` | Create post & save to `posts.json` |
| PATCH | `/api/posts/:id` | Edit post & save to `posts.json` |
| DELETE | `/api/posts/:id` | Delete post & save to `posts.json` |
| POST | `/api/posts/:id/like` | Increment likes |
| POST | `/api/posts/:id/comments` | Append comment & save to `posts.json` |
| POST | `/api/posts/reset` | Restore starter ENHYPEN entries |
