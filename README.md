# To-Do List API

Node.js + Express REST API with a simple web page.

## Run
1. Install Node.js 18 or newer
2. `npm install`
3. `npm start`, then open http://localhost:3000
4. `npm test` runs the tests

## Endpoints
| Method | URL | Use | Codes |
|---|---|---|---|
| POST | /tasks | create | 201, 400 |
| GET | /tasks?status=&search= | list and filter | 200, 400 |
| GET | /tasks/:id | view one | 200, 404 |
| PATCH | /tasks/:id | change title or status | 200, 400, 404 |
| DELETE | /tasks/:id | delete | 200, 404 |

Tasks also have `priority` (low, medium, high; default medium) and `dueDate` (YYYY-MM-DD or null). Both work with POST and PATCH.

## Files
- server.js: starts the server
- app.js: routes, validation, error handling
- store.js: task data, saved to tasks.json
- public/index.html: web page that calls the API
- postman_collection.json: import into Postman

## Viva questions
- **What is REST?** A style where resources have URLs and HTTP methods act on them.
- **PUT vs PATCH?** PUT replaces the whole resource; PATCH changes part of it.
- **What is middleware?** A function that runs between the request and the response, like express.json().
- **Why 201?** It means something new was created.
- **400 vs 404?** 400 is bad input; 404 is something that doesn't exist.
- **Where is data stored?** In an array, copied to a JSON file.
- **Limitations?** No login, and a file is not suited to many users. A database would be the next step.
