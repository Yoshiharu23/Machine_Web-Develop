"use client";
import { useEffect } from "react";
// Reactの描画が済み、表示中のタブである場合だけ、取得済みIDを既読にする。
export function useContactReceipts(threadId: string | undefined, messageIds: string[], api: (payload: Record<string, unknown>) => Promise<unknown>, refresh: () => Promise<void>, failed: () => void, readVersion: number) {
  const ids = JSON.stringify(messageIds);
  useEffect(() => {
    if (!threadId) return;
    let cancelled = false, sending = false, complete = false;
    async function acknowledge() {
      if (cancelled || sending || complete || document.visibilityState !== "visible") return;
      sending = true;
      try {
        const messages: string[] = JSON.parse(ids);
        for (let offset = 0; offset < messages.length; offset += 500) {
          if (cancelled) return;
          await api({ action: "seen", id: threadId, message_ids: messages.slice(offset, offset + 500) });
        }
        complete = true;
        if (!cancelled) await refresh();
      } catch { if (!cancelled) failed(); }
      finally { sending = false; }
    }
    void acknowledge();
    document.addEventListener("visibilitychange", acknowledge);
    return () => { cancelled = true; document.removeEventListener("visibilitychange", acknowledge); };
  }, [threadId, ids, api, refresh, failed, readVersion]);
}
