"""스토리 설계판 탭 (쪽지 이동·조합·편집)

화면 낱말은 「쪽지」·「칸」·「판」을 쓴다. build.py 가 문서 전체에서 「카드」「설계서」를 다른 말로 바꾸므로
그 두 낱말은 이 파일의 화면 글에 쓰지 않는다.

저장: /api/board 한 덩어리 {v, ts, cur, seeded:{판id:들여온 시각}, boards:{id:{id,name,ts,del,lanes:[{id,name}]}}, notes:{id:{id,b,lane,ord,title,text,kind,src,ts,del}}}
여러 기기에서 고쳐도 잃지 않게, 저장 직전에 서버 것을 받아 쪽지·판마다 더 새 것(ts)을 고른다. 지운 것은 del 표시로 남는다.
"""

BOARD_TAB = ("board", "스토리 설계판")

BOARD_CSS = r"""
/* 스토리 설계판 */
#pane-board .sb-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#fff;border:1px solid #cfd6de;border-radius:8px;padding:8px 10px;margin:10px 0}
#pane-board .sb-bar select,#pane-board .sb-bar input[type=text]{font-family:inherit;font-size:13px;padding:4px 6px}
#pane-board .sb-bar button,#pane-board .sb-lane-h button,#pane-board .sb-note .sb-btns button{font-family:inherit;font-size:12.5px;padding:3px 8px;border:1px solid #9aa7b5;border-radius:5px;background:#f7f9fb;cursor:pointer}
#pane-board .sb-bar button.pri{background:#25405f;color:#fff;border-color:#25405f}
#pane-board .sb-stat{font-size:12px;color:#1d6b3a;margin-left:auto}
#pane-board .sb-kinds label{font-size:12.5px;margin-right:6px;white-space:nowrap}
#pane-board .sb-lanes{display:flex;gap:12px;align-items:flex-start;overflow-x:auto;padding:4px 2px 16px}
#pane-board .sb-lane{flex:0 0 300px;background:#e9edf1;border-radius:8px;padding:8px;min-height:80px}
#pane-board .sb-lane.drop{outline:3px dashed #2b6cb0}
#pane-board .sb-lane-h{display:flex;gap:4px;align-items:center;margin-bottom:6px}
#pane-board .sb-lane-h b{flex:1;font-size:14px;color:#25405f}
#pane-board .sb-lane-h .n{font-size:11.5px;color:#777}
#pane-board .sb-note{background:#fff;border:1px solid #c9ced4;border-left:6px solid #999;border-radius:6px;padding:7px 9px;margin:0 0 8px;font-size:13.5px;line-height:1.55;cursor:grab}
#pane-board .sb-note.k-orig{border-left-color:#2b6cb0;background:#eef5fd}
#pane-board .sb-note.k-adapt{border-left-color:#d4a72c;background:#fff8e1}
#pane-board .sb-note.k-ai{border-left-color:#7b4fc0;background:#f5f0fd}
#pane-board .sb-note.k-me{border-left-color:#2f8f4e;background:#eefaf1}
#pane-board .sb-note.k-review{border-left-color:#666;background:#fafafa}
#pane-board .sb-note.sel{outline:3px solid #f0a35e}
#pane-board .sb-note.dragging{opacity:.4}
#pane-board .sb-note .t{font-weight:700;margin-bottom:2px}
#pane-board .sb-note .x{white-space:pre-wrap;word-break:break-word}
#pane-board .sb-note .m{font-size:11.5px;color:#666;margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#pane-board .sb-note .sb-btns{display:none;gap:4px;flex-wrap:wrap;margin-top:6px}
#pane-board .sb-note.open .sb-btns{display:flex}
#pane-board .sb-note .x.cut{max-height:9.5em;overflow:hidden;position:relative}
#pane-board .sb-note.open .x.cut{max-height:none}
#pane-board .sb-edit input,#pane-board .sb-edit textarea,#pane-board .sb-edit select{width:100%;box-sizing:border-box;font-family:inherit;font-size:13.5px;margin:2px 0;padding:4px 6px}
#pane-board .sb-edit textarea{min-height:140px}
#pane-board .sb-empty{font-size:12.5px;color:#888;padding:10px 4px}
#pane-board .sb-gone{margin-top:14px;font-size:13px}
@media (max-width:700px){
  #pane-board .sb-lanes{flex-direction:column}
  #pane-board .sb-lane{flex:1 1 auto;width:100%;box-sizing:border-box}
}
"""

