import express from 'express'
import multer from 'multer'
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { bootstrapAdmin, createSession, db, hashPassword, verifyPassword } from './db.js'
import { recommendationsFor } from './recommend.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const storage = join(root, 'storage')
const incoming = join(storage, 'incoming')
for (const dir of [incoming, join(storage, 'posters'), join(storage, 'subtitles'), join(storage, 'hls')]) mkdirSync(dir, { recursive: true })
bootstrapAdmin()

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use((req, res, next) => {
  const allowed = [process.env.FRONTEND_ORIGIN || 'http://localhost:5173', process.env.ADMIN_ORIGIN || 'http://localhost:5174']
  if (allowed.includes(req.headers.origin)) {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
  req.method === 'OPTIONS' ? res.sendStatus(204) : next()
})

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((part) => part.trim().split('=').map(decodeURIComponent)))
}
function auth(req, res, next) {
  const row = db.prepare(`SELECT u.id,u.email,u.name,u.role,u.onboarding_complete FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND datetime(s.expires_at) > CURRENT_TIMESTAMP`).get(cookies(req).cinecue_session)
  if (!row) return res.status(401).json({ error: 'Bạn cần đăng nhập.' })
  req.user = row; next()
}
function admin(req, res, next) { return req.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Bạn không có quyền quản trị.' }) }
function setSession(res, userId) {
  const { token, expires } = createSession(userId)
  res.cookie('cinecue_session', token, { httpOnly: true, sameSite: 'lax', expires, secure: process.env.NODE_ENV === 'production' })
}
function cleanText(value, max = 200) { return typeof value === 'string' ? value.trim().slice(0, max) : '' }
function publicMovie(movie) {
  return { ...movie, posterUrl: movie.poster_path ? `/media/${movie.poster_path}` : null, streamUrl: movie.hls_path ? `/media/${movie.hls_path}` : null, subtitleUrl: movie.subtitle_path ? `/media/${movie.subtitle_path}` : null }
}
function listMovies(where = "m.status='published'", params = []) {
  return db.prepare(`SELECT m.*, GROUP_CONCAT(g.name, ', ') genres FROM movies m LEFT JOIN movie_genres mg ON mg.movie_id=m.id LEFT JOIN genres g ON g.id=mg.genre_id WHERE ${where} GROUP BY m.id ORDER BY m.updated_at DESC`).all(...params).map(publicMovie)
}

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.get('/api/genres', (_req, res) => res.json(db.prepare('SELECT * FROM genres ORDER BY name').all()))
app.post('/api/auth/register', (req, res) => {
  const email = cleanText(req.body.email, 254).toLowerCase(), name = cleanText(req.body.name, 80), password = req.body.password
  const genreIds = Array.isArray(req.body.genreIds) ? [...new Set(req.body.genreIds.map(Number).filter(Number.isInteger))] : []
  if (!/^\S+@\S+\.\S+$/.test(email) || name.length < 2 || typeof password !== 'string' || password.length < 8 || genreIds.length < 3) return res.status(400).json({ error: 'Nhập tên, email, mật khẩu từ 8 ký tự và chọn ít nhất 3 thể loại.' })
  const valid = db.prepare(`SELECT COUNT(*) count FROM genres WHERE id IN (${genreIds.map(() => '?').join(',')})`).get(...genreIds).count
  if (valid !== genreIds.length) return res.status(400).json({ error: 'Thể loại không hợp lệ.' })
  try {
    db.exec('BEGIN')
    const result = db.prepare("INSERT INTO users(email,name,password_hash,onboarding_complete) VALUES (?,?,?,1)").run(email, name, hashPassword(password))
    const insert = db.prepare('INSERT INTO user_genres(user_id,genre_id) VALUES (?,?)')
    genreIds.forEach((id) => insert.run(result.lastInsertRowid, id))
    db.exec('COMMIT'); setSession(res, Number(result.lastInsertRowid)); res.status(201).json({ ok: true })
  } catch (error) { db.exec('ROLLBACK'); res.status(error.message.includes('UNIQUE') ? 409 : 500).json({ error: error.message.includes('UNIQUE') ? 'Email đã được sử dụng.' : 'Không thể tạo tài khoản.' }) }
})
app.post('/api/auth/login', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(cleanText(req.body.email, 254).toLowerCase())
  if (!user || !verifyPassword(req.body.password || '', user.password_hash)) return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' })
  setSession(res, user.id); res.json({ id: user.id, email: user.email, name: user.name, role: user.role })
})
app.post('/api/auth/logout', auth, (req, res) => { db.prepare('DELETE FROM sessions WHERE token=?').run(cookies(req).cinecue_session); res.clearCookie('cinecue_session'); res.sendStatus(204) })
app.get('/api/auth/me', auth, (req, res) => res.json(req.user))

