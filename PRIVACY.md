# Chính sách quyền riêng tư — HIS Auto-Fill Side Panel

**Cập nhật lần cuối:** Tháng 12/2026

Tiện ích mở rộng **HIS Auto-Fill Side Panel** là công cụ hỗ trợ nhập liệu nhanh các mẫu biểu mẫu, mã bệnh ICD-10, bộ chỉ định dịch vụ và đơn thuốc mẫu do chính nhân viên y tế tạo ra trên hệ thống phần mềm quản lý bệnh viện (HIS) nền web.

## 1. Dữ liệu được xử lý
* **Thông tin tài khoản đăng nhập:** Tên đăng nhập/Email và mật khẩu được xác thực trực tiếp qua **Firebase Authentication** để phân tách kho mẫu cá nhân giữa các bác sĩ/nhân viên. Tiện ích không lưu mật khẩu dạng văn bản thuần.
* **Mẫu nhập liệu do người dùng tự tạo:** Các kịch bản, biểu mẫu, danh mục mã ICD-10, dịch vụ, đơn thuốc mẫu và cấu hình ánh xạ ô nhập liệu (CSS Selector) được lưu cục bộ trên trình duyệt (`chrome.storage.local`) và đồng bộ lên **Firebase Realtime Database** theo kho riêng của từng tài khoản khi bật tính năng đồng bộ.
* **Không thu thập dữ liệu bệnh nhân:** Tiện ích chỉ đọc/điền các trường trên trang HIS khi người dùng chủ động nhấn nút thao tác (Chụp ca, Điền mẫu, Ghi ca). Tiện ích **không** tự động thu thập, lưu trữ hay gửi hồ sơ cá nhân của bệnh nhân tới máy chủ bên thứ ba.

## 2. Mục đích sử dụng quyền trình duyệt
* `sidePanel`: Hiển thị giao diện điều khiển tiện ích ở thanh bên trình duyệt.
* `storage`: Lưu trữ mẫu nhập liệu và cài đặt người dùng cục bộ.
* `tabs`, `activeTab`, `scripting` và quyền truy cập trang web (`<all_urls>`): Cho phép người dùng chọn ô nhập liệu và tự động điền mẫu vào các hệ thống HIS nội bộ (thường chạy trên nhiều địa chỉ IP nội bộ hoặc tên miền khác nhau tùy đơn vị).

## 3. Chia sẻ dữ liệu với bên thứ ba
Tiện ích **không** bán, cho thuê hoặc chia sẻ dữ liệu người dùng cho bất kỳ đơn vị quảng cáo hay bên thứ ba nào. Dữ liệu đồng bộ chỉ được truyền tải bảo mật qua giao thức HTTPS tới hạ tầng Firebase của quản trị viên hệ thống.

## 4. Quyền xóa dữ liệu & Liên hệ
Người dùng có thể xóa toàn bộ dữ liệu cục bộ bằng cách bấm **Đăng xuất** hoặc gỡ cài đặt tiện ích. Mọi yêu cầu hỗ trợ hoặc xóa tài khoản, vui lòng liên hệ quản trị viên qua kho lưu trữ GitHub: https://github.com/qtrungyb/his