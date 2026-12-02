import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { open, mkdir, readFile, rename, unlink } from 'node:fs/promises';
import { dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_DATA_FILE = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../local-data/mock-admin-auth.json'
);

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const normalizedEmail = (email) => typeof email === 'string' ? email.trim().toLowerCase() : '';

export const createMockAuthStore = ({
  dataFilePath = process.env.CMS_MOCK_AUTH_FILE || DEFAULT_DATA_FILE,
  email = process.env.CMS_MOCK_ADMIN_EMAIL,
  password = process.env.CMS_MOCK_ADMIN_PASSWORD
} = {}) => {
  let writeQueue = Promise.resolve();

  const serializeWrite = (operation) => {
    const result = writeQueue.then(operation);
    writeQueue = result.then(() => undefined, () => undefined);
    return result;
  };

  const readStoredAccount = async () => {
    let raw;
    try {
      raw = await readFile(dataFilePath, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }

    let account;
    try {
      account = JSON.parse(raw);
    } catch {
      throw new Error('Local mock Admin account data is not valid JSON.');
    }
    if (!isRecord(account) ||
      account.id !== 'local-admin' ||
      typeof account.name !== 'string' ||
      typeof account.email !== 'string' ||
      account.role !== 'superadmin' ||
      typeof account.password_hash !== 'string' ||
      !account.password_hash.startsWith('$2')) {
      throw new Error('Local mock Admin account data is invalid.');
    }
    return account;
  };

  const getAccount = async () => {
    const stored = await readStoredAccount();
    if (stored) {
      return {
        id: stored.id,
        name: stored.name,
        email: normalizedEmail(stored.email),
        role: stored.role,
        passwordHash: stored.password_hash
      };
    }
    return {
      id: 'local-admin',
      name: 'Local CMS Admin',
      email: normalizedEmail(email),
      role: 'superadmin',
      passwordHash: null
    };
  };

  const writeAccount = async (account) => {
    const directory = dirname(dataFilePath);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const tempPath = resolve(directory, `.${basename(dataFilePath)}.${process.pid}.${randomBytes(8).toString('hex')}.tmp`);
    let file;
    try {
      file = await open(tempPath, 'wx', 0o600);
      await file.writeFile(`${JSON.stringify(account, null, 2)}\n`, 'utf8');
      await file.sync();
      await file.close();
      file = undefined;
      await rename(tempPath, dataFilePath);
    } catch (error) {
      if (file) await file.close();
      try {
        await unlink(tempPath);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') throw cleanupError;
      }
      throw error;
    }
  };

  const authenticate = async (candidateEmail, candidatePassword) => {
    if (typeof candidatePassword !== 'string') return null;
    const account = await getAccount();
    if (account.email !== normalizedEmail(candidateEmail)) return null;

    const passwordMatches = account.passwordHash
      ? await bcrypt.compare(candidatePassword, account.passwordHash)
      : candidatePassword === password;
    if (!passwordMatches) return null;

    return {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      mockMode: true
    };
  };

  const updateAccount = (profile) => serializeWrite(async () => {
    const current = await getAccount();
    const passwordHash = profile.newPassword === undefined
      ? current.passwordHash || await bcrypt.hash(password, 12)
      : await bcrypt.hash(profile.newPassword, 12);
    const account = {
      id: 'local-admin',
      name: profile.name,
      email: normalizedEmail(profile.email),
      role: 'superadmin',
      password_hash: passwordHash
    };
    await writeAccount(account);
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      mockMode: true
    };
  });

  return { authenticate, updateAccount };
};

export const mockAuthStore = createMockAuthStore();