app.get('/api/movies', (req, res) => {
  const q = cleanText(req.query.q, 100), genre = cleanText(req.query.genre, 100)
  const clauses = ["m.status='published'"], params = []
  if (q) { clauses.push('m.title LIKE ?'); params.push(`%${q}%`) }
  if (genre) { clauses.push('EXISTS (SELECT 1 FROM movie_genres x JOIN genres gx ON gx.id=x.genre_id WHERE x.movie_id=m.id AND gx.name=?)'); params.push(genre) }
  res.json(listMovies(clauses.join(' AND '), params))
})
app.get('/api/movies/:id', (req, res) => { const movie = listMovies("m.status='published' AND m.id=?", [Number(req.params.id)])[0]; movie ? res.json(movie) : res.status(404).json({ error: 'Không tìm thấy phim.' }) })
app.get('/api/recommendations', auth, (req, res) => res.json(recommendationsFor(db, req.user.id).map(publicMovie)))
app.get('/api/watchlist', auth, (req, res) => res.json(db.prepare('SELECT movie_id movieId FROM watchlist WHERE user_id=?').all(req.user.id)))
app.put('/api/watchlist/:movieId', auth, (req, res) => {
  const movieId = Number(req.params.movieId)
  if (!db.prepare("SELECT id FROM movies WHERE id=? AND status='published'").get(movieId)) return res.status(404).json({ error: 'Không tìm thấy phim.' })
  req.body.saved === false ? db.prepare('DELETE FROM watchlist WHERE user_id=? AND movie_id=?').run(req.user.id, movieId) : db.prepare('INSERT OR IGNORE INTO watchlist(user_id,movie_id) VALUES (?,?)').run(req.user.id, movieId)
  res.sendStatus(204)
})
app.get('/api/progress', auth, (req, res) => res.json(db.prepare('SELECT movie_id movieId,percent FROM progress WHERE user_id=?').all(req.user.id)))
app.put('/api/progress/:movieId', auth, (req, res) => {
  const movieId = Number(req.params.movieId), percent = Number(req.body.percent)
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) return res.status(400).json({ error: 'Tiến độ phải từ 0 đến 100.' })
  if (!db.prepare("SELECT id FROM movies WHERE id=? AND status='published'").get(movieId)) return res.status(404).json({ error: 'Không tìm thấy phim.' })
  db.prepare('INSERT INTO progress(user_id,movie_id,percent) VALUES (?,?,?) ON CONFLICT(user_id,movie_id) DO UPDATE SET percent=excluded.percent,updated_at=CURRENT_TIMESTAMP').run(req.user.id, movieId, percent)
  res.sendStatus(204)
})

