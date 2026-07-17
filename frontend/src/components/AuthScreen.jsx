import { useEffect, useState } from 'react'
import { request } from '../api.js'

export default function AuthScreen({ onAuthenticated }) {
  const [registering, setRegistering] = useState(false), [genres, setGenres] = useState([]), [error, setError] = useState('')
  useEffect(() => { request('/api/genres').then(setGenres).catch((e) => setError(e.message)) }, [])
  async function submit(event) {
    event.preventDefault(); setError('')
    const data = new FormData(event.currentTarget)
    const body = registering ? { name: data.get('name'), email: data.get('email'), password: data.get('password'), genreIds: data.getAll('genres').map(Number) } : { email: data.get('email'), password: data.get('password') }
    try { await request(`/api/auth/${registering ? 'register' : 'login'}`, { method: 'POST', body: JSON.stringify(body) }); onAuthenticated() } catch (e) { setError(e.message) }
  }
  return <main className="auth-screen"><form className="auth-card" onSubmit={submit}><p className="auth-brand">CINECUE</p><h1>{registering ? 'Tạo hồ sơ xem phim' : 'Chào mừng trở lại'}</h1><p>{registering ? 'Chọn ít nhất ba thể loại để Cinecue bắt đầu hiểu gu của bạn.' : 'Đăng nhập để xem tiếp và nhận gợi ý riêng.'}</p>{registering && <label>Họ tên<input name="name" required minLength="2" autoComplete="name" /></label>}<label>Email<input name="email" type="email" required autoComplete="email" /></label><label>Mật khẩu<input name="password" type="password" minLength="8" required autoComplete={registering ? 'new-password' : 'current-password'} /></label>{registering && <fieldset><legend>Thể loại yêu thích</legend><div className="genre-checks">{genres.map((genre) => <label key={genre.id}><input type="checkbox" name="genres" value={genre.id} />{genre.name}</label>)}</div></fieldset>}<button className="primary" type="submit">{registering ? 'Tạo tài khoản' : 'Đăng nhập'}</button><p className="form-error" role="alert">{error}</p><button className="text-button" type="button" onClick={() => { setRegistering(!registering); setError('') }}>{registering ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}</button></form></main>
}
