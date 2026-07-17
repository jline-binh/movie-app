import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db } from './db.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
if (spawnSync(ffmpeg, ['-version'], { stdio: 'ignore' }).error) {
  console.error('Không tìm thấy FFmpeg. Cài FFmpeg hoặc đặt FFMPEG_PATH.')
  process.exit(1)
}

function run(job) {
  const out = join(root, 'storage', 'hls', String(job.movie_id))
  mkdirSync(out, { recursive: true })
  db.prepare("UPDATE jobs SET status='processing',attempts=attempts+1,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(job.id)
  return new Promise((resolve) => {
    const child = spawn(ffmpeg, ['-y','-i',job.source_path,'-filter_complex','[0:v]split=2[v0][v1];[v0]scale=w=1280:h=-2[v0out];[v1]scale=w=854:h=-2[v1out]','-map','[v0out]','-map','0:a?','-map','[v1out]','-map','0:a?','-c:v','libx264','-c:a','aac','-b:v:0','2800k','-b:v:1','1400k','-var_stream_map','v:0,a:0 v:1,a:1','-master_pl_name','master.m3u8','-hls_time','6','-hls_playlist_type','vod','-hls_segment_filename',join(out,'v%v-%05d.ts'),join(out,'v%v.m3u8')], { stdio: ['ignore','ignore','pipe'] })
    let error = ''; child.stderr.on('data', (data) => { error = (error + data).slice(-4000) })
    child.on('close', (code) => {
      if (code === 0) { db.prepare("UPDATE jobs SET status='done',error=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(job.id); db.prepare("UPDATE movies SET status='ready',hls_path=?,error=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(`hls/${job.movie_id}/master.m3u8`, job.movie_id) }
      else { db.prepare("UPDATE jobs SET status='failed',error=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(error || `FFmpeg exited ${code}`, job.id); db.prepare("UPDATE movies SET status='failed',error=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(error || `FFmpeg exited ${code}`, job.movie_id) }
      resolve()
    })
  })
}

console.log('Cinecue worker đang chờ job...')
while (true) {
  const job = db.prepare("SELECT * FROM jobs WHERE status='queued' ORDER BY id LIMIT 1").get()
  if (job) await run(job)
  else await new Promise((resolve) => setTimeout(resolve, 2000))
}
