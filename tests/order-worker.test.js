import { test, expect } from "bun:test";
import { createOrderRunner } from "../src/extension/order-worker.js";

test("createOrderRunner uses main-thread Core.order below workerThreshold", async () => {
  let mainCalls = 0;
  const Core = {
    _factory: () => ({}),
    async order(tracks) {
      mainCalls++;
      return tracks.map((_, i) => i).reverse();
    },
  };
  const { runOrder } = createOrderRunner(Core, { workerThreshold: 10 });
  const order = await runOrder([1, 2, 3]);
  expect(order).toEqual([2, 1, 0]);
  expect(mainCalls).toBe(1);
});

test("createOrderRunner dispatches large playlists to inline Worker and terminates on completion", async () => {
  let workerCalls = 0;
  let terminated = false;
  let revoked = false;
  const prevWorker = globalThis.Worker;
  const prevCreate = URL.createObjectURL;
  const prevRevoke = URL.revokeObjectURL;

  globalThis.Worker = class FakeWorker {
    postMessage(msg) {
      workerCalls++;
      queueMicrotask(() => {
        this.onmessage?.({ data: { id: msg.id, ok: true, order: msg.tracks.map((_, i) => i).reverse() } });
      });
    }
    terminate() { terminated = true; }
  };
  URL.createObjectURL = () => "blob:wayfinder-test";
  URL.revokeObjectURL = () => { revoked = true; };

  try {
    const Core = {
      _factory: () => ({ order: async (t) => t.map((_, i) => i) }),
      async order() { throw new Error("should not call main thread when worker succeeds"); },
    };
    const { runOrder } = createOrderRunner(Core, { workerThreshold: 3 });
    const order = await runOrder(["a", "b", "c", "d"]);
    expect(order).toEqual([3, 2, 1, 0]);
    expect(workerCalls).toBe(1);
    expect(terminated).toBe(true);
    expect(revoked).toBe(true);
  } finally {
    globalThis.Worker = prevWorker;
    URL.createObjectURL = prevCreate;
    URL.revokeObjectURL = prevRevoke;
  }
});

test("createOrderRunner terminates Worker and rejects with AbortError when signal aborts", async () => {
  let terminated = false;
  const prevWorker = globalThis.Worker;
  const prevCreate = URL.createObjectURL;
  const prevRevoke = URL.revokeObjectURL;

  globalThis.Worker = class HangingWorker {
    postMessage() {}
    terminate() { terminated = true; }
  };
  URL.createObjectURL = () => "blob:wayfinder-abort";
  URL.revokeObjectURL = () => {};

  try {
    const Core = { _factory: () => ({}), async order() { return []; } };
    const { runOrder } = createOrderRunner(Core, { workerThreshold: 2 });
    const ac = new AbortController();
    const p = runOrder(["a", "b", "c"], { signal: ac.signal });
    ac.abort();
    await expect(p).rejects.toThrow("Cancelled");
    expect(terminated).toBe(true);
  } finally {
    globalThis.Worker = prevWorker;
    URL.createObjectURL = prevCreate;
    URL.revokeObjectURL = prevRevoke;
  }
});

test("createOrderRunner falls back transparently to main thread if CSP blocks Blob Worker", async () => {
  let mainCalls = 0;
  let workerAttempts = 0;
  const prevWorker = globalThis.Worker;
  const prevCreate = URL.createObjectURL;
  const prevRevoke = URL.revokeObjectURL;

  globalThis.Worker = class BlockedWorker {
    constructor() {
      workerAttempts++;
      throw new Error("Refused to create a worker from 'blob:...' because it violates CSP");
    }
  };
  URL.createObjectURL = () => "blob:wayfinder-csp";
  URL.revokeObjectURL = () => {};

  try {
    const Core = {
      _factory: () => ({}),
      async order(tracks) {
        mainCalls++;
        return tracks.map((_, i) => i);
      },
    };
    const { runOrder } = createOrderRunner(Core, { workerThreshold: 2 });
    expect(await runOrder(["a", "b", "c"])).toEqual([0, 1, 2]);
    // Second call skips Worker construction because workerSupported was cached as false
    expect(await runOrder(["a", "b", "c"])).toEqual([0, 1, 2]);
    expect(workerAttempts).toBe(1);
    expect(mainCalls).toBe(2);
  } finally {
    globalThis.Worker = prevWorker;
    URL.createObjectURL = prevCreate;
    URL.revokeObjectURL = prevRevoke;
  }
});

test("createOrderRunner respects overridden Core.order instead of bypassing it with _factory Worker", async () => {
  let workerAttempts = 0;
  const prevWorker = globalThis.Worker;
  const prevCreate = URL.createObjectURL;
  const prevRevoke = URL.revokeObjectURL;

  globalThis.Worker = class SpyWorker {
    constructor() { workerAttempts++; }
  };
  URL.createObjectURL = () => "blob:wayfinder-override";
  URL.revokeObjectURL = () => {};

  try {
    const defaultOrder = async (t) => t.map((_, i) => i);
    const Core = {
      _factory: () => ({ order: defaultOrder }),
      _defaultOrder: defaultOrder,
      order: async (t) => t.map((_, i) => i).reverse(),
    };
    const { runOrder } = createOrderRunner(Core, { workerThreshold: 2 });
    expect(await runOrder(["a", "b", "c"])).toEqual([2, 1, 0]);
    expect(workerAttempts).toBe(0);
  } finally {
    globalThis.Worker = prevWorker;
    URL.createObjectURL = prevCreate;
    URL.revokeObjectURL = prevRevoke;
  }
});