app.get('/api/admin/movies', auth, admin, (_req, res) => res.json(listMovies('1=1')))
app.get('/api/admin/jobs', auth, admin, (_req, res) => res.json(db.prepare('SELECT * FROM jobs ORDER BY id DESC').all()))
app.post('/api/admin/movies', auth, admin, (req, res) => {
  const title = cleanText(req.body.title), year = Number(req.body.year), duration = Number(req.body.durationMinutes || 0), summary = cleanText(req.body.summary, 2000), genreIds = [...new Set((req.body.genreIds || []).map(Number))]
  if (!title || !Number.isInteger(year) || year < 1888 || year > 2100 || !genreIds.length) return res.status(400).json({ error: 'Tên, năm và ít nhất một thể loại là bắt buộc.' })
  db.exec('BEGIN')
  try { const result = db.prepare('INSERT INTO movies(title,summary,year,duration_minutes) VALUES (?,?,?,?)').run(title, summary, year, duration); const insert = db.prepare('INSERT INTO movie_genres(movie_id,genre_id) VALUES (?,?)'); genreIds.forEach((id) => insert.run(result.lastInsertRowid, id)); db.exec('COMMIT'); res.status(201).json({ id: Number(result.lastInsertRowid) }) } catch { db.exec('ROLLBACK'); res.status(400).json({ error: 'Dữ liệu phim không hợp lệ.' }) }
})
app.patch('/api/admin/movies/:id', auth, admin, (req, res) => {
  const movie = db.prepare('SELECT * FROM movies WHERE id=?').get(Number(req.params.id)); if (!movie) return res.status(404).json({ error: 'Không tìm thấy phim.' })
  const status = req.body.status || movie.status
  if (!['draft','ready','published','failed'].includes(status) || (status === 'published' && !movie.hls_path)) return res.status(400).json({ error: 'Chỉ có thể xuất bản phim đã xử lý xong.' })
  db.prepare('UPDATE movies SET title=?,summary=?,year=?,duration_minutes=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(cleanText(req.body.title) || movie.title, cleanText(req.body.summary, 2000) || movie.summary, Number(req.body.year) || movie.year, Number(req.body.durationMinutes) || movie.duration_minutes, status, movie.id)
  res.json({ ok: true })
})
app.delete('/api/admin/movies/:id', auth, admin, (req, res) => { db.prepare('DELETE FROM movies WHERE id=?').run(Number(req.params.id)); res.sendStatus(204) })

const upload = multer({ dest: incoming, limits: { fileSize: 20 * 1024 * 1024 * 1024, files: 1 } })
const uploadKinds = {
  poster: { mime: /^image\/(jpeg|png|webp)$/, ext: new Set(['.jpg','.jpeg','.png','.webp']), dir: 'posters' },
  subtitle: { mime: /^(text\/vtt|application\/x-subrip|text\/plain)$/, ext: new Set(['.vtt','.srt']), dir: 'subtitles' },
  video: { mime: /^video\/(mp4|quicktime|x-matroska)$/, ext: new Set(['.mp4','.mov','.mkv']), dir: 'sources' }
}
app.post('/api/admin/movies/:id/upload/:kind', auth, admin, upload.single('file'), (req, res) => {
  const movie = db.prepare('SELECT * FROM movies WHERE id=?').get(Number(req.params.id)), kind = uploadKinds[req.params.kind]
  if (!movie || !kind || !req.file || !kind.mime.test(req.file.mimetype) || !kind.ext.has(extname(req.file.originalname).toLowerCase())) { if (req.file) unlinkSync(req.file.path); return res.status(400).json({ error: 'File hoặc loại upload không hợp lệ.' }) }
  const extension = extname(basename(req.file.originalname)).toLowerCase(), relative = `${kind.dir}/${movie.id}-${randomUUID()}${extension}`, target = join(storage, relative)
  mkdirSync(dirname(target), { recursive: true }); renameSync(req.file.path, target)
  if (req.params.kind === 'video') { db.prepare("UPDATE movies SET status='processing',error=NULL WHERE id=?").run(movie.id); db.prepare('INSERT INTO jobs(movie_id,source_path) VALUES (?,?)').run(movie.id, target) }
  else {
    let stored = relative.replaceAll('\\','/')
    if (req.params.kind === 'subtitle' && extension === '.srt') {
      const vttTarget = target.slice(0, -4) + '.vtt'
      writeFileSync(vttTarget, `WEBVTT\n\n${readFileSync(target, 'utf8').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')}`)
      unlinkSync(target); stored = stored.slice(0, -4) + '.vtt'
    }
    db.prepare(`UPDATE movies SET ${req.params.kind}_path=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(stored, movie.id)
  }
  res.status(201).json({ ok: true })
})
app.post('/api/admin/jobs/:id/retry', auth, admin, (req, res) => { const result = db.prepare("UPDATE jobs SET status='queued',error=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='failed'").run(Number(req.params.id)); result.changes ? res.sendStatus(204) : res.status(400).json({ error: 'Job không thể chạy lại.' }) })

app.use('/media', express.static(storage, { fallthrough: false, setHeaders(res, path) { if (path.endsWith('.m3u8')) res.type('application/vnd.apple.mpegurl'); if (path.endsWith('.ts')) res.type('video/mp2t'); res.setHeader('Cache-Control', path.endsWith('.m3u8') ? 'no-cache' : 'public, max-age=31536000, immutable') } }))
app.use(express.static(join(root, 'admin', 'dist')))
app.use((error, _req, res, _next) => { console.error(error); res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 500).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'File vượt quá giới hạn.' : 'Lỗi máy chủ.' }) })

const port = Number(process.env.PORT || 4000)
app.listen(port, () => console.log(`Cinecue API: http://localhost:${port}`))
