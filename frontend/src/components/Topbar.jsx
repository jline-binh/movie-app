export default function Topbar({ query, setQuery, watchlistCount, user, onLogout }) {
  return (
    <header className="topbar">
      <a className="brand" href="#main" aria-label="Cinecue, trang chủ">CINECUE</a>
      <nav aria-label="Điều hướng chính">
        <a className="active" href="#discover">Khám phá</a>
        <a href="#watchlist">Danh sách <span>{watchlistCount}</span></a>
      </nav>
      <label className="search">
        <span className="sr-only">Tìm phim</span>
        <span aria-hidden="true">⌕</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm phim..." />
      </label>
      <button className="profile" type="button" onClick={onLogout} aria-label={`Đăng xuất tài khoản ${user.name}`} title="Đăng xuất">{user.name.slice(0, 2).toLocaleUpperCase('vi')}</button>
    </header>
  )
}
