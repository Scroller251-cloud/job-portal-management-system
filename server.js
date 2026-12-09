const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());

const DB_FILE = path.join(__dirname, 'data.json');

// tiny file-based storage so data survives a restart
function load() {
  if (!fs.existsSync(DB_FILE)) {
    const starter = {
      jobs: [
        { id: 1, title: 'Backend Developer', company: 'TechNova', location: 'Pune', salary: 600000, type: 'Full-time' },
        { id: 2, title: 'Data Analyst', company: 'Insightly', location: 'Mumbai', salary: 500000, type: 'Full-time' },
        { id: 3, title: 'Frontend Intern', company: 'PixelWorks', location: 'Remote', salary: 120000, type: 'Internship' },
        { id: 4, title: 'Supply Chain Analyst', company: 'LogiMove', location: 'Pune', salary: 450000, type: 'Full-time' }
      ],
      applications: [],
      nextJobId: 5,
      nextAppId: 1
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(starter, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function save(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// list all jobs
app.get('/jobs', (req, res) => {
  res.json(load().jobs);
});

// search jobs by title / location / company (partial, case-insensitive)
app.get('/jobs/search', (req, res) => {
  const { title, location, company } = req.query;
  if (!title && !location && !company) {
    return res.status(400).json({ error: 'give at least one of title, location, company' });
  }
  const has = (value, q) => !q || value.toLowerCase().includes(q.toLowerCase());
  const result = load().jobs.filter(
    j => has(j.title, title) && has(j.location, location) && has(j.company, company)
  );
  res.json(result);
});

// get one job
app.get('/jobs/:id', (req, res) => {
  const job = load().jobs.find(j => j.id === Number(req.params.id));
  if (!job) return res.status(404).json({ error: 'job not found' });
  res.json(job);
});

// post a new job
app.post('/jobs', (req, res) => {
  const { title, company, location, salary, type } = req.body;
  if (!title || !company || !location) {
    return res.status(400).json({ error: 'title, company and location are required' });
  }
  const db = load();
  const job = { id: db.nextJobId++, title, company, location, salary: salary || null, type: type || 'Full-time' };
  db.jobs.push(job);
  save(db);
  res.status(201).json(job);
});

// apply for a job
app.post('/jobs/:id/apply', (req, res) => {
  const db = load();
  const jobId = Number(req.params.id);
  const job = db.jobs.find(j => j.id === jobId);
  if (!job) return res.status(404).json({ error: 'job not found' });

  const { name, email, resume } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'name and email are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'email looks invalid' });
  }

  const already = db.applications.find(a => a.jobId === jobId && a.email === email.toLowerCase());
  if (already) {
    return res.status(409).json({ error: 'you already applied for this job' });
  }

  const application = {
    id: db.nextAppId++,
    jobId,
    name,
    email: email.toLowerCase(),
    resume: resume || '',
    appliedAt: new Date().toISOString()
  };
  db.applications.push(application);
  save(db);
  res.status(201).json(application);
});

// list applications, optionally only one person's (?email=)
app.get('/applications', (req, res) => {
  const db = load();
  let apps = db.applications;
  if (req.query.email) {
    apps = apps.filter(a => a.email === req.query.email.toLowerCase());
  }
  // attach job title so the output is readable
  res.json(apps.map(a => {
    const job = db.jobs.find(j => j.id === a.jobId);
    return { ...a, jobTitle: job ? job.title : null };
  }));
});

// delete (withdraw) an application
app.delete('/applications/:id', (req, res) => {
  const db = load();
  const index = db.applications.findIndex(a => a.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'application not found' });
  const [removed] = db.applications.splice(index, 1);
  save(db);
  res.json({ message: 'application deleted', application: removed });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Job portal running on http://localhost:${PORT}`));
}
module.exports = app;
