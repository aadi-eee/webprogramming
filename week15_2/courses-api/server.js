const path = require('path');
const express = require('express');

const app = express();

// 1. CORS + Private Network Access headers so file:// or GitHub Pages can call localhost:3000
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// 2. Request logger middleware (calls next() so requests continue!)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// 3. Body parser MUST come before routes that read req.body
app.use(express.json());

// Initial seed data for Gachon University courses
const INITIAL_COURSES = [
  { code: 'CS101', name: 'Introduction to Computer Science', credits: 3, dept: 'CS', instructor: 'Dr. Toshpulatov' },
  { code: 'CS201', name: 'Data Structures', credits: 3, dept: 'CS', instructor: 'Dr. Kim' },
  { code: 'CS305', name: 'Web Programming', credits: 3, dept: 'CS', instructor: 'Dr. Toshpulatov' },
  { code: 'MA101', name: 'Calculus I', credits: 3, dept: 'MATH', instructor: 'Dr. Park' },
];

let courses = INITIAL_COURSES.map((c) => ({ ...c }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'gachon-courses-api', count: courses.length });
});

// Reset demo data back to the initial list
app.post('/api/courses/reset', (req, res) => {
  courses = INITIAL_COURSES.map((c) => ({ ...c }));
  res.json({ message: 'Courses reset to defaults', courses });
});

// 1. GET /api/courses (optional ?dept=CS filter)
app.get('/api/courses', (req, res) => {
  const { dept } = req.query;
  if (dept) {
    const filtered = courses.filter(
      (c) => c.dept && c.dept.toLowerCase() === String(dept).trim().toLowerCase()
    );
    return res.json(filtered);
  }
  res.json(courses);
});

// 2. GET /api/courses/:code
app.get('/api/courses/:code', (req, res) => {
  const course = courses.find((c) => c.code.toLowerCase() === req.params.code.toLowerCase());
  if (!course) {
    return res.status(404).json({ error: `Course ${req.params.code} not found` });
  }
  res.json(course);
});

// 3. POST /api/courses (code, name, credits required)
app.post('/api/courses', (req, res) => {
  const body = req.body || {};
  const missing = ['code', 'name', 'credits'].filter(
    (field) => body[field] === undefined || body[field] === null || String(body[field]).trim() === ''
  );
  if (missing.length) {
    return res.status(400).json({ error: `Missing required field(s): ${missing.join(', ')}` });
  }

  const credits = Number(body.credits);
  if (!Number.isFinite(credits) || credits <= 0) {
    return res.status(400).json({ error: 'credits must be a positive number' });
  }

  const code = String(body.code).trim().toUpperCase();
  if (courses.some((c) => c.code.toLowerCase() === code.toLowerCase())) {
    return res.status(409).json({ error: `Course ${code} already exists` });
  }

  const course = {
    code,
    name: String(body.name).trim(),
    credits,
    dept: body.dept ? String(body.dept).trim().toUpperCase() : '',
    instructor: body.instructor ? String(body.instructor).trim() : '',
  };
  courses.push(course);
  res.status(201).json(course);
});

// 4. PATCH /api/courses/:code (update fields; code itself cannot be changed)
app.patch('/api/courses/:code', (req, res) => {
  const course = courses.find((c) => c.code.toLowerCase() === req.params.code.toLowerCase());
  if (!course) {
    return res.status(404).json({ error: `Course ${req.params.code} not found` });
  }

  const { code, ...updates } = req.body || {};
  if (updates.name !== undefined && String(updates.name).trim() === '') {
    return res.status(400).json({ error: 'name cannot be empty' });
  }
  if (updates.credits !== undefined) {
    const credits = Number(updates.credits);
    if (!Number.isFinite(credits) || credits <= 0) {
      return res.status(400).json({ error: 'credits must be a positive number' });
    }
    updates.credits = credits;
  }
  if (updates.name !== undefined) updates.name = String(updates.name).trim();
  if (updates.dept !== undefined) updates.dept = String(updates.dept).trim().toUpperCase();
  if (updates.instructor !== undefined) updates.instructor = String(updates.instructor).trim();

  Object.assign(course, updates);
  res.json(course);
});

// 5. DELETE /api/courses/:code
app.delete('/api/courses/:code', (req, res) => {
  const index = courses.findIndex((c) => c.code.toLowerCase() === req.params.code.toLowerCase());
  if (index === -1) {
    return res.status(404).json({ error: `Course ${req.params.code} not found` });
  }
  const [removed] = courses.splice(index, 1);
  res.json({ message: 'Course deleted', course: removed });
});

// Serve the static week15_2 pages when running locally so http://localhost:3000 shows the interactive UI
const webRoot = path.join(__dirname, '..');
app.get('/', (req, res) => {
  res.sendFile(path.join(webRoot, 'courses-api.html'));
});
app.use(express.static(webRoot));

// JSON 404 for unknown /api routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Error-handling middleware (catches malformed JSON bodies or unexpected errors)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Courses API running at http://localhost:${PORT}`);
    console.log(`Interactive UI:      http://localhost:${PORT}/courses-api.html`);
  });
}

module.exports = app;
