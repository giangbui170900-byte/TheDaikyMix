export type RealtimeSyncSource = 'studio' | 'shop_manager' | 'storefront' | 'rd_lab' | 'ai_workforce';

export interface RealtimeSyncMessage {
  source: RealtimeSyncSource;
  detail?: string;
  at: number;
}

const CHANNEL_NAME = 'tdm_realtime_sync_v1';
const STORAGE_PING_KEY = 'tdm_realtime_sync_ping_v1';

export function broadcastRealtimeSync(source: RealtimeSyncSource, detail?: string): void {
  const payload: RealtimeSyncMessage = {
    source,
    detail,
    at: Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel unavailability (e.g., restricted sandboxed iframes)
  }

  try {
    localStorage.setItem(STORAGE_PING_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function subscribeRealtimeSync(onEvent: (msg: RealtimeSyncMessage) => void): () => void {
  let channel: BroadcastChannel | null = null;
  const handleChannelMsg = (ev: MessageEvent) => {
    const data = ev.data as Partial<RealtimeSyncMessage> | null;
    if (data && data.source) {
      onEvent({
        source: data.source,
        detail: data.detail,
        at: Number(data.at || Date.now()),
      });
    }
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.addEventListener('message', handleChannelMsg);
    }
  } catch {
    channel = null;
  }

  const handleStorage = (ev: StorageEvent) => {
    if (ev.key !== STORAGE_PING_KEY || !ev.newValue) return;
    try {
      const parsed = JSON.parse(ev.newValue) as Partial<RealtimeSyncMessage>;
      if (parsed && parsed.source) {
        onEvent({
          source: parsed.source,
          detail: parsed.detail,
          at: Number(parsed.at || Date.now()),
        });
      }
    } catch {
      // Ignore malformed storage payload
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    if (channel) {
      try {
        channel.removeEventListener('message', handleChannelMsg);
        channel.close();
      } catch {
        // Ignore cleanup errors
      }
    }
    window.removeEventListener('storage', handleStorage);
  };
}
