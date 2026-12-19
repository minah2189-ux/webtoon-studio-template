"""AI 회의 탭.

회의 기록: meet/meetings.json (있으면 함께 올림, 없으면 빈 목록).
대화: /api/talk — 글 하나가 저장소 문서 하나(talk/<id>). 작가 글과 AI 답이 서로 덮어쓰지 않는다.
  {id, m: 기록 경로('' = 회의 전체), who: 작가|Claude|ChatGPT|Codex, to: [묻는 AI], text, ts, re: 답하는 글 id, del}
「묻기」가 붙은 글은 작가의 Claude Code 세션이 읽고 답을 단다.
"""

MEET_TAB = ("meet", "AI 회의")

MEET_CSS = r"""
/* AI 회의 */
#pane-meet .mt-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#fff;border:1px solid #cfd6de;border-radius:8px;padding:8px 10px;margin:10px 0}
#pane-meet .mt-bar button,#pane-meet .mt-post button,#pane-meet .mt-say button{font-family:inherit;font-size:12.5px;padding:3px 9px;border:1px solid #9aa7b5;border-radius:5px;background:#f7f9fb;cursor:pointer}
#pane-meet .mt-bar button.on{background:#25405f;color:#fff;border-color:#25405f}
#pane-meet .mt-bar input{font-family:inherit;font-size:13px;padding:4px 6px;width:150px}
#pane-meet .mt-stat{font-size:12px;color:#1d6b3a;margin-left:auto}
#pane-meet .mt-wrap{display:flex;gap:14px;align-items:flex-start}
#pane-meet .mt-list{flex:0 0 290px;max-height:78vh;overflow:auto;background:#f3f5f8;border-radius:8px;padding:6px 8px;font-size:13px;position:sticky;top:130px}
#pane-meet .mt-g{margin:6px 0 10px}
#pane-meet .mt-g>b{display:block;color:#25405f;font-size:13px;margin:4px 0}
#pane-meet .mt-g .d{font-size:11px;color:#888;font-weight:400}
#pane-meet .mt-f{display:block;padding:3px 6px;border-radius:4px;cursor:pointer;color:#234;word-break:break-all}
#pane-meet .mt-f:hover{background:#e2e8ef}
#pane-meet .mt-f.cur{background:#25405f;color:#fff}
#pane-meet .mt-f .n{font-size:11px;background:#d4a72c;color:#fff;border-radius:8px;padding:0 6px;margin-left:4px}
#pane-meet .mt-main{flex:1;min-width:0}
#pane-meet .mt-doc{background:#fff;border:1px solid #d5dbe2;border-radius:8px;padding:12px 16px}
#pane-meet .mt-doc .hd{font-size:12px;color:#666;margin-bottom:8px}
#pane-meet .mt-doc .ref{font-size:12.5px;margin:4px 0}
#pane-meet .mt-doc .ref a{cursor:pointer;color:#2b6cb0;margin-right:8px;text-decoration:underline}
#pane-meet .mt-body{white-space:pre-wrap;word-break:break-word;font-size:14px;line-height:1.7;max-height:70vh;overflow:auto;border-top:1px solid #eee;padding-top:8px}
#pane-meet .mt-body.open{max-height:none}
#pane-meet .mt-body .h{font-weight:700;color:#25405f;display:inline-block;margin-top:6px}
#pane-meet .mt-body .h1{font-size:18px}#pane-meet .mt-body .h2{font-size:16px}#pane-meet .mt-body .h3{font-size:15px}
#pane-meet .mt-thread{margin-top:12px}
#pane-meet .mt-post{border:1px solid #d5dbe2;border-left:6px solid #2f8f4e;border-radius:6px;padding:7px 10px;margin:0 0 8px;background:#fff;font-size:13.5px;line-height:1.6}
#pane-meet .mt-post.w-Claude{border-left-color:#d9480f;background:#fff6f1}
#pane-meet .mt-post.w-ChatGPT{border-left-color:#10a37f;background:#effaf6}
#pane-meet .mt-post.w-Codex{border-left-color:#5b5bd6;background:#f3f3fd}
#pane-meet .mt-post.reply{margin-left:28px}
#pane-meet .mt-post .m{font-size:11.5px;color:#666;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#pane-meet .mt-post .x{white-space:pre-wrap;word-break:break-word;margin-top:3px}
#pane-meet .mt-post .wait{color:#b06000;font-weight:700}
#pane-meet .mt-post .where{cursor:pointer;color:#2b6cb0;text-decoration:underline}
#pane-meet .mt-say{background:#fff;border:1px solid #cfd6de;border-radius:8px;padding:8px 10px;margin-top:8px}
#pane-meet .mt-say textarea{width:100%;box-sizing:border-box;min-height:90px;font-family:inherit;font-size:14px;padding:6px}
#pane-meet .mt-say label{font-size:13px;margin-right:10px;white-space:nowrap}
#pane-meet #studio-meeting{background:#fff;border:1px solid #cfd6de;border-radius:8px;padding:8px 14px;margin:10px 0}
#pane-meet #studio-meeting h2{font-size:16px;margin:4px 0 6px;border:0;padding:0;background:none}
#pane-meet #studio-meeting button{font-family:inherit;font-size:13px;padding:4px 12px;border:1px solid #25405f;border-radius:5px;background:#25405f;color:#fff;cursor:pointer}
#pane-meet #studio-meeting button:disabled{opacity:.5}
#pane-meet #studio-meeting details{border-top:1px solid #eee;padding:4px 0}
#pane-meet .mt-help{font-size:12.5px;color:#555;background:#f7f7f2;border:1px solid #e3e0cf;border-radius:6px;padding:8px 10px;margin-top:10px;white-space:pre-wrap}
@media (max-width:800px){
  #pane-meet .mt-wrap{flex-direction:column}
  #pane-meet .mt-list{flex:1 1 auto;width:100%;box-sizing:border-box;max-height:40vh;position:static}
}
"""

