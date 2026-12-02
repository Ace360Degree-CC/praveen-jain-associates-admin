export const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

export const isValidEmail = (email) =>
  typeof email === 'string' &&
  email.length <= 254 &&
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email);

export const isValidNewPassword = (password) =>
  typeof password === 'string' &&
  Array.from(password).length >= 12 &&
  Buffer.byteLength(password, 'utf8') <= 72 &&
  password.trim().length > 0;
