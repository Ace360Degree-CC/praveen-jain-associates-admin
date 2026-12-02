import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { getJwtSecret, isProductionJwtSecret } from '../src/auth/tokenConfig.js';
import { isValidEmail, isValidNewPassword, normalizeEmail } from '../src/auth/passwordPolicy.js';
import { createMockAuthStore } from '../src/mock/mockAuthStore.js';
import {
  getJwtSecret as getClientJwtSecret,
  isProductionJwtSecret as isClientProductionJwtSecret
} from '../../client/server/src/auth/tokenConfig.js';

test('password policy enforces secure new-password bounds and normalizes email', () => {
  assert.equal(isValidNewPassword('short'), false);
  assert.equal(isValidNewPassword('valid-test-pass-2026'), true);
  assert.equal(isValidNewPassword('😀'.repeat(19)), false);
  assert.equal(isValidEmail(' ADMIN@EXAMPLE.COM '), false);
  assert.equal(isValidEmail(normalizeEmail(' ADMIN@EXAMPLE.COM ')), true);
});

test('production JWT configuration rejects placeholders and known weak defaults', () => {
  assert.equal(isProductionJwtSecret('replace-this-with-a-random-secret'), false);
  assert.equal(isProductionJwtSecret('pjaa_cms_secret_jwt_key_2026_super_secure'), false);
  assert.equal(isProductionJwtSecret('unique-random-test-secret-of-at-least-32-bytes'), true);
  assert.equal(isClientProductionJwtSecret('pjaa_cms_secret_jwt_key_2026_super_secure'), false);
  assert.equal(isClientProductionJwtSecret('unique-random-test-secret-of-at-least-32-bytes'), true);
});

test('both API deployments fail closed when production JWT secrets are missing or weak', () => {
  const envKeys = ['NODE_ENV', 'VERCEL', 'JWT_SECRET', 'CMS_MOCK_MODE', 'CMS_MOCK_JWT_SECRET'];
  const oldEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  process.env.NODE_ENV = 'production';
  delete process.env.VERCEL;
  delete process.env.CMS_MOCK_MODE;
  delete process.env.CMS_MOCK_JWT_SECRET;

  try {
    delete process.env.JWT_SECRET;
    assert.throws(() => getJwtSecret(), /JWT_SECRET must be configured/);
    assert.throws(() => getClientJwtSecret(), /JWT_SECRET must be configured/);

    process.env.JWT_SECRET = 'pjaa_cms_secret_jwt_key_2026_super_secure';
    assert.throws(() => getJwtSecret(), /unique, non-placeholder/);
    assert.throws(() => getClientJwtSecret(), /unique, non-placeholder/);

    process.env.JWT_SECRET = 'unique-random-test-secret-of-at-least-32-bytes';
    assert.equal(getJwtSecret(), process.env.JWT_SECRET);
    assert.equal(getClientJwtSecret(), process.env.JWT_SECRET);
  } finally {
    for (const key of envKeys) {
      if (oldEnv[key] === undefined) delete process.env[key];
      else process.env[key] = oldEnv[key];
    }
  }
});

test('mock profile password changes persist as a restricted bcrypt hash', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'pjaa-mock-auth-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dataFilePath = join(directory, 'mock-admin-auth.json');
  const oldPassword = 'temporary-mock-test-password-2026';
  const newPassword = 'new-temporary-mock-test-password-2026';
  const store = createMockAuthStore({
    dataFilePath,
    email: 'admin@example.com',
    password: oldPassword
  });

  assert.equal((await store.authenticate(' ADMIN@example.com ', oldPassword)).name, 'Local CMS Admin');
  assert.equal(await store.authenticate('admin@example.com', 'incorrect-password'), null);
  await store.updateAccount({
    name: 'Updated Local Admin',
    email: 'updated@example.com',
    newPassword
  });

  const saved = await readFile(dataFilePath, 'utf8');
  assert.equal(saved.includes(oldPassword), false);
  assert.equal(saved.includes(newPassword), false);
  assert.match(saved, /"password_hash": "\$2[aby]\$/);
  assert.equal((await stat(dataFilePath)).mode & 0o777, 0o600);

  const restartedStore = createMockAuthStore({
    dataFilePath,
    email: 'admin@example.com',
    password: oldPassword
  });
  assert.equal(await restartedStore.authenticate('admin@example.com', oldPassword), null);
  assert.deepEqual(
    await restartedStore.authenticate('UPDATED@example.com', newPassword),
    {
      id: 'local-admin',
      name: 'Updated Local Admin',
      email: 'updated@example.com',
      role: 'superadmin',
      mockMode: true
    }
  );
});
