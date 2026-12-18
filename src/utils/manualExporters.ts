import type {ManualSection, TimelineManualDoc} from '../types/fengShuiTimeline';
import {callGas, isRunningInGas} from './gasBridge';

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function csvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' | ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildManualMarkdown(manual: TimelineManualDoc): string {
  const lines: string[] = [
    `# ${manual.title}`,
    `> ${manual.subtitle}`,
    `> Cập nhật lần cuối: ${new Date(manual.updatedAt || Date.now()).toLocaleString('vi-VN')}`,
    '',
    '---',
    '',
  ];

  manual.sections.forEach((sec: ManualSection, idx: number) => {
    lines.push(`## ${idx + 1}. [${sec.category}] ${sec.title}`);
    if (sec.targetFile || sec.lineRange) {
      lines.push(`* **File cần mở:** \`${sec.targetFile || '—'}\`  |  **Vị trí dòng:** \`${sec.lineRange || '—'}\``);
    }
    if (sec.summary) {
      lines.push(`* **Mục tiêu & Hướng dẫn:** ${sec.summary}`);
    }
    if (sec.currentCode.trim()) {
      lines.push('', '**Code hiện tại / Cấu trúc tham chiếu:**', '```ts', sec.currentCode.trim(), '```');
    }
    if (sec.newCode.trim()) {
      lines.push('', '**Code mới / Cách thực hiện:**', '```ts', sec.newCode.trim(), '```');
    }
    if (sec.notes.trim()) {
      lines.push('', `> **Lưu ý quan trọng:** ${sec.notes.trim()}`);
    }
    lines.push('', '---', '');
  });

  return lines.join('\n');
}

export function buildManualHtml(manual: TimelineManualDoc, forWord = false): string {
  const sectionsHtml = manual.sections
    .map((sec, idx) => {
      return `
      <section class="sec">
        <div class="cat">${escapeHtml(sec.category)} · Mục ${String(idx + 1).padStart(2, '0')}</div>
        <h2>${escapeHtml(sec.title)}</h2>
        <div class="meta">
          <strong>File:</strong> <code>${escapeHtml(sec.targetFile || '—')}</code>
          &nbsp;|&nbsp;
          <strong>Vị trí:</strong> <code>${escapeHtml(sec.lineRange || '—')}</code>
        </div>
        ${sec.summary ? `<p class="summary">${escapeHtml(sec.summary)}</p>` : ''}
        ${
          sec.currentCode.trim()
            ? `<div class="code-label">Code hiện tại / Tham chiếu:</div><pre>${escapeHtml(sec.currentCode.trim())}</pre>`
            : ''
        }
        ${
          sec.newCode.trim()
            ? `<div class="code-label">Code mới / Thao tác thay thế:</div><pre class="new-code">${escapeHtml(sec.newCode.trim())}</pre>`
            : ''
        }
        ${sec.notes.trim() ? `<div class="note"><strong>Lưu ý:</strong> ${escapeHtml(sec.notes.trim())}</div>` : ''}
      </section>`;
    })
    .join('\n');

  const docAttrs = forWord
    ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
    : '';

  return `<!DOCTYPE html>
<html lang="vi"${docAttrs}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(manual.title)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0F1E33; background: #F8FAFC; margin: 0; padding: 20px; line-height: 1.55; font-size: 13px; }
  .wrap { max-width: 920px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden; }
  .banner { background: #142238; color: #FFFFFF; padding: 22px 26px; border-bottom: 4px solid #D6B779; }
  .eyebrow { color: #D6B779; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px; }
  h1 { margin: 0 0 6px; font-size: 21px; }
  .sub { color: #CBD5E1; font-size: 12.5px; margin: 0; }
  .body { padding: 22px 26px; }
  .sec { border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px 18px; margin-bottom: 16px; page-break-inside: avoid; }
  .cat { color: #9A6B16; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
  h2 { margin: 4px 0 8px; font-size: 16px; color: #142238; }
  .meta { font-size: 12px; color: #475569; margin-bottom: 10px; background: #F8FAFC; padding: 6px 10px; border-radius: 6px; border: 1px solid #E2E8F0; }
  code { font-family: Consolas, "Courier New", monospace; color: #1D4E89; font-weight: 600; }
  .summary { margin: 0 0 10px; color: #1E293B; }
  .code-label { font-size: 11.5px; font-weight: 700; color: #142238; margin: 8px 0 4px; }
  pre { background: #F8FAFC; border: 1px solid #CBD5E1; border-left: 4px solid #64748B; padding: 10px 12px; border-radius: 6px; font-family: Consolas, "Courier New", monospace; font-size: 11.5px; white-space: pre-wrap; word-break: break-word; margin: 0 0 8px; color: #0F172A; }
  pre.new-code { border-left-color: #142238; background: #F1F5F9; }
  .note { background: #FBF8F1; border-left: 4px solid #D6B779; padding: 8px 12px; font-size: 12px; color: #334155; margin-top: 8px; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="banner">
      <div class="eyebrow">THE DAIKY MIX · BẢN MỆNH ẤT DẬU 2005 (TUYỀN TRUNG THỦY)</div>
      <h1>${escapeHtml(manual.title)}</h1>
      <p class="sub">${escapeHtml(manual.subtitle)}</p>
    </div>
    <div class="body">${sectionsHtml}</div>
  </div>
</body>
</html>`;
}

