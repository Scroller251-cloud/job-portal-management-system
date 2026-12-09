// quick check of every endpoint, run with: npm test
const fs = require('fs');
const path = require('path');
const dbFile = path.join(__dirname, 'data.json');
if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);

const app = require('./server');
const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const call = async (method, url, body) => {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: r.status, body: await r.json() };
  };
  let failed = 0;
  const check = (name, cond) => { console.log((cond ? 'PASS ' : 'FAIL ') + name); if (!cond) failed++; };

  let r = await call('GET', '/jobs');
  check('list jobs', r.status === 200 && r.body.length === 4);

  r = await call('GET', '/jobs/search?location=pune');
  check('search by location', r.body.length === 2);

  r = await call('GET', '/jobs/search?title=analyst&location=pune');
  check('search by title + location', r.body.length === 1 && r.body[0].id === 4);

  r = await call('POST', '/jobs/1/apply', { name: 'Sujal', email: 'sujal@example.com', resume: 'link' });
  check('apply', r.status === 201);
  const appId = r.body.id;

  r = await call('POST', '/jobs/1/apply', { name: 'Sujal', email: 'sujal@example.com' });
  check('duplicate apply blocked', r.status === 409);

  r = await call('POST', '/jobs/99/apply', { name: 'A', email: 'a@b.com' });
  check('apply to missing job', r.status === 404);

  r = await call('GET', '/applications?email=sujal@example.com');
  check('list my applications', r.body.length === 1 && r.body[0].jobTitle === 'Backend Developer');

  r = await call('DELETE', '/applications/' + appId);
  check('delete application', r.status === 200);

  r = await call('DELETE', '/applications/' + appId);
  check('delete again gives 404', r.status === 404);

  server.close();
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
  process.exit(failed ? 1 : 0);
});
