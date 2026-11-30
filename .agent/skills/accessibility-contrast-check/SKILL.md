---
name: accessibility-contrast-check
description: Kiểm tra độ tương phản màu sắc (WCAG AA) cho cả Light Mode và Dark Mode, trạng thái focus, nhãn nút và khả năng đọc lâu không mỏi mắt.
---

# Accessibility & Contrast Check

Rà soát giao diện theo chuẩn dễ đọc và thân thiện với người dùng:

## 1. Độ tương phản màu sắc (WCAG 2.1 AA)
- Chữ nội dung thường phải đạt tỷ lệ tương phản tối thiểu `4.5:1` so với màu nền.
- Chữ lớn (từ `18pt` hoặc `14pt` in đậm trở lên) và biểu tượng giao diện đạt tối thiểu `3:1`.
- Kiểm tra riêng biệt cả hai chế độ **Light Mode** và **Dark Mode** — đặc biệt chú ý chữ phụ (lượt xem, lượt tải, placeholder trong ô tìm kiếm) và nhãn trên nút màu nhấn.

## 2. Trạng thái tương tác rõ ràng
- Mọi nút bấm, liên kết, ô nhập phải có trạng thái `:hover`, `:active` và `:focus-visible` dễ nhận biết.
- Không xóa `outline` của `:focus` nếu chưa thay bằng viền focus tùy chỉnh rõ ràng.

## 3. Ngữ nghĩa HTML & Nhãn hỗ trợ
- Nút chỉ có icon (ví dụ nút chuyển Dark Mode, nút đóng khung chat, nút tải xuống) phải có thuộc tính `aria-label` bằng tiếng Việt rõ ràng.
- Không chỉ dùng màu sắc để phân biệt trạng thái (ví dụ tab đang chọn nên kết hợp màu sắc + độ đậm chữ hoặc gạch chân/nền).
