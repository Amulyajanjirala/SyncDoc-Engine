const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-only-secret-with-enough-length';
process.env.FRONTEND_URL = 'http://localhost:5173';

const app = require('../app');

let mongo;
let server;
let baseUrl;
let token;
let documentId;

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (token && options.auth !== false) headers.authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await mongoose.disconnect();
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongo) await mongo.stop();
});

test('health endpoint', async () => {
  const response = await request('/api/health', { auth: false });
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('registration validation and registration', async () => {
  const invalid = await request('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { username: 'Test', email: 'bad', password: 'short' },
  });
  assert.equal(invalid.status, 400);

  const registered = await request('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { username: 'Test User', email: 'test@example.com', password: 'password123' },
  });
  assert.equal(registered.status, 201);
  assert.ok(registered.body.token);
  token = registered.body.token;

  const duplicate = await request('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: { username: 'Test User', email: 'test@example.com', password: 'password123' },
  });
  assert.equal(duplicate.status, 409);
});

test('login and invalid login', async () => {
  const loggedIn = await request('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'test@example.com', password: 'password123' },
  });
  assert.equal(loggedIn.status, 200);
  token = loggedIn.body.token;

  const invalid = await request('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'test@example.com', password: 'wrong-password' },
  });
  assert.equal(invalid.status, 401);
});

test('authenticated user endpoint', async () => {
  const response = await request('/api/auth/me');
  assert.equal(response.status, 200);
  assert.equal(response.body.email, 'test@example.com');

  const unauthorized = await request('/api/auth/me', { auth: false });
  assert.equal(unauthorized.status, 401);
});

test('document create, list, retrieve, update, and delete', async () => {
  const created = await request('/api/documents', {
    method: 'POST',
    body: { title: 'Test document', content: '<p>Hello</p>' },
  });
  assert.equal(created.status, 201);
  documentId = created.body._id;

  const listed = await request('/api/documents');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.length, 1);

  const retrieved = await request(`/api/documents/${documentId}`);
  assert.equal(retrieved.status, 200);
  assert.equal(retrieved.body.title, 'Test document');

  const updated = await request(`/api/documents/${documentId}`, {
    method: 'PUT',
    body: { title: 'Updated document', content: '<h1>Updated</h1>' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.title, 'Updated document');

  const deleted = await request(`/api/documents/${documentId}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);

  const missing = await request(`/api/documents/${documentId}`);
  assert.equal(missing.status, 404);
});

test('AI proxy rejects a request when NVIDIA is not configured', async () => {
  if (process.env.NVIDIA_API_KEY) return;
  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      action: 'question',
      message: 'What is this document about?',
      documentText: 'SyncDoc is a collaborative editor.',
    },
  });
  assert.equal(response.status, 503);
  assert.equal(response.body.success, false);
});
