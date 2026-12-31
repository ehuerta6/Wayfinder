export const UI_CSS = `
:root{
  --wayfinder-bg:#111524;
  --wayfinder-bg-grad:linear-gradient(160deg,#1a2140 0%,#111524 28%,#0e1220 100%);
  --wayfinder-surface:#161b2e;
  --wayfinder-elev:#1e253d;
  --wayfinder-hover:#273152;
  --wayfinder-text:#f4f7ff;
  --wayfinder-sub:#9aa7c7;
  --wayfinder-aurora:linear-gradient(90deg,#00ddee,#477fff,#8a6bff);
  --wayfinder-accent:#65dcff;
  --wayfinder-accent-hi:#a2ecff;
  --wayfinder-accent-blue:#477fff;
  --wayfinder-accent-soft:#92aaff;
  --wayfinder-accent-fg:#070b14;
  --wayfinder-border:rgba(146,170,255,.15);
}
dialog.wayfinder-confirm,.wayfinder-progress,.wayfinder-banner,.wayfinder-hub{box-sizing:border-box;background:var(--wayfinder-bg-grad);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);box-shadow:0 24px 72px rgba(4,7,18,.78);font-family:inherit}
dialog.wayfinder-confirm{margin:auto;padding:24px;width:min(540px,calc(100vw - 28px));max-height:90vh;border-radius:16px;overflow:auto}
.wayfinder-confirm::backdrop{background:rgba(5,8,18,.76);backdrop-filter:blur(8px)}
.wayfinder-confirm .wayfinder-brand,.wayfinder-progress,.wayfinder-hub-head{display:flex;align-items:center;gap:10px}
.wayfinder-confirm .wayfinder-brand,.wayfinder-hub-brand{letter-spacing:.25px;color:var(--wayfinder-accent-soft);font-size:13px;font-weight:700}
.wayfinder-mark{display:block;flex:none;width:36px;height:24px;background:url("wayfinder-logo.svg") center/contain no-repeat}
.wayfinder-confirm h2{font-family:inherit;font-weight:800;font-size:24px;line-height:1.18;margin:14px 0 6px;letter-spacing:-.45px;color:var(--wayfinder-text)}
.wayfinder-confirm .wayfinder-name,.wayfinder-progress small,.wayfinder-banner small{display:block;font-size:13px;color:var(--wayfinder-sub);overflow-wrap:anywhere;line-height:1.45}
.wayfinder-confirm label{gap:10px;display:flex;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:700;margin:14px 0 10px}
.wayfinder-confirm select{max-width:62%;text-overflow:ellipsis;background:var(--wayfinder-elev);color:var(--wayfinder-text);font:inherit;border:1px solid rgba(146,170,255,.22);padding:8px 12px;border-radius:9px;cursor:pointer;color-scheme:dark}
.wayfinder-confirm table{width:100%;font-size:13.5px;font-variant-numeric:tabular-nums;border-collapse:collapse}
.wayfinder-confirm :is(th,td){color:var(--wayfinder-sub);text-align:right;padding:6px 0}
.wayfinder-confirm :is(th,td):first-child{text-align:left}
.wayfinder-confirm th{font-size:11.5px;text-transform:uppercase;letter-spacing:.4px;border-bottom:1px solid rgba(146,170,255,.16);padding-bottom:8px}
.wayfinder-confirm td:last-child{color:var(--wayfinder-text);font-weight:700}
.wayfinder-confirm th:last-child{color:var(--wayfinder-accent)}
.wayfinder-confirm .wayfinder-dna{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:12px;line-height:1.45}
.wayfinder-confirm .wayfinder-dna-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.wayfinder-confirm .wayfinder-dna-pill{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.35);font-weight:700;padding:2px 9px;border-radius:999px}
.wayfinder-confirm .wayfinder-dna-meta{color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-dna-vibes{color:var(--wayfinder-text);margin-top:5px}
.wayfinder-confirm .wayfinder-dna-flags{color:#f5c56b;margin-top:3px;font-size:11px}
.wayfinder-confirm .wayfinder-status{display:block;margin-top:8px;font-size:12px;line-height:1.4;color:var(--wayfinder-sub)}
.wayfinder-confirm details{margin-top:10px;font-size:13px;color:var(--wayfinder-text)}
.wayfinder-confirm summary{cursor:pointer;color:var(--wayfinder-accent);padding:4px 0;font-weight:600}
.wayfinder-confirm .wayfinder-review{max-height:175px;overflow:auto;overscroll-behavior:contain}
.wayfinder-confirm .wayfinder-review div{padding:7px 0;border-top:1px solid rgba(146,170,255,.12);overflow-wrap:anywhere}
.wayfinder-confirm .wayfinder-review small{display:block;color:var(--wayfinder-sub);margin-top:3px}
.wayfinder-confirm input[type=number]{width:110px;color:var(--wayfinder-text);background:var(--wayfinder-elev);padding:6px 9px;border:1px solid rgba(146,170,255,.22);border-radius:8px;color-scheme:dark}
.wayfinder-confirm input[type=checkbox]{accent-color:var(--wayfinder-accent)}
.wayfinder-filter h2{overflow-wrap:anywhere}
.wayfinder-filter strong{font-size:14px}
.wayfinder-filter .wayfinder-range{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;align-items:center;margin:7px 0}
.wayfinder-filter .wayfinder-range input[type=number],.wayfinder-filter input[type=text]{width:100%;box-sizing:border-box;min-width:0;font:inherit;color:var(--wayfinder-text);background:var(--wayfinder-elev);padding:8px 10px;border:1px solid rgba(146,170,255,.22);border-radius:8px;color-scheme:dark}
.wayfinder-filter input[type=text]{max-width:62%}
.wayfinder-filter .wayfinder-dna{margin:14px 0 4px;color:var(--wayfinder-accent);font-weight:700;font-size:13px}
.wayfinder-filter .wayfinder-pills{max-height:164px}
.wayfinder-filter .wayfinder-vibes{max-height:none}
.wayfinder-filter .wayfinder-pills:empty{display:none}
.wayfinder-filter button:disabled{opacity:.58;cursor:default}

dialog.wayfinder-confirm.wayfinder-tray{width:min(600px,calc(100vw - 24px));background:var(--wayfinder-bg-grad)}
.wayfinder-tray input[type=search]{display:block;width:100%;box-sizing:border-box;padding:11px 16px;border:1px solid rgba(146,170,255,.24);background:var(--wayfinder-surface);color:var(--wayfinder-text);border-radius:999px;font:inherit;font-size:14px;color-scheme:dark;margin:14px 0 8px}
.wayfinder-tray input[type=search]:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wayfinder-tray .wayfinder-tabs button[aria-pressed=true]{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-tray .wayfinder-status:empty{display:none}
.wayfinder-tray .wayfinder-results,.wayfinder-tray .wayfinder-seeds{max-height:min(28vh,220px);overflow:auto;overscroll-behavior:contain}
.wayfinder-tray .wayfinder-hit{display:grid;align-items:center;text-align:left;gap:12px;grid-template-columns:38px minmax(0,1fr) 26px;border-radius:10px;width:100%;padding:7px 9px}
.wayfinder-tray .wayfinder-hit[aria-pressed=true]{background:rgba(71,127,255,.22)}
.wayfinder-tray .wayfinder-hit :is(small,strong),.wayfinder-tray .wayfinder-chip span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-tray .wayfinder-hit small{font-weight:400;font-size:12px;color:var(--wayfinder-sub);margin-top:3px}
.wayfinder-tray .wayfinder-cover,.wayfinder-tray .wayfinder-toggle{display:grid;place-items:center;border-radius:6px;height:38px;background:#263054;color:#ccd8ff;position:relative;overflow:hidden}
.wayfinder-tray .wayfinder-cover img{position:absolute;width:100%;height:100%;object-fit:cover}
.wayfinder-tray .wayfinder-toggle{border-radius:50%;height:26px;background:rgba(146,170,255,.16);color:white;font-size:17px}
.wayfinder-tray [aria-pressed=true] .wayfinder-toggle{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-tray .wayfinder-selection{display:flex;align-items:center;justify-content:space-between;margin-top:12px;border-top:1px solid var(--wayfinder-border);padding-top:8px;font-size:14px}
.wayfinder-tray .wayfinder-selection button{font-size:12px;min-height:30px;padding:5px 9px;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-seeds{display:flex;flex-wrap:wrap;gap:6px;max-height:90px;padding:4px 0}
.wayfinder-tray .wayfinder-chip{display:flex;align-items:center;gap:7px;max-width:100%;background:rgba(71,127,255,.20);border:1px solid rgba(101,220,255,.35);color:white;padding:5px 11px;min-height:31px;font-size:12px}
.wayfinder-tray .wayfinder-chip small{color:var(--wayfinder-accent)}
.wayfinder-tray .wayfinder-chip b{font-size:16px}
.wayfinder-tray .wayfinder-chip span{max-width:155px}
.wayfinder-tray .wayfinder-preset-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 6px}
.wayfinder-tray .wayfinder-preset-card{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:10px 11px;border-radius:10px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);min-height:auto;color:var(--wayfinder-text)}
.wayfinder-tray .wayfinder-preset-card strong{font-size:13px;color:var(--wayfinder-text)}
.wayfinder-tray .wayfinder-preset-card small{font-size:11px;font-weight:400;line-height:1.35;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-preset-card[aria-pressed=true]{background:rgba(71,127,255,.20);border-color:var(--wayfinder-accent);box-shadow:0 0 0 1px rgba(101,220,255,.35)}
.wayfinder-tray .wayfinder-preset-card[aria-pressed=true] strong{color:var(--wayfinder-accent-hi)}
.wayfinder-tray .wayfinder-size-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 4px;flex-wrap:wrap}
.wayfinder-tray .wayfinder-size-row>strong{font-size:13px;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-size-pills{display:flex;gap:5px;flex-wrap:wrap}
.wayfinder-tray .wayfinder-size-pills button{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);color:var(--wayfinder-sub);padding:5px 11px;min-height:30px;font-size:12px;border-radius:999px}
.wayfinder-tray .wayfinder-size-pills button[aria-pressed=true]{background:rgba(71,127,255,.22);border-color:var(--wayfinder-accent);color:var(--wayfinder-accent-hi)}
.wayfinder-tray footer{margin-top:14px;padding-top:8px}
.wayfinder-tray button:disabled{opacity:.5;cursor:default}

dialog.wayfinder-confirm.wayfinder-tune{width:min(640px,calc(100vw - 28px))}
.wayfinder-confirm .wayfinder-listen,.wayfinder-confirm .wayfinder-nav,.wayfinder-confirm .wayfinder-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.wayfinder-confirm .wayfinder-tabs{margin:10px 0 6px}
.wayfinder-confirm .wayfinder-tabs button{background:var(--wayfinder-elev);color:var(--wayfinder-sub);padding:6px 12px;min-height:32px;font-size:12px}
.wayfinder-confirm .wayfinder-tabs button.wayfinder-tab-on{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-confirm .wayfinder-pills{display:flex;flex-wrap:wrap;gap:5px;max-height:74px;overflow:auto;padding:4px 2px;margin:4px 0 8px;overscroll-behavior:contain}
.wayfinder-confirm .wayfinder-pill{display:inline-flex;align-items:center;gap:5px;background:var(--wayfinder-elev);color:var(--wayfinder-sub);border:1px solid var(--wayfinder-border);border-radius:999px;padding:4px 10px;min-height:28px;font-size:12px;font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-pill:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-confirm .wayfinder-pill.is-cur{border-color:var(--wayfinder-accent);background:rgba(71,127,255,.22);color:#fff;box-shadow:0 0 0 1px rgba(101,220,255,.4)}
.wayfinder-confirm .wayfinder-pill .wayfinder-dot{width:7px;height:7px;border-radius:50%;background:#5c6b94;flex:none}
.wayfinder-confirm .wayfinder-pill.is-prop .wayfinder-dot{background:var(--wayfinder-accent)}
.wayfinder-confirm .wayfinder-pill.is-edit .wayfinder-dot{background:#f5c56b}
.wayfinder-confirm .wayfinder-pill.is-saved .wayfinder-dot{background:#65dcff}
.wayfinder-confirm .wayfinder-nav{justify-content:space-between;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:6px 8px;margin:6px 0}
.wayfinder-confirm .wayfinder-nav button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:6px 12px;min-height:34px;font-size:13px}
.wayfinder-confirm .wayfinder-nav button:hover:not(:disabled){background:#32406a}
.wayfinder-confirm .wayfinder-nav-mid{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-badge{background:var(--wayfinder-elev);color:#d0dbff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
.wayfinder-confirm .wayfinder-badge.is-prop{background:rgba(71,127,255,.24);color:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-badge.is-edit{background:#3b3119;color:#f5c56b}
.wayfinder-confirm .wayfinder-badge.is-saved{background:rgba(101,220,255,.22);color:var(--wayfinder-accent-hi)}

.wayfinder-tl{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 14px;margin:10px 0 8px}
.wayfinder-tl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:12px;font-variant-numeric:tabular-nums;flex-wrap:wrap}
.wayfinder-tl-dur{color:var(--wayfinder-accent-hi);font-weight:700}
.wayfinder-tl-clash{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi)}
.wayfinder-tl-clash.is-warn{background:#3b3119;color:#f5c56b}
.wayfinder-tl-clash.is-muted{background:var(--wayfinder-elev);color:#b0bddb}
.wayfinder-tl-lanes{position:relative;display:flex;flex-direction:column;gap:6px;padding:4px 0}
.wayfinder-tl-band{position:absolute;top:0;bottom:0;background:rgba(101,220,255,.14);border-left:1.5px dashed var(--wayfinder-accent);border-right:1.5px dashed var(--wayfinder-accent);border-radius:3px;pointer-events:none}
.wayfinder-tl-lane{display:grid;grid-template-columns:86px 1fr 50px;align-items:center;gap:8px;font-size:11px;font-variant-numeric:tabular-nums}
.wayfinder-tl-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--wayfinder-sub);font-weight:600}
.wayfinder-tl-track{position:relative;height:14px;background:rgba(146,170,255,.10);border-radius:4px;overflow:hidden}
.wayfinder-tl-fill{position:absolute;top:0;bottom:0;border-radius:4px}
.wayfinder-tl-fill.is-a{background:linear-gradient(90deg,#477fff,#7ca6ff)}
.wayfinder-tl-fill.is-b{background:linear-gradient(90deg,#00c8e0,#65dcff)}
.wayfinder-tl-time{text-align:right;color:var(--wayfinder-sub)}
.wayfinder-tl-nudge{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--wayfinder-border)}
.wayfinder-tl-nudge span{font-size:11px;color:var(--wayfinder-sub)}
.wayfinder-tl-nudge-btns{display:flex;gap:5px}
.wayfinder-tl-nudge-btns button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:4px 10px;min-height:28px;font-size:12px;border-radius:999px}

.wayfinder-confirm .wayfinder-ab{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.wayfinder-confirm .wayfinder-ab-col{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.45;cursor:pointer;transition:border-color .15s,background .15s}
.wayfinder-confirm .wayfinder-ab-col:hover{background:var(--wayfinder-elev)}
.wayfinder-confirm .wayfinder-ab-col.is-edit-card{border-color:rgba(101,220,255,.35);background:rgba(71,127,255,.12)}
.wayfinder-confirm .wayfinder-ab-col.is-custom-card{border-color:#f5c56b55;background:#242016}
.wayfinder-confirm .wayfinder-ab-col.is-playing-auto{border-color:#92aaff;box-shadow:0 0 0 1px #92aaff88;background:#1a2444}
.wayfinder-confirm .wayfinder-ab-col.is-playing-edit{border-color:var(--wayfinder-accent);box-shadow:0 0 0 1px rgba(101,220,255,.65);background:rgba(101,220,255,.15)}
.wayfinder-confirm .wayfinder-ab-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-weight:700;font-size:11px;letter-spacing:.3px;text-transform:uppercase;color:var(--wayfinder-sub)}
.wayfinder-confirm .wayfinder-ab-col.is-edit-card .wayfinder-ab-top{color:var(--wayfinder-accent)}
.wayfinder-confirm .wayfinder-ab-col.is-custom-card .wayfinder-ab-top{color:#f5c56b}
.wayfinder-confirm .wayfinder-live{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-confirm .wayfinder-live.is-auto{background:#92aaff;color:#070b14}
.wayfinder-confirm .wayfinder-ab-main{font-size:13px;font-weight:700;color:var(--wayfinder-text);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-ab-sub{font-size:11px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums;margin-top:2px}
.wayfinder-confirm .wayfinder-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.wayfinder-confirm .wayfinder-grid3 label{flex-direction:column;align-items:stretch;gap:4px;margin:0;font-size:12px;font-weight:600;color:var(--wayfinder-sub)}
.wayfinder-confirm .wayfinder-grid3 input[type=number]{width:100%;box-sizing:border-box}
.wayfinder-confirm .wayfinder-listen{margin-top:8px}
.wayfinder-confirm .wayfinder-listen button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:8px 13px;min-height:36px;font-size:13px}
.wayfinder-confirm .wayfinder-listen button:hover:not(:disabled){background:#32406a}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-accent{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-accent:hover:not(:disabled){background:rgba(71,127,255,.32)}
.wayfinder-confirm .wayfinder-listen button.is-playing-edit{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);box-shadow:0 0 0 2px rgba(101,220,255,.35)}
.wayfinder-confirm .wayfinder-listen button.is-playing-auto{background:#92aaff;color:#070b14;box-shadow:0 0 0 2px #92aaff55}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-save1{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);margin-left:auto}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-save1:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-warn-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:8px 0}
.wayfinder-confirm .wayfinder-warn-row p{margin:0;flex:1;font-size:13px}
.wayfinder-confirm .wayfinder-warn-row button{background:#3b3119;color:#f5c56b;padding:5px 10px;min-height:30px;font-size:12px}
.wayfinder-confirm button:disabled{opacity:.45;cursor:not-allowed}
.wayfinder-confirm ol{padding:4px 14px;margin:12px 0 0;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;list-style:none}
.wayfinder-confirm li{display:flex;align-items:center;gap:12px;padding:10px 0;font-size:14px;line-height:1.4}
.wayfinder-confirm li+li{border-top:1px solid rgba(146,170,255,.10)}
.wayfinder-confirm li span{flex:1;min-width:0}
.wayfinder-confirm li strong,.wayfinder-confirm li small{display:block;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.wayfinder-confirm li small,.wayfinder-confirm li>i{color:var(--wayfinder-sub);font-size:12px;font-style:normal;font-variant-numeric:tabular-nums}
.wayfinder-confirm li b{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);padding:2px 7px;font-size:12px;border-radius:6px}
.wayfinder-confirm p{font-size:14px;line-height:1.5;margin:14px 0 16px;color:var(--wayfinder-sub)}
.wayfinder-confirm footer{position:sticky;bottom:0;background:var(--wayfinder-bg);box-shadow:0 12px 0 12px var(--wayfinder-bg);display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding-top:10px}
.wayfinder-confirm button{cursor:pointer;font-family:inherit;font-size:13.5px;font-weight:700;border:0;background:transparent;color:var(--wayfinder-text);border-radius:999px;padding:10px 18px;min-height:40px}
.wayfinder-confirm footer button:last-child{color:var(--wayfinder-accent-fg);background:var(--wayfinder-accent)}
.wayfinder-confirm button:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-confirm footer button:last-child:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-confirm button:focus-visible{outline:2px solid var(--wayfinder-accent);outline-offset:3px}

.wayfinder-stack{position:fixed;z-index:99999;bottom:108px;right:20px;left:auto;width:min(400px,calc(100vw - 40px));pointer-events:none;display:flex;flex-direction:column;gap:8px}
.wayfinder-progress{gap:14px;border-radius:12px;padding:13px 16px;font-size:14px;pointer-events:auto}
.wayfinder-progress .wayfinder-mark{width:42px;height:28px}
.wayfinder-progress-body{flex:1;min-width:0}
.wayfinder-progress-bar{height:4px;border-radius:999px;background:rgba(146,170,255,.16);overflow:hidden;margin-top:7px}
.wayfinder-progress-fill{height:100%;width:0%;background:var(--wayfinder-aurora);border-radius:999px;transition:width .25s ease}
.wayfinder-progress-fill.is-warn{background:#f5c56b}
.wayfinder-progress-cancel{cursor:pointer;font:inherit;font-size:12px;font-weight:700;border-radius:999px;padding:6px 12px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:var(--wayfinder-text);flex:none}
.wayfinder-progress-cancel:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-progress-cancel:disabled{opacity:.5;cursor:default}
.wayfinder-banner{border-radius:12px;padding:13px 16px;pointer-events:auto;border-left:4px solid var(--wayfinder-accent);display:flex;flex-direction:column;gap:8px}
.wayfinder-banner.is-warn{border-left-color:#f5c56b;background:#1c1912}
.wayfinder-banner-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.wayfinder-banner-top strong{font-size:13.5px;color:var(--wayfinder-text);display:block;margin-bottom:2px}
.wayfinder-banner-x{background:transparent;border:0;color:var(--wayfinder-sub);cursor:pointer;font-size:18px;line-height:1;padding:2px 6px;border-radius:6px}
.wayfinder-banner-x:hover{background:var(--wayfinder-hover);color:var(--wayfinder-text)}
.wayfinder-banner-acts{display:flex;flex-wrap:wrap;gap:6px}
.wayfinder-banner-acts button{cursor:pointer;font:inherit;font-size:12px;font-weight:700;border-radius:999px;padding:6px 12px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:var(--wayfinder-text)}
.wayfinder-banner-acts button:hover{background:var(--wayfinder-hover)}
.wayfinder-banner-acts button.is-primary{background:var(--wayfinder-accent);border-color:transparent;color:var(--wayfinder-accent-fg)}
.wayfinder-banner-acts button.is-primary:hover{background:var(--wayfinder-accent-hi)}

.wayfinder-bar-btn{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 14px;border-radius:999px;border:1px solid rgba(101,220,255,.28);background:linear-gradient(135deg,#1b2444,#141a30);color:#f4f7ff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-left:4px;position:relative;transition:background .15s,border-color .15s,transform .1s}
.wayfinder-bar-btn:hover{background:#232f58;border-color:var(--wayfinder-accent)}
.wayfinder-bar-btn:active{transform:scale(.98)}
.wayfinder-bar-dot{width:8px;height:8px;border-radius:50%;background:#f5c56b;box-shadow:0 0 0 2px #111524}
.wayfinder-hub{position:fixed;top:64px;right:12px;bottom:96px;width:min(344px,calc(100vw - 24px));z-index:99998;border-radius:16px;display:flex;flex-direction:column;overflow:hidden}
.wayfinder-hub-head{justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--wayfinder-border);background:rgba(26,33,64,.65)}
.wayfinder-hub-title{min-width:0;flex:1}
.wayfinder-hub-title strong{display:block;font-size:14px;color:var(--wayfinder-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-hub-title small{display:block;font-size:11.5px;color:var(--wayfinder-sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-hub-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:10px 12px 6px}
.wayfinder-hub-tabs button{cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;border:0;border-radius:999px;padding:7px 6px;background:transparent;color:var(--wayfinder-sub);transition:background .15s,color .15s}
.wayfinder-hub-tabs button:hover{background:var(--wayfinder-hover);color:var(--wayfinder-text)}
.wayfinder-hub-tabs button[aria-selected=true]{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-hub-body{flex:1;overflow:auto;padding:10px 14px 16px;display:flex;flex-direction:column;gap:10px}
.wayfinder-hub-card{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}
.wayfinder-hub-card.is-warn{border-color:#f5c56b66;background:#241e12}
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
.wayfinder-preview{width:min(640px,calc(100vw - 32px))}
.wayfinder-preview-meta{margin:4px 0 10px;color:var(--wayfinder-sub);font-size:12px}
.wayfinder-preview-list{list-style:none;margin:10px 0 14px;padding:0;max-height:min(48vh,360px);overflow-y:auto;border:1px solid var(--wayfinder-border);border-radius:12px;background:var(--wayfinder-surface)}
.wayfinder-preview-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid rgba(146,170,255,.08)}
.wayfinder-preview-item:last-child{border-bottom:0}
.wayfinder-preview-item input[type=checkbox]{width:16px;height:16px;margin:0;flex:0 0 auto;accent-color:var(--wayfinder-accent)}
.wayfinder-preview-info{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.wayfinder-preview-info strong{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}
.wayfinder-preview-info small{font-size:11px;color:var(--wayfinder-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wayfinder-preview-badges{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:0 0 auto}
.wayfinder-preview-badges small{font-size:11px;color:var(--wayfinder-sub)}
.wayfinder-why-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(71,127,255,.20);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.34);white-space:nowrap}
.wayfinder-presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--wayfinder-border)}
.wayfinder-presets button{background:var(--wayfinder-elev);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);padding:4px 10px;min-height:28px;font-size:12px;border-radius:999px}
.wayfinder-presets button:hover:not(:disabled){background:var(--wayfinder-hover);border-color:var(--wayfinder-accent)}
.wayfinder-rec-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding:6px 10px;border-radius:8px;background:rgba(71,127,255,.16);border:1px solid rgba(101,220,255,.32);font-size:12px;color:var(--wayfinder-text)}
.wayfinder-rec-bar button{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);padding:4px 10px;min-height:26px;font-size:12px;border-radius:999px;flex:none}
.wayfinder-hub .wf-tools{gap:2px;padding:5px}
.wf-tools summary,.wf-tools button{list-style:none;cursor:pointer;width:100%;font:inherit;font-size:13.5px;font-weight:600;text-align:left;color:var(--wayfinder-text);background:none;padding:11px 12px;border:0;border-radius:8px}
.wf-tools summary::after{content:"›";float:right;font-size:18px;line-height:15px}
.wf-tools details[open] summary::after{transform:rotate(90deg)}
.wf-tools details[open] summary{color:var(--wayfinder-accent)}
.wf-tools details button{padding:9px 12px 9px 24px;font-size:13px;font-weight:400;color:#d0dbff}
.wf-tools summary:hover,.wf-tools button:hover{background:var(--wayfinder-hover);color:#ffffff}

dialog.wf-studio{box-sizing:border-box;margin:auto;padding:0;width:min(1080px,calc(100vw - 48px));height:min(86vh,840px);background:var(--wayfinder-bg-grad);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);border-radius:16px;box-shadow:0 28px 90px rgba(4,7,18,.82);font-family:inherit;display:flex;flex-direction:column;overflow:hidden}
dialog.wf-studio::backdrop{background:rgba(5,8,18,.76);backdrop-filter:blur(8px)}
dialog.wf-studio *{box-sizing:border-box}
.wf-st-head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:22px 26px 14px;flex:none}
.wf-st-head-left{display:flex;align-items:center;gap:12px;min-width:0;flex-wrap:wrap}
.wf-st-head h2{margin:0;font-size:22px;font-weight:800;letter-spacing:-.4px;color:var(--wayfinder-text)}
.wf-st-pl-pill{background:var(--wayfinder-elev);color:#b9c8ee;border:1px solid var(--wayfinder-border);padding:4px 12px;border-radius:999px;font-size:12px;font-weight:600;max-width:340px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf-st-close{width:34px;height:34px;border-radius:50%;border:0;background:transparent;color:var(--wayfinder-sub);font-size:18px;cursor:pointer;display:grid;place-items:center;flex:none;transition:background .12s,color .12s}
.wf-st-close:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-st-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 26px 14px;flex-wrap:wrap;flex:none}
.wf-st-tabs{display:inline-flex;align-items:center;gap:4px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:999px;padding:4px;flex-wrap:wrap}
.wf-st-tab{display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;color:var(--wayfinder-sub);padding:7px 14px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;transition:background .12s,color .12s}
.wf-st-tab:hover{color:#ffffff}
.wf-st-tab.is-active{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-st-tab-cnt{background:rgba(146,170,255,.16);color:#b9c8ee;padding:1px 7px;border-radius:999px;font-size:11px;font-variant-numeric:tabular-nums}
.wf-st-tab.is-active .wf-st-tab-cnt{background:rgba(7,11,20,.16);color:var(--wayfinder-accent-fg)}
.wf-st-search{min-width:240px;max-width:320px;flex:0 1 280px;background:var(--wayfinder-surface);border:1px solid rgba(146,170,255,.20);border-radius:999px;padding:8px 16px;color:var(--wayfinder-text);font:inherit;font-size:13px;color-scheme:dark}
.wf-st-search:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-st-subbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 26px 12px;font-size:12.5px;color:var(--wayfinder-sub);flex-wrap:wrap;flex:none}
.wf-st-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wf-st-select,.wf-st-input{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.20);border-radius:9px;padding:7px 12px;color:var(--wayfinder-text);font:inherit;font-size:12.5px;color-scheme:dark}
.wf-st-select:focus,.wf-st-input:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-st-pane .wf-st-select,.wf-st-pane .wf-st-input{width:100%}
.wf-st-chip-btn{background:var(--wayfinder-elev);border:1px solid var(--wayfinder-border);color:#d4defa;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.wf-st-chip-btn:hover:not(:disabled){background:var(--wayfinder-hover);color:#ffffff;border-color:rgba(101,220,255,.35)}
.wf-st-chip-btn:disabled{opacity:.45;cursor:not-allowed}
.wf-st-chip-btn.is-on{background:rgba(71,127,255,.22);border-color:rgba(101,220,255,.52);color:var(--wayfinder-accent-hi)}
.wf-st-chip-btn.is-exc{background:rgba(240,71,71,.18);border-color:rgba(240,71,71,.50);color:#ff8a8a}
.wf-st-body{flex:1;min-height:0;overflow-y:auto;padding:0 26px 18px;display:flex;flex-direction:column;gap:10px}
.wf-st-split{flex:1;min-height:0;display:grid;grid-template-columns:340px minmax(0,1fr);gap:18px;padding:0 26px 18px;overflow:hidden}
.wf-st-pane{overflow-y:auto;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.wf-st-pane-table{min-height:0;display:flex;flex-direction:column;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;overflow:hidden}
.wf-st-pane-scroll{flex:1;min-height:0;overflow-y:auto}
.wf-st-sec-title{font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--wayfinder-accent-soft);margin-top:6px}
.wf-st-pane>.wf-st-sec-title:first-child{margin-top:0}
.wf-st-pills{display:flex;flex-wrap:wrap;gap:6px}
.wf-st-range-grid{display:grid;grid-template-columns:96px 1fr 1fr;gap:6px;align-items:center;font-size:12px;color:#c8d4f2}
.wf-st-range-grid input[type=number]{width:100%;background:var(--wayfinder-bg);border:1px solid var(--wayfinder-border);border-radius:7px;padding:5px 8px;color:var(--wayfinder-text);font:inherit;font-size:12px;color-scheme:dark}
.wf-st-range-grid input[type=range]{accent-color:var(--wayfinder-accent);width:100%}
.wf-st-thead{position:sticky;top:0;z-index:2;background:var(--wayfinder-elev);border-bottom:1px solid var(--wayfinder-border);padding:10px 16px;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--wayfinder-accent-soft);display:grid;align-items:center;gap:12px;flex:none}
.wf-st-body>.wf-st-thead{border-radius:10px;border:1px solid var(--wayfinder-border)}
.wf-studio .cols-dedupe{grid-template-columns:24px minmax(0,1fr) 170px 68px 54px 66px 84px}
.wf-studio .cols-track{grid-template-columns:36px minmax(0,1fr) 130px 54px 64px}
.wf-st-group{border:1px solid var(--wayfinder-border);border-radius:12px;overflow:hidden;background:var(--wayfinder-surface);flex:none}
.wf-st-row{display:grid;align-items:center;gap:12px;padding:9px 16px;border-bottom:1px solid rgba(146,170,255,.08);transition:background .12s}
.wf-st-row:last-child{border-bottom:0}
.wf-st-row:hover{background:rgba(146,170,255,.06)}
.wf-st-row.is-kept{background:rgba(71,127,255,.15)}
.wf-st-row.is-kept:hover{background:rgba(71,127,255,.21)}
.wf-st-chk{width:17px;height:17px;margin:0;accent-color:var(--wayfinder-accent);cursor:pointer}
.wf-st-track{display:flex;align-items:center;gap:12px;min-width:0}
.wf-st-art{width:38px;height:38px;border-radius:6px;object-fit:cover;flex:none;background:var(--wayfinder-elev)}
.wf-st-meta{min-width:0;display:flex;flex-direction:column;gap:2px}
.wf-st-title{font-size:13.5px;font-weight:600;color:var(--wayfinder-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf-st-sub{font-size:12px;color:var(--wayfinder-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf-st-badges{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:nowrap}
.wf-st-badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:6px;font-size:10.5px;font-weight:800;letter-spacing:.3px;text-transform:uppercase;white-space:nowrap}
.wf-st-badge.is-kept{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.38)}
.wf-st-badge.is-dup{background:rgba(240,71,71,.16);color:#ff7888;border:1px solid rgba(240,71,71,.35)}
.wf-st-badge.is-same{background:rgba(101,220,255,.14);color:var(--wayfinder-accent);border:1px solid rgba(101,220,255,.32)}
.wf-st-badge.is-match{background:rgba(245,197,107,.14);color:#f5c56b;border:1px solid rgba(245,197,107,.32)}
.wf-st-badge.is-vibe{background:rgba(71,127,255,.18);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.32)}
.wf-st-num{text-align:right;font-size:12.5px;color:#b8c6e8;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:1px}
.wf-st-num.is-green{color:var(--wayfinder-accent);font-weight:700}
.wf-st-delta{font-size:10.5px;color:var(--wayfinder-sub);font-weight:500}
.wf-st-swatch{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:middle;border:1px solid rgba(255,255,255,.28)}
.wf-st-swap{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.24);color:#dbe5ff;border-radius:999px;padding:5px 12px;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .12s,border-color .12s}
.wf-st-swap:hover{background:var(--wayfinder-hover);border-color:var(--wayfinder-accent);color:#ffffff}
.wf-st-empty{padding:48px 24px;text-align:center;color:var(--wayfinder-sub);font-size:14px}
.wf-st-foot{padding:14px 26px 18px;border-top:1px solid var(--wayfinder-border);background:rgba(14,18,32,.92);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;flex:none}
.wf-st-stats{display:inline-flex;align-items:center;gap:16px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:8px 16px;font-size:11px;font-weight:700;letter-spacing:.5px;color:var(--wayfinder-sub)}
.wf-st-stats span{display:inline-flex;align-items:center;gap:6px}
.wf-st-stats b{font-size:14px;font-weight:800;color:var(--wayfinder-text);font-variant-numeric:tabular-nums}
.wf-st-stats b.is-red{color:#ff6b7a}
.wf-st-stats b.is-green{color:var(--wayfinder-accent)}
.wf-st-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wf-st-btn{cursor:pointer;font:inherit;font-size:12.5px;font-weight:800;letter-spacing:.3px;text-transform:uppercase;border-radius:999px;padding:11px 20px;border:0;transition:background .12s,transform .08s}
.wf-st-btn:active:not(:disabled){transform:scale(.98)}
.wf-st-btn:disabled{opacity:.42;cursor:not-allowed}
.wf-st-btn.is-ghost{background:var(--wayfinder-elev);color:#dbe5ff}
.wf-st-btn.is-ghost:hover:not(:disabled){background:var(--wayfinder-hover)}
.wf-st-btn.is-sec{background:#232d4d;color:#ffffff;border:1px solid rgba(146,170,255,.24)}
.wf-st-btn.is-sec:hover:not(:disabled){background:#2d3a63;border-color:rgba(101,220,255,.4)}
.wf-st-btn.is-primary{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-st-btn.is-primary:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wf-st-btn.is-danger{background:#ff3b56;color:#ffffff}
.wf-st-btn.is-danger:hover:not(:disabled){background:#ff556d}

dialog.wf-studio.wf-gf-dialog{width:min(560px,calc(100vw - 40px));height:fit-content;max-height:88vh;overflow-y:auto}
.wf-gf-sources{display:flex;align-items:center;gap:8px;padding:0 26px 12px;flex-wrap:wrap}
.wf-gf-src-lbl{font-size:10.5px;font-weight:800;letter-spacing:.6px;color:var(--wayfinder-accent-soft)}
.wf-gf-src-pill{background:var(--wayfinder-elev);border:1px solid var(--wayfinder-border);color:#cfd9f5;border-radius:999px;padding:4px 11px;font-size:11.5px;font-weight:600}
.wf-gf-src-pill.is-ready{border-color:rgba(101,220,255,.42);color:var(--wayfinder-accent-hi);background:rgba(71,127,255,.20)}
.wf-gf-search-row{display:flex;align-items:center;gap:8px;padding:0 26px 10px}
.wf-gf-search{flex:1;background:var(--wayfinder-surface);border:1px solid rgba(146,170,255,.20);border-radius:10px;padding:9px 14px;color:var(--wayfinder-text);font:inherit;font-size:13px;color-scheme:dark}
.wf-gf-search:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-gf-meta-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 26px 12px;font-size:12px;color:var(--wayfinder-sub);border-top:1px solid var(--wayfinder-border);border-bottom:1px solid var(--wayfinder-border);margin-bottom:14px;flex-wrap:wrap}
.wf-gf-legend{display:flex;align-items:center;gap:14px}
.wf-gf-leg-item{display:inline-flex;align-items:center;gap:6px}
.wf-gf-dot{display:inline-block;width:7px;height:7px;border-radius:50%}
.wf-gf-dot.is-green{background:var(--wayfinder-accent)}
.wf-gf-dot.is-red{background:#ff6b7a}
.wf-gf-box{margin:0 26px 14px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;display:flex;flex-direction:column;overflow:hidden;min-height:220px;max-height:320px}
.wf-gf-cloud{flex:1;overflow-y:auto;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px}
.wf-gf-pill{display:inline-flex;align-items:center;gap:7px;background:var(--wayfinder-elev);border:1px solid var(--wayfinder-border);color:#dbe5ff;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.wf-gf-pill:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-gf-pill b{background:rgba(146,170,255,.16);color:#b8c6e8;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.wf-gf-pill.is-inc{background:rgba(71,127,255,.26);border-color:var(--wayfinder-accent);color:#ffffff}
.wf-gf-pill.is-inc b{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-gf-pill.is-exc{background:rgba(255,75,75,.18);border-color:#ff6b7a;color:#ffd0d6;text-decoration:line-through}
.wf-gf-pill.is-exc b{background:rgba(255,75,75,.35);color:#ffffff}
.wf-gf-box-foot{display:flex;align-items:center;justify-content:center;gap:24px;padding:10px 14px;border-top:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);font-size:12.5px;color:#cfd9f5;font-variant-numeric:tabular-nums}
.wf-gf-ctrl-card{margin:0 26px 16px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:14px 16px;display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center}
.wf-gf-sort-col{display:flex;flex-direction:column;gap:8px;padding-right:16px;border-right:1px solid var(--wayfinder-border)}
.wf-gf-sort-lbl{font-size:12.5px;font-weight:600;color:#b8c6e8}
.wf-gf-toggle-col{display:flex;flex-direction:column;gap:10px}
.wf-gf-foot{padding:0 26px 22px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.wf-gf-foot .wf-st-btn{text-transform:none;font-size:13px;padding:11px 14px;border-radius:10px}

.wf-sw-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:#d0dbff;cursor:pointer}
.wf-sw{position:relative;display:inline-flex;width:36px;height:20px;flex:none;cursor:pointer}
.wf-sw input{opacity:0;width:0;height:0;position:absolute}
.wf-sw-track{position:absolute;inset:0;background:#2b3556;border-radius:999px;transition:background .15s}
.wf-sw-track::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#f4f7ff;transition:transform .15s}
.wf-sw input:checked+.wf-sw-track{background:var(--wayfinder-accent-blue)}
.wf-sw input:checked+.wf-sw-track::after{transform:translateX(16px);background:#ffffff}
.wf-sw input:disabled+.wf-sw-track{opacity:.4;cursor:not-allowed}

.wf-seg{display:inline-flex;align-items:center;background:var(--wayfinder-bg);border:1px solid var(--wayfinder-border);border-radius:7px;overflow:hidden}
.wf-seg button{border:0;background:transparent;color:var(--wayfinder-sub);padding:6px 10px;font:inherit;font-size:10.5px;font-weight:800;letter-spacing:.3px;cursor:pointer;border-right:1px solid rgba(146,170,255,.12);transition:background .12s,color .12s;white-space:nowrap}
.wf-seg button:last-child{border-right:0}
.wf-seg button:hover:not(:disabled){color:#ffffff;background:rgba(146,170,255,.08)}
.wf-seg button.is-on{background:rgba(71,127,255,.32);color:var(--wayfinder-accent-hi)}
.wf-seg button:disabled{opacity:.38;cursor:not-allowed}

dialog.wf-studio.wf-cf-dialog{width:min(1180px,calc(100vw - 40px));height:min(88vh,860px)}
dialog.wf-studio.wf-vf-dialog{width:min(850px,calc(100vw - 40px));height:min(92vh,780px)}
.wf-cf-nav{display:flex;align-items:center;gap:22px;padding:0 26px;border-bottom:1px solid var(--wayfinder-border);margin-bottom:14px;flex:none}
.wf-cf-tab{border:0;background:transparent;color:var(--wayfinder-sub);padding:8px 2px 11px;font:inherit;font-size:12px;font-weight:800;letter-spacing:.6px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .12s,border-color .12s}
.wf-cf-tab:hover{color:#ffffff}
.wf-cf-tab.is-active{color:var(--wayfinder-accent-hi);border-bottom-color:var(--wayfinder-accent)}
.wf-cf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;flex:1;min-height:0}
.wf-cf-col{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;overflow-y:auto}
.wf-cf-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wf-cf-card-head strong{font-size:13.5px;font-weight:800;color:var(--wayfinder-text)}
.wf-cf-section{display:flex;flex-direction:column;gap:9px}
.wf-cf-section.is-dim,.wf-cf-slider-block.is-dim{opacity:.42}
.wf-cf-line{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:#cfd9f5}
.wf-cf-radios{display:flex;align-items:center;gap:12px}
.wf-cf-radios label{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#d0dbff;cursor:pointer}
.wf-cf-radios input{accent-color:var(--wayfinder-accent)}
.wf-cf-inline-togs{display:inline-flex;align-items:center;gap:7px}
.wf-cf-inline-togs small{font-size:11.5px;color:var(--wayfinder-sub)}
.wf-cf-sublbl{font-size:10.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--wayfinder-accent-soft);margin-top:2px}
.wf-cf-mt{margin-top:12px;padding-top:12px;border-top:1px solid var(--wayfinder-border)}
.wf-cf-mt-sm{margin-top:8px}
.wf-cf-mt-auto{margin-top:auto;padding-top:12px;border-top:1px solid var(--wayfinder-border)}
.wf-cf-reset{width:26px;height:26px;border-radius:50%;border:0;background:transparent;color:var(--wayfinder-sub);font-size:14px;cursor:pointer;display:grid;place-items:center}
.wf-cf-reset:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-cf-pill{border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:#b8c6e8;border-radius:999px;padding:6px 13px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:background .12s,color .12s,border-color .12s}
.wf-cf-pill.is-on{background:var(--wayfinder-accent);border-color:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-cf-slider-block{display:flex;flex-direction:column;gap:6px}
.wf-cf-slider-top,.wf-cf-date-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#cfd9f5}
.wf-cf-slider-lbl{font-size:12px;color:#cfd9f5;white-space:nowrap}
.wf-cf-slider-boxes{display:inline-flex;align-items:center;gap:6px}
.wf-cf-valbox{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.20);border-radius:6px;padding:3px 7px;font:inherit;font-size:11.5px;color:#eef3ff;font-variant-numeric:tabular-nums;width:72px;text-align:center;color-scheme:dark;transition:border-color .12s,background .12s}
.wf-cf-valbox:focus{outline:none;border-color:var(--wayfinder-accent);background:#18213a}
.wf-cf-valbox:disabled{opacity:.5;cursor:not-allowed}
.wf-cf-dash{color:#5e6c91}
.wf-cf-date{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.20);border-radius:6px;padding:3px 6px;color:#eef3ff;font:inherit;font-size:11px;color-scheme:dark;width:112px}
.wf-cf-date:focus{outline:1px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-dual-wrap{position:relative;height:20px;display:flex;align-items:center}
.wf-dual-rail{position:absolute;left:0;right:0;height:4px;border-radius:999px;background:#263052}
.wf-dual-fill{position:absolute;height:4px;border-radius:999px;background:var(--wayfinder-aurora)}
.wf-dual-in{position:absolute;left:0;width:100%;margin:0;background:transparent;appearance:none;-webkit-appearance:none;pointer-events:none;height:20px}
.wf-dual-in::-webkit-slider-thumb{pointer-events:auto;-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#ffffff;border:2px solid var(--wayfinder-accent);cursor:pointer;box-shadow:0 1px 5px rgba(0,0,0,.65)}
.wf-dual-in::-moz-range-thumb{pointer-events:auto;width:14px;height:14px;border-radius:50%;background:#ffffff;border:2px solid var(--wayfinder-accent);cursor:pointer}
.wf-cf-collapse{border:0;background:transparent;color:var(--wayfinder-text);font:inherit;font-size:13px;font-weight:800;cursor:pointer;padding:2px 0}
.wf-cf-keygrid{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-top:4px}
.wf-cf-keypill{border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:#cfd9f5;border-radius:7px;padding:5px 0;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}
.wf-cf-keypill.is-on{background:var(--wayfinder-accent);border-color:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-cf-active{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 16px;flex:none}
.wf-cf-active-title{font-size:12.5px;font-weight:800;color:var(--wayfinder-text);margin-bottom:6px}
.wf-cf-active-empty{font-size:12px;font-style:italic;color:var(--wayfinder-sub)}
.wf-cf-foot{padding:14px 26px 18px;border-top:1px solid var(--wayfinder-border);background:rgba(14,18,32,.92);display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;flex:none}
.wf-cf-sort{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;color:#b8c6e8}
.wf-cf-dir-btn{width:32px;height:32px;border-radius:8px;border:1px solid rgba(146,170,255,.20);background:var(--wayfinder-elev);color:var(--wayfinder-text);font:inherit;font-size:14px;cursor:pointer;display:grid;place-items:center}
.wf-cf-dir-btn:hover{background:var(--wayfinder-hover);border-color:var(--wayfinder-accent)}
.wf-cf-summary{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wf-cf-summary b.is-green{color:var(--wayfinder-accent);font-size:13.5px}
.wf-cf-sep{color:#3c4970;margin:0 6px}

.wf-vf-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;flex:none}
.wf-vf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.wf-vf-card{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:100px;text-align:left;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 14px;color:var(--wayfinder-text);font:inherit;cursor:pointer;transition:background .12s,border-color .12s}
.wf-vf-card:hover:not(:disabled){background:var(--wayfinder-elev);border-color:rgba(101,220,255,.35)}
.wf-vf-card:disabled{opacity:.35;cursor:not-allowed}
.wf-vf-card.is-on{background:rgba(71,127,255,.22);border-color:var(--wayfinder-accent)}
.wf-vf-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.wf-vf-card-top strong{font-size:13.5px;color:var(--wayfinder-text)}
.wf-vf-cnt{position:absolute;top:10px;right:10px;background:rgba(146,170,255,.16);color:#cfd9f5;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.wf-vf-card.is-on .wf-vf-cnt{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-vf-card small{font-size:11.5px;color:var(--wayfinder-sub)}
.wf-vf-mixer{display:flex;flex-direction:column;gap:8px}
.wf-vf-mix-row{display:grid;grid-template-columns:200px 1fr 48px;align-items:center;gap:14px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 14px}
.wf-vf-mix-info{display:grid;grid-template-columns:28px 1fr;column-gap:10px}
.wf-vf-mix-info img{width:24px;height:24px;grid-row:span 2;align-self:center}
.wf-vf-mix-info strong{font-size:13px;color:var(--wayfinder-text)}
.wf-vf-mix-info small{font-size:11.5px;color:var(--wayfinder-sub)}
.wf-slider{width:100%;accent-color:var(--wayfinder-accent);cursor:pointer}
.wf-vf-mix-pct{text-align:right;font-size:13px;font-weight:800;color:var(--wayfinder-accent);font-variant-numeric:tabular-nums}

.wf-art-play{border:0;padding:0;position:relative;cursor:pointer;background:none}
.wf-art-play span{position:absolute;inset:0;display:grid;place-items:center;background:rgba(7,11,20,.65);border-radius:6px;color:var(--wayfinder-accent-hi);opacity:0;transition:opacity .12s}
.wf-art-play:hover span,.wf-art-play:focus-visible span{opacity:1}
.wf-vibe-strict{display:flex;gap:10px}
.wf-vibe-strict button{flex:1;padding:10px;border-radius:8px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-surface);color:var(--wayfinder-sub);font:inherit;font-weight:700;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.wf-vibe-strict button:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-vibe-strict .is-on{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);border-color:var(--wayfinder-accent)}
.wf-studio .wf-st-row{content-visibility:auto;contain-intrinsic-size:auto 57px}
.wf-studio [hidden]{display:none!important}
.wf-studio .wf-st-pane-table{flex:1}
.wf-studio .wf-st-group{flex:none}
.wf-vibe-layout{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:24px}
.wf-vf-dialog .wf-st-actions .wf-st-btn{padding:10px 14px;font-size:12px;text-transform:none}
.wf-vf-dialog .wf-cf-sort select{max-width:135px}
.wf-vibe-icon{width:32px;height:32px;object-fit:contain}
.wf-vibe-info{padding:24px;border-left:1px solid var(--wayfinder-border);background:var(--wayfinder-surface);border-radius:12px;font-size:13.5px;line-height:1.5;color:var(--wayfinder-sub)}
.wf-vibe-info h3{color:var(--wayfinder-text);margin:14px 0 8px}
.wf-vibe-info strong{color:var(--wayfinder-accent)}
.wf-st-track .wf-st-meta{flex:1}
.wf-studio.wf-removal{width:min(620px,94vw);height:auto;max-height:78vh}
.wf-studio.wf-removal .wf-st-track{flex:none;padding:8px;border-top:1px solid var(--wayfinder-border)}

@media(max-width:960px){
  .wf-cf-grid{grid-template-columns:1fr}
  .wf-gf-ctrl-card{grid-template-columns:1fr}
  .wf-gf-sort-col{padding-right:0;border-right:0;padding-bottom:12px;border-bottom:1px solid var(--wayfinder-border)}
}
@media(max-width:860px){
  .wf-st-split{grid-template-columns:1fr;overflow-y:auto}
  .wf-st-pane{overflow:visible}
  .wf-st-hide-sm{display:none}
  .wf-studio .cols-dedupe{grid-template-columns:24px minmax(0,1fr) 140px 58px 78px}
}
@media(max-width:760px){
  .wf-vibe-layout{grid-template-columns:1fr}
  .wf-vibe-info{border:0;padding:12px}
  .wf-vf-grid{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
  .wf-studio .cols-track{grid-template-columns:24px minmax(120px,1fr) 90px 38px 45px}
  .wf-st-foot,.wf-st-toolbar,.wf-st-head{padding:10px 14px}
}
`;
export function injectStyles(doc = document) {
  const style = doc.createElement("style");
  style.textContent = UI_CSS;
  doc.head?.append(style);
  return style;
}
