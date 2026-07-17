import hero from '../assets/movies/hero-salt-horizon.webp'
import { mediaUrl } from '../api.js'

export default function Hero({ movie, onPlay }) {
  if (!movie) return <section className="hero empty-hero"><div className="hero-copy"><p className="recommendation">Thư viện đang chờ nội dung</p><h1>Chưa có phim</h1><p className="summary">Đăng nhập trang quản trị để tải lên và xuất bản bộ phim đầu tiên.</p></div></section>
  return (
    <section className="hero" style={{ '--hero': `url(${movie.posterUrl ? mediaUrl(movie.posterUrl) : hero})` }} aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="recommendation">{movie.reason}</p>
        <h1 id="hero-title">{movie.title}</h1>
        <p className="meta">{movie.year} · {movie.duration_minutes || 0} phút · {movie.genres}</p>
        <p className="summary">{movie.summary}</p>
        <div className="hero-actions">
          <button className="primary" type="button" onClick={() => onPlay(movie)}><span aria-hidden="true">▶</span> Xem ngay</button>
          <a className="secondary" href="#discover">Xem lý do gợi ý</a>
        </div>
      </div>
    </section>
  )
}
