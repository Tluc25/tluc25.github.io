---
name: minimalism-ui
description: Áp dụng phong cách thiết kế tối giản (Minimalism UI) giúp trang web học tập gọn gàng, ít màu, nhiều khoảng thở, tập trung vào nội dung tài liệu và đẹp ở cả chế độ sáng lẫn tối.
---

# Minimalism UI

Biến giao diện thành không gian học tập yên tĩnh, rõ ràng và không gây mỏi mắt khi ôn thi lâu.

## Nguyên tắc cốt lõi
1. **Bỏ mọi chi tiết trang trí thừa:** Nếu một đường kẻ, hộp nền, nhãn phụ hoặc biểu tượng không giúp người dùng hiểu nhanh hơn hoặc thao tác dễ hơn, hãy loại bỏ hoặc ẩn bớt.
2. **Ít màu, 1 màu nhấn duy nhất:**
   - **Light Mode:** Nền chính trắng ngà hoặc xám rất nhạt (`#FAFAFA` hoặc `#F8FAFC`), nền thẻ trắng tinh (`#FFFFFF`), chữ chính than đậm (`#111827`), chữ phụ xám trung tính (`#6B7280`), viền siêu mảnh (`#E5E7EB`).
   - **Dark Mode:** Tuyệt đối tránh nền đen tuyệt đối `#000000` kết hợp chữ trắng chói `#FFFFFF`. Dùng nền than sâu (`#0F1115` hoặc `#111318`), nền thẻ nâng nhẹ (`#181B22`), chữ chính trắng dịu (`#F3F4F6`), chữ phụ (`#9CA3AF`), viền mảnh (`rgba(255,255,255,0.08)`).
   - **Màu nhấn (Accent):** Chọn 1 màu nhấn duy nhất (ví dụ xanh dương học thuật hoặc xanh ngọc trầm) cho nút hành động chính, tab đang chọn và liên kết nổi bật.
3. **Thẻ tài liệu (Document Card) tối giản:**
   - Mỗi thẻ chỉ hiển thị thông tin thiết yếu theo thứ tự: Tiêu đề tài liệu → Thông tin phụ ngắn gọn (môn/loại/lượt xem & tải) → Nút hành động gọn gàng.
   - Không chia quá nhiều khung nhỏ bên trong một thẻ.
4. **Icon đơn giản, đồng bộ:**
   - Dùng icon nét mảnh (outline/stroke đồng nhất `1.5px` hoặc `1.75px` dạng SVG gọn nhẹ).
   - Không trộn lẫn icon nét mảnh với icon màu mè kiểu 3D hoặc hoạt hình.
5. **Tạo khoảng thở (Whitespace):**
   - Tăng `padding` bên trong thẻ (`16px`–`20px`) và khoảng cách giữa các thẻ (`12px`–`16px`).
   - Thanh điều hướng (Header) giữ gọn một hàng, không nhồi nhét quá nhiều nút nổi bật cùng lúc.
