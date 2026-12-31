import { element } from "./dom.js";
export function createConfirmModal(WayfinderCore) {
  const presets = {
    auto: "Automatic",
    journey: "Journey",
    warmup: "Warm-up",
    peak: "Peak time",
    cooldown: "Cool-down",
    chill: "Chill"
  };
  function comparison(before, after) {
    const table = element("table");
    table.setAttribute("aria-label", "Mix comparison");
    const pct = (x) => Math.round(x * 100) + "%";
    const metrics = [
      { name: "Energy arc fit", format: (r) => r.arcFit == null ? "—" : r.arcFit + "/100" },
      { name: "Transition estimate", format: (r) => r.fluidityScore != null ? r.fluidityScore + "/100" : "—" },
      { name: "Basic Camelot matches", format: (r) => r.keyPairs ? pct(r.basicPairs / r.keyPairs) : "—" },
      { name: "Tempo jumps > 6% (folded)", format: (r) => r.bpmPairs ? r.badBpmJumps + " / " + r.bpmPairs : "—" },
      { name: "Avg. energy change", format: (r) => r.meanEnergyStep == null ? "—" : pct(r.meanEnergyStep) },
      { name: "Artist repeats", format: (r) => r.artistPairs ? String(r.artistPingPongs) : "—" }
    ];
    const head = element("tr");
    for (const text of ["Transitions", "Before", "After"]) head.append(element("th", text));
    table.append(head);
    for (const { name, format } of metrics) {
      const row = element("tr");
      row.append(element("td", name), element("td", format(before)), element("td", format(after)));
      table.append(row);
    }
    return table;
  }
  function cueText(cue) {
    const style = cue.preset === "Slam" ? "Quick cut" : cue.preset === "Smooth Crossfade" ? "Short fade" : cue.preset;
    return cue.bars ? style + " · " + cue.bars + " bars" : "Cut without overlap";
  }
  function manualReview(cues) {
    const details = element("details");
    details.append(element("summary", "Review by ear · " + cues.length + (cues.length === 1 ? " transition" : " transitions")));
    const rows = element("div", "", "wayfinder-review");
    rows.setAttribute("tabindex", "0");
    details.append(rows);
    details.ontoggle = () => {
      if (!details.open || rows.children.length) return;
      for (const cue of cues) {
        const row = element("div", "#" + cue.index + " " + cue.from + " → " + cue.to);
        row.append(element("small", cueText(cue) + " · " + cue.reason));
        rows.append(row);
      }
    };
    return details;
  }
  function opening(tracks, cues = []) {
    const list = element("ol");
    list.setAttribute("aria-label", "First tracks in the mix");
    tracks.forEach((track, i) => {
      const row = element("li"), info = element("span");
      const position = track.position ?? i + 1;
      const cue = i > 0 ? cues.find((c) => c.index === position - 1) : null;
      const sub = (track.artists || []).join(", ") + (cue ? ` · ${cueText(cue)}` : "");
      info.append(element("strong", track.title || "Untitled"), element("small", sub));
      row.append(element("i", String(position)), info);
      if (track.bpm) row.append(element("i", Math.round(track.bpm) + " BPM"));
      if (track.cam) row.append(element("b", WayfinderCore.camStr(track.cam)));
      list.append(row);
    });
    return list;
  }
  function confirm(name, action, count, review, offerBalanced = false) {
    const dialog = element("dialog", "", "wayfinder-confirm");
    dialog.setAttribute("aria-label", action);
    const brand = element("div", "", "wayfinder-brand");
    brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder"));
    dialog.append(
      brand,
      element("h2", action + "?"),
      element("div", `${name} · ${count} ${review ? "tracks" : "items"}`, "wayfinder-name")
    );
    dialog.append(element("p", action.startsWith("Create ") ? "Your original playlist stays unchanged." : "This changes the order for everyone. Avoid edits until the update finishes."));
    const actions = element("footer");
    const label = review ? review.existing ? "Apply mix" : "Create copy" : action.startsWith("Create ") ? "Create playlist" : action.startsWith("Restore ") ? "Restore order" : action;
    const cancel = element("button", "Cancel"), accept = element("button", label);
    let current = review?.first;
    let closed = false;
    if (review) {
      let dnaCard = function(dna, activePreset) {
        if (!dna || !dna.hasData) return null;
        const box = element("div", "", "wayfinder-dna");
        const top = element("div", "", "wayfinder-dna-top");
        const recommended = dna.recommendedPreset === "journey" && count > 60 ? "Cycles" : presets[dna.recommendedPreset];
        const arcTag = activePreset === "auto" ? `Auto → ${recommended || "Journey"}` : presets[activePreset] || activePreset;
        top.append(element("span", `${dna.mixProfileLabel} · ${arcTag}`, "wayfinder-dna-pill"));
        const bpmStr = dna.medianBpm ? `${Math.round(dna.medianBpm)} BPM${dna.bpmIqr ? ` (IQR ${Math.round(dna.bpmIqr)})` : ""}` : "";
        top.append(element("span", [bpmStr, dna.mood].filter(Boolean).join(" · "), "wayfinder-dna-meta"));
        box.append(top);
        if (dna.topVibes?.length) {
          const vibes = dna.topVibes.map((v) => `${v.label} ${Math.round(v.share * 100)}%`).join(" · ");
          box.append(element("div", vibes, "wayfinder-dna-vibes"));
        }
        if (dna.flags?.length) {
          box.append(element("div", dna.flags.join(" · "), "wayfinder-dna-flags"));
        }
        return box;
      }, render = function() {
        const card = dnaCard(review.dna, current.preset);
        const nodes = [comparison(current.before || review.before, current.report), opening(current.opening, current.cues)];
        if (card) nodes.unshift(card);
        const manual = (current.cues || []).filter((c2) => c2.manual);
        if (manual.length) nodes.push(manualReview(manual));
        preview.replaceChildren(...nodes);
        const c = current.report.coverage;
        status.textContent = (c ? `Tempo + key on ${c.measuredPairs}/${c.pairs} transitions · Both cues on ${c.cuePairs}/${c.pairs}. Vocals ${c.vocal}/${c.total} · Mixability ${c.mixability}/${c.total}. ` : "") + "Estimates for music only. Spotify controls playback.";
      };
      const field = element("label", "Energy arc");
      const select = element("select");
      for (const key of WayfinderCore.ARC_PRESETS) {
        const option = element("option", presets[key]);
        option.value = key;
        select.append(option);
      }
      select.value = current.preset;
      field.append(select);
      const vibeField = element("label", "Group by vibe");
      const vibeBox = document.createElement("input");
      vibeBox.type = "checkbox";
      vibeBox.checked = !!current.groupByVibe;
      vibeBox.style.cssText = "width:18px;height:18px;accent-color:var(--wayfinder-accent);cursor:pointer";
      vibeField.append(vibeBox);
      const preview = element("div");
      const status = element("small", "", "wayfinder-status");
      status.setAttribute("role", "status");
      render();
      const recalc = async () => {
        if (select.disabled || closed) return;
        select.disabled = vibeBox.disabled = accept.disabled = true;
        status.textContent = "Updating preview…";
        accept.textContent = "Calculating…";
        try {
          const next = await review.calculate(select.value, vibeBox.checked);
          if (closed) return;
          current = next;
          render();
        } catch {
          if (closed) return;
          select.value = current.preset;
          vibeBox.checked = !!current.groupByVibe;
          status.textContent = "Could not update. Showing the previous mix.";
        } finally {
          if (!closed) {
            select.disabled = vibeBox.disabled = accept.disabled = false;
            accept.textContent = label;
          }
        }
      };
      select.onchange = recalc;
      vibeBox.onchange = recalc;
      dialog.append(field, vibeField, preview, status);
    }
    cancel.onclick = () => dialog.close();
    accept.onclick = () => {
      if (!accept.disabled) dialog.close("apply");
    };
    actions.append(cancel);
    if (offerBalanced) {
      dialog.append(element("p", "Try Balanced to search again with broader matches. You can review the count before saving."));
      const retry = element("button", "Try Balanced");
      retry.onclick = () => dialog.close("balanced");
      actions.append(retry);
    }
    actions.append(accept);
    dialog.append(actions);
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.onclose = () => {
        closed = true;
        dialog.remove();
        if (offerBalanced && dialog.returnValue === "balanced") return resolve("balanced");
        resolve(dialog.returnValue === "apply" && (current ?? true));
      };
      dialog.showModal();
    });
  }
  return confirm;
}
