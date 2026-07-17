import { useEffect, useMemo, useRef, useState } from 'react'
import { request } from './api.js'
import AuthScreen from './components/AuthScreen.jsx'
import ContinueWatching from './components/ContinueWatching.jsx'
import Hero from './components/Hero.jsx'
import MovieDiscovery from './components/MovieDiscovery.jsx'
import PlayerDialog from './components/PlayerDialog.jsx'
import Topbar from './components/Topbar.jsx'
import WatchlistSummary from './components/WatchlistSummary.jsx'

export default function App() {
  const [user, setUser] = useState(undefined)
  const [movies, setMovies] = useState([])
  const [genres, setGenres] = useState(['Tất cả'])
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('Tất cả')
  const [watchlist, setWatchlist] = useState(new Set())
  const [notice, setNotice] = useState('')
  const [selectedMovie, setSelectedMovie] = useState(null)
  const dialogRef = useRef(null)

  async function load() {
    try {
      const me = await request('/api/auth/me')
      const [recommendations, genreRows, saved, progress] = await Promise.all([request('/api/recommendations'), request('/api/genres'), request('/api/watchlist'), request('/api/progress')])
      const progressMap = new Map(progress.map((row) => [row.movieId, row.percent]))
      setUser(me); setMovies(recommendations.map((movie) => ({ ...movie, genre: movie.genres?.split(', ')[0] || '', progress: progressMap.get(movie.id) || 0 }))); setGenres(['Tất cả', ...genreRows.map((row) => row.name)]); setWatchlist(new Set(saved.map((row) => row.movieId)))
    } catch { setUser(null) }
  }
  useEffect(() => { load() }, [])

  const filteredMovies = useMemo(() => movies.filter((movie) =>
    (genre === 'Tất cả' || movie.genres?.split(', ').includes(genre)) &&
    movie.title.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')),
  ), [genre, query])

  async function toggleWatchlist(movie) {
    const saved = watchlist.has(movie.id)
    try { await request(`/api/watchlist/${movie.id}`, { method: 'PUT', body: JSON.stringify({ saved: !saved }) }); setWatchlist((current) => {
      const next = new Set(current)
      next.has(movie.id) ? next.delete(movie.id) : next.add(movie.id)
      return next
    }); setNotice(saved ? `Đã bỏ ${movie.title} khỏi danh sách.` : `Đã thêm ${movie.title} vào danh sách.`) } catch (error) { setNotice(error.message) }
  }

  function play(movie) {
    setSelectedMovie(movie)
    request(`/api/movies/${movie.id}`).then((detail) => setSelectedMovie({ ...movie, ...detail })).catch(() => {})
    queueMicrotask(() => dialogRef.current?.showModal())
  }

  function clearFilters() {
    setQuery('')
    setGenre('Tất cả')
  }

  if (user === undefined) return <main className="loading-state">Đang tải Cinecue…</main>
  if (!user) return <AuthScreen onAuthenticated={load} />

  return (
    <>
      <a className="skip-link" href="#main">Bỏ qua điều hướng</a>
      <Topbar query={query} setQuery={setQuery} watchlistCount={watchlist.size} user={user} onLogout={async () => { await request('/api/auth/logout', { method: 'POST' }); setUser(null) }} />
      <main id="main">
        <Hero movie={movies[0]} onPlay={play} />
        <div className="content-shell">
          <ContinueWatching movies={movies} onPlay={play} />
          <MovieDiscovery filteredMovies={filteredMovies} genre={genre} genres={genres} setGenre={setGenre} watchlist={watchlist} onPlay={play} onToggleWatchlist={toggleWatchlist} onClearFilters={clearFilters} />
          <WatchlistSummary count={watchlist.size} />
        </div>
      </main>
      <p className="toast" aria-live="polite">{notice}</p>
      <PlayerDialog dialogRef={dialogRef} movie={selectedMovie} onProgress={(movieId, percent) => request(`/api/progress/${movieId}`, { method: 'PUT', body: JSON.stringify({ percent }) }).catch(() => {})} />
    </>
  )
}
