import assert from 'node:assert/strict';
import test from 'node:test';
import clientPool from '../../client/server/src/db/connection.js';
import rootPool from '../src/db/connection.js';
import clientApiRoutes from '../../client/server/src/routes/api.js';
import {
  getAdminPageBySlug,
  getPageBySlug,
  updatePage
} from '../../client/server/src/controllers/pagesController.js';
import { getWebsitePageTemplate as getClientWebsitePageTemplate } from '../../client/server/src/controllers/pageTemplatesController.js';
import { normalizeDedicatedPage as normalizeClientPage } from '../../client/server/src/mock/pageContentValidation.js';
import { getWebsitePageTemplate } from '../src/controllers/pageTemplatesController.js';
import { updatePage as updateRootPage } from '../src/controllers/pagesController.js';
import {
  normalizeContactPage,
  normalizeConsultationPage,
  normalizeHomepage,
  normalizePhotosVideos,
  normalizePrivacyPolicy
} from '../src/mock/homepageStore.js';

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
  getWebsitePageTemplate({ params: { slug }, user: { role: 'admin' } }, res);
  return response || { statusCode: 200 };
};

const readClientTemplate = (slug, role = 'admin') => {
  const res = {
    statusCode: 200,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  getClientWebsitePageTemplate({ params: { slug }, user: { role } }, res);
  return res;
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

test('active page normalizers match the root backend for all dedicated page samples', () => {
  const rootNormalizers = {
    homepage: normalizeHomepage,
    'contact-us': normalizeContactPage,
    'privacy-policy': normalizePrivacyPolicy,
    'photos-videos': normalizePhotosVideos,
    consultation: normalizeConsultationPage
  };

  for (const [slug, normalizeRootPage] of Object.entries(rootNormalizers)) {
    const samplePage = { ...readTemplate(slug).body, status: 'draft' };
    assert.deepEqual(normalizeClientPage(samplePage), normalizeRootPage(samplePage));
  }

  const invalidContact = structuredClone(readTemplate('contact-us').body);
  invalidContact.status = 'draft';
  invalidContact.blocks_json[0].data.map.embedUrl = 'https://example.net/maps/embed';
  assert.throws(() => normalizeClientPage(invalidContact), /unsafe map URL/);
});

test('active Vercel page routes expose protected template and admin-slug endpoints', () => {
  const registeredRoutes = clientApiRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: layer.route.methods
    }));

  assert.ok(registeredRoutes.some(({ path, methods }) =>
    path === '/admin/pages/templates/:slug' && methods.get
  ));
  assert.ok(registeredRoutes.some(({ path, methods }) =>
    path === '/admin/pages/slug/:slug' && methods.get
  ));
});

test('active Vercel template endpoint provides bundled content without database writes', (t) => {
  const originalQuery = clientPool.query;
  let queryCount = 0;
  clientPool.query = async () => {
    queryCount += 1;
    return [[], []];
  };
  t.after(() => { clientPool.query = originalQuery; });

  const expectedBlockCounts = {
    homepage: 9,
    'contact-us': 1,
    'privacy-policy': 1,
    'photos-videos': 1,
    consultation: 1
  };

  for (const [slug, blockCount] of Object.entries(expectedBlockCounts)) {
    const response = readClientTemplate(slug);
    const rootResponse = readTemplate(slug);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.slug, slug);
    assert.equal(response.body.blocks_json.length, blockCount);
    assert.deepEqual(response.body, rootResponse.body);
  }
  assert.equal(queryCount, 0);

  const unknown = readClientTemplate('unknown-page');
  assert.equal(unknown.statusCode, 404);
  assert.equal(unknown.body.error, 'Website content template not found');

  const forbidden = readClientTemplate('homepage', 'viewer');
  assert.equal(forbidden.statusCode, 403);
});

