export default function ContinueWatching({ movies, onPlay }) {
  return (
    <section aria-labelledby="continue-heading">
      <div className="section-heading"><div><p>Tối nay, xem tiếp</p><h2 id="continue-heading">Tiếp tục xem</h2></div><a href="#discover">Xem tất cả</a></div>
      <div className="continue-row">
        {movies.filter((movie) => movie.progress).map((movie) => (
          <article className="continue-card" key={movie.id}>
            <button type="button" onClick={() => onPlay(movie)} aria-label={`Tiếp tục xem ${movie.title}`}>
              {movie.posterUrl ? <img src={new URL(movie.posterUrl, import.meta.env.VITE_API_URL || 'http://localhost:4000').href} alt="" /> : <span className="poster-placeholder">{movie.title}</span>}
              <span className="play" aria-hidden="true">▶</span>
            </button>
            <div className="continue-copy"><strong>{movie.title}</strong><span>{movie.progress}% đã xem</span></div>
            <progress value={movie.progress} max="100" aria-label={`Đã xem ${movie.progress}%`}>{movie.progress}%</progress>
          </article>
        ))}
      </div>
    </section>
  )
}
