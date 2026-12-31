import { element } from "./dom.js";
export function createHud(metrics = []) {
  const stack = element("div", "", "wayfinder-stack");
  const active =  new Map();
  const banners =  new Map();
  function syncStackMount() {
    if (active.size || banners.size) {
      if (!stack._mounted) {
        document.body.append(stack);
        stack._mounted = true;
      }
    } else if (stack._mounted) {
      stack.remove();
      stack._mounted = false;
    }
  }
  function progress(uri, title, detail, pct = null, opts = null) {
    if (!active.has(uri)) {
      const row = element("div", "", "wayfinder-progress");
      row.setAttribute("role", "status");
      const body = element("div", "", "wayfinder-progress-body");
      const heading = element("strong"), sub = element("small");
      const bar = element("div", "", "wayfinder-progress-bar");
      const fill = element("div", "", "wayfinder-progress-fill");
      const cancelBtn = element("button", "Cancel", "wayfinder-progress-cancel");
      cancelBtn.type = "button";
      cancelBtn.style.display = "none";
      bar.append(fill);
      body.append(heading, sub, bar);
      row.append(element("i", "", "wayfinder-mark"), body, cancelBtn);
      stack.append(row);
      active.set(uri, { row, heading, sub, bar, fill, cancelBtn, onCancel: null });
      syncStackMount();
    }
    const entry = active.get(uri);
    entry.heading.textContent = title;
    entry.sub.textContent = detail;
    const isPaused = /paused|slow|wait|cooldown/i.test(String(title) + " " + String(detail));
    if (typeof pct === "number" && Number.isFinite(pct)) {
      entry.bar.style.display = "";
      entry.fill.style.width = Math.max(2, Math.min(100, pct)) + "%";
      entry.fill.className = "wayfinder-progress-fill" + (isPaused ? " is-warn" : "");
    } else {
      entry.bar.style.display = "none";
    }
    if (opts && "onCancel" in opts) {
      const fn = typeof opts.onCancel === "function" ? opts.onCancel : null;
      if (entry.onCancel !== fn) {
        entry.onCancel = fn;
        entry.cancelBtn.disabled = false;
        entry.cancelBtn.textContent = "Cancel";
      }
      entry.cancelBtn.style.display = fn ? "" : "none";
      entry.cancelBtn.onclick = fn ? () => {
        entry.cancelBtn.disabled = true;
        entry.cancelBtn.textContent = "Cancelling…";
        fn();
      } : null;
    }
  }
  function clear(uri) {
    active.get(uri)?.row.remove();
    active.delete(uri);
    syncStackMount();
  }
  function clearBanner(uri) {
    banners.get(uri)?.remove();
    banners.delete(uri);
    syncStackMount();
  }
  function banner(uri, { tone = "ok", title = "", detail = "", actions = [] } = {}) {
    clearBanner(uri);
    const box = element("div", "", "wayfinder-banner" + (tone === "warn" ? " is-warn" : ""));
    box.setAttribute("role", tone === "warn" ? "alert" : "status");
    const top = element("div", "", "wayfinder-banner-top");
    const copy = element("div");
    copy.append(element("strong", title));
    if (detail) copy.append(element("small", detail));
    const close = element("button", "×", "wayfinder-banner-x");
    close.setAttribute("aria-label", "Dismiss");
    close.onclick = () => clearBanner(uri);
    top.append(copy, close);
    box.append(top);
    if (actions.length) {
      const row = element("div", "", "wayfinder-banner-acts");
      for (const act of actions) {
        const btn = element("button", act.label, act.primary ? "is-primary" : "");
        btn.onclick = () => {
          if (act.dismiss !== false) clearBanner(uri);
          act.onClick?.();
        };
        row.append(btn);
      }
      box.append(row);
    }
    stack.append(box);
    banners.set(uri, box);
    syncStackMount();
  }
  let hubEl = null;
  let hubTab = "order";
  let hubCtx = null;
  let hubEsc = null;
  function closeHub() {
    if (hubEsc && typeof document.removeEventListener === "function") {
      document.removeEventListener("keydown", hubEsc);
      hubEsc = null;
    }
    if (hubEl) {
      hubEl.remove();
      hubEl = null;
    }
  }
  function renderHub() {
    if (!hubEl || !hubCtx) return;
    const ctx = hubCtx;
    hubEl.replaceChildren();
    const head = element("div", "", "wayfinder-hub-head");
    const titleWrap = element("div", "", "wayfinder-hub-title");
    titleWrap.append(
      element("strong", ctx.name || "Wayfinder"),
      element("small", ctx.isMix ? "Spotify Mixed playlist" : ctx.uri ? ctx.canEdit === false ? "Read-only playlist" : "Standard playlist" : "Open any playlist for full tools")
    );
    const closeBtn = element("button", "✕", "wayfinder-banner-x");
    closeBtn.setAttribute("aria-label", "Close Wayfinder panel");
    closeBtn.onclick = closeHub;
    head.append(element("i", "", "wayfinder-mark"), titleWrap, closeBtn);
    const tabs = element("div", "", "wayfinder-hub-tabs");
    tabs.setAttribute("role", "tablist");
    const tabDefs = [
      ["order", "Order"],
      ["tune", "Tune"],
      ["discover", "Discover"]
    ];
    for (const [id, label] of tabDefs) {
      const btn = element("button", label);
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(hubTab === id));
      btn.onclick = () => {
        hubTab = id;
        renderHub();
      };
      tabs.append(btn);
    }
    const body = element("div", "", "wayfinder-hub-body");
    if (ctx.uri && ctx.canResume) {
      const card = element("div", "", "wayfinder-hub-card is-warn");
      const info = ctx.resumeInfo;
      card.append(
        element("h3", info ? `Sync paused (${info.verified} moves saved)` : "Sync paused"),
        element("p", "Your playlist progress is safe. Resume where it left off or restore the original order.")
      );
      const row = element("div", "", "wayfinder-hub-row");
      const resBtn = element("button", "Resume reorder", "wayfinder-hub-cta");
      resBtn.onclick = () => {
        closeHub();
        ctx.onResume?.();
      };
      const undoBtn = element("button", "Restore original", "wayfinder-hub-cta is-sec");
      undoBtn.onclick = () => {
        closeHub();
        ctx.onRollback?.();
      };
      row.append(resBtn, undoBtn);
      card.append(row);
      body.append(card);
    } else if (ctx.uri && ctx.canUndo) {
      const card = element("div", "", "wayfinder-hub-card");
      card.append(
        element("h3", "Last reorder active"),
        element("p", "You can revert this playlist back to its previous order in one click.")
      );
      const undoBtn = element("button", "Undo last mix", "wayfinder-hub-cta is-sec");
      undoBtn.onclick = () => {
        closeHub();
        ctx.onUndo?.();
      };
      card.append(undoBtn);
      body.append(card);
    }
    if (hubTab === "order") {
      const mainCard = element("div", "", "wayfinder-hub-card");
      mainCard.append(
        element("h3", "Harmonic + BPM sequencing"),
        element("p", ctx.uri ? ctx.canEdit === false ? "You don't have edit rights here, so Wayfinder can build a fresh mixed copy for you." : "Orders tracks by Camelot key, BPM flow, and energy arc. Preview before applying." : "Navigate to any Spotify playlist to reorder it or create a mixed copy.")
      );
      if (ctx.uri) {
        const orderBtn = element("button", "Order this playlist", "wayfinder-hub-cta");
        orderBtn.disabled = ctx.canEdit === false;
        orderBtn.onclick = () => {
          closeHub();
          ctx.onMixExisting?.();
        };
        const copyBtn = element("button", "Create mixed copy", "wayfinder-hub-cta is-sec");
        copyBtn.onclick = () => {
          closeHub();
          ctx.onMixCopy?.();
        };
        mainCard.append(orderBtn, copyBtn);
      }
      body.append(mainCard);
      if (ctx.uri) {
        const tools = element("div", "", "wayfinder-hub-card wf-tools");
        function section(label) {
          const group = element("details");
          group.append(element("summary", label));
          tools.append(group);
          return group;
        }
        function action(parent, label, run) {
          const button = element("button", label);
          button.type = "button";
          button.onclick = () => {
            closeHub();
            run();
          };
          parent.append(button);
        }
        const sorts = section("Sort By");
        for (const metric of metrics) action(sorts, metric.label, () => ctx.onSortShuffle?.(metric.id));
        const quick = section("Quick Filters");
        action(quick, "Remove Duplicates…", () => ctx.onDedupe?.());
        for (const [key, label] of [["unavailable", "Remove Unavailable…"], ["artist", "One Track per Artist"], ["exclude", "Remove Liked"], ["only", "Liked Only"]]) {
          action(quick, label, () => ctx.onCustomFilter?.(key));
        }
        const advanced = section("Advanced Filters");
        action(advanced, "Vibe Filter", () => ctx.onVibeFilter?.());
        action(advanced, "Genre Filter", () => ctx.onGenreFilter?.());
        action(advanced, "Custom Filter", () => ctx.onCustomFilter?.());
        action(tools, "Shuffle", () => ctx.onSortShuffle?.("shuffle"));
        body.append(tools);
      }
    } else if (hubTab === "tune") {
      const tuneCard = element("div", "", "wayfinder-hub-card");
      if (ctx.uri && ctx.customMix) {
        tuneCard.append(
          element("h3", "DJ transition engine"),
          element("p", "Automatically fix mid-song cuts, vocal clashes, key clashes, and short tracks in one click — or inspect pairs by ear.")
        );
        const autoBtn = element("button", "Auto-tune all transitions", "wayfinder-hub-cta");
        autoBtn.onclick = () => {
          closeHub();
          ctx.onAutoTune?.();
        };
        const tBtn = element("button", "Review & tune by ear", "wayfinder-hub-cta is-sec");
        tBtn.onclick = () => {
          closeHub();
          ctx.onTune?.();
        };
        tuneCard.append(autoBtn, tBtn);
      } else {
        tuneCard.append(
          element("h3", "Spotify Mix required"),
          element("p", ctx.uri ? ctx.isMix ? "Transition editing is available on Spotify Mixed playlists that you own." : "Click Spotify's Mix button on a playlist you own first, then open Tune to refine transitions by ear." : "Open a Spotify Mixed playlist you own to tune transitions by ear.")
        );
        const tBtn = element("button", "Tune transitions", "wayfinder-hub-cta is-sec");
        tBtn.disabled = !ctx.uri;
        tBtn.onclick = () => {
          closeHub();
          ctx.onTune?.();
        };
        tuneCard.append(tBtn);
      }
      body.append(tuneCard);
    } else {
      const discCard = element("div", "", "wayfinder-hub-card");
      discCard.append(
        element("h3", "Find matching tracks"),
        element("p", "Pick a vibe preset and let Wayfinder discover compatible tracks from this playlist or your seed tray.")
      );
      if (ctx.uri) {
        const fromHere = element("button", "Find tracks from this playlist", "wayfinder-hub-cta");
        fromHere.onclick = () => {
          closeHub();
          ctx.onCrawlHere?.();
        };
        const addBtn = element("button", "Add playlist to seed tray", "wayfinder-hub-cta is-sec");
        addBtn.onclick = () => {
          ctx.onAddTray?.();
        };
        discCard.append(fromHere, addBtn);
      }
      const trayBtn = element("button", `Open seed tray (${ctx.trayCount || 0})`, ctx.uri ? "wayfinder-hub-cta is-sec" : "wayfinder-hub-cta");
      trayBtn.onclick = () => {
        closeHub();
        ctx.onOpenTray?.();
      };
      discCard.append(trayBtn);
      body.append(discCard);
    }
    hubEl.append(head, tabs, body);
  }
  function toggleHub(ctx, preferredTab) {
    if (hubEl && !preferredTab) {
      closeHub();
      return;
    }
    hubCtx = ctx;
    if (preferredTab) hubTab = preferredTab;
    else if (ctx?.uri && ctx?.customMix && hubTab === "discover") hubTab = "order";
    if (!hubEl) {
      hubEl = element("aside", "", "wayfinder-hub");
      hubEl.setAttribute("aria-label", "Wayfinder panel");
      document.body.append(hubEl);
      if (typeof document.addEventListener === "function") {
        hubEsc = (e) => {
          if (e.key === "Escape") closeHub();
        };
        document.addEventListener("keydown", hubEsc);
      }
    }
    renderHub();
  }
  function refreshHub(ctx) {
    if (!hubEl) return;
    hubCtx = ctx;
    renderHub();
  }
  function scanStatus() {
    const box = element("dialog", "", "wayfinder-confirm");
    const status = element("p"), cancel = element("button", "Cancel scan");
    let cancelled = false;
    cancel.onclick = () => box.close();
    box.onclose = () => {
      cancelled = true;
    };
    box.append(element("h2", "Checking transitions"), status, cancel);
    document.body.append(box);
    box.showModal();
    return {
      update: (i, n, count) => {
        status.textContent = `Pair ${i} / ${n} · ${count} editable · No changes yet`;
      },
      cancelled: () => cancelled || box.open === false,
      close: () => {
        box.close();
        box.remove();
      }
    };
  }
  return {
    progress,
    clear,
    banner,
    clearBanner,
    toggleHub,
    closeHub,
    refreshHub,
    isHubOpen: () => !!hubEl,
    scanStatus
  };
}
