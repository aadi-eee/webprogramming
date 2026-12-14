const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

const app = express();
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'posts.json');
const SEED_POSTS = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

function readPosts() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED_POSTS, null, 2), 'utf8');
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function writePosts(posts) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2), 'utf8');
}

// 1. CORS + Private Network Access headers so Vite dev server / GitHub Pages / file:// can reach the API
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// 2. Request logger middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// 3. JSON body parser
app.use(express.json({ limit: '50kb' }));

// Health check
app.get('/api/health', (req, res) => {
  const posts = readPosts();
  res.json({ status: 'ok', service: 'enhypen-blog-api', storage: 'posts.json', count: posts.length });
});

// 1. GET /api/posts (supports ?tag=, ?era=, ?q=)
app.get('/api/posts', (req, res) => {
  let posts = readPosts();
  const { tag, era, q } = req.query;

  if (tag && tag !== 'All') {
    const t = String(tag).trim().toLowerCase();
    posts = posts.filter((p) => p.tag && p.tag.toLowerCase() === t);
  }
  if (era && era !== 'All') {
    const e = String(era).trim().toLowerCase();
    posts = posts.filter((p) => p.era && p.era.toLowerCase() === e);
  }
  if (q) {
    const needle = String(q).trim().toLowerCase();
    posts = posts.filter((p) =>
      [p.title, p.summary, p.content, p.era, p.tag, p.member, p.author]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(needle))
    );
  }

  res.json(posts);
});

// 2. GET /api/posts/:id
app.get('/api/posts/:id', (req, res) => {
  const posts = readPosts();
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: `Post ${req.params.id} not found` });
  res.json(post);
});

// 3. POST /api/posts
app.post('/api/posts', (req, res) => {
  const body = req.body || {};
  const missing = ['title', 'content'].filter(
    (f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === ''
  );
  if (missing.length) {
    return res.status(400).json({ error: `Missing required field(s): ${missing.join(', ')}` });
  }

  const posts = readPosts();
  const newPost = {
    id: `post-${Date.now()}`,
    title: String(body.title).trim(),
    era: body.era ? String(body.era).trim() : 'ROMANCE : UNTOLD',
    tag: body.tag ? String(body.tag).trim() : 'Fan Notes',
    member: body.member ? String(body.member).trim() : 'All Members',
    author: body.author ? String(body.author).trim() : 'Aaditi',
    createdAt: new Date().toISOString().slice(0, 10),
    mood: body.mood ? String(body.mood).trim() : 'nostalgic',
    coverTone: ['sage', 'espresso', 'cream', 'butter'].includes(body.coverTone) ? body.coverTone : 'sage',
    coverImage: body.coverImage ? String(body.coverImage).trim() : '',
    summary: body.summary
      ? String(body.summary).trim()
      : String(body.content).trim().slice(0, 130) + (String(body.content).trim().length > 130 ? '…' : ''),
    content: String(body.content).trim(),
    likes: 0,
    comments: [],
  };

  posts.unshift(newPost);
  writePosts(posts);
  res.status(201).json(newPost);
});

// 4. PATCH /api/posts/:id
app.patch('/api/posts/:id', (req, res) => {
  const posts = readPosts();
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: `Post ${req.params.id} not found` });

  const { id, createdAt, comments, likes, ...updates } = req.body || {};
  if (updates.title !== undefined && String(updates.title).trim() === '') {
    return res.status(400).json({ error: 'title cannot be empty' });
  }
  if (updates.content !== undefined && String(updates.content).trim() === '') {
    return res.status(400).json({ error: 'content cannot be empty' });
  }

  for (const key of ['title', 'era', 'tag', 'member', 'author', 'mood', 'summary', 'content', 'coverImage']) {
    if (updates[key] !== undefined) post[key] = String(updates[key]).trim();
  }
  if (updates.coverTone && ['sage', 'espresso', 'cream', 'butter'].includes(updates.coverTone)) {
    post.coverTone = updates.coverTone;
  }

  writePosts(posts);
  res.json(post);
});

// 5. DELETE /api/posts/:id
app.delete('/api/posts/:id', (req, res) => {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: `Post ${req.params.id} not found` });

  const [removed] = posts.splice(idx, 1);
  writePosts(posts);
  res.json({ message: 'Post deleted', post: removed });
});

// 6. POST /api/posts/:id/like
app.post('/api/posts/:id/like', (req, res) => {
  const posts = readPosts();
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: `Post ${req.params.id} not found` });

  post.likes = (post.likes || 0) + 1;
  writePosts(posts);
  res.json(post);
});

// 7. POST /api/posts/:id/comments
app.post('/api/posts/:id/comments', (req, res) => {
  const posts = readPosts();
  const post = posts.find((p) => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: `Post ${req.params.id} not found` });

  const { author, text } = req.body || {};
  if (!text || String(text).trim() === '') {
    return res.status(400).json({ error: 'comment text is required' });
  }

  const comment = {
    id: `c-${Date.now()}`,
    author: author && String(author).trim() ? String(author).trim() : 'Anonymous Engene',
    text: String(text).trim(),
    createdAt: new Date().toISOString().slice(0, 10),
  };
  post.comments = Array.isArray(post.comments) ? post.comments : [];
  post.comments.push(comment);
  writePosts(posts);
  res.status(201).json(post);
});

// Reset posts.json back to initial seed
app.post('/api/posts/reset', (req, res) => {
  writePosts(SEED_POSTS);
  res.json({ message: 'Blog reset to starter posts', posts: SEED_POSTS });
});

// Serve built React app if client/dist exists, plus parent week15_2 pages for "Back to Week 15_2"
const distDir = path.join(__dirname, '..', 'client', 'dist');
const weekDir = path.join(__dirname, '..', '..');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use(express.static(weekDir, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// JSON 404 for unknown /api routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`ENHYPEN Blog API running at http://localhost:${PORT}`);
  });
}

module.exports = app;
