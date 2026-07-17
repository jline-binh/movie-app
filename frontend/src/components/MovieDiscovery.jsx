import { mediaUrl } from '../api.js'

export default function MovieDiscovery({ filteredMovies, genre, genres, setGenre, watchlist, onPlay, onToggleWatchlist, onClearFilters }) {
  return (
    <section id="discover" aria-labelledby="for-you-heading">
      <div className="section-heading"><div><p>Hiểu sở thích của bạn</p><h2 id="for-you-heading">Dành cho bạn</h2></div></div>
      <div className="filters" role="group" aria-label="Lọc theo thể loại">
        {genres.map((item) => <button className={genre === item ? 'selected' : ''} type="button" onClick={() => setGenre(item)} key={item}>{item}</button>)}
      </div>
      {filteredMovies.length ? (
        <div className="movie-grid">
          {filteredMovies.map((movie) => (
            <article className="movie-card" key={movie.id}>
              <button className="movie-image" type="button" onClick={() => onPlay(movie)} aria-label={`Xem ${movie.title}`}>
                {movie.posterUrl ? <img src={mediaUrl(movie.posterUrl)} alt={`Poster phim ${movie.title}`} loading="lazy" /> : <span className="poster-placeholder">{movie.title}</span>}
                <span className="match">{movie.match}% phù hợp</span>
              </button>
              <div className="movie-copy">
                <div><h3>{movie.title}</h3><p>{movie.year} · {movie.genre}</p></div>
                <button className={watchlist.has(movie.id) ? 'saved' : ''} type="button" onClick={() => onToggleWatchlist(movie)} aria-pressed={watchlist.has(movie.id)} aria-label={`${watchlist.has(movie.id) ? 'Bỏ' : 'Thêm'} ${movie.title} ${watchlist.has(movie.id) ? 'khỏi' : 'vào'} danh sách`}>
                  <span aria-hidden="true">{watchlist.has(movie.id) ? '✓' : '+'}</span>
                </button>
              </div>
              <p className="reason">{movie.reason}</p>
            </article>
          ))}
        </div>
      ) : <div className="empty"><h3>Chưa tìm thấy phim phù hợp</h3><p>Thử từ khóa ngắn hơn hoặc chọn “Tất cả”.</p><button type="button" onClick={onClearFilters}>Xóa bộ lọc</button></div>}
    </section>
  )
}
