# Hướng Dẫn Chuyển Đổi Video

### Sử Dụng HandBrake

1. Tải HandBrake: https://handbrake.fr/
2. Mở video của bạn trong HandBrake
3. Chọn preset: "Fast 1080p30" hoặc "Web/Google - 1080p"
4. Trong tab "Video":
   - Video Codec: H.264 (x264)
   - Framerate: 30 fps
   - Quality: RF 22-28 (càng cao càng chất lượng, nhưng file lớn hơn)
5. Trong tab "Audio":
   - Codec: AAC
   - Bitrate: 128 kbps
6. Click "Start Encode"
7. Đổi tên file thành `hero-video.mp4` và đặt vào thư mục này

## Khuyến Nghị Kích Thước Video

- Độ phân giải: 1920x1080 (Full HD)
- Tỷ lệ khung hình: 16:9
- Framerate: 30 fps
- Video Codec: H.264 (libx264)
- Audio Codec: AAC
- Bitrate video: 2-5 Mbps
- Bitrate audio: 128 kbps
- Kích thước file: < 10MB (nếu có thể)
- Độ dài: 10-30 giây (video sẽ loop)

## Kiểm Tra Video Sau Khi Chuyển Đổi

Sau khi chuyển đổi, kiểm tra:
1. Video có phát được trong VLC không?
2. File size có hợp lý không (< 50MB)?
3. Refresh trang web và kiểm tra Console (F12) xem còn lỗi không

## Lưu Ý

- Video 154MB quá lớn, nên nén xuống < 10MB nếu có thể
- H.264 là codec được hỗ trợ rộng rãi nhất
- `movflags +faststart` giúp video phát ngay khi tải một phần

