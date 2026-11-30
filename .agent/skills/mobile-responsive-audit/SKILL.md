---
name: mobile-responsive-audit
description: Kiểm tra và tối ưu giao diện responsive cho điện thoại (360px đến 430px), đảm bảo không tràn ngang, nút dễ bấm bằng ngón tay, tab và khung chat hoạt động mượt trên màn hình nhỏ.
---

# Mobile Responsive Audit

Khi kiểm tra hoặc tối ưu giao diện cho điện thoại, thực hiện đầy đủ các tiêu chí sau:

## 1. Chống tràn màn hình ngang (Zero Horizontal Overflow)
- Kiểm tra mọi phần tử ở kích thước viewport `360px`, `390px` và `430px`.
- Đảm bảo không xuất hiện thanh cuộn ngang ngoài ý muốn (`overflow-x`).
- Tiêu đề tài liệu dài, URL hoặc tên file không dấu cách phải tự xuống dòng gọn (`overflow-wrap: anywhere` hoặc cắt 2 dòng bằng `-webkit-line-clamp`).

## 2. Kích thước vùng chạm (Touch Targets)
- Mọi nút bấm, thẻ tab (`Tài liệu` / `Ôn tập`), nút đóng modal và nút mở trợ lý AI `TanLuc` phải có vùng chạm tối thiểu `44x44px`.
- Khoảng cách giữa hai nút nằm cạnh nhau tối thiểu `8px` để tránh bấm nhầm.

## 3. Thanh điều hướng, Tab & Modal trên di động
- Header không bị xuống dòng lộn xộn; ưu tiên bố cục gọn gàng hoặc thanh cuộn ngang mượt (`overflow-x: auto`) cho danh sách bộ lọc/môn học.
- Khung chat nổi của trợ lý AI `TanLuc` khi mở trên điện thoại phải chiếm kích thước hợp lý (gần toàn màn hình hoặc bottom-sheet), không bị bàn phím ảo che mất ô nhập tin nhắn và luôn có nút đóng dễ bấm.
- Ô nhập liệu (`input`, `textarea`) nên đặt `font-size` tối thiểu `16px` để tránh trình duyệt iOS Safari tự động phóng to màn hình khi bấm gõ.

## 4. Quy trình báo cáo khi kiểm tra
- Liệt kê từng lỗi tìm thấy theo mức độ: Nghiêm trọng (che nút/vỡ bố cục) → Trung bình (chữ quá nhỏ/chật chội) → Nhỏ (căn lề chưa đều).
- Đề xuất đoạn CSS sửa gọn, không làm hỏng bố cục trên desktop.
