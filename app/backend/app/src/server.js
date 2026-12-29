import dotenv from 'dotenv';
dotenv.config({ path: new URL('../../../../.env', import.meta.url) });
import app from './app.js';
import { initializeDatabase, pool } from './config/db.js';

const port = Number(process.env.PORT || 5000);
try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET wajib diisi dan minimal 32 karakter.');
  }
  await initializeDatabase();
  app.listen(port, () => console.log(`TaskFlow API berjalan pada port ${port}`));
} catch (error) {
  console.error('Gagal menjalankan backend:', error.message);
  await pool.end();
  process.exit(1);
}