MEET_PANE = r"""
<div class="pane" id="pane-meet">
<h2>💬 AI 회의 — 회의 기록과 대화 (작업 중, 확정 아님)</h2>
<section id="live-room"></section>
<p class="note">아래는 회의 기록(작품 저장소 <code>회의/</code>)과 기록마다 남긴 의견·질문입니다. 기록끼리 서로 언급한 곳은 「가리키는 기록 / 이 기록을 가리키는 기록」으로 이어 두었습니다. 여기 있는 것은 모두 작업 중인 것이며 확정 설정이 아닙니다.
바로 대화하며 회의하려면 맨 위 「실시간 공동 작가실」을 쓰세요. 아래 기록별 질문에 「Claude에게 묻기」를 켜 두면 Claude Code 세션에서 「작가실 질문에 답해 줘」라고 할 때 답을 답니다.</p>
<section id="studio-meeting"></section>
<div class="mt-bar">
  <button id="mtAllBtn" onclick="mtView('all')">전체 대화</button>
  <button id="mtWaitBtn" onclick="mtView('wait')">답 기다리는 질문</button>
  <input type="text" id="mtFind" placeholder="기록 찾기" oninput="mtRenderList()">
  <span class="mt-stat" id="mtStat"></span>
</div>
<div class="mt-wrap"><div class="mt-list" id="mtList">기록을 불러오는 중…</div><div class="mt-main" id="mtMain"></div></div>
<details class="mt-help"><summary><b>기록별 질문에 답 받는 법</b> (실시간 회의는 맨 위에서 바로 부릅니다)</summary>
1) 여기서 글을 쓸 때 「Claude에게 묻기」를 켭니다.
2) Claude Code 세션에서 「작가실 질문에 답해 줘」라고 말하면, Claude가 이 탭의 답 없는 질문을 읽고 답을 답니다.
3) ChatGPT·Codex 묻기는 깊이 회의를 따로 설정한 경우에만 쓸 수 있습니다.</details>
</div>
"""

