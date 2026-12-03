export const CMS_DATABASE_NAME = 'praveenj_mainadmin';

const REQUIRED_DATABASE_SETTINGS = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];

export const getCmsDatabaseConfig = (env = process.env) => {
  const missingSettings = REQUIRED_DATABASE_SETTINGS.filter((key) =>
    typeof env[key] !== 'string' || env[key].trim() === ''
  );
  if (missingSettings.length > 0) {
    throw new Error(`Database mode requires these environment settings: ${missingSettings.join(', ')}.`);
  }

  const host = env.DB_HOST.trim();
  const user = env.DB_USER.trim();
  const database = env.DB_NAME.trim();
  const port = Number(env.DB_PORT || 3306);

  if (database !== CMS_DATABASE_NAME) {
    throw new Error(`Database mode is restricted to DB_NAME=${CMS_DATABASE_NAME}.`);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535.');
  }
  if (env.VERCEL === '1' && ['localhost', '127.0.0.1', '::1'].includes(host.toLowerCase())) {
    throw new Error('DB_HOST must be the reachable cPanel MySQL host when running on Vercel; localhost is not valid.');
  }

  return {
    host,
    port,
    user,
    password: env.DB_PASSWORD,
    database
  };
};
