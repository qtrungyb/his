// =========================================================================
// TỪ ĐIỂN THÔNG BÁO & CHÚ THÍCH TẬP TRUNG — HIS AUTO-FILL
// =========================================================================
// CÁCH SỬA NHANH (chỉ cần sửa duy nhất tệp này rồi bấm Reload Extension):
// 1. Đổi thuật ngữ / cách xưng hô toàn bộ -> thêm cặp vào mục GLOSSARY.
// 2. Sửa từng câu cố định -> gõ câu mới vào dấu "" bên phải trong mục EXACT.
// 3. Sửa câu có biến động ({1}, {2}...) -> gõ câu mới vào dấu "" trong PATTERNS,
//    giữ nguyên các ký hiệu {1}, {2} (có thể đổi thứ tự nếu muốn).
// * Để trống "" nghĩa là giữ nguyên câu gốc mặc định.
// =========================================================================

(() => {
  if (self.HisTexts?.version === 1) return;

  // -----------------------------------------------------------------------
  // 1. ĐỔI HÀNG LOẠT THUẬT NGỮ / CÁCH XƯNG HÔ (áp dụng cho mọi thông báo)
  //    Bỏ dấu "//" ở đầu dòng ví dụ hoặc thêm cặp [từ cũ, từ mới] của bạn.
  // -----------------------------------------------------------------------
  const GLOSSARY = [
    // ['Kịch bản', 'Mẫu khám'],
    // ['kịch bản', 'mẫu khám'],
    // ['Người dùng', 'Bác sĩ'],
    // ['người dùng', 'bác sĩ'],
    // ['Bấm', 'Nhấn'],
    // ['bấm', 'nhấn'],
  ];

  // -----------------------------------------------------------------------
  // 2. CÂU THÔNG BÁO, CHÚ THÍCH, TOOLTIP & PLACEHOLDER CỐ ĐỊNH
  //    Cú pháp: "Câu gốc": "Câu mới",
  // -----------------------------------------------------------------------
  const EXACT = {
	"Tính năng chọn dòng từ Y lệnh chỉ dành cho Quản trị viên hoặc tài khoản được cấp quyền.": "",
    "Tài khoản chưa được Quản trị viên cấp quyền sử dụng Lấy từ Y lệnh.": "",
    "Bỏ chọn tất cả để ẩn nút Lấy từ Y lệnh với tài khoản này": "",
    "Đang tắt nút Lấy từ Y lệnh với tài khoản này": "",
	"Chọn các khối tự động đổ · bấm ▾ cạnh nút trên HIS để chọn từng dòng": "",
    "Cần giữ lại ít nhất 1 khối khi lấy từ Y lệnh.": "",
    "Không có nội dung phù hợp với các khối đã chọn trong Y lệnh.": "",
    "Chọn nhanh đoạn hoặc chạm chọn trực tiếp dòng dừng trong Y lệnh": "",
	"Lấy Y lệnh: chỉ lấy Lâm sàng từ đầu đến hết HA, mạch.": "",
    "Lấy Y lệnh: lấy đủ Lâm sàng đến trước mốc CLS.": "",
    "Chọn Đến HA, mạch để bỏ phần khám cơ quan bên dưới": "",
    "Đang bật: chỉ lấy Dấu hiệu lâm sàng từ đầu đến hết HA, mạch (bấm để lấy đủ)": "",
    "Đang lấy đủ đến trước mốc CLS (bấm để chỉ lấy từ đầu đến hết HA, mạch)": "",
    // --- THÔNG BÁO & TRẠNG THÁI (186 mục) ---
    "Bấm trực tiếp vào ô trên HIS...": "",
    "Đang ghi: 0 mục · 0 thuốc": "",
    "Đang chạy tự động...": "",
    "Đang quản lý kho của —": "",
    "Tự đồng bộ cho mọi máy & mọi Mã nhóm": "",
    "Sẵn sàng": "",
    "Mật khẩu nhập lại chưa khớp.": "",
    "Sẵn sàng kết nối trang HIS": "",
    "Đã cập nhật thứ tự kịch bản ghim (Alt+1..5).": "",
    "Đang kiểm tra bản chuẩn toàn viện...": "",
    "Chưa có bản chung — bấm \"Đặt làm chuẩn chung\" để chia sẻ": "",
    "Chưa có bản chuẩn toàn viện trên mây": "",
    "Chưa có bản nối HIS chung nào trên Firebase.": "",
    "Đã tải và áp dụng bản nối HIS chuẩn toàn viện.": "",
    "Máy này đang có đầy đủ kết nối.": "",
    "Không tải được bản chuẩn (kiểm tra mạng)": "",
    "Lỗi tải bản nối HIS chung.": "",
    "Chưa có ô HIS nào được nối để đặt làm chuẩn chung.": "",
    "Đang lưu bản chuẩn toàn viện...": "",
    "Đã đặt cấu hình nối HIS hiện tại làm chuẩn toàn viện.": "",
    "Lỗi đẩy bản chuẩn lên Firebase": "",
    "Không thể lưu bản nối HIS chung.": "",
    "Đang kết nối Firebase...": "",
    "Mất kết nối Firebase (đang thử lại)": "",
    "Đang lưu cục bộ trên máy này": "",
    "Tài khoản ở chế độ Chỉ bấm chạy nên không ghi lên mây.": "",
    "Đang lưu lên Firebase...": "",
    "Không đẩy được lên Firebase": "",
    "Lỗi khi đẩy dữ liệu lên Firebase.": "",
    "Đang tải dữ liệu từ Firebase...": "",
    "Lỗi kết nối Firebase": "",
    "Có thay đổi cục bộ — bấm \"Đặt làm chuẩn chung\" nếu muốn chia sẻ": "",
    "Đã hủy chọn ô.": "",
    "Bấm lần lượt các ô trên HIS, xong nhấn Esc.": "",
    "Không thể bật chế độ chọn ô.": "",
    "Mục này chưa được kết nối với HIS.": "",
    "Không tìm thấy phần tử này trên màn hình HIS đang mở.": "",
    "Đã tìm thấy và đánh dấu trên HIS.": "",
    "Đã tìm thấy trên HIS theo tên nhãn.": "",
    "Lỗi kiểm tra ô.": "",
    "Đang chạy kịch bản...": "",
    "Đã nối nút chuyển sang tab Kê đơn.": "",
    "Bỏ qua nút/bảng — hãy bấm vào ô nhập liệu trên HIS.": "",
    "Hãy mở tab hệ thống HIS trước khi bấm Ghi ca.": "",
    "Đang ghi ca khám... Hãy khám, chọn ICD và kê đơn bình thường.": "",
    "Chưa ghi nhận thao tác nào trên HIS.": "",
    "Đã dừng ghi. Đặt tên mặt bệnh rồi bấm Lưu.": "",
    "Đã hủy phiên ghi ca khám.": "",
    "Đang chụp Biểu mẫu, Mã bệnh, Dịch vụ và Toa thuốc trên HIS...": "",
    "Chưa phát hiện dữ liệu khám, mã bệnh, dịch vụ hay toa thuốc trên màn hình HIS này.": "",
    "Bỏ bớt mục không cần bằng nút × rồi bấm Cập nhật.": "",
    "Đã chụp xong. Gạch bỏ mục không cần (×) rồi bấm Lưu.": "",
    "Không thể chụp ca khám trên HIS.": "",
    "Hãy đặt tên cho kịch bản.": "",
    "Cần chọn ít nhất 1 phần để lưu.": "",
    "Bạn đã bỏ tích toàn bộ mục của bước này.": "",
    "Đã xóa kịch bản.": "",
    "Cần chọn ít nhất 1 bước.": "",
    "Hãy mở tab hệ thống HIS trước khi chạy kịch bản.": "",
    "Bạn đã bỏ tích toàn bộ thuốc.": "",
    "Hãy mở tab hệ thống HIS trước khi kê lại đơn cũ.": "",
    "Bạn đã bỏ tích toàn bộ mục.": "",
    "Bạn đã bỏ tích toàn bộ dịch vụ.": "",
    "Đang đọc biểu mẫu trên HIS...": "",
    "Chưa có ô nào chứa dữ liệu trên màn hình HIS này.": "",
    "Không thể đọc biểu mẫu trên HIS.": "",
    "Các ô đều đã có chữ (đang để \"Giữ\" trong Cài đặt).": "",
    "Lỗi kết nối trang HIS.": "",
    "Chưa có thao tác nào để hoàn tác.": "",
    "Lỗi hoàn tác.": "",
    "Đã xóa biểu mẫu.": "",
    "Đang quét thêm các ô có dữ liệu từ HIS...": "",
    "Không thấy ô nào có dữ liệu trên màn hình HIS này.": "",
    "Không thể quét thêm từ HIS.": "",
    "Hãy đặt tên cho biểu mẫu.": "",
    "Cần ít nhất 1 mục đã chọn ô hoặc có tên.": "",
    "Hãy kết nối 2 ô Mã bệnh trước để quét ngược từ HIS.": "",
    "Đang đọc mã bệnh đang chọn trên HIS...": "",
    "Chưa thấy mã bệnh nào được chọn trên màn hình HIS này.": "",
    "Đã quét mã bệnh từ HIS. Đặt tên rồi bấm Lưu.": "",
    "Không thể đọc mã bệnh từ HIS.": "",
    "Đã xóa bộ mã bệnh.": "",
    "Hãy đặt tên cho bộ mã bệnh.": "",
    "Cần nhập ít nhất Bệnh chính hoặc Bệnh phụ.": "",
    "Không tự nhận diện được ô Mã bệnh — hãy nối thủ công trong Cài đặt.": "",
    "Không thấy ô Bệnh chính/phụ trên trang HIS này.": "",
    "Lỗi khi chọn mã bệnh.": "",
    "Đang quét bảng Chỉ định dịch vụ trên HIS...": "",
    "Chưa thấy dịch vụ nào trong bảng Chỉ định dịch vụ.": "",
    "Không thể quét dịch vụ trên HIS.": "",
    "Đang quét thêm dịch vụ từ bảng HIS...": "",
    "Không thể quét thêm dịch vụ từ HIS.": "",
    "Đã xóa bộ dịch vụ.": "",
    "Hãy đặt tên cho bộ chỉ định dịch vụ.": "",
    "Cần ít nhất 1 dòng có Mã hoặc Tên dịch vụ.": "",
    "Không tự nhận diện được khung Chỉ định dịch vụ — hãy nối thủ công trong Cài đặt.": "",
    "Không thấy khung Chỉ định dịch vụ trên màn hình HIS này.": "",
    "Lỗi khi chạy chỉ định dịch vụ.": "",
    "Đang quét bảng Toa cấp trên HIS...": "",
    "Chưa thấy thuốc nào trong bảng Toa cấp.": "",
    "Không thể quét toa thuốc trên HIS.": "",
    "Đang quét thêm thuốc từ bảng Toa cấp HIS...": "",
    "Không thể quét thêm toa thuốc từ HIS.": "",
    "Đã xóa đơn thuốc.": "",
    "Hãy đặt tên cho đơn thuốc.": "",
    "Cần ít nhất 1 dòng có Mã hoặc Tên thuốc.": "",
    "Không tự nhận diện được khung Kê đơn — hãy nối thủ công trong Cài đặt.": "",
    "Không thấy khung Kê đơn trên màn hình HIS này.": "",
    "Lỗi khi chạy kê đơn.": "",
    "Đang tự động quét các ô trên màn hình HIS...": "",
    "Không nhận diện được ô Mã bệnh, Dịch vụ hoặc Kê đơn trên màn hình này.": "",
    "Đã hủy áp dụng kết quả tự nhận diện.": "",
    "Không thể chạy tự động nhận diện trên trang này.": "",
    "Nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 6 ký tự).": "",
    "Mật khẩu mới không được trùng mật khẩu hiện tại.": "",
    "Đã cập nhật mật khẩu trên Firebase Auth.": "",
    "Lỗi khi đổi mật khẩu.": "",
    "Không tải được kho mẫu của người dùng.": "",
    "Đã quay về kho mẫu Admin.": "",
    "Lỗi khi xóa hồ sơ tài khoản.": "",
    "Không thể lưu tài khoản.": "",
    "Hãy bấm \"Về Admin\" trước khi phân chia mẫu từ kho Admin.": "",
    "Đang kiểm tra danh sách người đã được cấp...": "",
    "Không tải được danh sách người dùng.": "",
    "Chưa có tài khoản người dùng nào khác — hãy tạo tài khoản trước.": "",
    "Kho Admin chưa có kịch bản nào để phân chia.": "",
    "Hãy tích chọn ít nhất 1 người dùng.": "",
    "Hãy tích chọn hoặc bỏ tích ít nhất 1 kịch bản.": "",
    "Lỗi khi cập nhật phân chia kịch bản.": "",
    "Lỗi khi đồng bộ sang các tài khoản đã cấp.": "",
    "Đang dừng...": "",
    "Hãy mở màn hình đơn thuốc cũ trên HIS trước.": "",
    "Đang chép đơn thuốc trên màn hình HIS...": "",
    "Không tìm thấy bảng thuốc để chép.": "",
    "Nhập ít nhất 1 mã Bệnh chính hoặc Bệnh phụ.": "",
    "Đã bật Thanh nổi trên HIS.": "",
    "Đã tắt Thanh nổi.": "",
    "Đã bật chế độ Khóa chỉnh sửa (chỉ bấm chạy).": "",
    "Đã mở khóa chỉnh sửa.": "",
    "Đã xóa kết nối nút chuyển tab.": "",
    "Đã bật đồng bộ kho riêng.": "",
    "Đã tắt đồng bộ đám mây.": "",
    "Kho dữ liệu trên Firebase đang trống.": "",
    "Lỗi tải từ Firebase.": "",
    "Đã lưu Firebase Web API Key.": "",
    "Bấm vào kịch bản sẽ mở Xem trước (phím Alt+1..5 vẫn chạy ngay).": "",
    "Bấm vào kịch bản sẽ chạy ngay lên HIS.": "",
    "Lỗi khi xóa mẫu Thư viện.": "",
    "Tài khoản của bạn chưa được cấp quyền tự thêm mẫu.": "",
    "Hãy bấm \"Về Admin\" trước khi đăng mẫu lên Thư viện.": "",
    "Kho Admin chưa có kịch bản nào để đăng.": "",
    "Hãy chọn 1 kịch bản.": "",
    "Lỗi khi đăng lên Thư viện.": "",
    "Không đọc được dòng thuốc nào trong bảng này.": "",
    "Không xác định được tab HIS.": "",
    "Đang có thao tác khác chạy trên tab này.": "",
    "Vui lòng đăng nhập HIS Auto-Fill để sử dụng.": "",
    "Chưa có đơn cũ nào trong bộ nhớ tạm.": "",
    "Đã dừng kê lại đơn cũ.": "",
    "Lỗi khi kê lại đơn cũ.": "",
    "Lỗi tab HIS": "",
    "Y lệnh khác BN": "",
    "Diễn biến Y lệnh trống": "",
    "Chưa mở Y lệnh": "",
    "Ô \"Diễn biến bệnh\" trong Y lệnh đang trống.": "",
    "Diễn biến bệnh trong Y lệnh đang trống.": "",
    "Diễn biến trống": "",
    "Không thấy ô \"Dấu hiệu lâm sàng\" hoặc \"Kết quả xét nghiệm\" trên màn hình này.": "",
    "Không thấy ô Lâm sàng/CLS": "",
    "Không có nội dung mới để điền từ Y lệnh.": "",
    "Đang có kịch bản khác chạy trên tab này.": "",
    "Không tìm thấy kịch bản.": "",
    "Chưa thấy Y lệnh": "",
    "ICD lỗi": "",
    "Không thấy khung Dịch vụ": "",
    "Không thấy khung Kê đơn": "",
    "Lỗi khi chạy kịch bản.": "",
    "Đang dừng kịch bản...": "",
    "Bấm biểu tượng HIS Auto-Fill trên thanh trình duyệt để mở bảng điều khiển.": "",
    "Lỗi khi chép đơn thuốc trên HIS.": "",
    "Tài khoản chưa được cấp quyền tạo mẫu.": "",
    "● Đang ghi ca khám... Hãy khám & kê đơn bình thường": "",
    "Đã hủy phiên ghi.": "",
    "Thanh nổi: bấm vào nút tròn mới mở danh sách.": "",
    "Thanh nổi: di chuột vào nút tròn để mở nhanh.": "",
    "Đã tạm ẩn Thanh nổi trên tab này (F5 để hiện lại).": "",

    // --- HỘP THOẠI XÁC NHẬN (16 mục) ---
    "Đặt làm chuẩn toàn viện": "",
    "Chia sẻ toàn bộ cấu hình nối ô HIS hiện tại làm chuẩn dùng chung cho tất cả tài khoản và máy trạm?": "",
    "Đặt làm chuẩn": "",
    "Xóa kịch bản": "",
    "Đã có ở Chạy nhanh": "",
    "Tạo thêm": "",
    "Xóa biểu mẫu": "",
    "Xóa bộ mã bệnh": "",
    "Xóa bộ dịch vụ": "",
    "Xóa đơn thuốc": "",
    "Áp dụng": "",
    "Đăng xuất": "",
    "Thu hồi tài khoản": "",
    "Đồng bộ bản mới": "",
    "Xóa mẫu Thư viện": "",
    "Xác nhận thay thế hàng loạt": "",

    // --- LỖI & CẢNH BÁO (28 mục) ---
    "Hãy mở tab hệ thống HIS trước khi thực hiện.": "",
    "Vui lòng dán Firebase Web API Key (lấy ở Project Settings trên Firebase Console).": "",
    "Nhập tên đăng nhập hoặc Email.": "",
    "Mật khẩu Firebase Auth phải có ít nhất 6 ký tự.": "",
    "Tài khoản chưa được cấp hồ sơ phân quyền. Hãy liên hệ Quản trị viên.": "",
    "Tài khoản này đã bị Quản trị viên tạm khóa.": "",
    "Không thể kết nối Firebase Authentication.": "",
    "Không tìm thấy hồ sơ tài khoản.": "",
    "Hãy nhập tên đăng nhập hoặc Email.": "",
    "Sai tài khoản hoặc mật khẩu.": "",
    "Tài khoản không tồn tại trên Firebase Auth.": "",
    "Mật khẩu không chính xác.": "",
    "Tài khoản đã bị vô hiệu hóa trên Firebase Console.": "",
    "Tên đăng nhập / Email này đã tồn tại trên Firebase Auth.": "",
    "Định dạng tên đăng nhập hoặc Email không hợp lệ.": "",
    "Mật khẩu phải có ít nhất 6 ký tự.": "",
    "Chưa bật phương thức Email/Password trong Firebase Authentication.": "",
    "Thử sai quá nhiều lần. Vui lòng chờ ít phút.": "",
    "Firebase Web API Key không hợp lệ.": "",
    "Chưa cấu hình Firebase Web API Key.": "",
    "Nhập đầy đủ tài khoản và mật khẩu.": "",
    "Tên đăng nhập hoặc Email không hợp lệ.": "",
    "Chưa đăng nhập.": "",
    "Mật khẩu mới phải có ít nhất 6 ký tự.": "",
    "Tài khoản dùng tên ngắn không có hộp thư thật — hãy đổi mật khẩu trong Firebase Console.": "",
    "Thiếu UID tài khoản Firebase.": "",
    "Thiếu Firebase Database URL.": "",
    "Thiếu thông tin kịch bản.": "",

    // --- CHÚ THÍCH, TOOLTIP & NHÃN HIS (139 mục) ---
    "Sắp xếp: Hay dùng": "",
    "Thư viện mẫu chung theo chuyên khoa": "",
    "Chụp ca đang mở trên HIS thành kịch bản": "",
    "Ghi ca tự động / Tạo thủ công": "",
    "Đóng": "",
    "Sửa nhanh biểu mẫu": "",
    "Sửa nhanh mã bệnh": "",
    "Sửa nhanh bộ dịch vụ": "",
    "Sửa nhanh đơn thuốc": "",
    "Biểu mẫu khám": "",
    "Mã bệnh ICD-10": "",
    "Chỉ định dịch vụ (CLS)": "",
    "Đơn thuốc mẫu": "",
    "Lấy biểu mẫu đang mở trên HIS": "",
    "Tạo biểu mẫu mới": "",
    "Hoàn tác lần điền biểu mẫu gần nhất": "",
    "Lấy mã bệnh đang chọn trên HIS": "",
    "Tạo bộ mã bệnh mới": "",
    "Quét bảng Chỉ định dịch vụ trên HIS": "",
    "Tạo bộ chỉ định dịch vụ mới": "",
    "Quét bảng Toa cấp đang kê trên HIS": "",
    "Tạo đơn thuốc mới": "",
    "Chỉ hiện mẫu chưa gắn kịch bản": "",
    "Tìm & thay thế hàng loạt thuốc / dịch vụ / kho": "",
    "Sắp xếp: Mặc định": "",
    "Hiện/ẩn phần Kỹ thuật (Selector, loại ô, độ trễ)": "",
    "Quét thêm các ô đang có chữ trên HIS vào mẫu này": "",
    "Chấm ô liên hoàn: click liên tiếp nhiều ô trên HIS": "",
    "Thêm 1 dòng trống": "",
    "Mã ICD bệnh chính (VD: E78.2)": "",
    "VD: M10.0, R20.2": "",
    "Điền ngay mã bệnh lên HIS": "",
    "Lưu thành bộ mẫu": "",
    "Quét thêm dịch vụ đang có trên bảng HIS vào bộ này": "",
    "Quét thêm thuốc đang kê trên bảng Toa cấp HIS vào đơn này": "",
    "Đóng (Esc)": "",
    "Cài đặt chung": "",
    "Kết nối ô HIS": "",
    "Đồng bộ & Dữ liệu": "",
    "Quản lý tài khoản": "",
    "Chọn Xem trước để kiểm tra thuốc trước khi chạy": "",
    "Hiện 5 kịch bản ghim ngay trên màn hình HIS": "",
    "Ẩn nút thêm/sửa/xóa để tránh bấm nhầm": "",
    "Tắt nếu muốn giữ bệnh phụ cũ và thêm mới": "",
    "Tự chờ theo trạng thái thực · chọn Chậm nếu mạng lag": "",
    "Nút tab \"Kê đơn\" trên HIS": "",
    "Chọn nút tab Kê đơn trên HIS": "",
    "Kiểm tra trên HIS": "",
    "Xóa kết nối nút tab": "",
    "@user · Kho dữ liệu riêng": "",
    "Bật/tắt tự động đồng bộ đám mây": "",
    "Đổi mã thuốc, kho hoặc dịch vụ trên toàn bộ mẫu": "",
    "Tự động cập nhật qua Microsoft Edge Add-ons": "",
    "Tải lại danh sách": "",
    "Chưa nối đủ ô HIS": "",
    "Xác thực Firebase · Kho dữ liệu riêng từng tài khoản": "",
    "Mật khẩu do Firebase Auth quản lý (người dùng tự đổi trong mục Dữ liệu, hoặc Admin đặt lại trên Firebase Console).": "",
    "Tải lại thư viện": "",
    "Nhập mã cần tìm để xem các mẫu bị ảnh hưởng.": "",
    "Bấm để mở Cài đặt hoặc Đăng xuất": "",
    "Người dùng": "",
    "Hoàn tác các ô biểu mẫu vừa điền": "",
    "Đóng thông báo": "",
    "Kéo thả để đổi thứ tự": "",
    "Xóa tìm kiếm": "",
    "Hiện mật khẩu": "",
    "Ẩn mật khẩu": "",
    "Đang bật CapsLock và gõ có dấu tiếng Việt (tắt Unikey/bộ gõ).": "",
    "Phát hiện ký tự tiếng Việt có dấu — hãy tắt Unikey/bộ gõ.": "",
    "Đang bật phím CapsLock.": "",
    "Tên đăng nhập không chứa dấu tiếng Việt — hãy tắt Unikey/bộ gõ.": "",
    "Quản trị viên đã đặt tài khoản ở chế độ chỉ bấm chạy": "",
    "Bỏ ô này khỏi mẫu": "",
    "Bỏ dịch vụ này": "",
    "Bỏ thuốc này khỏi đơn": "",
    "Tự lấy Lâm sàng & CLS từ Y lệnh": "",
    "Đổi nhanh đối tượng cho tất cả dịch vụ lần chạy này": "",
    "Đổi số ngày dùng thuốc": "",
    "Nhập số ngày mới để tự tính lại SL thuốc cho lần kê này": "",
    "Xem nhanh & chạy tách bước": "",
    "Tùy chọn": "",
    "Xem thuốc, tích bỏ hoặc đổi nhanh số ngày": "",
    "Kê lại toàn bộ đơn cũ này lên HIS": "",
    "Xóa đơn cũ khỏi bộ nhớ tạm": "",
    "Nhập số ngày mới để tự tính lại SL thuốc": "",
    "Đổi nhanh đối tượng cho lần chạy này": "",
    "Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để điền lên HIS": "",
    "Điền biểu mẫu này lên HIS": "",
    "Đã nối ô HIS — bấm để chọn lại": "",
    "Chưa nối ô HIS — bấm để chọn trên HIS": "",
    "Chọn ô trên HIS": "",
    "Xóa": "",
    "Chờ trước khi điền (ms)": "",
    "Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để điền mã bệnh lên HIS": "",
    "Điền mã bệnh này lên HIS": "",
    "Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để chỉ định lên HIS": "",
    "Chỉ định bộ dịch vụ này lên HIS": "",
    "Số lượng": "",
    "Mở rộng chỉnh Đối tượng, Mô tả chi tiết, Nơi thực hiện": "",
    "Xóa dịch vụ": "",
    "Bấm để xem nhanh · Chuột phải để sửa/xóa · Nút ▶ để kê đơn lên HIS": "",
    "Kê đơn thuốc này lên HIS": "",
    "Số ngày": "",
    "Mở rộng chỉnh Kho, Liều dùng, Cách dùng": "",
    "Xóa thuốc": "",
    "Xóa kết nối ô này": "",
    "Đã nối — bấm để chọn lại nút tab Kê đơn": "",
    "Sửa thông tin & quyền": "",
    "Thu hồi quyền tài khoản": "",
    "Tài khoản ở chế độ Chỉ bấm chạy": "",
    "Xóa khỏi thư viện": "",
    "Bệnh phụ": "",
    "Kho thuốc": "",
    "Ô Thuốc": "",
    "Ô Dịch vụ": "",
    "Mô tả chi tiết": "",
    "Nơi thực hiện": "",
    "Liều/lần": "",
    "Số lần": "",
    "Liều dùng": "",
    "Cách dùng": "",
    "Lời dặn": "",
    "Đối tượng DV": "",
    "SL Dịch vụ": "",
    "Bảng Toa cấp": "",
    "Bảng Dịch vụ": "",
    "Tab Kê đơn": "",
    "Đã đổ Lâm sàng": "",
    "Đã đổ CLS": "",
    "Tự lấy Diễn biến bệnh từ Y lệnh (cùng bệnh nhân) và tách vào Lâm sàng + CLS": "",
    "Chép toàn bộ danh sách thuốc trong bảng này vào bộ nhớ tạm để kê lại 1 chạm cho đúng bệnh nhân": "",
    "Nút nổi gọn nhẹ ngay trên HIS · không giới hạn số mẫu": "",
    "Đỡ che nút HIS · rê chuột chạm mép để hiện rõ": "",
    "Chọn bao nhiêu kịch bản tùy thích · kéo thả biểu tượng ⋮⋮ để đổi thứ tự": "",
    "HIS Auto-Fill · Bấm để mở · Kéo để di chuyển · Chuột phải để tạm ẩn": "",
    "HIS Auto-Fill · Di chuột để mở · Kéo để di chuyển · Chuột phải để tạm ẩn": "",
    "Chuyển sang danh sách 1 cột": "Dạng cột",
    "Chuyển sang lưới 2 cột": "Dạng lưới",
    "Tạm ẩn trên tab này tới khi F5": "Tạm ẩn",

    // --- GỢI Ý Ô NHẬP (PLACEHOLDER) & DANH SÁCH TRỐNG (61 mục) ---
    "Tìm kịch bản...": "",
    "VD: Viêm họng cấp + Đơn kháng sinh": "",
    "VD: Khám & Kê đơn Viêm họng cấp": "",
    "Tìm biểu mẫu...": "",
    "Tìm mã ICD...": "",
    "Tìm bộ dịch vụ...": "",
    "Tìm đơn thuốc...": "",
    "VD: Khám nội tổng quát bình thường": "",
    "Để trống nếu dùng mọi trang": "",
    "Lọc nhanh tên mục hoặc nội dung...": "",
    "Bệnh chính": "",
    "Bệnh phụ (dấu ,)": "",
    "VD: Tăng lipid máu + Gút": "",
    "VD: E78.2": "",
    "VD: M10.0, R20.2, K76.9": "",
    "VD: Xét nghiệm cơ bản + XQ ngực": "",
    "Bảo hiểm": "",
    "VD: Viêm hô hấp trên": "",
    "KBH": "",
    "Lời dặn cuối đơn...": "",
    "CSS Selector nút tab Kê đơn": "",
    "AIzaSyAtLgbs-Y11mN8IreO4a8Qqx-p9DBdrcA8": "",
    "Dán Web API Key từ Project Settings...": "",
    "VD: admin": "",
    "Nhập mật khẩu...": "",
    "VD: bs_lan hoặc bs_lan@benhvien.vn": "",
    "VD: BS. Nguyễn Thị Lan": "",
    "VD: Nội, Mắt, RHM, Ngoại...": "",
    "Tìm mẫu theo tên, chuyên khoa, ICD...": "",
    "VD: Nội, Mắt, RHM, TMH...": "",
    "VD: Chuẩn phác đồ ngoại trú 2026": "",
    "VD: 2024.567.246 hoặc KBH": "",
    "VD: 2026.999.101 hoặc KBH2": "",
    "Bỏ trống nếu giữ nguyên tên cũ": "",
    "Kịch bản này chưa gắn bước nào.": "",
    "Biểu mẫu chưa có mục nào.": "",
    "Tên mục (VD: Toàn thân)": "",
    "Nội dung sẽ điền...": "",
    "Mã hoặc tên dịch vụ *": "",
    "Bảo hiểm / Thu phí": "",
    "Phòng XN...": "",
    "Mô tả chi tiết (nếu có)": "",
    "Mã hoặc tên thuốc *": "",
    "Ngày": "",
    "Liều dùng riêng (trống = tự tính)": "",
    "Cách dùng riêng (trống = mặc định)": "",
    "Đang tải danh sách tài khoản...": "",
    "Chưa có tài khoản nào trong nhóm này.": "",
    "Không có mục nào để chọn.": "",
    "Đang tải Thư viện mẫu...": "",
    "VD: KBH": "",
    "VD: 23.0028.1370": "",
    "VD: 2024.567.246 hoặc tên thuốc": "",
    "VD: KBH2": "",
    "Mã / tên dịch vụ mới": "",
    "Mã / tên thuốc mới": "",
    "Không tìm thấy mẫu nào khớp.": "",
    "Chưa có kịch bản — mở Side Panel để tạo": "",
    "Tìm nhanh kịch bản...": "",
    "Tìm nhanh tên bệnh, mã ICD... (Enter chạy)": "",
    "Chưa chọn kịch bản cho Thanh nổi — mở Cài đặt → Chung để chọn": "",
  };

  // -----------------------------------------------------------------------
  // 3. CÂU CÓ BIẾN ĐỘNG ({1}, {2}, {3} là tên mẫu / số lượng / mã bệnh...)
  //    Ví dụ: 'Đã lưu kịch bản "{1}".': 'Đã lưu mẫu "{1}" thành công.',
  // -----------------------------------------------------------------------
  const PATTERNS = {
	"Lấy từ Y lệnh ({1})": "",
    "Tự đổ: {1} (bỏ hết để tắt nút)": "",
	"Lấy Y lệnh: {1}.": "",
    "Lấy từ Y lệnh ({1}) · Chuột phải hoặc bấm ▾ để chọn dòng": "",
    // --- THÔNG BÁO & TRẠNG THÁI (122 mục) ---
    "Đã áp dụng bản chuẩn ({1})": "",
    "Đang dùng kết nối ổn định ({1})": "",
    "Đã cập nhật chuẩn chung lúc {1}": "",
    "Đang đồng bộ (@{1})": "",
    "Đã đồng bộ kho của {1}.": "",
    "Đã nhận cập nhật lúc {1}": "",
    "Đã đồng bộ mới nhất từ Firebase ({1}).": "Đã đồng bộ từ {1}",
    "Đang lưu kho của {1}...": "",
    "Đã lưu kho {1} ({2})": "",
    "Đã lưu lên mây lúc {1}": "",
    "Đã đẩy dữ liệu lên Firebase ({1}).": "",
    "Đã kết thúc nối nhanh ({1} ô đã nối).": "",
    "Đã hoàn tất chấm liên hoàn ({1} ô mới).": "",
    "Bấm trực tiếp vào \"{1}\" trên HIS (hoặc bấm Bỏ qua).": "",
    "Bấm trực tiếp vào {1} trên HIS...": "",
    "Hoàn tất nối nhanh ({1}/{2} ô).": "",
    "{1} Tiếp theo: bấm \"{2}\".": "",
    "Đã nối ô \"{1}\".": "",
    "Đã nối \"{1}\".": "",
    "Ô \"{1}\" đã có sẵn trong mẫu.": "",
    "Đã thêm [#{1}] {2}": "",
    "Đang quét màn hình HIS để cập nhật \"{1}\"...": "",
    "Đã cập nhật \"{1}\" từ HIS.": "",
    "Đã lưu trọn gói \"{1}\".": "",
    "Đã tạo bản tương tự \"{1}\". Đổi tên hoặc bấm bút để chỉnh nhanh.": "",
    "Đã xóa kịch bản khỏi kho của {1}.": "",
    "Đã bỏ ghim \"{1}\".": "",
    "Đã ghim \"{1}\".": "",
    "Đã lưu kịch bản \"{1}\".": "",
    "Đã đưa \"{1}\" ra tab Chạy nhanh.": "",
    "Đã lấy {1} mục từ HIS. Kiểm tra rồi bấm Lưu.": "",
    "Đang điền \"{1}\"...": "",
    "Đã điền {1}/{2} mục ({3} không có ở trang này).": "",
    "Đã điền xong {1}/{2} mục.": "",
    "Đã hoàn tác {1} ô vừa điền.": "",
    "Đã tạo bản tương tự \"{1}\".": "",
    "Biểu mẫu \"{1}\" đang gắn trong {2} kịch bản ({3}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.": "",
    "Xóa biểu mẫu \"{1}\"?": "",
    "Đã quét thêm {1} mục mới từ HIS{2}.": "",
    "Tất cả {1} mục trên HIS đều đã có trong biểu mẫu.": "",
    "Đã lưu biểu mẫu \"{1}\".": "",
    "Bộ mã \"{1}\" đang gắn trong {2} kịch bản ({3}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.": "",
    "Xóa bộ mã \"{1}\"?": "",
    "Đã lưu bộ mã \"{1}\".": "",
    "Đang chọn mã bệnh{1}...": "",
    "Đã chọn xong ({1})": "",
    "{1} — Thiếu: {2}": "",
    "Đã quét {1} dịch vụ từ HIS. Kiểm tra rồi bấm Lưu.": "",
    "Đã quét thêm {1} dịch vụ mới{2}.": "",
    "Tất cả {1} dịch vụ trên HIS đều đã có trong bộ.": "",
    "Bộ dịch vụ \"{1}\" đang gắn trong {2} kịch bản ({3}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.": "",
    "Đã lưu bộ \"{1}\" ({2} dịch vụ).": "",
    "Đang chỉ định \"{1}\" ({2} DV)...": "",
    "Đã dừng chỉ định ({1}/{2} DV{3}).": "",
    "Tất cả {1}/{2} dịch vụ đã có sẵn trên HIS.": "",
    "Chỉ định thành công {1}/{2} dịch vụ{3}.": "",
    "Xong {1}/{2} DV{3} — Lỗi: {4}": "",
    "Đã quét {1} thuốc từ HIS. Kiểm tra rồi bấm Lưu đơn.": "",
    "Đã quét thêm {1} thuốc mới{2}.": "",
    "Tất cả {1} thuốc trên HIS đều đã có trong đơn.": "",
    "Đã tạo bản tương tự đơn \"{1}\".": "",
    "Đơn thuốc \"{1}\" đang gắn trong {2} kịch bản ({3}). Nếu xóa, bước này sẽ tự gỡ khỏi các kịch bản đó.": "",
    "Xóa đơn thuốc \"{1}\"?": "",
    "Đã lưu đơn \"{1}\" ({2} thuốc).": "",
    "Đang kê \"{1}\" ({2} thuốc)...": "",
    "Đã dừng kê đơn ({1}/{2} thuốc{3}).": "",
    "Tất cả {1}/{2} thuốc đã có sẵn trong đơn.": "",
    "Kê thành công {1}/{2} thuốc{3}.": "",
    "Xong {1}/{2} thuốc{3} — Lỗi: {4}": "",
    "Đã xóa kết nối \"{1}\".": "",
    "Đã tự nối xong {1} ô HIS ({2}).": "",
    "Xin chào, {1}!": "",
    "Đang tải kho mẫu của {1}...": "",
    "Đang sửa kho @{1}": "",
    "Đang quản lý kho mẫu của {1} — mọi chỉnh sửa sẽ tự đồng bộ.": "",
    "Đã thu hồi quyền của {1}.": "",
    "Đã cập nhật quyền cho {1}.": "",
    "Đã tạo tài khoản Firebase Auth cho {1}.": "",
    "Đang tải các mẫu đã cấp cho {1}...": "",
    "Không có tài khoản đang hoạt động trong nhóm \"{1}\".": "",
    "Đang kiểm tra các mẫu của nhóm \"{1}\"...": "",
    "Đã {1} mẫu cho {2}.": "",
    "Đã {1} mẫu cho nhóm \"{2}\" ({3} người).": "",
    "Đang đồng bộ bản mới cho {1} tài khoản...": "",
    "Đã đồng bộ bản mới cho {1} tài khoản.": "",
    "Đã chép {1} thuốc vào bộ nhớ tạm.": "",
    "Đã đổi tốc độ điền HIS sang: {1}.": "",
    "Đã gỡ \"{1}\" khỏi Thư viện.": "",
    "Đã lấy \"{1}\" từ Thư viện về kho của bạn.": "",
    "Đã đăng \"{1}\" vào Thư viện nhóm \"{2}\".": "",
    "Đã thay thế xong {1} mục trên {2} mẫu.": "",
    "● Đã ghi dịch vụ: {1}": "",
    "● Đã ghi thuốc: {1}": "",
    "Đã chép đơn cũ ({1} thuốc) của {2}. Sang tab Kê đơn bấm \"Kê lại đơn cũ\".": "",
    "Chưa chép đơn cũ của {1}. Hãy mở lịch sử đơn thuốc và bấm \"Chép đơn cũ\".": "",
    "Chặn kê nhầm! Đơn cũ là của {1} ≠ {2}.": "",
    "Đang kê lại đơn cũ ({1} thuốc)...": "",
    "Đã dừng kê lại đơn cũ ({1}/{2} thuốc{3}).": "",
    "Kê lại {1}/{2} thuốc{3} — Thiếu: {4}": "",
    "Tất cả {1}/{2} thuốc trong đơn cũ đã có sẵn trên toa.": "",
    "Đã kê lại {1}/{2} thuốc từ đơn cũ{3}.": "",
    "Chặn dán nhầm! Y lệnh đang mở là {1} ≠ {2}.": "",
    "Chưa thấy Y lệnh của {1}. Hãy mở Y lệnh bệnh nhân này trước.": "",
    "Đã lấy {1} từ Y lệnh ({2}).": "",
    "Kịch bản \"{1}\" chưa gắn bước nào.": "",
    "Đang chạy: {1}...": "",
    "Bước {1}/{2}: Điền \"{3}\"...": "",
    "Mẫu {1}/{2}": "",
    "Bước {1}/{2}: Đang lấy Lâm sàng & CLS từ Y lệnh...": "",
    "Y lệnh ({1})": "",
    "Bước {1}/{2}: Chọn mã bệnh ICD10...": "",
    "ICD thiếu {1}": "",
    "Bước {1}/{2}: Đang chỉ định {3} dịch vụ...": "",
    "Bước {1}/{2}: Tự chuyển sang tab Kê đơn...": "",
    "Bước {1}/{2}: Đang kê {3} thuốc...": "",
    "Thuốc {1}/{2}{3}": "",
    "Đã dừng ({1})": "",
    "Chưa thấy bảng thuốc nào có dữ liệu trên màn hình HIS này{1}.": "",
    "Đã chép đơn cũ ({1} thuốc) của {2}.": "",
    "Đã lưu {1} kịch bản cho Thanh nổi.": "",
    "Đã đưa \"{1}\" ra Thanh nổi ({2} mẫu).": "",
    "Đã bỏ \"{1}\" khỏi Thanh nổi.": "",

    // --- HỘP THOẠI XÁC NHẬN (12 mục) ---
    "Xóa \"{1}\" khỏi kho của {2}?": "",
    "Xóa \"{1}\" khỏi danh sách? Dữ liệu sẽ đồng bộ xóa trên kho riêng.": "",
    "\"{1}\" đã có sẵn dưới tên \"{2}\". Vẫn tạo thêm một kịch bản mới?": "",
    "Tìm thấy {1} ô HIS": "",
    "Đang khoanh xanh trực tiếp trên HIS: {1}. Lưu vào kết nối máy này?": "",
    "Đăng xuất khỏi tài khoản \"{1}\"? Dữ liệu cá nhân trên máy sẽ được dọn sạch.": "",
    "Xóa hồ sơ phân quyền của \"{1}\"? Người này sẽ lập tức không thể đăng nhập Extension nữa (có thể xóa thêm email trong Firebase Console nếu muốn tái sử dụng).": "",
    "Thay đổi ở {1} liên quan tới {2} tài khoản ({3}{4}). Đẩy bản mới sang máy của họ ngay bây giờ?": "",
    "Đồng bộ ngay ({1})": "",
    "Gỡ \"{1}\" khỏi Thư viện chung? (Không ảnh hưởng các bác sĩ đã lấy về).": "",
    "Thay \"{1}\" thành \"{2}\" trên {3} mục thuộc {4} mẫu?": "",
    "Thay thế ({1})": "",

    // --- LỖI & CẢNH BÁO (20 mục) ---
    "Bệnh chính \"{1}\"": "",
    "Bệnh phụ \"{1}\"": "",
    "Thuốc #{1}: không chọn được kho \"{2}\"": "",
    "Thuốc #{1}: không tìm thấy \"{2}\"": "",
    "Thuốc #{1}: mất nút Chọn": "",
    "DV #{1}: không chọn được đối tượng \"{2}\"": "",
    "DV #{1}: không tìm thấy \"{2}\"": "",
    "DV #{1}: mất nút Chọn": "",
    "DV #{1}: nút Chọn chưa đẩy được (kiểm tra Nơi/Thời gian thực hiện)": "",
    "Không tải được danh sách tài khoản ({1})": "",
    "Lỗi đọc hồ sơ tài khoản ({1})": "",
    "Không thể lưu hồ sơ phân quyền ({1})": "",
    "Không thể xóa hồ sơ tài khoản ({1})": "",
    "HTTP {1}": "",
    "Không tải được Thư viện (HTTP {1})": "",
    "Không đăng được lên Thư viện (HTTP {1})": "",
    "Không xóa được mẫu Thư viện (HTTP {1})": "",
    "Firebase GET lỗi ({1})": "",
    "Firebase PUT lỗi ({1})": "",
    "Firebase DELETE lỗi ({1})": "",

    // --- CHÚ THÍCH, TOOLTIP & NHÃN HIS (23 mục) ---
    "Cài đặt & Đồng bộ · {1}": "",
    "{1} · {2} — Bấm để mở Cài đặt / Đăng xuất": "",
    "Biểu mẫu: {1} mục": "",
    "Chỉ định dịch vụ: {1} DV": "",
    "Đơn thuốc: {1} thuốc": "",
    "Được cấp bởi {1}": "",
    "Đã cấp cho: {1}": "",
    "Bấm để xem nhanh, chỉnh sửa hoặc xóa{1}": "",
    "{1}Bấm để xem trước & tùy chọn chạy{2}": "",
    "Sửa nhanh {1} đang chọn": "",
    "Tạo nhanh {1} mới": "",
    "Đang dùng trong: {1}": "",
    "Đang lọc {1} mẫu chưa gắn kịch bản (bấm để bỏ lọc)": "",
    "Lọc {1} mẫu chưa gắn kịch bản": "",
    "Đang xem, sửa, xóa mẫu trong kho @{1} ({2})": "",
    "Đã cấp: {1}": "",
    "Mở kho mẫu của {1} (xem, sửa, xóa)": "",
    "Bấm để chọn / bỏ chọn toàn bộ nhóm {1}": "",
    "Sắp xếp: {1}": "",
    "Đã quét {1} thuốc": "",
    "Đã quét {1} dịch vụ": "",
    "Đã chấm #{1}": "",
    "{1} (Alt+{2})": "",

    // --- GỢI Ý Ô NHẬP (PLACEHOLDER) & DANH SÁCH TRỐNG (8 mục) ---
    "Lời dặn: {1}": "",
    "Tìm trong {1} kịch bản...": "",
    "Tìm trong {1} {2}...": "",
    "Tìm {1}...": "",
    "Ưu tiên trang: {1}": "",
    "ICD kèm: {1}": "",
    "Lỗi tải danh sách: {1}": "",
    "Không thấy kịch bản khớp \"{1}\"": "",
  };

  // =========================================================================
  // BỘ XỬ LÝ TỪ ĐIỂN (KHÔNG CẦN SỬA PHẦN DƯỚI NÀY)
  // =========================================================================

  const activeGlossary = GLOSSARY.filter(
    (pair) => Array.isArray(pair) && pair[0] && typeof pair[1] === 'string' && pair[0] !== pair[1]
  );

  const activeExact = Object.create(null);
  let exactCount = 0;
  Object.keys(EXACT).forEach((k) => {
    const v = EXACT[k];
    if (typeof v === 'string' && v.length > 0 && v !== k) {
      activeExact[k] = v;
      exactCount++;
    }
  });

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  const compiledPatterns = [];
  Object.keys(PATTERNS).forEach((tpl) => {
    const rep = PATTERNS[tpl];
    if (typeof rep !== 'string' || !rep.length || rep === tpl) return;
    const parts = tpl.split(/(\{\d+\})/g);
    const slots = [];
    let rxSrc = '^';
    for (const part of parts) {
      const m = /^\{(\d+)\}$/.exec(part);
      if (m) {
        slots.push(Number(m[1]));
        rxSrc += '([\\s\\S]*?)';
      } else if (part) {
        rxSrc += escapeRegex(part);
      }
    }
    rxSrc += '$';
    try {
      compiledPatterns.push({ regex: new RegExp(rxSrc), slots, template: rep });
    } catch {}
  });

  const HAS_RULES = activeGlossary.length > 0 || exactCount > 0 || compiledPatterns.length > 0;

  function applyGlossary(str) {
    if (!activeGlossary.length || !str) return str;
    let out = str;
    for (let i = 0; i < activeGlossary.length; i++) {
      const [from, to] = activeGlossary[i];
      if (out.includes(from)) out = out.split(from).join(to);
    }
    return out;
  }

  function resolve(raw) {
    if (!HAS_RULES || typeof raw !== 'string' || !raw) return raw;

    if (activeExact[raw] !== undefined) {
      return applyGlossary(activeExact[raw]);
    }

    const trimmed = raw.trim();
    if (trimmed !== raw && activeExact[trimmed] !== undefined) {
      const lead = raw.slice(0, raw.indexOf(trimmed));
      const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
      return lead + applyGlossary(activeExact[trimmed]) + trail;
    }

    for (let i = 0; i < compiledPatterns.length; i++) {
      const p = compiledPatterns[i];
      const m = p.regex.exec(trimmed);
      if (m) {
        const valBySlot = Object.create(null);
        for (let s = 0; s < p.slots.length; s++) {
          valBySlot[p.slots[s]] = m[s + 1] ?? '';
        }
        const replaced = p.template.replace(/\{(\d+)\}/g, (_, num) =>
          valBySlot[Number(num)] !== undefined ? valBySlot[Number(num)] : ''
        );
        return applyGlossary(replaced);
      }
    }

    return applyGlossary(raw);
  }

  function t(template, vars = null) {
    let out = resolve(String(template ?? ''));
    if (vars && typeof vars === 'object') {
      out = out.replace(/\{([A-Za-z0-9_]+)\}/g, (all, k) =>
        vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : all
      );
    }
    return out;
  }

  // Tự động áp dụng từ điển cho HTML (tooltip title, placeholder và mô tả)
  const TEXT_LEAF_SELECTOR = [
    '.set-row-desc',
    '.global-map-sub',
    '.auth-sub',
    '.auth-err',
    '.modal-msg',
    '.empty-state',
    '.empty-state > div:first-child',
    '.empty',
    '.pwd-warn',
    '.pv-line-sub',
    '#statusText',
    '#pickerBannerText',
    '#recBannerText',
    '#runBannerText',
    '#inspectBannerText',
    '#umPwdNote',
    '#cpMatchErr',
    '#globalMapStatus',
    '#syncInfoText',
    '#popSyncStatus'
  ].join(', ');

  const domStateMap = new WeakMap();

  function getElState(el) {
    let st = domStateMap.get(el);
    if (!st) {
      st = {};
      domStateMap.set(el, st);
    }
    return st;
  }

  function processAttr(el, attrName) {
    const cur = el.getAttribute(attrName);
    if (!cur) return;
    const st = getElState(el);
    if (st[attrName] === cur) return;
    const next = resolve(cur);
    if (next !== cur) {
      st[attrName] = next;
      el.setAttribute(attrName, next);
    } else {
      st[attrName] = cur;
    }
  }

  function processLeafText(el) {
    if (!el || el.children.length > 0) return;
    const cur = el.textContent;
    if (!cur || !cur.trim()) return;
    const st = getElState(el);
    if (st.text === cur) return;
    const next = resolve(cur);
    if (next !== cur) {
      st.text = next;
      el.textContent = next;
    } else {
      st.text = cur;
    }
  }

  function applyDom(root) {
    if (!HAS_RULES || !root || !root.querySelectorAll) return;
    if (root.nodeType === 1) {
      if (root.hasAttribute('title')) processAttr(root, 'title');
      if (root.hasAttribute('placeholder')) processAttr(root, 'placeholder');
      if (root.matches?.(TEXT_LEAF_SELECTOR)) processLeafText(root);
    }
    root.querySelectorAll('[title]').forEach((el) => processAttr(el, 'title'));
    root.querySelectorAll('[placeholder]').forEach((el) => processAttr(el, 'placeholder'));
    root.querySelectorAll(TEXT_LEAF_SELECTOR).forEach(processLeafText);
  }

  function observeDom(root) {
    if (!HAS_RULES || !root || typeof MutationObserver === 'undefined') return null;
    applyDom(root);
    let scheduled = false;
    const pendingNodes = new Set();

    const flush = () => {
      scheduled = false;
      pendingNodes.forEach((node) => {
        if (node.isConnected) applyDom(node);
      });
      pendingNodes.clear();
    };

    const obs = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'attributes' && m.target?.nodeType === 1) {
          processAttr(m.target, m.attributeName);
        } else if (m.type === 'characterData' && m.target?.parentElement) {
          const p = m.target.parentElement;
          if (p.matches?.(TEXT_LEAF_SELECTOR)) processLeafText(p);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => {
            if (n.nodeType === 1) pendingNodes.add(n);
          });
          if (m.target?.nodeType === 1 && m.target.matches?.(TEXT_LEAF_SELECTOR)) {
            pendingNodes.add(m.target);
          }
        }
      }
      if (pendingNodes.size > 0 && !scheduled) {
        scheduled = true;
        queueMicrotask(flush);
      }
    });

    obs.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['title', 'placeholder']
    });
    return obs;
  }

  self.HisTexts = {
    version: 1,
    hasRules: HAS_RULES,
    GLOSSARY,
    EXACT,
    PATTERNS,
    resolve,
    t,
    applyDom,
    observeDom
  };
})();
