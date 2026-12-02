import { randomUUID } from 'node:crypto';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/x-icon', '.ico'],
  ['image/vnd.microsoft.icon', '.ico']
]);

export class BrandingUploadError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

const parseImageDataUrl = ({ dataUrl, mimeType }) => {
  const extension = SUPPORTED_IMAGE_TYPES.get(mimeType);
  if (!extension || typeof dataUrl !== 'string' || dataUrl.length > Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 128) {
    throw new BrandingUploadError(400, 'Choose a PNG, JPEG, WebP, or ICO image no larger than 2 MB.');
  }

  const match = dataUrl.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/i);
  if (!match || match[1].toLowerCase() !== mimeType.toLowerCase()) {
    throw new BrandingUploadError(400, 'The uploaded image data is invalid.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES || buffer.toString('base64') !== match[2]) {
    throw new BrandingUploadError(400, 'Choose an image no larger than 2 MB.');
  }

  const signatures = {
    'image/png': buffer.length >= 24 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/jpeg': buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
    'image/webp': buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP',
    'image/x-icon': buffer.length >= 6 && buffer[0] === 0 && buffer[1] === 0 && buffer[2] === 1 && buffer[3] === 0,
    'image/vnd.microsoft.icon': buffer.length >= 6 && buffer[0] === 0 && buffer[1] === 0 && buffer[2] === 1 && buffer[3] === 0
  };
  if (!signatures[mimeType]) {
    throw new BrandingUploadError(400, 'The file contents do not match a supported image format.');
  }

  return { buffer, extension };
};

const getCpanelConfig = (env) => {
  const apiUrl = env.CMS_CPANEL_API_URL;
  const username = env.CMS_CPANEL_USERNAME;
  const apiToken = env.CMS_CPANEL_API_TOKEN;
  const uploadDirectory = env.CMS_CPANEL_UPLOAD_DIRECTORY;
  const publicBaseUrl = env.CMS_CPANEL_PUBLIC_BASE_URL;

  if (!apiUrl || !username || !apiToken || !uploadDirectory || !publicBaseUrl) {
    throw new BrandingUploadError(503, 'Image uploads are not configured. Enter an image URL or ask an administrator to configure cPanel storage.');
  }

  let apiBase;
  let publicBase;
  try {
    apiBase = new URL(apiUrl);
    publicBase = new URL(publicBaseUrl);
  } catch {
    throw new BrandingUploadError(503, 'cPanel image storage configuration is invalid.');
  }
  if (apiBase.protocol !== 'https:' || apiBase.username || apiBase.password || apiBase.search || apiBase.hash ||
    publicBase.protocol !== 'https:' || publicBase.username || publicBase.password || publicBase.search || publicBase.hash ||
    !/^[A-Za-z0-9._/-]{1,250}$/.test(uploadDirectory) ||
    uploadDirectory.split('/').some((part) => part === '.' || part === '..')) {
    throw new BrandingUploadError(503, 'cPanel image storage configuration is invalid.');
  }

  return { apiBase, username, apiToken, uploadDirectory, publicBase };
};

export const createCpanelBrandingStorage = ({
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) => async ({ dataUrl, mimeType }) => {
  const { buffer, extension } = parseImageDataUrl({ dataUrl, mimeType });
  const { apiBase, username, apiToken, uploadDirectory, publicBase } = getCpanelConfig(env);
  const fileName = `branding-${randomUUID()}${extension}`;
  const uploadUrl = new URL('/execute/Fileman/upload_files', apiBase);
  uploadUrl.searchParams.set('dir', uploadDirectory);
  uploadUrl.searchParams.set('overwrite', '0');
  uploadUrl.searchParams.set('permissions', '0644');

  const form = new FormData();
  form.set('file-0', new Blob([buffer], { type: mimeType }), fileName);
  let response;
  try {
    response = await fetchImpl(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `cpanel ${username}:${apiToken}`
      },
      body: form
    });
  } catch {
    throw new BrandingUploadError(502, 'Could not reach the configured cPanel image storage.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new BrandingUploadError(502, 'cPanel returned an invalid image upload response.');
  }
  const uploadedFile = result?.result?.data?.uploads?.find((upload) => upload.file === fileName);
  if (!response.ok || result?.result?.status !== 1 || uploadedFile?.status !== 1) {
    throw new BrandingUploadError(502, 'cPanel could not store the image. Check the configured upload directory and account permissions.');
  }

  const publicUrl = new URL(`${encodeURIComponent(fileName)}`, `${publicBase.toString().replace(/\/+$/, '')}/`);
  return publicUrl.toString();
};

export const uploadBrandingImage = createCpanelBrandingStorage();
