# HƯỚNG DẪN ĐƯA TRỌN BỘ 4 WEB THE DAIKY MIX LÊN GOOGLE APPS SCRIPT

Toàn bộ mã nguồn đã được đóng gói sẵn trong thư mục `gas-deploy/`, gồm **8 file**:
1. `Code.gs` — Backend Google Apps Script (tự tạo 11 Google Sheet, đồng bộ Sản phẩm / Kho / Đơn hàng / Tài chính / Storefront / WorkspaceSync / GrowthOs, và chạy AI Gemini + giọng đọc TTS tiếng Việt bằng `GEMINI_API_KEY`).
2. `Shell.html` — Khung định tuyến 4 trang (`?page=studio`, `?page=shop`, `?page=store`, `?page=growth`).
3. `StudioApp.html` — Web 1: **Trung tâm Dự án & Studio Viral**.
4. `ShopApp.html` — Web 2: **The Daiky Mix SMART SHOP (Quản lý Bán hàng)**.
5. `StoreApp.html` — Web 3: **Website Cửa hàng Chính hãng (Storefront)**.
6. `GrowthApp.html` — Web 4: **Brand & Growth OS**.
7. `Assets1.html` — Bộ ảnh sản phẩm & bao bì (phần 1).
8. `Assets2.html` — Bộ ảnh sản phẩm, bao bì & 6 sticker Dậu Dậu (phần 2).

---

## BƯỚC 1: Tạo dự án mới trên Google Apps Script
1. Truy cập **https://script.google.com** bằng tài khoản Google của bạn → bấm **Dự án mới (New project)**.
2. Đổi tên dự án thành: `THE DAIKY MIX - SMART SHOP & STUDIO`.

## BƯỚC 2: Dán 8 file từ thư mục `gas-deploy/` vào dự án
1. Mở file mặc định `Mã.gs` (`Code.gs`), xóa hết nội dung cũ → copy toàn bộ nội dung `gas-deploy/Code.gs` dán vào → bấm **Lưu (Ctrl + S)**.
2. Bấm dấu **`+`** cạnh mục **Tệp (Files)** → chọn **HTML** → tạo lần lượt **7 file HTML** (gõ đúng tên, không cần gõ đuôi `.html`):
   - `Shell` → dán nội dung `gas-deploy/Shell.html`
   - `StudioApp` → dán nội dung `gas-deploy/StudioApp.html`
   - `ShopApp` → dán nội dung `gas-deploy/ShopApp.html`
   - `StoreApp` → dán nội dung `gas-deploy/StoreApp.html`
   - `GrowthApp` → dán nội dung `gas-deploy/GrowthApp.html`
   - `Assets1` → dán nội dung `gas-deploy/Assets1.html`
   - `Assets2` → dán nội dung `gas-deploy/Assets2.html`
3. Bấm **Lưu (Ctrl + S)**.

## BƯỚC 3: Thêm `GEMINI_API_KEY` để dùng AI & Giọng đọc TTS
1. Ở thanh menu trái trên `script.google.com`, chọn **Cài đặt dự án (Project Settings)** (biểu tượng bánh răng).
2. Cuộn xuống mục **Thuộc tính tập lệnh (Script properties)** → bấm **Thêm thuộc tính tập lệnh (Add script property)**:
   - **Thuộc tính (Property):** `GEMINI_API_KEY`
   - **Giá trị (Value):** dán API key Gemini của bạn vào.
3. Bấm **Lưu thuộc tính tập lệnh**.

## BƯỚC 4: Khởi tạo Google Sheet Database (11 Sheets)
1. Quay lại mục **Trình chỉnh sửa (Editor)** → mở file `Code.gs`.
2. Ở thanh công cụ phía trên, chọn hàm **`setupDatabase`** → bấm **Chạy (Run)**. *(Nếu bạn đã chạy ở bản cũ trước đó, chạy lại `setupDatabase` sẽ tự bổ sung thêm Sheet `GrowthOs` mà không làm mất dữ liệu cũ).*
3. Lần đầu chạy, Google sẽ hỏi cấp quyền truy cập Google Sheets & kết nối API ngoài → chọn **Xem lại quyền → Nâng cao → Đi tới dự án → Cho phép**.
4. Sau khi chạy xong, trong **Nhật ký thực thi (Execution log)** sẽ hiện link file Google Sheet tên **`The Daiky Mix SMART SHOP MANAGER DATABASE`** nằm ngay trong Google Drive của bạn.

## BƯỚC 5: Triển khai thành Web App
1. Bấm nút **Triển khai (Deploy)** góc trên bên phải → chọn **Triển khai mới (New deployment)** (hoặc **Quản lý các bản triển khai → Chỉnh sửa → Phiên bản mới** nếu đã có deployment cũ).
2. Ở mục **Chọn loại (Select type)** → chọn **Ứng dụng web (Web app)**.
3. Cấu hình:
   - **Thực thi dưới danh nghĩa (Execute as):** `Tôi (Me)`
   - **Ai có quyền truy cập (Who has access):**
     - Chọn **`Bất kỳ ai (Anyone)`** để Storefront công khai hoạt động và đồng bộ API từ web ngoài.
     - Hoặc **`Chỉ mình tôi (Only myself)`** nếu chỉ dùng nội bộ 1 tài khoản.
4. Bấm **Triển khai (Deploy)** → copy đường dẫn **URL Ứng dụng web** (`https://script.google.com/macros/s/.../exec`).

---

## CÁCH SỬ DỤNG 4 WEB SAU KHI DEPLOY
- **Web 1 (Trung tâm Dự án & Studio Viral):** `.../exec` (hoặc `.../exec?page=studio`)
- **Web 2 (SMART SHOP — Quản lý Bán hàng):** `.../exec?page=shop`
- **Web 3 (Storefront — Cửa hàng Chính hãng cho Khách):** `.../exec?page=store`
- **Web 4 (Brand & Growth OS — Chiến lược & Content):** `.../exec?page=growth`
- **Đồng bộ toàn diện trên mọi thiết bị:** Web 1 (`WorkspaceSync`), Web 2 (`Products`, `Orders`, `Inventory`, `Finance`, `Reservations`, `Settings`), Web 3 (`Storefront`), và Web 4 (`GrowthOs`) đều đồng bộ trực tiếp với file Google Sheets trong Drive của bạn.