BOARD_PANE = r"""
<div class="pane" id="pane-board">
<h2>🧩 스토리 설계판 — 작업 중인 것 (확정 아님)</h2>
<p class="note">회의에서 나온 발상, 원작 사실, 각색 설정을 <b>쪽지</b>로 놓고, 칸 사이로 옮기거나 골라 합쳐 보는 곳입니다. 여기 있는 것은 모두 작업 중인 것이며 확정 설정이 아닙니다.
쪽지를 누르면 고치기·옮기기·지우기가 나옵니다. 컴퓨터에서는 끌어서 옮길 수 있습니다. 쪽지 왼쪽의 □를 눌러 여러 개를 고른 뒤 「고른 것 합치기」를 누르면, 그 내용을 모은 새 쪽지가 생깁니다(원래 쪽지는 그대로).
저장은 저절로 되고, 다른 기기에서도 같은 판이 보입니다. 저장한 판은 Claude Code 세션에서도 읽을 수 있습니다.</p>
<div class="sb-bar">
  <select id="sbBoard" onchange="sbSwitch(this.value)" title="판 고르기"></select>
  <button onclick="sbBoardNew()">＋ 새 판</button>
  <button onclick="sbBoardRename()">판 이름</button>
  <button onclick="sbBoardDel()">판 지우기</button>
  <button class="pri" onclick="sbNoteNew()">＋ 새 쪽지</button>
  <button onclick="sbLaneNew()">＋ 새 칸</button>
  <button id="sbMergeBtn" onclick="sbMerge()" disabled>고른 것 합치기</button>
  <input type="text" id="sbFind" placeholder="찾기" oninput="sbRender()" style="width:120px">
  <span class="sb-kinds" id="sbKinds"></span>
  <span class="sb-stat" id="sbStat"></span>
</div>
<div id="sbLanes" class="sb-lanes"></div>
<div id="sbGone" class="sb-gone"></div>
</div>
"""

