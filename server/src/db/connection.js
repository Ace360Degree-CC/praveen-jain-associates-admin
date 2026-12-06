import mysql from 'mysql2/promise';
import { loadEnv } from '../loadEnv.js';
import { CMS_DATABASE_NAME, getCmsDatabaseConfig } from './databaseConfig.js';

loadEnv();

const pool = mysql.createPool({
  host: process.env.DB_HOST?.trim(),
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER?.trim(),
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME?.trim(),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 15000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  multipleStatements: true
});

export const REQUIRED_CMS_COLUMNS = {
  users: ['id', 'name', 'email', 'password_hash', 'role', 'created_at', 'updated_at'],
  pages: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'status', 'template', 'blocks_json', 'deleted_at', 'created_at', 'updated_at'],
  enquiries: [
    'id', 'name', 'phone', 'email', 'service_name', 'message', 'source_type', 'form_name',
    'cta_name', 'cta_location', 'page_title', 'page_url', 'page_path', 'utm_source', 'utm_medium',
    'utm_campaign', 'ip_address', 'user_agent', 'status', 'admin_notes', 'created_at', 'updated_at'
  ],
  blogs: [
    'id', 'title', 'slug', 'category', 'read_time', 'author', 'excerpt', 'quick_answer',
    'content_json', 'seo_title', 'meta_description', 'status', 'deleted_at', 'created_at', 'updated_at'
  ],
  navigation_menus: ['id', 'menu_key', 'menu_items_json', 'updated_at'],
  global_settings: ['id', 'setting_key', 'setting_value', 'category', 'updated_at']
};

export const assertCmsDatabaseReady = async (databasePool = pool, env = process.env) => {
  const config = getCmsDatabaseConfig(env);
  const [databaseRows] = await databasePool.query('SELECT DATABASE() AS database_name');
  if (databaseRows[0]?.database_name !== CMS_DATABASE_NAME) {
    throw new Error(`Connected database must be ${CMS_DATABASE_NAME}.`);
  }

  const tableNames = Object.keys(REQUIRED_CMS_COLUMNS);
  const placeholders = tableNames.map(() => '?').join(', ');
  const [columnRows] = await databasePool.query(
    `SELECT TABLE_NAME, COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${placeholders})`,
    [config.database, ...tableNames]
  );
  const availableColumns = new Set(columnRows.map(({ TABLE_NAME, COLUMN_NAME }) => `${TABLE_NAME}.${COLUMN_NAME}`));
  const missingColumns = Object.entries(REQUIRED_CMS_COLUMNS).flatMap(([tableName, columns]) =>
    columns
      .filter((columnName) => !availableColumns.has(`${tableName}.${columnName}`))
      .map((columnName) => `${tableName}.${columnName}`)
  );

  if (missingColumns.length > 0) {
    throw new Error(`CMS database schema is incompatible; missing required columns: ${missingColumns.join(', ')}.`);
  }
};

export default pool;
