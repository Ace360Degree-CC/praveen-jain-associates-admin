import mysql from 'mysql2/promise';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../loadEnv.js';
import { CMS_DATABASE_NAME, getCmsDatabaseConfig } from './databaseConfig.js';

const SOFT_DELETE_TABLES = ['pages', 'blogs'];

export const migrateSoftDeleteColumns = async (connection) => {
  for (const tableName of SOFT_DELETE_TABLES) {
    const [columns] = await connection.query(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = 'deleted_at'`,
      [tableName]
    );
    if (columns.length > 0) continue;

    await connection.query(
      `ALTER TABLE \`${tableName}\` ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL`
    );
    console.log(`Added soft-delete marker to ${tableName}.`);
  }
};

const runMigration = async () => {
  loadEnv();
  const config = getCmsDatabaseConfig();
  const connection = await mysql.createConnection(config);

  try {
    const [rows] = await connection.query('SELECT DATABASE() AS database_name');
    if (rows[0]?.database_name !== CMS_DATABASE_NAME) {
      throw new Error(`Connected database must be ${CMS_DATABASE_NAME}.`);
    }

    await migrateSoftDeleteColumns(connection);
    console.log(`Soft-delete migration complete for ${CMS_DATABASE_NAME}.`);
  } finally {
    await connection.end();
  }
};

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  runMigration().catch((error) => {
    console.error('Soft-delete migration failed:', error.message);
    process.exitCode = 1;
  });
}