BOARD_JS = r"""
/* ── 스토리 설계판 ── */
var SB_KEY='wt_board', SB=null, SB_SEL={}, SB_OPEN='', SB_EDIT='', SB_TIMER=null, SB_DIRTY=false, SB_BUSY=false;
var SB_KINDS=[['orig','원작 사실'],['adapt','각색 설정'],['ai','AI 제안'],['me','작가'],['review','AI 검수']];
var SB_SHOW={orig:1,adapt:1,ai:1,me:1,review:1};
function sbId(p){ return p+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function sbEmpty(){ var b=sbId('b'); var o={v:1,ts:0,cur:b,boards:{},notes:{}}; o.boards[b]={id:b,name:'첫 판',ts:Date.now(),lanes:[{id:sbId('l'),name:'모아 둔 것'},{id:sbId('l'),name:'조합해 보기'}]}; return o; }
function sbNorm(d){ if(!d||typeof d!=='object'||!d.boards||!d.notes) return null; return d; }
function sbLocal(){ try{ return sbNorm(JSON.parse(localStorage.getItem(SB_KEY)||'null')); }catch(e){ return null; } }
function sbKeep(){ try{ localStorage.setItem(SB_KEY,JSON.stringify(SB)); }catch(e){} }
function sbStat(t,bad){ var el=document.getElementById('sbStat'); if(el){ el.textContent=t; el.style.color=bad?'#b03030':'#1d6b3a'; } }
// 두 판본을 합친다: 쪽지·판마다 ts 가 더 큰 쪽(지운 표시 포함)
function sbMergeData(a,b){
  if(!a) return b; if(!b) return a;
  var o={v:1,ts:Math.max(a.ts||0,b.ts||0),cur:a.cur||b.cur,boards:{},notes:{},seeded:{}};
  [a,b].forEach(function(x){ Object.keys(x.seeded||{}).forEach(function(i){ o.seeded[i]=Math.max(o.seeded[i]||0,x.seeded[i]); }); });
  ['boards','notes'].forEach(function(k){ var ks={}; Object.keys(a[k]||{}).forEach(function(i){ks[i]=1;}); Object.keys(b[k]||{}).forEach(function(i){ks[i]=1;});
    Object.keys(ks).forEach(function(i){ var x=(a[k]||{})[i], y=(b[k]||{})[i]; o[k][i]=(!x)?y:(!y)?x:((y.ts||0)>(x.ts||0)?y:x); }); });
  return o;
}
function sbBoards(){ return Object.keys(SB.boards).map(function(k){return SB.boards[k];}).filter(function(b){return !b.del;}); }
function sbCur(){ var b=SB.boards[SB.cur]; if(!b||b.del){ var l=sbBoards(); if(!l.length){ var e=sbEmpty(); var id=e.cur; SB.boards[id]=e.boards[id]; SB.cur=id; } else SB.cur=l[0].id; } return SB.boards[SB.cur]; }
function sbNotesIn(bid,lid){ return Object.keys(SB.notes).map(function(k){return SB.notes[k];}).filter(function(n){ return !n.del&&n.b===bid&&n.lane===lid; }).sort(function(x,y){ return (x.ord||0)-(y.ord||0); }); }
function sbTouchBoard(b){ b.ts=Date.now(); }
function sbChanged(){ SB.ts=Date.now(); sbKeep(); SB_DIRTY=true; sbStat('저장 중…'); clearTimeout(SB_TIMER); SB_TIMER=setTimeout(sbSave,700); sbRender(); }
function sbSave(){
  if(SB_BUSY){ clearTimeout(SB_TIMER); SB_TIMER=setTimeout(sbSave,500); return; }
  if(!SRV){ SB_DIRTY=false; sbStat('이 기기에만 저장'); return; }
  SB_BUSY=true;
  fetch('/api/board',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    SB=sbMergeData(SB,sbNorm(d)); sbKeep();
    return fetch('/api/board',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(SB)});
  }).then(function(r){ if(!r.ok) throw 0; SB_DIRTY=false; sbStat('저장됨 '+memoDate(Date.now())); })
  .catch(function(){ sbStat('저장 못 함 — 이 기기에는 남아 있습니다. 다시 고치면 또 저장합니다',true); })
  .then(function(){ SB_BUSY=false; sbRender(); });
}
function sbPull(){
  if(!SRV||SB_DIRTY||SB_BUSY||SB_EDIT) return;
  fetch('/api/board',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    var s=sbNorm(d); if(!s) return; var m=sbMergeData(SB,s); if(JSON.stringify(m)!==JSON.stringify(SB)){ m.cur=SB.cur; SB=m; sbKeep(); sbRender(); } }).catch(function(){});
}
function sbInit(){
  var loc=sbLocal();
  if(!SRV){ SB=loc||sbEmpty(); sbRender(); sbStat('이 기기에만 저장'); return; }
  fetch('/api/board',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    var s=sbNorm(d); SB=sbMergeData(loc,s)||sbEmpty(); if(loc&&s&&loc.cur) SB.cur=loc.cur; sbKeep(); sbRender(); sbStat('');
    if(loc&&(!s||(loc.ts||0)>(s.ts||0))){ SB_DIRTY=true; sbSave(); }   // 이 기기에만 있던 것이 더 새것이면 올린다
    sbSeed();
  }).catch(function(){ SB=loc||sbEmpty(); sbRender(); sbStat('서버와 연결 안 됨 — 이 기기 사본',true); });
  setInterval(sbPull,20000);
}
// Claude가 준비해 둔 판(seed/boards.json)을 처음 한 번만 들여온다. 지운 뒤에는 다시 넣지 않는다.
function sbSeed(){
  fetch('../seed/boards.json',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    var added=0; SB.seeded=SB.seeded||{};
    (d.boards||[]).forEach(function(x){ if(SB.seeded[x.id]||SB.boards[x.id]) return;
      SB.boards[x.id]={id:x.id,name:x.name,ts:x.ts||Date.now(),lanes:x.lanes};
      (x.notes||[]).forEach(function(n){ if(!SB.notes[n.id]) SB.notes[n.id]=n; });
      SB.seeded[x.id]=Date.now(); added++; });
    if(added){ sbChanged(); sbStat('Claude가 준비한 판 '+added+'개를 들여왔습니다 — 위 판 고르기에서 보세요'); }
  }).catch(function(){});
}
function sbBoardDel(){ var b=sbCur(); if(sbBoards().length<2){ alert('판이 하나뿐이면 지울 수 없습니다.'); return; }
  if(!confirm('「'+b.name+'」 판을 지울까요? 안의 쪽지도 함께 숨겨집니다(저장소의 이전 판 기록에는 남습니다).')) return;
  b.del=1; sbTouchBoard(b); var l=sbBoards(); SB.cur=l[0].id; SB_SEL={}; SB_OPEN=''; sbChanged(); }
function sbKindName(k){ for(var i=0;i<SB_KINDS.length;i++) if(SB_KINDS[i][0]===k) return SB_KINDS[i][1]; return '작가'; }
function sbRender(){
  if(!SB) return;
  var b=sbCur(), sel=document.getElementById('sbBoard');
  if(sel){ sel.innerHTML=sbBoards().map(function(x){ return '<option value="'+x.id+'"'+(x.id===b.id?' selected':'')+'>'+memoEsc(x.name)+'</option>'; }).join(''); }
  var kd=document.getElementById('sbKinds');
  if(kd&&!kd.childNodes.length){ kd.innerHTML=SB_KINDS.map(function(k){ return '<label><input type="checkbox" checked onchange="SB_SHOW[\''+k[0]+'\']=this.checked?1:0;sbRender()"> '+k[1]+'</label>'; }).join(''); }
  var f=((document.getElementById('sbFind')||{}).value||'').trim().toLowerCase();
  var box=document.getElementById('sbLanes'); if(!box) return;
  var lanes=b.lanes||[], html='';
  lanes.forEach(function(l,li){
    var ns=sbNotesIn(b.id,l.id), shown=ns.filter(function(n){ return SB_SHOW[n.kind||'me']&&(!f||((n.title||'')+' '+(n.text||'')+' '+(n.src||'')).toLowerCase().indexOf(f)>=0); });
    html+='<div class="sb-lane" data-lane="'+l.id+'" ondragover="sbOver(event,this)" ondragleave="this.classList.remove(\'drop\')" ondrop="sbDrop(event,\''+l.id+'\')">';
    html+='<div class="sb-lane-h"><b>'+memoEsc(l.name)+'</b><span class="n">'+ns.length+'</span>'
      +(li>0?'<button title="칸을 왼쪽으로" onclick="sbLaneMove(\''+l.id+'\',-1)">◀</button>':'')
      +(li<lanes.length-1?'<button title="칸을 오른쪽으로" onclick="sbLaneMove(\''+l.id+'\',1)">▶</button>':'')
      +'<button onclick="sbLaneRename(\''+l.id+'\')">이름</button><button onclick="sbLaneDel(\''+l.id+'\')" title="칸 지우기(쪽지는 첫 칸으로)">✕</button></div>';
    shown.forEach(function(n){ html+=(SB_EDIT===n.id)?sbEditHtml(n,lanes):sbNoteHtml(n,lanes); });
    if(!shown.length) html+='<div class="sb-empty">'+(ns.length?'찾기·종류에 맞는 쪽지 없음':'빈 칸 — 여기로 쪽지를 옮겨 오세요')+'</div>';
    html+='<button style="width:100%;margin-top:2px" onclick="sbNoteNew(\''+l.id+'\')">＋ 이 칸에 쪽지</button></div>';
  });
  box.innerHTML=html;
  var nsel=Object.keys(SB_SEL).filter(function(k){ return SB_SEL[k]&&SB.notes[k]&&!SB.notes[k].del; }).length;
  var mb=document.getElementById('sbMergeBtn'); if(mb){ mb.disabled=nsel<2; mb.textContent='고른 것 합치기'+(nsel?' ('+nsel+')':''); }
  var gone=Object.keys(SB.notes).map(function(k){return SB.notes[k];}).filter(function(n){ return n.del&&n.b===b.id&&n.title!==undefined; }).sort(function(x,y){return (y.ts||0)-(x.ts||0);}).slice(0,30);
  var g=document.getElementById('sbGone');
  if(g) g.innerHTML=gone.length?('<details><summary>지운 쪽지 '+gone.length+'개 (되살릴 수 있음)</summary>'+gone.map(function(n){ return '<div style="margin:4px 0">· '+memoEsc(n.title||(n.text||'').slice(0,40))+' <button onclick="sbRestore(\''+n.id+'\')">되살리기</button></div>'; }).join('')+'</details>'):'';
}
function sbNoteHtml(n,lanes){
  var long=(n.text||'').length>220;
  return '<div class="sb-note k-'+(n.kind||'me')+(SB_OPEN===n.id?' open':'')+(SB_SEL[n.id]?' sel':'')+'" draggable="true" data-id="'+n.id+'" ondragstart="sbDragStart(event,\''+n.id+'\')" ondragend="this.classList.remove(\'dragging\')" ondragover="sbOver(event,this)" ondrop="sbDrop(event,null,\''+n.id+'\')" onclick="sbToggle(event,\''+n.id+'\')">'
    +'<div class="t"><span onclick="sbSelect(event,\''+n.id+'\')" title="합치려고 고르기" style="cursor:pointer">'+(SB_SEL[n.id]?'☑':'☐')+'</span> '+memoEsc(n.title||'(제목 없음)')+'</div>'
    +(n.text?'<div class="x'+(long?' cut':'')+'">'+memoEsc(n.text)+'</div>':'')
    +'<div class="m"><span>'+sbKindName(n.kind)+'</span>'+(n.src?'<span>· '+memoEsc(n.src)+'</span>':'')+(long&&SB_OPEN!==n.id?'<span>· 눌러서 펼치기</span>':'')+'</div>'
    +'<div class="sb-btns" onclick="event.stopPropagation()"><button onclick="sbEdit(\''+n.id+'\')">고치기</button>'
    +'<select onchange="sbMoveTo(\''+n.id+'\',this.value)"><option value="">옮기기…</option>'+lanes.map(function(l){ return l.id===n.lane?'':'<option value="'+l.id+'">→ '+memoEsc(l.name)+'</option>'; }).join('')+'</select>'
    +'<button onclick="sbStep(\''+n.id+'\',-1)" title="위로">↑</button><button onclick="sbStep(\''+n.id+'\',1)" title="아래로">↓</button>'
    +'<button onclick="sbCopy(\''+n.id+'\')">복제</button><button onclick="sbDel(\''+n.id+'\')">지우기</button></div></div>';
}
function sbEditHtml(n,lanes){
  return '<div class="sb-note k-'+(n.kind||'me')+' sb-edit" data-id="'+n.id+'">'
    +'<input type="text" id="sbEtT" placeholder="제목" value="'+memoEsc(n.title||'')+'">'
    +'<textarea id="sbEtX" placeholder="내용">'+memoEsc(n.text||'')+'</textarea>'
    +'<select id="sbEtK">'+SB_KINDS.map(function(k){ return '<option value="'+k[0]+'"'+((n.kind||'me')===k[0]?' selected':'')+'>'+k[1]+'</option>'; }).join('')+'</select>'
    +'<input type="text" id="sbEtS" placeholder="출처·근거 (예: 원작 42화, 발상 A1)" value="'+memoEsc(n.src||'')+'">'
    +'<div style="display:flex;gap:6px;margin-top:4px"><button class="pbtn" onclick="sbEditSave(\''+n.id+'\')">저장 (Ctrl+Enter)</button><button class="pbtn" onclick="sbEditCancel(\''+n.id+'\')">취소</button></div></div>';
}
function sbToggle(e,id){ if(SB_EDIT) return; SB_OPEN=(SB_OPEN===id)?'':id; sbRender(); }
function sbSelect(e,id){ e.stopPropagation(); SB_SEL[id]=!SB_SEL[id]; sbRender(); }
function sbNextOrd(bid,lid){ var ns=sbNotesIn(bid,lid); return ns.length?((ns[ns.length-1].ord||0)+1):1; }
function sbNoteNew(lid){ var b=sbCur(); lid=lid||(b.lanes[0]&&b.lanes[0].id); if(!lid){ sbLaneNew(); return; }
  var id=sbId('n'); SB.notes[id]={id:id,b:b.id,lane:lid,ord:sbNextOrd(b.id,lid),title:'',text:'',kind:'me',src:'',ts:Date.now(),fresh:1};
  SB_EDIT=id; SB_OPEN=id; sbRender(); setTimeout(function(){ var t=document.getElementById('sbEtT'); if(t){ t.focus(); t.scrollIntoView({block:'center'}); } },30); }
function sbEdit(id){ SB_EDIT=id; sbRender(); setTimeout(function(){ var t=document.getElementById('sbEtX'); if(t) t.focus(); },30); }
function sbEditSave(id){ var n=SB.notes[id]; if(!n) return;
  n.title=(document.getElementById('sbEtT').value||'').trim(); n.text=(document.getElementById('sbEtX').value||'').replace(/\s+$/,'');
  n.kind=document.getElementById('sbEtK').value; n.src=(document.getElementById('sbEtS').value||'').trim(); delete n.fresh;
  if(!n.title&&!n.text){ delete SB.notes[id]; SB_EDIT=''; sbRender(); return; }
  n.ts=Date.now(); SB_EDIT=''; sbChanged(); }
function sbEditCancel(id){ var n=SB.notes[id]; if(n&&n.fresh) delete SB.notes[id]; SB_EDIT=''; sbRender(); }
function sbDel(id){ var n=SB.notes[id]; if(!n) return; n.del=1; n.ts=Date.now(); delete SB_SEL[id]; sbChanged(); }
function sbRestore(id){ var n=SB.notes[id]; if(!n) return; delete n.del; var b=SB.boards[n.b]; if(b&&!(b.lanes||[]).some(function(l){return l.id===n.lane;})) n.lane=b.lanes[0].id; n.ord=sbNextOrd(n.b,n.lane); n.ts=Date.now(); sbChanged(); }
function sbCopy(id){ var n=SB.notes[id]; if(!n) return; var c=JSON.parse(JSON.stringify(n)); c.id=sbId('n'); c.ord=(n.ord||0)+0.5; c.ts=Date.now(); c.title=(n.title||'')+' (복제)'; SB.notes[c.id]=c; sbRenumber(n.b,n.lane); sbChanged(); }
function sbRenumber(bid,lid){ sbNotesIn(bid,lid).forEach(function(n,i){ if(n.ord!==i+1){ n.ord=i+1; n.ts=Date.now(); } }); }
function sbMoveTo(id,lid,beforeId){ var n=SB.notes[id]; if(!n||!lid) return; var from=n.lane; n.lane=lid;
  if(beforeId&&SB.notes[beforeId]){ n.ord=(SB.notes[beforeId].ord||0)-0.5; } else n.ord=sbNextOrd(n.b,lid)+1;
  n.ts=Date.now(); sbRenumber(n.b,lid); if(from!==lid) sbRenumber(n.b,from); sbChanged(); }
function sbStep(id,d){ var n=SB.notes[id]; if(!n) return; var ns=sbNotesIn(n.b,n.lane), i=ns.indexOf(n), j=i+d; if(j<0||j>=ns.length) return;
  var o=ns[j], t=n.ord; n.ord=o.ord; o.ord=t; n.ts=o.ts=Date.now(); sbChanged(); }
var SB_DRAG='';
function sbDragStart(e,id){ SB_DRAG=id; try{ e.dataTransfer.setData('text/plain',id); e.dataTransfer.effectAllowed='move'; }catch(x){} e.currentTarget.classList.add('dragging'); }
function sbOver(e,el){ if(!SB_DRAG) return; e.preventDefault(); var ln=el.closest('.sb-lane'); if(ln) ln.classList.add('drop'); }
function sbDrop(e,lid,beforeId){ e.preventDefault(); e.stopPropagation(); var id=SB_DRAG; SB_DRAG=''; document.querySelectorAll('#pane-board .sb-lane.drop').forEach(function(x){x.classList.remove('drop');});
  if(!id||id===beforeId) return; if(!lid&&beforeId&&SB.notes[beforeId]) lid=SB.notes[beforeId].lane; sbMoveTo(id,lid,beforeId); }
function sbMerge(){ var ids=Object.keys(SB_SEL).filter(function(k){ return SB_SEL[k]&&SB.notes[k]&&!SB.notes[k].del; }); if(ids.length<2) return;
  var b=sbCur(), lanes=b.lanes, names=lanes.map(function(l,i){ return (i+1)+'. '+l.name; }).join('\n');
  var pick=prompt('합친 쪽지를 어느 칸에 둘까요? 번호를 적어 주세요.\n'+names, String(lanes.length)); if(pick===null) return;
  var lane=lanes[(parseInt(pick,10)||lanes.length)-1]||lanes[lanes.length-1];
  var parts=ids.map(function(k){ return SB.notes[k]; });
  var id=sbId('n'); SB.notes[id]={id:id,b:b.id,lane:lane.id,ord:sbNextOrd(b.id,lane.id),kind:'me',ts:Date.now(),
    title:'조합: '+parts.map(function(n){ return n.title||'(제목 없음)'; }).join(' + ').slice(0,80),
    text:parts.map(function(n){ return '【'+(n.title||'')+'】'+(n.src?' ('+n.src+')':'')+'\n'+(n.text||''); }).join('\n\n'),
    src:'합친 쪽지: '+parts.map(function(n){ return n.title||n.id; }).join(', ').slice(0,200)};
  SB_SEL={}; SB_OPEN=id; sbChanged(); SB_EDIT=id; sbRender(); }
function sbLaneNew(){ var nm=prompt('새 칸 이름','새 칸'); if(!nm) return; var b=sbCur(); b.lanes.push({id:sbId('l'),name:nm.trim()}); sbTouchBoard(b); sbChanged(); }
function sbLaneRename(lid){ var b=sbCur(), l=b.lanes.filter(function(x){return x.id===lid;})[0]; if(!l) return; var nm=prompt('칸 이름',l.name); if(!nm) return; l.name=nm.trim(); sbTouchBoard(b); sbChanged(); }
function sbLaneMove(lid,d){ var b=sbCur(), i=-1; b.lanes.forEach(function(l,k){ if(l.id===lid) i=k; }); var j=i+d; if(i<0||j<0||j>=b.lanes.length) return; var t=b.lanes[i]; b.lanes[i]=b.lanes[j]; b.lanes[j]=t; sbTouchBoard(b); sbChanged(); }
function sbLaneDel(lid){ var b=sbCur(); if(b.lanes.length<2){ alert('칸이 하나뿐이면 지울 수 없습니다.'); return; }
  var ns=sbNotesIn(b.id,lid); if(!confirm('이 칸을 지울까요?'+(ns.length?' 안의 쪽지 '+ns.length+'개는 첫 칸으로 옮깁니다.':''))) return;
  b.lanes=b.lanes.filter(function(l){ return l.id!==lid; }); var to=b.lanes[0].id; ns.forEach(function(n){ n.lane=to; n.ord=sbNextOrd(b.id,to)+n.ord; n.ts=Date.now(); }); sbRenumber(b.id,to); sbTouchBoard(b); sbChanged(); }
function sbBoardNew(){ var nm=prompt('새 판 이름 (예: 재앙 설계, 시즌2 중심 줄거리)'); if(!nm) return; var id=sbId('b');
  SB.boards[id]={id:id,name:nm.trim(),ts:Date.now(),lanes:[{id:sbId('l'),name:'모아 둔 것'},{id:sbId('l'),name:'조합해 보기'}]}; SB.cur=id; sbChanged(); }
function sbBoardRename(){ var b=sbCur(); var nm=prompt('판 이름',b.name); if(!nm) return; b.name=nm.trim(); sbTouchBoard(b); sbChanged(); }
function sbSwitch(id){ if(SB.boards[id]){ SB.cur=id; SB_SEL={}; SB_OPEN=''; SB_EDIT=''; sbKeep(); sbRender(); } }
document.addEventListener('keydown',function(e){ if(!SB_EDIT) return; if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); sbEditSave(SB_EDIT); } else if(e.key==='Escape'){ e.preventDefault(); sbEditCancel(SB_EDIT); } });
document.addEventListener('DOMContentLoaded',function(){ try{ sbInit(); }catch(e){ console.error(e); } });
"""
