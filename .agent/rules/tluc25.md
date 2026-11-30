---
trigger: always_on
---

# QUY TẮC AN TOÀN BẮT BUỘC CHO DỰ ÁN TLUC25

Dự án này là website ôn thi Tluc25 dành cho sinh viên (HTML/CSS/JS thuần, chạy trong một file duy nhất `index.html`, backend Supabase, đăng tải công khai trên GitHub Pages). Mọi hành động chỉnh sửa của Agent PHẢI tuân thủ tuyệt đối các quy tắc dưới đây.

## 1. Bảo toàn toàn bộ chức năng hiện có
Không được làm hỏng, xóa bớt hoặc vô hiệu hóa bất kỳ tính năng nào sau đây:
- Cơ chế phân quyền **Admin / Khách** (ẩn hiện nút thêm/sửa/xóa đúng theo quyền).
- **Cổng câu hỏi đầu vào** (intro gate) và cơ chế lưu trạng thái phiên.
- Chuyển đổi **tab Tài liệu / Ôn tập** theo từng môn học và điều hướng hash route.
- **Bộ đếm lượt xem / lượt tải** và bảng xếp hạng xu hướng tuần.
- **Trợ lý AI TanLuc** (khung chat nổi, gọi Edge Function, giới hạn ký tự).
- Toàn bộ logic đọc, ghi, đồng bộ dữ liệu với **Supabase**.
- *Lưu ý kỹ thuật:* Trước khi đổi tên bất kỳ `id`, `class`, `data-*` hoặc cấu trúc thẻ HTML nào để làm đẹp CSS, PHẢI kiểm tra toàn bộ phần `<script>` để chắc chắn không có đoạn JavaScript nào đang truy vấn (`getElementById`, `querySelector`, `classList`) tới phần tử đó. Nếu bắt buộc đổi, phải cập nhật đồng bộ cả HTML, CSS và JS.

## 2. Bảo mật tuyệt đối (Repo công khai)
- **TUYỆT ĐỐI KHÔNG** sửa, xóa, thay thế hoặc di chuyển `SUPABASE_URL` và `SUPABASE_ANON_KEY` đang hoạt động trong `index.html`.
- **TUYỆT ĐỐI KHÔNG** thêm `service_role` key của Supabase, Gemini API key, mật khẩu admin cứng hoặc bất kỳ khóa bí mật nào vào mã nguồn frontend hay file log/quy tắc.
- Không in giá trị khóa bí mật ra console hoặc file công khai.

## 3. Phạm vi chỉnh sửa có kiểm soát
- **Chỉ chỉnh sửa giao diện (HTML cấu trúc hiển thị & CSS)** khi người dùng yêu cầu cải tiến UI.
- **KHÔNG** tự ý thay đổi cấu trúc bảng dữ liệu Supabase, tên hàm RPC, endpoint API, hay tích hợp API bên thứ ba mới nếu chưa hỏi và được người dùng đồng ý rõ ràng.
- **KHÔNG** xóa, đổi tên file `index.html` và **KHÔNG** tách dự án sang React/Vue/Vite/build tool phức tạp trừ khi người dùng yêu cầu trực tiếp.

## 4. Sao lưu bắt buộc trước khi sửa lớn
- Trước mọi đợt chỉnh sửa lớn (thay đổi bố cục nhiều khu vực hoặc viết lại nhiều CSS), PHẢI nhắc hoặc thực hiện tạo một commit Git riêng (ví dụ: `git commit -m "backup: truoc khi sua giao dien ..."`) hoặc bản sao lưu an toàn để người dùng có thể quay lại trạng thái cũ ngay lập tức nếu xảy ra lỗi.

## 5. Chuẩn trải nghiệm người dùng
- Giữ **100% giao diện hiển thị bằng tiếng Việt** tự nhiên, rõ ràng (không để sót chữ tiếng Anh ở nút bấm, thông báo, placeholder).
- Mọi thay đổi giao diện PHẢI hoạt động tốt và đẹp trên cả **điện thoại (mobile)** lẫn **máy tính (desktop)**.
- Mọi thay đổi màu sắc PHẢI hỗ trợ đầy đủ cả **chế độ Sáng (Light Mode)** và **chế độ Tối (Dark Mode)**.
