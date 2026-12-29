import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const priorities = ['LOW', 'MEDIUM', 'HIGH'];
const statuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, title, description, priority, status, deadline, created_at, updated_at FROM tasks WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, description = '', priority = 'MEDIUM', status = 'PENDING', deadline = null } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Judul tugas wajib diisi.' });
    if (!priorities.includes(priority) || !statuses.includes(status)) {
      return res.status(400).json({ message: 'Prioritas atau status tidak valid.' });
    }
    const result = await pool.query(
      `INSERT INTO tasks (user_id, title, description, priority, status, deadline)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, description, priority, status, deadline, created_at, updated_at`,
      [req.user.id, title.trim(), description, priority, status, deadline || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { title, description = '', priority, status, deadline = null } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Judul tugas wajib diisi.' });
    if (!priorities.includes(priority) || !statuses.includes(status)) {
      return res.status(400).json({ message: 'Prioritas atau status tidak valid.' });
    }
    const result = await pool.query(
      `UPDATE tasks SET title=$1, description=$2, priority=$3, status=$4,
       deadline=$5, updated_at=NOW()
       WHERE id=$6 AND user_id=$7
       RETURNING id, title, description, priority, status, deadline, created_at, updated_at`,
      [title.trim(), description, priority, status, deadline || null, req.params.id, req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM tasks WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    res.json({ message: 'Tugas berhasil dihapus.' });
  } catch (error) { next(error); }
});

export default router;
