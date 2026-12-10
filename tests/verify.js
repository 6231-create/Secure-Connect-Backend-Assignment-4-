require('dotenv').config();

const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { server, io } = require('../server');
const connectDB = require('../config/db');
const User = require('../models/User');
const Note = require('../models/Note');
const appEvents = require('../events/appEvents');

function request(baseUrl, path, { method = 'GET', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(url, { method, headers: reqHeaders }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = raw ? JSON.parse(raw) : null;
        } catch {
          json = raw;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function connectSocketClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const received = [];

    ws.addEventListener('message', (event) => {
      const msg = String(event.data);
      if (msg.startsWith('0')) {
        // Engine.IO open packet -> send Socket.IO connect packet
        ws.send('40');
      } else if (msg === '2') {
        // Engine.IO ping -> pong
        ws.send('3');
      } else if (msg.startsWith('40')) {
        resolve({ ws, received });
      } else if (msg.startsWith('42')) {
        const parsed = JSON.parse(msg.slice(2));
        received.push(parsed);
      }
    });

    ws.addEventListener('error', (err) => reject(err));
  });
}

async function runTests() {
  const firedEvents = [];
  const track = (name) => () => firedEvents.push(name);
  ['user:registered', 'user:loggedIn', 'note:created', 'note:updated', 'note:deleted', 'chat:message'].forEach(
    (evt) => appEvents.on(evt, track(evt))
  );

  await connectDB();
  await User.deleteMany({});
  await Note.deleteMany({});

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}/socket.io/?EIO=4&transport=websocket`;

  try {
    // 1. Blocked without token -> 403 {"message":"No token provided"}
    const noTokenRes = await request(baseUrl, '/api/notes');
    assert.strictEqual(noTokenRes.status, 403);
    assert.deepStrictEqual(noTokenRes.body, { message: 'No token provided' });

    // 2. Signup (matches Fig 1)
    const signupRes = await request(baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { username: 'victor', email: 'victor@example.com', password: 'password123' },
    });
    assert.strictEqual(signupRes.status, 201);
    assert.strictEqual(signupRes.body.message, 'User registered');
    assert.strictEqual(signupRes.body.username, 'victor');
    assert.strictEqual(signupRes.body.email, 'victor@example.com');
    assert.ok(signupRes.body.id);

    // 3. Duplicate signup -> 409
    const dupRes = await request(baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { username: 'victor', email: 'victor@example.com', password: 'password123' },
    });
    assert.strictEqual(dupRes.status, 409);

    // 4. Login -> 200 + Cookie + JWT
    const loginRes = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'victor@example.com', password: 'password123' },
    });
    assert.strictEqual(loginRes.status, 200);
    assert.ok(loginRes.body.token);
    const setCookie = loginRes.headers['set-cookie'];
    assert.ok(Array.isArray(setCookie) && setCookie.some((c) => c.startsWith('token=')));
    const cookieHeader = setCookie[0].split(';')[0];

    // 5. Protected user route & RBAC check (user cannot access admin route)
    const profileRes = await request(baseUrl, '/api/protected/profile', {
      headers: { Cookie: cookieHeader },
    });
    assert.strictEqual(profileRes.status, 200);
    assert.strictEqual(profileRes.body.user.role, 'user');

    const adminBlockedRes = await request(baseUrl, '/api/protected/admin', {
      headers: { Cookie: cookieHeader },
    });
    assert.strictEqual(adminBlockedRes.status, 403);

    // 6. Admin user signup + login + RBAC allow
    await request(baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { username: 'adminUser', email: 'admin@example.com', password: 'password123', role: 'admin' },
    });
    const adminLoginRes = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@example.com', password: 'password123' },
    });
    const adminAuthHeader = { Authorization: `Bearer ${adminLoginRes.body.token}` };
    const adminOkRes = await request(baseUrl, '/api/protected/admin', { headers: adminAuthHeader });
    assert.strictEqual(adminOkRes.status, 200);

    // 7. Notes CRUD (matches Fig 2)
    const note1 = await request(baseUrl, '/api/notes', {
      method: 'POST',
      headers: { Cookie: cookieHeader },
      body: { title: 'My First Note', content: 'This is my first note of web dev -III' },
    });
    assert.strictEqual(note1.status, 201);
    assert.ok(note1.body._id);
    assert.strictEqual(note1.body.owner, signupRes.body.id);

    const note2 = await request(baseUrl, '/api/notes', {
      method: 'POST',
      headers: { Cookie: cookieHeader },
      body: { title: 'My Second Note', content: 'This is my second note of web dev -III' },
    });
    assert.strictEqual(note2.status, 201);

    const listNotes = await request(baseUrl, '/api/notes', {
      headers: { Cookie: cookieHeader },
    });
    assert.strictEqual(listNotes.status, 200);
    assert.strictEqual(listNotes.body.length, 2);

    const updatedNote = await request(baseUrl, `/api/notes/${note1.body._id}`, {
      method: 'PUT',
      headers: { Cookie: cookieHeader },
      body: { title: 'Updated Note' },
    });
    assert.strictEqual(updatedNote.status, 200);
    assert.strictEqual(updatedNote.body.title, 'Updated Note');

    // Second regular user cannot read victor's note
    await request(baseUrl, '/api/auth/signup', {
      method: 'POST',
      body: { username: 'other', email: 'other@example.com', password: 'password123' },
    });
    const otherLogin = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'other@example.com', password: 'password123' },
    });
    const forbiddenNote = await request(baseUrl, `/api/notes/${note1.body._id}`, {
      headers: { Authorization: `Bearer ${otherLogin.body.token}` },
    });
    assert.strictEqual(forbiddenNote.status, 403);

    // Admin can list all notes
    const adminNotes = await request(baseUrl, '/api/notes/admin/all', { headers: adminAuthHeader });
    assert.strictEqual(adminNotes.status, 200);
    assert.strictEqual(adminNotes.body.length, 2);

    // Delete note
    const deleteRes = await request(baseUrl, `/api/notes/${note2.body._id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader },
    });
    assert.strictEqual(deleteRes.status, 200);
    assert.deepStrictEqual(deleteRes.body, { message: 'Note deleted' });

    // 8. Logout
    const logoutRes = await request(baseUrl, '/api/auth/logout', { method: 'POST' });
    assert.strictEqual(logoutRes.status, 200);

    // 9. Socket.IO real-time chat verification
    const client1 = await connectSocketClient(wsUrl);
    const client2 = await connectSocketClient(wsUrl);

    client1.ws.send('42' + JSON.stringify(['joinRoom', 'general']));
    client2.ws.send('42' + JSON.stringify(['joinRoom', 'general']));
    await new Promise((r) => setTimeout(r, 100));

    client1.ws.send(
      '42' +
        JSON.stringify([
          'chatMessage',
          { room: 'general', username: 'Aditi', message: 'Hey team, backend is ready' },
        ])
    );

    await new Promise((r) => setTimeout(r, 150));
    const chatEvent = client2.received.find(
      ([evt, data]) => evt === 'chatMessage' && data.username === 'Aditi'
    );
    assert.ok(chatEvent, 'Client 2 should receive real-time chatMessage from Client 1');
    assert.strictEqual(chatEvent[1].room, 'general');

    client1.ws.close();
    client2.ws.close();

    // 10. Verify EventEmitter fired all expected events
    ['user:registered', 'user:loggedIn', 'note:created', 'note:updated', 'note:deleted', 'chat:message'].forEach(
      (evt) => assert.ok(firedEvents.includes(evt), `Expected EventEmitter event ${evt} to fire`)
    );

    console.log('\n[verify] ALL TESTS PASSED');
  } finally {
    await User.deleteMany({});
    await Note.deleteMany({});
    await mongoose.disconnect();
    io.close();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('[verify] FAILED:', err);
  process.exit(1);
});
