import { setTimeout } from "node:timers/promises";
export async function contactWorkerLoop(
  batch: () => Promise<void>, signal: AbortSignal,
  wait: (signal: AbortSignal) => Promise<void> = signal => setTimeout(60000, undefined, { signal }),
) {
  // 現在のバッチを完了させてから停止。重複するバッチを同時起動しない。
  while (!signal.aborted) {
    await batch();
    if (signal.aborted) break;
    try { await wait(signal); } catch (error) { if (!signal.aborted) throw error; }
  }
}
