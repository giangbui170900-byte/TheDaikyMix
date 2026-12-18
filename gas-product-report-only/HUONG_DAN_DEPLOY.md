# Hướng dẫn Deploy Độc Lập Web Báo Cáo Sản Phẩm Mới lên Google Apps Script

Dự án này chạy **tách rời 100%** khỏi 4 Web bán hàng (`gas-deploy/`) và Web Timeline (`gas-timeline-only/`), có link `/exec` riêng và tự tạo **1 Google Sheet riêng** để lưu quyết định duyệt sản phẩm, ghi chú và Checklist 7 bước duyệt NCC.

## Thành phần cần copy (chỉ 3 file trong thư mục `gas-product-report-only/`)
1. `Code.gs` — Backend GAS (tự tạo Sheet `THE DAIKY MIX — BÁO CÁO SẢN PHẨM MỚI`, lưu đánh giá & xuất PDF).
2. `Shell.html` — Vỏ HTML giải nén CSS, 15 ảnh sản phẩm (4 sản phẩm đính kèm + 2 dòng đề xuất mới) và ứng dụng React.
3. `ReportApp.html` — Toàn bộ Web Báo cáo 7 Module & hình ảnh đã đóng gói tối ưu.

## Các bước Deploy (chỉ mất ~3 phút)
1. Truy cập **https://script.google.com/** -> bấm **New project (Dự án mới)**.
2. Đổi tên dự án thành **`THE DAIKY MIX - Product Report 2027`**.
3. Dán `Code.gs`: Xóa nội dung mặc định trong `Code.gs` và dán toàn bộ nội dung file `gas-product-report-only/Code.gs`.
4. Tạo file HTML thứ 1: Bấm dấu **`+`** cạnh *Files* -> chọn **HTML** -> đặt tên chính xác là **`Shell`** (không ghi `.html`) -> dán toàn bộ nội dung `gas-product-report-only/Shell.html`.
5. Tạo file HTML thứ 2: Bấm dấu **`+`** cạnh *Files* -> chọn **HTML** -> đặt tên chính xác là **`ReportApp`** -> dán toàn bộ nội dung `gas-product-report-only/ReportApp.html`.
6. Bấm **Ctrl + S** (hoặc Cmd + S) để lưu toàn bộ 3 file.
7. Khởi tạo Database Google Sheet riêng:
   - Trên thanh công cụ phía trên, chọn hàm **`setupProductReportDatabase`** -> bấm **Run (Chạy)**.
   - Lần đầu tiên Google sẽ yêu cầu cấp quyền -> bấm **Review permissions -> Chọn Gmail của bạn -> Advanced -> Go to ... (unsafe) -> Allow**.
   - Xem **Execution Log** sẽ thấy link Google Sheet vừa được tự động tạo.
8. Xuất bản thành link Web riêng (`/exec`):
   - Bấm **Deploy -> New deployment**.
   - Click biểu tượng bánh răng -> chọn **Web app**.
   - **Execute as**: `Me (email của bạn)`.
   - **Who has access**: `Anyone` (nếu muốn mở tự do) hoặc `Anyone with Google account` / `Only myself` (nếu lưu hành nội bộ).
   - Bấm **Deploy** -> copy đường link **`https://script.google.com/macros/s/.../exec`** để gắn vào nút điều hướng trên Web riêng của bạn.
   - **Mẹo gửi link sạch cho Đối tác B2B / KOC (ẩn 100% giá vốn 1688, COGS & lãi ròng):** gắn thêm **`?view=partner`** vào cuối đường link (ví dụ `https://script.google.com/macros/s/.../exec?view=partner`) hoặc bấm nút **Chép Link Đối tác** ngay trên giao diện Web.

## Lưu ý khi cập nhật dữ liệu sau này
- Nếu sửa nội dung trong `src/data/productReportData.ts` hoặc `src/ProductReportApp.tsx`, chạy lại lệnh:
  ```bash
  node scripts/build-gas-product-report.mjs
  ```
- Sau đó dán đè `gas-product-report-only/ReportApp.html` lên Apps Script -> chọn **Deploy -> Manage deployments -> Biểu tượng bút chì -> New version -> Deploy** để **giữ nguyên 100% URL `/exec` cũ**.
