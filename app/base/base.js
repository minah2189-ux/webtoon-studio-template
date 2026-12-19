function q(s,root){return Array.prototype.slice.call((root||document).querySelectorAll(s))}function showTab(id){q(".pane").forEach(function(p){
p.className=p.className.replace(/\s*on/,"")});q(".tab").forEach(function(t){t.className=t.className.replace(/\s*on/,"")})
;document.getElementById("pane-"+id).className+=" on";document.getElementById("tab-"+id).className+=" on";if(id==="visit"){try{visLoad("")}catch(e){
console.error(e)}}try{localStorage.setItem("wt_tab",id)}catch(e){}window.scrollTo(0,0)}function goBundle(id){showTab("bundles")
;var el=document.getElementById("b-"+id);if(el){if(el.className.indexOf("open")<0)el.className+=" open";setTimeout(function(){el.scrollIntoView({block:"start"})
},50)}}var fsel=[],fv=[];function applyFilter(){var qs=(document.getElementById("q")||{value:""}).value.trim().toLowerCase()
;q(".bd, tr.lr").forEach(function(c){var ok=true;if(fsel.length){var have=(c.getAttribute("data-tags")||"").split(/\s+/);ok=fsel.every(function(s){
return have.indexOf(s)>=0})}if(ok&&fv.length){ok=fv.indexOf(c.getAttribute("data-v"))>=0}if(ok&&qs){var hay=(c.getAttribute("data-s")||"")+" "+c.textContent
;if(hay.toLowerCase().indexOf(qs)<0)ok=false}c.className=c.className.replace(/\s*none/,"")+(ok?"":" none")})}function toggleF(arr,btn,k){var i=arr.indexOf(k)
;if(i<0){arr.push(k);btn.className+=" on"}else{arr.splice(i,1);btn.className=btn.className.replace(/\s*on/,"")}applyFilter()}function expandAll(v){
q(".bd").forEach(function(c){if(c.className.indexOf("none")>=0)return;if(v){if(c.className.indexOf("open")<0)c.className+=" open"
}else c.className=c.className.replace(/\s*open/,"")})}var MEMO_KEY="wt_memos",MEMO_USER="wt_memo_user";function memoLoad(){try{
return JSON.parse(localStorage.getItem(MEMO_KEY)||"{}")}catch(e){return{}}}function memoSave(m){try{localStorage.setItem(MEMO_KEY,JSON.stringify(m))}catch(e){
alert("저장 공간이 막혀 있어 메모를 저장하지 못했습니다.")}memoSyncPush()}var SRV=location.protocol==="http:"||location.protocol==="https:";function memoRerenderAll(){
q(".memo-wrap").forEach(function(w){memoRenderOne(w.getAttribute("data-k"),w)})}function memoSyncPull(cb){if(!SRV){if(cb)cb(false);return}fetch("/api/memos",{
cache:"no-store"}).then(function(r){return r.json()}).then(function(d){var s=JSON.stringify(d||{});var changed=s!==(localStorage.getItem(MEMO_KEY)||"{}")
;if(changed){var all=d||{};if(memoRelocate(all)){s=JSON.stringify(all);memoSyncPushBody(s)}try{localStorage.setItem(MEMO_KEY,s)}catch(e){}}memoSyncStatus(true)
;if(cb)cb(changed)}).catch(function(){memoSyncStatus(false);if(cb)cb(false)});fetch("/api/hl",{cache:"no-store"}).then(function(r){return r.json()
}).then(function(d){var s=JSON.stringify(d||{});if(s!==(localStorage.getItem("wt_novel_hl")||"{}")){try{localStorage.setItem("wt_novel_hl",s)}catch(e){}try{
mapMarkMemos()}catch(e){}}}).catch(function(){});if(window.dhSyncPull)dhSyncPull(function(ch){if(ch)dhRenderAll();try{notifUpdate()}catch(e){}})
;if(window.edPull)edPull(function(ch){if(ch)edApplyAll()});setTimeout(function(){try{notifUpdate()}catch(e){}},1500)}function memoSyncPushBody(body){
if(!SRV)return;fetch("/api/memos",{method:"POST",headers:{"Content-Type":"application/json"},body:body}).then(function(){memoSyncStatus(true)
}).catch(function(){memoSyncStatus(false);alert("서버에 저장하지 못했습니다(서버가 꺼졌나요?). 이 컴퓨터에는 남아 있습니다.")})}function memoSyncPush(){
memoSyncPushBody(localStorage.getItem(MEMO_KEY)||"{}")}function memoSyncStatus(ok){var el=document.getElementById("mSync");if(!el)return;if(!SRV){
el.textContent="이 컴퓨터에만 저장";el.title="memo_server.py로 열면 모두가 같은 메모를 봅니다";return}el.textContent=ok?"연동 중(서버)":"연동 끊김";el.style.color=ok?"#1d6b3a":"#b03030"}
var LOGIN_NAME="",IS_OWNER=false
;var USER_PAL=["#f2c94c","#e58b8b","#7fb3e6","#8fd19e","#f0a35e","#c39be0","#e6a0c4","#7fd0d0","#b7c66b","#d4a373","#9fb4d6","#f5b7a8"]
;function userColorOf(name){var h=0;for(var i=0;i<name.length;i++)h=h*31+name.charCodeAt(i)>>>0;return USER_PAL[h%USER_PAL.length]}function loginInit(cb){
if(!SRV){cb();return}fetch("/api/me",{cache:"no-store"}).then(function(r){return r.ok?r.json():{}}).then(function(d){var n=(d&&d.name||"").trim()
;IS_OWNER=!!(d&&d.owner);if(n){LOGIN_NAME=n;var el=document.getElementById("mName"),c=document.getElementById("mColor"),lb=document.getElementById("mWho")
;if(el){el.value=n;el.style.display="none"}if(c){c.value=userColorOf(n);c.style.display="none"}if(lb){
lb.innerHTML="<b>"+memoEsc(n)+'</b> <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:'+userColorOf(n)+';vertical-align:middle" title="이름마다 정해진 색"></span> '
}}cb()}).catch(function(){cb()})}function memoUser(){if(LOGIN_NAME)return{name:LOGIN_NAME,color:userColorOf(LOGIN_NAME)}
;var n=(document.getElementById("mName")||{}).value||"",c=(document.getElementById("mColor")||{}).value||"#f2c94c";try{
localStorage.setItem(MEMO_USER,JSON.stringify({name:n,color:c}))}catch(e){}return{name:n.trim()||"이름 없음",color:c}}var MEMO_SNAP={}
;function memoSnapText(el,how){var t;if(how==="in"){t=Array.prototype.map.call(el.querySelectorAll(".gc-sfx,.gc-line,.gc-pic,.gc-cap"),function(x){
return x.textContent}).join(" ")}else t=el.textContent;return(t||"").replace(/\s+/g," ").trim().slice(0,120)}function memoTargets(){var out=[]
;q(".gc-cut").forEach(function(el){out.push([el,el.getAttribute("data-mk"),"in"])});q(".bd").forEach(function(el){var h=el.querySelector(".bh")
;if(h)out.push([h,"card:"+el.id.replace(/^b-/,""),"after"])});var hi=0;q(".pane h2, .pane h3").forEach(function(el){
if(el.parentNode&&el.parentNode.className&&(""+el.parentNode.className).indexOf("bd")>=0)return
;out.push([el,"h:"+hi+++":"+el.textContent.trim().slice(0,24),"after"])});MEMO_SNAP={};out.forEach(function(t){MEMO_SNAP[t[1]]=memoSnapText(t[0],t[2])})
;return out}function memoSnapMatch(snap,cur){if(!snap||!cur)return false;var s=snap.slice(0,40);return cur.indexOf(s)>=0}function memoRelocate(all){
var moved=false,keys=Object.keys(all);keys.forEach(function(k){var list=all[k];if(!list||!list.length)return;var cur=MEMO_SNAP[k];var stay=[],go=[]
;list.forEach(function(m){if(!m.snap){if(cur!==undefined)stay.push(m);else go.push(m);return}
if(cur!==undefined&&memoSnapMatch(m.snap,cur))stay.push(m);else go.push(m)});if(!go.length)return;var rest=[];go.forEach(function(m){var to=null;if(m.snap){
for(var k2 in MEMO_SNAP){if(k2!==k&&memoSnapMatch(m.snap,MEMO_SNAP[k2])){to=k2;break}}}if(to){(all[to]=all[to]||[]).push(m);moved=true}else rest.push(m)})
;all[k]=stay.concat(rest);if(!all[k].length)delete all[k]});return moved}function memoLost(k){return!(k in MEMO_SNAP)}function memoLabel(k){
var m=/^script(\d+):(\d+)$/.exec(k);if(m)return"글콘티 "+m[1]+" · 컷 "+m[2];if(k.indexOf("card:")===0){var el=document.getElementById("b-"+k.slice(5))
;var t=el?el.querySelector(".bh"):null;return"설계서 · "+(t?t.textContent.trim().slice(0,30):k.slice(5))}
if(k.indexOf("h:")===0)return"제목 · "+k.split(":").slice(2).join(":");return k}function memoEsc(s){
return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function toastMsg(t){var box=document.getElementById("toastBox");if(!box){
box=document.createElement("div");box.id="toastBox";document.body.appendChild(box)}var d=document.createElement("div");d.className="toast ok";d.textContent=t
;d.onclick=function(){d.remove()};box.appendChild(d);setTimeout(function(){if(d.parentNode)d.remove()},2200)}function copyText(t){t=String(t==null?"":t)
;function ok(){toastMsg("복사했습니다 — 붙여 넣기(Ctrl+V)로 쓰세요")}function fb(){var ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed"
;ta.style.left="-9999px";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");ok()}catch(e){alert("복사하지 못했습니다. 글자를 긁어 Ctrl+C로 복사해 주세요.")}
ta.remove()}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,fb)}else fb()}function memoSelHas(){
var s=window.getSelection();return!!(s&&s.toString().trim())}function memoCopy(k,i,j){var all=memoLoad(),m=(all[k]||[])[i];if(!m)return
;var t=j!=null?((m.replies||[])[j]||{}).text:m.text;copyText(t||"")}function edCopy(k){var e=edLoad()[k];if(e)copyText(e.text||"")}function dhCopy(id){
var h=dhLoad().filter(function(x){return x.id===id})[0];if(!h)return;copyText(h.note||h.parts.map(function(x){return x.q}).join(" … "))}function hlCopy(idx){
var r=MEMO_HL_ROWS[idx];if(!r)return;var h=r[1];copyText(h.note||(h.parts||[]).map(function(x){return x.q}).join(" … "))}function memoMine(m){
var n=((document.getElementById("mName")||{}).value||"").trim(),w=(m.who||"").trim();return n?w===n:w===""||w==="이름 없음"}function memoDate(ts){var d=new Date(ts)
;return d.getMonth()+1+"/"+d.getDate()+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}function memoRepsHtml(k,i,m){
var ks=k.replace(/'/g,"\\'"),out="";(m.replies||[]).forEach(function(r,j){
out+='<div class="memo-rep" style="border-left-color:'+memoEsc(r.color||"#bbb")+'"><span class="memo-x" onclick="memoRepDel(\''+ks+"',"+i+","+j+')" title="'+(memoMine(r)?"내 댓글 지우기":"다른 사람의 댓글 — 한 번 더 묻습니다")+'">지우기</span>'+(memoMine(r)?'<span class="memo-e" onclick="memoRepForm(\''+ks+"',"+i+","+j+')">고치기</span>':"")+'<span class="memo-c" onclick="memoCopy(\''+ks+"',"+i+","+j+')" title="이 댓글 글을 복사">복사</span>'+'<b style="color:'+memoEsc(r.color||"#333")+'">'+memoEsc(r.who)+'</b><span class="memo-ts">'+memoDate(r.ts)+"</span>"+memoEsc(r.text)+"</div>"
});return out}function memoRenderOne(k,wrap){var all=memoLoad(),list=all[k]||[];var html="",ks=k.replace(/'/g,"\\'");list.forEach(function(m,i){
var btns='<span class="memo-x" onclick="memoDel(\''+ks+"',"+i+')" title="'+(memoMine(m)?"내 메모 지우기":"다른 사람의 메모 — 한 번 더 묻습니다")+'">지우기</span>'+(memoMine(m)?'<span class="memo-e" onclick="memoEdit(\''+ks+"',"+i+')">고치기</span>':"")+'<span class="memo-c" onclick="memoCopy(\''+ks+"',"+i+',null)" title="이 메모 글을 복사">복사</span>'
;html+='<div class="memo" style="border-left-color:'+memoEsc(m.color||"#f2c94c")+'" data-mi="'+i+'">'+btns+'<b style="color:'+memoEsc(m.color||"#333")+'">'+memoEsc(m.who)+'</b><span class="memo-ts">'+memoDate(m.ts)+"</span>"+memoEsc(m.text)+'<div class="memo-reps">'+memoRepsHtml(k,i,m)+'</div><span class="memo-add" onclick="memoRepForm(\''+ks+"',"+i+',null)">＋댓글</span></div>'
});html+='<span class="memo-add" onclick="memoAdd(\''+ks+"')\">＋메모</span>";wrap.innerHTML=html}function memoRepForm(k,i,j){var w=memoWrapOf(k);if(!w)return
;var box=w.querySelector('.memo[data-mi="'+i+'"] .memo-reps');if(!box)return;var old=box.querySelector(".memo-form");if(old)old.remove()
;var all=memoLoad(),m=(all[k]||[])[i];if(!m)return;var r=j!=null?(m.replies||[])[j]:null;var f=document.createElement("div");f.className="memo-form"
;f.innerHTML='<textarea class="memo-ta" style="min-height:44px" placeholder="댓글을 쓰고 「저장」 (Ctrl+Enter도 저장, Esc = 취소)"></textarea><div class="memo-fb"><button>저장</button><button>취소</button></div>'
;var ta=f.querySelector("textarea");ta.value=r?r.text:"";var bs=f.querySelectorAll("button");bs[0].onclick=function(){memoRepCommit(k,i,j,ta.value)}
;bs[1].onclick=function(){f.remove()};ta.addEventListener("keydown",function(e){if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault()
;memoRepCommit(k,i,j,ta.value)}if(e.key==="Escape"){e.stopPropagation();f.remove()}});box.appendChild(f);ta.focus()}function memoRepCommit(k,i,j,t){
t=(t||"").trim();var loc=memoLoad(),m0=(loc[k]||[])[i];if(!m0)return;var sig=memoSig(m0),r0=j!=null?(m0.replies||[])[j]:null;if(!t){
if(j!=null)return memoRepDel(k,i,j);var w=memoWrapOf(k);if(w)memoRenderOne(k,w);return}var u=memoUser();memoMutate(function(all){var idx=memoFind(all,k,sig)
;if(idx<0)return;var m=all[k][idx];m.replies=m.replies||[];if(r0){var jj=-1;m.replies.forEach(function(x,n){if(memoSig(x)===memoSig(r0))jj=n});if(jj>=0){
m.replies[jj].text=t;m.replies[jj].edited=Date.now();return}}m.replies.push({who:u.name,color:u.color,ts:Date.now(),text:t})})}function memoRepDel(k,i,j){
var loc=memoLoad(),m0=(loc[k]||[])[i];if(!m0||!(m0.replies||[])[j])return;var r0=m0.replies[j]
;if(!confirm(memoMine(r0)?"내 댓글을 지울까요?":"다른 사람("+r0.who+")의 댓글입니다. 정말 지울까요?\n\n"+(r0.text||"").slice(0,80)))return;var sig=memoSig(m0),rsig=memoSig(r0)
;memoMutate(function(all){var idx=memoFind(all,k,sig);if(idx<0)return;var m=all[k][idx];m.replies=(m.replies||[]).filter(function(x){return memoSig(x)!==rsig})
})}function memoWrapOf(k){return document.querySelector('.memo-wrap[data-k="'+k.replace(/"/g,"&quot;")+'"]')}function memoAskName(){
var n=document.getElementById("mName");if(n&&n.value.trim())return true
;var t=prompt("메모에 남길 이름을 한 번만 적어 주세요.\n(이 컴퓨터에 저장되어 다음부터는 묻지 않습니다. 맨 위 「메모 쓰는 사람」 칸에서 바꿀 수 있습니다)");if(t===null||!t.trim())return false;if(n)n.value=t.trim()
;memoUser();return true}function memoForm(k,i,initial){var w=memoWrapOf(k);if(!w)return;var old=w.querySelector(".memo-form");if(old)old.remove()
;var f=document.createElement("div");f.className="memo-form"
;f.innerHTML='<textarea class="memo-ta" placeholder="메모를 여기에 쓰고 「저장」 (Ctrl+Enter도 저장, Esc = 취소)"></textarea><div class="memo-fb"><button>저장</button><button>취소</button></div>'
;var ta=f.querySelector("textarea");ta.value=initial||"";var bs=f.querySelectorAll("button");bs[0].onclick=function(){memoCommit(k,i,ta.value)}
;bs[1].onclick=function(){f.remove()};ta.addEventListener("keydown",function(e){if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault()
;memoCommit(k,i,ta.value)}if(e.key==="Escape"){e.stopPropagation();f.remove()}});var add=w.querySelector(".memo-add")
;if(add)w.insertBefore(f,add);else w.appendChild(f);ta.focus()}function memoSig(m){return(m.who||"")+"|"+m.ts}function memoFind(all,k,sig){var l=all[k]||[]
;for(var i=0;i<l.length;i++){if(memoSig(l[i])===sig)return i}return-1}function memoMutate(fn,after){function go(all){fn(all);try{
localStorage.setItem(MEMO_KEY,JSON.stringify(all))}catch(e){alert("저장 공간이 막혀 있어 메모를 저장하지 못했습니다.")}memoSyncPush();memoRerenderAll();if(after)after()}if(!SRV){
go(memoLoad());return}fetch("/api/memos",{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){
go(d&&typeof d==="object"&&!Array.isArray(d)?d:memoLoad())}).catch(function(){go(memoLoad())})}function memoCommit(k,i,t){t=(t||"").trim();var loc=memoLoad()
;if(i==null){if(!t){var w0=memoWrapOf(k);var f0=w0?w0.querySelector(".memo-form"):null;if(f0)f0.remove();return}var u=memoUser(),m={who:u.name,color:u.color,
ts:Date.now(),text:t,snap:MEMO_SNAP[k]||""};memoMutate(function(all){(all[k]=all[k]||[]).push(m)})}else{if(!loc[k]||!loc[k][i])return;if(!t){return memoDel(k,i)
}var sig=memoSig(loc[k][i]);memoMutate(function(all){var j=memoFind(all,k,sig);if(j<0){(all[k]=all[k]||[]).push(loc[k][i]);j=all[k].length-1}all[k][j].text=t
;all[k][j].edited=Date.now()})}}function memoAdd(k){memoForm(k,null,"")}function memoEdit(k,i){var all=memoLoad();if(!all[k]||!all[k][i])return
;if(!memoMine(all[k][i])){alert("다른 사람("+all[k][i].who+")이 쓴 메모는 고칠 수 없습니다. 아래 「＋댓글」로 적어 주세요.");return}memoForm(k,i,all[k][i].text)}
function memoRemove(k,sig,after){memoMutate(function(all){var j=memoFind(all,k,sig);if(j>=0){all[k].splice(j,1);if(!all[k].length)delete all[k]}},after)}
function memoDel(k,i){var all=memoLoad();if(!all[k]||!all[k][i])return;var m=all[k][i]
;if(!confirm(memoMine(m)?"내 메모를 지울까요?":"다른 사람("+m.who+")이 쓴 메모입니다. 정말 지울까요?\n\n"+(m.text||"").slice(0,80)))return;memoRemove(k,memoSig(m))}function memoInit(){
try{var u=JSON.parse(localStorage.getItem(MEMO_USER)||"null");if(u){var n=document.getElementById("mName"),c=document.getElementById("mColor")
;if(n)n.value=u.name||"";if(c&&u.color)c.value=u.color}}catch(e){}["mName","mColor"].forEach(function(id){var el=document.getElementById(id);if(el){
el.addEventListener("change",function(){memoUser();q(".memo-wrap").forEach(function(w){memoRenderOne(w.getAttribute("data-k"),w)})})
;el.addEventListener("input",function(){memoUser()})}});var targets=memoTargets();var all=memoLoad();if(memoRelocate(all))memoSave(all)
;targets.forEach(function(t){var el=t[0],k=t[1],how=t[2];var w=document.createElement("div");w.className="memo-wrap";w.setAttribute("data-k",k)
;if(how==="in")el.appendChild(w);else el.parentNode.insertBefore(w,el.nextSibling);memoRenderOne(k,w)})}function memoDelAny(k,i){var all=memoLoad()
;if(!all[k]||!all[k][i])return;var m=all[k][i],mine=memoMine(m)
;if(!confirm((mine?"내 메모를 지울까요?":"다른 사람("+m.who+")이 쓴 메모입니다. 정말 지울까요?")+"\n\n"+memoLabel(k)+"\n"+(m.text||"").slice(0,80)))return
;memoRemove(k,memoSig(m),function(){q(".memo-ovl").forEach(function(o){o.remove()});memoList()})}var MEMO_HL_ROWS=[];function hlDelAny(idx){
var r=MEMO_HL_ROWS[idx];if(!r)return;var f=r[0],id=r[1].id;var hl={};try{hl=JSON.parse(localStorage.getItem("wt_novel_hl")||"{}")||{}}catch(e){return}
var h=(hl[f]||[]).filter(function(x){return x.id===id})[0];if(!h)return
;var n=((document.getElementById("mName")||{}).value||"").trim(),mine=!!n&&(h.who||"").trim()===n;var qq=(h.parts||[]).map(function(x){return x.q
}).join(" … ").slice(0,80);if(!confirm((mine?"내 형광펜과 메모를 지울까요?":"다른 사람("+h.who+")이 그은 형광펜입니다. 정말 지울까요?")+"\n\n원작 "+h.parts[0].ch+"화: "+qq))return
;hl[f]=(hl[f]||[]).filter(function(x){return x.id!==id});if(!hl[f].length)delete hl[f];try{localStorage.setItem("wt_novel_hl",JSON.stringify(hl))}catch(e){}
if(SRV)fetch("/api/hl",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(hl)}).catch(function(){
alert("서버에 저장하지 못했습니다(서버가 꺼졌나요?). 이 컴퓨터에서는 지워졌습니다.")});try{mapMarkMemos()}catch(e){}q(".memo-ovl").forEach(function(o){o.remove()});memoList()}
function memoList(){var all=memoLoad(),rows=[];for(var k in all)all[k].forEach(function(m,i){rows.push([k,m,i])});rows.sort(function(a,b){return b[1].ts-a[1].ts
});var ovl=document.createElement("div");ovl.className="memo-ovl";ovl.onclick=function(e){if(e.target===ovl)ovl.remove()}
;var html='<div class="memo-box"><h2 style="margin-top:0">메모 모아 보기 <span class="soft" style="font-size:13px">('+rows.length+'개 · 최신순 · 자리 이름을 누르면 그곳으로 · 「지우기」는 여기서 바로)</span> <button style="float:right" onclick="this.closest(\'.memo-ovl\').remove()">닫기</button></h2>'
;if(!rows.length)html+='<p class="note">아직 메모가 없습니다. 컷·설계서·제목의 「＋메모」를 눌러 보세요.</p>';rows.forEach(function(r){var k=r[0],m=r[1],i=r[2];var d=new Date(m.ts)
;var ks=k.replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/"/g,"&quot;");var lost=memoLost(k)
;html+='<div class="memo memo-go" style="border-left-color:'+memoEsc(m.color||"#f2c94c")+'"'+(lost?"":" onclick=\"if(memoSelHas())return;memoGo('"+ks+'\')" title="누르면 이 메모가 붙은 자리로(글자를 긁으면 안 움직임)"')+'><span class="memo-x" onclick="event.stopPropagation();memoDelAny(\''+ks+"',"+i+')" title="'+(memoMine(m)?"내 메모 지우기":"다른 사람의 메모 — 한 번 더 묻습니다")+'">지우기</span><span class="memo-c" onclick="event.stopPropagation();memoCopy(\''+ks+"',"+i+',null)" title="이 메모 글을 복사">복사</span>'+(lost?'<span class="memo-k" style="color:#b03030;cursor:default" title="문서가 바뀌어 원래 자리가 없어진 메모. 내용은 그대로 남아 있습니다">⚠ 자리를 잃음 · '+memoEsc(memoLabel(k))+(m.snap?" · 「"+memoEsc(m.snap.slice(0,40))+"…」":"")+"</span>":'<span class="memo-k">'+memoEsc(memoLabel(k))+" →</span>")+'<br><b style="color:'+memoEsc(m.color||"#333")+'">'+memoEsc(m.who)+'</b><span class="memo-ts">'+(d.getMonth()+1)+"/"+d.getDate()+"</span>"+memoEsc(m.text)+(m.replies&&m.replies.length?'<div style="margin-top:4px;font-size:12.5px;color:#555">'+m.replies.map(function(r){
return"↳ <b>"+memoEsc(r.who)+"</b> "+memoEsc(r.text)}).join("<br>")+"</div>":"")+"</div>"});var eds=edLoad(),erows=Object.keys(eds).map(function(k){
return[k,eds[k]]});erows.sort(function(a,b){return b[1].ts-a[1].ts})
;if(erows.length)html+='<h3 style="margin:22px 0 6px">직접 고친 것 <span class="soft" style="font-size:13px">('+erows.length+"개 · 최신순)</span></h3>"
;erows.forEach(function(r){var k=r[0],e=r[1],d=new Date(e.ts),lost=edLost(k),ks=k.replace(/'/g,"\\'")
;html+='<div class="memo memo-go" style="border-left-color:#d9a400"'+(lost?"":" onclick=\"if(memoSelHas())return;edGo('"+ks+'\')" title="누르면 고친 자리로"')+'><span class="memo-x" onclick="event.stopPropagation();edRevert(\''+ks+'\')" title="원래 글로 되돌리기">원래대로</span><span class="memo-c" onclick="event.stopPropagation();edCopy(\''+ks+'\')" title="고친 글을 복사">복사</span>'+(lost?'<span class="memo-k ed-lost" style="cursor:default" title="문서가 바뀌어 원래 자리가 없어진 수정. 내용은 남아 있습니다">⚠ 자리를 잃음 · '+memoEsc(edLabel(k))+"</span>":'<span class="memo-k">'+memoEsc(edLabel(k))+" →</span>")+"<br><b>"+memoEsc(e.who||"이름 없음")+'</b><span class="memo-ts">'+(d.getMonth()+1)+"/"+d.getDate()+'</span><span style="color:#888;text-decoration:line-through">'+memoEsc((e.orig||"").slice(0,100))+"</span><br>→ "+memoEsc(e.text)+"</div>"
});var drows=dhLoad().slice();var dorder={};Object.keys(DH_TABS).forEach(function(k,i){dorder[k]=i});drows.sort(function(a,b){var x=a.parts[0],y=b.parts[0]
;return(dorder[x.pid]||0)-(dorder[y.pid]||0)||x.bi-y.bi})
;html+='<h3 style="margin:22px 0 6px">이 문서에 그은 형광펜 <span class="soft" style="font-size:13px">('+drows.length+"개 · 탭 순서)</span></h3>"
;if(!drows.length)html+='<p class="note">아직 없습니다. 글자를 긁고 오른쪽 클릭 → 메모를 써서 저장하면 형광펜이 그어집니다.</p>';drows.forEach(function(h){var pt=h.parts[0]
;var qq=h.parts.map(function(x){return x.q}).join(" … ");if(qq.length>120)qq=qq.slice(0,120)+"…"
;html+='<div class="memo memo-go" style="border-left-color:'+memoEsc(h.color||"#f2c94c")+'" onclick="if(memoSelHas())return;dhGo(\''+h.id+'\')" title="누르면 형광펜 자리로"><span class="memo-x" onclick="event.stopPropagation();dhDelAny(\''+h.id+'\')" title="이 형광펜과 메모 지우기">지우기</span><span class="memo-c" onclick="event.stopPropagation();dhCopy(\''+h.id+'\')" title="메모 글을 복사(메모가 없으면 긁은 글귀)">복사</span><span class="memo-k">'+memoEsc(DH_TABS[pt.pid]||pt.pid)+" 탭 →</span> <b>"+memoEsc(h.who||"")+'</b><br><span style="background:'+memoEsc(h.color||"#f2c94c")+';padding:1px 4px;border-radius:3px">'+memoEsc(qq)+"</span>"+(h.note?"<br>"+memoEsc(h.note):"")+"</div>"
});var hl={};try{hl=JSON.parse(localStorage.getItem("wt_novel_hl")||"{}")||{}}catch(e){}var hrows=[];for(var f in hl)(hl[f]||[]).forEach(function(h){
if(h&&h.parts&&h.parts.length)hrows.push([f,h])});hrows.sort(function(a,b){return a[1].parts[0].ch-b[1].parts[0].ch||a[1].parts[0].pi-b[1].parts[0].pi})
;MEMO_HL_ROWS=hrows
;html+='<h3 style="margin:22px 0 6px">원작 소설에 그은 형광펜 <span class="soft" style="font-size:13px">('+hrows.length+"개 · 화 순서 · 원작 HTML에서 긁은 것)</span></h3>"
;if(!hrows.length)html+='<p class="note">아직 없습니다. 원작 회차를 열어 글자를 긁고 오른쭉 클릭 → 메모를 써서 저장하면 형광펜이 그어집니다.</p>';hrows.forEach(function(r,idx){
var f=r[0],h=r[1],pt=h.parts[0];var qq=h.parts.map(function(x){return x.q}).join(" … ");if(qq.length>120)qq=qq.slice(0,120)+"…"
;html+='<div class="memo memo-go" style="border-left-color:'+memoEsc(h.color||"#fff176")+'" onclick="if(memoSelHas())return;window.open(\'../원작/'+encodeURI(f)+"?hl="+memoEsc(h.id)+"#c"+pt.ch+'\')" title="누르면 원작 그 자리로(새 창)"><span class="memo-x" onclick="event.stopPropagation();hlDelAny('+idx+')" title="이 형광펜과 메모 지우기">지우기</span><span class="memo-c" onclick="event.stopPropagation();hlCopy('+idx+')" title="메모 글을 복사(메모가 없으면 긁은 글귀)">복사</span><span class="memo-k">원작 '+pt.ch+"화 →</span> <b>"+memoEsc(h.who||"")+'</b><br><span style="background:'+memoEsc(h.color||"#fff176")+';padding:1px 4px;border-radius:3px">'+memoEsc(qq)+"</span>"+(h.note?"<br>"+memoEsc(h.note):"")+"</div>"
});html+="</div>";ovl.innerHTML=html;document.body.appendChild(ovl)}function memoGo(k){var w=memoWrapOf(k);if(!w){alert("이 메모의 자리는 문서에서 없어졋습니다. 내용은 남아 있습니다.")
;return}q(".memo-ovl").forEach(function(o){o.remove()});var pane=w.closest?w.closest(".pane"):null;if(pane)showTab(pane.id.replace(/^pane-/,""))
;var sb=w.closest?w.closest(".script-box"):null;if(sb)showScript(sb.id.replace(/^sb-/,""));var card=w.closest?w.closest(".bd"):null
;if(card&&card.className.indexOf("open")<0)card.className+=" open";var det=w.closest?w.closest("details"):null;if(det)det.open=true;setTimeout(function(){
w.scrollIntoView({block:"center"});w.style.outline="2px solid #f2c94c";setTimeout(function(){w.style.outline=""},1500)},80)}function mapMarkMemos(){var hl={}
;try{hl=JSON.parse(localStorage.getItem("wt_novel_hl")||"{}")||{}}catch(e){return}var cnt={},files={};for(var f in hl)(hl[f]||[]).forEach(function(h){
if(h&&h.parts&&h.parts[0]){var c=h.parts[0].ch;cnt[c]=(cnt[c]||0)+1;files[c]=f}});var chs=Object.keys(cnt).map(Number).sort(function(a,b){return a-b})
;if(!document.getElementById("mapMemoCss")){var st=document.createElement("style");st.id="mapMemoCss"
;st.textContent="#pane-map .strip{padding-top:15px}.cell{position:relative}"+".cell.hasmemo{border:2px solid #e65100;width:17px;height:17px;line-height:17px;font-weight:bold;color:#000;box-shadow:0 0 0 1px #fff inset}"+'.cell.hasmemo::before{content:"★";position:absolute;top:-17px;left:50%;transform:translateX(-50%);font-size:15px;line-height:1;color:#e65100;text-shadow:0 0 2px #fff,0 0 2px #fff,0 1px 0 #fff}'+".memo-chips{margin:6px 0 10px;font-size:13px;line-height:2.1}.memo-chips a{display:inline-block;background:#e65100;color:#fff;text-decoration:none;padding:0 10px;border-radius:12px;margin:0 4px 4px 0;font-weight:bold}.memo-chips a small{font-weight:normal;opacity:.9;margin-left:4px}"
;document.head.appendChild(st)}q("a.cell").forEach(function(a){var m=/[?&]r=(\d+)#/.exec(a.getAttribute("href")||"");if(!m)return;var c=m[1]
;if(!a.getAttribute("data-t"))a.setAttribute("data-t",a.title);a.className=a.className.replace(/\s*hasmemo/g,"");if(cnt[c]){a.className+=" hasmemo"
;a.title=a.getAttribute("data-t")+" — 형광펜 메모 "+cnt[c]+"개(누르면 원작에서 보임)"}else a.title=a.getAttribute("data-t")});var pane=document.getElementById("pane-map")
;if(!pane)return;var box=document.getElementById("mapMemoChips");if(!box){box=document.createElement("div");box.id="mapMemoChips";box.className="memo-chips"
;pane.insertBefore(box,pane.firstChild.nextSibling)}if(!chs.length){
box.innerHTML='<span class="note">원작 소설에 형광펜 메모를 단 회차가 아직 없습니다. 메모를 달면 여기 단추와 지도 칸 위 ★로 표시됩니다.</span>';return}
var h='<b style="color:#e65100">★ 형광펜 메모가 있는 회차 '+chs.length+'개</b> <span class="note">(단추를 누르면 원작 그 회차로 · 지도에서는 칸 위 ★와 주황 테두리 · 숫자는 메모 개수)</span><br>'
;chs.forEach(function(c){var a0=Math.floor((c-1)/50)*50+1;var f=files[c]||"원작_"+("00"+a0).slice(-3)+"-"+("00"+(a0+49)).slice(-3)+".html"
;h+='<a href="../원작/'+encodeURI(f)+"?r="+c+"#c"+c+'" target="_blank">'+c+"화<small>"+cnt[c]+"</small></a>"});box.innerHTML=h}
var DH_KEY="wt_doc_hl",DH_TABS=__DH_TABS__;var DH_COLORS=["#f2c94c","#fff176","#a5d6a7","#90caf9","#f8bbd0","#ffcc80","#ce93d8"]
;var DH_BLOCK="p,li,td,th,h1,h2,h3,h4,.gc-line,.gc-pic,.gc-cap,.gc-note,.gc-sfx,.gc-sec,.gc-chg,.bh,.summary,dt,dd,blockquote,pre"
;var DH_CSS="mark.dh{padding:0;border-radius:2px;color:inherit;cursor:pointer}mark.dh.dh-on{outline:2px solid #e65100}"+"#hlNote{position:absolute;z-index:70;width:340px;max-width:92vw;background:#fffef7;border:1px solid #c9b46a;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.25);padding:8px 10px;display:none;font-size:13.5px;line-height:1.5}"+"#hlNote .hn-head{display:flex;gap:6px;align-items:baseline;margin-bottom:6px}#hlNote .hn-q{padding:1px 5px;border-radius:3px;flex:1;color:#222}#hlNote .hn-who{color:#666;font-size:12px;white-space:nowrap}"+"#hlNote .hn-colors{margin:2px 0 6px;font-size:12px;color:#666}#hlNote .hl-sw{display:inline-block;width:18px;height:18px;border-radius:50%;margin:0 4px 0 0;vertical-align:middle;cursor:pointer;border:2px solid #fff;box-shadow:0 0 0 1px #bbb}#hlNote .hl-sw.me{box-shadow:0 0 0 2px #e65100}"+"#hlNote .hn-ta{width:100%;box-sizing:border-box;min-height:72px;font-family:inherit;font-size:13.5px;line-height:1.5;padding:6px;border:1px solid #c9d2dc;border-radius:4px;resize:vertical;background:#fff}"+"#hlNote .hn-btns{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}#hlNote .sp{flex:1}#hlNote button{padding:3px 9px;font-size:12.5px}#hlNote .hn-view{white-space:pre-wrap;padding:4px 0;color:#222}"+"#hlTip{position:absolute;z-index:65;max-width:340px;background:#2b2b2b;color:#fff;border-radius:6px;padding:7px 10px;font-size:13px;line-height:1.5;box-shadow:0 3px 10px rgba(0,0,0,.3);display:none;pointer-events:none;white-space:pre-wrap;word-break:break-word}#hlTip .tw{color:#ffd54f;font-size:11.5px;margin-bottom:2px}"+"#hlTab{position:fixed;right:0;top:45%;z-index:41;background:#2b4a6f;color:#fff;padding:10px 8px;border-radius:8px 0 0 8px;font-size:13px;line-height:1.3;text-align:center;cursor:pointer;box-shadow:-1px 1px 6px rgba(0,0,0,.3)}"+"#hlPanel{position:fixed;top:0;right:0;bottom:0;width:460px;max-width:94vw;background:#fff;border-left:1px solid #c9d2dc;box-shadow:-3px 0 12px rgba(0,0,0,.12);z-index:60;display:none;flex-direction:column;font-size:14px;color:#1a1a1a}"+"body.hlopen #hlPanel{display:flex}body.hlopen{padding-right:470px}body.hlopen.hlwide #hlPanel{width:700px}body.hlopen.hlwide{padding-right:710px}@media (max-width:1250px){body.hlopen,body.hlopen.hlwide{padding-right:0}}"+".hl-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#2b4a6f;color:#fff;font-size:15px}.hl-head .sp{flex:1}.hl-head button{padding:3px 9px}"+".hl-tools{padding:8px 12px;border-bottom:1px solid #e3e8ee;font-size:13px;color:#555;line-height:1.5}"+".hl-list{flex:1;overflow:auto;padding:8px 12px 40px}.hl-ch{font-weight:bold;color:#2b6cb0;margin:14px 0 6px;font-size:15px;border-bottom:2px solid #eef4fb}"+".hl-item{border-left:6px solid #ddd;background:#fafaf8;margin:0 0 10px;padding:8px 10px;border-radius:0 6px 6px 0}.hl-item.hl-on{outline:2px solid #e65100}"+".hl-meta{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#555;margin-bottom:6px}.hl-meta .sp{flex:1}.hl-meta a{color:#2b6cb0;text-decoration:none;margin-left:6px}.hl-lost{color:#b03030;font-weight:bold}"+".hl-q{padding:4px 6px;border-radius:3px;font-size:14px;line-height:1.6;cursor:pointer;color:#222}"+".hl-note{width:100%;box-sizing:border-box;margin-top:6px;min-height:60px;font-family:inherit;font-size:14px;line-height:1.5;padding:6px;border:1px solid #c9d2dc;border-radius:4px;resize:vertical}"+".hl-notev{margin-top:6px;white-space:pre-wrap;font-size:13.5px}.hl-empty{color:#666;font-size:13px;line-height:1.6}"+"@media print{#hlPanel,#hlTab,#hlNote,#hlTip{display:none!important}body.hlopen{padding-right:0}}"
;function dhEsc(s){return memoEsc(s==null?"":s)}function dhLoadAll(){try{return JSON.parse(localStorage.getItem(DH_KEY)||"{}")||{}}catch(e){return{}}}
function dhLoad(){return dhLoadAll().doc||[]}function dhSave(list){var d=dhLoadAll();d.doc=list;try{localStorage.setItem(DH_KEY,JSON.stringify(d))}catch(e){
alert("저장 공간이 막혀 있어 형광펜을 저장하지 못했습니다.")}dhSyncPush()}function dhMutate(fn,after){function go(list){var out=fn(list.slice());if(!out)out=list;dhSave(out)
;dhRenderAll();if(after)after()}if(!SRV){go(dhLoad());return}fetch("/api/dochl",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()
}).then(function(d){go(d&&d.doc||[])}).catch(function(){go(dhLoad())})}function dhSyncPull(cb){if(!SRV){if(cb)cb(false);return}fetch("/api/dochl",{
cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){var s=JSON.stringify(d||{})
;var ch=s!==(localStorage.getItem(DH_KEY)||"{}");if(ch){try{localStorage.setItem(DH_KEY,s)}catch(e){}}dhSrvOld(false);if(cb)cb(ch)}).catch(function(){
dhSrvOld(true);if(cb)cb(false)})}function dhSyncPush(){if(!SRV)return;fetch("/api/dochl",{method:"POST",headers:{"Content-Type":"application/json"},
body:localStorage.getItem(DH_KEY)||"{}"}).then(function(r){dhSrvOld(!r.ok)}).catch(function(){alert("서버에 저장하지 못했습니다(서버가 꺼졌나요?). 이 컴퓨터에는 남아 있습니다.")})}
function dhSrvOld(old){var el=document.getElementById("dhSync");if(!el)return;if(!SRV){el.textContent="";return}
el.textContent=old?"(문서 형광펜은 이 컴퓨터에만 — 서버가 옛 버전, 다시 켜면 연동)":""}function dhMine(h){
var n=((document.getElementById("mName")||{}).value||"").trim(),w=(h.who||"").trim();return n?w===n:w===""||w==="이름 없음"}function dhIndex(){
q("[data-dk]").forEach(function(el){el.removeAttribute("data-dk")});q(".pane").forEach(function(pane){var pid=pane.id.replace(/^pane-/,""),i=0
;Array.prototype.slice.call(pane.querySelectorAll(DH_BLOCK)).forEach(function(el){if(el.querySelector(DH_BLOCK))return
;if(el.closest(".memo-wrap,.memo-ovl,.fbar,button,#hlPanel,#hlNote,.legend"))return;if(!el.textContent.trim())return;el.setAttribute("data-dk",pid+":"+i++)})})}
function dhBlocks(pid){return Array.prototype.slice.call(document.querySelectorAll('[data-dk^="'+pid+':"]'))}function dhBlock(pid,bi){
return document.querySelector('[data-dk="'+pid+":"+bi+'"]')}function dhOffset(p,node,off){var r=document.createRange();r.selectNodeContents(p)
;r.setEnd(node,off);return r.toString().length}function dhFromSelection(){var sel=window.getSelection();if(!sel||sel.rangeCount===0||sel.isCollapsed)return null
;var r=sel.getRangeAt(0);function blockOf(n){while(n&&n.nodeType!==1)n=n.parentNode;return n&&n.closest?n.closest("[data-dk]"):null}
var bs=blockOf(r.startContainer),be=blockOf(r.endContainer);if(!bs||!be)return null;var pid=bs.getAttribute("data-dk").split(":")[0]
;if(be.getAttribute("data-dk").split(":")[0]!==pid)return null;var all=dhBlocks(pid),a=all.indexOf(bs),b=all.indexOf(be);if(a<0||b<0||b<a)return null
;var parts=[];for(var i=a;i<=b;i++){var p=all[i],len=p.textContent.length
;var s=i===a?dhOffset(p,r.startContainer,r.startOffset):0,e=i===b?dhOffset(p,r.endContainer,r.endOffset):len;if(e>s)parts.push({pid:pid,
bi:parseInt(p.getAttribute("data-dk").split(":")[1],10),s:s,e:e,q:p.textContent.slice(s,e)})}return parts.length?parts:null}function dhWrap(p,s,e,id,color){
var walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,null,false),pos=0,nodes=[],n;while(n=walker.nextNode()){var L=n.nodeValue.length
;if(pos+L>s&&pos<e)nodes.push([n,pos]);pos+=L;if(pos>=e)break}nodes.forEach(function(it){
var t=it[0],base=it[1],L=t.nodeValue.length,a=Math.max(0,s-base),b=Math.min(L,e-base);if(b<L)t.splitText(b);if(a>0)t=t.splitText(a)
;var m=document.createElement("mark");m.className="dh";m.setAttribute("data-hid",id);m.style.background=color;m.onmouseenter=function(){dhTipShow(id,m)}
;m.onmouseleave=dhTipHide;t.parentNode.insertBefore(m,t);m.appendChild(t)})}function dhUnwrap(p){
Array.prototype.slice.call(p.querySelectorAll("mark.dh")).forEach(function(m){var par=m.parentNode;while(m.firstChild)par.insertBefore(m.firstChild,m)
;par.removeChild(m)});p.normalize()}function dhRenderAll(){var seen={};q("mark.dh").forEach(function(m){var p=m.closest("[data-dk]")
;if(p)seen[p.getAttribute("data-dk")]=p});for(var k in seen)dhUnwrap(seen[k]);var list=dhLoad(),moved=false;list.forEach(function(h){
(h.parts||[]).forEach(function(pt){var p=dhBlock(pt.pid,pt.bi);var ok=!!(p&&p.textContent.slice(pt.s,pt.e)===pt.q);if(!ok&&pt.q){var cand=dhBlocks(pt.pid)
;for(var i=0;i<cand.length;i++){var at=cand[i].textContent.indexOf(pt.q);if(at>=0){p=cand[i];pt.bi=parseInt(p.getAttribute("data-dk").split(":")[1],10);pt.s=at
;pt.e=at+pt.q.length;ok=true;moved=true;break}}}pt.lost=!ok;if(ok)dhWrap(p,pt.s,pt.e,h.id,h.color)})});if(moved){var d=dhLoadAll();d.doc=list;try{
localStorage.setItem(DH_KEY,JSON.stringify(d))}catch(e){}}dhPanelRender()}function dhCreate(parts,color,note){dhSnap();var u=memoUser();var h={
id:"d"+Date.now().toString(36)+Math.floor(Math.random()*1e3).toString(36),parts:parts,color:color||u.color,who:u.name,note:note||"",ts:Date.now()};try{
window.getSelection().removeAllRanges()}catch(e){}dhMutate(function(list){list.push(h);return list});return h}var DH_UNDO=[],DH_REDO=[];function dhMineJson(){
return JSON.stringify(dhLoad().filter(dhMine))}function dhSnap(){DH_UNDO.push(dhMineJson());if(DH_UNDO.length>100)DH_UNDO.shift();DH_REDO.length=0}
function dhRestore(json){var mine=JSON.parse(json);dhNoteCancel();dhMutate(function(list){return list.filter(function(h){return!dhMine(h)}).concat(mine)})}
function dhUndo(){if(!DH_UNDO.length)return;DH_REDO.push(dhMineJson());if(DH_REDO.length>100)DH_REDO.shift();dhRestore(DH_UNDO.pop())}function dhRedo(){
if(!DH_REDO.length)return;DH_UNDO.push(dhMineJson());if(DH_UNDO.length>100)DH_UNDO.shift();dhRestore(DH_REDO.pop())}function dhTipShow(id,m){
var h=dhLoad().filter(function(v){return v.id===id})[0];if(!h)return;var tip=document.getElementById("hlTip");if(!tip){tip=document.createElement("div")
;tip.id="hlTip";document.body.appendChild(tip)}var d=new Date(h.ts)
;tip.innerHTML='<div class="tw">'+dhEsc(h.who||"이름 없음")+" · "+(d.getMonth()+1)+"/"+d.getDate()+(h.note?" · 오른쪽 클릭 → 복사·댓글":" · 오른쪽 클릭으로 메모 쓰기")+"</div>"+(h.note?dhEsc(h.note):'<span style="color:#bbb">(메모 없음)</span>')
;tip.style.display="block";tip.style.left="0px";tip.style.top="0px";var rc=m.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight
;var left=Math.max(6,Math.min(window.scrollX+rc.left,window.scrollX+window.innerWidth-tw-10));var top=window.scrollY+rc.top-th-8
;if(rc.top-th-8<48)top=window.scrollY+rc.bottom+8;tip.style.left=left+"px";tip.style.top=top+"px"}function dhTipHide(){var tip=document.getElementById("hlTip")
;if(tip)tip.style.display="none"}function dhBoxEl(){var box=document.getElementById("hlNote");if(!box){box=document.createElement("div");box.id="hlNote"
;document.body.appendChild(box);box.addEventListener("mousedown",function(e){e.stopPropagation()});box.addEventListener("mouseup",function(e){
e.stopPropagation()});box.addEventListener("contextmenu",function(e){e.stopPropagation()})}return box}function dhBoxPlace(box,x,y){
var W=Math.min(340,window.innerWidth-24);var left=Math.max(8,Math.min(x,window.scrollX+window.innerWidth-W-16));box.style.left=left+"px";box.style.top=y+6+"px"
;box.style.display="block";var ta=document.getElementById("hnTa");if(ta){ta.focus();var L=ta.value.length;try{ta.setSelectionRange(L,L)}catch(e){}}}
function dhNoteNew(parts,x,y){var box=dhBoxEl();if(box.style.display==="block")dhNoteFlush();var u=memoUser(),qq=parts.map(function(p){return p.q}).join(" … ")
;if(qq.length>90)qq=qq.slice(0,90)+"…";box._id=null;box._pending=parts;box._color=u.color
;box.innerHTML='<div class="hn-head"><span class="hn-q" style="background:'+dhEsc(u.color)+'">'+dhEsc(qq)+'</span><span class="hn-who">'+dhEsc(u.name)+"</span></div>"+'<div class="hn-colors">'+DH_COLORS.map(function(c){
return'<span class="hl-sw'+(c.toLowerCase()===(u.color||"").toLowerCase()?" me":"")+'" data-c="'+c+'" style="background:'+c+'" onclick="dhPendColor(\''+c+'\')" title="형광펜 색"></span>'
}).join("")+" 색</div>"+'<textarea class="hn-ta" id="hnTa" placeholder="메모를 쓰고 저장하면 이 글귀에 형광펜이 그어집니다. 비워 두면 아무것도 안 남습니다"></textarea>'+'<div class="hn-btns"><button onclick="dhNoteHide()">저장(형광펜 긋기)</button><button onclick="dhNoteCancel()">취소</button></div>'
;dhBoxPlace(box,x,y)}function dhPendColor(c){var box=document.getElementById("hlNote");if(!box)return;box._color=c;var qel=box.querySelector(".hn-q")
;if(qel)qel.style.background=c;Array.prototype.slice.call(box.querySelectorAll(".hl-sw")).forEach(function(s){
s.className="hl-sw"+((s.getAttribute("data-c")||"").toLowerCase()===c.toLowerCase()?" me":"")})}function dhNoteCancel(){
var box=document.getElementById("hlNote");if(!box)return;box._pending=null;box._id=null;box.style.display="none"}function dhNoteBox(id,x,y){
var h=dhLoad().filter(function(v){return v.id===id})[0];if(!h)return;var box=dhBoxEl()
;if(box.style.display==="block"&&(box._pending||box._id&&box._id!==id))dhNoteFlush();box._pending=null;var mine=dhMine(h),qq=h.parts.map(function(p){return p.q
}).join(" … ");if(qq.length>90)qq=qq.slice(0,90)+"…"
;var html='<div class="hn-head"><span class="hn-q" style="background:'+dhEsc(h.color)+'">'+dhEsc(qq)+'</span><span class="hn-who">'+dhEsc(h.who)+(mine?"":" (다른 사람)")+"</span></div>"
;if(mine){html+='<div class="hn-colors">'+DH_COLORS.map(function(c){
return'<span class="hl-sw'+(c.toLowerCase()===(h.color||"").toLowerCase()?" me":"")+'" style="background:'+c+'" onclick="dhColor(\''+id+"','"+c+'\')" title="이 형광펜 색 바꾸기"></span>'
}).join("")+" 색</div>";html+='<textarea class="hn-ta" id="hnTa" placeholder="메모를 여기에. 다른 곳을 누르면 저장됩니다">'+dhEsc(h.note||"")+"</textarea>"}else{
html+='<div class="hn-view">'+(h.note?dhEsc(h.note):'<span style="color:#999">(메모 없음)</span>')+"</div>"}
html+=dhRepsHtml(h)+'<div class="hn-btns"><input type="text" id="hnRep" placeholder="댓글 쓰기 (Enter)" style="flex:1;font-family:inherit;font-size:12.5px;padding:3px 6px" onkeydown="if(event.key===\'Enter\'){dhRepAdd(\''+id+"',this.value);}\"><button onclick=\"dhRepAdd('"+id+"',document.getElementById('hnRep').value)\">댓글</button></div>"
;html+='<div class="hn-btns">'+(mine?'<button onclick="dhNoteHide()">저장하고 닫기</button>':'<button onclick="dhNoteHide()">닫기</button>')+"<button onclick=\"dhCopy('"+id+'\')" title="메모 글을 복사(메모가 없으면 긁은 글귀)">복사</button><button onclick="dhDel(\''+id+"')\">형광펜 지우기</button><button onclick=\"dhOpen();dhFocus('"+id+"',false)\">패널에서 보기</button></div>"
;box.innerHTML=html;box._id=id;dhBoxPlace(box,x,y)}function dhRepsHtml(h){var reps=h.replies||[];if(!reps.length)return""
;return'<div class="hn-reps">'+reps.map(function(r,j){
return'<div class="memo-rep" style="border-left-color:'+dhEsc(r.color||"#bbb")+'"><span class="memo-x" onclick="dhRepDel(\''+h.id+"',"+j+')">지우기</span><b>'+dhEsc(r.who)+'</b> <span class="memo-ts">'+memoDate(r.ts)+"</span>"+dhEsc(r.text)+"</div>"
}).join("")+"</div>"}function dhRepAdd(id,t){t=(t||"").trim();if(!t)return;var u=memoUser();dhMutate(function(list){list.forEach(function(h){if(h.id===id){
h.replies=h.replies||[];h.replies.push({who:u.name,color:u.color,ts:Date.now(),text:t})}});return list},function(){var b=document.getElementById("hlNote")
;if(b&&b.style.display==="block"&&b._id===id)dhNoteBox(id,parseInt(b.style.left,10),parseInt(b.style.top,10)-6)})}function dhRepDel(id,j){
var h=dhLoad().filter(function(x){return x.id===id})[0];if(!h||!(h.replies||[])[j])return;var r=h.replies[j]
;if(!confirm(dhMine(r)?"내 댓글을 지울까요?":"다른 사람("+r.who+")의 댓글입니다. 정말 지울까요?"))return;var sig=(r.who||"")+"|"+r.ts;dhMutate(function(list){list.forEach(function(x){
if(x.id===id)x.replies=(x.replies||[]).filter(function(y){return(y.who||"")+"|"+y.ts!==sig})});return list},function(){var b=document.getElementById("hlNote")
;if(b&&b.style.display==="block"&&b._id===id)dhNoteBox(id,parseInt(b.style.left,10),parseInt(b.style.top,10)-6)})}function dhNoteFlush(){
var box=document.getElementById("hlNote"),ta=document.getElementById("hnTa");if(!box||!ta)return;if(box._pending){var t=ta.value.trim(),parts=box._pending
;box._pending=null;if(t)dhCreate(parts,box._color,t);return}if(!box._id)return;var h=dhLoad().filter(function(v){return v.id===box._id})[0];if(!h)return
;if((h.note||"")!==ta.value){dhNote(box._id,ta.value)}}function dhNoteHide(){var box=document.getElementById("hlNote")
;if(!box||box.style.display!=="block")return;dhNoteFlush();box.style.display="none";box._id=null;box._pending=null}function dhColor(id,c){dhNoteFlush();dhSnap()
;dhMutate(function(list){list.forEach(function(h){if(h.id===id&&dhMine(h))h.color=c});return list},function(){var b=document.getElementById("hlNote")
;if(b&&b.style.display==="block")dhNoteBox(id,parseInt(b.style.left,10),parseInt(b.style.top,10)-6)})}function dhNote(id,v){var h0=dhLoad().filter(function(x){
return x.id===id})[0];if(!h0)return;if(!dhMine(h0)){alert("다른 사람("+h0.who+")의 메모는 고칠 수 없습니다. 댓글로 적어 주세요.");return}if((h0.note||"")===v)return;dhSnap()
;dhMutate(function(list){var found=false;list.forEach(function(h){if(h.id===id){h.note=v;h.edited=Date.now();found=true}});if(!found){h0.note=v;list.push(h0)}
return list})}function dhDel(id){var h=dhLoad().filter(function(x){return x.id===id})[0];if(!h)return
;if(!confirm(dhMine(h)?"내 형광펜과 메모를 지울까요? (Ctrl+Z로 되돌릴 수 있습니다)":"다른 사람("+h.who+")이 그은 형광펜입니다. 정말 지울까요?"))return;var b=document.getElementById("hlNote");if(b){
b.style.display="none";b._id=null}dhSnap();dhMutate(function(list){return list.filter(function(x){return x.id!==id})})}function dhDelAny(id){
var h=dhLoad().filter(function(x){return x.id===id})[0];if(!h)return;var qq=h.parts.map(function(x){return x.q}).join(" … ").slice(0,80)
;if(!confirm((dhMine(h)?"내 형광펜과 메모를 지울까요?":"다른 사람("+h.who+")이 그은 형광펜입니다. 정말 지울까요?")+"\n\n"+(DH_TABS[h.parts[0].pid]||"")+": "+qq))return
;dhMutate(function(list){return list.filter(function(x){return x.id!==id})},function(){q(".memo-ovl").forEach(function(o){o.remove()});memoList()})}
function dhGo(id){var h=dhLoad().filter(function(x){return x.id===id})[0];if(!h)return;q(".memo-ovl").forEach(function(o){o.remove()});showTab(h.parts[0].pid)
;try{localStorage.setItem("wt_tab",h.parts[0].pid)}catch(e){}var m=document.querySelector('mark.dh[data-hid="'+id+'"]');if(!m){
alert("본문에서 자리를 찾지 못했습니다(문서가 바뀐 듯). 글귀로 찾아 주세요.");return}var card=m.closest(".bd");if(card&&card.className.indexOf("open")<0)card.className+=" open"
;var sb=m.closest(".script-box");if(sb)showScript(sb.id.replace(/^sb-/,""));var det=m.closest("details");if(det)det.open=true;setTimeout(function(){
m.scrollIntoView({block:"center"});q('mark.dh[data-hid="'+id+'"]').forEach(function(x){x.classList.add("dh-on");setTimeout(function(){
x.classList.remove("dh-on")},1600)})},60)}function dhFocus(id,edit){var it=document.getElementById("dhi-"+id);if(!it)return;it.scrollIntoView({block:"center"})
;it.classList.add("hl-on");setTimeout(function(){it.classList.remove("hl-on")},1600);if(edit){var ta=it.querySelector("textarea");if(ta)ta.focus()}}
function dhPanelEl(){var pn=document.getElementById("hlPanel");if(pn)return pn;pn=document.createElement("div");pn.id="hlPanel"
;pn.innerHTML='<div class="hl-head"><b>형광펜 메모</b> <span id="dhCnt" style="font-size:12.5px;opacity:.85"></span><span class="sp"></span><button onclick="dhWide()" title="패널 넓게/좁게">넓게</button><button onclick="dhClose()">닫기 ✕</button></div>'+'<div class="hl-tools">긁고 → <b>오른쪽 클릭</b> → 메모를 써서 저장하면 형광펜(색·이름은 맨 위 「메모 쓰는 사람」) · 마우스를 올리면 메모가 뜸 · 여기서도 고치고 지울 수 있습니다 · <b>Esc</b> = 이 패널 닫기/열기 · <b>Ctrl+Z</b> 되돌리기 / <b>Ctrl+Shift+Z</b> 다시(각 100단계, 내 것만). 원작 소설의 형광펜은 「메모 모아 보기」에.</div>'+'<div id="dhList" class="hl-list"></div>'
;document.body.appendChild(pn);return pn}function dhOpen(){dhPanelEl();document.body.classList.add("hlopen");try{
if(localStorage.getItem("wt_dh_wide")==="1")document.body.classList.add("hlwide");localStorage.setItem("wt_dh_open","1")}catch(e){}
var t=document.getElementById("hlTab");if(t)t.style.display="none";dhPanelRender()}function dhClose(){document.body.classList.remove("hlopen");try{
localStorage.setItem("wt_dh_open","0")}catch(e){}var t=document.getElementById("hlTab");if(t)t.style.display="block"}function dhToggle(){
if(document.body.classList.contains("hlopen"))dhClose();else dhOpen()}function dhWide(){var on=document.body.classList.toggle("hlwide");try{
localStorage.setItem("wt_dh_wide",on?"1":"0")}catch(e){}}function dhPanelRender(){var box=document.getElementById("dhList");if(!box)return;var order={}
;Object.keys(DH_TABS).forEach(function(k,i){order[k]=i});var list=dhLoad().slice().sort(function(a,b){var x=a.parts[0],y=b.parts[0]
;return(order[x.pid]||0)-(order[y.pid]||0)||x.bi-y.bi||x.s-y.s});var cnt=document.getElementById("dhCnt");if(cnt)cnt.textContent="이 문서 "+list.length+"개 · 탭 순서"
;if(!list.length){
box.innerHTML='<p class="hl-empty">아직 없습니다.<br>① 글자를 마우스로 긁고 → ② 그 위에서 <b>오른쪽 클릭</b> → ③ 뜨는 칸에 메모를 쓰고 저장(또는 다른 곳 클릭)하면 <b>그때 형광펜</b>이 그어집니다. 비워 두면 아무것도 안 남습니다.<br>형광펜 위에서 오른쪽 클릭하면 그 메모를 고치거나 지울 수 있고, 여기 패널에서도 됩니다. 글귀를 누르면 본문 그 자리로. <b>Esc</b> = 이 패널 닫기/열기.</p>'
;return}var html="",last="";list.forEach(function(h){var pt=h.parts[0];if(pt.pid!==last){html+='<div class="hl-ch">'+dhEsc(DH_TABS[pt.pid]||pt.pid)+"</div>"
;last=pt.pid}var qq=h.parts.map(function(x){return x.q}).join(" … ");if(qq.length>160)qq=qq.slice(0,160)+"…";var d=new Date(h.ts),lost=h.parts.some(function(x){
return x.lost})
;html+='<div class="hl-item" id="dhi-'+h.id+'" style="border-left-color:'+dhEsc(h.color)+'">'+'<div class="hl-meta"><b>'+dhEsc(h.who)+"</b><span>"+(d.getMonth()+1)+"/"+d.getDate()+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+"</span>"+(lost?'<span class="hl-lost">자리 못 찾음</span>':"")+'<span class="sp"></span><a href="#" onclick="dhGo(\''+h.id+'\');return false;">본문으로</a><a href="#" onclick="dhCopy(\''+h.id+'\');return false;" title="메모 글을 복사(메모가 없으면 긁은 글귀)">복사</a><a href="#" onclick="dhDel(\''+h.id+'\');return false;" title="'+(dhMine(h)?"내 것 지우기":"다른 사람 것 — 한 번 더 묻습니다")+'">지우기</a></div>'+'<div class="hl-q" style="background:'+dhEsc(h.color)+'" onclick="if(memoSelHas())return;dhGo(\''+h.id+'\')" title="누르면 본문으로(글자를 긁으면 안 움직임)">'+dhEsc(qq)+"</div>"+(dhMine(h)?'<textarea class="hl-note" placeholder="메모를 여기에 — 쓰고 다른 곳을 누르면 저장" onchange="dhNote(\''+h.id+"',this.value)\">"+dhEsc(h.note||"")+"</textarea>":h.note?'<div class="hl-notev">'+dhEsc(h.note)+"</div>":'<div class="hl-notev" style="color:#aaa">(메모 없음)</div>')+dhRepsHtml(h)+'<div style="display:flex;gap:4px;margin-top:4px"><input type="text" placeholder="댓글 쓰기 (Enter)" style="flex:1;font-family:inherit;font-size:12.5px;padding:3px 6px" onkeydown="if(event.key===\'Enter\'){dhRepAdd(\''+h.id+"',this.value);}\"></div></div>"
});box.innerHTML=html}function dhInit(){var st=document.createElement("style");st.textContent=DH_CSS;document.head.appendChild(st)
;var tab=document.createElement("div");tab.id="hlTab";tab.title="형광펜 메모 패널 열기";tab.innerHTML="형광펜<br>메모";tab.onclick=dhOpen;document.body.appendChild(tab)
;dhIndex();dhRenderAll();document.addEventListener("contextmenu",function(e){
if(e.target.closest&&e.target.closest("#hlNote,#hlPanel,.top,.memo-ovl,input,textarea,button,select"))return
;var sel=window.getSelection(),parts=sel&&!sel.isCollapsed?dhFromSelection():null;if(parts){e.preventDefault();dhNoteNew(parts,e.pageX,e.pageY);return}
var m=e.target.closest?e.target.closest("mark.dh"):null;if(m){e.preventDefault();dhTipHide();dhNoteBox(m.getAttribute("data-hid"),e.pageX,e.pageY);return}
var ed=e.target.closest?e.target.closest(".ed-on"):null;if(ed&&ed.getAttribute("data-ek")){e.preventDefault();edRevert(ed.getAttribute("data-ek"));return}})
;window.addEventListener("scroll",dhTipHide,{passive:true});document.addEventListener("mousedown",function(e){
if(e.target.closest&&e.target.closest("#hlNote"))return;dhNoteHide()});document.addEventListener("keydown",function(e){
var inBox=e.target&&(e.target.tagName==="TEXTAREA"||e.target.tagName==="INPUT")
;if((e.ctrlKey||e.metaKey)&&!inBox&&(e.key==="z"||e.key==="Z"||e.key==="y"||e.key==="Y")){e.preventDefault()
;if(e.shiftKey||e.key==="y"||e.key==="Y")dhRedo();else dhUndo();return}if(e.key!=="Escape")return;var b=document.getElementById("hlNote")
;if(b&&b.style.display==="block"){if(b._pending)dhNoteCancel();else dhNoteHide();return}var ov=q(".memo-ovl");if(ov.length){ov.forEach(function(o){o.remove()})
;return}dhToggle()});dhSyncPull(function(ch){if(ch)dhRenderAll()})}var ED_KEY="wt_doc_edits"
;var ED_BLOCK="td,th,li,p,h1,h2,h3,h4,h5,h6,dt,dd,summary,caption,figcaption,label,legend"
;var ED_SKIP=".top,.tab,.memo-wrap,.memo-ovl,.memo-add,.memo-box,#myNote,#myNoteTab,#hlPanel,#hlNote,.hn-box,#pane-visit,#pane-trash,#pane-board,#pane-meet,.fbar,.legend,button,input,textarea,select,a,.ed-bar,.pbtn,.gc-cut,[contenteditable=true]"

