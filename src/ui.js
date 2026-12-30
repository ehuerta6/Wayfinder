// Keep extension styles local to Wayfinder modals, Hub drawer, progress dock, and recovery banners.
const WayfinderUI = (() => {
  const style = document.createElement("style");
  style.textContent = `
:root{
  --wayfinder-bg:var(--spice-card,var(--spice-main-elevated,#1d1d1d));
  --wayfinder-surface:var(--spice-main,#161616);
  --wayfinder-elev:var(--spice-main-elevated,#232323);
  --wayfinder-hover:var(--spice-highlight,#2c2c2c);
  --wayfinder-text:var(--spice-text,#ffffff);
  --wayfinder-sub:var(--spice-subtext,#b8b8b8);
  --wayfinder-aurora:linear-gradient(90deg,#00ddee,#477fff,#9953ff);
  --wayfinder-accent:#65dcff;
  --wayfinder-accent-hi:#a4edff;
  --wayfinder-accent-fg:#080910;
  --wayfinder-border:rgba(255,255,255,.12);
}
dialog.wayfinder-confirm,.wayfinder-progress,.wayfinder-banner,.wayfinder-hub{box-sizing:border-box;background:linear-gradient(155deg,#202347,var(--wayfinder-bg) 26%,var(--wayfinder-bg));color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);box-shadow:0 18px 64px rgba(0,0,0,.6);font-family:inherit}
dialog.wayfinder-confirm{margin:auto;padding:22px;width:min(510px,calc(100vw - 28px));max-height:90vh;border-radius:16px;overflow:auto}
.wayfinder-confirm::backdrop{background:rgba(0,0,0,.72);backdrop-filter:blur(4px)}
.wayfinder-confirm .wayfinder-brand,.wayfinder-progress,.wayfinder-hub-head{display:flex;align-items:center;gap:10px}
.wayfinder-confirm .wayfinder-brand,.wayfinder-hub-brand{letter-spacing:.25px;color:#92aaff;font-size:13px;font-weight:700}
.wayfinder-mark{display:block;flex:none;width:36px;height:24px;background:url("wayfinder-logo.svg") center/contain no-repeat}
.wayfinder-confirm h2{font-family:inherit;font-weight:800;font-size:25px;line-height:1.18;margin:16px 0 6px;letter-spacing:-.5px;color:var(--wayfinder-text)}
.wayfinder-confirm .wayfinder-name,.wayfinder-progress small,.wayfinder-banner small{display:block;font-size:13.5px;color:var(--wayfinder-sub);overflow-wrap:anywhere;line-height:1.45}
.wayfinder-confirm label{gap:10px;display:flex;align-items:center;justify-content:space-between;font-size:14px;font-weight:700;margin:14px 0 10px}
.wayfinder-confirm select{max-width:62%;text-overflow:ellipsis;background:var(--wayfinder-surface);color:var(--wayfinder-text);font:inherit;border:1px solid #696969;padding:8px 12px;border-radius:8px;cursor:pointer;color-scheme:dark}
.wayfinder-confirm table{width:100%;font-size:14px;font-variant-numeric:tabular-nums;border-collapse:collapse}
.wayfinder-confirm :is(th,td){color:var(--wayfinder-sub);text-align:right;padding:5px 0}
.wayfinder-confirm :is(th,td):first-child{text-align:left}
.wayfinder-confirm th{font-size:12px;border-bottom:1px solid #ffffff29;padding-bottom:8px}
.wayfinder-confirm td:last-child{color:var(--wayfinder-text);font-weight:700}
.wayfinder-confirm th:last-child{color:#92aaff}
.wayfinder-confirm .wayfinder-dna{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:12px;line-height:1.45}
.wayfinder-confirm .wayfinder-dna-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.wayfinder-confirm .wayfinder-dna-pill{background:#292d59;color:#bacaff;font-weight:700;padding:2px 8px;border-radius:999px}
.wayfinder-confirm .wayfinder-dna-meta{color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-dna-vibes{color:var(--wayfinder-text);margin-top:5px}
.wayfinder-confirm .wayfinder-dna-flags{color:#f5c56b;margin-top:3px;font-size:11px}
.wayfinder-confirm .wayfinder-status{display:block;margin-top:8px;font-size:12px;line-height:1.4;color:var(--wayfinder-sub)}
.wayfinder-confirm details{margin-top:10px;font-size:13px;color:var(--wayfinder-text)}
.wayfinder-confirm summary{cursor:pointer;color:#bacaff;padding:4px 0;font-weight:600}
.wayfinder-confirm .wayfinder-review{max-height:175px;overflow:auto;overscroll-behavior:contain}
.wayfinder-confirm .wayfinder-review div{padding:7px 0;border-top:1px solid #ffffff20;overflow-wrap:anywhere}
.wayfinder-confirm .wayfinder-review small{display:block;color:var(--wayfinder-sub);margin-top:3px}
.wayfinder-confirm input[type=number]{width:110px;color:var(--wayfinder-text);background:var(--wayfinder-surface);padding:6px;border:1px solid #666;border-radius:6px}
.wayfinder-confirm input[type=checkbox]{accent-color:var(--wayfinder-accent)}
.wayfinder-filter h2{overflow-wrap:anywhere}
.wayfinder-filter strong{font-size:14px}
.wayfinder-filter .wayfinder-range{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;align-items:center;margin:7px 0}
.wayfinder-filter .wayfinder-range input[type=number],.wayfinder-filter input[type=text]{width:100%;box-sizing:border-box;min-width:0;font:inherit;color:var(--wayfinder-text);background:var(--wayfinder-surface);padding:8px 10px;border:1px solid #555;border-radius:8px;color-scheme:dark}
.wayfinder-filter input[type=text]{max-width:62%}
.wayfinder-filter .wayfinder-dna{margin:14px 0 4px;color:#bacaff;font-weight:700;font-size:13px}
.wayfinder-filter .wayfinder-pills{max-height:164px}
.wayfinder-filter .wayfinder-vibes{max-height:none}
.wayfinder-filter .wayfinder-pills:empty{display:none}
.wayfinder-filter button:disabled{opacity:.58;cursor:default}

/* Guided Crawler Modal */
dialog.wayfinder-confirm.wayfinder-tray{width:min(580px,calc(100vw - 24px));background:linear-gradient(160deg,#222349,var(--wayfinder-bg) 30%)}
.wayfinder-tray input[type=search]{display:block;width:100%;box-sizing:border-box;padding:12px 15px;border:1px solid #ffffff40;background:var(--wayfinder-surface);color:var(--wayfinder-text);border-radius:12px;font:inherit;font-size:15px;color-scheme:dark;margin:14px 0 8px}
.wayfinder-tray input[type=search]:focus{outline:2px solid #83ddff;outline-offset:1px}
.wayfinder-tray .wayfinder-tabs button[aria-pressed=true]{background:#f4f6ff;color:#15182a}
.wayfinder-tray .wayfinder-status:empty{display:none}
.wayfinder-tray .wayfinder-results,.wayfinder-tray .wayfinder-seeds{max-height:min(28vh,220px);overflow:auto;overscroll-behavior:contain}
.wayfinder-tray .wayfinder-hit{display:grid;align-items:center;text-align:left;gap:12px;grid-template-columns:38px minmax(0,1fr) 26px;border-radius:9px;width:100%;padding:7px 9px}
.wayfinder-tray .wayfinder-hit[aria-pressed=true]{background:#302e5e}
.wayfinder-tray .wayfinder-hit :is(small,strong),.wayfinder-tray .wayfinder-chip span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-tray .wayfinder-hit small{font-weight:400;font-size:12px;color:var(--wayfinder-sub);margin-top:3px}
.wayfinder-tray .wayfinder-cover,.wayfinder-tray .wayfinder-toggle{display:grid;place-items:center;border-radius:6px;height:38px;background:#3b4164;color:#ccd8ff;position:relative;overflow:hidden}
.wayfinder-tray .wayfinder-cover img{position:absolute;width:100%;height:100%;object-fit:cover}
.wayfinder-tray .wayfinder-toggle{border-radius:50%;height:26px;background:#ffffff15;color:white;font-size:17px}
.wayfinder-tray [aria-pressed=true] .wayfinder-toggle{background:#74cfff;color:#182442}
.wayfinder-tray .wayfinder-selection{display:flex;align-items:center;justify-content:space-between;margin-top:12px;border-top:1px solid #ffffff20;padding-top:8px;font-size:14px}
.wayfinder-tray .wayfinder-selection button{font-size:12px;min-height:30px;padding:5px 9px;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-seeds{display:flex;flex-wrap:wrap;gap:6px;max-height:90px;padding:4px 0}
.wayfinder-tray .wayfinder-chip{display:flex;align-items:center;gap:7px;max-width:100%;background:#262f54;color:white;padding:5px 11px;min-height:31px;font-size:12px}
.wayfinder-tray .wayfinder-chip small{color:#a8beff}
.wayfinder-tray .wayfinder-chip b{font-size:16px}
.wayfinder-tray .wayfinder-chip span{max-width:155px}
.wayfinder-tray .wayfinder-preset-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 6px}
.wayfinder-tray .wayfinder-preset-card{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:10px 11px;border-radius:10px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);min-height:auto;color:var(--wayfinder-text)}
.wayfinder-tray .wayfinder-preset-card strong{font-size:13px;color:var(--wayfinder-text)}
.wayfinder-tray .wayfinder-preset-card small{font-size:11px;font-weight:400;line-height:1.35;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-preset-card[aria-pressed=true]{background:#1b2849;border-color:#92aaff;box-shadow:0 0 0 1px #92aaff55}
.wayfinder-tray .wayfinder-preset-card[aria-pressed=true] strong{color:#bacaff}
.wayfinder-tray .wayfinder-size-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 4px;flex-wrap:wrap}
.wayfinder-tray .wayfinder-size-row>strong{font-size:13px;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-size-pills{display:flex;gap:5px;flex-wrap:wrap}
.wayfinder-tray .wayfinder-size-pills button{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);color:var(--wayfinder-sub);padding:5px 11px;min-height:30px;font-size:12px;border-radius:999px}
.wayfinder-tray .wayfinder-size-pills button[aria-pressed=true]{background:#292d59;border-color:#92aaff;color:#bacaff}
.wayfinder-tray footer{margin-top:14px;padding-top:8px}
.wayfinder-tray button:disabled{opacity:.5;cursor:default}

/* Tune Transitions Studio (Phase 3) */
dialog.wayfinder-confirm.wayfinder-tune{width:min(600px,calc(100vw - 28px))}
.wayfinder-confirm .wayfinder-listen,.wayfinder-confirm .wayfinder-nav,.wayfinder-confirm .wayfinder-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.wayfinder-confirm .wayfinder-tabs{margin:10px 0 6px}
.wayfinder-confirm .wayfinder-tabs button{background:var(--wayfinder-elev);color:var(--wayfinder-sub);padding:6px 12px;min-height:32px;font-size:12px}
.wayfinder-confirm .wayfinder-tabs button.wayfinder-tab-on{background:#292d59;color:#bacaff}
.wayfinder-confirm .wayfinder-pills{display:flex;flex-wrap:wrap;gap:5px;max-height:74px;overflow:auto;padding:4px 2px;margin:4px 0 8px;overscroll-behavior:contain}
.wayfinder-confirm .wayfinder-pill{display:inline-flex;align-items:center;gap:5px;background:var(--wayfinder-elev);color:var(--wayfinder-sub);border:1px solid var(--wayfinder-border);border-radius:999px;padding:4px 10px;min-height:28px;font-size:12px;font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-pill:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-confirm .wayfinder-pill.is-cur{border-color:#92aaff;background:#25284b;color:#fff;box-shadow:0 0 0 1px #92aaff66}
.wayfinder-confirm .wayfinder-pill .wayfinder-dot{width:7px;height:7px;border-radius:50%;background:#666;flex:none}
.wayfinder-confirm .wayfinder-pill.is-prop .wayfinder-dot{background:#92aaff}
.wayfinder-confirm .wayfinder-pill.is-edit .wayfinder-dot{background:#f5c56b}
.wayfinder-confirm .wayfinder-pill.is-saved .wayfinder-dot{background:#65dcff}
.wayfinder-confirm .wayfinder-nav{justify-content:space-between;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:6px 8px;margin:6px 0}
.wayfinder-confirm .wayfinder-nav button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:6px 12px;min-height:34px;font-size:13px}
.wayfinder-confirm .wayfinder-nav button:hover:not(:disabled){background:#3d3d3d}
.wayfinder-confirm .wayfinder-nav-mid{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-badge{background:#2b2b2b;color:#d8d8d8;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
.wayfinder-confirm .wayfinder-badge.is-prop{background:#292d59;color:#bacaff}
.wayfinder-confirm .wayfinder-badge.is-edit{background:#3b3119;color:#f5c56b}
.wayfinder-confirm .wayfinder-badge.is-saved{background:#222957;color:#92aaff}

/* 2-Lane Visual Overlap Timeline */
.wayfinder-tl{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 12px;margin:10px 0 8px}
.wayfinder-tl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:12px;font-variant-numeric:tabular-nums;flex-wrap:wrap}
.wayfinder-tl-dur{color:#bacaff;font-weight:700}
.wayfinder-tl-clash{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#252647;color:#bacaff}
.wayfinder-tl-clash.is-warn{background:#3b3119;color:#f5c56b}
.wayfinder-tl-clash.is-muted{background:#2a2a2a;color:#bbb}
.wayfinder-tl-lanes{position:relative;display:flex;flex-direction:column;gap:6px;padding:4px 0}
.wayfinder-tl-band{position:absolute;top:0;bottom:0;background:rgba(153,83,255,.14);border-left:1.5px dashed #92aaff;border-right:1.5px dashed #92aaff;border-radius:3px;pointer-events:none}
.wayfinder-tl-lane{display:grid;grid-template-columns:86px 1fr 50px;align-items:center;gap:8px;font-size:11px;font-variant-numeric:tabular-nums}
.wayfinder-tl-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--wayfinder-sub);font-weight:600}
.wayfinder-tl-track{position:relative;height:14px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden}
.wayfinder-tl-fill{position:absolute;top:0;bottom:0;border-radius:4px}
.wayfinder-tl-fill.is-a{background:linear-gradient(90deg,#3b82f6,#60a5fa)}
.wayfinder-tl-fill.is-b{background:linear-gradient(90deg,#b6a1ff,#9953ff)}
.wayfinder-tl-time{text-align:right;color:var(--wayfinder-sub)}
.wayfinder-tl-nudge{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)}
.wayfinder-tl-nudge span{font-size:11px;color:var(--wayfinder-sub)}
.wayfinder-tl-nudge-btns{display:flex;gap:5px}
.wayfinder-tl-nudge-btns button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:4px 10px;min-height:28px;font-size:12px;border-radius:999px}

.wayfinder-confirm .wayfinder-ab{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.wayfinder-confirm .wayfinder-ab-col{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.45;cursor:pointer;transition:border-color .15s,background .15s}
.wayfinder-confirm .wayfinder-ab-col:hover{background:var(--wayfinder-elev)}
.wayfinder-confirm .wayfinder-ab-col.is-edit-card{border-color:#92aaff44;background:#161c30}
.wayfinder-confirm .wayfinder-ab-col.is-custom-card{border-color:#f5c56b55;background:#242016}
.wayfinder-confirm .wayfinder-ab-col.is-playing-auto{border-color:#7cb7ff;box-shadow:0 0 0 1px #7cb7ff88;background:#16202e}
.wayfinder-confirm .wayfinder-ab-col.is-playing-edit{border-color:#65dcff;box-shadow:0 0 0 1px #65dcff99;background:#25234b}
.wayfinder-confirm .wayfinder-ab-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-weight:700;font-size:11px;letter-spacing:.3px;text-transform:uppercase;color:var(--wayfinder-sub)}
.wayfinder-confirm .wayfinder-ab-col.is-edit-card .wayfinder-ab-top{color:#bacaff}
.wayfinder-confirm .wayfinder-ab-col.is-custom-card .wayfinder-ab-top{color:#f5c56b}
.wayfinder-confirm .wayfinder-live{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:#65dcff;color:#080910}
.wayfinder-confirm .wayfinder-live.is-auto{background:#7cb7ff;color:#061324}
.wayfinder-confirm .wayfinder-ab-main{font-size:13px;font-weight:700;color:var(--wayfinder-text);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-ab-sub{font-size:11px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums;margin-top:2px}
.wayfinder-confirm .wayfinder-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.wayfinder-confirm .wayfinder-grid3 label{flex-direction:column;align-items:stretch;gap:4px;margin:0;font-size:12px;font-weight:600;color:var(--wayfinder-sub)}
.wayfinder-confirm .wayfinder-grid3 input[type=number]{width:100%;box-sizing:border-box}
.wayfinder-confirm .wayfinder-listen{margin-top:8px}
.wayfinder-confirm .wayfinder-listen button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:8px 13px;min-height:36px;font-size:13px}
.wayfinder-confirm .wayfinder-listen button:hover:not(:disabled){background:#444}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-accent{background:#292d59;color:#bacaff}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-accent:hover:not(:disabled){background:#454089}
.wayfinder-confirm .wayfinder-listen button.is-playing-edit{background:#65dcff;color:#080910;box-shadow:0 0 0 2px #65dcff55}
.wayfinder-confirm .wayfinder-listen button.is-playing-auto{background:#7cb7ff;color:#061324;box-shadow:0 0 0 2px #7cb7ff55}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-save1{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);margin-left:auto}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-save1:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-warn-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:8px 0}
.wayfinder-confirm .wayfinder-warn-row p{margin:0;flex:1;font-size:13px}
.wayfinder-confirm .wayfinder-warn-row button{background:#3b3119;color:#f5c56b;padding:5px 10px;min-height:30px;font-size:12px}
.wayfinder-confirm button:disabled{opacity:.45;cursor:not-allowed}
.wayfinder-confirm ol{padding:4px 14px;margin:12px 0 0;background:var(--wayfinder-surface);border-radius:10px;list-style:none}
.wayfinder-confirm li{display:flex;align-items:center;gap:12px;padding:10px 0;font-size:14px;line-height:1.4}
.wayfinder-confirm li+li{border-top:1px solid #ffffff12}
.wayfinder-confirm li span{flex:1;min-width:0}
.wayfinder-confirm li strong,.wayfinder-confirm li small{display:block;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.wayfinder-confirm li small,.wayfinder-confirm li>i{color:var(--wayfinder-sub);font-size:12px;font-style:normal;font-variant-numeric:tabular-nums}
.wayfinder-confirm li b{background:#292d59;color:#bacaff;padding:2px 6px;font-size:12px;border-radius:4px}
.wayfinder-confirm p{font-size:14px;line-height:1.5;margin:14px 0 16px;color:var(--wayfinder-sub)}
.wayfinder-confirm footer{position:sticky;bottom:0;background:var(--wayfinder-bg);box-shadow:0 12px 0 12px var(--wayfinder-bg);display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px}
.wayfinder-confirm button{cursor:pointer;font-family:inherit;font-size:14px;font-weight:700;border:0;background:transparent;color:var(--wayfinder-text);border-radius:30px;padding:11px 18px;min-height:42px}
.wayfinder-confirm footer button:last-child{color:var(--wayfinder-accent-fg);background:var(--wayfinder-accent)}
.wayfinder-confirm button:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-confirm footer button:last-child:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-confirm button:focus-visible{outline:2px solid white;outline-offset:3px}

/* Progress Dock & Persistent Calm Banner (Phase 1) */
.wayfinder-stack{position:fixed;z-index:99999;bottom:104px;left:50%;transform:translateX(-50%);width:min(400px,92vw);pointer-events:none;display:flex;flex-direction:column;gap:8px}
.wayfinder-progress{gap:14px;border-radius:12px;padding:13px 16px;font-size:14px;pointer-events:auto}
.wayfinder-progress .wayfinder-mark{width:42px;height:28px}
.wayfinder-progress-body{flex:1;min-width:0}
.wayfinder-progress-bar{height:4px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden;margin-top:7px}
.wayfinder-progress-fill{height:100%;width:0%;background:var(--wayfinder-aurora);border-radius:999px;transition:width .25s ease}
.wayfinder-progress-fill.is-warn{background:#f5c56b}
.wayfinder-progress-cancel{cursor:pointer;font:inherit;font-size:12px;font-weight:700;border-radius:999px;padding:6px 12px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:var(--wayfinder-text);flex:none}
.wayfinder-progress-cancel:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-progress-cancel:disabled{opacity:.5;cursor:default}
.wayfinder-banner{border-radius:12px;padding:13px 16px;pointer-events:auto;border-left:4px solid var(--wayfinder-accent);display:flex;flex-direction:column;gap:8px}
.wayfinder-banner.is-warn{border-left-color:#f5c56b;background:linear-gradient(155deg,#2e2617,var(--wayfinder-bg) 36%,var(--wayfinder-bg))}
.wayfinder-banner-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.wayfinder-banner-top strong{font-size:13.5px;color:var(--wayfinder-text);display:block;margin-bottom:2px}
.wayfinder-banner-x{background:transparent;border:0;color:var(--wayfinder-sub);cursor:pointer;font-size:18px;line-height:1;padding:2px 6px;border-radius:6px}
.wayfinder-banner-x:hover{background:var(--wayfinder-hover);color:var(--wayfinder-text)}
.wayfinder-banner-acts{display:flex;flex-wrap:wrap;gap:6px}
.wayfinder-banner-acts button{cursor:pointer;font:inherit;font-size:12px;font-weight:700;border-radius:999px;padding:6px 12px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:var(--wayfinder-text)}
.wayfinder-banner-acts button:hover{background:var(--wayfinder-hover)}
.wayfinder-banner-acts button.is-primary{background:var(--wayfinder-accent);border-color:transparent;color:var(--wayfinder-accent-fg)}
.wayfinder-banner-acts button.is-primary:hover{background:var(--wayfinder-accent-hi)}

/* Playlist Action Bar Button & Right-Side Hub Drawer (Phase 2) */
.wayfinder-bar-btn{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(85,119,255,.14);color:#eef3ff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-left:4px;position:relative;transition:background .15s,border-color .15s,transform .1s}
.wayfinder-bar-btn:hover{background:rgba(85,119,255,.26);border-color:#92aaff}
.wayfinder-bar-btn:active{transform:scale(.98)}
.wayfinder-bar-dot{width:8px;height:8px;border-radius:50%;background:#f5c56b;box-shadow:0 0 0 2px #121212}
.wayfinder-hub{position:fixed;top:64px;right:12px;bottom:96px;width:min(336px,calc(100vw - 24px));z-index:99998;border-radius:14px;display:flex;flex-direction:column;overflow:hidden}
.wayfinder-hub-head{justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--wayfinder-border);background:rgba(0,0,0,.18)}
.wayfinder-hub-title{min-width:0;flex:1}
.wayfinder-hub-title strong{display:block;font-size:14px;color:var(--wayfinder-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-hub-title small{display:block;font-size:11.5px;color:var(--wayfinder-sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-hub-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:10px 12px 6px}
.wayfinder-hub-tabs button{cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;border:0;border-radius:8px;padding:8px 6px;background:transparent;color:var(--wayfinder-sub);transition:background .15s,color .15s}
.wayfinder-hub-tabs button:hover{background:var(--wayfinder-hover);color:var(--wayfinder-text)}
.wayfinder-hub-tabs button[aria-selected=true]{background:#292d59;color:#bacaff}
.wayfinder-hub-body{flex:1;overflow:auto;padding:10px 14px 16px;display:flex;flex-direction:column;gap:10px}
.wayfinder-hub-card{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px}
.wayfinder-hub-card.is-warn{border-color:#f5c56b66;background:#262015}
.wayfinder-hub-card h3{margin:0;font-size:14px;color:var(--wayfinder-text)}
.wayfinder-hub-card p{margin:0;font-size:12.5px;line-height:1.45;color:var(--wayfinder-sub)}
.wayfinder-hub-cta{cursor:pointer;font:inherit;font-size:13px;font-weight:700;border:0;border-radius:999px;padding:10px 14px;background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);width:100%}
.wayfinder-hub-cta:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-hub-cta.is-sec{background:var(--wayfinder-elev);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border)}
.wayfinder-hub-cta.is-sec:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-hub-cta:disabled{opacity:.48;cursor:not-allowed}
.wayfinder-hub-row{display:flex;gap:6px;flex-wrap:wrap}
.wayfinder-hub-row button{flex:1 1 110px}

@media(max-width:420px),(max-height:550px){
  dialog.wayfinder-confirm{padding:18px}
  .wayfinder-confirm h2{margin-top:12px;font-size:21px}
  .wayfinder-confirm table{font-size:12px}
  .wayfinder-confirm ol{margin-top:10px;padding:2px 10px}
  .wayfinder-confirm li{gap:8px;padding:8px 0}
  .wayfinder-confirm p{margin:14px 0 16px}
  .wayfinder-confirm button{padding:9px 11px}
  .wayfinder-confirm footer{gap:4px}
  .wayfinder-confirm select{font-size:13px;padding:8px}
  .wayfinder-confirm .wayfinder-name{font-size:13px}
}
@media(max-height:930px){
  dialog.wayfinder-confirm{padding:18px 22px}
  .wayfinder-confirm h2{margin-top:10px;font-size:23px}
  .wayfinder-confirm li{padding:6px 0}
  .wayfinder-confirm label{margin:10px 0}
  .wayfinder-confirm :is(th,td){padding:3px 0}
  .wayfinder-confirm p{margin:10px 0;font-size:13px}
}
@media(max-height:760px){
  .wayfinder-confirm ol{display:flex;gap:8px;padding:10px}
  .wayfinder-confirm li{flex:1;min-width:0;padding:0}
  .wayfinder-confirm li+li{border:0}
  .wayfinder-confirm li i,.wayfinder-confirm li b,.wayfinder-confirm li small{display:none}
  .wayfinder-confirm li strong{font-size:12px}
  .wayfinder-confirm p{margin:10px 0;font-size:13px}
  .wayfinder-confirm label{margin:8px 0}
}
`;
  document.head.append(style);

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // --- Docked Progress & Persistent Calm Banners (Phase 1) ---
  const stack = element("div", "", "wayfinder-stack");
  const active = new Map();
  const banners = new Map();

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

  // --- Unified 3-Tab Wayfinder Hub Drawer (Phase 2) ---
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
      element("small", ctx.isMix ? "Spotify Mixed playlist" : ctx.uri ? (ctx.canEdit === false ? "Read-only playlist" : "Standard playlist") : "Open any playlist for full tools")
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
      ["discover", "Discover"],
    ];
    for (const [id, label] of tabDefs) {
      const btn = element("button", label);
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(hubTab === id));
      btn.onclick = () => { hubTab = id; renderHub(); };
      tabs.append(btn);
    }

    const body = element("div", "", "wayfinder-hub-body");

    // Contextual Recovery / Undo Card
    if (ctx.uri && ctx.canResume) {
      const card = element("div", "", "wayfinder-hub-card is-warn");
      const info = ctx.resumeInfo;
      card.append(
        element("h3", info ? `Sync paused (${info.verified} moves saved)` : "Sync paused"),
        element("p", "Your playlist progress is safe. Resume where it left off or restore the original order.")
      );
      const row = element("div", "", "wayfinder-hub-row");
      const resBtn = element("button", "Resume reorder", "wayfinder-hub-cta");
      resBtn.onclick = () => { closeHub(); ctx.onResume?.(); };
      const undoBtn = element("button", "Restore original", "wayfinder-hub-cta is-sec");
      undoBtn.onclick = () => { closeHub(); ctx.onRollback?.(); };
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
      undoBtn.onclick = () => { closeHub(); ctx.onUndo?.(); };
      card.append(undoBtn);
      body.append(card);
    }

    if (hubTab === "order") {
      const mainCard = element("div", "", "wayfinder-hub-card");
      mainCard.append(
        element("h3", "Harmonic + BPM sequencing"),
        element("p", ctx.uri
          ? (ctx.canEdit === false
            ? "You don't have edit rights here, so Wayfinder can build a fresh mixed copy for you."
            : "Orders tracks by Camelot key, BPM flow, and energy arc. Preview before applying.")
          : "Navigate to any Spotify playlist to reorder it or create a mixed copy.")
      );
      if (ctx.uri) {
        const orderBtn = element("button", "Order this playlist", "wayfinder-hub-cta");
        orderBtn.disabled = ctx.canEdit === false;
        orderBtn.onclick = () => { closeHub(); ctx.onMixExisting?.(); };
        const copyBtn = element("button", "Create mixed copy", "wayfinder-hub-cta is-sec");
        copyBtn.onclick = () => { closeHub(); ctx.onMixCopy?.(); };
        mainCard.append(orderBtn, copyBtn);
      }
      body.append(mainCard);

      if (ctx.uri) {
        const filterCard = element("div", "", "wayfinder-hub-card");
        filterCard.append(
          element("h3", "Filter tracks"),
          element("p", "Narrow this playlist by vibe, artist genre, BPM, energy, or release year.")
        );
        const fBtn = element("button", "Filter playlist", "wayfinder-hub-cta is-sec");
        fBtn.onclick = () => { closeHub(); ctx.onFilter?.(); };
        filterCard.append(fBtn);
        body.append(filterCard);
      }
    } else if (hubTab === "tune") {
      const tuneCard = element("div", "", "wayfinder-hub-card");
      if (ctx.uri && ctx.customMix) {
        tuneCard.append(
          element("h3", "Listen & tune by ear"),
          element("p", "Compare Spotify Auto vs. tuned transitions with instant A/B playback, visual overlap timeline, and vocal-clash checks.")
        );
        const tBtn = element("button", "Tune transitions", "wayfinder-hub-cta");
        tBtn.onclick = () => { closeHub(); ctx.onTune?.(); };
        tuneCard.append(tBtn);
      } else {
        tuneCard.append(
          element("h3", "Spotify Mix required"),
          element("p", ctx.uri
            ? (ctx.isMix
              ? "Transition editing is available on Spotify Mixed playlists that you own."
              : "Click Spotify's Mix button on a playlist you own first, then open Tune to refine transitions by ear.")
            : "Open a Spotify Mixed playlist you own to tune transitions by ear.")
        );
        const tBtn = element("button", "Tune transitions", "wayfinder-hub-cta is-sec");
        tBtn.disabled = !ctx.uri;
        tBtn.onclick = () => { closeHub(); ctx.onTune?.(); };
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
        fromHere.onclick = () => { closeHub(); ctx.onCrawlHere?.(); };
        const addBtn = element("button", "Add playlist to seed tray", "wayfinder-hub-cta is-sec");
        addBtn.onclick = () => { ctx.onAddTray?.(); };
        discCard.append(fromHere, addBtn);
      }
      const trayBtn = element("button", `Open seed tray (${ctx.trayCount || 0})`, ctx.uri ? "wayfinder-hub-cta is-sec" : "wayfinder-hub-cta");
      trayBtn.onclick = () => { closeHub(); ctx.onOpenTray?.(); };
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
        hubEsc = (e) => { if (e.key === "Escape") closeHub(); };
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

  const presets = {
    auto: "Automatic", journey: "Journey", warmup: "Warm-up",
    peak: "Peak time", cooldown: "Cool-down", chill: "Chill",
  };

  function comparison(before, after) {
    const table = element("table");
    table.setAttribute("aria-label", "Mix comparison");
    const pct = (x) => Math.round(x * 100) + "%";
    const metrics = [
      ["Energy arc fit", r => r.arcFit == null ? "—" : r.arcFit + "/100"],
      ["Transition estimate", (r) => r.fluidityScore != null ? r.fluidityScore + "/100" : "—"],
      ["Basic Camelot matches", (r) => r.keyPairs ? pct(r.basicPairs / r.keyPairs) : "—"],
      ["Tempo jumps > 6% (folded)", (r) => r.bpmPairs ? r.badBpmJumps + " / " + r.bpmPairs : "—"],
      ["Avg. energy change", (r) => r.meanEnergyStep == null ? "—" : pct(r.meanEnergyStep)],
      ["Artist repeats", (r) => r.artistPairs ? String(r.artistPingPongs) : "—"],
    ];
    const head = element("tr");
    for (const text of ["Transitions", "Before", "After"]) head.append(element("th", text));
    table.append(head);
    for (const [name, format] of metrics) {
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
      const cue = i > 0 ? cues.find(c => c.index === position - 1) : null;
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
    dialog.append(brand, element("h2", action + "?"),
      element("div", `${name} · ${count} ${review ? "tracks" : "items"}`, "wayfinder-name"));

    dialog.append(element("p", action.startsWith("Create ") ? "Your original playlist stays unchanged." :
      "This changes the order for everyone. Avoid edits until the update finishes."));
    const actions = element("footer");
    const label = review ? (review.existing ? "Apply mix" : "Create copy") :
      action.startsWith("Create ") ? "Create playlist" : action.startsWith("Restore ") ? "Restore order" : action;
    const cancel = element("button", "Cancel"), accept = element("button", label);
    let current = review?.first;
    let closed = false;
    if (review) {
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
      vibeBox.style.cssText = "width:18px;height:18px;accent-color:#65dcff;cursor:pointer";
      vibeField.append(vibeBox);
      const preview = element("div");
      const status = element("small", "", "wayfinder-status");
      status.setAttribute("role", "status");
      function dnaCard(dna, activePreset) {
        if (!dna || !dna.hasData) return null;
        const box = element("div", "", "wayfinder-dna");
        const top = element("div", "", "wayfinder-dna-top");
        const recommended = dna.recommendedPreset === "journey" && count > 60 ? "Cycles" : presets[dna.recommendedPreset];
        const arcTag = activePreset === "auto" ? `Auto → ${recommended || "Journey"}` : (presets[activePreset] || activePreset);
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
      }
      function render() {
        const card = dnaCard(review.dna, current.preset);
        const nodes = [comparison(current.before || review.before, current.report), opening(current.opening, current.cues)];
        if (card) nodes.unshift(card);
        const manual = (current.cues || []).filter(c => c.manual);
        if (manual.length) nodes.push(manualReview(manual));
        preview.replaceChildren(...nodes);
        const c = current.report.coverage;
        status.textContent = (c ? `Tempo + key on ${c.measuredPairs}/${c.pairs} transitions · Both cues on ${c.cuePairs}/${c.pairs}. Vocals ${c.vocal}/${c.total} · Mixability ${c.mixability}/${c.total}. ` : "") +
          "Estimates for music only. Spotify controls playback.";
      }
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
    accept.onclick = () => { if (!accept.disabled) dialog.close("apply"); };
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

  function filterModal(snapshot, tracks, tagGenres) {
    const dialog = element("dialog", "", "wayfinder-confirm wayfinder-filter");
    dialog.setAttribute("aria-label", "Filter playlist");
    const brand = element("div", "", "wayfinder-brand");
    brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder · Filter playlist"));
    const controls = element("div"), summary = element("div", "", "wayfinder-dna");
    summary.setAttribute("aria-live", "polite");
    const preview = element("div"), note = element("p"), footer = element("footer");
    const back = element("button", "Cancel"), next = element("button", "Review");
    footer.append(back, next);
    dialog.append(brand, element("h2", snapshot.name), controls, summary, preview, note, footer);
    let classified = WayfinderFilter.classify(tracks, WayfinderCore);
    let closed = false, loading = false, review = null, result = null;
    const vibes = new Set(), genres = new Set();
    const vibeList = element("div", "", "wayfinder-pills wayfinder-vibes"), genreList = element("div", "", "wayfinder-pills");
    const tags = element("button", "Load artist genres", "wayfinder-pill");
    function choices(list, selected, values, names = {}) {
      const counts = new Map();
      for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
      for (const [id, n] of [...counts].sort((a,b) => b[1] - a[1])) {
        const btn = element("button", (names[id] || id) + " · " + n, "wayfinder-pill");
        btn.setAttribute("aria-pressed", "false");
        btn.onclick = () => {
          if (selected.has(id)) selected.delete(id);
          else selected.add(id);
          btn.setAttribute("aria-pressed", String(selected.has(id)));
          btn.className = "wayfinder-pill" + (selected.has(id) ? " is-cur" : "");
          update();
        };
        list.append(btn);
      }
      return counts.size;
    }
    const labels = Object.fromEntries(WayfinderCore.VIBE_ARCHETYPES.map(v => [v.id, v.label]));
    controls.append(element("p", "Keep any selected vibe and any selected genre within your ranges."),
      element("strong", "Estimated vibe"), vibeList, tags, genreList);
    if (!choices(vibeList, vibes, classified.map(t => t.vibe), labels))
      vibeList.append(element("small", "Not enough audio data", "wayfinder-status"));
    tags.onclick = async () => {
      loading = tags.disabled = true;
      update();
      try {
        const tagged = await tagGenres(tracks, (n, total) => {
          tags.textContent = "Reading artists · " + n + " / " + total;
        }, () => closed);
        if (closed) return;
        classified = WayfinderFilter.classify(tagged, WayfinderCore);
        tags.textContent = choices(genreList, genres, classified.flatMap(t => t.genres))
          ? "Artist genres" : "No artist genres available";
      } catch {
        tags.textContent = "Genres unavailable · Retry";
        tags.disabled = false;
      } finally {
        loading = false;
        if (!closed) update();
      }
    };
    const fields = [];
    for (const [key, label, scale] of [["Bpm","BPM",1], ["Energy","Energy %",100], ["Year","Year",1]]) {
      const row = element("div", "", "wayfinder-range");
      row.append(element("strong", label));
      for (const bound of ["min","max"]) {
        const input = element("input");
        input.type = "number";
        input.step = key === "Bpm" ? "any" : "1";
        input.placeholder = bound;
        input.setAttribute("aria-label", label + " " + bound);
        input.oninput = () => update();
        row.append(input);
        fields.push({input, key: bound + key, scale});
      }
      controls.append(row);
    }
    const target = element("select"), targetRow = element("label", "Destination");
    for (const [value, text] of [["copy","New playlist"],["existing","Current playlist"]]) {
      const option = element("option", text);
      option.value = value;
      option.disabled = value === "existing" && !snapshot.canEdit;
      target.append(option);
    }
    target.onchange = () => update();
    targetRow.append(target);
    const name = element("input"), nameRow = element("label", "Name");
    name.type = "text";
    name.maxLength = 100;
    name.value = (snapshot.name + " · Filtered").slice(0,100);
    name.oninput = () => update();
    nameRow.append(name);
    controls.append(targetRow, nameRow);
    const tracksByUid = new Set(tracks.map(t => t.uid));
    const other = snapshot.items.filter(t => !tracksByUid.has(t.uid));
    function update() {
      const existing = target.value === "existing";
      nameRow.style.display = existing ? "none" : "";
      const rules = { vibes: [...vibes], genres: [...genres] };
      next.disabled = true;
      note.textContent = existing ? "Unclassified entries stay in place. Review removals before saving."
        : "Only matches are copied. The copy gets new dates and attribution.";
      try {
        for (const {input, key, scale} of fields) {
          if (input.validity?.badInput || input.validity?.stepMismatch) throw Error("Check your ranges");
          if (input.value) rules[key] = Number(input.value) / scale;
        }
        const {keep, remove, unknown} = WayfinderFilter.evaluate(classified, rules);
        const matches = keep.length - unknown.length;
        summary.textContent = matches + " matches · " + remove.length + " outside · " +
          (unknown.length + other.length) + " unclassified";
        next.disabled = loading || !matches || (existing ? !remove.length || !snapshot.canEdit : !name.value.trim()) ||
          (!vibes.size && !genres.size && Object.keys(rules).length === 2);
        return { existing, name: name.value.trim(), classified, rules, keep, remove, unknown };
      } catch (e) { summary.textContent = e.message; }
    }
    function showGroup(label, rows, open) {
      if (!rows.length) return;
      const group = element("details"), list = element("div", "", "wayfinder-review");
      group.open = open;
      group.append(element("summary", label + " · " + rows.length), list);
      for (const t of rows) {
        const row = element("div", t.title || t.name || t.uri);
        row.append(element("small", [t.artists?.map(a => a.name || a).join(", "), labels[t.vibe],
          t.genres?.join(", "), t.bpm && Math.round(t.bpm) + " BPM",
          t.energy != null && Math.round(t.energy * 100) + "% energy", t.year].filter(Boolean).join(" · ")));
        list.append(row);
      }
      preview.append(group);
    }
    back.onclick = () => {
      if (!review) return dialog.close();
      review = null;
      preview.replaceChildren();
      controls.hidden = false;
      back.textContent = "Cancel";
      next.textContent = "Review";
      next.style.background = "";
      update();
    };
    next.onclick = event => {
      if (next.disabled || event?.detail > 1) return;
      if (review) { result = review; return dialog.close(); }
      const state = update();
      if (!state || next.disabled) return;
      review = state;
      controls.hidden = true;
      const { existing, keep, remove, unknown } = state;
      const uncertain = new Set(unknown.map(t => t.uid));
      const matches = keep.filter(t => !uncertain.has(t.uid));
      if (existing) showGroup("Remove", remove, true);
      showGroup(existing ? "Keep" : "Copy", matches, !existing);
      showGroup(existing ? "Keep unclassified" : "Skip unclassified", unknown.concat(other), false);
      note.textContent = existing
        ? "This removes tracks for everyone. Wayfinder cannot undo removals. Remaining entries keep their dates and contributors."
        : "Create “" + state.name + "” with new dates and attribution. The original stays untouched.";
      back.textContent = "Back";
      next.textContent = existing ? "Remove " + remove.length : "Create copy";
      next.style.background = existing ? "#ff948e" : "";
      dialog.scrollTop = 0;
      back.focus?.();
    };
    update();
    document.body.append(dialog);
    return new Promise(resolve => {
      dialog.onclose = () => { closed = true; dialog.remove(); resolve(result); };
      dialog.showModal();
    });
  }

  function crawlerModal(initialSeeds, { defaultName = "", onChange, search } = {}) {
    const dialog = element("dialog", "", "wayfinder-confirm wayfinder-tray");
    dialog.setAttribute("aria-label", "Find Matching Tracks");
    const brand = element("div", "", "wayfinder-brand");
    brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder · Find Matching Tracks"));
    const input = element("input");
    input.type = "search";
    input.autocomplete = "off";
    input.placeholder = "Search artists, songs or playlists to seed…";
    input.setAttribute("aria-label", input.placeholder);
    const tabs = element("div", "", "wayfinder-tabs");
    const hits = element("div", "", "wayfinder-results");
    const status = element("small", "", "wayfinder-status");
    status.setAttribute("role", "status");
    const selection = element("div", "", "wayfinder-selection");
    const count = element("strong");
    const clearBtn = element("button", "Clear all");
    selection.append(count, clearBtn);
    const seedWrap = element("div", "", "wayfinder-seeds");
    const settings = element("details");
    settings.append(element("summary", "Advanced options (name, rounds, auto-mix)"));
    const actions = element("footer");
    const cancel = element("button", "Close");
    const accept = element("button", "Find matching tracks");
    const typeTag = { track: "Song", artist: "Artist", playlist: "Playlist" };
    let seeds = [...initialSeeds], results = [], category = "all";
    let generation = 0, timer, customName = !!defaultName;
    let selectedMode = "balanced";
    let selectedSize = 50;

    function renderResults() {
      hits.replaceChildren();
      const visible = results.filter(s => category === "all" || s.type === category);
      for (const seed of visible) {
        const active = seeds.some(s => s.uri === seed.uri);
        const row = element("button", "", "wayfinder-hit");
        row.setAttribute("aria-pressed", String(active));
        const art = element("span", typeTag[seed.type][0], "wayfinder-cover");
        if (seed.type === "artist") art.style.borderRadius = "50%";
        if (seed.image) {
          const image = element("img");
          image.alt = "";
          image.loading = "lazy";
          image.src = seed.image;
          image.onerror = () => image.remove();
          art.append(image);
        }
        const text = element("span");
        text.append(element("strong", seed.name), element("small", [typeTag[seed.type], seed.detail].filter(Boolean).join(" · ")));
        row.append(art, text, element("span", active ? "✓" : "+", "wayfinder-toggle"));
        row.onclick = () => {
          if (active) seeds = seeds.filter(s => s.uri !== seed.uri);
          else seeds.push(seed);
          const top = hits.scrollTop;
          renderSeeds(true);
          hits.scrollTop = top;
          input.focus({ preventScroll: true });
          input.select();
        };
        hits.append(row);
      }
      if (results.length) status.textContent = visible.length ? "" : "No matches in this category.";
    }
    for (const [key, title] of Object.entries({ all:"All", artist:"Artists", track:"Songs", playlist:"Playlists" })) {
      const btn = element("button", title);
      btn.setAttribute("aria-pressed", String(key === category));
      btn.onclick = () => {
        category = key;
        for (const child of tabs.children) child.setAttribute("aria-pressed", String(child === btn));
        renderResults();
        hits.scrollTop = 0;
      };
      tabs.append(btn);
    }
    input.oninput = () => {
      dialog.scrollTop = 0;
      clearTimeout(timer);
      const request = ++generation;
      const query = input.value.trim();
      results = [];
      renderResults();
      status.textContent = query ? "Searching Spotify…" : "";
      if (!query) return;
      let retried = false;
      const lookup = async () => {
        if (request !== generation) return;
        try {
          const matches = await search(query);
          if (request !== generation) return;
          results = matches;
          status.textContent = matches.length ? "" : "No matches. Try another name.";
          renderResults();
          hits.scrollTop = 0;
        } catch (error) {
          if (request !== generation) return;
          status.textContent = error.message || "Search unavailable";
        }
      };
      timer = setTimeout(lookup, 450);
    };
    input.onkeydown = event => {
      if (event.key === "ArrowDown" && hits.firstChild) {
        event.preventDefault();
        hits.firstChild.focus();
      }
    };
    function renderSeeds(changed = false) {
      if (changed) onChange?.(seeds);
      count.textContent = seeds.length + (seeds.length === 1 ? " seed selected" : " seeds selected");
      clearBtn.disabled = accept.disabled = !seeds.length;
      seedWrap.replaceChildren();
      if (!seeds.length) seedWrap.append(element("small", "Pick one or more artists, songs, or playlists above to start.", "wayfinder-status"));
      for (const seed of seeds) {
        const chip = element("button", "", "wayfinder-chip");
        const name = seed.name || seed.uri.split(":").pop();
        chip.title = [typeTag[seed.type], name, seed.detail].filter(Boolean).join(" · ");
        chip.setAttribute("aria-label", "Remove " + chip.title);
        chip.append(element("small", typeTag[seed.type]), element("span", name), element("b", "×"));
        chip.onclick = () => { seeds = seeds.filter(s => s.uri !== seed.uri); renderSeeds(true); };
        seedWrap.append(chip);
      }
      if (!customName) nameInput.value = "Wayfinder — " + (seeds[0]?.name || "Custom Mix");
      renderResults();
    }

    // Vibe & Strictness Preset Cards (Phase 2 Guided Discovery)
    const presetGrid = element("div", "", "wayfinder-preset-grid");
    const presetDefs = [
      { id: "tight", title: "Tight Mix", desc: "Strict BPM & harmonic match · seamless flow", rounds: 3 },
      { id: "balanced", title: "Balanced Vibe", desc: "Same scene · fresh artists · smart variety", rounds: 3 },
      { id: "deep", title: "Deep Cuts", desc: "Hidden gems · lower popularity · deeper dig", rounds: 4 },
    ];
    for (const p of presetDefs) {
      const card = element("button", "", "wayfinder-preset-card");
      card.type = "button";
      card.setAttribute("aria-pressed", String(p.id === selectedMode));
      card.append(element("strong", p.title), element("small", p.desc));
      card.onclick = () => {
        selectedMode = p.id;
        roundsCtl.sel.value = String(p.rounds);
        for (const child of presetGrid.children) child.setAttribute("aria-pressed", String(child === card));
      };
      presetGrid.append(card);
    }

    // Track Count Pills
    const sizeRow = element("div", "", "wayfinder-size-row");
    sizeRow.append(element("strong", "Target tracks"));
    const sizePills = element("div", "", "wayfinder-size-pills");
    for (const sz of [30, 50, 75, 100, 150]) {
      const btn = element("button", String(sz));
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(sz === selectedSize));
      btn.onclick = () => {
        selectedSize = sz;
        for (const child of sizePills.children) child.setAttribute("aria-pressed", String(child === btn));
      };
      sizePills.append(btn);
    }
    sizeRow.append(sizePills);

    const nameRow = element("label", "Playlist name");
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = defaultName || `Wayfinder — ${seeds[0]?.name || "Custom Mix"}`;
    nameInput.style.cssText = "background:var(--wayfinder-surface);color:var(--wayfinder-text);font:inherit;border:1px solid #696969;padding:8px 10px;border-radius:8px;width:58%;font-weight:400";
    nameInput.oninput = () => { customName = !!nameInput.value.trim(); };
    nameRow.append(nameInput);

    const makeSelectRow = (labelText, options, value) => {
      const row = element("label", labelText);
      const sel = element("select");
      for (const [val, txt] of options) {
        const opt = element("option", txt);
        opt.value = String(val);
        sel.append(opt);
      }
      sel.value = String(value);
      row.append(sel);
      return { row, sel };
    };

    const roundsCtl = makeSelectRow("Search depth", [[1, "1 round (fast)"], [2, "2 rounds"], [3, "3 rounds (default)"], [4, "4 rounds (deep)"]], 3);

    const checkRow = (labelText, checked) => {
      const row = element("label", labelText);
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = checked;
      box.style.cssText = "width:18px;height:18px;accent-color:#65dcff;cursor:pointer";
      row.append(box);
      return { row, box };
    };
    const incSeedsCtl = checkRow("Include seed tracks", true);
    const autoMixCtl = checkRow("Order result with Wayfinder", true);

    const note = element("p", "Tight requires matching audio features. If fewer tracks match than requested, you'll review the count before anything is created.");

    clearBtn.onclick = () => { seeds = []; renderSeeds(true); };
    cancel.onclick = () => dialog.close();
    accept.onclick = () => { if (!accept.disabled) dialog.close("crawl"); };
    actions.append(cancel, accept);

    settings.append(nameRow, roundsCtl.row, incSeedsCtl.row, autoMixCtl.row, note);
    dialog.append(brand, input, tabs, status, hits, selection, seedWrap, presetGrid, sizeRow, settings, actions);
    renderSeeds();
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.onclose = () => {
        ++generation;
        clearTimeout(timer);
        dialog.remove();
        if (dialog.returnValue !== "crawl" || !seeds.length) return resolve(null);
        resolve({
          seeds,
          name: nameInput.value.trim() || `Wayfinder — ${seeds[0]?.name || "Custom Mix"}`,
          rounds: Number(roundsCtl.sel.value),
          targetSize: selectedSize,
          mode: selectedMode,
          includeSeeds: incSeedsCtl.box.checked,
          autoMix: autoMixCtl.box.checked,
        });
      };
      dialog.showModal();
      input.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    });
  }

  function scanStatus() {
    const box=element("dialog","","wayfinder-confirm");
    const status=element("p"), cancel=element("button","Cancel scan");
    let cancelled=false;
    cancel.onclick=()=>box.close();
    box.onclose=()=>{cancelled=true;};
    box.append(element("h2","Checking transitions"),status,cancel);
    document.body.append(box);
    box.showModal();
    return {
      update:(i,n,count)=>{status.textContent=`Pair ${i} / ${n} · ${count} editable · No changes yet`;},
      cancelled:()=>cancelled || box.open===false,
      close:()=>{box.close();box.remove();},
    };
  }

  function tune(rows,stats,api,uri,onSave) {
    const T=WayfinderTransitions;
    const box=element("dialog","","wayfinder-confirm wayfinder-tune");
    const pair=element("select"), style=element("select"), fields=element("div","","wayfinder-grid3");
    const label=(text,control)=>{const el=element("label",text);el.append(control);return el;};
    const marked=element("input"), selectAll=element("input"), autoPlay=element("input");
    marked.type=selectAll.type=autoPlay.type="checkbox";
    const tabProp=element("button","Proposed & edited"), tabAll=element("button","All pairs");
    const tabs=element("div","","wayfinder-tabs");
    tabs.append(tabProp,tabAll);
    const pills=element("div","","wayfinder-pills");
    const prevBtn=element("button","← Prev"), nextBtn=element("button","Next →");
    const counter=element("span",""), badge=element("span","","wayfinder-badge");
    const navMid=element("div","","wayfinder-nav-mid");
    navMid.append(counter,badge);
    const nav=element("div","","wayfinder-nav");
    nav.append(prevBtn,navMid,nextBtn);

    // 2-Lane Visual Overlap Timeline (Phase 3)
    const tlBox=element("div","","wayfinder-tl");
    const tlHead=element("div","","wayfinder-tl-head");
    const tlDur=element("span","","wayfinder-tl-dur"), tlClash=element("span","","wayfinder-tl-clash");
    tlHead.append(tlDur,tlClash);
    const tlLanes=element("div","","wayfinder-tl-lanes");
    const tlBand=element("div","","wayfinder-tl-band");
    const tlLaneA=element("div","","wayfinder-tl-lane"), tlLaneB=element("div","","wayfinder-tl-lane");
    const tlNameA=element("span","","wayfinder-tl-name"), tlTrackA=element("div","","wayfinder-tl-track"), tlFillA=element("div","","wayfinder-tl-fill is-a"), tlTimeA=element("span","","wayfinder-tl-time");
    tlTrackA.append(tlFillA); tlLaneA.append(tlNameA,tlTrackA,tlTimeA);
    const tlNameB=element("span","","wayfinder-tl-name"), tlTrackB=element("div","","wayfinder-tl-track"), tlFillB=element("div","","wayfinder-tl-fill is-b"), tlTimeB=element("span","","wayfinder-tl-time");
    tlTrackB.append(tlFillB); tlLaneB.append(tlNameB,tlTrackB,tlTimeB);
    tlLanes.append(tlBand,tlLaneA,tlLaneB);
    const tlNudge=element("div","","wayfinder-tl-nudge");
    const tlNudgeLabel=element("span","Quick overlap nudge");
    const tlNudgeBtns=element("div","","wayfinder-tl-nudge-btns");
    const nudgeMinus=element("button","− Shorten"), nudgePlus=element("button","+ Extend");
    nudgeMinus.type=nudgePlus.type="button";
    tlNudgeBtns.append(nudgeMinus,nudgePlus);
    tlNudge.append(tlNudgeLabel,tlNudgeBtns);
    tlBox.append(tlHead,tlLanes,tlNudge);

    const abWrap=element("div","","wayfinder-ab");
    const abAuto=element("div","","wayfinder-ab-col"), abEdit=element("div","","wayfinder-ab-col");
    abWrap.append(abAuto,abEdit);

    const notice=element("p"), jumpWarn=element("button","Jump to conflict");
    jumpWarn.style.display="none";
    const warnRow=element("div","","wayfinder-warn-row");
    warnRow.append(notice,jumpWarn);
    const title=element("strong"), status=element("small","","wayfinder-status");
    const preview=element("button","▶ Hear Edit","wayfinder-btn-accent"), original=element("button","▶ Hear Auto"), stop=element("button","■ Stop");
    const reset=element("button","Reset"), saveOne=element("button","Save this","wayfinder-btn-save1");
    const footer=element("footer"),cancel=element("button","Close"),save=element("button","Save");
    const input=()=>{const el=element("input");el.type="number";el.step="0.001";return el;};
    const startA=input(),startB=input(),duration=input();
    fields.append(label("Exit A (s)",startA), label("Enter B (s)",startB),label("Overlap (s)",duration));
    const fineDetails=element("details","","wayfinder-fine");
    fineDetails.append(element("summary","Fine-tune timing (seconds) & pair list"),label("Track pair",pair),fields);
    const actions=element("div","","wayfinder-listen");
    actions.append(preview,original,stop,reset,saveOne);
    footer.append(cancel,save);
    const selectAllLabel=label("Select all proposed",selectAll);
    box.append(element("div","WAYFINDER  /  TUNE TRANSITIONS","wayfinder-brand"),element("h2","Tune transitions by ear"),
      element("small",`${rows.length} Auto · ${stats.custom} custom kept · ${stats.unavailable} unavailable · ${stats.missing} without synced lyrics`,"wayfinder-status"),
      tabs,pills,nav,title,tlBox,abWrap,actions,status,warnRow,
      label("Spotify style",style),fineDetails,
      label("Auto-play edit when stepping",autoPlay),
      label("Include in Save All",marked),selectAllLabel,
      element("small","Click A/B cards or press Tab to switch · Space Edit · A Auto · ←/→ Step · [ / ] Nudge · S Save","wayfinder-status"),footer);

    let filterMode=rows.some(r=>r.suggested || r.selected)?"proposed":"all";
    let visibleIdx=[];
    let curRowIdx=Math.max(0,rows.findIndex(r=>r.suggested || r.selected));
    let row=rows[curRowIdx], bases=[], active=false, playingMode=null, pending=false, saving=false, closed=false;
    const isEdited=r=>!!r.suggested || r.transition!==r.base;
    const isCustomTweak=r=>r.transition!==r.base && (!r.suggested || r.transition!==r.suggested);
    const editableRows=()=>rows.filter(r=>!r.saved && r.transition && isEdited(r));
    const fmtTime=ms=>{if(!Number.isFinite(ms)) return "--"; const s=Math.max(0,ms)/1000; const m=Math.floor(s/60); return `${m}:${(s%60).toFixed(1).padStart(4,"0")}`;};
    const styleNameOf=t=>stats.styles.find(s=>s.id===t?.preset?.id)?.name ?? (t?.preset?.id!=null?`Preset ${t.preset.id}`:"Auto");
    const describeSide=(t,linesA,linesB)=>{
      if(!t?.overlap) return {main:"Invalid timing",sub:"Exceeds track or Spotify limits"};
      const o=t.overlap;
      const bars=o.isBeatmatched && o.durationBars>0 ? `${o.durationBars} bars · ` : "Free · ";
      const clash=T.clashMs(o,linesA,linesB);
      const clashTxt=clash==null?"no lyrics":`${(clash/1000).toFixed(1)}s clash`;
      return {
        main:`${styleNameOf(t)} · ${bars}${(o.durationMs/1000).toFixed(1)}s`,
        sub:`${fmtTime(o.startAMs)} → ${fmtTime(o.startBMs)} · ${clashTxt}`
      };
    };

    function updateTimeline() {
      const t=row.transition || row.base;
      const o=t?.overlap;
      tlNameA.textContent="A: "+(row.a.name||"Track A");
      tlNameB.textContent="B: "+(row.b.name||"Track B");
      if (!o) {
        tlDur.textContent="Timing outside Spotify limits";
        tlClash.textContent="Invalid";
        tlClash.className="wayfinder-tl-clash is-warn";
        tlBand.style.display="none";
        return;
      }
      tlBand.style.display="";
      const barsTxt=o.isBeatmatched && o.durationBars>0 ? `${o.durationBars} bars · ` : "Free · ";
      tlDur.textContent=`${styleNameOf(t)} · ${barsTxt}${(o.durationMs/1000).toFixed(1)}s overlap`;
      const clash=T.clashMs(o,row.linesA,row.linesB);
      if (clash==null) {
        tlClash.textContent="No synced lyrics";
        tlClash.className="wayfinder-tl-clash is-muted";
      } else if (clash>=350) {
        tlClash.textContent=`${(clash/1000).toFixed(1)}s vocal clash ⚠`;
        tlClash.className="wayfinder-tl-clash is-warn";
      } else {
        tlClash.textContent=`${(clash/1000).toFixed(1)}s vocal clash ✓`;
        tlClash.className="wayfinder-tl-clash";
      }
      const winMs=Math.max(o.durationMs*2.4, 24000);
      const ovPct=Math.max(14, Math.min(58, (o.durationMs/winMs)*100));
      const leftPct=(100-ovPct)/2;
      tlFillA.style.left="0%";
      tlFillA.style.width=(leftPct+ovPct)+"%";
      tlFillB.style.left=leftPct+"%";
      tlFillB.style.width=(100-leftPct)+"%";
      // Align vertical band over the center track column (~86px left, ~50px right)
      tlBand.style.left=`calc(94px + (100% - 152px) * ${(leftPct/100).toFixed(3)})`;
      tlBand.style.width=`calc((100% - 152px) * ${(ovPct/100).toFixed(3)})`;
      tlTimeA.textContent=fmtTime(o.startAMs);
      tlTimeB.textContent=fmtTime(o.startBMs);
      const stepLabel=o.isBeatmatched && o.durationBars>0 ? "±1 bar" : "±0.5s";
      tlNudgeLabel.textContent=`Overlap nudge (${stepLabel})`;
      nudgeMinus.textContent=o.isBeatmatched && o.durationBars>0 ? "−1 bar" : "−0.5s";
      nudgePlus.textContent=o.isBeatmatched && o.durationBars>0 ? "+1 bar" : "+0.5s";
    }

    function nudgeOverlap(dir) {
      if (row.saved || saving) return;
      const base=bases[+style.value];
      const cur=row.transition?.overlap || base?.overlap;
      if (!cur) return;
      let deltaMs=500;
      if (base?.overlap?.isBeatmatched && base.overlap.durationBars>0) {
        deltaMs=base.overlap.durationMs/base.overlap.durationBars;
      }
      const nextDur=Math.max(1000, Math.round(cur.durationMs + dir*deltaMs));
      duration.value=(nextDur/1000).toFixed(3);
      edit(false);
    }

    function rebuildVisible() {
      const propList=rows.map((r,i)=>i).filter(i=>isEdited(rows[i]) || rows[i].selected || rows[i].saved);
      tabProp.textContent=`Proposed & edited (${propList.length})`;
      tabAll.textContent=`All pairs (${rows.length})`;
      tabProp.className=filterMode==="proposed"?"wayfinder-tab-on":"";
      tabAll.className=filterMode==="all"?"wayfinder-tab-on":"";
      visibleIdx=(filterMode==="proposed" && propList.length)?propList:rows.map((_,i)=>i);
      if (!visibleIdx.includes(curRowIdx)) curRowIdx=visibleIdx[0] ?? 0;
      pair.replaceChildren();
      pills.replaceChildren();
      const showPills=visibleIdx.length<=60;
      pills.style.display=showPills?"":"none";
      for (const idx of visibleIdx) {
        const r=rows[idx];
        const tag=r.saved?"✔ ":r.selected?"✓ ":r.suggested?"★ ":"";
        const opt=element("option",`${tag}#${r.index+1} · ${r.a.name} → ${r.b.name}`);
        opt.value=String(idx);
        pair.append(opt);
        if (showPills) {
          const p=element("button","","wayfinder-pill");
          p.type="button";
          p.dataset.idx=String(idx);
          p.title=`#${r.index+1} · ${r.a.name} → ${r.b.name}`;
          p.append(element("span","","wayfinder-dot"),element("span",`#${r.index+1}${r.saved?" ✓":""}`));
          p.onclick=()=>jumpTo(idx, autoPlay.checked);
          pills.append(p);
        }
      }
      pair.value=String(curRowIdx);
    }

    function refresh() {
      const busy=pending || saving;
      const selected=rows.filter(r=>r.selected && !r.saved);
      const validSelected=selected.filter(r=>!!r.transition);
      const collision=T.collision(validSelected);
      const editable=editableRows();
      const pos=visibleIdx.indexOf(curRowIdx);
      counter.textContent=visibleIdx.length?`${pos+1} / ${visibleIdx.length}`:"0 / 0";
      prevBtn.disabled=busy || pos<=0;
      nextBtn.disabled=busy || pos<0 || pos>=visibleIdx.length-1;

      const editedNow=isEdited(row);
      const customNow=isCustomTweak(row);
      if (row.saved) { badge.textContent="Saved ✓"; badge.className="wayfinder-badge is-saved"; }
      else if (customNow) { badge.textContent="Custom edit"; badge.className="wayfinder-badge is-edit"; }
      else if (row.suggested) { badge.textContent="Proposed edit"; badge.className="wayfinder-badge is-prop"; }
      else { badge.textContent="Auto (unchanged)"; badge.className="wayfinder-badge"; }

      updateTimeline();

      const autoInfo=describeSide(row.current,row.linesA,row.linesB);
      const editInfo=describeSide(row.transition,row.linesA,row.linesB);
      abAuto.className="wayfinder-ab-col"+(playingMode==="auto"?" is-playing-auto":"");
      abAuto.replaceChildren();
      const aTop=element("div","","wayfinder-ab-top");
      aTop.append(element("span","A · Original (Auto)"));
      if (playingMode==="auto") aTop.append(element("span","● PLAYING","wayfinder-live is-auto"));
      abAuto.append(aTop,element("div",autoInfo.main,"wayfinder-ab-main"),element("div",autoInfo.sub,"wayfinder-ab-sub"));

      const editKind=row.saved?"B · Saved Edit":customNow?"B · Custom Edit":row.suggested?"B · Proposed Edit":"B · Same as Auto";
      abEdit.className="wayfinder-ab-col"+(customNow?" is-custom-card":editedNow?" is-edit-card":"")+(playingMode==="edit"?" is-playing-edit":"");
      abEdit.replaceChildren();
      const eTop=element("div","","wayfinder-ab-top");
      eTop.append(element("span",editKind));
      if (playingMode==="edit") eTop.append(element("span","● PLAYING","wayfinder-live"));
      abEdit.append(eTop,element("div",editInfo.main,"wayfinder-ab-main"),element("div",editInfo.sub,"wayfinder-ab-sub"));

      preview.textContent=playingMode==="edit"?"■ Playing Edit":"▶ Hear Edit";
      preview.className=playingMode==="edit"?"is-playing-edit":"wayfinder-btn-accent";
      original.textContent=playingMode==="auto"?"■ Playing Auto":"▶ Hear Auto";
      original.className=playingMode==="auto"?"is-playing-auto":"";
      stop.disabled=!active || saving;

      save.textContent=selected.length===1?"Save 1 edit":`Save all (${selected.length})`;
      save.disabled=!selected.length || selected.length!==validSelected.length || busy || !!collision;
      saveOne.textContent=row.saved?"Saved ✓":"Save this";
      saveOne.disabled=!onSave || !!row.saved || !row.transition || busy;
      marked.checked=!!row.selected && !row.saved;
      marked.disabled=!row.transition || !!row.saved || busy;
      preview.disabled=!row.transition || busy;
      original.disabled=busy;
      reset.disabled=!!row.saved || busy;
      nudgeMinus.disabled=nudgePlus.disabled=!!row.saved || busy;
      startA.disabled=startB.disabled=duration.disabled=style.disabled=!!row.saved || saving;

      selectAllLabel.firstChild.textContent=`Select all proposed (${editable.length})`;
      selectAll.disabled=!editable.length || busy;
      selectAll.checked=editable.length>0 && editable.every(r=>r.selected);

      for (const opt of pair.options) {
        const r=rows[+opt.value];
        const tag=r.saved?"✔ ":r.selected?"✓ ":r.suggested?"★ ":"";
        opt.textContent=`${tag}#${r.index+1} · ${r.a.name} → ${r.b.name}`;
      }
      for (const p of pills.children) {
        const idx=+p.dataset.idx, r=rows[idx];
        p.className="wayfinder-pill"+(idx===curRowIdx?" is-cur":"")+(r.saved?" is-saved":isCustomTweak(r)?" is-edit":r.suggested?" is-prop":"");
        if (p.lastChild) p.lastChild.textContent=`#${r.index+1}${r.saved?" ✓":idx===curRowIdx && playingMode?(playingMode==="edit"?" ♪B":" ♪A"):""}`;
      }
      const conflict=o=>T.clashMs(o,row.linesA,row.linesB);
      const before=conflict(row.current.overlap);
      if (collision) {
        notice.textContent=`Edits #${collision.index+1} and #${collision.index+2} overlap. Shorten one or uncheck one.`;
        jumpWarn.style.display="";
        jumpWarn.onclick=()=>{
          const targetIdx=rows.indexOf(collision);
          if (targetIdx>=0) jumpTo(targetIdx);
        };
      } else {
        jumpWarn.style.display="none";
        notice.textContent=!row.transition ? "Timing exceeds track or Spotify limits." :
          row.saved ? "Saved to Spotify Mix. Revert in Spotify Mix with Auto if needed." :
          before==null ? "No synchronized lyrics for this pair. Compare A vs B by ear." :
          `Vocal overlap · ${(before/1000).toFixed(1)}s (Auto) → ${(conflict(row.transition.overlap)/1000).toFixed(1)}s (Edit)`;
      }
    }

    function render(autoListen=false) {
      rebuildVisible();
      row=rows[curRowIdx];
      title.textContent=`#${row.index+1} · ${row.a.name} → ${row.b.name}`;
      bases=[row.base,...row.choices.filter(c=>T.recipe(c,row.a,row.b,c.overlap))];
      for (const {id,name} of stats.styles) {
        if (!bases.some(c=>c.preset.id===id))
          bases.push({...row.base,preset:{id,type:row.base.preset.type},styleName:name});
      }
      style.replaceChildren();
      bases.forEach((base,i)=>{
        const name=stats.styles.find(s=>s.id===base.preset.id)?.name ?? base.preset.id;
        const option=element("option",base.styleName || `${i===0?"Auto":base.overlap.isBeatmatched?"Beatmatched":"Alternative"} · ${name}`);
        option.value=String(i);style.append(option);
      });
      const t=row.transition || row.base;
      let sIdx=bases.findIndex(c=>c.preset?.id===t.preset?.id && c.overlap.isBeatmatched===t.overlap.isBeatmatched);
      if (sIdx<0) sIdx=bases.findIndex(c=>c.preset?.id===t.preset?.id);
      style.value=String(Math.max(0,sIdx));
      startA.value=t.overlap.startAMs/1000;
      startB.value=t.overlap.startBMs/1000;
      duration.value=t.overlap.durationMs/1000;
      status.textContent="";
      refresh();
      if (autoListen && row.transition && !saving) listen(row.transition,"edit");
    }

    function edit(fromStyle=false){
      const base=bases[+style.value];
      if (fromStyle && !base.styleName) {
        startA.value=base.overlap.startAMs/1000;
        startB.value=base.overlap.startBMs/1000;
        duration.value=base.overlap.durationMs/1000;
      }
      const o={...base.overlap,startAMs:Math.round(startA.valueAsNumber*1000),startBMs:Math.round(startB.valueAsNumber*1000),
        durationMs:Math.round(duration.valueAsNumber*1000)};
      if(o.isBeatmatched) {
        const bars=o.durationMs*base.overlap.durationBars/base.overlap.durationMs;
        if(Math.abs(bars-Math.round(bars))<0.001) o.durationBars=Math.round(bars);
        else { o.isBeatmatched=false; o.speedB=1; o.durationBars=0; }
      }
      row.transition=stats.max>0 && o.durationMs>stats.max ? null : T.recipe(base,row.a,row.b,o);
      if (!row.saved) row.selected=!!row.transition;
      status.textContent=o.isBeatmatched?"Check beat alignment by ear.":"Free timing · beatmatching off";
      refresh();
    }
    startA.oninput=startB.oninput=duration.oninput=()=>edit(false);
    style.onchange=()=>edit(true);
    nudgeMinus.onclick=()=>nudgeOverlap(-1);
    nudgePlus.onclick=()=>nudgeOverlap(1);
    reset.onclick=()=>{
      if (row.saved) return;
      row.transition=row.suggested || row.base;
      row.selected=!!row.suggested;
      render(false);
    };
    marked.onchange=()=>{row.selected=marked.checked;refresh();};
    selectAll.onchange=()=>{
      for (const r of editableRows()) r.selected=selectAll.checked;
      refresh();
    };

    async function halt() {
      playingMode=null;
      if(active) {active=false;try { await api.stopTransitionPreview(); } catch {}}
      if(!closed) refresh();
    }
    async function listen(t, mode="edit"){
      if (!t || saving) return;
      if (active && playingMode===mode) { await halt(); return; }
      pending=true;refresh();
      const {a,b}=row;
      try {
        if (active) { active=false; try { await api.stopTransitionPreview(); } catch {} }
        if(closed) return;
        active=true;
        playingMode=mode;
        status.textContent=mode==="edit"?`Listening to B (EDIT) for #${row.index+1}…`:`Listening to A (AUTO) for #${row.index+1}…`;
        await api.playTransitionPreview(t,uri,a.uri,b.uri);
        if(closed) await halt();
      } catch {active=false;playingMode=null;status.textContent="Preview unavailable. Check local playback in Spotify.";}
      finally {pending=false;if(!closed) refresh();}
    }
    function jumpTo(targetRowIdx, autoListen=false) {
      halt();
      curRowIdx=targetRowIdx;
      if (!visibleIdx.includes(curRowIdx)) filterMode="all";
      render(autoListen);
    }
    function step(delta) {
      const pos=visibleIdx.indexOf(curRowIdx);
      const nextPos=pos+delta;
      if (nextPos<0 || nextPos>=visibleIdx.length) return;
      jumpTo(visibleIdx[nextPos], autoPlay.checked);
    }
    prevBtn.onclick=()=>step(-1);
    nextBtn.onclick=()=>step(1);
    tabProp.onclick=()=>{if(filterMode!=="proposed"){halt();filterMode="proposed";render(false);}};
    tabAll.onclick=()=>{if(filterMode!=="all"){halt();filterMode="all";render(false);}};
    original.onclick=()=>listen(row.current,"auto");
    preview.onclick=()=>listen(row.transition,"edit");
    abAuto.onclick=()=>listen(row.current,"auto");
    abEdit.onclick=()=>listen(row.transition,"edit");
    stop.onclick=()=>halt();
    pair.onchange=()=>{halt();curRowIdx=+pair.value;render(autoPlay.checked);};
    saveOne.onclick=async()=>{
      if (saveOne.disabled || !onSave) return;
      saving=true;
      status.textContent=`Saving #${row.index+1} to Spotify Mix…`;
      refresh();
      try {
        await halt();
        await onSave([row]);
        row.saved=true;
        row.selected=false;
        status.textContent=`Saved #${row.index+1} to Spotify Mix.`;
      } catch (e) {
        status.textContent=e?.message || "Could not save this transition.";
      } finally {
        saving=false;
        refresh();
      }
    };
    const onKeyDown=(e)=>{
      if (closed || saving) return;
      const tag=document.activeElement?.tagName;
      if (tag==="INPUT" || tag==="SELECT" || tag==="TEXTAREA") return;
      if (e.key==="ArrowLeft") { e.preventDefault(); step(-1); }
      else if (e.key==="ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key==="Tab") {
        e.preventDefault();
        if (playingMode==="edit") listen(row.current,"auto");
        else listen(row.transition,"edit");
      }
      else if (e.key===" ") { e.preventDefault(); listen(row.transition,"edit"); }
      else if (e.key==="a" || e.key==="A") { e.preventDefault(); listen(row.current,"auto"); }
      else if (e.key==="[") { e.preventDefault(); nudgeOverlap(-1); }
      else if (e.key==="]") { e.preventDefault(); nudgeOverlap(1); }
      else if ((e.key==="s" || e.key==="S") && !e.metaKey && !e.ctrlKey) { e.preventDefault(); saveOne.onclick(); }
    };
    box.addEventListener?.("keydown",onKeyDown);
    cancel.onclick=()=>box.close();
    save.onclick=()=>{if(!save.disabled) box.close("save");};
    render(false);
    document.body.append(box);
    return new Promise(resolve=>{
      box.onclose=async()=>{
        closed=true;
        box.removeEventListener?.("keydown",onKeyDown);
        await halt();
        box.remove();
        resolve(box.returnValue==="save"?rows.filter(r=>r.selected && !r.saved && r.transition):[]);
      };
      box.showModal();
    });
  }

  return {
    confirm, filterModal, crawlerModal, progress, clear, banner, clearBanner,
    toggleHub, closeHub, refreshHub, isHubOpen: () => !!hubEl, tune, scanStatus,
  };
})();
