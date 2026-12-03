
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbHost = String(process.env.DB_HOST || '').trim().toLowerCase();
const isLoopbackHost = ['localhost', '127.0.0.1', '::1'].includes(dbHost);

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ...(isLoopbackHost
    ? { allowPublicKeyRetrieval: true }
    : { ssl: { rejectUnauthorized: true } }),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export default db;