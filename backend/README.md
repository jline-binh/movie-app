# Cinecue backend

Backend local độc lập gồm API, admin site, SQLite, media storage và worker FFmpeg. Frontend chỉ giao tiếp qua HTTP API.

## Yêu cầu

- Node.js 25+
- FFmpeg có trong `PATH` (kiểm tra bằng `ffmpeg -version`)

## Cài đặt và chạy

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm start
```

Mở terminal thứ hai:

```powershell
cd backend
npm run worker
```

Admin development:

```powershell
cd backend/admin
npm install
npm run dev
```

Frontend development:

```powershell
cd frontend
npm install
npm run dev
```

- Frontend: http://localhost:5173
- Admin: http://localhost:5174
- API: http://localhost:4000
- Admin mặc định: `admin@cinecue.local` / `change-this-password`; đổi trong `.env` trước lần chạy đầu.

Database được tạo tại `backend/data/cinecue.sqlite`. Media nằm trong `backend/storage/`. Hai thư mục không được commit.

## Quy trình nội dung

1. Admin tạo phim nháp và chọn thể loại.
2. Upload poster, phụ đề `.vtt`/`.srt` và video `.mp4`/`.mov`/`.mkv`.
3. Worker nhận job, tạo HLS hai mức chất lượng và chuyển trạng thái sang `ready`.
4. Admin chọn **Xuất bản**. Chỉ phim `published` xuất hiện trên frontend.

Chạy kiểm thử và build:

```powershell
cd backend
npm test
cd admin
npm run build
cd ../../frontend
npm run build
```

## API chính

- `/api/auth/register|login|logout|me`
- `/api/genres`, `/api/movies`, `/api/recommendations`
- `/api/watchlist`, `/api/progress`
- `/api/admin/movies`, `/api/admin/jobs/:id/retry`
- `/media/*`

## Docker để làm trên máy khác

Docker chưa được thêm vì máy hiện tại không có Docker. Bước tiếp theo là thêm Dockerfile cho API/admin và worker, Compose, healthcheck và volume cho `data/` cùng `storage/`. Chỉ chuyển SQLite sang PostgreSQL, filesystem sang MinIO và thêm Redis khi cần nhiều instance hoặc job queue bền vững; API contract không đổi.
