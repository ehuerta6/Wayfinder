export const UI_CSS = `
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

.wayfinder-stack{position:fixed;z-index:99999;bottom:108px;right:20px;left:auto;width:min(400px,calc(100vw - 40px));pointer-events:none;display:flex;flex-direction:column;gap:8px}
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
.wayfinder-preview{width:min(620px,calc(100vw - 32px))}
.wayfinder-preview-meta{margin:4px 0 10px;color:#b3b3b3;font-size:12px}
.wayfinder-preview-list{list-style:none;margin:10px 0 14px;padding:0;max-height:min(48vh,360px);overflow-y:auto;border:1px solid #2b2b2b;border-radius:10px;background:#161616}
.wayfinder-preview-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid #222}
.wayfinder-preview-item:last-child{border-bottom:0}
.wayfinder-preview-item input[type=checkbox]{width:16px;height:16px;margin:0;flex:0 0 auto;accent-color:#1db954}
.wayfinder-preview-info{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.wayfinder-preview-info strong{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}
.wayfinder-preview-info small{font-size:11px;color:#a7a7a7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wayfinder-preview-badges{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:0 0 auto}
.wayfinder-preview-badges small{font-size:11px;color:#a7a7a7}
.wayfinder-why-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(29,185,84,.14);color:#6ee7a0;border:1px solid rgba(29,185,84,.28);white-space:nowrap}
.wayfinder-presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)}
.wayfinder-presets button{background:var(--wayfinder-elev);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);padding:4px 10px;min-height:28px;font-size:12px;border-radius:999px}
.wayfinder-presets button:hover:not(:disabled){background:var(--wayfinder-hover);border-color:#92aaff}
.wayfinder-rec-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding:6px 10px;border-radius:8px;background:rgba(101,220,255,.10);border:1px solid rgba(101,220,255,.28);font-size:12px;color:var(--wayfinder-text)}
.wayfinder-rec-bar button{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);padding:4px 10px;min-height:26px;font-size:12px;border-radius:999px;flex:none}
`;
export function injectStyles(doc = document) {
  const style = doc.createElement("style");
  style.textContent = UI_CSS;
  doc.head?.append(style);
  return style;
}
