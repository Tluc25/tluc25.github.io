---
name: design-taste-frontend
description: Áp dụng tư duy thiết kế giao diện web hiện đại, tinh tế, có gu thẩm mỹ rõ ràng, ưu tiên điện thoại và tối ưu khả năng đọc tiếng Việt cho ứng dụng học tập HTML/CSS/JS thuần. Dùng khi đánh giá UI, thiết kế lại bố cục, chọn màu sắc, chữ viết hoặc tinh chỉnh thành phần giao diện.
---

# Design Taste Frontend

Khi cải tiến giao diện cho dự án, luôn áp dụng bộ nguyên tắc thẩm mỹ sau để tạo cảm giác sản phẩm được chăm chút thủ công, tránh kiểu giao diện "AI tạo tự động" rập khuôn.

## 1. Tránh dấu hiệu "AI Generic"
- KHÔNG dùng dải màu gradient tím-xanh chói lòa làm nền chính hoặc phủ lên mọi nút bấm.
- KHÔNG dùng hiệu ứng kính mờ (glassmorphism) nặng nề hoặc đổ bóng phát sáng (neon glow) tràn lan.
- KHÔNG nhồi nhét emoji vào mọi tiêu đề hay nhãn nút.
- KHÔNG tạo các khối thẻ (card) quá nhiều viền dày lồng nhau.

## 2. Phân cấp chữ (Typography) & Tiếng Việt
- Ưu tiên font hỗ trợ đầy đủ dấu tiếng Việt sắc nét như `Be Vietnam Pro`, `Inter`, `Plus Jakarta Sans` hoặc hệ thống font chuẩn (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`).
- Phân cấp rõ ràng bằng cỡ chữ và độ đậm thay vì đổi quá nhiều màu:
  - Tiêu đề trang: `1.5rem` đến `2rem`, `font-weight: 700`, `line-height: 1.25`, `letter-spacing: -0.02em`.
  - Tiêu đề mục / tên môn: `1.125rem` đến `1.25rem`, `font-weight: 600`.
  - Nội dung chính: tối thiểu `15px`–`16px`, `line-height: 1.6` để dấu tiếng Việt không bị dính dòng.
  - Nhãn phụ (lượt xem, ngày đăng, danh mục): `0.8125rem`–`0.875rem`, màu chữ phụ dịu mắt.

## 3. Bố cục & Khoảng trắng (Spacing)
- Dùng hệ thống khoảng cách bội số của `4px` (`4, 8, 12, 16, 24, 32, 48px`).
- Giữ khoảng thở rộng giữa các khu vực chức năng; nội dung liên quan đặt gần nhau, nhóm khác nhau tách rõ ràng.
- Giới hạn độ rộng khung nội dung chính (`max-width: 1080px` đến `1200px`) và căn giữa trên màn hình lớn.

## 4. Màu sắc, Bo góc và Đổ bóng nhất quán
- Toàn bộ màu sắc phải khai báo qua biến CSS trong `:root` (và `[data-theme="dark"]` hoặc class dark mode hiện có của dự án).
- Dùng tối đa 3 nhóm màu chính: Màu nền (surface), Màu chữ (text chính/phụ), và 1 Màu nhấn (accent) cho hành động quan trọng nhất.
- Thống nhất bán kính bo góc: ví dụ nút/input `8px`–`10px`, thẻ (card) `12px`–`16px`, badge/pill `999px`.
- Ưu tiên viền mảnh (`1px solid`) độ tương phản thấp kết hợp đổ bóng rất nhẹ (`0 1px 2px` hoặc `0 4px 12px` độ mờ thấp) thay vì bóng đen nặng.

## 5. Chuyển động (Micro-interactions)
- Chỉ dùng chuyển động tinh tế (`150ms`–`220ms`, `cubic-bezier(0.2, 0, 0, 1)`) cho hover nút, mở tab, mở modal hoặc trạng thái active.
- Không lạm dụng hiệu ứng nảy, xoay hoặc chạy chữ gây phân tâm khi sinh viên đang đọc tài liệu ôn thi.

## 6. Mobile-First
- Thiết kế từ màn hình điện thoại (`360px`–`430px`) trước rồi mới mở rộng sang máy tính bảng và desktop.
- Mọi nút bấm, tab chuyển đổi phải đủ rộng để chạm thoải mái bằng ngón cái.
