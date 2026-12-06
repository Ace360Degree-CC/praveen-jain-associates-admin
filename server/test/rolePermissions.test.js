import assert from 'node:assert/strict';
import test from 'node:test';
import pool from '../src/db/connection.js';
import clientPool from '../../client/server/src/db/connection.js';
import { getAllPages, archivePage, restorePage } from '../src/controllers/pagesController.js';
import {
  getAllBlogs,
  getAdminBlogById,
  archiveBlog,
  restoreBlog,
  getBlogBySlug,
  getPublicBlogs
} from '../src/controllers/blogsController.js';
import {
  getAllPages as getClientAllPages,
  archivePage as archiveClientPage,
  restorePage as restoreClientPage
} from '../../client/server/src/controllers/pagesController.js';
import {
  getAllBlogs as getClientAllBlogs,
  archiveBlog as archiveClientBlog,
  restoreBlog as restoreClientBlog
} from '../../client/server/src/controllers/blogsController.js';
import { getAllEnquiries, updateEnquiryStatus } from '../src/controllers/enquiriesController.js';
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

test('page and blog lists hide trashed records from Admins but include them for Super Admins', async (t) => {
  const originalQuery = pool.query;
  const originalClientQuery = clientPool.query;
  const queries = [];
  const query = async (sql, params) => {
    queries.push({ sql, params });
    return [[], []];
  };
  pool.query = query;
  clientPool.query = query;
  t.after(() => { pool.query = originalQuery; });
  t.after(() => { clientPool.query = originalClientQuery; });

  for (const getList of [getAllPages, getClientAllPages, getAllBlogs, getClientAllBlogs]) {
    await getList({ user: { role: 'admin' } }, response());
    await getList({ user: { role: 'superadmin' } }, response());
  }

  for (let index = 0; index < queries.length; index += 2) {
    assert.match(queries[index].sql, /WHERE deleted_at IS NULL/);
    assert.doesNotMatch(queries[index + 1].sql, /WHERE deleted_at IS NULL/);
  }
});

test('page and blog archive/restore operations update only the expected soft-delete state', async (t) => {
  const originalQuery = pool.query;
  const originalClientQuery = clientPool.query;
  const queries = [];
  const query = async (sql, params) => {
    queries.push({ sql, params });
    return [{ affectedRows: 1 }, []];
  };
  pool.query = query;
  clientPool.query = query;
  t.after(() => { pool.query = originalQuery; });
  t.after(() => { clientPool.query = originalClientQuery; });

  for (const archive of [archivePage, archiveClientPage, archiveBlog, archiveClientBlog]) {
    await archive({ params: { id: '12' } }, response());
  }
  for (const restore of [restorePage, restoreClientPage, restoreBlog, restoreClientBlog]) {
    await restore({ params: { id: '12' } }, response());
  }

  assert.equal(queries.length, 8);
  for (const { sql } of queries.slice(0, 4)) {
    assert.match(sql, /SET deleted_at = CURRENT_TIMESTAMP/);
    assert.match(sql, /deleted_at IS NULL/);
  }
  for (const { sql } of queries.slice(4)) {
    assert.match(sql, /SET deleted_at = NULL/);
    assert.match(sql, /deleted_at IS NOT NULL/);
  }
});

test('Admin blog detail loads active content and does not expose trashed posts to Admins', async (t) => {
  const originalQuery = pool.query;
  let queryParams;
  pool.query = async (_sql, params) => {
    queryParams = params;
    return [[{ id: 8, content_json: '{"sections":[]}' }], []];
  };
  t.after(() => { pool.query = originalQuery; });

  const res = response();
  await getAdminBlogById({ params: { id: '8' }, user: { role: 'admin' } }, res);

  assert.deepEqual(queryParams, ['8', 'admin']);
  assert.deepEqual(res.body.content_json, { sections: [] });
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
