const KNOWN_WEAK_SECRETS = new Set([
  'pjaa_cms_secret_jwt_key_2026_super_secure',
  'pjaa_cms_secret_jwt_key_2026_change_in_production'
]);

export const isProductionJwtSecret = (secret) =>
  typeof secret === 'string' &&
  Buffer.byteLength(secret, 'utf8') >= 32 &&
  new Set(secret).size >= 12 &&
  !KNOWN_WEAK_SECRETS.has(secret) &&
  !/(change.?me|replace.?this|placeholder|example)/i.test(secret);

export const getJwtSecret = () => {
  if (process.env.CMS_MOCK_MODE === 'true') {
    return process.env.CMS_MOCK_JWT_SECRET;
  }
  if (process.env.JWT_SECRET) {
    if ((process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') &&
      !isProductionJwtSecret(process.env.JWT_SECRET)) {
      throw new Error('Production JWT_SECRET must be unique, non-placeholder, and at least 32 bytes long.');
    }
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
    return 'pjaa-cms-development-only-secret-not-for-production';
  }
  throw new Error('JWT_SECRET must be configured for production.');
};
