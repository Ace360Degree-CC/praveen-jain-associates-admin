import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';

test('mock profile route requires the current password and persists a hashed password change', async (t) => {
  const tempDir = mkdtempSync(path.join(tmpdir(), 'pjaa-mock-auth-'));
  const envKeys = [
    'CMS_MOCK_MODE',
    'CMS_MOCK_ADMIN_EMAIL',
    'CMS_MOCK_ADMIN_PASSWORD',
    'CMS_MOCK_JWT_SECRET',
    'CMS_MOCK_AUTH_FILE'
  ];
  const oldEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

  process.env.CMS_MOCK_MODE = 'true';
  process.env.CMS_MOCK_ADMIN_EMAIL = 'cms-test@example.com';
  process.env.CMS_MOCK_ADMIN_PASSWORD = 'initial-test-password';
  process.env.CMS_MOCK_JWT_SECRET = 'local-test-secret-with-at-least-32-bytes';
  process.env.CMS_MOCK_AUTH_FILE = path.join(tempDir, 'auth.json');

  const [{ default: api }, { default: bcrypt }] = await Promise.all([
    import('../src/routes/mockApi.js'),
    import('bcryptjs')
  ]);
  const app = express();
  app.use(express.json());
  app.use(api);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    for (const key of envKeys) {
      if (oldEnv[key] === undefined) delete process.env[key];
      else process.env[key] = oldEnv[key];
    }
    rmSync(tempDir, { recursive: true, force: true });
  });

  const login = async (email, password) => fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const initialLogin = await login('cms-test@example.com', 'initial-test-password');
  assert.equal(initialLogin.status, 200);
  const { token } = await initialLogin.json();

  const badCurrentPassword = await fetch(`${baseUrl}/auth/profile`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Updated Admin',
      email: 'updated@example.com',
      current_password: 'incorrect-password',
      new_password: 'A-new-very-strong-password!42'
    })
  });
  assert.equal(badCurrentPassword.status, 401);

  const updatedProfile = await fetch(`${baseUrl}/auth/profile`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Updated Admin',
      email: 'updated@example.com',
      current_password: 'initial-test-password',
      new_password: 'A-new-very-strong-password!42'
    })
  });
  assert.equal(updatedProfile.status, 200);

  const oldPasswordLogin = await login('updated@example.com', 'initial-test-password');
  assert.equal(oldPasswordLogin.status, 401);
  const newPasswordLogin = await login('updated@example.com', 'A-new-very-strong-password!42');
  assert.equal(newPasswordLogin.status, 200);

  const savedAuth = readFileSync(process.env.CMS_MOCK_AUTH_FILE, 'utf8');
  assert.equal(savedAuth.includes('A-new-very-strong-password!42'), false);
  const savedAccount = JSON.parse(savedAuth);
  assert.equal(await bcrypt.compare('A-new-very-strong-password!42', savedAccount.password_hash), true);
});
