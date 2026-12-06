import assert from 'node:assert/strict';
import test from 'node:test';
import { getWebsitePageTemplate } from '../src/controllers/pageTemplatesController.js';
import { normalizeHomepage } from '../src/mock/homepageStore.js';

const readTemplate = (slug) => {
  let response = { statusCode: 200 };
  const res = {
    status(statusCode) {
      response = { statusCode };
      return this;
    },
    json(body) {
      response = { ...response, body };
      return response;
    }
  };
  getWebsitePageTemplate({ params: { slug } }, res);
  return response || { statusCode: 200 };
};

test('website templates provide current content for every dedicated CMS page without a database write', () => {
  const expectedBlockCounts = {
    homepage: 9,
    'contact-us': 1,
    'privacy-policy': 1,
    'photos-videos': 1,
    consultation: 1
  };

  for (const [slug, blockCount] of Object.entries(expectedBlockCounts)) {
    const response = readTemplate(slug);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.slug, slug);
    assert.equal(response.body.blocks_json.length, blockCount);
  }

  assert.equal(
    normalizeHomepage({ ...readTemplate('homepage').body, status: 'draft' }).blocks_json.length,
    9
  );
  const gallery = readTemplate('photos-videos').body.blocks_json[0].data.items;
  assert.equal(gallery.length, 4);
  assert.equal(gallery[0].src, '/cms-media/capraveenjain.webp');
  assert.equal(gallery[3].kind, 'video');
});

test('website template endpoint rejects unsupported page slugs', () => {
  const response = readTemplate('unknown-page');
  assert.equal(response.statusCode, 404);
  assert.equal(response.body.error, 'Website content template not found');
});
