const body = (properties) => ({ content: { 'application/json': { schema: { type: 'object', properties } } } });
const text = (example) => ({ type: 'string', example });
const login = body({ username: text('akshansh'), password: text('secret123') });
const task = body({ title: text('Study Express'), priority: text('high'), category: text('study'), dueDate: text('2026-12-31') });
const id = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];
const op = (summary, extra = {}) => ({ summary, responses: { 200: { description: 'OK' } }, ...extra });
const open = { security: [] };

module.exports = {
  openapi: '3.0.0',
  info: { title: 'To-Do List API', version: '2.0.0' },
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
  security: [{ bearer: [] }],
  paths: {
    '/auth/register': { post: op('Register', { ...open, requestBody: login }) },
    '/auth/login': { post: op('Login', { ...open, requestBody: login }) },
    '/tasks': { get: op('All tasks'), post: op('Create task', { requestBody: task }) },
    '/tasks/completed': { delete: op('Clear completed') },
    '/tasks/{id}': {
      get: op('One task', { parameters: id }),
      patch: op('Update task', { parameters: id, requestBody: body({ status: text('done') }) }),
      delete: op('Delete task', { parameters: id }),
    },
  },
};
