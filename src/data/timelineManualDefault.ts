import type {TimelineManualDoc} from '../types/fengShuiTimeline';

export const DEFAULT_TIMELINE_MANUAL: TimelineManualDoc = {
  title: 'Sổ tay Tự Sửa Code — Web Timeline Phong Thủy (Ất Dậu 2005)',
  subtitle:
    'Tài liệu hướng dẫn chỉnh sửa trực tiếp cho riêng hệ thống Timeline THE DAIKY MIX (Web Server & Google Apps Script Độc lập gas-timeline-only/).',
  updatedAt: '2026-12-02T00:00:00.000Z',
  sections: [
    {
      id: 'sec-01-phan-biet',
      category: '01. Nguyên tắc chung',
      title: 'Phân biệt: Việc sửa trực tiếp trên Web vs Việc cần mở Code',
      targetFile: 'Giao diện Web Timeline / src/',
      lineRange: 'Áp dụng toàn bộ',
      summary:
        'Thêm/sửa/xóa cột mốc, đổi ngày khởi sự, đổi trạng thái, cập nhật KPI/SKU, xem lịch Can Chi hoặc ghi chú trong Sổ tay này đều sửa ngay trên Web (tự lưu Server & Google Sheet TimelinePhongThuy). Chỉ sửa code khi cần đổi dữ liệu gốc mặc định, kéo dài khung năm 2028, đổi màu hệ thống, đổi luật Can Chi hoặc đổi tên file xuất.',
      currentCode:
        '// Không cần mở code nếu bạn chỉ muốn:\n- Thêm / Sửa / Xóa cột mốc hằng ngày\n- Đổi trạng thái (Đã lên lịch -> Hoàn thành)\n- Tra cứu ngày Đại Cát / Giờ Hoàng Đạo 12/2026–12/2027\n- Chỉnh sửa nội dung Sổ tay này và xuất file mới',
      newCode:
        '// Cần mở code khi bạn muốn:\n1. Đổi dữ liệu mẫu gốc (fengShuiTimelineDefaults.ts)\n2. Kéo dài thanh Gantt sang năm 2028 (TimelineApp.tsx)\n3. Đổi màu sắc Ngũ hành / màu thanh Gantt\n4. Đổi luật Can Chi hợp tuổi khác (canChi.ts)\n5. Đổi tên Google Sheet / tiêu đề GAS (Code.gs)',
      notes: 'Luôn kiểm tra xem thao tác có làm được trực tiếp trên giao diện trước khi mở code.',
    },
    {
      id: 'sec-02-ban-do-file',
      category: '02. Bản đồ File Nguồn',
      title: 'Bản đồ 8 File Mã Nguồn của riêng Web Timeline',
      targetFile: 'timeline.html · src/ · serverTimelineExport.ts · gas-timeline-only/',
      lineRange: 'Cấu trúc thư mục',
      summary:
        'Toàn bộ Web Timeline nằm gói gọn trong 8 file tách biệt, không đụng chạm vào 4 Web bán hàng chính. Sửa file trong src/ chỉ cần build lại TimelineApp.html khi bạn muốn cập nhật bản Google Apps Script.',
      currentCode:
        '1. timeline.html -> Tiêu đề tab & Google Fonts (Server)\n2. src/TimelineApp.tsx -> Giao diện 5 tab, Gantt, Lịch, Sổ tay, Modal\n3. src/data/fengShuiTimelineDefaults.ts -> Hồ sơ Ất Dậu 2005, 5 Phase, 22 Mốc\n4. src/utils/canChi.ts -> Bộ tính Julian Day & chấm điểm Đại Cát/Lục Xung\n5. src/utils/timelineExporters.ts -> Xuất CSV, ICS, PNG, PDF/Word trên GAS\n6. src/utils/manualExporters.ts -> Xuất Sổ tay ra 6 định dạng file\n7. serverTimelineExport.ts -> Dựng PDF & Word .docx chuẩn trên Node Server\n8. gas-timeline-only/Code.gs + Shell.html -> Backend GAS độc lập',
      newCode:
        '// Quy tắc build lại sau khi sửa:\n- Chỉ sửa Code.gs hoặc Shell.html -> Sửa thẳng trên script.google.com, Ctrl+S, Deploy New version.\n- Có sửa bất kỳ file nào trong src/ -> Chạy: node scripts/build-gas-timeline.mjs\n  rồi copy file gas-timeline-only/TimelineApp.html (~145 KB) dán đè vào Apps Script.',
      notes: 'Giữ nguyên gas-deploy/ của 4 Web bán hàng, không dùng chung file để tránh xung đột.',
    },
    {
      id: 'sec-03-ten-du-an',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 1: Đổi Tên Dự Án, Khung Thời Gian & Thông Tin Bản Mệnh',
      targetFile: 'src/data/fengShuiTimelineDefaults.ts & gas-timeline-only/Code.gs',
      lineRange: 'Dòng 5–43 (Defaults) · Dòng 11–16 (Code.gs)',
      summary:
        'Thay đổi tên dự án hiển thị trên Banner, tên chủ dự án, năm sinh hoặc đoạn Kim chỉ nam Ngũ hành mặc định.',
      currentCode: `export const DEFAULT_FENG_SHUI_TIMELINE_STATE: FengShuiTimelineState = {
  projectName: 'THE DAIKY MIX · Lộ trình Tăng trưởng & Vận hành LumiCube',
  horizonLabel: 'Tháng 12/2026 – Trọn Năm 2027',
  profile: {
    ownerName: 'Chủ sáng lập THE DAIKY MIX (Dậu Dậu)',
    birthYear: 2005,
    canChiYear: 'Ất Dậu',
    napAm: 'Tuyền Trung Thủy (Nước trong suối nguồn)',`,
      newCode: `export const DEFAULT_FENG_SHUI_TIMELINE_STATE: FengShuiTimelineState = {
  projectName: 'THE DAIKY MIX · Kế hoạch Kinh doanh 2027 (Tùy chỉnh)',
  horizonLabel: 'Tháng 12/2026 – Trọn Năm 2027',
  profile: {
    ownerName: 'Tên Chủ Shop Của Bạn',
    birthYear: 2005,
    canChiYear: 'Ất Dậu',
    napAm: 'Tuyền Trung Thủy (Nước trong suối nguồn)',`,
      notes: 'Sau khi sửa xong, bấm nút "Mặc định" trên thanh công cụ để trình duyệt nạp dữ liệu gốc mới.',
    },
    {
      id: 'sec-04-them-moc-goc',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 2: Thêm / Sửa Cột Mốc & Giai Đoạn Mặc Định',
      targetFile: 'src/data/fengShuiTimelineDefaults.ts',
      lineRange: 'Dòng 44–100 (phases) · Dòng 101–463 (milestones)',
      summary:
        'Thêm một cột mốc cố định vào danh sách 22 cột mốc gốc để luôn tự động có sẵn trên mọi thiết bị mới.',
      currentCode: `    {
      id: 'ms-22',
      phaseId: 'p5_dai_hai_q4_2027',
      title: 'Đại Cát Tổng Kết Năm 2027...',
      startDate: '2027-12-28',
      endDate: '2027-12-31',
      ...
    },
  ],`,
      newCode: `    {
      id: 'ms-23',
      phaseId: 'p1_khoi_thuy_12_2026',
      title: 'Tên cột mốc mới của bạn',
      startDate: '2026-12-12', // Định dạng bắt buộc YYYY-MM-DD
      endDate: '2026-12-16',
      owner: 'Founder',
      targetSku: 'TDM-CUBE-12-PRO',
      elementFocus: 'Thủy', // 'Thủy' | 'Kim' | 'Mộc'
      recommendedHour: '07:00–09:00 (Thìn · Nhị Hợp)',
      fengShuiNote: 'Ghi chú phong thủy riêng.',
      deliverable: 'Sản phẩm bàn giao cụ thể',
      kpiTarget: '30 đơn đầu tiên',
      priority: 'Trọng tâm', // 'Trọng tâm' | 'Cao' | 'Bình thường'
      status: 'planned',     // 'planned' | 'in_progress' | 'completed' | 'awaiting_auspicious'
    },`,
      notes: 'Lưu ý id phải là duy nhất (ví dụ ms-23, ms-24). Nếu thêm phaseId mới phải khai báo thêm trong src/types/fengShuiTimeline.ts.',
    },
    {
      id: 'sec-05-mo-rong-2028',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 3: Mở Rộng Khung Thời Gian Gantt & Lịch Sang Năm 2028',
      targetFile: 'src/TimelineApp.tsx · timelineExporters.ts · serverTimelineExport.ts',
      lineRange: 'TimelineApp dòng 55–93, 796, 863 · Exporters dòng 229–243, 320',
      summary:
        'Khi sang cuối năm 2027 và muốn kéo dài biểu đồ Gantt 13 tháng thành 16 hoặc 25 tháng (hết 2028), sửa đồng bộ mảng tháng và biến GANTT_END_MS.',
      currentCode: `// src/TimelineApp.tsx
const MONTHS_2026_2027 = [
  {key: '2026-12', label: 'T12/26', fullLabel: 'Tháng 12 / 2026', year: 2026, month: 12},
  // ... đến 2027-12
];
const GANTT_START_MS = Date.UTC(2026, 11, 1);
const GANTT_END_MS = Date.UTC(2027, 11, 31, 23, 59, 59); // Tháng JS đếm từ 0 (11 = Tháng 12)`,
      newCode: `// Thêm tháng mới vào cuối mảng MONTHS_2026_2027:
  {key: '2028-01', label: 'T01/28', fullLabel: 'Tháng 01 / 2028', year: 2028, month: 1},
  {key: '2028-02', label: 'T02/28', fullLabel: 'Tháng 02 / 2028', year: 2028, month: 2},
  {key: '2028-03', label: 'T03/28', fullLabel: 'Tháng 03 / 2028', year: 2028, month: 3},
// Sửa mốc kết thúc Gantt sang 31/03/2028 (tháng 3 = số 2):
const GANTT_END_MS = Date.UTC(2028, 2, 31, 23, 59, 59);
// Đổi grid-cols-[repeat(13,minmax(0,1fr))] -> repeat(16,minmax(0,1fr)) ở TimelineApp.tsx`,
      notes: 'Cập nhật tương ứng mảng MONTHS trong src/utils/timelineExporters.ts (xuất PNG) và serverTimelineExport.ts (xuất PDF).',
    },
    {
      id: 'sec-06-doi-mau',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 4: Đổi Màu Sắc Ngũ Hành & Màu Thanh Gantt',
      targetFile: 'src/TimelineApp.tsx & src/utils/timelineExporters.ts',
      lineRange: 'TimelineApp dòng 71–89, 127–133, 838 · Exporters dòng 261, 362–370',
      summary:
        'Tùy biến mã màu Midnight Navy (#142238), Champagne Gold (#D6B779), Xanh Rêu (#2E5A44) cho hợp sở thích cá nhân hoặc nhận diện mới.',
      currentCode: `const ELEMENT_SWATCH: Record<ElementFocus, {bar: string; text: string; bgSoft: string}> = {
  Thủy: {bar: 'bg-[#142238]', text: 'text-[#142238]', bgSoft: 'bg-[#EFF6FF]'},
  Kim:  {bar: 'bg-[#B89347]', text: 'text-[#8F6B23]', bgSoft: 'bg-[#F8FAFC]'},
  Mộc:  {bar: 'bg-[#2E5A44]', text: 'text-[#1E5631]', bgSoft: 'bg-[#F0FDF4]'},
};`,
      newCode: `// Ví dụ chuyển Hành Thủy sang Xanh Sapphire đậm hơn (#0B3B69):
const ELEMENT_SWATCH: Record<ElementFocus, {bar: string; text: string; bgSoft: string}> = {
  Thủy: {bar: 'bg-[#0B3B69]', text: 'text-[#0B3B69]', bgSoft: 'bg-[#EFF6FF]'},
  Kim:  {bar: 'bg-[#C9A24D]', text: 'text-[#8F6B23]', bgSoft: 'bg-[#F8FAFC]'},
  Mộc:  {bar: 'bg-[#1E5631]', text: 'text-[#1E5631]', bgSoft: 'bg-[#F0FDF4]'},
};`,
      notes: 'Nếu muốn màu trong ảnh PNG xuất ra khớp 100%, sửa thêm biến barColor ở dòng 362–370 trong timelineExporters.ts.',
    },
    {
      id: 'sec-07-can-chi',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 5: Điều Chỉnh Luật Chấm Điểm Ngày Đại Cát / Lục Xung',
      targetFile: 'src/utils/canChi.ts',
      lineRange: 'Dòng 51–95 (hàm getDayCanChi)',
      summary:
        'Tùy chỉnh câu tư vấn phong thủy, khung giờ vàng gợi ý hoặc luật Nhị hợp/Tam hợp/Lục xung khi áp dụng cho năm sinh khác.',
      currentCode: `  if (chi === 'Thìn') {
    compatibility = 'dai_cat';
    compatibilityLabel = 'Đại Cát';
    relationTag = 'Nhị hợp Thìn–Dậu';
    bestHours = ['07:00–09:00 (Thìn)', '09:00–11:00 (Tỵ)', '17:00–19:00 (Dậu)'];
    guidance = 'Ngày Nhị Hợp Lục Hợp với tuổi Dậu: rất đẹp để khai trương...';
  } else if (chi === 'Mão') {
    compatibility = 'luu_y';
    compatibilityLabel = 'Cần lưu ý';
    relationTag = 'Lục xung Mão–Dậu';
  }`,
      newCode: `// Có thể thêm điều kiện Thiên Can hợp bản mệnh Tuyền Trung Thủy (Canh/Tân Kim hoặc Nhâm/Quý Thủy):
  if (chi === 'Thìn') {
    compatibility = 'dai_cat';
    compatibilityLabel = (can === 'Canh' || can === 'Nhâm') ? 'Thượng Cát' : 'Đại Cát';
    relationTag = 'Nhị hợp Thìn–Dậu';
    bestHours = ['07:00–09:00 (Thìn)', '09:00–11:00 (Tỵ)', '17:00–19:00 (Dậu)'];
  }`,
      notes: 'Không sửa hàm toJulianDayNumber (dòng 22–39) vì đó là công thức thiên văn tính Can Chi chuẩn xác.',
    },
    {
      id: 'sec-08-ten-file-ics-png',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 6: Đổi Tên File Xuất Ra, Giờ Nhắc Lịch .ics & Cỡ Ảnh PNG',
      targetFile: 'src/utils/timelineExporters.ts & server.ts',
      lineRange: 'Exporters dòng 151, 167, 214, 222, 245–249, 398, 417, 442 · server.ts dòng 1656, 1672',
      summary:
        'Đổi tên file tải xuống khi xuất CSV/PDF/Word/PNG/ICS, chỉnh thời gian báo chuông nhắc lịch Google Calendar và chiều cao hàng ảnh PNG.',
      currentCode: `// Nhắc trước 2 tiếng trên Google Calendar (dòng 214):
'TRIGGER:-PT2H',
// Kích thước ảnh PNG (dòng 245–246):
const width = 2400;
const rowH = 54;
// Tên file CSV (dòng 151):
triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.csv');`,
      newCode: `// Đổi thành nhắc trước 1 ngày (-P1D) hoặc 30 phút (-PT30M):
'TRIGGER:-P1D',
// Tăng chiều cao dòng ảnh PNG nếu tên công việc dài:
const width = 2400;
const rowH = 64;
// Đổi tên file tải về theo ý muốn:
triggerBlobDownload(blob, 'THE_DAIKY_MIX_KeHoach_2027.csv');`,
      notes: 'Nếu chạy trên Server, nhớ đổi thêm chuỗi filename="..." ở dòng 1656 (PDF) và 1672 (Word) trong server.ts.',
    },
    {
      id: 'sec-09-sua-gas-truc-tiep',
      category: '03. Công thức Sửa Code',
      title: 'Công thức 7: Sửa Trực Tiếp Google Sheet Name & Tiêu Đề Trên GAS (Không Cần Build)',
      targetFile: 'gas-timeline-only/Code.gs & gas-timeline-only/Shell.html',
      lineRange: 'Code.gs dòng 11–16, 91–97 · Shell.html dòng 10–13',
      summary:
        'Chỉnh sửa trực tiếp trên trình duyệt tại script.google.com mà không cần mở máy tính build lại React.',
      currentCode: `const TIMELINE_APP = {
  TITLE: "THE DAIKY MIX · Timeline Phong Thủy (Ất Dậu 2005)",
  SHEET_TITLE: "THE DAIKY MIX — TIMELINE PHONG THỦY (Ất Dậu 2005)",
  TAB_NAME: "TimelinePhongThuy",
  PROP_KEY: "TIMELINE_DB_ID"
};`,
      newCode: `const TIMELINE_APP = {
  TITLE: "LỊCH TRÌNH PHONG THỦY · THE DAIKY MIX",
  SHEET_TITLE: "THE DAIKY MIX — DATABASE TIMELINE 2027",
  TAB_NAME: "TimelinePhongThuy",
  PROP_KEY: "TIMELINE_DB_ID"
};`,
      notes: 'Sửa xong bấm Ctrl + S rồi vào Deploy -> Manage deployments -> Edit -> New version -> Deploy để giữ nguyên URL /exec.',
    },
    {
      id: 'sec-10-build-deploy-lai',
      category: '04. Quy trình Build & Lưu trữ',
      title: 'Công thức 8: Đóng Gói Lại GAS & Xử Lý Khi "Sửa Code Xong Chưa Thấy Đổi"',
      targetFile: 'scripts/build-gas-timeline.mjs & gas-timeline-only/TimelineApp.html',
      lineRange: 'Toàn bộ quy trình phát hành',
      summary:
        'Sau khi sửa bất kỳ file nào trong src/, trình duyệt có thể vẫn giữ dữ liệu cũ trong localStorage (tdm_fengshui_timeline_v1) hoặc Google Sheet. Hãy làm đúng 3 bước dưới đây.',
      currentCode: `# Bước 1: Kiểm tra lỗi TypeScript trước khi đóng gói
npm run lint
# Bước 2: Đóng gói lại file TimelineApp.html cho Google Apps Script
node scripts/build-gas-timeline.mjs`,
      newCode: `# Bước 3: Cập nhật lên Google Apps Script (Giữ nguyên link /exec)
1. Mở gas-timeline-only/TimelineApp.html -> Ctrl+A -> Ctrl+C
2. Vào script.google.com -> mở file TimelineApp -> dán đè -> Ctrl+S
3. Deploy -> Manage deployments -> biểu tượng Cây bút -> New version -> Deploy
# Mẹo: Nếu sửa dữ liệu gốc trong fengShuiTimelineDefaults.ts, bấm nút "Mặc định" trên góc phải Web để nạp lại bản mới.`,
      notes: 'File TimelineApp.html sau build chỉ nặng ~145 KB, tương thích 100% HtmlService của Google.',
    },
  ],
};
