import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'
async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { credentials: 'include', headers: options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }, ...options })
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Yêu cầu thất bại.')
  return response.status === 204 ? null : response.json()
}

function Login({ onLogin }) {
  const [error, setError] = useState('')
  async function submit(event) { event.preventDefault(); const data = new FormData(event.currentTarget); try { await request('/api/auth/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(data)) }); onLogin() } catch (e) { setError(e.message) } }
  return <main className="login"><form onSubmit={submit}><p className="eyebrow">CINECUE</p><h1>Đăng nhập quản trị</h1><label>Email<input name="email" type="email" required autoComplete="username" /></label><label>Mật khẩu<input name="password" type="password" required autoComplete="current-password" /></label><button>Đăng nhập</button><p className="error" role="alert">{error}</p></form></main>
}

function App() {
  const [user, setUser] = useState(null), [movies, setMovies] = useState([]), [genres, setGenres] = useState([]), [jobs, setJobs] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const me = await request('/api/auth/me'); if (me.role !== 'admin') throw new Error('Tài khoản không có quyền quản trị.'); setUser(me); const [movieRows, genreRows, jobRows] = await Promise.all([request('/api/admin/movies'), request('/api/genres'), request('/api/admin/jobs')]); setMovies(movieRows); setGenres(genreRows); setJobs(jobRows); setError('') } catch (e) { setUser(null); setError(e.message) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  async function createMovie(event) { event.preventDefault(); const form = event.currentTarget, data = new FormData(form); try { await request('/api/admin/movies', { method: 'POST', body: JSON.stringify({ title: data.get('title'), year: Number(data.get('year')), durationMinutes: Number(data.get('duration')), summary: data.get('summary'), genreIds: data.getAll('genres').map(Number) }) }); form.reset(); await load() } catch (e) { setError(e.message) } }
  async function upload(movieId, kind, file) { if (!file) return; const body = new FormData(); body.append('file', file); try { await request(`/api/admin/movies/${movieId}/upload/${kind}`, { method: 'POST', body }); await load() } catch (e) { setError(e.message) } }
  async function publish(movie) { try { await request(`/api/admin/movies/${movie.id}`, { method: 'PATCH', body: JSON.stringify({ status: movie.status === 'published' ? 'ready' : 'published' }) }); await load() } catch (e) { setError(e.message) } }
  async function remove(id) { if (!confirm('Xóa phim này?')) return; try { await request(`/api/admin/movies/${id}`, { method: 'DELETE' }); await load() } catch (e) { setError(e.message) } }
  async function retry(jobId) { try { await request(`/api/admin/jobs/${jobId}/retry`, { method: 'POST' }); await load() } catch (e) { setError(e.message) } }
  if (loading) return <p className="status">Đang tải…</p>
  if (!user) return <Login onLogin={load} />
  return <><header><div><span className="eyebrow">CINECUE</span><strong>Quản trị nội dung</strong></div><button className="ghost" onClick={async () => { await request('/api/auth/logout', { method: 'POST' }); setUser(null) }}>Đăng xuất</button></header><main className="layout"><section><h1>Thêm phim</h1><form className="movie-form" onSubmit={createMovie}><label>Tên phim<input name="title" required maxLength="200" /></label><div className="row"><label>Năm<input name="year" type="number" min="1888" max="2100" required /></label><label>Thời lượng (phút)<input name="duration" type="number" min="0" /></label></div><label>Mô tả<textarea name="summary" rows="5" maxLength="2000" /></label><fieldset><legend>Thể loại</legend>{genres.map((genre) => <label className="check" key={genre.id}><input type="checkbox" name="genres" value={genre.id} />{genre.name}</label>)}</fieldset><button>Tạo bản nháp</button></form></section><section className="library"><div className="heading"><div><p className="eyebrow">THƯ VIỆN</p><h1>{movies.length} phim</h1></div><button className="ghost" onClick={load}>Làm mới</button></div><p className="error" role="alert">{error}</p>{movies.map((movie) => { const failedJob = jobs.find((job) => job.movie_id === movie.id && job.status === 'failed'); return <article key={movie.id}><div><h2>{movie.title}</h2><p>{movie.year} · {movie.genres || 'Chưa có thể loại'} · <strong>{movie.status}</strong></p>{movie.error && <p className="error">{movie.error.slice(-240)}</p>}{failedJob && <button className="ghost" onClick={() => retry(failedJob.id)}>Chạy lại xử lý</button>}</div><div className="uploads"><label>Poster<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(movie.id, 'poster', e.target.files[0])} /></label><label>Phụ đề<input type="file" accept=".vtt,.srt" onChange={(e) => upload(movie.id, 'subtitle', e.target.files[0])} /></label><label>Video<input type="file" accept="video/mp4,video/quicktime,.mkv" onChange={(e) => upload(movie.id, 'video', e.target.files[0])} /></label></div><div className="actions"><button disabled={!['ready','published'].includes(movie.status)} onClick={() => publish(movie)}>{movie.status === 'published' ? 'Gỡ xuất bản' : 'Xuất bản'}</button><button className="danger" onClick={() => remove(movie.id)}>Xóa</button></div></article>})}</section></main></>
}
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
