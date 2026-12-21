# To-Do List API
Express REST API with login (JWT), MongoDB or local file storage, Swagger docs at /docs and a web page.

## Run
`npm install`, then `npm start`, then open http://localhost:3000. Tests: `npm test`.

## Environment variables (for the live site)
- MONGODB_URI: MongoDB Atlas connection string (without it, data.json is used)
- JWT_SECRET: any long random text (without it, users are logged out on every restart)

## Viva questions
- **How does login work?** The password is hashed with bcrypt. Login returns a signed token (JWT) sent with each request.
- **Why hash passwords?** So the real password is never stored.
- **How are users kept apart?** Every database query includes the user's ID.
- **401 vs 404?** 401 means not logged in; 404 means not found.
- **Why MongoDB?** Data stays even when the server restarts.
