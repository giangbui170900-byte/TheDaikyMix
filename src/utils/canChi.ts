import type {CanChiDayInfo, CompatibilityLevel} from '../types/fengShuiTimeline';

const THIEN_CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const DIA_CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;

const CHI_ELEMENT: Record<string, 'Mộc' | 'Hỏa' | 'Thổ' | 'Kim' | 'Thủy'> = {
  Tý: 'Thủy',
  Sửu: 'Thổ',
  Dần: 'Mộc',
  Mão: 'Mộc',
  Thìn: 'Thổ',
  Tỵ: 'Hỏa',
  Ngọ: 'Hỏa',
  Mùi: 'Thổ',
  Thân: 'Kim',
  Dậu: 'Kim',
  Tuất: 'Thổ',
  Hợi: 'Thủy',
};

// Tính Julian Day Number chuẩn từ YYYY-MM-DD
export function toJulianDayNumber(isoDate: string): number {
  const parts = isoDate.split('-').map(Number);
  const year = parts[0] || 2026;
  const month = parts[1] || 12;
  const day = parts[2] || 2;
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function getDayCanChi(isoDate: string): CanChiDayInfo {
  const jdn = toJulianDayNumber(isoDate);
  // Mốc kiểm chứng: 2000-01-01 là JDN 2451545 (Mậu Ngọ: Can=4, Chi=6)
  const canIdx = ((jdn + 9) % 10 + 10) % 10;
  const chiIdx = ((jdn + 1) % 12 + 12) % 12;

  const can = THIEN_CAN[canIdx];
  const chi = DIA_CHI[chiIdx];
  const dayElement = CHI_ELEMENT[chi] || 'Thủy';

  // Đánh giá tương hợp cho tuổi Ất Dậu (2005) — Tuyền Trung Thủy (Hành Thủy)
  let compatibility: CompatibilityLevel = 'binh_hoa';
  let compatibilityLabel = 'Bình hòa';
  let relationTag = 'Vận hành đều';
  let bestHours: string[] = ['07:00–09:00 (Thìn)', '09:00–11:00 (Tỵ)', '15:00–17:00 (Thân)'];
  let guidance = 'Phù hợp xử lý đơn hàng, QC sản phẩm, sản xuất nội dung và chăm sóc khách.';

  if (chi === 'Thìn') {
    compatibility = 'dai_cat';
    compatibilityLabel = 'Đại Cát';
    relationTag = 'Nhị hợp Thìn–Dậu';
    bestHours = ['07:00–09:00 (Thìn)', '09:00–11:00 (Tỵ)', '17:00–19:00 (Dậu)'];
    guidance = 'Ngày Nhị Hợp Lục Hợp với tuổi Dậu: rất đẹp để khai trương chiến dịch, chốt xưởng lớn hoặc ký hợp đồng B2B.';
  } else if (chi === 'Tỵ' || chi === 'Sửu') {
    compatibility = 'dai_cat';
    compatibilityLabel = 'Đại Cát';
    relationTag = 'Tam hợp Tỵ–Dậu–Sửu (Kim cục)';
    bestHours = ['09:00–11:00 (Tỵ)', '15:00–17:00 (Thân)', '21:00–23:00 (Hợi)'];
    guidance = 'Ngày Tam Hợp Kim Cục sinh Thủy: vượng tài lộc, hợp mở bán SKU mới, đẩy ngân sách quảng cáo và thu tiền.';
  } else if (chi === 'Thân' || chi === 'Dậu') {
    compatibility = 'cat';
    compatibilityLabel = 'Cát (Kim sinh Thủy)';
    relationTag = chi === 'Dậu' ? 'Trực tuổi Dậu · Kim vượng' : 'Kim tương sinh Thủy';
    bestHours = ['07:00–09:00 (Thìn)', '15:00–17:00 (Thân)', '17:00–19:00 (Dậu)'];
    guidance = 'Khí Kim dồi dào dưỡng Tuyền Trung Thủy: rất tốt để định giá, đàm phán nhà cung cấp 1688/xưởng mộc và chốt doanh thu.';
  } else if (chi === 'Hợi' || chi === 'Tý') {
    compatibility = 'cat';
    compatibilityLabel = 'Cát (Thủy vượng)';
    relationTag = 'Đồng hành Thủy';
    bestHours = ['07:00–09:00 (Thìn)', '17:00–19:00 (Dậu)', '21:00–23:00 (Hợi)'];
    guidance = 'Nước suối Tuyền Trung Thủy gặp vượng khí: hợp sáng tạo nội dung, viết thông điệp khắc bảng đồng và chăm sóc Zalo OA.';
  } else if (chi === 'Mão') {
    compatibility = 'luu_y';
    compatibilityLabel = 'Cần lưu ý';
    relationTag = 'Lục xung Mão–Dậu';
    bestHours = ['07:00–09:00 (Thìn)', '15:00–17:00 (Thân)'];
    guidance = 'Ngày Mão Lục Xung tuổi Dậu: nên ưu tiên kiểm kho, tối ưu nội bộ, kiểm tra QC; hạn chế khai trương hay ký kết lớn.';
  } else if (chi === 'Ngọ') {
    compatibility = 'binh_hoa';
    compatibilityLabel = 'Bình hòa (Lưu ý giờ)';
    relationTag = 'Tứ hành xung nhẹ';
    bestHours = ['07:00–09:00 (Thìn)', '21:00–23:00 (Hợi)'];
    guidance = 'Làm việc theo checklist định sẵn; nếu cần chốt việc quan trọng hãy chọn khung giờ Thìn hoặc Hợi.';
  }

  return {
    isoDate,
    can,
    chi,
    fullCanChi: `${can} ${chi}`,
    dayElement,
    compatibility,
    compatibilityLabel,
    relationTag,
    bestHours,
    guidance,
  };
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function findNextAuspiciousDates(fromIso: string, count = 4): CanChiDayInfo[] {
  const results: CanChiDayInfo[] = [];
  for (let i = 0; i < 45 && results.length < count; i++) {
    const candidate = addDaysIso(fromIso, i);
    const info = getDayCanChi(candidate);
    if (info.compatibility === 'dai_cat') {
      results.push(info);
    }
  }
  return results;
}

export function formatVnDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatShortVnDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}`;
}
