import { test, expect } from "bun:test";
import { Window } from "happy-dom";
import { createUI } from "../src/ui/index.js";

function withDom(fn) {
  const win = new Window({ url: "https://open.spotify.com/playlist/abc123" });
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevNode = globalThis.Node;
  const prevHTMLElement = globalThis.HTMLElement;

  // happy-dom <dialog> polyfill for showModal/close when absent
  const origCreate = win.document.createElement.bind(win.document);
  win.document.createElement = (tag, opts) => {
    const el = origCreate(tag, opts);
    if (String(tag).toLowerCase() === "dialog") {
      if (typeof el.showModal !== "function") {
        el.showModal = () => { el.setAttribute("open", ""); };
      }
      if (typeof el.close !== "function") {
        el.close = (val = "") => {
          el.returnValue = val;
          el.removeAttribute("open");
          el.onclose?.();
        };
      }
    }
    return el;
  };

  globalThis.window = win;
  globalThis.document = win.document;
  globalThis.Node = win.Node;
  globalThis.HTMLElement = win.HTMLElement;

  return Promise.resolve()
    .then(() => fn(win))
    .finally(async () => {
      await win.happyDOM.close();
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
      globalThis.Node = prevNode;
      globalThis.HTMLElement = prevHTMLElement;
    });
}

test("createUI injects scoped styles and mounts/unmounts progress card with working Cancel button", async () => {
  await withDom((win) => {
    const ui = createUI();
    expect(win.document.head.querySelector("style")?.textContent).toContain(".wayfinder-stack");

    let cancelled = false;
    ui.progress("spotify:playlist:1", "Analyzing tracks", "2 / 10", 20, {
      onCancel: () => { cancelled = true; },
    });

    const card = win.document.body.querySelector(".wayfinder-progress");
    expect(card).not.toBeNull();
    expect(card.textContent).toContain("Analyzing tracks");
    const cancelBtn = card.querySelector(".wayfinder-progress-cancel");
    expect(cancelBtn).not.toBeNull();
    cancelBtn.click();
    expect(cancelled).toBe(true);

    ui.clear("spotify:playlist:1");
    expect(win.document.body.querySelector(".wayfinder-progress")).toBeNull();
  });
});

test("banner renders actions and clearBanner removes it from the DOM", async () => {
  await withDom((win) => {
    const ui = createUI();
    let clicked = false;
    ui.banner("spotify:playlist:2", {
      tone: "warn",
      title: "Sync paused",
      detail: "Your completed progress is safe.",
      actions: [{ label: "Resume reorder", primary: true, onClick: () => { clicked = true; } }],
    });

    const bannerEl = win.document.body.querySelector(".wayfinder-banner");
    expect(bannerEl).not.toBeNull();
    expect(bannerEl.textContent).toContain("Sync paused");
    const actionBtn = [...bannerEl.querySelectorAll("button")].find((b) => b.textContent === "Resume reorder");
    expect(actionBtn).toBeDefined();
    actionBtn.click();
    expect(clicked).toBe(true);

    ui.clearBanner("spotify:playlist:2");
    expect(win.document.body.querySelector(".wayfinder-banner")).toBeNull();
  });
});

test("Hub drawer opens, tracks isHubOpen(), switches tabs, and closes cleanly", async () => {
  await withDom((win) => {
    const ui = createUI();
    expect(ui.isHubOpen()).toBe(false);

    let mixed = false;
    const ctx = {
      uri: "spotify:playlist:abc123",
      name: "Late Night Drive",
      canEdit: true,
      isMix: true,
      customMix: true,
      canResume: true,
      resumeInfo: { verified: 2 },
      canUndo: false,
      trayCount: 1,
      onMixExisting: () => { mixed = true; },
      onMixCopy: () => {},
      onFilter: () => {},
      onTune: () => {},
      onResume: () => {},
      onRollback: () => {},
      onUndo: () => {},
      onCrawlHere: () => {},
      onAddTray: () => {},
      onOpenTray: () => {},
    };

    ui.toggleHub(ctx, "order");
    expect(ui.isHubOpen()).toBe(true);
    const hub = win.document.body.querySelector(".wayfinder-hub");
    expect(hub).not.toBeNull();
    expect(hub.textContent).toContain("Late Night Drive");
    expect(hub.textContent).toContain("Resume reorder");

    const mixBtn = [...hub.querySelectorAll("button")].find((b) => b.textContent.includes("Order this playlist"));
    expect(mixBtn).toBeDefined();
    mixBtn.click();
    expect(mixed).toBe(true);

    ui.closeHub();
    expect(ui.isHubOpen()).toBe(false);
    expect(win.document.body.querySelector(".wayfinder-hub")).toBeNull();
  });
});

