# Hướng dẫn Deploy RIÊNG Timeline Phong Thủy lên Google Apps Script

Bộ file trong thư mục `gas-timeline-only/` chạy **độc lập hoàn toàn** với 4 Web bán hàng của THE DAIKY MIX, chỉ gồm **3 file**:
1. `Code.gs`
2. `Shell.html`
3. `TimelineApp.html`

## Bước 1 — Tạo dự án Google Apps Script mới
1. Truy cập https://script.google.com (đăng nhập đúng tài khoản Google của bạn).
2. Bấm **New project (Dự án mới)** ở góc trên bên trái.
3. Đổi tên dự án thành: `THE DAIKY MIX - Timeline Phong Thủy`.

## Bước 2 — Nạp 3 file vào Apps Script Editor
1. Chọn file **`Code.gs`** mặc định → Xóa toàn bộ code mẫu → Dán toàn bộ nội dung file `gas-timeline-only/Code.gs` → Bấm **Ctrl + S** (Lưu).
2. Ở cột trái mục **Files**, bấm dấu **`+`** → chọn **HTML** → gõ chính xác tên **`Shell`** (không gõ `.html`) → Xóa code mẫu → Dán nội dung file `gas-timeline-only/Shell.html` → Bấm **Ctrl + S**.
3. Tiếp tục bấm dấu **`+`** → chọn **HTML** → gõ chính xác tên **`TimelineApp`** → Xóa code mẫu → Dán nội dung file `gas-timeline-only/TimelineApp.html` → Bấm **Ctrl + S**.

*(Lưu ý: Mở sẵn `TimelineApp.html` trong trình soạn thảo code, bấm Ctrl+A rồi Ctrl+C để copy trọn vẹn, không bị sót ký tự.)*

## Bước 3 — Deploy thành Web App
1. Ở góc trên bên phải, bấm **Deploy (Triển khai)** → **New deployment (Tạo bản triển khai mới)**.
2. Bấm biểu tượng bánh răng cạnh *Select type* → chọn **Web app (Ứng dụng web)**.
3. Điền cấu hình:
   - **Description**: `Timeline Phong Thủy Ất Dậu 2005 - v1`
   - **Execute as (Thực thi dưới tư cách)**: `Me` (tài khoản của bạn)
   - **Who has access (Ai có quyền truy cập)**:
     - Chọn `Only myself` nếu chỉ một mình bạn xem và chỉnh sửa.
     - Hoặc chọn `Anyone` / `Anyone with Google account` nếu muốn mở trên nhiều thiết bị / chia sẻ đội ngũ.
4. Bấm **Deploy** → ở lần đầu tiên bấm **Authorize access** → chọn tài khoản Google → bấm **Advanced → Go to ... (unsafe) → Allow** để cấp quyền tự tạo Google Sheet lưu Timeline.
5. Copy đường dẫn **Web app URL** kết thúc bằng `/exec` → Mở thẳng trên trình duyệt hoặc ghim vào Bookmark!

## Lưu trữ & Tính năng khi chạy trên GAS
- **Google Sheet tự động**: Ngay lần đầu bạn chỉnh sửa hoặc thêm cột mốc, `Code.gs` tự động tạo 1 file Google Sheet mới trong Google Drive mang tên **`THE DAIKY MIX — TIMELINE PHONG THỦY (Ất Dậu 2005)`** (tab `TimelinePhongThuy`) và lưu ID vào Script Property `TIMELINE_DB_ID`.
- **Xuất đủ 5 định dạng ngay trên GAS**: `CSV` (Excel/Google Sheet), `PDF` (render trực tiếp qua Apps Script Utilities), `Word (.doc)`, `Ảnh PNG` độ phân giải cao (2400px), và `Lịch .ics` (nhập vào Google Calendar).
- **Cập nhật sau này**: Khi thay đổi code hoặc build lại `TimelineApp.html`, chỉ cần dán đè vào dự án, bấm Ctrl+S rồi vào **Deploy → Manage deployments → biểu tượng cây bút (Edit) → Version: New version → Deploy** để **giữ nguyên link `/exec` cũ**.
