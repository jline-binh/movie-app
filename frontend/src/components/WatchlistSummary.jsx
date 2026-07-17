export default function WatchlistSummary({ count }) {
  return (
    <section id="watchlist" className="watchlist-section" aria-labelledby="watchlist-heading">
      <div><p>Đã lưu cho lúc rảnh</p><h2 id="watchlist-heading">Danh sách của bạn</h2></div>
      <p>{count ? `${count} phim đang chờ bạn.` : 'Danh sách đang trống. Thêm một phim từ mục Dành cho bạn.'}</p>
    </section>
  )
}