test('active Vercel admin page lookup returns parsed drafts and rejects invalid stored content', async (t) => {
  const originalQuery = clientPool.query;
  t.after(() => { clientPool.query = originalQuery; });

  let querySql;
  clientPool.query = async (sql) => {
    querySql = sql;
    const homepage = readClientTemplate('homepage').body;
    return [[{
      id: 21,
      title: 'Draft Homepage',
      slug: 'homepage',
      status: 'draft',
      meta_title: homepage.meta_title,
      meta_description: homepage.meta_description,
      template: homepage.template,
      blocks_json: JSON.stringify(homepage.blocks_json)
    }], []];
  };
  const res = {
    statusCode: 200,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  await getAdminPageBySlug({ params: { slug: 'homepage' }, user: { role: 'admin' } }, res);
  assert.match(querySql, /deleted_at IS NULL/);
  assert.equal(res.body.status, 'draft');
  assert.deepEqual(res.body.blocks_json, readClientTemplate('homepage').body.blocks_json);

  clientPool.query = async () => [[{ id: 21, blocks_json: '{invalid' }], []];
  const invalidRes = { ...res, statusCode: 200, body: undefined };
  await getAdminPageBySlug({ params: { slug: 'homepage' }, user: { role: 'admin' } }, invalidRes);
  assert.equal(invalidRes.statusCode, 500);
  assert.equal(invalidRes.body.error, 'Stored page content is invalid');

  let queryCalled = false;
  clientPool.query = async () => {
    queryCalled = true;
    return [[], []];
  };
  const forbiddenRes = { ...res, statusCode: 200, body: undefined };
  await getAdminPageBySlug({ params: { slug: 'homepage' }, user: { role: 'viewer' } }, forbiddenRes);
  assert.equal(forbiddenRes.statusCode, 403);
  assert.equal(queryCalled, false);
});

test('public page lookup only returns published non-deleted pages and rejects invalid JSON', async (t) => {
  const originalQuery = clientPool.query;
  t.after(() => { clientPool.query = originalQuery; });

  let querySql;
  clientPool.query = async (sql) => {
    querySql = sql;
    return [[], []];
  };
  const missingRes = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };
  await getPageBySlug({ params: { slug: 'homepage' } }, missingRes);
  assert.match(querySql, /status = 'published'/);
  assert.match(querySql, /deleted_at IS NULL/);
  assert.equal(missingRes.statusCode, 404);

  const homepage = readClientTemplate('homepage').body;
  clientPool.query = async () => [[{
    id: 22,
    title: homepage.title,
    slug: 'homepage',
    status: 'published',
    meta_title: homepage.meta_title,
    meta_description: homepage.meta_description,
    template: homepage.template,
    blocks_json: JSON.stringify(homepage.blocks_json)
  }], []];
  const publishedRes = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };
  await getPageBySlug({ params: { slug: 'homepage' } }, publishedRes);
  assert.equal(publishedRes.statusCode, 200);
  assert.equal(publishedRes.body.status, 'published');
  assert.equal(publishedRes.body.blocks_json.length, 9);

  clientPool.query = async () => [[{
    id: 22,
    title: 'Broken published page',
    slug: 'homepage',
    status: 'published',
    blocks_json: '{invalid'
  }], []];
  const invalidRes = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };
  await getPageBySlug({ params: { slug: 'homepage' } }, invalidRes);
  assert.equal(invalidRes.statusCode, 500);
  assert.equal(invalidRes.body.error, 'Page content is invalid');
});

test('active dedicated page updates reject draft overwrite and validate publish before writing', async (t) => {
  const originalQuery = clientPool.query;
  t.after(() => { clientPool.query = originalQuery; });

  const homepage = readClientTemplate('homepage').body;
  const queries = [];
  clientPool.query = async (sql) => {
    queries.push(sql);
    return [[{
      id: 31,
      title: homepage.title,
      slug: 'homepage',
      status: 'published',
      meta_title: homepage.meta_title,
      meta_description: homepage.meta_description,
      template: homepage.template,
      blocks_json: JSON.stringify(homepage.blocks_json)
    }], []];
  };
  const draftRes = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };
  await updatePage({
    params: { id: '31' },
    body: { status: 'draft', blocks: homepage.blocks_json }
  }, draftRes);
  assert.equal(draftRes.statusCode, 409);
  assert.equal(queries.length, 1);

  queries.length = 0;
  const implicitUpdateRes = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };
  await updatePage({
    params: { id: '31' },
    body: { blocks: homepage.blocks_json }
  }, implicitUpdateRes);
  assert.equal(implicitUpdateRes.statusCode, 409);
  assert.equal(queries.length, 1);

  queries.length = 0;
  const invalidPublishRes = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };
  await updatePage({
    params: { id: '31' },
    body: { status: 'published', blocks: [] }
  }, invalidPublishRes);
  assert.equal(invalidPublishRes.statusCode, 400);
  assert.equal(queries.length, 1);
});

test('root backend also rejects draft saves over a published dedicated page', async (t) => {
  const originalQuery = rootPool.query;
  t.after(() => { rootPool.query = originalQuery; });

  let queryCount = 0;
  rootPool.query = async () => {
    queryCount += 1;
    return [[{ id: 31, slug: 'homepage', status: 'published' }], []];
  };
  const res = {
    statusCode: 200,
    body: undefined,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; }
  };

  await updateRootPage({
    params: { id: '31' },
    body: { status: 'draft', blocks: [] }
  }, res);

  assert.equal(res.statusCode, 409);
  assert.equal(queryCount, 1);
});
