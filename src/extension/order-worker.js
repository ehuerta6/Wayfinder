// Runs Core.order in an inline Blob Web Worker for large playlists to keep
// Spotify's UI thread responsive, with transparent fallback to main-thread Core.order.
export function createOrderRunner(Core, { workerThreshold = 150 } = {}) {
  let workerSupported = true;
  let jobCounter = 0;

  function makeAbortError() {
    const err = Error("Cancelled");
    err.name = "AbortError";
    return err;
  }

  async function runInWorker(tracks, opts) {
    const signal = opts?.signal || null;
    if (signal?.aborted) throw makeAbortError();

    const factorySrc = Core._factory.toString();
    const workerCode = `
      const Core = (${factorySrc})();
      self.onmessage = async (ev) => {
        const { id, tracks, opts } = ev.data;
        try {
          const order = await Core.order(tracks, opts);
          self.postMessage({ id, ok: true, order });
        } catch (err) {
          self.postMessage({ id, ok: false, error: err?.message || String(err) });
        }
      };
    `;

    const blob = new Blob([workerCode], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    let worker = null;

    try {
      worker = new Worker(url);
    } catch {
      URL.revokeObjectURL(url);
      workerSupported = false;
      return null;
    }

    const id = ++jobCounter;
    const { signal: _ignored, ...serializableOpts } = opts || {};

    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        if (signal) signal.removeEventListener?.("abort", onAbort);
        try { worker?.terminate(); } catch { /* ignore */ }
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      };
      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(makeAbortError());
      };

      if (signal) {
        if (signal.aborted) { onAbort(); return; }
        signal.addEventListener?.("abort", onAbort, { once: true });
      }

      worker.onmessage = (ev) => {
        if (settled || ev?.data?.id !== id) return;
        settled = true;
        cleanup();
        if (ev.data.ok && Array.isArray(ev.data.order)) resolve(ev.data.order);
        else reject(Error(ev.data.error || "Worker ordering failed"));
      };

      worker.onerror = () => {
        if (settled) return;
        settled = true;
        workerSupported = false;
        cleanup();
        resolve(null);
      };

      try {
        worker.postMessage({ id, tracks, opts: serializableOpts });
      } catch {
        if (!settled) {
          settled = true;
          workerSupported = false;
          cleanup();
          resolve(null);
        }
      }
    });
  }

  async function runOrder(tracks, opts = {}) {
    const usesDefaultOrder = !Core?._defaultOrder || Core.order === Core._defaultOrder;
    const canUseWorker =
      workerSupported &&
      usesDefaultOrder &&
      Array.isArray(tracks) &&
      tracks.length >= workerThreshold &&
      typeof Core?._factory === "function" &&
      typeof Worker === "function" &&
      typeof Blob === "function" &&
      typeof URL?.createObjectURL === "function";

    if (canUseWorker) {
      const workerResult = await runInWorker(tracks, opts);
      if (Array.isArray(workerResult)) return workerResult;
    }

    if (opts?.signal?.aborted) throw makeAbortError();
    return Core.order(tracks, opts);
  }

  return { runOrder };
}
