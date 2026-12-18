import {useEffect, useState} from 'react';

declare global {
  interface Window {
    __TDM_GAS__?: {
      isGas?: boolean;
      appUrl?: string;
      page?: string;
    };
    __TDM_ASSETS__?: Record<string, string>;
    google?: {
      script?: {
        run?: {
          withSuccessHandler: <T = unknown>(cb: (res: T) => void) => {
            withFailureHandler: (errCb: (err: Error) => void) => Record<
              string,
              (...args: unknown[]) => void
            >;
          };
          [fnName: string]: unknown;
        };
      };
    };
  }
}

export function isRunningInGas(): boolean {
  if (typeof window === 'undefined') return false;
  if (!window.google?.script?.run) return false;
  if (window.__TDM_GAS__?.isGas) return true;
  const host = window.location?.hostname || '';
  return /googleusercontent\.com|script\.google\.com/i.test(host);
}

export function getGasAppUrl(): string {
  if (typeof window === 'undefined') return '';
  return String(window.__TDM_GAS__?.appUrl || '').trim();
}

export function getShopPageUrl(): string {
  const appUrl = getGasAppUrl();
  if (isRunningInGas() && appUrl) {
    return `${appUrl}?page=shop`;
  }
  return './shop-manager.html';
}

export function getStudioPageUrl(): string {
  const appUrl = getGasAppUrl();
  if (isRunningInGas() && appUrl) {
    return `${appUrl}?page=studio`;
  }
  return './';
}

export function getStorefrontPageUrl(): string {
  const appUrl = getGasAppUrl();
  if (isRunningInGas() && appUrl) {
    return `${appUrl}?page=store`;
  }
  return './storefront.html';
}

export function getGrowthOsPageUrl(): string {
  const appUrl = getGasAppUrl();
  if (isRunningInGas() && appUrl) {
    return `${appUrl}?page=growth`;
  }
  return './growth-os.html';
}

export function getProductReportPageUrl(): string {
  return './product-report.html';
}

export function getTechnicalManualPageUrl(): string {
  return './technical-manual.html';
}

export function getAiWorkforcePageUrl(): string {
  return './ai-workforce.html';
}

export function resolveAssetSrc(path: string): string {
  if (!path) return path;
  if (typeof window !== 'undefined' && window.__TDM_ASSETS__?.[path]) {
    return window.__TDM_ASSETS__[path];
  }
  if (path.startsWith('/src/assets/')) {
    return path.slice(1);
  }
  return path;
}

export function callGas<T = unknown>(fnName: string, ...args: unknown[]): Promise<T> {
  return new Promise((resolve, reject) => {
    const runner = window.google?.script?.run;
    if (!runner) {
      reject(new Error('Google Apps Script runtime is not available.'));
      return;
    }
    const chain = runner
      .withSuccessHandler<T>((res) => resolve(res))
      .withFailureHandler((err) => reject(err instanceof Error ? err : new Error(String(err))));
    const fn = chain[fnName];
    if (typeof fn !== 'function') {
      reject(new Error(`Apps Script function "${fnName}" not found.`));
      return;
    }
    fn(...args);
  });
}

let assetsBootStarted = false;

export function ensureGasAssetsLoaded(): void {
  if (assetsBootStarted || !isRunningInGas()) return;
  assetsBootStarted = true;

  const loadChunk = (partIndex: number) =>
    callGas<string>('getAssetsChunkJson', partIndex)
      .then((jsonText) => {
        if (!jsonText) return;
        const parsed = JSON.parse(jsonText) as Record<string, string>;
        window.__TDM_ASSETS__ = Object.assign(window.__TDM_ASSETS__ || {}, parsed);
        window.dispatchEvent(new Event('tdm-assets-loaded'));
      })
      .catch(() => {
        // Ignore missing optional asset chunk
      });

  loadChunk(1);
  loadChunk(2);
}

export function useGasAssetsReady(): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!isRunningInGas()) return;
    ensureGasAssetsLoaded();
    const onLoaded = () => setTick((n) => n + 1);
    window.addEventListener('tdm-assets-loaded', onLoaded);
    return () => window.removeEventListener('tdm-assets-loaded', onLoaded);
  }, []);

  return tick;
}
