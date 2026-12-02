import assert from 'node:assert/strict';
import test from 'node:test';
import pool from '../src/db/connection.js';
import { getAllEnquiries, updateEnquiryStatus } from '../src/controllers/enquiriesController.js';
import { getBlogBySlug, getPublicBlogs } from '../src/controllers/blogsController.js';
import { requireSuperAdmin } from '../src/middleware/auth.js';
import { requireSuperAdmin as requireClientSuperAdmin } from '../../client/server/src/middleware/auth.js';

const response = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  }
});

test('both Admin API copies deny permanent deletion to regular Admins', () => {
  for (const guard of [requireSuperAdmin, requireClientSuperAdmin]) {
    let nextCalled = false;
    const res = response();
    guard({ user: { role: 'admin' } }, res, () => { nextCalled = true; });
    assert.equal(res.statusCode, 403);
    assert.match(res.body.error, /Only Super Admin/);
    assert.equal(nextCalled, false);

    nextCalled = false;
    guard({ user: { role: 'superadmin' } }, response(), () => { nextCalled = true; });
    assert.equal(nextCalled, true);
  }
});

test('regular Admin lead lists exclude archived rows while Super Admin can inspect them', async (t) => {
  const originalQuery = pool.query;
  const queries = [];
  pool.query = async (sql, params) => {
    queries.push({ sql, params });
    return [[], []];
  };
  t.after(() => { pool.query = originalQuery; });

  await getAllEnquiries({ user: { role: 'admin' }, query: { status: 'all' } }, response());
  await getAllEnquiries({ user: { role: 'superadmin' }, query: { status: 'archived' } }, response());

  assert.match(queries[0].sql, /status IS NULL OR status <> 'archived'/);
  assert.doesNotMatch(queries[1].sql, /status IS NULL OR status <> 'archived'/);
  assert.deepEqual(queries[1].params, ['archived']);
});

test('lead archiving is a supported status change and arbitrary statuses are rejected', async (t) => {
  const originalQuery = pool.query;
  const queries = [];
  pool.query = async (sql, params) => {
    queries.push({ sql, params });
    return [{ affectedRows: 1 }, []];
  };
  t.after(() => { pool.query = originalQuery; });

  const archiveResponse = response();
  await updateEnquiryStatus({ params: { id: '7' }, body: { status: 'archived' } }, archiveResponse);
  const invalidResponse = response();
  await updateEnquiryStatus({ params: { id: '7' }, body: { status: 'deleted' } }, invalidResponse);

  assert.equal(archiveResponse.statusCode, 200);
  assert.deepEqual(queries[0].params, ['archived', '7']);
  assert.equal(invalidResponse.statusCode, 400);
  assert.equal(queries.length, 1);
});

test('public blog endpoints return published posts only', async (t) => {
  const originalQuery = pool.query;
  const queries = [];
  pool.query = async (sql, params) => {
    queries.push({ sql, params });
    return [[], []];
  };
  t.after(() => { pool.query = originalQuery; });

  const listResponse = response();
  await getPublicBlogs({}, listResponse);
  const detailResponse = response();
  await getBlogBySlug({ params: { slug: 'draft-post' } }, detailResponse);

  assert.match(queries[0].sql, /WHERE status = 'published'/);
  assert.match(queries[1].sql, /status = 'published'/);
  assert.deepEqual(queries[1].params, ['draft-post']);
  assert.equal(detailResponse.statusCode, 404);
});
