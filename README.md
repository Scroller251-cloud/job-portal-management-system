# Job Portal Management System

Small REST API built with Node.js and Express. Data is kept in `data.json`, which is created on first run.

## Run

    npm install
    npm start        # http://localhost:3000
    npm test         # runs the endpoint checks

## Endpoints

| Method | URL | What it does |
|--------|-----|--------------|
| GET | /jobs | list all jobs |
| GET | /jobs/search?title=&location=&company= | search jobs (partial match) |
| GET | /jobs/:id | one job |
| POST | /jobs | add a job (title, company, location, salary, type) |
| POST | /jobs/:id/apply | apply (name, email, resume) |
| GET | /applications?email= | list applications, optionally for one email |
| DELETE | /applications/:id | delete an application |

## Example

    curl -X POST localhost:3000/jobs/1/apply -H "Content-Type: application/json" \
      -d '{"name":"Sujal","email":"sujal@example.com","resume":"drive-link"}'

One person can apply to a job only once (checked by email).
