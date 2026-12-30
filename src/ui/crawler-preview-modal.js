import { element } from "./dom.js";
export function createCrawlerPreviewModal(WayfinderCore) {
  return function crawlerPreviewModal(cfg, result, { offerBalanced = false, subtitle = "" } = {}) {
    const tracks = result?.tracks || [];
    const explanations = result?.explanations || {};
    const stats = result?.stats || {};
    const dialog = element("dialog", "", "wayfinder-confirm wayfinder-preview");
    dialog.setAttribute("aria-label", "Review discovered tracks");
    const brand = element("div", "", "wayfinder-brand");
    brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder · Review Discovered Tracks"));
    const audioPct = Number.isFinite(stats.audioCoverage) ? `${Math.round(stats.audioCoverage * 100)}% audio` : "";
    const metaParts = [
      `${tracks.length} of ${cfg.targetSize ?? tracks.length} tracks`,
      stats.mode ? String(stats.mode) : cfg.mode || "",
      audioPct,
      subtitle
    ].filter(Boolean);
    const summary = element("p", metaParts.join(" · "), "wayfinder-preview-meta");
    const nameRow = element("label", "Playlist name");
    const nameInput = element("input");
    nameInput.type = "text";
    nameInput.value = cfg.name || "Wayfinder — Discovery";
    nameRow.append(nameInput);
    const selected = new Set(tracks.map((_, i) => i));
    const list = element("ul", "", "wayfinder-preview-list");
    const createBtn = element("button", "", "wayfinder-preview-create");
    const updateCount = () => {
      createBtn.textContent = `Create playlist (${selected.size})`;
      createBtn.disabled = selected.size === 0;
    };
    tracks.forEach((tr, idx) => {
      const li = element("li", "", "wayfinder-preview-item");
      const cb = element("input");
      cb.type = "checkbox";
      cb.checked = true;
      cb.setAttribute("aria-label", tr.title || tr.uri || `Track ${idx + 1}`);
      cb.onchange = () => {
        if (cb.checked) selected.add(idx);
        else selected.delete(idx);
        updateCount();
      };
      const info = element("div", "", "wayfinder-preview-info");
      info.append(
        element("strong", tr.title || tr.uri || "Unknown track"),
        element("small", (tr.artists || []).join(", ") || "")
      );
      const meta = element("div", "", "wayfinder-preview-badges");
      const why = explanations[tr.uri]?.label || "";
      if (why) meta.append(element("span", why, "wayfinder-why-pill"));
      const cam = tr.cam ? WayfinderCore?.camStr?.(tr.cam) : "";
      const bpm = Number.isFinite(tr.bpm) ? `${Math.round(tr.bpm)} BPM` : "";
      const tech = [bpm, cam].filter(Boolean).join(" · ");
      if (tech) meta.append(element("small", tech));
      li.append(cb, info, meta);
      list.append(li);
    });
    const cancelBtn = element("button", "Cancel");
    const footer = element("footer");
    footer.append(cancelBtn);
    let balancedBtn = null;
    if (offerBalanced) {
      balancedBtn = element("button", "Try Balanced");
      footer.append(balancedBtn);
    }
    footer.append(createBtn);
    updateCount();
    dialog.append(brand, summary, nameRow, list, footer);
    document.body.append(dialog);
    return new Promise((resolve) => {
      let outcome = null;
      cancelBtn.onclick = () => {
        outcome = null;
        dialog.close("cancel");
      };
      if (balancedBtn) {
        balancedBtn.onclick = () => {
          outcome = { action: "balanced" };
          dialog.close("balanced");
        };
      }
      createBtn.onclick = () => {
        const pickedTracks = tracks.filter((_, i) => selected.has(i));
        outcome = {
          action: "create",
          name: nameInput.value.trim() || cfg.name || "Wayfinder — Discovery",
          tracks: pickedTracks
        };
        dialog.close("apply");
      };
      dialog.onclose = () => {
        dialog.remove();
        resolve(outcome);
      };
      dialog.showModal();
    });
  };
}