test("crawlerModal defaults playlist name to Wayfinder branding and resolves config on submit", async () => {
  await withDom(async (win) => {
    const ui = createUI();
    const promise = ui.crawlerModal([
      { type: "playlist", uri: "spotify:playlist:seed1", name: "Sunset House" },
    ]);

    const dialog = win.document.body.querySelector("dialog.wayfinder-tray");
    expect(dialog).not.toBeNull();
    const nameInput = [...dialog.querySelectorAll("input")].find((el) => el.value === "Wayfinder — Sunset House");
    expect(nameInput).toBeDefined();

    const submitBtn = [...dialog.querySelectorAll("footer button")].find((b) => b.textContent.includes("Find"));
    expect(submitBtn).toBeDefined();
    submitBtn.click();

    const cfg = await promise;
    expect(cfg.name).toBe("Wayfinder — Sunset House");
    expect(cfg.seeds).toHaveLength(1);
  });
});

test("crawlerPreviewModal shows match explanations, lets users uncheck tracks, and supports Try Balanced", async () => {
  await withDom(async (win) => {
    const ui = createUI();
    const cfg = { name: "Wayfinder — Night", targetSize: 10, mode: "tight" };
    const result = {
      tracks: [
        { uri: "spotify:track:s1", title: "Seed One", artists: ["Artist A"], bpm: 124 },
        { uri: "spotify:track:d1", title: "Discovered One", artists: ["Artist B"], bpm: 125 },
      ],
      explanations: {
        "spotify:track:s1": { label: "Seed", signals: ["Seed"], vibePct: 100, round: 0, isSeed: true },
        "spotify:track:d1": { label: "Shared producer · 92% vibe", signals: ["Shared producer"], vibePct: 92, round: 1, isSeed: false },
      },
      stats: { mode: "tight", audioCoverage: 1 },
    };

    const p1 = ui.crawlerPreviewModal(cfg, result, { offerBalanced: true });
    const dialog1 = win.document.body.querySelector("dialog.wayfinder-preview");
    expect(dialog1).not.toBeNull();
    expect(dialog1.textContent).toContain("Shared producer · 92% vibe");

    // Uncheck first track and confirm only the second track is returned
    const checkboxes = dialog1.querySelectorAll('input[type="checkbox"]');
    expect(checkboxes.length).toBe(2);
    checkboxes[0].checked = false;
    checkboxes[0].onchange();
    const createBtn = dialog1.querySelector(".wayfinder-preview-create");
    expect(createBtn.textContent).toBe("Create playlist (1)");
    createBtn.click();

    const out1 = await p1;
    expect(out1.action).toBe("create");
    expect(out1.tracks.map((t) => t.uri)).toEqual(["spotify:track:d1"]);

    // Verify Try Balanced button returns balanced action
    const p2 = ui.crawlerPreviewModal(cfg, result, { offerBalanced: true });
    const dialog2 = win.document.body.querySelector("dialog.wayfinder-preview");
    const balBtn = [...dialog2.querySelectorAll("footer button")].find((b) => b.textContent === "Try Balanced");
    expect(balBtn).toBeDefined();
    balBtn.click();
    expect(await p2).toEqual({ action: "balanced" });
  });
});
