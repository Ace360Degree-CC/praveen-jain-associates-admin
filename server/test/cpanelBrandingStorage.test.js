import assert from 'node:assert/strict';
import test from 'node:test';
import { BrandingUploadError, createCpanelBrandingStorage } from '../src/services/cpanelBrandingStorage.js';

const createPngDataUrl = () => {
  const image = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(image);
  return `data:image/png;base64,${image.toString('base64')}`;
};

const completeConfig = {
  CMS_CPANEL_API_URL: 'https://cpanel.example.com:2083',
  CMS_CPANEL_USERNAME: 'cms-user',
  CMS_CPANEL_API_TOKEN: 'test-token',
  CMS_CPANEL_UPLOAD_DIRECTORY: 'public_html/assets/branding',
  CMS_CPANEL_PUBLIC_BASE_URL: 'https://www.example.com/assets/branding'
};

test('cPanel branding upload uses a unique safe name and returns the hosted URL', async () => {
  let uploadedName;
  const upload = createCpanelBrandingStorage({
    env: completeConfig,
    fetchImpl: async (url, options) => {
      assert.equal(url.origin, 'https://cpanel.example.com:2083');
      assert.equal(url.pathname, '/execute/Fileman/upload_files');
      assert.equal(url.searchParams.get('dir'), completeConfig.CMS_CPANEL_UPLOAD_DIRECTORY);
      assert.equal(options.headers.Authorization, 'cpanel cms-user:test-token');
      const file = options.body.get('file-0');
      uploadedName = file.name;
      assert.match(uploadedName, /^branding-[0-9a-f-]+\.png$/);
      assert.equal(file.type, 'image/png');
      return {
        ok: true,
        json: async () => ({
          result: {
            status: 1,
            data: { uploads: [{ file: uploadedName, status: 1 }] }
          }
        })
      };
    }
  });

  const url = await upload({ mimeType: 'image/png', dataUrl: createPngDataUrl() });
  assert.equal(url, `https://www.example.com/assets/branding/${uploadedName}`);
});

test('cPanel branding upload rejects missing storage configuration and spoofed image content', async () => {
  const uploadWithoutConfig = createCpanelBrandingStorage({ env: {} });
  await assert.rejects(
    uploadWithoutConfig({ mimeType: 'image/png', dataUrl: createPngDataUrl() }),
    (error) => error instanceof BrandingUploadError && error.statusCode === 503
  );

  const upload = createCpanelBrandingStorage({ env: completeConfig, fetchImpl: async () => { throw new Error('must not fetch'); } });
  await assert.rejects(
    upload({ mimeType: 'image/png', dataUrl: `data:image/png;base64,${Buffer.alloc(24).toString('base64')}` }),
    (error) => error instanceof BrandingUploadError && error.statusCode === 400
  );
});
