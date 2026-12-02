const BRANDING_URL_KEYS = ['site_logo_url', 'footer_logo_url', 'favicon_url'];
const BRANDING_DIMENSION_LIMITS = {
  header_logo_height: [24, 96],
  header_logo_mobile_height: [20, 80],
  header_logo_scrolled_height: [20, 80],
  header_logo_scrolled_mobile_height: [16, 72],
  header_logo_max_width: [80, 400],
  footer_logo_height: [24, 120],
  footer_logo_mobile_height: [20, 96],
  footer_logo_max_width: [80, 400]
};

export const PUBLIC_BRANDING_SETTING_KEYS = [
  'site_name',
  ...BRANDING_URL_KEYS,
  ...Object.keys(BRANDING_DIMENSION_LIMITS)
];

export class BrandingSettingsValidationError extends Error {}

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const isSafeAssetUrl = (value) => {
  if (value === '') return true;
  if (typeof value !== 'string' || value.length > 2048 || value.startsWith('//') || /[\u0000-\u0020\\]/.test(value)) {
    return false;
  }
  if (value.startsWith('/')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
};

export const normalizeBrandingSettings = (settings) => {
  if (!isRecord(settings)) throw new BrandingSettingsValidationError('Branding settings must be an object.');
  const normalized = {};

  if (Object.hasOwn(settings, 'site_name')) {
    const siteName = typeof settings.site_name === 'string' ? settings.site_name.trim() : '';
    if (!siteName || siteName.length > 120 || /[<>]/.test(siteName) || /[\u0000-\u001f\u007f]/.test(siteName)) {
      throw new BrandingSettingsValidationError('Website name must be plain text from 1 to 120 characters.');
    }
    normalized.site_name = siteName;
  }

  for (const key of BRANDING_URL_KEYS) {
    if (!Object.hasOwn(settings, key)) continue;
    const value = typeof settings[key] === 'string' ? settings[key].trim() : null;
    if (value === null || !isSafeAssetUrl(value)) {
      throw new BrandingSettingsValidationError(`${key} must be an HTTPS URL or a same-site path.`);
    }
    normalized[key] = value;
  }

  for (const [key, [min, max]] of Object.entries(BRANDING_DIMENSION_LIMITS)) {
    if (!Object.hasOwn(settings, key)) continue;
    const raw = settings[key];
    const value = typeof raw === 'number' ? raw : Number(typeof raw === 'string' ? raw.trim() : NaN);
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new BrandingSettingsValidationError(`${key} must be a whole number between ${min} and ${max}.`);
    }
    normalized[key] = String(value);
  }

  return normalized;
};
