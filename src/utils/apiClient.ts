import {callGas, isRunningInGas} from './gasBridge';

export class ApiClientError extends Error {
  status?: number;
  requiresPaidKey?: boolean;

  constructor(message: string, status?: number, requiresPaidKey?: boolean) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.requiresPaidKey = requiresPaidKey;
  }
}

function diagnoseHtmlResponse(rawText: string, res: Response, endpointLabel: string): string {
  const lower = rawText.toLowerCase();
  if (
    lower.includes('accounts.google.com') ||
    lower.includes('servicelogin') ||
    (res.redirected && /accounts\.google|login/i.test(res.url || ''))
  ) {
    return `${endpointLabel}: Phiên truy cập AI Studio / Google đã hết hạn (bị chuyển hướng sang trang đăng nhập). Vui lòng tải lại trang (F5) rồi thử lại.`;
  }
  if (lower.includes('id="root"') || lower.includes('the daiky mix')) {
    return `${endpointLabel}: Máy chủ hiện tại đang trả về trang tĩnh (HTML) thay vì API Express (HTTP ${res.status}). Vui lòng tải lại trang (F5), hoặc mở lại từ bản chạy server đầy đủ (AI Studio / Cloud Run).`;
  }
  if (/googleusercontent\.com|script\.google\.com/i.test(window.location?.hostname || '')) {
    return `${endpointLabel}: Đang chạy trong Google Apps Script nhưng chưa gọi được hàm Code.gs. Vui lòng cập nhật đủ 6 file trong gas-deploy/ và chọn New version khi Deploy.`;
  }
  return `${endpointLabel} trả về trang HTML thay vì JSON (HTTP ${res.status}). Kiểm tra lại kết nối server hoặc tải lại trang (F5).`;
}

export async function parseJsonResponse<T>(res: Response, endpointLabel = 'API'): Promise<T> {
  const rawText = await res.text();
  const trimmed = rawText.trimStart();

  if (trimmed.startsWith('<')) {
    throw new ApiClientError(diagnoseHtmlResponse(rawText, res, endpointLabel), res.status);
  }

  let parsed: (T & {error?: string; requiresPaidKey?: boolean}) | null = null;
  if (trimmed) {
    try {
      parsed = JSON.parse(rawText) as T & {error?: string; requiresPaidKey?: boolean};
    } catch {
      throw new ApiClientError(
        `${endpointLabel} trả về dữ liệu không phải JSON hợp lệ (HTTP ${res.status}).`,
        res.status,
      );
    }
  }

  if (!res.ok) {
    throw new ApiClientError(
      parsed?.error || `${endpointLabel} gặp lỗi HTTP ${res.status}.`,
      res.status,
      Boolean(parsed?.requiresPaidKey),
    );
  }

  if (!parsed) {
    throw new ApiClientError(`${endpointLabel} trả về phản hồi rỗng.`, res.status);
  }

  return parsed;
}

export async function postApiJson<T>(
  url: string,
  body: unknown,
  options?: {
    gasFn?: string;
    gasArgs?: unknown[];
    label?: string;
  },
): Promise<T> {
  const label = options?.label || url;

  if (isRunningInGas()) {
    if (options?.gasFn) {
      const args = options.gasArgs ?? [body];
      return await callGas<T>(options.gasFn, ...args);
    }
    throw new ApiClientError(
      `Chức năng "${label}" cần chạy trên web chính (Cloud Run / AI Studio) để kết nối server AI.`,
    );
  }

  const doPost = (targetUrl: string) =>
    fetch(targetUrl, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });

  const firstRes = await doPost(url);
  const firstText = await firstRes.text();
  if (firstText.trimStart().startsWith('<')) {
    // Retry once bypassing any intermediate proxy/SW cache
    const sep = url.includes('?') ? '&' : '?';
    const retryRes = await doPost(`${url}${sep}_t=${Date.now()}`);
    return parseJsonResponse<T>(retryRes, label);
  }

  // Re-wrap firstText into synthetic Response-compatible parsing
  const syntheticRes = new Response(firstText, {
    status: firstRes.status,
    statusText: firstRes.statusText,
    headers: firstRes.headers,
  });
  return parseJsonResponse<T>(syntheticRes, label);
}

export async function getJsonSafe<T>(url: string, label = 'Dữ liệu'): Promise<T> {
  const res = await fetch(url, {cache: 'no-store'});
  return parseJsonResponse<T>(res, label);
}
