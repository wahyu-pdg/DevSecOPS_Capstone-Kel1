import { useEffect, useMemo, useState } from 'react';

const emptyForm = { title: '', description: '', priority: 'MEDIUM', status: 'PENDING', deadline: '' };
const labels = { PENDING: 'Belum dimulai', IN_PROGRESS: 'Sedang dikerjakan', COMPLETED: 'Selesai' };

async function request(path, options = {}) {
  const token = localStorage.getItem('taskflow_token');
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Permintaan gagal.');
  return data;
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('taskflow_token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('taskflow_user') || 'null'); } catch { return null; }
  });
  const [mode, setMode] = useState('login');
  const [auth, setAuth] = useState({ name: '', email: '', password: '' });
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadTasks() {
    try { setTasks(await request('/tasks')); }
    catch (e) { setError(e.message); }
  }

  useEffect(() => { if (token) loadTasks(); }, [token]);

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const data = await request(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(auth) });
      localStorage.setItem('taskflow_token', data.token);
      localStorage.setItem('taskflow_user', JSON.stringify(data.user));
      setToken(data.token); setUser(data.user); setMessage(data.message);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem('taskflow_token'); localStorage.removeItem('taskflow_user');
    setToken(null); setUser(null); setTasks([]); setMessage('Kamu sudah logout.');
  }

  async function saveTask(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      const payload = { ...form, deadline: form.deadline || null };
      if (editing) await request(`/tasks/${editing}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await request('/tasks', { method: 'POST', body: JSON.stringify(payload) });
      setForm(emptyForm); setEditing(null); await loadTasks();
      setMessage(editing ? 'Tugas berhasil diperbarui.' : 'Tugas berhasil ditambahkan.');
    } catch (e) { setError(e.message); }
  }

  function startEdit(task) {
    setEditing(task.id);
    setForm({
      title: task.title, description: task.description || '', priority: task.priority,
      status: task.status, deadline: task.deadline ? task.deadline.slice(0, 10) : ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteTask(id) {
    if (!window.confirm('Hapus tugas ini?')) return;
    try { await request(`/tasks/${id}`, { method: 'DELETE' }); await loadTasks(); setMessage('Tugas berhasil dihapus.'); }
    catch (e) { setError(e.message); }
  }

  const visibleTasks = useMemo(() => filter === 'ALL' ? tasks : tasks.filter(t => t.status === filter), [tasks, filter]);
  const completed = tasks.filter(t => t.status === 'COMPLETED').length;
  const active = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const pending = tasks.filter(t => t.status === 'PENDING').length;

  if (!token) return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark">T</div>
        <p className="eyebrow">PERSONAL PRODUCTIVITY</p>
        <h1>TaskFlow</h1>
        <p className="muted">Atur tugasmu. Selesaikan satu per satu.</p>
        <div className="tabs">
          <button className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>Masuk</button>
          <button className={mode === 'register' ? 'selected' : ''} onClick={() => setMode('register')}>Daftar</button>
        </div>
        <form onSubmit={submitAuth} className="form-stack">
          {mode === 'register' && <label>Nama<input required value={auth.name} onChange={e => setAuth({...auth, name:e.target.value})} placeholder="Nama kamu" /></label>}
          <label>Email<input required type="email" value={auth.email} onChange={e => setAuth({...auth, email:e.target.value})} placeholder="nama@email.com" /></label>
          <label>Password<input required type="password" minLength="8" value={auth.password} onChange={e => setAuth({...auth, password:e.target.value})} placeholder="Minimal 8 karakter" /></label>
          <button className="primary full" disabled={busy}>{busy ? 'Memproses...' : mode === 'login' ? 'Masuk ke TaskFlow' : 'Buat akun'}</button>
        </form>
        {error && <p className="alert error">{error}</p>}
        {message && <p className="alert success">{message}</p>}
      </section>
    </main>
  );

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark small">T</span><strong>TaskFlow</strong></div>
        <div className="side-label">WORKSPACE</div>
        <div className="side-active">▦ <span>Semua Tugas</span></div>
        <div className="side-label account-label">ACCOUNT</div>
        <div className="profile"><div className="avatar">{(user?.name || 'U').charAt(0).toUpperCase()}</div><div><strong>{user?.name || 'Pengguna'}</strong><small>{user?.email}</small></div></div>
        <button className="logout" onClick={logout}>Keluar</button>
      </aside>
      <section className="main-content">
        <header className="topbar"><div><p className="eyebrow">TASK WORKSPACE</p><h1>Dashboard</h1></div><div className="date-chip">{new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}</div></header>
        <div className="welcome"><div><h2>Halo, {user?.name?.split(' ')[0] || 'Pengguna'}!</h2><p>Berikut ringkasan aktivitas tugasmu.</p></div><span className="welcome-icon">✦</span></div>
        <div className="stats">
          <article className="stat-card"><span>Total Tugas</span><strong>{tasks.length}</strong><small>Semua tugas</small></article>
          <article className="stat-card"><span>Belum dimulai</span><strong>{pending}</strong><small>Menunggu dikerjakan</small></article>
          <article className="stat-card"><span>Sedang dikerjakan</span><strong>{active}</strong><small>Dalam proses</small></article>
          <article className="stat-card"><span>Selesai</span><strong>{completed}</strong><small>Berhasil diselesaikan</small></article>
        </div>
        <div className="content-grid">
          <section className="panel task-panel">
            <div className="panel-heading"><div><p className="eyebrow">YOUR WORK</p><h2>Daftar Tugas</h2></div><span className="count">{visibleTasks.length} tugas</span></div>
            <div className="filters">
              {[['ALL','Semua'],['PENDING','Belum dimulai'],['IN_PROGRESS','Proses'],['COMPLETED','Selesai']].map(([value,label]) => <button key={value} className={filter===value?'filter active':'filter'} onClick={()=>setFilter(value)}>{label}</button>)}
            </div>
            <div className="task-list">
              {visibleTasks.length === 0 ? <div className="empty"><div>✓</div><strong>Belum ada tugas</strong><p>Tambahkan tugas pertamamu melalui formulir.</p></div> :
                visibleTasks.map(task => <article className="task-item" key={task.id}>
                  <div className="task-top"><div><h3>{task.title}</h3><p>{task.description || 'Tidak ada deskripsi.'}</p></div><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></div>
                  <div className="task-bottom"><span className={`status ${task.status.toLowerCase()}`}>{labels[task.status]}</span><span className="deadline">{task.deadline ? `Deadline: ${new Date(`${task.deadline.slice(0,10)}T00:00:00`).toLocaleDateString('id-ID')}` : 'Tanpa deadline'}</span><div className="task-actions"><button onClick={()=>startEdit(task)}>Edit</button><button className="danger-text" onClick={()=>deleteTask(task.id)}>Hapus</button></div></div>
                </article>)
              }
            </div>
          </section>
          <section className="panel form-panel">
            <div className="panel-heading"><div><p className="eyebrow">TASK DETAILS</p><h2>{editing ? 'Edit Tugas' : 'Tambah Tugas'}</h2></div></div>
            <form onSubmit={saveTask} className="form-stack">
              <label>Judul tugas<input required maxLength="150" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Contoh: Selesaikan laporan" /></label>
              <label>Deskripsi<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Tuliskan detail tugas..." /></label>
              <label>Prioritas<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label>
              <label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="PENDING">Belum dimulai</option><option value="IN_PROGRESS">Sedang dikerjakan</option><option value="COMPLETED">Selesai</option></select></label>
              <label>Deadline<input type="date" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})} /></label>
              <button className="primary full">{editing ? 'Simpan perubahan' : 'Tambah tugas'}</button>
              {editing && <button type="button" className="secondary full" onClick={()=>{setEditing(null);setForm(emptyForm);}}>Batal edit</button>}
            </form>
          </section>
        </div>
        {error && <p className="alert error">{error}</p>}
        {message && <p className="alert success">{message}</p>}
      </section>
    </main>
  );
}
