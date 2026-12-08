import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertCmsDatabaseReady,
  default as pool
} from '../src/db/connection.js';
import { assertCmsDatabaseReady as assertClientCmsDatabaseReady } from '../../client/server/src/db/connection.js';
import { CMS_DATABASE_NAME, getCmsDatabaseConfig } from '../src/db/databaseConfig.js';
import { getCmsDatabaseConfig as getClientCmsDatabaseConfig } from '../../client/server/src/db/databaseConfig.js';

const validConfig = {
  DB_HOST: 'mysql.example.test',
  DB_PORT: '3306',
  DB_USER: 'cms_test_user',
  DB_PASSWORD: 'test-only-password',
  DB_NAME: CMS_DATABASE_NAME,
  VERCEL: '1'
};

test('database configuration requires the intended database and complete credentials', () => {
  assert.throws(
    () => getCmsDatabaseConfig({ ...validConfig, DB_NAME: 'praveenj_admin' }),
    /restricted to DB_NAME=praveenj_mainadmin/
  );
  assert.throws(
    () => getCmsDatabaseConfig({ ...validConfig, DB_PASSWORD: '' }),
    /requires these environment settings: DB_PASSWORD/
  );
  assert.throws(
    () => getCmsDatabaseConfig({ ...validConfig, DB_HOST: 'localhost' }),
    /localhost is not valid/
  );
  assert.throws(
    () => getClientCmsDatabaseConfig({ ...validConfig, DB_NAME: 'praveenj_admin' }),
    /restricted to DB_NAME=praveenj_mainadmin/
  );
});

test('database startup rejects a schema missing a required CMS column', async () => {
  const allColumns = [
    ['users', 'id'], ['users', 'name'], ['users', 'email'], ['users', 'password_hash'],
    ['users', 'role'], ['users', 'created_at'], ['users', 'updated_at'],
    ['pages', 'id'], ['pages', 'title'], ['pages', 'slug'], ['pages', 'meta_title'],
    ['pages', 'meta_description'], ['pages', 'status'], ['pages', 'template'],
    ['pages', 'blocks_json'], ['pages', 'deleted_at'], ['pages', 'created_at'], ['pages', 'updated_at'],
    ['enquiries', 'id'], ['enquiries', 'name'], ['enquiries', 'phone'], ['enquiries', 'email'],
    ['enquiries', 'service_name'], ['enquiries', 'message'], ['enquiries', 'source_type'],
    ['enquiries', 'form_name'], ['enquiries', 'cta_name'], ['enquiries', 'cta_location'],
    ['enquiries', 'page_title'], ['enquiries', 'page_url'], ['enquiries', 'page_path'],
    ['enquiries', 'utm_source'], ['enquiries', 'utm_medium'], ['enquiries', 'utm_campaign'],
    ['enquiries', 'ip_address'], ['enquiries', 'user_agent'], ['enquiries', 'status'],
    ['enquiries', 'admin_notes'], ['enquiries', 'created_at'], ['enquiries', 'updated_at'],
    ['blogs', 'id'], ['blogs', 'title'], ['blogs', 'slug'], ['blogs', 'category'],
    ['blogs', 'read_time'], ['blogs', 'author'], ['blogs', 'excerpt'], ['blogs', 'quick_answer'],
    ['blogs', 'content_json'], ['blogs', 'seo_title'], ['blogs', 'meta_description'],
    ['blogs', 'status'], ['blogs', 'deleted_at'], ['blogs', 'created_at'], ['blogs', 'updated_at'],
    ['navigation_menus', 'id'], ['navigation_menus', 'menu_key'],
    ['navigation_menus', 'menu_items_json'], ['navigation_menus', 'updated_at'],
    ['global_settings', 'id'], ['global_settings', 'setting_key'],
    ['global_settings', 'setting_value'], ['global_settings', 'category'],
    ['global_settings', 'updated_at']
  ];
  const fakePool = {
    async query(sql) {
      if (sql.startsWith('SELECT DATABASE()')) {
        return [[{ database_name: CMS_DATABASE_NAME }], []];
      }
      return [
        allColumns
          .filter(([table, column]) => !(table === 'blogs' && column === 'content_json'))
          .map(([TABLE_NAME, COLUMN_NAME]) => ({ TABLE_NAME, COLUMN_NAME })),
        []
      ];
    }
  };
  const compatiblePool = {
    async query(sql) {
      if (sql.startsWith('SELECT DATABASE()')) {
        return [[{ database_name: CMS_DATABASE_NAME }], []];
      }
      return [allColumns.map(([TABLE_NAME, COLUMN_NAME]) => ({ TABLE_NAME, COLUMN_NAME })), []];
    }
  };

  await assert.doesNotReject(assertCmsDatabaseReady(compatiblePool, validConfig));
  await assert.doesNotReject(assertClientCmsDatabaseReady(compatiblePool, validConfig));
  await assert.rejects(
    assertCmsDatabaseReady(fakePool, validConfig),
    /missing required columns: blogs\.content_json/
  );
  await assert.rejects(
    assertClientCmsDatabaseReady(fakePool, validConfig),
    /missing required columns: blogs\.content_json/
  );
});

test('database pool can be imported without opening a connection', () => {
  assert.equal(typeof pool.query, 'function');
});
