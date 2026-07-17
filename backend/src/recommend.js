export function recommendationsFor(db, userId) {
  const preferred = new Set(db.prepare('SELECT genre_id FROM user_genres WHERE user_id=?').all(userId).map((r) => r.genre_id))
  const rows = db.prepare(`
    SELECT m.*, GROUP_CONCAT(g.id) genre_ids, GROUP_CONCAT(g.name, ', ') genres,
      COALESCE(p.percent,0) progress, CASE WHEN w.movie_id IS NULL THEN 0 ELSE 1 END saved
    FROM movies m JOIN movie_genres mg ON mg.movie_id=m.id JOIN genres g ON g.id=mg.genre_id
    LEFT JOIN progress p ON p.movie_id=m.id AND p.user_id=?
    LEFT JOIN watchlist w ON w.movie_id=m.id AND w.user_id=?
    WHERE m.status='published' GROUP BY m.id
  `).all(userId, userId)
  // ponytail: rule scoring is enough locally; replace with offline ranking only when catalog/user volume proves it inadequate.
  return rows.map((movie) => {
    const names = movie.genres.split(', ')
    const matches = movie.genre_ids.split(',').filter((id) => preferred.has(Number(id))).length
    let match = 55 + matches * 25 + (movie.saved ? 8 : 0) + (movie.progress > 0 && movie.progress < 90 ? 6 : 0) - (movie.progress >= 90 ? 35 : 0)
    match = Math.max(1, Math.min(99, match))
    const reason = matches ? `Vì bạn yêu thích ${names.find((_, index) => preferred.has(Number(movie.genre_ids.split(',')[index]))) || names[0]}.` : movie.saved ? 'Vì phim này nằm trong danh sách của bạn.' : 'Một lựa chọn nổi bật trong thư viện Cinecue.'
    return { ...movie, match, reason }
  }).sort((a, b) => b.match - a.match || b.year - a.year)
}