;var ED_CSS='.ed-on{background:#fff3cd;outline:1px dashed #d9a400;border-radius:3px}.ed-on::after{content:" ✎";color:#b8860b;font-size:11px}'+"[contenteditable=true].ed-edit{outline:2px solid #2b6cb0;background:#fff;border-radius:3px;box-shadow:0 0 0 4px #e3edf9;min-width:40px}"+".ed-lost{color:#b03030}"+".ed-bar{position:absolute;z-index:60;background:#1f2a3a;color:#fff;border-radius:6px;padding:6px 8px;font-size:12.5px;box-shadow:0 3px 12px rgba(0,0,0,.3);display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:560px;user-select:none}"+".ed-bar button{font-size:12.5px;padding:3px 10px;border-radius:4px;border:0;cursor:pointer}.ed-bar .ok{background:#2f9e44;color:#fff;font-weight:700}.ed-bar .no{background:#666;color:#fff}.ed-bar label{cursor:pointer}.ed-bar .hint{opacity:.75;font-size:11.5px}"
;function edNorm(s){return String(s||"").replace(/\s+/g," ").trim()}function edHash(s){var h=5381;for(var i=0;i<s.length;i++){h=(h<<5)+h+s.charCodeAt(i)|0}
return(h>>>0).toString(36)+"_"+s.length}function edLoad(){try{return JSON.parse(localStorage.getItem(ED_KEY)||"{}")||{}}catch(e){return{}}}
function edLocal(all){try{localStorage.setItem(ED_KEY,JSON.stringify(all))}catch(e){alert("저장 공간이 막혀 있어 고친 글을 저장하지 못했습니다.")}}function edPush(){if(!SRV)return
;fetch("/api/edits",{method:"POST",headers:{"Content-Type":"application/json"},body:localStorage.getItem(ED_KEY)||"{}"}).catch(function(){
alert("서버에 저장하지 못했습니다(서버가 꺼졌나요?). 이 컴퓨터에는 남아 있습니다.")})}function edPull(cb){if(!SRV){if(cb)cb(false);return}fetch("/api/edits",{cache:"no-store"
}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){var s=JSON.stringify(d||{});var ch=s!==(localStorage.getItem(ED_KEY)||"{}");if(ch){try{
localStorage.setItem(ED_KEY,s)}catch(e){}}if(cb)cb(ch)}).catch(function(){if(cb)cb(false)})}function edMutate(fn,after){function go(all){fn(all);edLocal(all)
;edPush();edApplyAll();if(after)after()}if(!SRV){go(edLoad());return}fetch("/api/edits",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()
}).then(function(d){go(d&&typeof d==="object"&&!Array.isArray(d)?d:edLoad())}).catch(function(){go(edLoad())})}var ED_IDX={byText:{},byPos:{}
},ED_CUR=null,ED_OBS=null,ED_T=null;function edPaneOf(el){var p=el.closest(".pane");return p?p.id.replace(/^pane-/,""):""}function edSkip(el){
return!!(el.closest(ED_SKIP)||el.querySelector("input,button,select,textarea,table"))}function edOrigOf(el){
return el.hasAttribute("data-eo")?el.getAttribute("data-eo"):edNorm(el.textContent)}function edIndex(){ED_IDX={byText:{},byPos:{}}
;q(".pane").forEach(function(pane){var pid=pane.id.replace(/^pane-/,""),i=0;q(ED_BLOCK,pane).forEach(function(el){if(edSkip(el))return;var o=edOrigOf(el)
;if(!o)return;var key=pid+":"+i;i++;el.setAttribute("data-ep",key);ED_IDX.byPos[key]=el;(ED_IDX.byText[o]=ED_IDX.byText[o]||[]).push(el)})})}
function edElsFor(k,e){if(k.indexOf("txt:")===0)return(ED_IDX.byText[e.orig]||[]).slice();var el=ED_IDX.byPos[k.slice(4)]
;return el&&edOrigOf(el)===e.orig?[el]:[]}function edRelocate(all){var moved=false;Object.keys(all).forEach(function(k){if(k.indexOf("pos:")!==0)return
;var e=all[k];if(edElsFor(k,e).length)return;var pid=k.slice(4).split(":")[0],cands=ED_IDX.byText[e.orig]||[];for(var i=0;i<cands.length;i++){var c=cands[i]
;if(edPaneOf(c)!==pid)continue;var nk="pos:"+c.getAttribute("data-ep");if(all[nk])continue;all[nk]=e;delete all[k];moved=true;return}});return moved}
function edClean(html){var d=document.createElement("div");d.innerHTML=html;q("script,style,iframe,object,embed",d).forEach(function(x){x.remove()})
;q("mark.dh",d).forEach(function(m){while(m.firstChild)m.parentNode.insertBefore(m.firstChild,m);m.remove()});q("*",d).forEach(function(x){
Array.prototype.slice.call(x.attributes).forEach(function(a){
if(/^on/i.test(a.name)||a.name==="contenteditable"||a.name==="href"&&/^\s*javascript:/i.test(a.value))x.removeAttribute(a.name)});x.classList.remove("ed-edit")
;if(!x.getAttribute("class"))x.removeAttribute("class")});return d.innerHTML}function edLost(k){var e=edLoad()[k];return!e||!edElsFor(k,e).length}
function edLabel(k){var e=edLoad()[k]||{};var tab=DH_TABS[e.tab]||e.tab||"";var o=e.orig||""
;return(tab?tab+" 탭 · ":"")+"「"+o.slice(0,40)+(o.length>40?"…":"")+"」"+(k.indexOf("txt:")===0?" · 같은 글 전부":" · 그 자리만")}function edApplyAll(){var all=edLoad()
;if(edRelocate(all)){edLocal(all);edPush()}var hit=[];Object.keys(all).forEach(function(k){var e=all[k];if(!e||typeof e.orig!=="string")return
;var html=typeof e.html==="string"?e.html:memoEsc(e.text||"");edElsFor(k,e).forEach(function(el){if(el.getAttribute("contenteditable")==="true")return
;if(!el.hasAttribute("data-eh")){el.setAttribute("data-eh",el.innerHTML);el.setAttribute("data-eo",edNorm(el.textContent))}
if(el.innerHTML!==html)el.innerHTML=html;el.classList.add("ed-on");el.setAttribute("data-ek",k);hit.push(el);var d=new Date(e.ts)
;el.title="✎ "+(e.who||"이름 없음")+" "+(d.getMonth()+1)+"/"+d.getDate()+" 고침"+(k.indexOf("txt:")===0?" · 같은 글 전부":"")+" · 원래: "+e.orig.slice(0,120)+"\n(두 번 클릭 = 다시 고치기 · 오른쪽 클릭 = 원래대로)"
})});q(".ed-on").forEach(function(el){if(hit.indexOf(el)>=0)return;if(el.getAttribute("contenteditable")==="true")return
;el.innerHTML=el.getAttribute("data-eh")||el.innerHTML;el.classList.remove("ed-on");el.title="";el.removeAttribute("data-ek")})}function edStart(el){if(ED_CUR){
if(ED_CUR.el===el)return;edFinish(true)}var orig=edOrigOf(el),pid=edPaneOf(el);var others=(ED_IDX.byText[orig]||[]).filter(function(x){return x!==el}).length
;el.setAttribute("contenteditable","true");el.classList.add("ed-edit");el.setAttribute("data-before",el.innerHTML);el.focus();try{var r=document.createRange()
;r.selectNodeContents(el);r.collapse(false);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}var bar=document.createElement("div")
;bar.className="ed-bar"
;bar.innerHTML='<button class="ok" type="button">확인</button><button class="no" type="button">취소</button>'+(others?'<label><input type="checkbox" id="edAll" checked> 같은 글 '+others+"곳도 함께 바꾸기</label>":'<span class="hint">이 자리만 바뀝니다(같은 글이 다른 곳에 없음)</span>')+'<span class="hint">Ctrl+Enter = 확인 · Esc = 취소 · 다른 곳을 누르면 확인으로 저장</span>'
;bar.addEventListener("mousedown",function(e){e.preventDefault()});bar.querySelector(".ok").onclick=function(){edFinish(true)}
;bar.querySelector(".no").onclick=function(){edFinish(false)};document.body.appendChild(bar);var rc=el.getBoundingClientRect()
;bar.style.left=Math.max(8,Math.min(rc.left+window.scrollX,window.innerWidth-580))+"px";bar.style.top=rc.bottom+window.scrollY+6+"px";ED_CUR={el:el,bar:bar,
orig:orig,pid:pid};el.addEventListener("keydown",edKey);el.addEventListener("blur",edBlur)}function edKey(e){if(e.key==="Escape"){e.stopPropagation()
;e.preventDefault();edFinish(false)}else if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();edFinish(true)}}function edBlur(){setTimeout(function(){
if(ED_CUR&&document.activeElement!==ED_CUR.el)edFinish(true)},120)}function edFinish(save){var c=ED_CUR;if(!c)return;ED_CUR=null;var el=c.el
;el.removeEventListener("keydown",edKey);el.removeEventListener("blur",edBlur);var cb=c.bar.querySelector("#edAll");var toAll=!cb||cb.checked;c.bar.remove()
;el.removeAttribute("contenteditable");el.classList.remove("ed-edit");var before=el.getAttribute("data-before");el.removeAttribute("data-before")
;var html=edClean(el.innerHTML),txt=edNorm(el.textContent);if(!save||html===edClean(before)){el.innerHTML=before;return}
var orig=c.orig,u=memoUser(),tk="txt:"+edHash(orig),pk="pos:"+el.getAttribute("data-ep")
;var origHtml=el.hasAttribute("data-eh")?el.getAttribute("data-eh"):before;if(txt===orig&&html===edClean(origHtml)){el.innerHTML=origHtml;edMutate(function(a){
delete a[tk];delete a[pk]});return}var rec={html:html,text:txt,orig:orig,who:u.name,ts:Date.now(),tab:c.pid};edMutate(function(a){delete a[pk];delete a[tk]
;if(toAll)a[tk]=rec;else a[pk]=rec})}function edRevert(k){var e=edLoad()[k];if(!e)return
;if(!confirm("이 글을 원래대로 되돌릴까요?"+(k.indexOf("txt:")===0?"(같은 글 전부)":"")+"\n\n지금: "+String(e.text||"").slice(0,80)+"\n원래: "+String(e.orig||"").slice(0,80)))return
;edMutate(function(all){delete all[k]},function(){if(q(".memo-ovl").length){q(".memo-ovl").forEach(function(o){o.remove()});memoList()}})}function edGo(k){
var e=edLoad()[k];var els=e?edElsFor(k,e):[];if(!els.length){alert("문서에서 그 자리를 찾지 못했습니다(문서가 바뀐 듯). 내용은 남아 있습니다.");return}var el=els[0]
;q(".memo-ovl").forEach(function(o){o.remove()});var pid=edPaneOf(el);if(pid)showTab(pid);var det=el.closest("details");if(det)det.open=true
;var bd=el.closest(".bd");if(bd&&bd.className.indexOf("open")<0)bd.className+=" open";setTimeout(function(){el.scrollIntoView({block:"center"})
;el.classList.add("dh-on");setTimeout(function(){el.classList.remove("dh-on")},1600)},60)}function edInit(){var st=document.createElement("style")
;st.textContent=ED_CSS;document.head.appendChild(st);edIndex();edApplyAll();document.addEventListener("dblclick",function(e){if(!e.target.closest)return
;var el=e.target.closest(ED_BLOCK);if(!el||!el.closest(".pane")||edSkip(el))return;if(!edNorm(el.textContent))return;e.preventDefault();try{
window.getSelection().removeAllRanges()}catch(x){}edStart(el)});document.addEventListener("contextmenu",function(e){if(ED_CUR||!e.target.closest)return
;var el=e.target.closest(".ed-on");if(!el)return;try{if(window.getSelection().toString())return}catch(x){}var k=el.getAttribute("data-ek");if(!k)return
;e.preventDefault();e.stopPropagation();edRevert(k)},true);edPull(function(ch){if(ch)edApplyAll()});if(SRV)setInterval(function(){if(ED_CUR)return
;edPull(function(ch){if(ch)edApplyAll()})},2e4);try{ED_OBS=new MutationObserver(function(ms){if(ED_CUR)return;for(var i=0;i<ms.length;i++){
if(!ms[i].addedNodes.length)continue;var t=ms[i].target;if(t.closest&&t.closest(".pane")&&!t.closest(".ed-on,.memo-wrap,.memo-ovl,#myNote,.ed-bar,mark.dh")){
clearTimeout(ED_T);ED_T=setTimeout(function(){edIndex();edApplyAll()},400);return}}});ED_OBS.observe(document.body,{childList:true,subtree:true})}catch(e){}}
var UP_CSS=".up-box{border:1px dashed #9aa;border-radius:8px;padding:10px 12px;background:#fafbfd;margin:6px 0 14px}.up-box.drag{background:#eaf3ff;border-color:#2b6cb0}"+".up-row{display:flex;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid #eee;font-size:13.5px;flex-wrap:wrap}.up-row:last-child{border-bottom:0}.up-row .nm{font-weight:700;flex:1;min-width:200px}.up-row .soft{font-size:12px}"+".up-row button{font-size:12px;padding:2px 8px}.up-view{white-space:pre-wrap;font-size:13.5px;line-height:1.6}.up-view h1,.up-view h2,.up-view h3,.up-view h4{margin:14px 0 6px}.up-view table{border-collapse:collapse;margin:6px 0}.up-view td,.up-view th{border:1px solid #ccc;padding:3px 7px;font-size:12.5px;vertical-align:top}.up-view blockquote{border-left:3px solid #c9a227;margin:6px 0;padding:2px 10px;color:#555}"
;function upInit(){var box=document.getElementById("upBox");if(!box)return;var st=document.createElement("style");st.textContent=UP_CSS
;document.head.appendChild(st);if(!SRV&&!window.__wtDbBridge){return}
box.innerHTML='<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input type="file" id="upFile" accept=".md,.txt,.markdown,text/plain,text/markdown" multiple> <button class="pbtn" onclick="upSend()">올리기</button> <span class="soft">md·txt · 여러 개 가능 · 여기로 끌어다 놓아도 됩니다 · 3MB까지</span> <span id="upMsg" class="soft"></span></div><div id="upList" style="margin-top:8px"></div>'
;box.addEventListener("dragover",function(e){e.preventDefault();box.classList.add("drag")});box.addEventListener("dragleave",function(){
box.classList.remove("drag")});box.addEventListener("drop",function(e){e.preventDefault();box.classList.remove("drag")
;if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)upSendFiles(Array.prototype.slice.call(e.dataTransfer.files))});upList()}
function upList(){var el=document.getElementById("upList");if(!el)return;fetch("/api/uploads",{cache:"no-store"}).then(function(r){return r.json()
}).then(function(idx){var rows=Object.keys(idx||{}).map(function(id){var f=idx[id];f.id=id;return f});rows.sort(function(a,b){return b.ts-a.ts})
;if(!rows.length){el.innerHTML='<p class="note">아직 올린 자료가 없습니다.</p>';return}el.innerHTML=rows.map(function(f){
var idq=JSON.stringify(f.id).replace(/"/g,"&quot;")
;return'<div class="up-row"><span class="nm">📄 '+memoEsc(f.name)+'</span><span class="soft">'+memoEsc(f.who||"")+" · "+memoDate(f.ts)+" · "+Math.round((f.size||0)/1e3)+"천 자</span>"+'<button onclick="upView('+idq+')">보기</button><button onclick="upDown('+idq+')">내려받기</button>'+'<button onclick="upDel('+idq+","+JSON.stringify(f.name).replace(/"/g,"&quot;")+')" title="올린 사람과 관리자만 지울 수 있음">지우기</button></div>'
}).join("")}).catch(function(){el.innerHTML='<p class="note">목록을 못 받았습니다(서버가 옛 버전이면 문서를 다시 올려야 합니다).</p>'})}function upSend(){
var inp=document.getElementById("upFile");if(!inp||!inp.files||!inp.files.length){alert("먼저 md 또는 txt 파일을 골라 주세요.");return}
upSendFiles(Array.prototype.slice.call(inp.files));inp.value=""}function upSendFiles(files){var msg=document.getElementById("upMsg");var ok=0,n=files.length
;files.forEach(function(f){if(!/\.(md|txt|markdown)$/i.test(f.name)){n--;alert("md·txt 파일만 올릴 수 있습니다: "+f.name);return}var rd=new FileReader
;rd.onload=function(){fetch("/api/upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:f.name,text:String(rd.result||"")
})}).then(function(r){return r.json()}).then(function(d){if(d&&d.ok)ok++;else alert("올리지 못했습니다: "+f.name+" "+(d&&d.error||""))
;if(msg)msg.textContent=ok+"/"+n+" 올림";upList()}).catch(function(){alert("서버에 올리지 못했습니다: "+f.name)})};rd.readAsText(f,"utf-8")})}function upMd(t){
var lines=String(t).replace(/\r/g,"").split("\n"),out=[],i=0,inList=null,inTable=false;function inl(s){s=memoEsc(s)
;s=s.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>").replace(/~~(.+?)~~/g,"<s>$1</s>");return s}function closeList(){if(inList){
out.push("</"+inList+">");inList=null}}function closeTable(){if(inTable){out.push("</table>");inTable=false}}for(;i<lines.length;i++){var L=lines[i]
;var h=/^(#{1,6})\s+(.*)$/.exec(L);if(h){closeList();closeTable();out.push("<h"+h[1].length+">"+inl(h[2])+"</h"+h[1].length+">");continue}if(/^\s*\|/.test(L)){
closeList();if(/^\s*\|?\s*:?-{2,}/.test(L))continue;var cells=L.replace(/^\s*\|/,"").replace(/\|\s*$/,"").split("|");if(!inTable){out.push("<table>")
;inTable=true;out.push("<tr>"+cells.map(function(c){return"<th>"+inl(c.trim())+"</th>"}).join("")+"</tr>")}else out.push("<tr>"+cells.map(function(c){
return"<td>"+inl(c.trim())+"</td>"}).join("")+"</tr>");continue}closeTable();var q=/^>\s?(.*)$/.exec(L);if(q){closeList()
;out.push("<blockquote>"+inl(q[1])+"</blockquote>");continue}var ul=/^\s*[-*]\s+(.*)$/.exec(L),ol=/^\s*\d+[.)]\s+(.*)$/.exec(L);if(ul||ol){var tag=ul?"ul":"ol"
;if(inList!==tag){closeList();out.push("<"+tag+">");inList=tag}out.push("<li>"+inl((ul||ol)[1])+"</li>");continue}closeList();if(!L.trim()){out.push("")
;continue}out.push("<div>"+inl(L)+"</div>")}closeList();closeTable();return out.join("\n")}function upView(id){fetch("/api/upload?id="+encodeURIComponent(id),{
cache:"no-store"}).then(function(r){return r.json()}).then(function(d){if(!d||!d.text){alert("파일을 못 받았습니다.");return}var ovl=document.createElement("div")
;ovl.className="memo-ovl";ovl.onclick=function(e){if(e.target===ovl)ovl.remove()}
;ovl.innerHTML='<div class="memo-box" style="max-width:980px"><h2 style="margin-top:0">📄 '+memoEsc(d.name)+' <span class="soft" style="font-size:13px">'+memoEsc(d.who||"")+" · "+memoDate(d.ts)+'</span> <button style="float:right" onclick="this.closest(\'.memo-ovl\').remove()">닫기</button></h2><div class="up-view">'+(/\.md$|\.markdown$/i.test(d.name)?upMd(d.text):memoEsc(d.text))+"</div></div>"
;document.body.appendChild(ovl)}).catch(function(){alert("파일을 못 받았습니다.")})}function upDown(id){fetch("/api/upload?id="+encodeURIComponent(id),{cache:"no-store"
}).then(function(r){return r.json()}).then(function(d){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([d.text||""],{
type:"text/plain;charset=utf-8"}));a.download=d.name||"자료.md";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href)
;a.remove()},500)}).catch(function(){alert("파일을 못 받았습니다.")})}function upDel(id,name){if(!confirm("「"+name+"」을(를) 사이트에서 지울까요? (올린 사람과 관리자만 지울 수 있습니다)"))return
;fetch("/api/upload?id="+encodeURIComponent(id),{method:"DELETE"}).then(function(r){return r.json()}).then(function(d){
if(!(d&&d.ok))alert("지우지 못했습니다: "+(d&&d.error||""));upList()}).catch(function(){alert("지우지 못했습니다.")})}
var CH_X=-999,CH_Y=-999,CH_TX=-999,CH_TY=-999,CH_ON=true,CH_RAF=0,CH_FLIP=1,CH_LAST=0;function chibiInit(){var el=document.getElementById("chibi");if(!el)return
;var st=document.createElement("style")
;st.textContent="#chibi{position:fixed;left:0;top:0;width:88px;height:auto;pointer-events:none;z-index:9999;opacity:0;transition:opacity .25s;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25));will-change:transform;transform-origin:50% 100%}"+"#chibi.idle{animation:chibiBob 1.6s ease-in-out infinite}@keyframes chibiBob{0%,100%{margin-top:0}50%{margin-top:-5px}}"+"@media print{#chibi{display:none}}"
;document.head.appendChild(st);try{CH_ON=(localStorage.getItem("wt_chibi")||"1")!=="0"}catch(e){}var b=document.getElementById("chibiBtn")
;if(b)b.style.opacity=CH_ON?"1":".5";document.addEventListener("mousemove",function(e){if(!CH_ON)return;var dx=e.clientX-CH_TX
;if(Math.abs(dx)>3)CH_FLIP=dx<0?-1:1;CH_TX=e.clientX;CH_TY=e.clientY;CH_LAST=Date.now();if(CH_X<-900){CH_X=CH_TX;CH_Y=CH_TY}el.style.opacity="1"
;el.classList.remove("idle");if(!CH_RAF)CH_RAF=requestAnimationFrame(chibiStep)});document.addEventListener("mouseleave",function(){el.style.opacity="0"})
;document.addEventListener("mouseenter",function(){if(CH_ON)el.style.opacity="1"})}function chibiStep(){var el=document.getElementById("chibi");CH_RAF=0
;if(!el||!CH_ON)return;var ox=14,oy=16,w=el.offsetWidth||88,h=el.offsetHeight||64;var gx=CH_TX+ox,gy=CH_TY+oy;if(gx+w>window.innerWidth-4)gx=CH_TX-ox-w
;if(gy+h>window.innerHeight-4)gy=CH_TY-oy-h;CH_X+=(gx-CH_X)*.22;CH_Y+=(gy-CH_Y)*.22;var moving=Math.abs(gx-CH_X)>.6||Math.abs(gy-CH_Y)>.6
;var tilt=Math.max(-10,Math.min(10,(gx-CH_X)*.25))
;el.style.transform="translate("+CH_X.toFixed(1)+"px,"+CH_Y.toFixed(1)+"px) scaleX("+CH_FLIP+") rotate("+(tilt*CH_FLIP).toFixed(1)+"deg)"
;if(moving)CH_RAF=requestAnimationFrame(chibiStep);else{el.style.transform="translate("+gx+"px,"+gy+"px) scaleX("+CH_FLIP+")";el.classList.add("idle")}}
function chibiToggle(){CH_ON=!CH_ON;try{localStorage.setItem("wt_chibi",CH_ON?"1":"0")}catch(e){}var el=document.getElementById("chibi");if(el){
el.style.opacity=CH_ON?"1":"0";el.classList.remove("idle")}var b=document.getElementById("chibiBtn");if(b)b.style.opacity=CH_ON?"1":".5"}var SEEN={}
;function seenPull(cb){if(!SRV){try{SEEN=JSON.parse(localStorage.getItem("wt_seen")||"{}")||{}}catch(e){}if(cb)cb();return}fetch("/api/seen",{cache:"no-store"
}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){SEEN=d&&typeof d==="object"?d:{};try{
localStorage.setItem("wt_seen",JSON.stringify(SEEN))}catch(e){}if(cb)cb()}).catch(function(){if(cb)cb()})}function seenMark(){var me=memoUser().name
;SEEN[me]=Date.now();try{localStorage.setItem("wt_seen",JSON.stringify(SEEN))}catch(e){}if(SRV)fetch("/api/seen",{method:"POST",headers:{
"Content-Type":"application/json"},body:JSON.stringify(SEEN)}).catch(function(){});notifUpdate()}function notifCollect(){
var me=memoUser().name,seen=SEEN[me]||0,out=[];var all=memoLoad();Object.keys(all).forEach(function(k){(all[k]||[]).forEach(function(m){
if((m.who||"")!==me)return;(m.replies||[]).forEach(function(r){if((r.who||"")!==me&&r.ts>seen)out.push({ts:r.ts,who:r.who,text:r.text,where:memoLabel(k),
mine:(m.text||"").slice(0,40),go:"memoGo("+JSON.stringify(k)+")"})})})});dhLoad().forEach(function(h){if((h.who||"")!==me)return
;(h.replies||[]).forEach(function(r){if((r.who||"")!==me&&r.ts>seen)out.push({ts:r.ts,who:r.who,text:r.text,where:(DH_TABS[h.parts[0].pid]||"")+" 탭 형광펜",
mine:(h.note||h.parts[0].q||"").slice(0,40),go:"dhGo("+JSON.stringify(h.id)+")"})})});var hl={};try{hl=JSON.parse(localStorage.getItem("wt_novel_hl")||"{}")||{}
}catch(e){}Object.keys(hl).forEach(function(f){(hl[f]||[]).forEach(function(h){if((h.who||"")!==me||!h.parts||!h.parts[0])return
;(h.replies||[]).forEach(function(r){if((r.who||"")!==me&&r.ts>seen)out.push({ts:r.ts,who:r.who,text:r.text,where:"원작 "+h.parts[0].ch+"화 형광펜",
mine:(h.note||h.parts[0].q||"").slice(0,40),go:"window.open("+JSON.stringify("../원작/"+encodeURI(f)+"?hl="+h.id+"#c"+h.parts[0].ch)+")"})})})})
;out.sort(function(a,b){return b.ts-a.ts});return out}var NOTIF_LAST=null;function notifToast(r){var box=document.getElementById("toastBox");if(!box){
box=document.createElement("div");box.id="toastBox";document.body.appendChild(box)}var t=document.createElement("div");t.className="toast"
;t.innerHTML="<b>"+memoEsc(r.who)+"</b>님이 댓글: "+memoEsc((r.text||"").slice(0,60))+'<div class="soft" style="font-size:11.5px;margin-top:2px">'+memoEsc(r.where)+" · 누르면 그 자리로</div>"
;t.onclick=function(){t.remove();try{eval(r.go)}catch(e){}};box.appendChild(t);setTimeout(function(){if(t.parentNode)t.remove()},8e3)
;while(box.children.length>3)box.removeChild(box.firstChild)}function notifUpdate(){var b=document.getElementById("notifBtn");if(!b)return
;var rows=notifCollect(),n=rows.length;b.textContent=n?"알림 "+n:"알림";b.style.background=n?"#e53935":"";b.style.color=n?"#fff":"";b.style.fontWeight=n?"bold":""
;var newest=rows.length?rows[0].ts:0;if(NOTIF_LAST===null){NOTIF_LAST=newest;return}rows.filter(function(r){return r.ts>NOTIF_LAST
}).reverse().forEach(notifToast);if(newest>NOTIF_LAST)NOTIF_LAST=newest}function notifOpen(){var rows=notifCollect();var ovl=document.createElement("div")
;ovl.className="memo-ovl";ovl.onclick=function(e){if(e.target===ovl)ovl.remove()}
;var html='<div class="memo-box"><h2 style="margin-top:0">알림 <span class="soft" style="font-size:13px">(내 메모·형광펜에 달린 새 댓글 '+rows.length+'개)</span> <button style="float:right" onclick="this.closest(\'.memo-ovl\').remove()">닫기</button></h2>'
;if(!rows.length)html+='<p class="note">새 댓글이 없습니다. 누가 내 메모나 형광펜에 댓글을 달면 여기 뜨고, 위 「알림」 단추가 빨갛게 됩니다. 이 문서를 열어 둔 사이에는 새로고침 없이 20초마다 확인해 오른쪽 아래 팝업으로 알려 주고, 닫아 두었다면 다음에 열 때 여기 쌓여 있습니다.</p>'
;rows.forEach(function(r){
html+='<div class="memo memo-go" onclick="if(memoSelHas())return;q(\'.memo-ovl\').forEach(function(o){o.remove();});'+r.go.replace(/"/g,"&quot;")+'" title="누르면 그 자리로"><span class="memo-k">'+memoEsc(r.where)+' →</span><br><span class="soft">내 글: '+memoEsc(r.mine)+"</span><br>↳ <b>"+memoEsc(r.who)+'</b> <span class="memo-ts">'+memoDate(r.ts)+"</span>"+memoEsc(r.text)+"</div>"
});html+="</div>";ovl.innerHTML=html;document.body.appendChild(ovl);seenMark()}var MN_UI_KEY="wt_mynote_ui",MN_TIMER=null,MN_DIRTY=false,MN_DOC={pages:[],
cur:"",ts:0},MN_ALL={},MN_VIEW="",MN_VCUR="",MN_LIST=false;function mnNewId(){return"p"+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36)}
function mnNorm(d){d=d&&typeof d==="object"?d:{};var src=Array.isArray(d.pages)?d.pages:"text"in d?[{id:"p1",title:"",text:d.text,shared:d.shared,ts:d.ts}]:[]
;var pages=[];src.forEach(function(p,i){if(!p||typeof p!=="object")return;var t=String(p.text||"");pages.push({id:String(p.id||"p"+(i+1)),
title:String(p.title||""),text:t,html:typeof p.html==="string"&&p.html!==""?p.html:mnText2Html(t),shared:!!p.shared,ts:p.ts||0})});if(!pages.length)pages=[{
id:mnNewId(),title:"",text:"",html:"",shared:false,ts:0}];var cur=String(d.cur||"");var has=false;pages.forEach(function(p){if(p.id===cur)has=true})
;if(!has)cur=pages[0].id;return{pages:pages,cur:cur,ts:d.ts||0,who:d.who||""}}function mnPage(id){var r=null;(MN_DOC.pages||[]).forEach(function(p){
if(p.id===id)r=p});return r}function mnCurPage(){return mnPage(MN_DOC.cur)||(MN_DOC.pages||[])[0]||null}function mnTitleOf(p){
if(p&&p.title&&p.title.trim())return p.title.trim();var lines=(p&&p.text||"").split("\n");for(var i=0;i<lines.length;i++){var s=lines[i].trim()
;if(s)return s.length>26?s.slice(0,26)+"…":s}return"(빈 메모)"}function mnViewPages(){var d=MN_ALL[MN_VIEW];return d&&d.pages||[]}function mnLocalSave(){try{
localStorage.setItem(mnKey(),JSON.stringify(MN_DOC))}catch(e){}}function mnEd(){return document.getElementById("mnTa")}function mnGet(){var e=mnEd()
;return e?e.innerHTML:""}function mnPlain(){var e=mnEd();return e?e.innerText||e.textContent||"":""}function mnSet(h){var e=mnEd();if(!e)return
;if(e.innerHTML!==(h||""))e.innerHTML=h||"";mnPh()}function mnPh(){var e=mnEd();if(!e)return
;var empty=!(e.innerText||e.textContent||"").trim()&&e.innerHTML.indexOf("<li")<0;e.className="mn-ed"+(empty?" empty":"")}function mnEsc4(t){
return String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function mnText2Html(t){return mnEsc4(t).replace(/\n/g,"<br>")}
function mnClean(html){var ok={B:1,STRONG:1,I:1,EM:1,U:1,BR:1,DIV:1,P:1,SPAN:1,UL:1,OL:1,LI:1,FONT:1};var d=document.createElement("div");d.innerHTML=html||""
;(function walk(n){Array.prototype.slice.call(n.childNodes).forEach(function(c){if(c.nodeType===3)return;if(c.nodeType!==1){n.removeChild(c);return}
if(!ok[c.tagName]){n.replaceChild(document.createTextNode(c.textContent||""),c);return}Array.prototype.slice.call(c.attributes).forEach(function(a){
if(a.name.toLowerCase()==="size"&&c.tagName==="FONT")return;c.removeAttribute(a.name)});walk(c)})})(d);return d.innerHTML}function mnFmt(cmd,val){var e=mnEd()
;if(!e||MN_VIEW)return;e.focus();try{document.execCommand("styleWithCSS",false,false)}catch(err){}try{document.execCommand(cmd,false,val||null)}catch(err){}
mnTouch()}function mnTouch(){MN_DIRTY=true;mnStat("쓰는 중…");mnLen();mnPh();if(MN_TIMER)clearTimeout(MN_TIMER);MN_TIMER=setTimeout(mnSave,2e3)}function mnFlush(){
var e=mnEd();if(!e||MN_VIEW)return;var p=mnCurPage();if(!p)return;if(p.html!==mnGet()){p.html=mnGet();p.text=mnPlain();MN_DIRTY=true}}function mnName(){
return LOGIN_NAME||memoUser().name||"이름 없음"}function mnKey(){return"wt_mynote:"+mnName()}function mnUi(){try{
return JSON.parse(localStorage.getItem(MN_UI_KEY)||"{}")||{}}catch(e){return{}}}function mnUiSave(p){var u=mnUi();for(var k in p)u[k]=p[k];try{
localStorage.setItem(MN_UI_KEY,JSON.stringify(u))}catch(e){}}function mnStat(t){var el=document.getElementById("mnStat");if(el)el.textContent=t||""}
function mnLen(){var el=document.getElementById("mnLen");if(!mnEd()||!el)return;var n=mnPlain().replace(/\n+$/,"").length
;var pages=MN_VIEW?mnViewPages():MN_DOC.pages||[],cur=MN_VIEW?MN_VCUR:MN_DOC.cur,i=0;pages.forEach(function(p,k){if(p.id===cur)i=k+1})
;el.textContent=(n?n+"자":"")+(pages.length>1?(n?" · ":"")+pages.length+"장 중 "+i+"번째":"")}function mnBuild(){if(document.getElementById("myNote"))return
;var box=document.createElement("div");box.id="myNote"
;box.innerHTML='<div class="mn-head" id="mnHead">📝 <b id="mnTitle">내 메모장</b> <select id="mnView" onchange="mnSetView(this.value)" title="내 것 / 「모두 봄」으로 둔 다른 사람 메모(읽기만)"><option value="">내 것</option></select>'+'<span class="sp"></span><select id="mnShare" onchange="mnSetShare(this.value)" title="지금 보고 있는 이 메모 한 장에만 해당합니다. 나만 봄 = 나만 읽음 · 모두 봄 = 「보기」에 표시됨(고치기는 나만)"><option value="0">이 메모: 나만 봄</option><option value="1">이 메모: 모두 봄</option></select>'+'<button id="mnSizeBtn" onclick="mnSize()" title="한 번에 크게 — 보통 → 크게 → 아주 크게. 세밀한 크기는 오른쪽 위·아래 모서리를 잡아 끌기">크게</button><button onclick="mnClose()" title="접기(F2) — 왼쪽 가의 「내 메모장」 단추나 위 막대 단추로 다시 편다">접기</button></div>'+'<div class="mn-bar"><button id="mnListBtn" onclick="mnListToggle()" title="메모 목록 펴기/접기 — 누르면 제목이 주르륵 나오고, 고르면 그 메모로 갑니다">목록 ▾</button>'+'<input type="text" id="mnTitleIn" class="mn-ti" placeholder="제목 (안 쓰면 첫 줄이 제목)" title="이 메모의 제목. 목록에 이 이름으로 나옵니다">'+'<button id="mnAddBtn" onclick="mnAdd()" title="빈 메모를 한 장 더 만듭니다">＋ 새 메모</button></div>'+'<div class="mn-list" id="mnList"></div>'+'<div class="mn-rs ne" data-dir="ne" title="잡아 끌면 크기가 바뀝니다(위·오른쪽으로)"></div><div class="mn-rs se" data-dir="se" title="잡아 끌면 크기가 바뀝니다(아래·오른쪽으로)"></div>'+'<div class="mn-tb" id="mnTb">'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'bold\')" title="굵게 — 긁어서 고른 글자에 (Ctrl+B도 됩니다)"><b>굵게</b></button>'+'<span class="dv"></span>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'fontSize\',\'2\')" title="글씨 작게 — 긁어서 고른 글자에" style="font-size:11px;line-height:1.1;padding:0 7px">가</button>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'fontSize\',\'3\')" title="글씨 보통 — 긁어서 고른 글자에" style="font-size:13px;line-height:1.1;padding:0 7px">가</button>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'fontSize\',\'5\')" title="글씨 크게 — 긁어서 고른 글자에" style="font-size:16px;line-height:1.1;padding:0 7px">가</button>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'fontSize\',\'6\')" title="글씨 아주 크게 — 긁어서 고른 글자에" style="font-size:19px;line-height:1.1;padding:0 7px">가</button>'+'<span class="dv"></span>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'insertUnorderedList\')" title="글머리 목록 — 줄마다 점이 붙습니다. 다시 누르면 풀립니다">• 목록</button>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'insertOrderedList\')" title="번호 목록 — 줄마다 1. 2. 3. 이 붙습니다. 다시 누르면 풀립니다">1. 번호</button>'+'<span class="dv"></span>'+'<button onmousedown="event.preventDefault()" onclick="mnFmt(\'removeFormat\')" title="고른 글자의 굵게·크기를 원래대로 (목록은 같은 단추를 다시 눌러 푸세요)">지우기</button>'+"</div>"+'<div class="mn-ed empty" id="mnTa" contenteditable="true" spellcheck="false" data-ph="나만 보는 메모장입니다. 쓰는 대로 저장되고, 어느 컴퓨터에서 들어와도 같은 내용이 보입니다. 길이 제한은 없습니다.\n메모는 여러 장 만들 수 있습니다 — 「＋ 새 메모」로 한 장 더, 「목록」으로 오갑니다. 제목 칸을 비워 두면 첫 줄이 제목이 됩니다.\n글자를 긁고 위의 「굵게 · 크게 · 목록」을 누르면 꾸며집니다.\n단축키: F2 = 펴기/접기(쓰는 중이어도), 메모장 안에서 Esc = 접기(저장됨). 크기는 오른쪽 위·아래 모서리를 잡아 끌어 바꿉니다.\n위의 「이 메모: 나만 봄」을 「모두 봄」으로 바꾸면 그 장만 팀원이 읽을 수 있습니다(고치기는 나만).\n(컷·설계서에 붙이는 메모는 「＋메모」, 글귀에 붙이는 메모는 긁고 오른쪽 클릭)"></div>'+'<div class="mn-foot"><span id="mnStat"></span><span class="sp"></span><span id="mnLen"></span><button onclick="mnCopy()" title="이 메모 한 장을 제목까지 복사">복사</button></div>'
;document.body.appendChild(box);var tab=document.createElement("div");tab.id="myNoteTab";tab.title="내 메모장 펴기";tab.innerHTML="내<br>메모장";tab.onclick=function(){
mnOpen(true)};document.body.appendChild(tab);var ta=document.getElementById("mnTa");ta.addEventListener("input",function(){if(MN_VIEW)return;mnTouch()})
;ta.addEventListener("blur",function(){if(MN_DIRTY)mnSave()});ta.addEventListener("keydown",function(e){if(e.key==="Escape"){e.stopPropagation();ta.blur()
;mnClose()}});ta.addEventListener("paste",function(e){if(MN_VIEW){e.preventDefault();return}e.preventDefault()
;var t=(e.clipboardData||window.clipboardData).getData("text/plain")||"";try{document.execCommand("insertText",false,t)}catch(err){}mnTouch()})
;var ti=document.getElementById("mnTitleIn");ti.addEventListener("input",function(){if(MN_VIEW)return;var p=mnCurPage();if(!p)return;p.title=ti.value
;MN_DIRTY=true;mnStat("쓰는 중…");mnRenderList();if(MN_TIMER)clearTimeout(MN_TIMER);MN_TIMER=setTimeout(mnSave,2e3)});ti.addEventListener("blur",function(){
if(MN_DIRTY)mnSave()});ti.addEventListener("keydown",function(e){if(e.key==="Escape"){e.stopPropagation();ti.blur();mnClose()}if(e.key==="Enter"){
e.preventDefault();ti.blur();ta.focus()}});document.addEventListener("keydown",function(e){if(e.key!=="F2"||e.ctrlKey||e.altKey||e.metaKey)return
;e.preventDefault();mnToggle()});q("#myNote .mn-rs").forEach(function(h){mnResize(h,box)});var u0=mnUi()
;if(u0.w)box.style.width=Math.min(window.innerWidth-20,u0.w)+"px";if(u0.h)box.style.height=Math.min(window.innerHeight-20,u0.h)+"px"
;window.addEventListener("beforeunload",function(){if(MN_DIRTY)mnSave()});window.addEventListener("pagehide",function(){if(MN_DIRTY)mnSave()})
;mnDrag(document.getElementById("mnHead"),box);var u=mnUi();if(u.left!=null&&u.top!=null){box.style.left=Math.max(0,Math.min(window.innerWidth-80,u.left))+"px"
;box.style.top=Math.max(0,Math.min(window.innerHeight-40,u.top))+"px";box.style.bottom="auto"}}function mnPin(box){
if(box.style.top&&box.style.top!=="auto")return;var r=box.getBoundingClientRect();box.style.left=r.left+"px";box.style.top=r.top+"px";box.style.bottom="auto"}
function mnResize(h,box){var sx,sy,w0,h0,t0,dir,on=false;h.addEventListener("mousedown",function(e){on=true;dir=h.getAttribute("data-dir");mnPin(box)
;var r=box.getBoundingClientRect();sx=e.clientX;sy=e.clientY;w0=r.width;h0=r.height;t0=r.top;e.preventDefault();e.stopPropagation()})
;document.addEventListener("mousemove",function(e){if(!on)return;var W=Math.max(260,w0+(e.clientX-sx)),H,T=t0;if(dir==="se"){H=Math.max(170,h0+(e.clientY-sy))
}else{H=Math.max(170,h0-(e.clientY-sy));T=t0+(h0-H);if(T<0){H+=T;T=0}}box.style.width=Math.min(window.innerWidth-10,W)+"px"
;box.style.height=Math.min(window.innerHeight-10,H)+"px";box.style.top=T+"px"});document.addEventListener("mouseup",function(){if(!on)return;on=false
;var r=box.getBoundingClientRect();mnUiSave({w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),top:Math.round(r.top)})})}
function mnDrag(head,box){var sx,sy,bx,by,on=false;head.addEventListener("mousedown",function(e){var t=e.target.tagName
;if(t==="BUTTON"||t==="SELECT"||t==="OPTION")return;on=true;var r=box.getBoundingClientRect();sx=e.clientX;sy=e.clientY;bx=r.left;by=r.top;e.preventDefault()})
;document.addEventListener("mousemove",function(e){if(!on)return
;var L=Math.max(0,Math.min(window.innerWidth-80,bx+e.clientX-sx)),T=Math.max(0,Math.min(window.innerHeight-40,by+e.clientY-sy));box.style.left=L+"px"
;box.style.top=T+"px";box.style.bottom="auto"});document.addEventListener("mouseup",function(){if(!on)return;on=false;mnUiSave({
left:parseInt(box.style.left,10),top:parseInt(box.style.top,10)})})}function mnSize(){
var b=document.getElementById("myNote"),bt=document.getElementById("mnSizeBtn");if(!b)return
;var W=b.getBoundingClientRect().width,vw=window.innerWidth,vh=window.innerHeight;var P=[[360,330,"크게"],[620,540,"아주 크게"],[Math.min(980,vw-40),vh-110,"보통 크기"]]
;var i=W<500?1:W<800&&W<vw-60?2:0;var p=P[i];b.style.width=p[0]+"px";b.style.height=p[1]+"px";b.style.left="";b.style.top="";b.style.bottom=""
;if(bt)bt.textContent=p[2];mnUiSave({w:p[0],h:p[1],left:null,top:null})}function mnOpen(focus){mnBuild();document.body.classList.add("mynote")
;document.body.classList.remove("mynote-tab");mnUiSave({open:1});if(focus){var ta=document.getElementById("mnTa");if(ta&&!MN_VIEW)ta.focus()}}
function mnClose(){if(MN_DIRTY)mnSave();document.body.classList.remove("mynote");document.body.classList.add("mynote-tab");mnUiSave({open:0})}
function mnToggle(){if(document.body.classList.contains("mynote"))mnClose();else mnOpen(true)}function mnCopy(){if(!mnEd())return
;var p=MN_VIEW?mnViewCur():mnCurPage(),t=p?mnTitleOf(p):"";copyText((t&&t!=="(빈 메모)"?"["+t+"]\n\n":"")+mnPlain())}function mnListToggle(){MN_LIST=!MN_LIST
;mnListShow()}function mnListClose(){if(MN_LIST){MN_LIST=false;mnListShow()}}function mnListShow(){var el=document.getElementById("mnList")
;if(el)el.style.display=MN_LIST?"block":"none";mnRenderList()}function mnRenderList(){var el=document.getElementById("mnList");if(!el)return
;var view=!!MN_VIEW,pages=view?mnViewPages():MN_DOC.pages||[],cur=view?MN_VCUR:MN_DOC.cur,h=""
;if(!view)h+='<div class="mn-li mn-new" onclick="mnAdd()" title="빈 메모를 한 장 더 만듭니다">＋ 새 메모</div>'
;if(!pages.length)h+='<div class="mn-li" style="color:#8a8372;cursor:default">'+(view?"「모두 봄」으로 둔 메모가 없습니다":"메모가 없습니다")+"</div>";pages.forEach(function(p){
h+='<div class="mn-li'+(p.id===cur?" on":"")+'" onclick="mnGo(\''+p.id+'\')" title="누르면 이 메모를 엽니다">'+'<span class="mn-lt">'+memoEsc(mnTitleOf(p))+"</span>"+(!view&&p.shared?'<span class="mn-sh">모두 봄</span>':"")+'<span class="mn-ld">'+(p.ts?memoDate(p.ts):"")+"</span>"+(view?"":'<button class="mn-lx" onclick="mnDel(\''+p.id+'\',event)" title="이 메모를 지웁니다(되돌릴 수 없음)">✕</button>')+"</div>"
});el.innerHTML=h;var lb=document.getElementById("mnListBtn");if(lb)lb.textContent="목록 "+pages.length+"장 "+(MN_LIST?"▴":"▾")}function mnGo(id){if(MN_VIEW){
MN_VCUR=id;mnApplyView();mnListClose();return}if(!mnPage(id))return;mnFlush();MN_DOC.cur=id;if(MN_DIRTY)mnSave();else mnLocalSave();mnApplyMine();mnListClose()
;var ta=document.getElementById("mnTa");if(ta)ta.focus()}function mnAdd(){if(MN_VIEW)mnSetView("");mnFlush();var p={id:mnNewId(),title:"",text:"",html:"",
shared:false,ts:Date.now()};MN_DOC.pages.push(p);MN_DOC.cur=p.id;MN_DIRTY=true;mnSave();mnApplyMine();mnListClose();var ti=document.getElementById("mnTitleIn")
;if(ti)ti.focus()}function mnDel(id,ev){if(ev){ev.stopPropagation();ev.preventDefault()}if(MN_VIEW)return;var p=mnPage(id);if(!p)return
;if(!confirm("메모 「"+mnTitleOf(p)+"」을 지울까요? 되돌릴 수 없습니다."))return;MN_DOC.pages=MN_DOC.pages.filter(function(x){return x.id!==id})
;if(!MN_DOC.pages.length)MN_DOC.pages=[{id:mnNewId(),title:"",text:"",html:"",shared:false,ts:Date.now()}];if(!mnPage(MN_DOC.cur))MN_DOC.cur=MN_DOC.pages[0].id
;mnSet((mnCurPage()||{}).html||"");MN_DIRTY=true;mnSave();mnApplyMine()}function mnApplyMine(){if(!mnEd())return;var p=mnCurPage()||{}
;if(!MN_DIRTY)mnSet(p.html||"");var ti=document.getElementById("mnTitleIn");if(ti&&document.activeElement!==ti&&ti.value!==(p.title||""))ti.value=p.title||""
;var sh=document.getElementById("mnShare");if(sh)sh.value=p.shared?"1":"0";mnLen();mnRenderList()
;if(!MN_DIRTY)mnStat(p.ts?"저장됨 "+memoDate(p.ts)+(SRV?"":" · 이 컴퓨터에만"):SRV?"":"이 컴퓨터에만 저장")}function mnSetShare(v){if(MN_VIEW)return;var p=mnCurPage()
;if(!p)return;p.shared=v==="1";MN_DIRTY=true;mnSave();toastMsg(p.shared?"이 메모 한 장을 팀원이 읽을 수 있습니다(고치기는 나만)":"이 메모는 이제 나만 봅니다")}function mnSave(){
if(!mnEd()||MN_VIEW)return;if(MN_TIMER){clearTimeout(MN_TIMER);MN_TIMER=null}var p=mnCurPage();if(!p)return;p.html=mnGet();p.text=mnPlain();p.ts=Date.now()
;MN_DOC.ts=p.ts;MN_DOC.who=mnName();MN_DIRTY=false;try{localStorage.setItem(mnKey(),JSON.stringify(MN_DOC))}catch(e){
alert("저장 공간이 막혀 있어 메모장을 이 컴퓨터에 저장하지 못했습니다.")}mnRenderList();if(!SRV){mnStat("저장됨 "+memoDate(p.ts)+" · 이 컴퓨터에만");return}mnStat("저장하는 중…");fetch("/api/note",{
method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(MN_DOC),keepalive:true}).then(function(r){if(!r.ok)throw 0
;mnStat("저장됨 "+memoDate(p.ts))}).catch(function(){MN_DIRTY=true;mnStat("서버에 저장 못 함 — 이 컴퓨터에는 남아 있음. 잠시 뒤 다시 보냅니다");MN_TIMER=setTimeout(mnSave,15e3)})}
function mnPull(){var local=null;try{local=JSON.parse(localStorage.getItem(mnKey())||"null")}catch(e){}if(local)local=mnNorm(local);if(!SRV){
if(local)MN_DOC=local;mnApplyMine();return}fetch("/api/note",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
d=mnNorm(d);if(local&&(local.ts||0)>(d.ts||0)&&JSON.stringify(local.pages)!==JSON.stringify(d.pages)){MN_DOC=local;MN_DIRTY=true;mnApplyMine();mnSave()
}else if(!MN_DIRTY){var keep=MN_DOC&&MN_DOC.cur;var has=false;d.pages.forEach(function(p){if(p.id===keep)has=true});if(has)d.cur=keep;MN_DOC=d;try{
localStorage.setItem(mnKey(),JSON.stringify(MN_DOC))}catch(e){}mnApplyMine()}else mnApplyMine()}).catch(function(){if(local&&!MN_DIRTY)MN_DOC=local
;mnApplyMine();mnStat("서버와 연결 안 됨 — 이 컴퓨터 사본을 보여 줍니다")})}function mnPullAll(){if(!SRV)return;fetch("/api/notes",{cache:"no-store"}).then(function(r){
if(!r.ok)throw 0;return r.json()}).then(function(d){MN_ALL=d&&typeof d==="object"?d:{};mnViewOptions();if(MN_VIEW)mnApplyView()}).catch(function(){})}
function mnViewOptions(){var sel=document.getElementById("mnView");if(!sel)return;var names=Object.keys(MN_ALL).sort();var html='<option value="">내 것</option>'
;names.forEach(function(n){var k=(MN_ALL[n]&&MN_ALL[n].pages||[]).length;html+='<option value="'+memoEsc(n)+'">'+memoEsc(n)+"의 메모 ("+k+"장)</option>"})
;if(sel.innerHTML!==html){sel.innerHTML=html;sel.value=MN_VIEW&&MN_ALL[MN_VIEW]?MN_VIEW:"";if(MN_VIEW&&!MN_ALL[MN_VIEW])mnSetView("")}
sel.title=names.length?"「모두 봄」으로 둔 메모장 "+names.length+"개 — 골라서 읽기(읽기만)":"아직 「모두 봄」으로 둔 다른 사람 메모가 없습니다"}function mnSetView(v){if(MN_DIRTY)mnSave()
;MN_VIEW=v&&MN_ALL[v]?v:"";MN_VCUR=""
;var ta=mnEd(),sh=document.getElementById("mnShare"),tt=document.getElementById("mnTitle"),ti=document.getElementById("mnTitleIn"),ad=document.getElementById("mnAddBtn"),tb=document.getElementById("mnTb")
;if(MN_VIEW){ta.contentEditable="false";if(ti)ti.readOnly=true;if(sh)sh.style.display="none";if(ad)ad.style.display="none";if(tb)tb.style.display="none"
;if(tt)tt.textContent=MN_VIEW+"의 메모(읽기만)";mnApplyView()}else{ta.contentEditable="true";if(ti)ti.readOnly=false;if(sh)sh.style.display=""
;if(ad)ad.style.display="";if(tb)tb.style.display="";if(tt)tt.textContent="내 메모장";mnApplyMine()}}function mnViewCur(){var r=null
;mnViewPages().forEach(function(p){if(p.id===MN_VCUR)r=p});return r}function mnApplyView(){if(!mnEd()||!MN_ALL[MN_VIEW])return
;var pages=mnViewPages(),cur=mnViewCur();if(!cur){cur=pages[0]||null;MN_VCUR=cur?cur.id:""}mnSet(mnClean(cur&&(cur.html||mnText2Html(cur.text))||""))
;var ti=document.getElementById("mnTitleIn");if(ti)ti.value=cur?mnTitleOf(cur):"";mnLen();mnRenderList()
;mnStat((cur&&cur.ts?memoDate(cur.ts)+" 마지막 고침":"")+" · 읽기만 — 「복사」로 가져갈 수 있습니다")}function mnInit(){mnBuild();var u=mnUi()
;if(u.open===0)document.body.classList.add("mynote-tab");else mnOpen(false);if(!(MN_DOC.pages||[]).length)MN_DOC=mnNorm({});mnPull();mnPullAll()
;if(SRV)setInterval(function(){var ta=document.getElementById("mnTa"),ti=document.getElementById("mnTitleIn"),a=document.activeElement
;if(!MN_DIRTY&&ta&&a!==ta&&a!==ti)mnPull();if(document.body.classList.contains("mynote"))mnPullAll()},6e4)}function whoPing(){
if(!SRV||document.visibilityState==="hidden")return;fetch("/api/presence",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",keepalive:true
}).catch(function(){})}function whoAgo(ms){var m=Math.round(ms/6e4);if(m<1)return"방금";if(m<60)return m+"분 전";var h=Math.floor(m/60);if(h<24)return h+"시간 전"
;return Math.floor(h/24)+"일 전"}function whoFetch(cb){fetch("/api/presence",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()
}).then(function(d){cb(d)}).catch(function(){cb(null)})}function whoRows(d){var now=d.now||Date.now(),last=d.last||{},names={}
;(d.users||[]).forEach(function(n){names[n]=1});Object.keys(last).forEach(function(n){names[n]=1});return Object.keys(names).sort().map(function(n){
var t=last[n]||0;return{name:n,ts:t,on:!!t&&now-t<5*60*1e3,now:now}})}function whoUpdate(){var b=document.getElementById("whoBtn");if(!b||!IS_OWNER)return
;b.style.display="";whoFetch(function(d){if(!d)return;var on=whoRows(d).filter(function(r){return r.on}).map(function(r){return r.name})
;b.textContent="접속멤버 "+(on.length?on.join(" · "):"(없음)");b.title="지금 문서를 열어 둔 사람(5분 안에 신호) — 누르면 마지막 신호 시각까지. 작가만 보임";var others=on.filter(function(n){
return n!==LOGIN_NAME}).length;b.style.background=others?"#2e7d4f":"";b.style.color=others?"#fff":""})}function whoOpen(){whoFetch(function(d){
var ovl=document.createElement("div");ovl.className="memo-ovl";ovl.onclick=function(e){if(e.target===ovl)ovl.remove()}
;var html='<div class="memo-box"><h2 style="margin-top:0">접속멤버 — 지금 누가 들어와 있나 <span class="soft" style="font-size:13px">(작가만 보는 화면 · 5분 안에 신호가 있으면 접속 중)</span> <button style="float:right" onclick="this.closest(\'.memo-ovl\').remove()">닫기</button></h2>'
;if(!d)html+='<p class="note">서버에서 받지 못했습니다. 연결을 확인해 주세요.</p>';else{var rows=whoRows(d)
;html+='<table class="who"><tr><th>이름</th><th class="c" style="width:110px">지금</th><th class="c" style="width:160px">마지막 신호</th></tr>';rows.forEach(function(r){
html+="<tr><td><b>"+memoEsc(r.name)+"</b>"+(r.name===LOGIN_NAME?' <span class="soft">(나)</span>':"")+'</td><td class="c'+(r.on?" on":"")+'">'+(r.on?"● 접속 중":"—")+'</td><td class="c">'+(r.ts?whoAgo(r.now-r.ts)+' <span class="soft">'+memoDate(r.ts)+"</span>":'<span class="soft">기록 없음</span>')+"</td></tr>"
})
;html+='</table><p><button class="pbtn" onclick="this.closest(\'.memo-ovl\').remove();showTab(\'visit\')" title="위 메뉴의 「접속 기록」 탭으로 — 한 달 단위(작가만)">📅 접속 기록 탭 열기</button></p>'
;html+='<p class="note">문서를 열어 둔 화면이 1분마다 신호를 보냅니다. 창을 닫거나 다른 탭으로 가 있으면 신호가 끊겨 5분 뒤 「—」로 바뀝니다. 신호는 4분에 한 번만 오래 남기므로 「마지막 신호」는 몇 분 어긋날 수 있습니다.</p>'}
html+="</div>";ovl.innerHTML=html;document.body.appendChild(ovl)})}function whoInit(){if(!SRV)return;whoPing();setInterval(whoPing,6e4)
;document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")whoPing()});if(IS_OWNER){
var vt=document.getElementById("tab-visit");if(vt)vt.style.display="";whoUpdate();setInterval(whoUpdate,6e4)}}function visFetch(m,cb){
fetch("/api/visits"+(m?"?m="+encodeURIComponent(m):""),{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){cb(d)
}).catch(function(){cb(null)})}function visMin(m){m=Math.round(m||0);if(!m)return'<span class="soft">—</span>';if(m<60)return m+"분"
;return Math.floor(m/60)+"시간 "+(m%60?m%60+"분":"")}function visClock(ts){if(!ts)return"—";var d=new Date(ts)
;return("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}function visLoad(m){var box=document.getElementById("visBox");if(!box)return
;if(!IS_OWNER){box.innerHTML='<p class="note">이 탭은 작가만 볼 수 있습니다.</p>';return}box.innerHTML='<p class="note">접속 기록을 받아 오는 중…</p>';visFetch(m||"",function(d){
box.innerHTML=visHtml(d)})}function visHtml(d){var h='<h2>접속 기록 — 누가 언제 들어왔나 <span class="soft" style="font-size:13px">(작가만 보이는 탭)</span></h2>'
;if(!d)return h+'<p class="note">서버에서 받지 못했습니다. 연결을 확인해 주세요.</p>';var ms=(d.months||[]).slice().sort(),cur=d.month;h+='<p style="margin:6px 0 12px">달 고르기: '
;ms.forEach(function(m){
h+='<button class="pbtn" style="margin:2px 3px'+(m===cur?";background:#25405f;color:#fff;border-color:#25405f":"")+'" onclick="visLoad(\''+m+"')\">"+memoEsc(m.replace("-","년 ")+"월")+"</button>"
});h+=' <button class="pbtn" onclick="visLoad(\''+cur+'\')" title="지금 것으로 다시 받기">↻ 새로 받기</button></p>';var data=d.data||{},names=Object.keys(data).sort()
;if(!names.length)return h+'<p class="note"><b>'+memoEsc(cur.replace("-","년 ")+"월")+"</b>에는 접속 기록이 없습니다. 기록은 이 기능을 올린 뒤부터 쌓입니다.</p>";var byDay={},sum={}
;names.forEach(function(n){var rec=data[n]||{},days=Object.keys(rec),cnt=0,mins=0,first=0,last=0;days.forEach(function(k){var r=rec[k]||{};cnt+=r.n||0
;mins+=r.m||0;if(r.f&&(!first||r.f<first))first=r.f;if(r.l&&r.l>last)last=r.l;(byDay[k]=byDay[k]||[]).push({name:n,r:r})});sum[n]={days:days.length,cnt:cnt,
mins:mins,first:first,last:last}});h+='<h3 style="margin:16px 0 4px">날짜별 — 그날 누가 들어왔나</h3>'
;h+='<table class="tight"><tr><th class="c" style="width:110px">날짜</th><th class="c" style="width:70px">사람</th><th>누가 · 언제 <span class="soft" style="font-weight:normal">(처음~마지막 · 접속 횟수 · 머문 시간)</span></th></tr>'
;var days=Object.keys(byDay).sort(function(a,b){return+b-+a});days.forEach(function(day){var who=byDay[day].map(function(x){
return'<span class="pill" style="margin:1px 4px 1px 0;font-size:12px">'+memoEsc(x.name)+" <b>"+visClock(x.r.f)+"~"+visClock(x.r.l)+"</b> · "+(x.r.n||1)+"번 · "+visMin(x.r.m)+"</span>"
}).join("")
;h+='<tr><td class="c"><b>'+memoEsc(cur.slice(5).replace(/^0/,""))+"월 "+day+'일</b> <span class="soft">'+visWeek(cur,day)+'</span></td><td class="c">'+byDay[day].length+"명</td><td>"+who+"</td></tr>"
});h+="</table>";h+='<h3 style="margin:22px 0 4px">사람별 합계 — '+memoEsc(cur.replace("-","년 ")+"월")+"</h3>"
;h+='<table class="tight"><tr><th>이름</th><th class="c" style="width:80px">들어온 날</th><th class="c" style="width:80px">접속 횟수</th><th class="c" style="width:110px">머문 시간</th><th class="c" style="width:150px">처음</th><th class="c" style="width:150px">마지막</th></tr>'
;names.sort(function(a,b){return sum[b].days-sum[a].days}).forEach(function(n){var v=sum[n]
;h+="<tr><td><b>"+memoEsc(n)+"</b>"+(n===LOGIN_NAME?' <span class="soft">(나)</span>':"")+'</td><td class="c">'+v.days+'일</td><td class="c">'+v.cnt+'번</td><td class="c">'+visMin(v.mins)+'</td><td class="c soft" style="font-size:12px">'+(v.first?memoDate(v.first):"—")+'</td><td class="c soft" style="font-size:12px">'+(v.last?memoDate(v.last):"—")+"</td></tr>"
});var noRec=(d.users||[]).filter(function(n){return!data[n]});h+="</table>"
;if(noRec.length)h+='<p class="note">이 달에 한 번도 안 들어온 사람: <b>'+memoEsc(noRec.join(" · "))+"</b></p>"
;h+='<p class="note">문서를 열어 둔 화면이 1분마다 신호를 보내고, 기록은 <b>15분에 한 번</b>만 남깁니다(무료 저장소의 하루 쓰기 한도 때문). 그래서 「머문 시간」은 어림이고 「처음·마지막」은 몇 분 어긋날 수 있습니다. 30분 넘게 끊겼다 다시 들어오면 <b>접속 한 번</b>을 더 셉니다. 날짜는 한국 시각 기준입니다. <b>이 탭은 작가에게만 보이고, 다른 사람이 주소를 직접 쳐도 서버가 거절합니다.</b></p>'
;return h}function visWeek(ym,day){var p=ym.split("-");var d=new Date(+p[0],+p[1]-1,+day);return"("+"일월화수목금토".charAt(d.getDay())+")"}
var TOC_PANES=["howto","sofar","bundles","links","looks"];function tocTitle(t){t=(t||"").replace(/[\s ]+/g," ").trim();var i=t.indexOf(" — ")
;if(i>5)t=t.slice(0,i);i=t.indexOf(" (");if(i>5)t=t.slice(0,i);return t.length>28?t.slice(0,28)+"…":t}function tocGo(id){var el=document.getElementById(id)
;if(el)el.scrollIntoView({block:"start",behavior:"smooth"})}function tocBuild(){TOC_PANES.forEach(function(id){var p=document.getElementById("pane-"+id)
;if(!p||p.querySelector(".ptoc"))return;var hs=q("h2,h3",p).filter(function(el){return!el.closest(".bd,.bb,.script-box,.memo-ovl,#myNote")})
;if(hs.length<3)return;var h="<b>이 안에</b>";hs.forEach(function(el,i){if(!el.id)el.id="sec-"+id+"-"+i
;h+='<a href="#'+el.id+'"'+(el.tagName==="H3"?' class="lv3"':"")+" onclick=\"tocGo('"+el.id+"');return false;\">"+(el.tagName==="H3"?"· ":"")+memoEsc(tocTitle(el.textContent))+"</a>"
});var d=document.createElement("div");d.className="ptoc";d.innerHTML=h;p.insertBefore(d,p.firstChild)})}function showScript(id){
q(".script-box").forEach(function(b){b.style.display=id==="all"||"sb-"+id===b.id?"block":"none"});var toc=document.getElementById("scriptToc")
;if(toc)toc.style.display=id&&id!=="all"?"none":"block";try{localStorage.setItem("wt_script",id||"")}catch(e){}if(id&&id!=="all"){
var b=document.getElementById("sb-"+id);if(b)setTimeout(function(){b.scrollIntoView({block:"start"})},30)}}
var PLAN_DATA=__PLAN_DATA__,PLAN_KEY="wt_plan",PLAN_S4_START=__PLAN_START__,PLAN_S4_TARGET=__PLAN_A__,PLAN_S5_TARGET=__PLAN_B__,SEASON_A="__SEASON_A__",SEASON_B="__SEASON_B__"
;function planItem(id,st){for(var i=0;i<PLAN_DATA.items.length;i++)if(PLAN_DATA.items[i].id===id)return PLAN_DATA.items[i];var cu=st&&st.custom||[]
;for(var j=0;j<cu.length;j++)if(cu[j].id===id)return cu[j];return null}function planDefault(){var st={s4:[],s5:[],custom:[],who:"",ts:0}
;PLAN_DATA["default"].forEach(function(d){var it=planItem(d[0]);if(!it)return;(d[1]===4?st.s4:st.s5).push({id:d[0],hwa:d[0]==="jelly79"?d[2]:null})});return st}
function planFix(s){if(s&&!s.custom)s.custom=[];if(s&&!s.trash)s.trash=[];if(s&&(!s.sc||!s.sc.order||!s.sc.hidden))s.sc={order:s.sc&&s.sc.order||[],
hidden:s.sc&&s.sc.hidden||[]};return s}function planLoad(){try{var s=JSON.parse(localStorage.getItem(PLAN_KEY)||"null");if(s&&s.s4&&s.s5)return planFix(s)
}catch(e){}return planDefault()}function planLocal(st){try{localStorage.setItem(PLAN_KEY,JSON.stringify(st))}catch(e){}}function planPull(cb){if(!SRV){
if(cb)cb(false);return}fetch("/api/plan",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){if(d&&d.s4&&d.s5){planFix(d)
;var s=JSON.stringify(d);var ch=s!==(localStorage.getItem(PLAN_KEY)||"");if(ch){planLocal(d)}if(cb)cb(ch)}else if(cb)cb(false)}).catch(function(){
if(cb)cb(false)})}function planMutate(fn){function go(st){planFix(st);fn(st);var u=memoUser();st.who=u.name;st.ts=Date.now();planLocal(st)
;if(SRV)fetch("/api/plan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(st)}).then(function(r){if(!r.ok){
alert(r.status===403?"이 일(휴지통 완전히 지우기)은 작가만 할 수 있어 서버가 거절했습니다. 화면을 서버 상태로 되돌립니다.":"서버가 저장을 거절했습니다("+r.status+").");try{localStorage.removeItem(PLAN_KEY)
}catch(e){}planPull(function(){planRender()})}}).catch(function(){alert("서버에 저장하지 못했습니다. 이 컴퓨터에는 남아 있습니다.")});planRender()}if(!SRV){go(planLoad());return}
fetch("/api/plan",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){go(d&&d.s4&&d.s5?d:planLoad())}).catch(function(){
go(planLoad())})}function planFind(st,id){for(var k of["s4","s5"]){for(var i=0;i<st[k].length;i++)if(st[k][i].id===id)return[k,i]}return null}
function planToTrash(st,id){var f=planFind(st,id);if(f)st[f[0]].splice(f[1],1);var it=null;st.custom=st.custom.filter(function(c){if(c.id===id){it=c
;return false}return true});if(it){it.trashed=Date.now();it.trashedBy=memoUser().name;st.trash.push(it)}}function planRemove(id){var it=planItem(id,planLoad())
;planMutate(function(st){if(it&&it.custom){planToTrash(st,id)}else{var f=planFind(st,id);if(f)st[f[0]].splice(f[1],1)}})}function planTrashRestore(id){
planMutate(function(st){var it=null;st.trash=st.trash.filter(function(c){if(c.id===id){it=c;return false}return true});if(it){delete it.trashed
;delete it.trashedBy;st.custom.push(it)}})}function planTrashPurge(id){if(!IS_OWNER){alert("완전히 지우기는 작가만 할 수 있습니다.");return}var st0=planLoad(),it=null
;st0.trash.forEach(function(c){if(c.id===id)it=c});if(!it)return;if(!confirm("「"+it.name+"」을 휴지통에서 완전히 지울까요? 이건 되돌릴 수 없습니다."))return;planMutate(function(st){
st.trash=st.trash.filter(function(c){return c.id!==id})})}function planTrashPurgeAll(){if(!IS_OWNER){alert("휴지통 비우기는 작가만 할 수 있습니다.");return}
var n=(planLoad().trash||[]).length;if(!n)return;if(!confirm("휴지통의 이야기 "+n+"개를 완전히 지울까요? 되돌릴 수 없습니다."))return;planMutate(function(st){st.trash=[]})}
function trashRender(st){var box=document.getElementById("trashBox");if(!box)return;var tr=st.trash||[],hid=st.sc&&st.sc.hidden||[],html=""
;html+='<h3>편성표에서 지운 이야기 <span class="soft" style="font-size:13px">('+tr.length+"개 · 직접 적어 넣었던 것)</span></h3>"
;if(!tr.length)html+='<p class="note">없습니다.</p>';else{
html+='<table><tr><th>이야기</th><th class="c" style="width:110px">원작</th><th class="c" style="width:170px">누가 · 언제 지웠나</th><th class="c" style="width:220px">고치기</th></tr>'
;tr.forEach(function(it){
html+="<tr><td><b>"+memoEsc(it.name)+'</b></td><td class="c">'+planSrcLink(it.src)+'</td><td class="c soft" style="font-size:12px">'+memoEsc(it.trashedBy||"")+(it.trashed?"<br>"+memoDate(it.trashed):"")+'</td><td class="c"><button class="pbtn" onclick="planTrashRestore(\''+it.id+'\')" title="편성표 대기 목록으로 되살리기">되살리기</button> '+(IS_OWNER?'<button class="pbtn pdel" onclick="planTrashPurge(\''+it.id+'\')" title="되돌릴 수 없음">완전히 지우기</button>':'<span class="soft" style="font-size:12px">완전히 지우기는 작가만</span>')+"</td></tr>"
});html+="</table>";if(IS_OWNER)html+='<p><button class="pbtn pdel" onclick="planTrashPurgeAll()">🗑 휴지통 비우기 (작가만)</button></p>'}box.innerHTML=html
;var n=tr.length,tb=document.getElementById("tab-trash");if(tb)tb.textContent="휴지통"+(n?" ("+n+")":"")}function planAdd(id,season){planMutate(function(st){
if(planFind(st,id))return;st[season].push({id:id,hwa:null})})}function planMove(id,dir){planMutate(function(st){var f=planFind(st,id);if(!f)return
;var arr=st[f[0]],i=f[1],j=i+dir;if(j<0||j>=arr.length)return;var t=arr[i];arr[i]=arr[j];arr[j]=t})}function planSwitch(id){planMutate(function(st){
var f=planFind(st,id);if(!f)return;var it=st[f[0]].splice(f[1],1)[0];st[f[0]==="s4"?"s5":"s4"].push(it)})}function planHwa(id,v){var n=parseFloat(v)
;n=v===""||isNaN(n)?null:Math.max(.5,Math.round(n*2)/2);planMutate(function(st){var f=planFind(st,id);if(f)st[f[0]][f[1]].hwa=n})}function planReset(){
if(!confirm("편성표를 문서를 만들 때의 「처음 안」으로 되돌릴까요? 팀이 바꾼 순서는 사라집니다(메모와 직접 적은 이야기는 그대로)."))return;planMutate(function(st){var d=planDefault();st.s4=d.s4;st.s5=d.s5})}
function planVerdict(v){return'<span class="vd '+({"꼭 넣기":"v1","넣기":"v2","조건부":"v3","직접 적음":"v3","판정 전":"v0","웹툰이 그림":"v4"}[v]||"v2")+'">'+memoEsc(v)+"</span>"}
function planSrcLink(src){var m=/^\s*(\d{1,3})\s*(?:[~\-]\s*(\d{1,3}))?\s*$/.exec(src||"");if(!m)return memoEsc(src||"");var n=+m[1],e=+(m[2]||m[1])
;var a=Math.floor((n-1)/50)*50+1,b=a+49;if(e>b)e=b;if(e<n)e=n;var pad=function(x){return("000"+x).slice(-3)};b=Math.min(b,__LAST__);if(e>b)e=b
;return'<a class="src" href="../원작/원작_'+pad(a)+"-"+pad(b)+".html?r="+n+"-"+e+"#c"+n+'" target="_blank" title="원작 '+n+"~"+e+'화만 열립니다">'+memoEsc(src)+"</a>"}
function planAddCustom(key){var nm=(document.getElementById("planCName_"+key)||{}).value||"",src=(document.getElementById("planCSrc_"+key)||{}).value||""
;nm=nm.trim();src=src.replace(/\s+/g,"").replace(/[–—-]/g,"~").replace(/화/g,"");if(!nm){alert("이야기 이름을 적어 주세요(예: 거북이 — 강릉 바다).");return}
if(src&&!/^\d{1,3}(~\d{1,3})?$/.test(src)){alert("원작 회차는 「56」 또는 「56~59」처럼 적어 주세요.");return}var id="c"+Date.now().toString(36);planMutate(function(st){
st.custom.push({id:id,name:nm,src:src,v:"직접 적음",who:"",tags:[],hwa:"—",custom:true});st[key].push({id:id,hwa:null})})}function planCustomDelete(id){
planMutate(function(st){planToTrash(st,id)})}function planName(it){if(it.custom)return"<b>"+memoEsc(it.name)+'</b> <span class="soft">직접 적음 · 설계서 없음</span>'
;return'<a href="#b-'+it.id+'" onclick="goBundle(\''+it.id+"');return false;\">"+memoEsc(it.name)+"</a>"}function planSrc(it){
return it.custom?planSrcLink(it.src):memoEsc(it.src)}function planTable(st,key,title,target,startNo){var arr=st[key],no=startNo,sum=0,rows="",prev=null,unset=0
;var WATCH=["이별","후원","야생","해외","손님","수술","창작","회깜삽"];arr.forEach(function(e,i){var it=planItem(e.id,st);if(!it)return
;var n=e.hwa,a=no,b=no,set=n!=null&&!isNaN(n);if(set){b=Math.round(no+n-1);if(b<a)b=a;no=b+1;sum+=n}else unset++;var same=[];if(prev){
(it.tags||[]).forEach(function(t){if(WATCH.indexOf(t)>=0&&(prev.tags||[]).indexOf(t)>=0)same.push(t)})}
var warn=same.length?'<div style="font-size:12px;color:#b03030;margin-top:2px">⚠ 바로 앞 묶음과 같은 종류('+memoEsc(same.join("·"))+") — 연달아 두면 지루해질 수 있음. 「뭐가 다른가」: "+memoEsc(it.differs||"(설계서 참조)")+"</div>":""
;prev=it;var meta=it.who||(it.tags||[]).length?' <span class="soft">'+memoEsc(it.who)+" · "+memoEsc((it.tags||[]).join(" "))+"</span>":""
;rows+='<tr><td class="c"><b>'+(set?a===b?a:a+"~"+b:'<span style="color:#b7791f">미정</span>')+"</b></td><td>"+planName(it)+meta+warn+'</td><td class="c">'+planVerdict(it.v)+'</td><td class="c">'+planSrc(it)+"</td>"+'<td class="c"><input type="number" step="0.5" min="0.5" value="'+(set?n:"")+'" placeholder="미정" style="width:56px;font-family:inherit" onchange="planHwa(\''+it.id+'\',this.value)" title="웹툰 화수 — 팀이 정합니다"><div class="soft" style="font-size:11px">참고 '+it.hwa+"</div></td>"+'<td class="c" style="white-space:nowrap"><button class="pbtn" onclick="planMove(\''+it.id+'\',-1)" title="위로">▲</button><button class="pbtn" onclick="planMove(\''+it.id+'\',1)" title="아래로">▼</button><button class="pbtn" onclick="planSwitch(\''+it.id+'\')" title="다른 구간으로">'+(key==="s4"?SEASON_B+"로":SEASON_A+"로")+'</button><button class="pbtn pdel" onclick="planRemove(\''+it.id+'\')" title="'+(it.custom?"직접 적은 이야기 — 휴지통으로(되살릴 수 있음)":"편성에서 빼기(대기 목록으로)")+'">'+(it.custom?"휴지통에":"빼기")+"</button></td></tr>"
})
;var diff=Math.round((sum-target)*10)/10,dtxt=diff===0?'<b style="color:#2e7d4f">딱 맞음</b>':diff>0?'<b style="color:#b03030">'+diff+"화 초과</b>":'<b style="color:#b7791f">'+-diff+"화 남음</b>"
;var used={};st.s4.concat(st.s5).forEach(function(e){used[e.id]=1});var opts=PLAN_DATA.items.concat(st.custom||[]).filter(function(it){return!used[it.id]
}).sort(function(a,b){var o={"꼭 넣기":0,"넣기":1,"조건부":2,"직접 적음":3};return(o[a.v]||3)-(o[b.v]||3)}).map(function(it){
return'<option value="'+it.id+'">['+it.v+"] "+memoEsc(it.name)+(it.custom?it.src?" (원작 "+memoEsc(it.src)+")":"":" ("+it.hwa+"화)")+"</option>"}).join("")
;var addRow='<tr style="background:#f7f9fc"><td class="c" style="color:#2e7d4f;font-weight:bold">＋ 추가</td><td colspan="5"><select id="planSel_'+key+'" style="font-family:inherit;font-size:12.5px;max-width:420px"><option value="">— 대기 목록에서 고르기 —</option>'+opts+'</select> <button class="pbtn" onclick="var s=document.getElementById(\'planSel_'+key+"'); if(s.value) planAdd(s.value,'"+key+'\');">이 시즌 끝에 넣기</button> <span class="soft">넣은 뒤 ▲▼로 자리를 옮기세요</span>'+'<div style="margin-top:6px"><span class="soft">목록에 없는 이야기는 직접 적기 →</span> <input type="text" id="planCName_'+key+'" placeholder="이야기 이름 (예: 거북이 — 강릉 바다)" style="width:230px;font-family:inherit;font-size:12.5px"> <input type="text" id="planCSrc_'+key+'" placeholder="원작 회차 (예: 56~59)" style="width:130px;font-family:inherit;font-size:12.5px"> <button class="pbtn" onclick="planAddCustom(\''+key+"')\">직접 적어 이 시즌 끝에 넣기</button></div></td></tr>"
;return"<h3>"+title+' <span class="soft" style="font-size:13px">('+arr.length+"묶음 · 정해진 화수 "+Math.round(sum*10)/10+"화"+(unset?" · 미정 "+unset+"묶음":"")+" / 목표 "+target+"화 → "+dtxt+")</span></h3>"+'<table><tr><th class="c" style="width:80px">웹툰 화</th><th>이야기</th><th class="c" style="width:70px">등급</th><th class="c" style="width:110px">원작</th><th class="c" style="width:80px">화수<br><span class="soft" style="font-weight:normal">(팀이 정함)</span></th><th class="c" style="width:230px">고치기</th></tr>'+(rows||'<tr><td colspan="6" class="note">비어 있음 — 아래 「＋ 추가」로 넣으세요</td></tr>')+addRow+"</table>"
}var PLAN_FILTER="";function planFilter(v){PLAN_FILTER=PLAN_FILTER===v?"":v;planRender()}function planRender(){var box=document.getElementById("planBox")
;if(!box)return;var st=planLoad();var s4sum=0;st.s4.forEach(function(e){if(e.hwa!=null)s4sum+=e.hwa});var s5start=PLAN_S4_START+Math.round(s4sum)
;var html='<p class="note">'+(st.ts?"마지막으로 고친 사람: <b>"+memoEsc(st.who||"")+"</b> "+memoDate(st.ts):"아직 아무도 안 고침 — 처음 안 그대로")+' · <button onclick="planReset()">처음 안으로 되돌리기</button></p>'
;html+=planTable(st,"s4",SEASON_A+" ("+PLAN_S4_START+"~)",PLAN_S4_TARGET,PLAN_S4_START)
;html+=planTable(st,"s5",SEASON_B+" ("+s5start+"~)",PLAN_S5_TARGET,s5start);var used={};st.s4.concat(st.s5).forEach(function(e){used[e.id]=1})
;var rest=PLAN_DATA.items.concat(st.custom||[]).filter(function(it){return!used[it.id]&&(!PLAN_FILTER||it.v===PLAN_FILTER)});var order={"꼭 넣기":0,"넣기":1,"조건부":2,
"판정 전":3,"직접 적음":4,"웹툰이 그림":5};rest.sort(function(a,b){return(order[a.v]||3)-(order[b.v]||3)})
;html+='<h3>대기 목록 <span class="soft" style="font-size:13px">(편성에 안 들어간 설계서와 직접 적은 이야기 · 등급으로 걸러 보기: ';["꼭 넣기","넣기","조건부","직접 적음","웹툰이 그림"].forEach(function(v){
html+='<button class="pbtn'+(PLAN_FILTER===v?" on":"")+'" onclick="planFilter(\''+v+"')\">"+v+"</button> "})
;html+=')</span></h3><table><tr><th>이야기</th><th class="c" style="width:70px">등급</th><th class="c" style="width:110px">원작</th><th class="c" style="width:90px">참고 화수</th><th class="c" style="width:260px">넣기</th></tr>'
;rest.forEach(function(it){
html+="<tr><td>"+planName(it)+(it.who?' <span class="soft">'+memoEsc(it.who)+"</span>":"")+'</td><td class="c">'+planVerdict(it.v)+'</td><td class="c">'+planSrc(it)+'</td><td class="c">'+it.hwa+'</td><td class="c"><button class="pbtn" onclick="planAdd(\''+it.id+"','s4')\">"+SEASON_A+'에 넣기</button> <button class="pbtn" onclick="planAdd(\''+it.id+"','s5')\">"+SEASON_B+"에 넣기</button>"+(it.custom?' <button class="pbtn pdel" onclick="planCustomDelete(\''+it.id+'\')" title="직접 적은 이야기를 휴지통으로(되살릴 수 있음)">휴지통에</button>':"")+"</td></tr>"
});if(!rest.length)html+='<tr><td colspan="5" class="note">대기 중인 이야기가 없습니다</td></tr>';html+="</table>";var tr=st.trash||[]
;if(tr.length)html+='<p class="note">🗑 지운 이야기 '+tr.length+'개가 <a href="#" onclick="showTab(\'trash\');return false;">휴지통</a> 탭에 있습니다(되살릴 수 있음).</p>'
;box.innerHTML=html;try{scriptHwaSync(st)}catch(e){console.error(e)}try{trashRender(st)}catch(e){console.error(e)}}function planPositions(st){
var pos={},no=PLAN_S4_START,s4sum=0;st.s4.forEach(function(e){if(e.hwa!=null&&!isNaN(e.hwa))s4sum+=e.hwa});["s4","s5"].forEach(function(k){
if(k==="s5")no=PLAN_S4_START+Math.round(s4sum);st[k].forEach(function(e){var n=e.hwa,set=n!=null&&!isNaN(n),a=no;if(set){var b=Math.round(no+n-1);if(b<a)b=a
;no=b+1}pos[e.id]={start:a,n:set?n:null,season:k}})});return pos}function scriptHwaSync(st){var els=q(".sc-hwa");if(!els.length)return;var pos=planPositions(st)
;els.forEach(function(el){
var b=el.getAttribute("data-b")||"",p=parseInt(el.getAttribute("data-p"),10)||0,h=el.getAttribute("data-h")||"",pre=el.tagName==="SPAN"?"웹툰 ":"",txt,num=null,tip=""
;if(!b){txt=pre+(h?h+"화":"—");tip="어느 설계서의 글콘티인지 아직 안 이어 둠 — 제목의 숫자 그대로"}else if(!pos[b]){txt=pre+"대기"
;tip="이 이야기가 편성표에서 빠져 있습니다. 글콘티는 그대로 남아 있고, 편성표에 다시 넣으면 번호가 붙습니다"}else if(pos[b].n==null){txt=pre+"미정"
;tip="편성표에서 이 이야기의 화수를 아직 정하지 않았습니다(시즌"+(pos[b].season==="s4"?"4":"5")+")"}else{num=pos[b].start+p-1;var over=p>pos[b].n;txt=pre+num+"화"+(over?" ⚠":"")
;tip=over?"편성표에는 "+pos[b].n+"화인데 글콘티는 "+p+"편째 — 화수를 맞추거나 글콘티를 합쳐야 합니다":"편성표 기준(시즌"+(pos[b].season==="s4"?"4":"5")+")"}el.textContent=txt;el.title=tip
;el.setAttribute("data-num",num==null?"":num)});scriptListSync(st)}function scAutoOrder(){return q("#scriptToc tr.toc-row").map(function(r){
var c=r.querySelector(".sc-hwa");var v=c?parseInt(c.getAttribute("data-num"),10):NaN;return{id:r.getAttribute("data-sid"),
i:parseInt(r.getAttribute("data-i"),10)||0,v:isNaN(v)?1e9:v}}).sort(function(a,b){return a.v-b.v||a.i-b.i}).map(function(k){return k.id})}
function scVisibleOrder(st){var sc=st&&st.sc||{order:[],hidden:[]},hid={};sc.hidden.forEach(function(x){hid[x]=1});var seen={},out=[]
;sc.order.forEach(function(x){if(!hid[x]&&!seen[x]&&document.querySelector('#scriptToc tr[data-sid="'+x+'"]')){out.push(x);seen[x]=1}})
;scAutoOrder().forEach(function(x){if(!hid[x]&&!seen[x]){out.push(x);seen[x]=1}});return out}function scriptListSync(st){
var tbl=document.getElementById("scriptTocTbl"),htbl=document.getElementById("scriptHiddenTbl"),box=document.getElementById("scriptHiddenBox")
;if(!tbl||!htbl)return;var sc=st.sc||{order:[],hidden:[]},rowOf={};q("#scriptToc tr.toc-row").forEach(function(r){rowOf[r.getAttribute("data-sid")]=r})
;var vis=scVisibleOrder(st);vis.forEach(function(id,i){var r=rowOf[id];if(!r)return;tbl.appendChild(r);r.querySelector(".sc-no").textContent=String(i+1)
;r.querySelector(".sc-live").style.display="";r.querySelector(".sc-dead").style.display="none"});var nh=0;sc.hidden.forEach(function(id){var r=rowOf[id]
;if(!r)return;nh++;htbl.appendChild(r);r.querySelector(".sc-no").textContent="—";r.querySelector(".sc-live").style.display="none"
;r.querySelector(".sc-dead").style.display=""});if(box){box.style.display="none"}var nt=document.getElementById("scriptTrashNote");if(nt){
nt.style.display=nh?"":"none";nt.innerHTML="🗑 목록에서 뺀 글콘티 "+nh+'편이 <a href="#" onclick="showTab(\'trash\');return false;">휴지통</a> 탭에 있습니다(되살릴 수 있음).'}}
function planScMove(id,dir){planMutate(function(st){var arr=scVisibleOrder(st);var i=arr.indexOf(id),j=i+dir;if(i<0||j<0||j>=arr.length)return;var t=arr[i]
;arr[i]=arr[j];arr[j]=t;st.sc.order=arr})}function planScHide(id){planMutate(function(st){if(st.sc.hidden.indexOf(id)<0)st.sc.hidden.push(id)
;st.sc.order=st.sc.order.filter(function(x){return x!==id})})}function planScShow(id){planMutate(function(st){st.sc.hidden=st.sc.hidden.filter(function(x){
return x!==id});if(st.sc.order.length&&st.sc.order.indexOf(id)<0)st.sc.order.push(id)})}function planScReset(){
if(!confirm("글콘티 목록을 편성표 순서로 다시 맞출까요? ▲▼로 바꾼 순서는 사라집니다(뺀 글콘티는 그대로)."))return;planMutate(function(st){st.sc.order=[]})}
window.addEventListener("DOMContentLoaded",function(){loginInit(function(){try{planRender();planPull(function(ch){if(ch)planRender()})
;if(SRV)setInterval(function(){planPull(function(ch){if(ch)planRender()})},2e4)}catch(e){console.error(e)}try{var ss=localStorage.getItem("wt_script")||""
;if(ss&&document.getElementById("sb-"+ss))showScript(ss)}catch(e){}try{seenPull(function(){notifUpdate()})}catch(e){}memoInit();try{mapMarkMemos()}catch(e){}
try{dhInit()}catch(e){console.error(e)}try{edInit()}catch(e){console.error(e)}try{chibiInit()}catch(e){console.error(e)}try{upInit()}catch(e){console.error(e)}
try{tocBuild()}catch(e){console.error(e)}try{mnInit()}catch(e){console.error(e)}try{whoInit()}catch(e){console.error(e)}memoSyncStatus(true)
;memoSyncPull(function(ch){if(ch)memoRerenderAll()});if(SRV)setInterval(function(){memoSyncPull(function(ch){if(ch)memoRerenderAll()})},2e4)
;q(".bh").forEach(function(h){h.addEventListener("click",function(e){if(e.target.tagName==="INPUT"||e.target.tagName==="A")return;var c=h.parentNode
;if(c.className.indexOf("open")>=0)c.className=c.className.replace(/\s*open/,"");else c.className+=" open"})});var t="howto";try{
t=localStorage.getItem("wt_tab")||"howto"}catch(e){}if(t==="glance")t="howto";if(t==="first")t="looks";if(!document.getElementById("pane-"+t))t="howto"
;showTab(t);applyFilter()})});