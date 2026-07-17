import { useEffect, useRef } from 'react'
import Hls from 'hls.js'
import { mediaUrl } from '../api.js'

export default function PlayerDialog({ dialogRef, movie, onProgress }) {
  const videoRef = useRef(null)
  useEffect(() => {
    const video = videoRef.current, source = mediaUrl(movie?.streamUrl)
    if (!video || !source) return
    if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = source
    else if (Hls.isSupported()) { const hls = new Hls(); hls.loadSource(source); hls.attachMedia(video); return () => hls.destroy() }
  }, [movie])
  function saveProgress() { const video = videoRef.current; if (movie && video?.duration) onProgress(movie.id, Math.min(100, Math.round(video.currentTime / video.duration * 100))) }
  return (
    <dialog ref={dialogRef} onClick={(event) => event.target === dialogRef.current && dialogRef.current.close()}>
      <button className="dialog-close" type="button" onClick={() => dialogRef.current.close()} aria-label="Đóng">×</button>
      <p>Đang xem</p><h2>{movie?.title || 'Phim'}</h2>{movie?.streamUrl ? <video ref={videoRef} className="player" controls onPause={saveProgress} onEnded={saveProgress}>{movie.subtitleUrl && <track kind="subtitles" src={mediaUrl(movie.subtitleUrl)} srcLang="vi" label="Tiếng Việt" default />}</video> : <div className="player"><span>Video đang được xử lý hoặc chưa được tải lên.</span></div>}
    </dialog>
  )
}
