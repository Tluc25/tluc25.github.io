---
name: single-file-performance
description: Giữ hiệu năng tải nhanh và mượt mà cho ứng dụng web một file index.html trên GitHub Pages, tránh thư viện nặng và tối ưu CSS/JS thuần.
---

# Single-File Web Performance

Đảm bảo trang web `index.html` tải tức thì ngay cả khi sinh viên dùng 4G yếu:

## 1. Không cài thêm thư viện cồng kềnh
- Ưu tiên CSS thuần và SVG nội tuyến gọn nhẹ.
- KHÔNG chèn thêm framework CSS/JS nặng (như Bootstrap, jQuery, thư viện animation lớn) qua CDN nếu có thể tự viết bằng vài chục dòng CSS thuần.
- Nếu tải Google Fonts, chỉ nạp tối đa 1 họ font với đúng các độ đậm cần dùng (`400;500;600;700`) kèm `display=swap` và thẻ `preconnect`.

## 2. CSS sạch và không dư thừa
- Khi sửa giao diện, dọn dẹp các rule CSS cũ không còn dùng trong thẻ `<style>` thay vì chỉ viết đè `!important` ở cuối file.
- Chỉ tạo hiệu ứng chuyển động trên các thuộc tính tối ưu GPU (`transform`, `opacity`), tránh animate `width`, `height`, `top`, `left` gây giật khung hình.

## 3. Tránh giật bố cục (Layout Shift)
- Giữ kích thước dự phòng (skeleton hoặc chiều cao tối thiểu) cho danh sách tài liệu và bảng xếp hạng khi đang chờ dữ liệu từ Supabase tải về để trang không bị nhảy giật.
