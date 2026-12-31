import { element } from "./dom.js";

export function reviewRemoval(snapshot, entries, sorted = false) {
  const dialog = element("dialog", "", "wf-studio wf-removal");
  dialog.setAttribute("aria-label", "Review removals");
  const head = element("div", "", "wf-st-head");
  head.append(element("h2", "Review removals"), element("span", snapshot.name, "wf-st-pl-pill"));
  const body = element("div", "", "wf-st-body");
  body.append(element("p", "These entries will be removed for everyone. Undo last reorder cannot restore them." +
    (sorted ? " The remaining matches will then be sorted." : "")));
  for (const t of entries) {
    const row = element("div", "", "wf-st-track");
    const meta = element("div", "", "wf-st-meta");
    meta.append(element("strong", t.title || t.uri), element("span", [t.artists?.join(", "), t.albumName, t.addedBy, String(t.addedAt ?? "").slice(0, 10)].filter(Boolean).join(" · "), "wf-st-sub"));
    row.append(meta);
    body.append(row);
  }
  const foot = element("div", "", "wf-st-foot");
  const cancel = element("button", "Cancel", "wf-st-btn is-ghost");
  const confirm = element("button", "Remove " + entries.length, "wf-st-btn is-danger");
  let accepted = false;
  cancel.onclick = () => dialog.close();
  confirm.onclick = () => {
    accepted = true;
    dialog.close();
  };
  foot.append(cancel, confirm);
  dialog.append(head, body, foot);
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.onclose = () => {
      dialog.remove();
      resolve(accepted);
    };
    dialog.showModal();
  });
}
