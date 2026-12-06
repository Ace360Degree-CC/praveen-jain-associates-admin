import mysql from 'mysql2/promise';
import { loadEnv } from '../loadEnv.js';
import { getCmsDatabaseConfig } from './databaseConfig.js';
import { REQUIRED_CMS_COLUMNS } from './connection.js';

loadEnv();

let connection;

try {
  const requiredSettings = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
  const missingSettings = requiredSettings.filter(
    (key) => typeof process.env[key] !== 'string' || process.env[key].trim() === ''
  );
  if (missingSettings.length > 0) {
    throw new Error(`Missing required settings: ${missingSettings.join(', ')}`);
  }

  const config = getCmsDatabaseConfig();
  connection = await mysql.createConnection(config);

  const [identityRows] = await connection.query(
    'SELECT DATABASE() AS database_name, VERSION() AS mysql_version'
  );
  const { database_name: databaseName, mysql_version: mysqlVersion } = identityRows[0];
  if (databaseName !== 'praveenj_mainadmin') {
    throw new Error('Connected database does not match the permitted CMS database.');
  }

  console.log('MySQL connection: successful');
  console.log(`Database: ${databaseName}`);
  console.log(`MySQL version: ${mysqlVersion}`);

  const tableNames = Object.keys(REQUIRED_CMS_COLUMNS);
  const placeholders = tableNames.map(() => '?').join(', ');
  const [columnRows] = await connection.query(
    `SELECT TABLE_NAME, COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${placeholders})`,
    [config.database, ...tableNames]
  );
  const availableColumns = new Set(
    columnRows.map(({ TABLE_NAME, COLUMN_NAME }) => `${TABLE_NAME}.${COLUMN_NAME}`)
  );
  const missingColumns = Object.entries(REQUIRED_CMS_COLUMNS).flatMap(([tableName, columns]) =>
    columns
      .filter((columnName) => !availableColumns.has(`${tableName}.${columnName}`))
      .map((columnName) => `${tableName}.${columnName}`)
  );

  if (missingColumns.length > 0) {
    console.error(`Schema check: missing required columns: ${missingColumns.join(', ')}`);
    process.exitCode = 1;
  } else {
    console.log(`Schema check: all required columns exist in ${tableNames.length} tables`);
  }

  if (availableColumns.has('users.role')) {
    const [accountRows] = await connection.query(
      `SELECT role, COUNT(*) AS account_count
       FROM users
       WHERE role IN ('admin', 'superadmin')
       GROUP BY role`
    );
    const accountCounts = new Map(
      accountRows.map(({ role, account_count }) => [role, Number(account_count)])
    );
    console.log(`Admin account: ${accountCounts.get('admin') ? 'present' : 'absent'}`);
    console.log(`Super-admin account: ${accountCounts.get('superadmin') ? 'present' : 'absent'}`);
  } else {
    console.log('Admin account check: unavailable (users.role is missing)');
  }
} catch (error) {
  if (error?.message?.startsWith('Missing required settings: ')) {
    console.error(error.message);
  } else {
    const errorCode = error?.code || error?.name || 'UNKNOWN_ERROR';
    console.error(`Database diagnostic failed (${errorCode}). Check local DB settings and MySQL availability.`);
  }

  process.exitCode = 1;
} finally {
  if (connection) {
    try {
      await connection.end();
    } catch (error) {
      const errorCode = error?.code || error?.name || 'UNKNOWN_ERROR';
      console.error(`Database connection cleanup failed (${errorCode}).`);
      process.exitCode = 1;
    }
  }
}