MEET_JS = r"""
/* ── AI 회의 ── */
var MT={docs:null,talk:{},cur:'',view:'',busy:false,loaded:false};
var MT_AI=['Claude','ChatGPT','Codex'];
function mtEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function mtStat(t,bad){ var e=document.getElementById('mtStat'); if(e){ e.textContent=t; e.style.color=bad?'#b03030':'#1d6b3a'; } }
function mtId(){ return 't'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function mtLoadDocs(){
  return fetch('../meet/meetings.json',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(d){ MT.docs=d; }).catch(function(){ MT.docs={groups:[],files:{}}; mtStat('회의 기록 파일을 읽지 못했습니다',true); });
}
function mtLoadTalk(){
  if(!SRV) return Promise.resolve();
  return fetch('/api/talk',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(d){ if(d&&typeof d==='object') MT.talk=d; }).catch(function(){ mtStat('대화를 불러오지 못했습니다 — 잠시 뒤 다시 엽니다',true); });
}
function mtPosts(){ return Object.keys(MT.talk).map(function(k){ return MT.talk[k]; }).filter(function(p){ return p&&!p.del; }); }
function mtReplies(id){ return mtPosts().filter(function(p){ return p.re===id; }).sort(function(a,b){ return (a.ts||0)-(b.ts||0); }); }
function mtWaiting(p){ if(!p.to||!p.to.length) return []; var done={}; mtReplies(p.id).forEach(function(r){ done[r.who]=1; }); return p.to.filter(function(w){ return !done[w]; }); }
function mtCount(path){ return mtPosts().filter(function(p){ return (p.m||'')===path&&!p.re; }).length; }
function mtInit(){
  if(MT.loaded) return; MT.loaded=true;
  Promise.all([mtLoadDocs(),mtLoadTalk()]).then(function(){
    var first=(MT.docs.groups[0]&&MT.docs.groups[0].files[0])||'';
    mtOpen(MT.cur||first);
  });
  setInterval(function(){ var p=document.getElementById('pane-meet'); if(!p||p.offsetParent===null) return; if(document.activeElement&&document.activeElement.id==='mtSay') return; mtLoadTalk().then(mtRenderMain); },30000);
}
function mtRenderList(){
  var box=document.getElementById('mtList'); if(!box||!MT.docs) return;
  var f=((document.getElementById('mtFind')||{}).value||'').trim().toLowerCase(), h='';
  MT.docs.groups.forEach(function(g){
    var fs=g.files.filter(function(p){ var d=MT.docs.files[p]; return !f||(p+' '+(d.title||'')+' '+(d.text||'')).toLowerCase().indexOf(f)>=0; });
    if(!fs.length) return;
    h+='<div class="mt-g"><b>'+mtEsc(g.title)+' <span class="d">'+mtEsc(g.date||'')+'</span></b>';
    fs.forEach(function(p){ var d=MT.docs.files[p], c=mtCount(p);
      h+='<a class="mt-f'+(p===MT.cur&&!MT.view?' cur':'')+'" onclick="mtOpen(\''+mtEsc(p)+'\')">'+mtEsc(d.title||d.name)+(c?'<span class="n">'+c+'</span>':'')+'</a>'; });
    h+='</div>';
  });
  box.innerHTML=h||'<div style="color:#888">찾는 기록이 없습니다</div>';
  var wn=mtPosts().filter(function(p){ return mtWaiting(p).length; }).length;
  var wb=document.getElementById('mtWaitBtn'); if(wb){ wb.textContent='답 기다리는 질문'+(wn?' ('+wn+')':''); wb.className=MT.view==='wait'?'on':''; }
  var ab=document.getElementById('mtAllBtn'); if(ab) ab.className=MT.view==='all'?'on':'';
}
function mtBody(t,isJson){
  if(isJson) return mtEsc(t);
  return t.split('\n').map(function(l){ var m=/^(#{1,4})\s+(.*)$/.exec(l);
    var e=mtEsc(m?m[2]:l).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
    return m?'<span class="h h'+Math.min(m[1].length,3)+'">'+e+'</span>':e; }).join('\n');
}
function mtPostHtml(p,showWhere){
  var w=mtWaiting(p), mine=p.who==='작가';
  return '<div class="mt-post w-'+mtEsc(p.who||'작가')+(p.re?' reply':'')+'"><div class="m"><b>'+mtEsc(p.who||'작가')+'</b><span>'+memoDate(p.ts||0)+'</span>'
    +(p.to&&p.to.length?'<span>→ '+mtEsc(p.to.join('·'))+'에게 물음</span>':'')
    +(w.length?'<span class="wait">답 기다림: '+mtEsc(w.join('·'))+'</span>':'')
    +(showWhere?'<span class="where" onclick="mtOpen(\''+mtEsc(p.m||'')+'\')">'+mtEsc(p.m?((MT.docs.files[p.m]||{}).title||p.m):'회의 전체')+'</span>':'')
    +(mine?'<button onclick="mtDel(\''+mtEsc(p.id)+'\')">지우기</button>':'')
    +'<button onclick="mtReplyTo(\''+mtEsc(p.id)+'\')">덧붙이기</button></div>'
    +'<div class="x">'+mtEsc(p.text||'')+'</div></div>';
}
function mtThread(list,showWhere){
  var top=list.filter(function(p){ return !p.re; }).sort(function(a,b){ return (b.ts||0)-(a.ts||0); }), h='';
  var seen={};
  function add(p,depth){ if(seen[p.id]) return; seen[p.id]=1; h+=mtPostHtml(p,showWhere&&!depth); mtReplies(p.id).forEach(function(r){ add(r,depth+1); }); }
  top.forEach(function(p){ add(p,0); });
  return h;
}
function mtSayHtml(){
  return '<div class="mt-say"><div id="mtReTo" style="font-size:12.5px;color:#666"></div><textarea id="mtSay" placeholder="이 기록에 대한 의견·질문 (Ctrl+Enter로 남기기)"></textarea>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px">'
    +MT_AI.map(function(a){ return '<label><input type="checkbox" class="mtTo" value="'+a+'"'+(a==='Claude'?' checked':'')+'> '+a+'에게 묻기</label>'; }).join('')
    +'<button class="pbtn" onclick="mtSend()" style="margin-left:auto">남기기</button></div></div>';
}
function mtRenderMain(){
  mtRenderList();
  var box=document.getElementById('mtMain'); if(!box||!MT.docs) return;
  var keep=document.getElementById('mtSay'), draft=keep?keep.value:'';
  if(MT.view){
    var ps=mtPosts(); if(MT.view==='wait') ps=ps.filter(function(p){ return mtWaiting(p).length; });
    var all=MT.view==='wait'?ps.concat(mtPosts().filter(function(r){ return r.re&&ps.some(function(p){ return p.id===r.re; }); })):ps;
    box.innerHTML='<div class="mt-doc"><div class="hd">'+(MT.view==='wait'?'답을 기다리는 질문':'모든 기록의 대화 (최근 것 위)')+'</div>'+(mtThread(all,true)||'<div style="color:#888">아직 없습니다</div>')+'</div>';
    return;
  }
  var p=MT.cur, d=MT.docs.files[p];
  if(!d){ box.innerHTML='<div class="mt-doc">기록을 고르세요.</div>'; return; }
  var isJson=/\.json$/.test(p);
  var refs=(d.refs||[]).map(function(r){ return '<a onclick="mtOpen(\''+mtEsc(r)+'\')">'+mtEsc(r)+'</a>'; }).join('');
  var back=(d.backrefs||[]).map(function(r){ return '<a onclick="mtOpen(\''+mtEsc(r)+'\')">'+mtEsc(r)+'</a>'; }).join('');
  box.innerHTML='<div class="mt-doc"><div class="hd">회의/'+mtEsc(p)+(d.date?' · 마지막 변경 '+mtEsc(d.date):'')+' · 작업 중 기록(확정 아님)</div>'
    +(refs?'<div class="ref">이 기록이 가리키는 기록: '+refs+'</div>':'')+(back?'<div class="ref">이 기록을 가리키는 기록: '+back+'</div>':'')
    +'<div class="mt-body" id="mtBody">'+mtBody(d.text||'',isJson)+(d.cut?'\n\n… (길어서 앞부분만 실었습니다. 전문은 GitHub에 있습니다)':'')+'</div>'
    +'<div style="margin-top:4px"><button class="pbtn" onclick="document.getElementById(\'mtBody\').classList.toggle(\'open\')">기록 펼치기/접기</button></div></div>'
    +'<div class="mt-thread"><b>이 기록에 대한 대화</b>'+mtSayHtml()+'<div style="margin-top:8px">'+mtThread(mtPosts().filter(function(x){ return (x.m||'')===p||(x.re&&(MT.talk[x.re]||{}).m===p); }),false)+'</div></div>';
  var t=document.getElementById('mtSay'); if(t&&draft) t.value=draft;
  if(MT.reTo&&MT.talk[MT.reTo]){ var r=document.getElementById('mtReTo'); if(r) r.textContent='「'+(MT.talk[MT.reTo].text||'').slice(0,40)+'」에 덧붙이는 중'; }
}
function mtOpen(p){ MT.view=''; MT.cur=p; MT.reTo=''; mtRenderMain(); var m=document.getElementById('mtMain'); if(m&&window.innerWidth<800) m.scrollIntoView({block:'start'}); }
function mtView(v){ MT.view=(MT.view===v)?'':v; mtRenderMain(); }
function mtReplyTo(id){ var p=MT.talk[id]; if(!p) return; if(MT.view){ MT.view=''; MT.cur=p.m||MT.cur; mtRenderMain(); }
  MT.reTo=(MT.reTo===id)?'':id; var r=document.getElementById('mtReTo'); if(r) r.textContent=MT.reTo?'「'+(p.text||'').slice(0,40)+'」에 덧붙이는 중 (덧붙이기를 다시 누르면 새 글)':''; var t=document.getElementById('mtSay'); if(t){ t.focus(); t.scrollIntoView({block:'center'}); } }
function mtPut(p){
  MT.talk[p.id]=p; mtRenderMain(); mtStat('저장 중…');
  return fetch('/api/talk',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
    .then(function(r){ if(!r.ok) throw 0; mtStat('저장됨 '+memoDate(Date.now())); return true; })
    .catch(function(){ mtStat('저장 못 함 — 인터넷 연결을 확인하고 다시 남겨 주세요',true); return false; });
}
function mtSend(){
  var t=document.getElementById('mtSay'); if(!t) return; var text=t.value.replace(/\s+$/,''); if(!text.trim()) return;
  if(!SRV){ alert('이 화면은 저장소에 연결되어 있지 않아 대화를 남길 수 없습니다.'); return; }
  var to=[].slice.call(document.querySelectorAll('#pane-meet .mtTo')).filter(function(c){ return c.checked; }).map(function(c){ return c.value; });
  var re=MT.reTo&&MT.talk[MT.reTo]?MT.reTo:'';
  var p={id:mtId(),m:re?(MT.talk[re].m||''):(MT.cur||''),who:'작가',to:to,text:text,ts:Date.now(),re:re};
  t.value=''; MT.reTo='';
  mtPut(p).then(function(ok){ if(!ok){ var tt=document.getElementById('mtSay'); if(tt&&!tt.value) tt.value=text; } });
}
function mtDel(id){ var p=MT.talk[id]; if(!p) return; if(!confirm('이 글을 지울까요?')) return; var c=JSON.parse(JSON.stringify(p)); c.del=1; c.dts=Date.now(); mtPut(c); }
document.addEventListener('keydown',function(e){ if(e.target&&e.target.id==='mtSay'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); mtSend(); } });
if(typeof showTab==='function'){ var mtShowTab0=showTab; showTab=function(id){ var r=mtShowTab0.apply(this,arguments); if(id==='meet') mtInit(); return r; }; }
document.addEventListener('DOMContentLoaded',function(){ var p=document.getElementById('pane-meet'); if(p&&p.offsetParent!==null) mtInit(); });
"""
