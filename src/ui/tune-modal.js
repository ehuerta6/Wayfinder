import { element } from "./dom.js";

export function createTuneModal(WayfinderTransitions) {
return function tune(rows,stats,api,uri,onSave) {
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
};
}