export function exportManualMarkdown(manual: TimelineManualDoc): void {
  const md = buildManualMarkdown(manual);
  const blob = new Blob([md], {type: 'text/markdown;charset=utf-8;'});
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.md');
}

export function exportManualHtml(manual: TimelineManualDoc): void {
  const html = buildManualHtml(manual, false);
  const blob = new Blob([html], {type: 'text/html;charset=utf-8;'});
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.html');
}

export function exportManualCsv(manual: TimelineManualDoc): void {
  const headers = [
    'STT',
    'Nhóm mục',
    'Tiêu đề công thức',
    'File cần mở',
    'Vị trí dòng',
    'Hướng dẫn tóm tắt',
    'Code hiện tại',
    'Code mới / Cách sửa',
    'Lưu ý quan trọng',
  ];
  const rows = manual.sections.map((s, idx) =>
    [idx + 1, s.category, s.title, s.targetFile, s.lineRange, s.summary, s.currentCode, s.newCode, s.notes]
      .map(csvCell)
      .join(',')
  );
  const csv = `\uFEFF${headers.map(csvCell).join(',')}\r\n${rows.join('\r\n')}`;
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.csv');
}

export function exportManualJson(manual: TimelineManualDoc): void {
  const json = JSON.stringify(manual, null, 2);
  const blob = new Blob([json], {type: 'application/json;charset=utf-8;'});
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.json');
}

export async function exportManualPdf(manual: TimelineManualDoc): Promise<void> {
  if (isRunningInGas()) {
    const html = buildManualHtml(manual, false);
    const b64 = await callGas<string>('exportTimelinePdfBase64', html);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], {type: 'application/pdf'});
    triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.pdf');
    return;
  }

  const res = await fetch('/api/timeline/manual/export/pdf', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({manual}),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(txt || 'Không thể xuất file PDF Sổ tay.');
  }
  const blob = await res.blob();
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.pdf');
}

export async function exportManualDocx(manual: TimelineManualDoc): Promise<void> {
  if (isRunningInGas()) {
    const wordHtml = buildManualHtml(manual, true);
    const blob = new Blob(['\uFEFF', wordHtml], {type: 'application/msword;charset=utf-8;'});
    triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.doc');
    return;
  }

  const res = await fetch('/api/timeline/manual/export/docx', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({manual}),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(txt || 'Không thể xuất file Word Sổ tay.');
  }
  const blob = await res.blob();
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_SoTay_SuaCode_Timeline.docx');
}
