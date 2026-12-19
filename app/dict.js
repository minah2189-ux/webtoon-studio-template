/* 작법 사전
   - 자료: craft/작법사전.json (개념·헷갈리는 짝·작법서). AI 초안 · 작가 미승인.
   - craft/ 공통 자료(작법 사전·강의 노트·컷 점검표·참고 작품·재미의 공식 Claude 점수)는 app/craft 에서 함께 들어간다. 작품 자료는 작품/craft 에. 파일이 없거나 비어 있으면 탭마다 「아직 자료가 없어요」 안내를 보인다.
   - 잊었을 때 30초 안에: 찾기 → 한 문장 정의 → 헷갈리는 짝 → 웹툰에서 → 내 원고 점검. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  document.head.append(h('style', { text: [
    '.dc-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
    '.dc-top input{flex:1;min-width:200px;font:inherit;font-size:14px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}',
    '.dc-chips{display:flex;gap:6px;flex-wrap:wrap}.dc-chips button{font:inherit;font-size:12.5px;padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink2);cursor:pointer}',
    '.dc-chips button.on{background:var(--acc);border-color:var(--acc);color:#fff!important;font-weight:700}',
    '.dc-lay{display:grid;grid-template-columns:270px minmax(0,1fr);gap:14px;align-items:start}',
    '.dc-list{position:sticky;top:74px;max-height:calc(100vh - 100px);overflow:auto;padding:4px}',
    '.dc-g{font-size:11.5px;font-weight:800;color:var(--mut);margin:10px 8px 4px;letter-spacing:.02em}',
    '.dc-it{display:block;width:100%;text-align:left;border:0;background:none;font:inherit;padding:6px 10px;border-radius:8px;cursor:pointer;color:var(--ink)}',
    '.dc-it small{display:block;color:var(--mut);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.dc-it:hover{background:var(--soft)}.dc-it.on{background:var(--accs);color:var(--acc);font-weight:700}',
    '.dc-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.dc-h h2{margin:0;font-size:22px}.dc-h .en{color:var(--mut);font-size:13px}',
    '.dc-short{font-size:16px;line-height:1.7;font-weight:600;margin:10px 0 6px;padding:10px 14px;border-left:4px solid var(--acc);background:var(--soft);border-radius:0 10px 10px 0}',
    '.dc-plain{font-size:14px;line-height:1.8;margin:6px 0 12px}',
    '.dc-sec{margin:12px 0 0}.dc-sec>b{display:block;font-size:12.5px;color:var(--mut);margin-bottom:5px}',
    '.dc-vs{display:grid;grid-template-columns:150px minmax(0,1fr);gap:4px 12px;font-size:13.5px;line-height:1.65;padding:6px 0;border-top:1px solid var(--line)}',
    '.dc-chk{margin:0;padding-left:20px;font-size:13.5px;line-height:1.8}',
    '.dc-src{font-size:12.5px;line-height:1.6;color:var(--ink2)}.dc-src a{color:var(--acc)}',
    '.dc-ok{font-size:11px;font-weight:800;border-radius:999px;padding:1px 7px;margin-left:4px}',
    '.dc-ok.y{background:color-mix(in srgb,#3d9a6a 16%,transparent);color:#2c7a52}.dc-ok.n{background:color-mix(in srgb,#b03a48 14%,transparent);color:#b03a48}',
    '[data-theme=dark] .dc-ok.y{color:#7fd1a5}[data-theme=dark] .dc-ok.n{color:#f0909b}',
    '.dc-lnk{border:0;background:none;padding:0;font:inherit;color:var(--acc);text-decoration:underline;cursor:pointer}',
    '.dc-pairs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;margin-bottom:12px}',
    '.dc-pair{border:1px solid var(--line);border-radius:12px;padding:9px 12px;background:var(--card);font-size:13px;line-height:1.6}',
    '.dc-pair b{font-size:13.5px}',
    '.dc-books{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}',
    '.dc-book{border:1px solid var(--line);border-radius:12px;padding:11px 13px;background:var(--card);font-size:13px;line-height:1.65}',
    '.dc-book h3{margin:0 0 2px;font-size:15px}.dc-book .o{color:var(--mut);font-size:12px}',
    '.dc-tags{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0}.dc-tags span,.dc-tags button{font:inherit;font-size:11.5px;padding:1px 8px;border-radius:999px;background:var(--soft);border:0;color:var(--ink2)}',
    '.dc-tags button{cursor:pointer;color:var(--acc)}',
    '.dc-rev{font-size:12.5px;line-height:1.6;border:1px dashed #c9a23e;border-radius:10px;padding:7px 10px;margin-top:12px;color:var(--ink2)}',
    '.dc-d{border-top:1px solid var(--line);padding:2px 0}.dc-d>summary{cursor:pointer;list-style:none;display:flex;gap:8px;align-items:center;padding:8px 2px;font-weight:700;font-size:13.5px}',
    '.dc-d>summary::-webkit-details-marker{display:none}.dc-d>summary .n{display:inline-block;min-width:22px;height:22px;border-radius:50%;background:var(--soft);color:var(--acc);text-align:center;font-size:12px;line-height:22px}',
    '.dc-d[open]>summary .n{background:var(--acc);color:#fff}.dc-d>summary small{color:var(--mut);font-weight:500;font-size:11.5px}',
    '.dc-d>div{padding:0 2px 10px 30px;font-size:13.5px;line-height:1.75}',
    '.dc-who{display:inline-block;font-size:10.5px;font-weight:800;border-radius:6px;padding:0 6px;margin-left:6px;vertical-align:1px}',
    '.dc-who.bk{background:color-mix(in srgb,#2f6fb0 13%,transparent);color:#2f6fb0}.dc-who.ai{background:color-mix(in srgb,#8c80d0 18%,transparent);color:var(--acc)}',
    '.dc-star{border:0;background:none;font-size:22px;cursor:pointer;color:#c9a23e;padding:0 4px;line-height:1}',
    '.dc-exs{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin:4px 0 12px}',
    '.dc-ex{border:1px solid var(--line);border-radius:12px;padding:9px 11px;background:var(--card);font-size:13.3px;line-height:1.7}',
    '.dc-ex .k{display:inline-block;font-size:10.5px;font-weight:800;border-radius:6px;padding:0 6px;margin-right:5px}',
    '.dc-ex .k.ours{background:color-mix(in srgb,#3d9a6a 16%,transparent);color:#2c7a52}.dc-ex .k.other{background:color-mix(in srgb,#2f6fb0 13%,transparent);color:#2f6fb0}.dc-ex .k.made{background:var(--soft);color:var(--ink2)}',
    '.dc-ex b{font-size:13.5px}.dc-ex .s{color:var(--mut);font-size:11.3px;margin-top:4px;word-break:break-all}',
    '.dc-ex .sn{display:inline-block;font-size:10.5px;font-weight:800;border-radius:6px;padding:0 6px;margin-left:5px;background:color-mix(in srgb,#c9a23e 20%,transparent);color:#8a6a12}',
    '.dc-wk{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}',
    '.dc-w{border:1px solid var(--line);border-radius:12px;padding:9px 11px;background:var(--card);font-size:13px;line-height:1.65;display:flex;flex-direction:column;gap:4px}',
    '.dc-w.y{border-color:#c9a23e}.dc-w.n{opacity:.72}.dc-w .t{font-weight:800;font-size:14px}.dc-w .m{color:var(--mut);font-size:11.5px}',
    '.dc-w .bt{display:flex;gap:5px;margin-top:2px}.dc-w .bt button{font:inherit;font-size:12px;border:1px solid var(--line);background:var(--soft);border-radius:8px;padding:2px 9px;cursor:pointer;color:var(--ink2)}',
    '.dc-w .bt button.on{background:var(--acc);border-color:var(--acc);color:#fff}',
    '.dc-w .t.lk{cursor:pointer;border:0;background:none;padding:0;font:inherit;font-weight:800;font-size:14px;color:var(--ink);text-align:left;text-decoration:underline dotted var(--mut);text-underline-offset:3px}.dc-w .t.lk:hover{color:var(--acc)}',
    '.dc-hm{overflow-x:auto;margin:4px 0}.dc-hm table{border-collapse:separate;border-spacing:1px;font-size:10px}.dc-hm th{font-weight:700;padding:0 4px 0 0;white-space:nowrap;text-align:right;color:var(--mut)}.dc-hm td{width:11px;min-width:11px;height:16px;border-radius:2px;cursor:pointer;outline:1px solid var(--line)}.dc-hm td.sum{font-size:8px;text-align:center;outline:0;color:var(--mut);cursor:default}.dc-hm td.sum.lo{color:#fff;background:#d9556f}.dc-hm-n{font-size:12.5px;background:var(--soft);border-radius:8px;padding:5px 9px;margin:4px 0;min-height:22px}.dc-of .dc-fd{margin:4px 0}',
    '.dc-pg .q{display:inline-flex;gap:4px;align-items:center}.dc-pg .q button{font:inherit;font-size:11.5px;border:1px solid var(--line);background:var(--soft);border-radius:8px;padding:1px 8px;cursor:pointer;color:var(--ink2)}.dc-pg .q button.on{background:#c9a23e;border-color:#c9a23e;color:#fff}.dc-fin{font-size:10.5px;font-weight:700;color:#8a6d1e;background:#f6edd3;border-radius:6px;padding:0 6px}',
    '.dc-pg{display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:12px}.dc-pg select,.dc-pg input{font:inherit;font-size:12px;border:1px solid var(--line);border-radius:7px;padding:2px 5px;background:var(--card);color:var(--ink)}.dc-pg input{width:56px}',
    '.dc-wd{border:2px solid var(--acc);border-radius:14px;background:var(--card);padding:12px 14px;margin:0 0 12px;font-size:13.3px;line-height:1.75}',
    '.dc-wd h2{margin:0;font-size:18px}.dc-wd .x{float:right;font:inherit;font-size:12px;border:1px solid var(--line);background:var(--soft);border-radius:8px;padding:2px 10px;cursor:pointer}',
    '.dc-wd .syn{white-space:pre-line;background:var(--soft);border-radius:10px;padding:8px 11px;margin:6px 0}',
    '.dc-wd .kv{display:flex;flex-wrap:wrap;gap:4px 12px;color:var(--mut);font-size:12px}',
    '.dc-wd svg{width:100%;height:auto;display:block;background:var(--soft);border-radius:10px;margin:4px 0}',
    '.dc-el{max-height:320px;overflow:auto;border:1px solid var(--line);border-radius:10px;font-size:12px}',
    '.dc-el table{width:100%;border-collapse:collapse}.dc-el td{padding:3px 8px;border-bottom:1px solid var(--line)}.dc-el td.n{color:var(--mut);white-space:nowrap}.dc-el tr.lo td{background:#fde8ec}.dc-el tr.hi td{background:#eaf6ef}.dc-el tr.br td{font-weight:700}',
    '.dc-pk{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0}@media(max-width:700px){.dc-pk{grid-template-columns:1fr}}.dc-pk>div{border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:12px}',
    '.dc-st button{border:0;background:none;cursor:pointer;color:#c9a23e;font-size:18px;padding:0 1px;line-height:1}.dc-rt{border-top:1px dashed var(--line);margin-top:4px;padding-top:5px}',
    '.dc-rt textarea{width:100%;box-sizing:border-box;font:inherit;font-size:12.5px;border:1px solid var(--line);border-radius:8px;padding:5px 8px;background:var(--soft);color:var(--ink);resize:vertical;margin-top:3px}',
    '.dc-fd>summary{cursor:pointer;font-size:12px;color:var(--acc);margin-top:4px}.dc-fun{display:flex;flex-direction:column;gap:3px;margin-top:4px}.dc-fun .m{font-size:11px;color:var(--mut)}',
    '.dc-fr{display:grid;grid-template-columns:52px auto 1fr;gap:6px;align-items:center;font-size:12.5px}.dc-fr .l{font-weight:800}.dc-fr .v{color:var(--mut);font-size:11.5px}',
    '.dc-fr .dots{display:flex;gap:3px}.dc-fr .dots button{width:16px;height:16px;border-radius:50%;border:1.5px solid var(--line);background:var(--soft);cursor:pointer;padding:0}',
    '.dc-fx{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:6px}.dc-fx>div{border:1px solid var(--line);border-radius:10px;padding:7px 10px;font-size:12.5px}',
    '.dc-fr .dots button.ai{box-shadow:0 0 0 2px var(--ink2)}.dc-fs{font-size:10.5px;color:var(--mut);display:flex;gap:6px;margin-top:2px}.dc-fs .ai{color:var(--acc);font-weight:700}',
    '.dc-ft td{min-width:110px}.dc-bar{position:relative;height:18px;border-radius:9px;background:var(--soft);overflow:hidden}.dc-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:9px;opacity:.85}.dc-bar span{position:relative;font-size:11px;padding-left:7px;line-height:18px;color:var(--ink)}',
    '.dc-lt{display:inline-block;font-size:10.5px;font-weight:700;border-radius:6px;padding:0 6px;margin-right:4px;background:var(--soft);color:var(--acc)}',
    '.dc-term{border-bottom:1.5px dotted var(--acc);cursor:help}',
    '.dc-tip{position:fixed;z-index:120;max-width:340px;background:var(--panel,#fff);color:var(--ink);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(20,20,60,.22);padding:10px 12px;font-size:13px;line-height:1.65}',
    '.dc-tip b{font-size:14px}.dc-tip .en{color:var(--mut);font-size:11.5px;margin-left:6px}',
    '.dc-forms{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}',
    '.dc-form{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:11px 13px;font-size:13px;line-height:1.7;display:flex;flex-direction:column;gap:6px}',
    '.dc-form h3{margin:0;font-size:16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
    '.dc-form .k{font-size:11px;font-weight:800;border-radius:6px;padding:1px 7px;background:var(--soft);color:var(--ink2)}.dc-form .k.real{background:color-mix(in srgb,#3d9a6a 16%,transparent);color:#2c7a52}',
    '.dc-form pre{white-space:pre-wrap;word-break:keep-all;font:inherit;font-size:13.3px;line-height:1.75;margin:0;padding:9px 11px;border-radius:10px;background:var(--soft)}',
    '.dc-form dl{display:grid;grid-template-columns:64px minmax(0,1fr);gap:2px 8px;margin:0;font-size:12.5px}.dc-form dt{color:var(--mut)}.dc-form dd{margin:0}',
    '@media (max-width:860px){.dc-lay{grid-template-columns:1fr}.dc-list{position:static;max-height:260px}.dc-vs{grid-template-columns:1fr}}'
  ].join('\n') }));

  var GROUPS = ['기획 문서', '스토리 기본', '구조', '연재 구조', '캐릭터'];
  var WORKC = window.WORK || {}, CAP = +WORKC.cutCap || 0, TITLE = WORKC.title || '내 작품', HERO = WORKC.hero || '주인공';
  var D = null, root, listEl, detEl, cur = '', grp = '', q = '', tab = 'c', P = null, F = null, WK = null, wf = '', wl = '', WO = '', EP = null, OF = null;
  var loading = null;
  function load() {
    // 자료가 없으면(404·빈 파일) 빈 사전으로 둔다. 다음에 다시 열 때 한 번 더 찾아본다.
    if (!loading) loading = fetch('../craft/' + encodeURIComponent('작법사전.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { D = d || {}; D.concepts = D.concepts || []; D.pairs = D.pairs || []; D.books = D.books || []; D._none = !D.concepts.length; return D; }, function () { loading = null; D = { concepts: [], pairs: [], books: [], _none: true }; return D; });
    return loading;
  }
  // 작가 개인 값: 즐겨찾기 (kv/craft {fav:{id:ts}})
  function pref() { return P ? Promise.resolve(P) : X.store.get('craft').then(function (d) { P = d; P.fav = P.fav || {}; return P; }); }
  function isFav(id) { return !!(P && P.fav && P.fav[id]); }
  function toggleFav(id) { pref().then(function () { if (P.fav[id]) delete P.fav[id]; else P.fav[id] = Date.now(); X.store.save('craft'); draw(); X.toast(P.fav[id] ? '즐겨찾기에 넣었습니다' : '즐겨찾기에서 뺐습니다'); }); }
  // 창작 단계 — 분류별 안내. 개념마다 다른 곳은 STAGE_ID 로 덮는다.
  var STAGE = { '기획 문서': '기획·문서 단계 — 아이디어를 정리해 남에게 설명하거나 다음 단계(트리트먼트·글콘티)로 넘길 때', '스토리 기본': '처음부터 끝까지 — 기획에서 정하고, 회차를 쓸 때마다 다시 확인', '구조': '플롯·시즌 설계 단계 — 큰 사건의 자리를 정할 때, 그리고 다 쓴 뒤 점검할 때', '연재 구조': '회차 설계·글콘티 단계 — 회차를 나누고 시작과 끝을 정할 때', '캐릭터': '인물 설계 단계 — 그리고 장면마다 인물의 행동을 고를 때' };
  var STAGE_ID = { storyboard: '그림콘티 단계 — 글콘티 다음, 완성 원고 전', text_conti: '글콘티 단계 — 회차 원고를 장면·컷으로 나눌 때', logline: '기획 맨 처음, 그리고 아크마다 — 이 이야기가 왜 재미있는지 한 줄로 확인', treatment: '시놉시스와 글콘티 사이 — 현장에 따라 건너뛰기도 한다', cliffhanger: '글콘티 단계 — 회차 마지막 장면을 정할 때', hook: '글콘티 단계 — 회차 첫 장면과 마지막 장면', recap_opening: '글콘티 단계 — 회차 첫 장면', cold_open: '글콘티 단계 — 회차 첫 장면' };
  var FORM_IDS = { logline: 1, synopsis: 1, outline: 1, treatment: 1, text_conti: 1, storyboard: 1, step_outline: 1, pitch_doc: 1, screenplay: 1 };
  function forms() { return F ? Promise.resolve(F) : fetch('../craft/' + encodeURIComponent('문서형태.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { F = d; return d; }); }
  // 참고 작품 — 봤음/안 봤음은 kv/craft seen {작품id:'y'|'n'}
  function works() { return WK ? Promise.resolve(WK) : fetch('../craft/' + encodeURIComponent('참고작품.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { WK = d; return d; }); }
  function norm(t) { return String(t || '').replace(/\(.*?\)|[\s·:×!?ㅇ]/g, '').toLowerCase(); }
  function seenOf(w) { var v = P && P.seen && P.seen[w.id]; return v || (w.said ? 'y' : ''); }
  function workSeen(name) { if (!WK || !name) return ''; var n = norm(name); var w = (WK.works || []).filter(function (w) { var m = norm(w.title); return m && (m === n || n.indexOf(m) === 0 || m.indexOf(n) === 0); })[0]; return w ? seenOf(w) : ''; }
  function rateOf(w) { return (P && P.rate && P.rate[w.id]) || {}; }
  function setRate(w, k, v) { pref().then(function () { P.rate = P.rate || {}; var r = P.rate[w.id] = P.rate[w.id] || {}; if (k === 's') r.s = r.s === v ? 0 : v; else r.m = v; r.ts = Date.now(); if (k === 's' && r.s) { P.seen = P.seen || {}; P.seen[w.id] = 'y'; } X.store.save('craft'); if (k === 's') draw(); }); }
  function setSeen(w, v) { pref().then(function () { P.seen = P.seen || {}; if (seenOf(w) === v && !w.said) delete P.seen[w.id]; else P.seen[w.id] = v; X.store.save('craft'); draw(); }); }
  var PLV = ['초반만', '시즌 1까지', '중반까지', '후반까지', '보는 중', '완결까지 다 봄', '띄엄띄엄', '중간에 접음', '시즌 몇까지'];
  function progOf(w) { var v = P && P.prog && P.prog[w.id]; return v || (w.pr ? { lv: w.pr.lv, ep: w.pr.ep, src: w.pr.src, def: 1 } : {}); }
  function setProg(w, k, v) { pref().then(function () { P.prog = P.prog || {}; var o = progOf(w), r = P.prog[w.id] = { lv: o.lv || '', ep: o.ep || null, ts: Date.now() }; r[k] = v; if (!r.lv && !r.ep) delete P.prog[w.id]; if (r.lv || r.ep) { P.seen = P.seen || {}; if (!w.said) P.seen[w.id] = 'y'; } X.store.save('craft'); if (k === 'lv') draw(); }); }
  function progUnit(w) { return w.medium === '드라마' ? '시즌' : w.medium === '영화' ? '편' : w.medium === '소설' ? '권' : '화'; }
  function progText(w) { var p = progOf(w); if (!p.lv && !p.ep) return ''; var n = w.nv && w.nv.n; return [p.lv, p.ep ? p.ep + progUnit(w) + '까지' + (n && progUnit(w) === '화' ? ' (전체 ' + n + '화 중 ' + Math.min(100, Math.round(p.ep / n * 100)) + '%)' : '') : ''].filter(Boolean).join(' · '); }
  function progBox(w) {
    var p = progOf(w);
    var sel = h('select', { title: '어디까지 봤나', onchange: function () { setProg(w, 'lv', sel.value); } }, h('option', { value: '', text: '어디까지 봤나 —' }), PLV.map(function (x) { return h('option', { value: x, text: x }); }));
    sel.value = p.lv || '';
    var num = h('input', { type: 'number', min: 0, placeholder: '몇', title: '몇 ' + progUnit(w) + '까지' });
    num.value = p.ep || ''; var t; num.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { setProg(w, 'ep', num.value ? +num.value : null); }, 500); });
    var fin = w.nv && (w.nv.fin || w.nv.state === '완결'), ong = w.nv && (w.nv.state === '연재중' || w.nv.state === '휴재' || (w.nv.id && !w.nv.fin));
    var qb = function (lv, t) { return h('button', { cls: p.lv === lv ? 'on' : '', text: t, onclick: function () { setProg(w, 'lv', p.lv === lv ? '' : lv); } }); };
    var quick = fin ? h('span', { cls: 'q' }, h('span', { cls: 'dc-fin', text: '완결작' }), qb('완결까지 다 봄', '끝까지 다 봤음'), qb('중간에 접음', '중간에 멈춤')) : ong && w.medium === '웹툰' ? h('span', { cls: 'q' }, qb('보는 중', '최신화까지 따라감'), qb('중간에 접음', '중간에 멈춤')) : null;
    return h('div', { cls: 'dc-pg' }, quick, sel, num, h('span', { text: progUnit(w) + '까지' + (w.nv && w.nv.n ? ' / 전체 ' + w.nv.n + '화' : '') }), p.def && p.src ? h('span', { cls: 'sx-muted', text: '(' + p.src + ')' }) : null);
  }
  function C(id) { return (D.concepts || []).filter(function (c) { return c.id === id; })[0]; }
  function byTerm(t) { t = String(t || '').replace(/\s|\(.*?\)/g, ''); return (D.concepts || []).filter(function (c) { return c.term.replace(/\s|\(.*?\)/g, '') === t || (c.alias || []).some(function (a) { return a.replace(/\s/g, '') === t; }); })[0]; }
  function lnk(t) { var c = byTerm(t); return c ? h('button', { cls: 'dc-lnk', text: t, onclick: function () { open(c.id); } }) : h('span', { text: t }); }
  function hit(c) {
    if (grp === '★') { if (!isFav(c.id)) return false; } else if (grp && c.group !== grp) return false;
    if (!q) return true;
    var s = [c.term, c.en, c.short, c.plain, (c.alias || []).join(' ')].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return s.indexOf(w) >= 0; });
  }
  function build(el) {
    root = el;
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '작법 사전' }), h('span', { cls: 'sx-sub', text: '플롯·트리트먼트·스토리… 잊었을 때 30초 안에 다시 보기' })));
    var body = h('div', { cls: 'sx-note', text: '불러오는 중…' });
    el.append(body);
    Promise.all([load(), pref().catch(function () { P = { fav: {} }; }), works().catch(function () { })]).then(function () { body.replaceWith(main()); draw(); }, function () { body.replaceWith(emptyCard('개념', '작법사전.json')); });
  }
  var chipsEl, pairsEl, layEl, booksEl, stcEl, formsEl, stcOn = false;
  function main() {
    var wrap = h('div');
    var inp = h('input', { type: 'search', placeholder: '찾기 (예: 트리트먼트, 욕망, cliffhanger)', oninput: function () { q = inp.value.trim(); tab = 'c'; draw(); } });
    chipsEl = h('div', { cls: 'dc-chips' });
    wrap.append(h('div', { cls: 'ch-warn', style: 'margin-bottom:10px' }, h('b', { text: 'AI 초안 · 작가 미승인. ' }), D.method || '', ' ',
      h('button', { cls: 'dc-lnk', text: '캐릭터 서사 › 작법 이론 · 흥행 캐릭터', onclick: function () { X.go('char', { mode: 'craft' }); } })),
      h('div', { cls: 'dc-top' }, inp), h('div', { cls: 'dc-top' }, chipsEl));
    stcEl = h('div', { style: 'display:none' }); pairsEl = h('div'); formsEl = h('div'); listEl = h('div', { cls: 'sx-card dc-list' }); detEl = h('div'); booksEl = h('div');
    layEl = h('div', { cls: 'dc-lay' }, listEl, detEl);
    wrap.append(pairsEl, formsEl, layEl, booksEl, stcEl);
    return wrap;
  }
  function draw() {
    chipsEl.replaceChildren();
    var n = function (g) { return (D.concepts || []).filter(function (c) { return !g || c.group === g; }).length; };
    var nf = Object.keys((P && P.fav) || {}).filter(function (id) { return C(id); }).length;
    [['', '개념 전체 ' + n('')]].concat(GROUPS.map(function (g) { return [g, g + ' ' + n(g)]; })).forEach(function (g) {
      chipsEl.append(h('button', { cls: tab === 'c' && grp === g[0] ? 'on' : '', text: g[1], onclick: function () { tab = 'c'; grp = g[0]; draw(); } }));
    });
    chipsEl.append(h('button', { cls: tab === 'c' && grp === '★' ? 'on' : '', text: '★ 즐겨찾기 ' + nf, title: '개념 화면의 ☆ 를 눌러 모읍니다', onclick: function () { tab = 'c'; grp = '★'; draw(); } }),
      h('button', { cls: tab === 'f' ? 'on' : '', text: '같은 사건, 문서별로', title: '로그라인 → 시놉시스 → 아웃라인 → 트리트먼트 → 글콘티', onclick: function () { tab = 'f'; draw(); if (X.navMark) X.navMark({ tab: 'forms' }); } }));
    chipsEl.append(h('button', { cls: tab === 'p' ? 'on' : '', text: '헷갈리는 짝 ' + (D.pairs || []).length, onclick: function () { tab = 'p'; draw(); } }),
      h('button', { cls: tab === 'b' ? 'on' : '', text: '작법서 ' + (D.books || []).length + '권', onclick: function () { tab = 'b'; draw(); } }),
      h('button', { cls: tab === 'z' ? 'on' : '', style: 'border-color:#7a5cd6;font-weight:700', text: '✔ ' + (CAP ? CAP + '컷 ' : '컷 ') + '작법 · 짤 때 점검표', title: (CAP ? '한 화 최대 ' + CAP + '컷 안에서 ' : '') + '액션·감정·개그를 다 넣는 방법과 매회차·에피소드 덩어리 점검표', onclick: function () { tab = 'z'; draw(); if (X.navMark) X.navMark({ tab: 'cut' }); } }),
      h('button', { cls: tab === 'k' ? 'on' : '', style: 'border-color:#d0603e', text: '내 약점 보완 · 보상·사이다·전개', title: '글콘티 진단과 회차 점검표 (AI 제안, 작가 미승인)', onclick: function () { tab = 'k'; draw(); if (X.navMark) X.navMark({ tab: 'weak' }); } }),
      h('button', { cls: tab === 'e' ? 'on' : '', style: 'border-color:#d0603e', text: '에피소드 작법 점검', title: '에피소드마다 화별 결정적 사건·문제점·대안 (Claude 제안, 작가 미승인)', onclick: function () { tab = 'e'; draw(); if (X.navMark) X.navMark({ tab: 'epi' }); } }),
      h('button', { cls: tab === 'm' ? 'on' : '', style: 'border-color:#c9a75e', text: '매출로 본 엔딩·에피소드 구조', title: '작가가 준 매출 자료로 본 엔딩·에피소드 구조 (Claude 분석, 확정 아님)', onclick: function () { tab = 'm'; draw(); if (X.navMark) X.navMark({ tab: 'salesx' }); } }),
      h('button', { cls: tab === 'L' ? 'on' : '', text: '강의 노트' + (LECT && LECT.lectures ? ' ' + LECT.lectures.length : ''), title: '작가가 받은 강의 정리(비공개)', onclick: function () { tab = 'L'; draw(); if (X.navMark) X.navMark({ tab: 'lect' }); } }),
      h('button', { cls: tab === 'g' ? 'on' : '', text: '재미의 공식 점수표', title: '(공감 + 동경 + 비일상) × 신선함 — 내 작품과 본 작품을 나란히', onclick: function () { tab = 'g'; draw(); if (X.navMark) X.navMark({ tab: 'fun' }); } }),
      h('button', { cls: tab === 'n' ? 'on' : '', text: '작법서별 지금 할 일', title: '책마다 이 책대로 하면 지금 할 일 (AI 제안, 작가 미승인)', onclick: function () { tab = 'n'; draw(); if (X.navMark) X.navMark({ tab: 'needs' }); } }),
      h('button', { cls: tab === 'w' ? 'on' : '', text: '참고 작품 · 봤음 표시' + (WK && WK.works ? ' ' + WK.works.length : ''), title: '웹툰·일본 만화·영화·드라마·소설 — 봤는지 표시하면 본 작품 예시를 먼저 보여 줍니다', onclick: function () { tab = 'w'; draw(); if (X.navMark) X.navMark({ tab: 'works' }); } }),
      window.STC ? h('button', { cls: tab === 's' ? 'on' : '', style: 'border-color:#c9a23e', text: '세이브 더 캣 보드 따라 하기', onclick: function () { board(); } }) : null);
    pairsEl.replaceChildren(); booksEl.replaceChildren(); formsEl.replaceChildren(); layEl.style.display = tab === 'c' ? '' : 'none'; stcEl.style.display = tab === 's' ? '' : 'none';
    if (tab === 's') { if (!stcOn) { stcOn = true; window.STC.mount(stcEl); } return; }
    if (tab === 'p') return drawPairs();
    if (tab === 'f') return drawForms();
    if (tab === 'b') return drawBooks();
    if (tab === 'w') return drawWorks();
    if (tab === 'k') return drawWeak();
    if (tab === 'n') return drawNeeds();
    if (tab === 'g') return drawFun();
    if (tab === 'L') return drawLect();
    if (tab === 'e') return drawEpi();
    if (tab === 'm') return drawSalesCraft();
    if (tab === 'z') return drawCut80();
    listEl.replaceChildren();
    var vis = (D.concepts || []).filter(hit);
    GROUPS.forEach(function (g) {
      var cs = vis.filter(function (c) { return c.group === g; }); if (!cs.length) return;
      listEl.append(h('div', { cls: 'dc-g', text: g }));
      cs.forEach(function (c) { listEl.append(h('button', { cls: 'dc-it' + (c.id === cur ? ' on' : ''), onclick: function () { open(c.id); } }, (isFav(c.id) ? '★ ' : '') + c.term, h('small', { text: c.short }))); });
    });
    if (grp === '★' && !vis.length) listEl.append(h('div', { cls: 'sx-note', style: 'padding:10px', text: '아직 즐겨찾기한 개념이 없습니다. 개념 화면 제목 옆 ☆ 를 누르세요.' }));
    if (D._none) { listEl.append(h('div', { cls: 'sx-note', style: 'padding:10px', text: '아직 작법 사전 자료가 없어요.' })); cur = ''; detEl.replaceChildren(emptyCard('개념', '작법사전.json')); return; }
    if (!vis.length && grp !== '★') listEl.append(h('div', { cls: 'sx-note', style: 'padding:10px', text: '맞는 개념이 없습니다.' }));
    if (!cur || !vis.some(function (c) { return c.id === cur; })) cur = vis.length ? vis[0].id : '';
    drawDet();
  }
  function board() { tab = 's'; draw(); if (X.navMark) X.navMark({ tab: 'stc' }); }
  var STC_IDS = /beat|save_the_cat|stc|snyder/i;
  function open(id) { cur = id; tab = 'c'; if (grp && C(id) && (grp === '★' ? !isFav(id) : C(id).group !== grp)) grp = ''; draw(); if (X.navMark) X.navMark({ id: id }); if (window.innerWidth < 860) detEl.scrollIntoView({ block: 'start' }); }
  function sec(title, kids) { return kids && (!Array.isArray(kids) || kids.length) ? h('div', { cls: 'dc-sec' }, h('b', { text: title }), kids) : null; }
  function srcLine(s) {
    return h('div', { cls: 'dc-src' }, [s.who, s.book].filter(Boolean).join(', '), s.where ? ' · ' + s.where : '',
      h('span', { cls: 'dc-ok ' + (s.verified ? 'y' : 'n'), text: s.verified ? '출처 확인' : '확인 못 함' }),
      s.url && /^https:\/\//.test(s.url) ? h('span', null, ' ', h('a', { href: s.url, target: '_blank', rel: 'noopener', text: '근거' })) : null);
  }
  // 개념 화면: 작가 요구 순서 10단계. 1·2는 늘 펼침, 나머지는 눌러서 펼친다(펼친 칸은 기억).
  var OPEN = (function () { try { return JSON.parse(localStorage.getItem('sx_dc_open') || '{"4":1,"9":1}'); } catch (e) { return { 4: 1, 9: 1 }; } })();
  function step(n, title, sub, kids) {
    if (!kids || (Array.isArray(kids) && !kids.filter(Boolean).length)) return null;
    var d = h('details', { cls: 'dc-d' }); if (OPEN[n]) d.open = true;
    d.addEventListener('toggle', function () { if (d.open) OPEN[n] = 1; else delete OPEN[n]; try { localStorage.setItem('sx_dc_open', JSON.stringify(OPEN)); } catch (e) { } });
    d.append(h('summary', null, h('span', { cls: 'n', text: String(n) }), title, sub ? h('small', { text: sub }) : null), h('div', null, kids));
    return d;
  }
  function who(k) { return h('span', { cls: 'dc-who ' + (k === 'bk' ? 'bk' : 'ai'), text: k === 'bk' ? '작법서·출처 기준' : 'AI가 정리한 웹툰 실무 기준' }); }
  function drawDet() {
    var c = C(cur); detEl.replaceChildren(); if (!c) return;
    var books = (D.books || []).filter(function (b) { return (b.concepts || []).indexOf(c.id) >= 0; });
    var ex = c.example_ours;
    var allBtn = h('button', { cls: 'sx-btn sm gh', text: '모두 펼치기', onclick: function () { var ds = card.querySelectorAll('details.dc-d'), any = [].some.call(ds, function (d) { return !d.open; }); ds.forEach(function (d) { d.open = any; }); allBtn.textContent = any ? '모두 접기' : '모두 펼치기'; } });
    var card = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' },
      h('div', { cls: 'dc-h' }, h('h2', { text: c.term }), c.en ? h('span', { cls: 'en', text: c.en }) : null, h('span', { cls: 'sx-tg dis', text: c.group }),
        h('button', { cls: 'dc-star', title: isFav(c.id) ? '즐겨찾기에서 빼기' : '즐겨찾기', text: isFav(c.id) ? '★' : '☆', onclick: function () { toggleFav(c.id); } }),
        h('span', { style: 'flex:1' }), allBtn),
      h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin:6px 0 0', text: '1 핵심 정의 → 2 쉬운 설명 → 3 전문 설명 → 4 헷갈리는 개념 → 5 예시 → 6 창작 단계 → 7 사용법 → 8 실수 → 9 내 작품 → 10 책·출처 · 번호를 눌러 펼칩니다' }),
      h('div', { cls: 'dc-short' }, h('span', { cls: 'sx-muted', style: 'font-size:11px;font-weight:800;display:block', text: '1 핵심 정의' }), c.short),
      c.plain ? h('div', { cls: 'dc-plain' }, h('span', { cls: 'sx-muted', style: 'font-size:11px;font-weight:800;display:block', text: '2 쉬운 설명' }), c.plain) : null,
      exBox(c),
      step(3, '전문적인 설명', '쓰는 곳마다 뜻이 다른 점 · 구성 요소', [
        c.usage ? h('div', null, h('b', { text: '쓰는 곳마다 뜻이 다릅니다' }), h('div', { text: c.usage })) : null,
        (c.parts || []).length ? h('div', { style: 'margin-top:6px' }, h('b', { text: '구성 요소' }), h('ol', { cls: 'dc-chk' }, c.parts.map(function (p) { return h('li', { text: p }); }))) : null,
        c.size ? h('div', { style: 'margin-top:6px' }, h('b', { text: '분량 감각 ' }), c.size) : null]),
      step(4, '헷갈리는 개념과의 차이', (c.vs || []).map(function (v) { return v.term; }).join(' · '), (c.vs || []).map(function (v) { return h('div', { cls: 'dc-vs' }, h('div', null, h('b', null, lnk(v.term))), h('div', { text: v.diff })); })),
      step(5, '실제 문서·장면 예시', FORM_IDS[c.id] ? '같은 사건을 문서별로' : (ex && ex.t ? '이 작품에서' : ''), [
        FORM_IDS[c.id] ? h('div', { style: 'margin-bottom:6px' }, h('button', { cls: 'sx-btn sm pri', text: '같은 사건을 로그라인·시놉시스·아웃라인·트리트먼트·글콘티로 나란히 보기', onclick: function () { tab = 'f'; draw(); } })) : null,
        ex && ex.t ? h('div', null, h('b', { text: '이 작품에서 ' }), h('span', { cls: 'sx-tg dis', text: 'AI 예시 · 작가 미확인' }), h('div', { text: ex.t }), ex.ep && X.epRef && X.epRef(ex.ep) ? h('div', null, X.epLink(ex.ep)) : null, ex.ev ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: '근거: ' + ex.ev }) : null) : null]),
      step(6, '어느 창작 단계에서 쓰나', '', h('div', null, STAGE_ID[c.id] || STAGE[c.group] || '', ' ', who('ai'))),
      step(7, '실제로 쓰는 법', '연재 웹툰에서', c.webtoon ? h('div', null, who('ai'), h('div', { text: c.webtoon })) : null),
      step(8, '자주 하는 실수·오해', '', [c.pitfall ? h('div', { text: '· ' + c.pitfall }) : null, c.myth ? h('div', { text: '· ' + c.myth }) : null]),
      step(9, '내 작품에 적용하기', '점검 질문 · 직접 해 보기', [
        (c.check || []).length ? h('ul', { cls: 'dc-chk' }, c.check.map(function (p) { return h('li', { text: p }); })) : null,
        h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px' },
          window.STC && (STC_IDS.test(c.id) || /세이브 더 캣|비트 시트/.test(c.term)) ? h('button', { cls: 'sx-btn sm pri', text: '보드로 직접 해 보기 (카드 40장)', onclick: board }) : null,
          c.link ? h('button', { cls: 'sx-btn sm gh', text: '캐릭터 서사 › 작법 이론 · 흥행 캐릭터에서 자세히', onclick: function () { X.go('char', { mode: 'craft' }); } }) : null,
          window.LIVE && window.LIVE.start ? h('button', { cls: 'sx-btn sm', text: '이 개념으로 공동 작가실에서 묻기', onclick: function () {
            window.LIVE.start('[작법 사전 · ' + c.term + '] 이 개념을 우리 작품(《' + TITLE + '》, 주인공 ' + HERO + ')에 적용하면?\n\n정의: ' + c.short + '\n\n질문: ', { kind: 'meet', quick: true, deep: false });
          } }) : null)]),
      step(10, '관련 작법서와 출처', books.length ? books.length + '권' : '', [
        books.length ? h('div', { cls: 'dc-tags' }, books.map(function (b) { return h('button', { text: (b.title_ko || b.title_orig) + ' — ' + b.author, onclick: function () { tab = 'b'; draw(); setTimeout(function () { var e = document.getElementById('dc-b-' + b.id); if (e) { e.scrollIntoView({ block: 'center' }); X.flash && X.flash(e); } }, 30); } }); })) : null,
        (c.source || []).length ? h('div', null, c.source.map(srcLine)) : h('div', { cls: 'dc-src', text: c.src_note || '현업 용어 — 책 출처 없음' })]),
      c.review ? h('div', { cls: 'dc-rev' }, h('b', { text: '검수 메모 ' }), c.review) : null));
    detEl.append(card);
    wrapTerms(card.querySelector('.dc-plain'), c.id);
  }
  // 같은 사건을 문서 형태별로 — 같은 사건을 로그라인·시놉시스·아웃라인·트리트먼트·글콘티로 나란히
  // 개념마다 예시 최대 3개
  var EXK = { '이 작품': 'ours', '다른 작품': 'other', '설명용 예문': 'made' };
  function exBox(c) {
    var sv = function (x) { return x.kind === '다른 작품' ? (workSeen(x.work) || (x.seen ? 'y' : '')) : ''; };
    var xs = (c.examples || []).slice(0, 3).map(function (x, i) { return { x: x, i: i, s: sv(x) }; });
    if (!xs.length) return null;
    xs.sort(function (a, b) { var r = function (o) { return o.x.kind === '이 작품' ? 0 : o.s === 'y' ? 1 : o.x.kind === '다른 작품' ? 2 : 3; }; return r(a) - r(b) || a.i - b.i; });
    xs = xs.map(function (o) { o.x._s = o.s; return o.x; });
    return h('div', null, h('span', { cls: 'sx-muted', style: 'font-size:11px;font-weight:800;display:block;margin-bottom:3px', text: '예시 ' + xs.length + '가지 · AI가 쓴 예시, 작가 미확인' }),
      h('div', { cls: 'dc-exs' }, xs.map(function (x) {
        var m = x.kind === '이 작품' ? /(\d{1,3})\s*화(?:\s*각색\s*글콘티|\s*글콘티)/.exec(x.src || '') : null, ep = m && X.epLink ? X.epLink('웹툰 ' + m[1] + '화') : null;
        return h('div', { cls: 'dc-ex' }, h('div', null, h('span', { cls: 'k ' + (EXK[x.kind] || 'made'), text: x.kind === '다른 작품' && x.work ? x.work : (x.kind || '예시') }), h('b', { text: x.title || '' }), x._s === 'y' ? h('span', { cls: 'sn', text: '봤음' }) : null),
          h('div', { text: x.t || '' }), h('div', { cls: 's', text: (x.src || '') + (x.ok ? ' · ' + x.ok : '') }), ep ? h('div', { style: 'margin-top:3px;font-size:12px' }, ep) : null);
      })));
  }
  // 약점 보완 — craft/약점진단.md (AI 제안, 작가 미승인)
  var WEAK = null;
  function drawWeak() {
    var box = booksEl; box.append(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    (WEAK ? Promise.resolve(WEAK) : fetch('../craft/' + encodeURIComponent('약점진단.md'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.text(); })).then(function (t) {
      WEAK = t;
      var body = h('div', { cls: 'sx-bd', style: 'font-size:13.5px;line-height:1.75;overflow-x:auto' });
      X.md(body, t);
      box.replaceChildren(h('div', { cls: 'ch-warn', style: 'margin-bottom:10px' }, h('b', { text: 'AI 제안 · 작가 미승인. ' }), '진단 AI가 글콘티로 쓴 문서입니다. 설정·사건은 바꾸지 않고 순서·분량·말미 위치만 다룹니다. 결정은 작가님이 합니다.'),
        h('div', { cls: 'sx-card' }, body));
      wrapTerms(body);
    }, function () { box.replaceChildren(emptyCard('약점 진단', '약점진단.md')); });
  }
  // 내 평점·한 줄 평 — kv/craft rate {작품id:{s:1~5, m:'한 줄 평', ts}}
  function rateBox(w) {
    var r = rateOf(w), ta;
    var stars = h('span', { cls: 'dc-st', title: '내가 느낀 재미 (한 번 더 누르면 지움)' }, [1, 2, 3, 4, 5].map(function (i) { return h('button', { cls: i <= (r.s || 0) ? 'on' : '', text: i <= (r.s || 0) ? '★' : '☆', 'aria-label': '내 평점 ' + i, onclick: function () { setRate(w, 's', i); } }); }));
    ta = h('textarea', { rows: 2, placeholder: '내 한 줄 평 — 어디가 재밌었나, 어디서 접었나', value: r.m || '' });
    ta.value = r.m || '';
    var t; ta.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { setRate(w, 'm', ta.value); }, 600); });
    var fd = h('details', { cls: 'dc-fd' }); var fs = funOf(w.id), n = FUN.filter(function (x) { return fs[x[0]]; }).length; if (n) fd.open = true;
    fd.append(h('summary', { text: '재미의 공식으로 채점' + (n ? ' · ' + n + '/5' : '') }), funBox(w.id));
    return h('div', { cls: 'dc-rt' }, h('div', null, h('span', { cls: 'm', text: '내 평점 ' }), stars), ta, fd);
  }
  // 재미의 공식: (공감 + 동경 + 비일상) × 신선함, 관계성은 보너스. 내 점수는 kv/craft 의 fun 에 저장.
  var FUN = [['e', '공감', '나와 닮아 있는가 (친숙함)', '#d9556f'], ['a', '동경', '갖고 싶은가 (방향과 목적지 — 힘·자유·명예·돈·관계)', '#e08a1e'], ['u', '비일상', '변하는가 (사건 · 서사)', '#7b5cd6'], ['f', '신선함', '처음 보는가 (작품 외적 요소 — 나머지 셋에 곱한다)', '#1f9a8a'], ['r', '관계성', '보너스 — 재미가 기준을 넘어야 쌓이는 정', '#8c80d0']];
  var FUNLV = ['', '낮음', '낮음~보통', '보통', '보통~높음', '높음'];
  function funOf(id) { return (P && P.fun && P.fun[id]) || {}; }
  function setFun(id, k, v) { pref().then(function () { P.fun = P.fun || {}; var r = P.fun[id] = P.fun[id] || {}; r[k] = r[k] === v ? 0 : v; r.ts = Date.now(); X.store.save('craft'); draw(); }); }
  function funRow(id, k) {
    var d = FUN.filter(function (x) { return x[0] === k; })[0], v = funOf(id)[k] || 0;
    return h('div', { cls: 'dc-fr', title: d[2] }, h('span', { cls: 'l', style: 'color:' + d[3], text: d[1] }),
      h('span', { cls: 'dots' }, [1, 2, 3, 4, 5].map(function (i) { return h('button', { style: i <= v ? 'background:' + d[3] + ';border-color:' + d[3] : '', 'aria-label': d[1] + ' ' + i + ' ' + FUNLV[i], title: d[1] + ' ' + FUNLV[i], onclick: function () { setFun(id, k, i); } }); })),
      h('span', { cls: 'v', text: v ? FUNLV[v] : '' }));
  }
  function funBox(id) { return h('div', { cls: 'dc-fun' }, h('div', { cls: 'm', text: '재미의 공식 (공감 + 동경 + 비일상) × 신선함 · 관계성은 보너스' }), FUN.map(function (x) { return funRow(id, x[0]); })); }
  var AIF = null;
  function aiFun() { return AIF ? Promise.resolve(AIF) : fetch('../craft/' + encodeURIComponent('재미공식_AI채점.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { AIF = d; return d; }, function () { AIF = { works: {} }; return AIF; }); }
  function funCell(id, k, ai) {
    var d = FUN.filter(function (x) { return x[0] === k; })[0], v = funOf(id)[k] || 0, av = ai && ai[k];
    return h('td', null, h('span', { cls: 'dc-fr' }, h('span', { cls: 'dots' }, [1, 2, 3, 4, 5].map(function (i) {
        return h('button', { cls: av === i ? 'ai' : '', style: i <= v ? 'background:' + d[3] + ';border-color:' + d[3] : '', title: d[1] + ' ' + FUNLV[i] + (av === i ? ' (Claude 점수 자리)' : ''), onclick: function () { setFun(id, k, i); } }); }))),
      h('div', { cls: 'dc-fs' }, h('span', { text: '나 ' + (v ? FUNLV[v] : '—') }), av ? h('span', { cls: 'ai', text: 'Claude ' + FUNLV[av] }) : null));
  }
  function oursFun() { return OF ? Promise.resolve(OF) : fetch('../craft/' + encodeURIComponent('재미공식_내작품.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { OF = d; return d; }, function () { return null; }); }
  function drawFun() {
    var box = booksEl; box.append(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    var WORKNAME = (window.WORK && (window.WORK.short || window.WORK.title)) || '내 작품';
    Promise.all([works().catch(function () { return { works: [] }; }), aiFun(), oursFun()]).then(function (r) {
      var d = r[0] || { works: [] }, ai = Object.assign({}, (r[1] && r[1].works) || {}), O = r[2];
      if (O && O.ours) { var oa = { why: (O.ours.summary || []).join(' '), conf: '글콘티만 보고 매긴 추정' }; (O.ours.factors || []).forEach(function (f) { if (f.k !== 'r') oa[f.k] = f.ai_score; }); ai.ours = oa; }
      var seen = (d.works || []).filter(function (w) { return seenOf(w) === 'y'; }).sort(function (a, b) { return (rateOf(b).s || 0) - (rateOf(a).s || 0); });
      var row = function (id, name, sub) { var A = ai[id] && !ai[id].skip ? ai[id] : null;
        return h('tr', null, h('td', null, h('b', { text: name }), sub ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: sub }) : null,
            A && A.why ? h('details', { cls: 'dc-fd' }, h('summary', { text: 'Claude 근거' }), h('div', { style: 'font-size:12px;line-height:1.6', text: A.why + (A.note ? ' · ' + A.note : '') + (A.conf ? ' (확신 ' + A.conf + ')' : '') })) : (ai[id] && ai[id].skip ? h('div', { cls: 'sx-muted', style: 'font-size:11px', text: 'Claude: ' + ai[id].skip }) : null)),
          ['e', 'a', 'u', 'f'].map(function (k) { return funCell(id, k, A); }), funCell(id, 'r', null)); };
      box.replaceChildren(
        h('div', { cls: 'sx-card', style: 'margin-bottom:10px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.3px;line-height:1.75' },
          h('h2', { style: 'margin:0 0 4px;font-size:18px', text: '재미의 공식 — (공감 + 동경 + 비일상) × 신선함 = 재미' }),
          h('div', { cls: 'dc-fx' }, FUN.slice(0, 4).map(function (x) { return h('div', null, h('b', { style: 'color:' + x[3], text: x[1] }), h('div', { text: x[2] })); })),
          h('div', { style: 'margin-top:6px', text: '신선함은 곱하기: 1보다 크면 기본 점수를 키우고, 0.x 이면 기본 점수가 높아도 전체를 깎는다. 관계성(정)은 재미가 기준을 넘을 때만 쌓이는 보너스. 「재미를 만드는 방법론이 아니라, 재미 자체를 이해하고 수치화해 작품의 방향성을 잡기 위한 도구」.' }),
          h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:4px', text: '출처: 강의 「재미의 공식」 정리. 강의자도 「아직 완성된 공식은 아니고 계속 다듬는 중」이라고 함. 점수는 1~5칸(낮음 → 높음), 강의처럼 정성적으로 매깁니다. 칸을 누르면 내 점수, 테두리 굵은 칸이 Claude 점수 자리입니다. 같은 칸을 한 번 더 누르면 지웁니다.' }))),
        h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd', style: 'overflow-x:auto' },
          h('table', { cls: 'sx-tbl dc-ft' }, h('tr', null, h('th', { text: '작품' }), FUN.map(function (x) { return h('th', { style: 'color:' + x[3], text: x[1] + (x[0] === 'r' ? ' (보너스·나만)' : '') }); })),
            row('ours', '★ 내 작품 — ' + WORKNAME, '작가님 눈으로 (「창작자의 재미 ≠ 독자의 재미」)'),
            seen.map(function (w) { var rr = rateOf(w); return row(w.id, w.title, w.medium + (rr.s ? ' · 내 평점 ' + '★★★★★'.slice(0, rr.s) : '')); })),
          seen.length ? null : h('div', { cls: 'sx-note', style: 'margin-top:8px', text: '「참고 작품 · 봤음 표시」에서 「봤음」을 누른 작품이 여기에 모입니다.' }),
          h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin-top:8px', text: (r[1] && r[1].by ? 'Claude 점수: ' + r[1].by + '. ' + (r[1].method || '') : 'Claude 점수는 아직 없습니다.') + ' 관계성은 독자 개인의 정이라 작가님만 매깁니다. 내 작품의 Claude 점수는 Claude Code에 「재미의 공식으로 내 작품 채점해 줘」라고 하면 craft/재미공식_내작품.json 으로 만들어 넣습니다.' }))),
        O && O.ours ? oursView(O) : null);
    }, function () { box.replaceChildren(h('div', { cls: 'sx-note', text: '목록을 불러오지 못했습니다.' })); });
  }
  function oursView(O) {
    var o = O.ours, eps = O.episodes || [], pick = h('div', { cls: 'dc-hm-n', text: '칸을 누르면 그 화의 근거가 여기 나옵니다.' });
    var col = {}; FUN.forEach(function (x) { col[x[0]] = x[3]; });
    var li = function (xs) { return xs && xs.length ? h('ul', { style: 'margin:2px 0 6px;padding-left:18px' }, xs.map(function (t) { return h('li', { text: t }); })) : null; };
    var hm = eps.length ? h('div', { cls: 'dc-hm' }, h('table', null,
      h('tr', null, h('th', null), eps.map(function (e) { return h('th', { text: e.n % 10 === 0 || e.n === 1 ? e.n : '' }); })),
      FUN.slice(0, 4).map(function (x) {
        return h('tr', null, h('th', { style: 'color:' + x[3], text: x[1] }), eps.map(function (e) {
          var v = e[x[0]] || 0;
          return h('td', { title: e.n + '화 ' + x[1] + ' ' + v, style: 'background:' + (v ? x[3] : 'transparent') + ';opacity:' + (v === 2 ? 1 : v === 1 ? 0.38 : 1), onclick: function () { pick.replaceChildren(h('b', { text: e.n + '화 · ' }), '공감 ' + e.e + ' · 동경 ' + e.a + ' · 비일상 ' + e.u + ' · 신선함 ' + e.f + ' · 끌고 간 요소: ' + (e.main || '-') + ' — ' + (e.note || '')); } });
        }));
      }),
      h('tr', null, h('th', { text: '합' }), eps.map(function (e) { var t = (e.e || 0) + (e.a || 0) + (e.u || 0) + (e.f || 0); return h('td', { cls: 'sum' + (t <= 3 ? ' lo' : ''), text: t }); })))) : null;
    return h('div', { cls: 'sx-card', style: 'margin-top:10px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.3px;line-height:1.75' },
      h('h2', { style: 'margin:0 0 4px;font-size:18px', text: '내 작품에 적용' + (eps.length ? ' — ' + eps[0].n + '~' + eps[eps.length - 1].n + '화' : '') }),
      h('div', { cls: 'ch-warn', style: 'margin:4px 0 8px', text: 'Claude가 글콘티만 보고 매긴 추정입니다(완성 원고·독자 지표는 반영 안 됨). 점수는 회차끼리 비교할 때만 쓰세요. 강화 방법은 기존 장면의 배치·분량·컷 크기 조정이고, 설정·사건은 바꾸지 않습니다.' }),
      li(o.summary), o.title_note ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: o.title_note }) : null,
      hm ? h('h3', { style: 'margin:10px 0 4px;font-size:15px', text: '회차 지도 — 칸 진하기 = 0·1·2점' }) : null, hm, hm ? pick : null,
      hm ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: '맨 아래 「합」이 3 이하인 칸(빨강)이 네 요소가 함께 약한 화입니다. 같은 색만 길게 이어지면 한 요소에만 기대고 있다는 뜻.' }) : null,
      h('h3', { style: 'margin:12px 0 4px;font-size:15px', text: '요소별 진단' }),
      h('div', { cls: 'dc-of' }, (o.factors || []).map(function (f) {
        return h('details', { cls: 'dc-fd' }, h('summary', null, h('b', { style: 'color:' + (col[f.k] || 'inherit'), text: f.name }), ' Claude ' + (f.ai_score != null ? f.ai_score + '/5' : '-') + ' — ', (f.why || '').split(/(?<=[.다])\s/)[0]),
          h('div', { style: 'font-size:12.5px' }, h('div', { text: f.why }), f.ev && f.ev.length ? h('div', { cls: 'sx-muted', style: 'margin-top:4px' }, h('b', { text: '근거 ' }), f.ev.join(' / ')) : null,
            h('div', { style: 'margin-top:4px' }, h('b', { text: '잘 된 곳' })), li(f.strong), h('b', { text: '약한 곳' }), li(f.weak), h('b', { text: '강화 방법 (기존 장면 조정)' }), li(f.boost)));
      })),
      O.episode_check && O.episode_check.length ? h('h3', { style: 'margin:12px 0 4px;font-size:15px', text: '회차 쓴 뒤 점검 (예/아니오)' }) : null, O.episode_check && O.episode_check.length ? h('ol', { style: 'margin:2px 0;padding-left:20px' }, O.episode_check.map(function (t) { return h('li', { text: t }); })) : null,
      o.creator_vs_reader ? h('h3', { style: 'margin:12px 0 4px;font-size:15px', text: '창작자의 재미 ≠ 독자의 재미 — 확인할 것' }) : null, li(o.creator_vs_reader),
      o.author_questions ? h('h3', { style: 'margin:12px 0 4px;font-size:15px', text: '작가님만 답할 수 있는 질문' }) : null, li(o.author_questions)));
  }
  // 강의 노트 — craft/강의_노트.json (작가가 받은 강의 정리, 비공개)
  var LECT = null;
  function lects() { return LECT ? Promise.resolve(LECT) : fetch('../craft/' + encodeURIComponent('강의_노트.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { LECT = d; return d; }); }
  function drawLect() {
    var box = booksEl; box.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    lects().then(function (d) {
      box.replaceChildren(
        h('div', { cls: 'sx-note', style: 'margin-bottom:10px', text: d.note || '' }),
        h('div', null, (d.lectures || []).map(function (L) {
          return h('details', { cls: 'sx-card', id: 'lect-' + L.id, style: 'margin-bottom:10px' },
            h('summary', { style: 'cursor:pointer;padding:12px 14px;font-weight:800;font-size:15.5px' }, L.title, h('div', { cls: 'sx-muted', style: 'font-weight:400;font-size:12px;margin-top:3px', text: [L.speaker, L.received].filter(Boolean).join(' · ') })),
            h('div', { cls: 'sx-bd', style: 'font-size:13.3px;line-height:1.75' },
              L.core ? h('div', { style: 'background:var(--sx-soft,#f1eefc);border-radius:8px;padding:8px 11px;margin-bottom:8px' }, h('b', { text: '핵심 ' }), L.core) : null,
              (L.sections || []).map(function (S) { return h('div', { style: 'margin:8px 0' }, h('h4', { style: 'margin:0 0 4px;font-size:14px', text: S.h }), h('ul', { style: 'margin:0;padding-left:18px' }, (S.items || []).map(function (t) { return h('li', { text: t }); }))); }),
              L.apply && L.apply.length ? h('div', { style: 'margin-top:10px;border:1px dashed #9a86d8;border-radius:8px;padding:8px 11px' }, h('b', { text: '내 작품에 대면 · Claude 제안 (작가 미승인)' }), h('ul', { style: 'margin:4px 0 0;padding-left:18px' }, L.apply.map(function (t) { return h('li', { text: t }); }))) : null,
              window.LIVE && window.LIVE.start ? h('div', { style: 'margin-top:8px' }, h('button', { cls: 'sx-btn sm', text: '이 강의로 공동 작가실에서 묻기', onclick: function () { window.LIVE.start('[강의 노트] 「' + L.title + '」' + (L.speaker ? '(' + L.speaker + ')' : '') + '를 내 작품에 적용하기\n핵심: ' + (L.core || '') + '\n확정 설정·원고를 먼저 확인하고, 제안은 제안으로 표시할 것.', { quick: true, deep: true }); } })) : null));
        })));
    }, function () { box.replaceChildren(emptyCard('강의 노트', '강의_노트.json')); });
  }
  // 자료가 없을 때 보이는 안내
  function emptyCard(what, file) {
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd', style: 'font-size:13.5px;line-height:1.75' },
      h('b', { text: '아직 자료가 없어요 · ' + what }),
      h('div', { cls: 'sx-muted', style: 'margin-top:4px', text: '어떻게 넣는지: 작품 폴더의 craft/' + file + ' 파일이 있으면 여기에 보입니다. Claude Code에 「작법 사전 ' + what + ' 자료 만들어 줘」라고 하면 만들어 넣을 수 있어요. 자료가 없어도 다른 메뉴는 그대로 쓸 수 있습니다.' })));
  }
  // 작법서별 지금 할 일 — craft/작법서별_지금할일.json (AI 제안, 작가 미승인)
  var S2ST = { part: ['일부 확정', '#c98a1e'], open: ['미정', '#c0485e'], none: ['아직 없음', '#7a7f99'], wait: ['앞 단계 대기', '#7a7f99'], each: ['그때그때', '#5a6fd1'], done: ['정해짐', '#3c8f5a'] };
  var NEEDS = null;
  function needs() { return NEEDS ? Promise.resolve(NEEDS) : fetch('../craft/' + encodeURIComponent('작법서별_지금할일.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { NEEDS = d; return d; }); }
  function badge(st) { var b = S2ST[st] || [st, '#888']; return h('span', { style: 'display:inline-block;font-size:11px;font-weight:700;color:#fff;background:' + b[1] + ';border-radius:9px;padding:1px 8px;margin-right:6px;white-space:nowrap', text: b[0] }); }
  function needsCard(N) {
    var td = function (c, st) { return h('td', { style: 'padding:7px 8px;border-bottom:1px solid var(--sx-line,#e4e0f3);vertical-align:top;' + (st || '') }, c); };
    var th = function (t) { return h('th', { style: 'text-align:left;padding:6px 8px;font-size:12px;border-bottom:2px solid var(--sx-line,#d9d3f0)', text: t }); };
    var title = {}; (N.books || []).forEach(function (b) { title[b.id] = b.title; });
    var openBook = function (id) { var el = document.getElementById('need-' + id); if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
    return h('div', { cls: 'sx-card', style: 'margin-bottom:12px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.3px;line-height:1.7' },
      h('h2', { style: 'margin:0 0 2px;font-size:18px', text: (N.title || '작법서별 지금 할 일') + ' · 책별' }),
      h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-bottom:8px', text: (N.note || '') + (N.date ? ' (' + N.date + ')' : '') }),
      (N.common || []).length ? h('h3', { style: 'margin:10px 0 6px;font-size:15px', text: '여러 책이 공통으로 가리키는 빈칸' }) : null,
      (N.common || []).length ? h('div', { style: 'overflow-x:auto' }, h('table', { style: 'width:100%;border-collapse:collapse;min-width:680px' },
        h('thead', null, h('tr', null, ['빈칸', '가장 덜 된 상태', '책 수', '어느 책'].map(th))),
        h('tbody', null, N.common.map(function (c) {
          return h('tr', null, td(h('b', { text: c.key }), 'width:24%'), td(badge(c.st), 'width:110px'), td(String(c.n), 'width:50px;text-align:center'),
            td(h('div', null, (c.books || []).map(function (id) { return h('button', { cls: 'dc-lnk', style: 'margin:0 6px 3px 0', text: title[id] || id, onclick: function () { openBook(id); } }); }))));
        })))) : null,
      h('h3', { style: 'margin:16px 0 6px;font-size:15px', text: '책마다 · 이 책대로 하면 지금 할 일' }),
      h('div', null, (N.books || []).map(function (b) {
        var steps = b.steps || [], cnt = {}; steps.forEach(function (x) { cnt[x.st] = (cnt[x.st] || 0) + 1; });
        return h('details', { id: 'need-' + b.id, style: 'border:1px solid var(--sx-line,#e4e0f3);border-radius:8px;margin-bottom:6px' },
          h('summary', { style: 'cursor:pointer;padding:8px 11px' }, h('b', { text: b.title }), h('span', { cls: 'sx-muted', style: 'font-size:12px;margin-left:6px', text: (b.author || '') + (b.kind ? ' · ' + b.kind : '') + ' · ' + steps.length + '단계 ' }), h('span', null, ['open', 'none', 'part', 'wait', 'each', 'done'].filter(function (k) { return cnt[k]; }).map(function (k) { return h('span', { style: 'margin-left:4px' }, badge(k), h('span', { cls: 'sx-muted', style: 'font-size:11.5px', text: cnt[k] })); }))),
          h('div', { style: 'padding:4px 11px 10px' },
            b.core ? h('div', { style: 'background:var(--sx-soft,#f1eefc);border-radius:8px;padding:7px 10px;margin-bottom:6px' }, h('b', { text: '이 책을 지금 작품에 적용 ' }), b.core) : null,
            h('div', { style: 'overflow-x:auto' }, h('table', { style: 'width:100%;border-collapse:collapse;min-width:680px' },
              h('thead', null, h('tr', null, ['', '할 일', '지금 상태', '빈칸', ''].map(th))),
              h('tbody', null, steps.map(function (x) {
                return h('tr', null, td(h('b', { text: String(x.n) }), 'width:30px;text-align:center'),
                  td([h('b', { text: x.do }), x.detail ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: x.detail }) : null, x.basis ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: '근거 개념: ' + x.basis }) : null], 'width:34%'),
                  td([badge(x.st), h('span', { text: x.state || '' })]), td(h('span', { cls: 'sx-muted', style: 'font-size:12px', text: x.gap_key || '' }), 'width:110px'),
                  td(window.LIVE && window.LIVE.start && x.st !== 'wait' && x.st !== 'done' ? h('button', { cls: 'sx-btn sm', text: '이 단계로 회의', onclick: function () { window.LIVE.start('[' + b.title + ' 적용 ' + x.n + '단계] ' + x.do + (x.detail ? ' — ' + x.detail : '') + '\n지금 상태: ' + (x.state || '') + '\n확정 설정·결정 대장·원고를 먼저 확인하고, 제안은 제안으로 표시할 것.', { quick: true, deep: true }); } }) : null, 'width:96px'));
              }))))));
      }))));
  }
  function drawNeeds() {
    var box = booksEl; box.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    needs().then(function (N) { box.replaceChildren(needsCard(N)); }, function () { box.replaceChildren(emptyCard('작법서별 지금 할 일', '작법서별_지금할일.json')); });
  }
  // 매출로 본 엔딩·에피소드 구조 — craft/매출_엔딩에피소드구조.json (Claude 분석, 확정 아님)
  var SCR = null;
  function salesCraft() { return SCR ? Promise.resolve(SCR) : fetch('../craft/' + encodeURIComponent('매출_엔딩에피소드구조.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { SCR = d; return d; }); }
  function drawSalesCraft() {
    var box = booksEl; box.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    var td = function (t, st) { return h('td', { style: 'padding:7px 8px;border-bottom:1px solid var(--sx-line,#e4e0f3);vertical-align:top;line-height:1.6;' + (st || ''), text: t }); };
    var th = function (t) { return h('th', { style: 'text-align:left;padding:6px 8px;font-size:12px;border-bottom:2px solid var(--sx-line,#d9d3f0);white-space:nowrap', text: t }); };
    var tbl = function (heads, rows, right) { return h('div', { style: 'overflow-x:auto;margin:6px 0 12px' }, h('table', { style: 'width:100%;border-collapse:collapse;min-width:560px' }, h('thead', null, h('tr', null, heads.map(th))),
      h('tbody', null, rows.map(function (r) { return h('tr', null, r.map(function (c, i) { return td(c, i === 0 ? 'white-space:nowrap;font-weight:700' : right && i >= r.length - 2 ? 'white-space:nowrap;text-align:right' : ''); })); })))); };
    var sec = function (t, tag) { return h('h3', { style: 'margin:18px 0 4px;font-size:16px' }, h('span', { text: t }), tag ? h('span', { cls: 'sx-muted', style: 'font-size:12px;font-weight:400;margin-left:8px', text: '(' + tag + ')' }) : null); };
    var ul = function (xs) { return h('ul', { style: 'margin:2px 0 8px;padding-left:18px;line-height:1.7' }, (xs || []).map(function (t) { return h('li', { text: t }); })); };
    salesCraft().then(function (d) {
      box.replaceChildren(h('div', { style: 'max-width:1000px' },
        h('h2', { style: 'margin:4px 0', text: d.title }),
        h('p', { cls: 'sx-note', style: 'line-height:1.65', text: (d.date ? d.date + ' · ' : '') + (d.note || '') }),
        h('p', { style: 'font-weight:700;line-height:1.7;border-left:4px solid #c9a75e;padding:6px 10px;background:rgba(201,167,94,.08)', text: d.rule }),
        sec('매출이 오른 엔딩 구조', 'Claude 해석'), tbl(['유형', '설명'], d.ending_patterns.slice(0, 4)),
        sec('매출이 처진 엔딩 구조', 'Claude 해석'), tbl(['유형', '설명'], d.ending_patterns.slice(4)),
        sec('근거: 다음 화 공개일 매출이 오른 엔딩', '매출은 실제 값 · 배수는 Claude 계산'), tbl(['엔딩 화', '엔딩', '다음 화 공개일', '주변 평균 대비'], d.endings_up, true),
        sec('근거: 다음 화 공개일 매출이 처진 엔딩', '매출은 실제 값 · 배수는 Claude 계산'), tbl(['엔딩 화', '엔딩', '다음 화 공개일', '주변 평균 대비'], d.endings_down, true),
        sec('반례'), ul(d.endings_exception),
        sec('에피소드 구조로 본 매출', 'Claude 해석'), tbl(['유형', '설명'], d.episode_patterns),
        sec('근거: 에피소드별 공개일 매출 흐름', '매출은 실제 값'), tbl(['에피소드', '공개일 매출 흐름', '읽은 것'], d.episodes),
        sec('지금 쓰는 법', 'Claude 제안 · 작가 미승인'), ul(d.use_now),
        sec('한계'), ul(d.limits),
        h('p', { cls: 'sx-note', text: '함께 보기: ' + (d.links || []).join(' · ') })));
    }, function () { box.replaceChildren(emptyCard('매출로 본 엔딩·에피소드 구조', '매출_엔딩에피소드구조.json')); });
  }
  // 컷 작법 · 짤 때 점검표 — craft/컷_작법_점검표.json. 체크·작성란은 kv/craft 의 chk80 에 화별로 저장.
  // 한 화 최대 컷 수는 WORK.cutCap (0이면 표시하지 않음).
  var C80 = null, c80ep = '', c80arc = '';
  function cut80() { return C80 ? Promise.resolve(C80) : fetch('../craft/' + encodeURIComponent('컷_작법_점검표.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { C80 = d; return d; }); }
  function drawCut80() {
    var box = booksEl; box.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    var td = function (t, st) { return h('td', { style: 'padding:7px 8px;border-bottom:1px solid var(--sx-line,#e4e0f3);vertical-align:top;line-height:1.6;' + (st || ''), text: t }); };
    var th = function (t) { return h('th', { style: 'text-align:left;padding:6px 8px;font-size:12px;border-bottom:2px solid var(--sx-line,#d9d3f0);white-space:nowrap', text: t }); };
    var tbl = function (heads, rows) { return h('div', { style: 'overflow-x:auto;margin:6px 0 12px' }, h('table', { style: 'width:100%;border-collapse:collapse;min-width:520px' }, h('thead', null, h('tr', null, heads.map(th))),
      h('tbody', null, rows.map(function (r) { return h('tr', null, r.map(function (c, i) { return td(c, i === 0 ? 'font-weight:700' : ''); })); })))); };
    var ul = function (xs) { return h('ul', { style: 'margin:2px 0 8px;padding-left:18px;line-height:1.7' }, (xs || []).map(function (t) { return h('li', { text: t }); })); };
    var fold = function (title, tag, kids, open) { var d = h('details', { style: 'margin:10px 0;border:1px solid var(--sx-line,#e4e0f3);border-radius:10px;padding:6px 12px;background:var(--sx-card,#fff)' }); if (open) d.open = true;
      d.append(h('summary', { style: 'cursor:pointer;font-weight:700;font-size:15px;padding:4px 0' }, title, tag ? h('span', { cls: 'sx-muted', style: 'font-size:12px;font-weight:400;margin-left:8px', text: '(' + tag + ')' }) : null), h('div', { style: 'padding:4px 0 8px' }, kids)); return d; };
    function store() { P.chk80 = P.chk80 || { ep: {}, arc: {} }; P.chk80.ep = P.chk80.ep || {}; P.chk80.arc = P.chk80.arc || {}; return P.chk80; }
    function list(kind, items, key, keyLabel) {
      var wrap = h('div');
      var S = store()[kind], rec = key ? (S[key] = S[key] || { c: {}, f: {} }) : null;
      var done = rec ? items.filter(function (it, i) { return rec.c[i]; }).length : 0;
      var cnt = h('span', { style: 'font-weight:700;color:#5b3fc4', text: key ? done + ' / ' + items.length : '' });
      var g = null, ul2 = null;
      items.forEach(function (it, i) {
        if (it.g !== g) { g = it.g; wrap.append(h('div', { style: 'margin:12px 0 4px;font-weight:700;color:#3d2f7a;font-size:13.5px', text: g })); ul2 = h('div'); wrap.append(ul2); }
        var cb = h('input', { type: 'checkbox' }); cb.checked = !!(rec && rec.c[i]); cb.disabled = !key;
        cb.addEventListener('change', function () { if (!rec) return; if (cb.checked) rec.c[i] = 1; else delete rec.c[i]; rec.ts = Date.now(); X.store.save('craft'); done = items.filter(function (x, j) { return rec.c[j]; }).length; cnt.textContent = done + ' / ' + items.length; row.style.opacity = cb.checked ? '.62' : '1'; });
        var row = h('label', { style: 'display:flex;gap:9px;align-items:flex-start;padding:6px 4px;border-bottom:1px dashed var(--sx-line,#e4e0f3);cursor:pointer;line-height:1.6;' + (cb.checked ? 'opacity:.62' : '') }, cb,
          h('span', null, h('span', { text: it.q }), it.tip ? h('span', { style: 'margin-left:6px;font-size:11.5px;padding:1px 6px;border-radius:9px;background:rgba(122,92,214,.12);color:#5b3fc4;white-space:nowrap', text: it.tip }) : null,
            it.src ? h('span', { cls: 'sx-muted', style: 'display:block;font-size:11.5px', text: '근거: ' + it.src }) : null));
        ul2.append(row);
      });
      return { el: wrap, cnt: cnt, rec: rec };
    }
    function keyBar(kind, label, ph, val, set, items, extra) {
      var inp = h('input', { type: 'text', value: val, placeholder: ph, style: 'width:120px;padding:5px 8px;border:1px solid var(--sx-line,#d9d3f0);border-radius:7px' });
      var go = h('button', { cls: 'sx-btn sm', text: '열기', onclick: function () { set((inp.value || '').trim()); draw(); } });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
      var saved = Object.keys(store()[kind]).filter(function (k) { var r = store()[kind][k]; return r && (Object.keys(r.c || {}).length || Object.keys(r.f || {}).filter(function (x) { return r.f[x]; }).length); });
      return h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 6px' }, h('b', { text: label }), inp, go,
        saved.length ? h('span', { cls: 'sx-muted', style: 'font-size:12px', text: '저장된 것:' }) : null,
        saved.map(function (k) { return h('button', { cls: 'sx-btn sm gh', text: k, onclick: function () { set(k); draw(); } }); }), extra || null);
    }
    Promise.all([cut80(), pref().catch(function () { P = P || { fav: {} }; })]).then(function (r) {
      var d = r[0] || {};
      d.check_ep = d.check_ep || { title: '매회차 점검표', items: [] }; d.check_arc = d.check_arc || { title: '에피소드 덩어리 점검표', items: [] };
      var ep = list('ep', d.check_ep.items || [], c80ep), arc = list('arc', d.check_arc.items || [], c80arc);
      var fill = null;
      if (c80ep && ep.rec && d.fill && d.fill.fields) {
        fill = h('div', { style: 'margin-top:12px' }, h('div', { style: 'font-weight:700;margin-bottom:4px', text: d.fill.title + ' · ' + c80ep }),
          d.fill.fields.map(function (f, i) {
            var ta = h('textarea', { rows: 2, style: 'width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid var(--sx-line,#d9d3f0);border-radius:7px;font:inherit;font-size:13px;resize:vertical' }); ta.value = ep.rec.f[i] || '';
            ta.addEventListener('change', function () { ep.rec.f[i] = ta.value; ep.rec.ts = Date.now(); X.store.save('craft'); X.toast('저장했습니다'); });
            return h('div', { style: 'margin:6px 0' }, h('div', { style: 'font-size:12.5px;color:var(--ink2,#555);margin-bottom:2px', text: f }), ta);
          }));
      }
      var st = d.start;
      box.replaceChildren(h('div', { style: 'max-width:1000px' },
        h('h2', { style: 'margin:4px 0', text: d.title }),
        h('p', { cls: 'sx-note', style: 'line-height:1.65', text: (d.date ? d.date + ' · ' : '') + (d.note || '') }),
        h('p', { style: 'font-weight:700;line-height:1.7;border-left:4px solid #7a5cd6;padding:6px 10px;background:rgba(122,92,214,.08)', text: d.rule }),
        st ? h('div', { style: 'margin:8px 0;padding:8px 12px;border:1px dashed #9a86d8;border-radius:10px' }, h('b', { text: st.title }), h('ol', { style: 'margin:4px 0;padding-left:20px;line-height:1.8' }, (st.lines || []).map(function (t) { return h('li', { text: t }); })), h('div', { cls: 'sx-muted', style: 'font-size:12.5px', text: st.rule || '' })) : null,
        fold(d.check_ep.title, '화마다 체크 · 체크와 작성란은 화별로 저장', [
          keyBar('ep', '몇 화?', '예: 12화', c80ep, function (v) { c80ep = v; }, d.check_ep.items, ep.cnt),
          c80ep ? null : h('div', { cls: 'sx-muted', style: 'font-size:12.5px', text: '화 이름을 넣고 「열기」를 누르면 체크할 수 있어요. 아래는 미리 보기입니다.' }),
          ep.el, fill], true),
        fold(d.check_arc.title, '덩어리마다 체크', [
          keyBar('arc', '어느 덩어리?', '예: 11~12화', c80arc, function (v) { c80arc = v; }, d.check_arc.items, arc.cnt),
          c80arc ? null : h('div', { cls: 'sx-muted', style: 'font-size:12.5px', text: '덩어리 이름을 넣고 「열기」를 누르면 체크할 수 있어요.' }),
          arc.el]),
        fold('컷을 늘리지 않고 다 넣는 방법 ' + (d.methods || []).length + '가지', '컷을 아끼는 방법', (d.methods || []).map(function (m) {
          return h('div', { style: 'margin:8px 0 12px' }, h('div', { style: 'font-weight:700;font-size:14.5px', text: m.n + '. ' + m.name }), h('div', { style: 'line-height:1.65', text: m.how }),
            (m.ex ? h('div', { style: 'line-height:1.6;font-size:13px;margin-top:3px;padding:4px 8px;background:rgba(122,92,214,.06);border-radius:6px', text: '예: ' + m.ex }) : null), m.src ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: '근거: ' + m.src }) : null);
        })),
        fold('한 화 컷 기준', '작가 기준', [CAP ? h('p', { style: 'font-weight:700', text: '한 화 최대 ' + CAP + '컷 (작가 설정)' }) : null, d.cap && d.cap.author ? h('p', { text: d.cap.author }) : null, ul(d.cap && d.cap.refs)]),
        h('p', { cls: 'sx-note', text: '함께 보기: ' + (d.links || []).join(' · ') })));
    }, function () { box.replaceChildren(emptyCard('컷 작법 점검표', '컷_작법_점검표.json')); });
  }
  // 에피소드 작법 점검 (Claude 제안, 작가 미승인) — craft/에피소드_작법점검.json
  var EPI = null;
  function epis() { return EPI ? Promise.resolve(EPI) : fetch('../craft/' + encodeURIComponent('에피소드_작법점검.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { EPI = d; return d; }); }
  function drawEpi() {
    var box = booksEl; box.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    var td = function (c, st) { return h('td', { style: 'padding:7px 8px;border-bottom:1px solid var(--sx-line,#e4e0f3);vertical-align:top;' + (st || '') }, c); };
    var th = function (t) { return h('th', { style: 'text-align:left;padding:6px 8px;font-size:12px;border-bottom:2px solid var(--sx-line,#d9d3f0);white-space:nowrap', text: t }); };
    var tbl = function (heads, rows, mw) { return h('div', { style: 'overflow-x:auto;margin:6px 0 10px' }, h('table', { style: 'width:100%;border-collapse:collapse;min-width:' + (mw || 760) + 'px' }, h('thead', null, h('tr', null, heads.map(th))), h('tbody', null, rows))); };
    var ul = function (xs) { return h('ul', { style: 'margin:2px 0 0;padding-left:18px' }, xs.map(function (t) { return h('li', { text: t }); })); };
    var sm = function (t) { return h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: t }); };
    var hd = function (t) { return h('h4', { style: 'margin:12px 0 2px;font-size:14px', text: t }); };
    var red = function (t) { return h('span', { style: 'display:inline-block;font-size:11px;font-weight:700;color:#fff;background:#c0485e;border-radius:9px;padding:1px 8px', text: t }); };
    epis().then(function (d) {
      var E = d.episodes;
      var open1 = function (i) { var el = document.getElementById('epi-' + i); if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
      box.replaceChildren(
        h('div', { cls: 'sx-note', style: 'margin-bottom:10px', text: (d.note || '') + (d.date ? ' (' + d.date + ')' : '') }),
        h('div', { cls: 'sx-card', style: 'margin-bottom:12px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.3px;line-height:1.65' },
          h('h2', { style: 'margin:0 0 4px;font-size:18px', text: d.title }),
          d.rule ? h('div', { style: 'background:var(--sx-soft,#f1eefc);border-radius:8px;padding:7px 10px;margin-bottom:6px' }, h('b', { text: '보는 기준 ' }), d.rule) : null,
          tbl(['에피소드', '이름', '화 수 지금 → 결정적 사건 기준', '결정적 사건 없는 화', '문제점', ''], E.map(function (e, i) {
            var none = e.rows.filter(function (r) { return !r.decisive || !r.decisive.length; }).map(function (r) { return '웹툰 ' + r.ep + '화'; });
            var rc = e.recut || {};
            return h('tr', null, td(h('b', { text: e.range }), 'white-space:nowrap'), td(e.name), td((rc.before || e.rows.length) + ' → ' + (rc.after || '?'), 'white-space:nowrap;text-align:center'),
              td(none.length ? none.join(', ') : '없음'), td(String((e.problems || []).length), 'text-align:center'), td(h('button', { cls: 'dc-lnk', text: '열기', onclick: function () { open1(i); } })));
          }), 720))),
        h('div', null, E.map(function (e, i) {
          var rc = e.recut || {};
          return h('details', { cls: 'sx-card', id: 'epi-' + i, style: 'margin-bottom:10px' },
            h('summary', { style: 'cursor:pointer;padding:12px 14px;font-weight:800;font-size:15px' }, e.range + ' · ' + e.name, h('span', { cls: 'sx-muted', style: 'font-weight:400;font-size:12px;margin-left:8px', text: (rc.before || e.rows.length) + '화 → ' + (rc.after || '?') + '화 · 문제점 ' + (e.problems || []).length })),
            h('div', { cls: 'sx-bd', style: 'font-size:13.2px;line-height:1.7' },
              e.boundary_note ? h('div', { cls: 'sx-note', style: 'margin-bottom:8px', text: '에피소드 경계: ' + e.boundary_note }) : null,
              tbl(['', ''], [['독자에게 건 기대', e.promise], ['끝 보상', e.episode_end], ['기대 → 보상 간격', e.promise_to_payoff]].map(function (x) { return h('tr', null, td(h('b', { text: x[0] }), 'width:130px;white-space:nowrap'), td(x[1])); }), 600),
              hd('화별 표 · 결정적 사건 / ' + HERO + '이(가) 얻은 것 / 양념 / 말미'),
              tbl(['화', '실제로 일어나는 일', '결정적 사건', HERO + '이(가) 얻은 것', '양념', '말미 후킹'], e.rows.map(function (r) {
                return h('tr', null, td(h('b', { text: '웹툰 ' + r.ep + '화' }), 'white-space:nowrap'), td([h('span', { text: r.content }), sm((r.ev || []).join(' · '))], 'width:26%'),
                  td(r.decisive && r.decisive.length ? ul(r.decisive) : red('없음'), 'width:22%'), td(r.choi_gain, 'width:15%'), td(r.spice && r.spice.length ? ul(r.spice) : '—', 'width:13%'), td(r.hook, 'width:14%'));
              }), 1100),
              hd('잘 쓰인 작법'),
              tbl(['기준', '어디서 어떻게', '근거'], (e.methods_used || []).map(function (m) { return h('tr', null, td(h('b', { text: m.method }), 'width:150px'), td(m.how), td(sm(m.ev), 'width:150px')); }), 700),
              hd('작법대로 안 된 문제점과 대안 · Claude 제안 (작가 미승인)'),
              tbl(['기준', '문제', '근거', '대안'], (e.problems || []).map(function (m) { return h('tr', null, td(h('b', { text: m.method }), 'width:130px'), td(m.what, 'width:30%'), td(sm(m.ev), 'width:120px'), td(m.alt)); }), 900),
              hd('결정적 사건만 남기면 · ' + (rc.before || '?') + '화 → ' + (rc.after || '?') + '화 · Claude 제안 (작가 미승인)'),
              rc.why ? h('div', { style: 'margin:2px 0 4px', text: rc.why }) : null,
              rc.plan && rc.plan.length ? tbl(['새 화', '가져올 원고', '결정적 사건', '말미'], rc.plan.map(function (x) { return h('tr', null, td(h('b', { text: x.new }), 'white-space:nowrap'), td(x.from, 'width:25%'), td(x.decisive), td(x.end_hook, 'width:25%')); }), 800) : null,
              rc.compressed && rc.compressed.length ? h('div', null, h('b', { text: '줄이거나 옮길 것' }), ul(rc.compressed)) : null,
              e.lessons_for_s2 && e.lessons_for_s2.length ? h('div', { style: 'margin-top:10px;border:1px dashed #9a86d8;border-radius:8px;padding:8px 11px' }, h('b', { text: '다음 시즌에 가져갈 점 · Claude 제안' }), ul(e.lessons_for_s2)) : null,
              e.conflicts && e.conflicts.length ? h('div', { cls: 'sx-note', style: 'margin-top:8px;border-color:#d0603e' }, h('b', { text: '기존 설정과 충돌 · 작가 확인 필요' }), ul(e.conflicts)) : null,
              window.LIVE && window.LIVE.start ? h('div', { style: 'margin-top:8px' }, h('button', { cls: 'sx-btn sm', text: '이 에피소드 점검으로 공동 작가실에서 묻기', onclick: function () { window.LIVE.start('[에피소드 작법 점검] ' + e.range + ' 「' + e.name + '」\n문제점 ' + (e.problems || []).length + '개, 결정적 사건 기준 ' + (rc.before || '?') + '화 → ' + (rc.after || '?') + '화(Claude 제안).\n글콘티·확정 설정·결정 대장을 먼저 확인하고, 제안은 제안으로 표시할 것.', { quick: true, deep: true }); } })) : null));
        })));
    }, function () { box.replaceChildren(emptyCard('에피소드 작법 점검', '에피소드_작법점검.json')); });
  }
  function fmtFav(n) { n = +n || 0; return n >= 10000 ? (Math.round(n / 1000) / 10) + '만' : String(n); }
  var MEDIA = ['웹툰', '웹툰 · 카카오페이지', '일본 만화', '영화', '드라마', '소설'];
  function mediaOf(w) { return w.medium === '웹툰' && w.nv && w.nv.plat === '카카오페이지' ? '웹툰 · 카카오페이지' : w.medium; }
  function epList() { return EP ? Promise.resolve(EP) : fetch('../craft/' + encodeURIComponent('네이버_회차목록.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { EP = d; return d; }, function () { EP = { works: {} }; return EP; }); }
  var BRK = /시즌|후기|휴재|외전|특별편|공지|[0-9]\s*부\b|에필로그|프롤로그|완결/;
  /* 작품 펼쳐 보기: 시놉시스 + 네이버 회차 목록(제목·별점·공개일·유료) + 별점 흐름.
     별점은 네이버 회차 별점(10점 만점, 대부분 9.9 안팎)이라 높이보다 「떨어진 회차」가 신호다. */
  function workPanel(w) {
    var nv = w.nv || {}, body = h('div', null, h('div', { cls: 'sx-note', text: '회차 목록 불러오는 중…' }));
    var el = h('div', { cls: 'dc-wd', id: 'dc-wd' },
      h('button', { cls: 'x', text: '닫기', onclick: function () { WO = ''; draw(); } }),
      h('h2', { text: w.title }),
      h('div', { cls: 'kv' }, [w.medium, nv.author, nv.pub, nv.fin ? '완결' : null, nv.age, nv.fav ? '네이버 관심 ' + fmtFav(nv.fav) : null, nv.none ? (nv.plat || '네이버 웹툰에 없음(다른 플랫폼)') : null, nv.genre, nv.state, nv.last ? nv.last + ' 마지막 열람' : null, progText(w) ? '내 진행: ' + progText(w) : null].filter(Boolean).map(function (t) { return h('span', { text: t }); }),
        nv.id ? h('a', { href: 'https://comic.naver.com/webtoon/list?titleId=' + nv.id, target: '_blank', rel: 'noopener', text: '네이버에서 열기 ↗' }) : null),
      w.syn || w.why ? h('div', { cls: 'syn', text: w.syn || w.why }) : null,
      h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: w.synBy === 'web' ? '줄거리: 웹 검색 결과로 정리' + (w.synConf ? ' · 확신 ' + w.synConf : '') : w.syn && w.synBy !== 'ai' ? '줄거리: 네이버 공식 작품 소개' : w.syn ? '줄거리: Claude가 쓴 짧은 소개 (확실히 아는 내용만)' : (w.why ? '줄거리 대신 배울 점 — ' : '') + '줄거리는 아직 없음' + (w.said ? ' (Claude가 내용을 확실히 몰라 비워 둠' + (nv.plat ? ', ' + nv.plat + ' 소개는 이 작업 환경에서 접속이 막혀 가져오지 못함' : '') + ')' : '') }),
      w.synExtra ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: w.synExtra }) : null,
      w.synSrc && w.synSrc.length ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px' }, '출처 ', w.synSrc.map(function (u, i) { var hst = ''; try { hst = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { hst = '링크'; } return h('a', { href: u, target: '_blank', rel: 'noopener', style: 'margin-right:8px', text: hst + ' ↗' }); })) : null,
      w.syn && w.why && w.why.indexOf('(네이버 소개)') < 0 ? h('div', { style: 'margin-top:4px' }, h('b', { text: '배울 점 ' }), w.why) : null,
      w.note ? h('div', { style: 'margin-top:4px' }, h('b', { text: '메모 ' }), w.note) : null,
      body);
    if (!nv.id) { body.replaceChildren(h('div', { cls: 'sx-muted', style: 'font-size:12px', text: nv.plat ? nv.plat + ' 작품이라 네이버 회차 목록이 없습니다.' : '네이버 웹툰 작품이 아니어서 회차 목록이 없습니다.' })); return el; }
    epList().then(function (d) {
      var e = d.works && d.works[w.id];
      if (!e || !e.eps.length) { body.replaceChildren(h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:6px', text: nv.age === '18세 이용가' ? '18세 이용가 작품이라 네이버가 로그인 없이는 회차 목록을 주지 않습니다. 줄거리만 보여 드립니다.' : '회차 목록을 아직 받지 못했습니다.' })); return; }
      var eps = e.eps.map(function (a) { return { no: a[0], t: a[1], s: a[2], d: a[3], c: a[4] }; }), sc = eps.filter(function (a) { return a.s; });
      var paid = eps.filter(function (a) { return a.c; }).length;
      var avg = sc.reduce(function (t, a) { return t + a.s; }, 0) / (sc.length || 1);
      var sorted = sc.slice().sort(function (a, b) { return a.s - b.s; }), lo = sorted.slice(0, 5), hi = sorted.slice(-5).reverse();
      var loS = {}, hiS = {}; lo.forEach(function (a) { loS[a.no] = 1; }); hi.forEach(function (a) { hiS[a.no] = 1; });
      body.replaceChildren(
        h('div', { cls: 'kv', style: 'margin-top:8px' }, h('span', { text: '회차 ' + eps.length + '개' }), h('span', { text: '첫 화 ' + eps[0].d + ' · 최근 ' + eps[eps.length - 1].d }), h('span', { text: '지금 무료로 볼 수 있는 회차 ' + (eps.length - paid) + '개' + (paid ? ' (유료·미리보기 ' + paid + '개)' : '') }), sc.length ? h('span', { text: '평균 별점 ' + avg.toFixed(2) }) : null),
        sc.length > 2 ? starChart(eps, loS, hiS, progOf(w).ep) : null,
        sc.length > 2 ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: '선 = 회차별 네이버 별점. 대부분 9.9 안팎이라 높이보다 갑자기 떨어진 곳(빨강)이 독자 반응이 식은 회차입니다. 세로 점선은 제목에 「시즌·후기·휴재·외전」 등이 붙은 회차.' }) : null,
        sc.length > 2 ? h('div', { cls: 'dc-pk' },
          h('div', null, h('b', { text: '별점 가장 낮은 5회 ' }), lo.map(function (a) { return h('div', { text: a.t + ' · ' + a.s.toFixed(2) + ' · ' + a.d }); })),
          h('div', null, h('b', { text: '별점 가장 높은 5회 ' }), hi.map(function (a) { return h('div', { text: a.t + ' · ' + a.s.toFixed(2) + ' · ' + a.d }); }))) : null,
        h('details', null, h('summary', { text: '회차 목록 전체 (' + eps.length + ')' }),
          h('div', { cls: 'dc-el' }, h('table', null, h('tbody', null, eps.map(function (a) {
            return h('tr', { cls: loS[a.no] ? 'lo' : hiS[a.no] ? 'hi' : BRK.test(a.t) ? 'br' : '' }, h('td', { cls: 'n', text: a.no }), h('td', { text: a.t }), h('td', { cls: 'n', text: a.s ? a.s.toFixed(2) : '-' }), h('td', { cls: 'n', text: a.d }), h('td', { cls: 'n', text: a.c ? '유료' : '' }));
          }))))),
        h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin-top:6px', text: '출처: 회차 목록 자료' + (d.note ? ' · ' + d.note : '') }));
    });
    return el;
  }
  function starChart(eps, loS, hiS, me) {
    var W = 720, H = 150, L = 34, R = 8, T = 10, B = 22, sc = eps.filter(function (a) { return a.s; });
    var mn = Math.min.apply(null, sc.map(function (a) { return a.s; })), mx = 10; mn = Math.max(0, Math.floor((mn - 0.02) * 20) / 20); if (mx - mn < 0.1) mn = mx - 0.1;
    var x = function (i) { return L + (W - L - R) * (eps.length > 1 ? i / (eps.length - 1) : 0.5); }, y = function (v) { return T + (H - T - B) * (mx - v) / (mx - mn); };
    var o = '', pts = [];
    [mn, (mn + mx) / 2, mx].forEach(function (v) { o += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#d8d4ee" stroke-width="1"/><text x="' + (L - 4) + '" y="' + (y(v) + 3) + '" font-size="9" text-anchor="end" fill="#7a7799">' + v.toFixed(2) + '</text>'; });
    eps.forEach(function (a, i) { if (BRK.test(a.t)) o += '<line x1="' + x(i) + '" x2="' + x(i) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#b9b2dc" stroke-dasharray="3 3"/>'; if (a.s) pts.push(x(i).toFixed(1) + ',' + y(a.s).toFixed(1)); });
    eps.forEach(function (a, i) { if (me && a.no === me) o += '<line x1="' + x(i) + '" x2="' + x(i) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#c9a23e" stroke-width="2.5"/><text x="' + (x(i) + 4) + '" y="' + (T + 9) + '" font-size="10" font-weight="700" fill="#a5822a" stroke="#fff" stroke-width="3" paint-order="stroke">' + (me) + '화까지 봄</text>'; });
    o += '<polyline fill="none" stroke="#5b4bb7" stroke-width="1.4" points="' + pts.join(' ') + '"/>';
    eps.forEach(function (a, i) { if (a.s && (loS[a.no] || hiS[a.no])) o += '<circle cx="' + x(i) + '" cy="' + y(a.s) + '" r="3.2" fill="' + (loS[a.no] ? '#d9556f' : '#1f9a8a') + '"><title>' + a.t.replace(/[<&"]/g, '') + ' ' + a.s.toFixed(2) + '</title></circle>'; });
    var step = Math.max(1, Math.ceil(eps.length / 8));
    eps.forEach(function (a, i) { if (i % step === 0 || i === eps.length - 1) o += '<text x="' + x(i) + '" y="' + (H - 7) + '" font-size="9" text-anchor="middle" fill="#7a7799">' + a.no + '</text>'; });
    return h('div', { html: '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="회차별 별점">' + o + '</svg>' });
  }
  function drawWorks() {
    var box = booksEl; box.append(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    works().then(function (d) {
      var ws = d.works, cnt = function (v) { return ws.filter(function (w) { return seenOf(w) === v; }).length; };
      var fb = function (k, t) { return h('button', { cls: wf === k ? 'on' : '', text: t, onclick: function () { wf = k; draw(); } }); };
      var lb = function (k, t) { return h('button', { cls: wl === k ? 'on' : '', text: t, onclick: function () { wl = k; draw(); } }); };
      var vis = ws.filter(function (w) { var s = seenOf(w); return (!wf || (wf === '★' ? rateOf(w).s : wf === '?' ? !s : wf === 'p' ? s === 'y' && !progOf(w).lv && !progOf(w).ep : s === wf)) && (!wl || (w.learn || []).indexOf(wl) >= 0); });
      box.replaceChildren(
        h('div', { cls: 'sx-card', style: 'margin-bottom:10px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.3px;line-height:1.75' },
          h('h2', { style: 'margin:0 0 4px;font-size:18px', text: d.title }),
          h('div', { text: '봤으면 「봤음」, 안 봤으면 「안 봤음」을 누르세요. 저장되고, 작법 사전 예시에서 본 작품을 먼저 보여 줍니다. AI들도 이 표시를 읽고 본 작품으로 예를 듭니다.' }),
          h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:4px', text: d.note }))),
        h('div', { cls: 'dc-chips', style: 'margin-bottom:6px' }, fb('', '전체 ' + ws.length), fb('y', '봤음 ' + cnt('y')), fb('n', '안 봤음 ' + cnt('n')), fb('?', '아직 표시 안 함 ' + ws.filter(function (w) { return !seenOf(w); }).length), fb('p', '봤는데 어디까지인지 미표시 ' + ws.filter(function (w) { var p = progOf(w); return seenOf(w) === 'y' && !p.lv && !p.ep; }).length), fb('★', '내 평점 높은 순 ' + ws.filter(function (w) { return rateOf(w).s; }).length),
          h('span', { style: 'width:10px' }), lb('', '약점 전체'), lb('보상', '보상 공부'), lb('사이다', '사이다 공부'), lb('전개', '전개 속도 공부')),
        WO && ws.filter(function (w) { return w.id === WO; })[0] ? workPanel(ws.filter(function (w) { return w.id === WO; })[0]) : h('div', { cls: 'sx-muted', style: 'font-size:12px;margin:0 0 8px', text: '작품 제목을 누르면 줄거리와 네이버 회차 목록·별점 흐름이 열립니다.' }),
        h('div', null, MEDIA.map(function (m) {
          var xs = vis.filter(function (w) { return mediaOf(w) === m; }); if (!xs.length) return null;
          if (wf === '★') xs = xs.slice().sort(function (a, b) { return (rateOf(b).s || 0) - (rateOf(a).s || 0); });
          else if (m === '웹툰 · 카카오페이지') xs = xs.slice().sort(function (a, b) { var k = function (w) { var t = (w.nv.last || '').split('.'); return t.length === 3 ? t.join('') : '0'; }; return k(b) < k(a) ? -1 : k(b) > k(a) ? 1 : 0; });
          else if (m === '웹툰') xs = xs.slice().sort(function (a, b) { return ((b.nv && b.nv.fav) || 0) - ((a.nv && a.nv.fav) || 0); });
          return h('div', { style: 'margin-bottom:12px' }, h('div', { cls: 'dc-g', text: m + ' ' + xs.length + (m === '웹툰' ? ' · 네이버 관심 수 많은 순' : m === '웹툰 · 카카오페이지' ? ' · 최근 열람 순' : '') }),
            h('div', { cls: 'dc-wk' }, xs.map(function (w) {
              var s = seenOf(w);
              return h('div', { cls: 'dc-w' + (s ? ' ' + s : '') },
                h('div', null, h('button', { cls: 't lk', text: w.title, title: '줄거리·회차 보기', onclick: function () { WO = WO === w.id ? '' : w.id; draw(); setTimeout(function () { var p = document.getElementById('dc-wd'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); } }), w.said ? h('span', { cls: 'dc-who bk', text: '작가님이 말한 작품' }) : null, w.mention ? h('span', { cls: 'dc-who bk', text: '작가님이 언급' }) : null),
                w.nv ? h('div', { cls: 'm' }, w.nv.none ? (w.nv.plat ? [w.nv.plat, w.nv.genre, w.nv.state, w.nv.last ? w.nv.last + ' 마지막 열람' : ''].filter(Boolean).join(' · ') : '네이버 웹툰 검색에 없음(다른 플랫폼)') : ['네이버 관심 ' + fmtFav(w.nv.fav), (w.nv.tags || []).filter(function (t) { return !/스튜디오|추천작|명작|몰아보기/.test(t); }).slice(0, 5).map(function (t) { return '#' + t; }).join(' ')].join(' · ')) : null,
                h('div', { text: w.why }),
                h('div', { cls: 'm' }, (w.learn || []).map(function (l) { return h('span', { cls: 'dc-lt', text: l === '전개' ? '전개 속도' : l }); }), w.note ? w.note : ''),
                h('div', { cls: 'bt' }, h('button', { cls: s === 'y' ? 'on' : '', text: '봤음', onclick: function () { setSeen(w, 'y'); } }), h('button', { cls: s === 'n' ? 'on' : '', text: '안 봤음', onclick: function () { setSeen(w, 'n'); } })),
                s !== 'n' ? progBox(w) : null,
                s !== 'n' || rateOf(w).s || rateOf(w).m ? rateBox(w) : null);
            })));
        })), vis.length ? null : h('div', { cls: 'sx-note', text: '맞는 작품이 없습니다.' }));
    }, function () { box.replaceChildren(emptyCard('참고 작품', '참고작품.json')); });
  }
  function drawForms() {
    formsEl.append(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    forms().then(function (d) {
      formsEl.replaceChildren(h('div', { cls: 'sx-card', style: 'margin-bottom:10px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.5px;line-height:1.75' },
        h('h2', { style: 'margin:0 0 4px;font-size:18px', text: d.title }),
        h('div', null, h('b', { text: '사건 ' }), d.event),
        h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:4px', text: d.by + ' · 근거: ' + d.source }),
        h('div', { cls: 'ch-warn', style: 'margin-top:8px' }, d.note))),
        h('div', { cls: 'dc-forms' }, (d.forms || []).map(function (f) {
          var c = C(f.id);
          return h('div', { cls: 'dc-form' },
            h('h3', null, c ? h('button', { cls: 'dc-lnk', style: 'font-size:16px;font-weight:800', text: f.name, onclick: function () { open(c.id); } }) : f.name, h('span', { cls: 'k' + (/실제/.test(f.kind) ? ' real' : ''), text: f.kind })),
            h('dl', null, h('dt', { text: '담는 것' }), h('dd', { text: f.what }), h('dt', { text: '언제' }), h('dd', { text: f.when }), h('dt', { text: '분량' }), h('dd', { text: f.size })),
            h('pre', { text: f.text }),
            f.ep && X.epLink ? h('div', null, X.epLink('웹툰 ' + f.ep + '화')) : null);
        })));
    }, function () { formsEl.replaceChildren(emptyCard('같은 사건, 문서별로', '문서형태.json')); });
  }
  /* 용어 뜻 띄우기
     - X.terms.wrap(el): el 안 글자에서 사전 용어를 찾아(용어마다 처음 한 번) 점선 밑줄 → 마우스·누르기로 한 줄 정의.
     - 어디서든 용어 낱말을 두 번 누르면(더블클릭) 사전에 있는 말이면 정의가 뜬다. */
  var TERMS = null;
  function termList() {
    if (TERMS) return TERMS;
    TERMS = [];
    (D.concepts || []).forEach(function (c) {
      var ws = [c.term.replace(/\s*\(.*?\)\s*/g, '')].concat((c.alias || [])).concat((c.term.match(/\((.*?)\)/) || [])[1] ? c.term.match(/\((.*?)\)/)[1].split(/[·,/]/) : []);
      ws.forEach(function (w) { w = String(w || '').trim(); if (w.length >= 2 && !/^[A-Za-z ]+$/.test(w)) TERMS.push([w, c.id]); });
    });
    TERMS.sort(function (a, b) { return b[0].length - a[0].length; });
    return TERMS;
  }
  var tipEl = null;
  function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
  function showTip(id, x, y) {
    var c = C(id); if (!c) return; hideTip();
    tipEl = h('div', { cls: 'dc-tip', role: 'tooltip' }, h('div', null, h('b', { text: c.term }), c.en ? h('span', { cls: 'en', text: c.en }) : null), h('div', { style: 'margin-top:3px', text: c.short }),
      h('button', { cls: 'dc-lnk', style: 'font-size:12px;margin-top:4px', text: '작법 사전에서 자세히 →', onclick: function () { hideTip(); X.go('dict', { id: id }); } }));
    document.body.append(tipEl);
    var w = tipEl.offsetWidth, hh = tipEl.offsetHeight;
    tipEl.style.left = Math.max(8, Math.min(x - 20, window.innerWidth - w - 8)) + 'px';
    tipEl.style.top = (y + 18 + hh > window.innerHeight ? Math.max(8, y - hh - 10) : y + 18) + 'px';
  }
  document.addEventListener('mousedown', function (e) { if (tipEl && !tipEl.contains(e.target) && !(e.target.classList && e.target.classList.contains('dc-term'))) hideTip(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
  function wrapTerms(el, skip) {
    if (!el || !D) return;
    var ts = termList(), done = {}, walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) { if (n.parentNode && !n.parentNode.closest('button,a,input,textarea,select,.dc-term,.dc-tip')) nodes.push(n); }
    nodes.forEach(function (node) {
      var t = node.nodeValue, hitW = null, at = -1;
      for (var i = 0; i < ts.length; i++) { if (done[ts[i][1]] || ts[i][1] === skip) continue; var k = t.indexOf(ts[i][0]); if (k >= 0 && (at < 0 || k < at)) { hitW = ts[i]; at = k; } }
      if (!hitW) return;
      done[hitW[1]] = 1;
      var sp = h('span', { cls: 'dc-term', tabindex: '0', text: hitW[0] });
      var show = function (e) { var r = sp.getBoundingClientRect(); showTip(hitW[1], e && e.clientX || r.left, r.bottom - 14); };
      sp.addEventListener('mouseenter', show); sp.addEventListener('click', function (e) { e.stopPropagation(); show(e); }); sp.addEventListener('focus', show);
      var after = node.splitText(at); after.nodeValue = after.nodeValue.slice(hitW[0].length);
      node.parentNode.insertBefore(sp, after);
    });
  }
  document.addEventListener('dblclick', function (e) {
    if (!D || (e.target.closest && e.target.closest('input,textarea,[contenteditable]'))) return;
    var sel = String(window.getSelection ? window.getSelection() : '').trim().replace(/[은는이가을를의에서로와과도만]$/, '');
    if (!sel || sel.length > 20) return;
    var hit = termList().filter(function (t) { return t[0] === sel; })[0];
    if (hit) showTip(hit[1], e.clientX, e.clientY);
  });
  X.terms = { load: function () { return load().then(function () { return true; }); }, wrap: function (el) { return load().then(function () { wrapTerms(el); }); }, tip: function (t, x, y) { return load().then(function () { var c = byTerm(t); if (c) showTip(c.id, x, y); }); } };
  load().catch(function () { });
  function drawPairs() {
    if (!(D.pairs || []).length) { pairsEl.append(emptyCard('헷갈리는 짝', '작법사전.json')); return; }
    pairsEl.append(h('div', { cls: 'dc-pairs' }, (D.pairs || []).map(function (p) {
      return h('div', { cls: 'dc-pair' }, h('b', null, lnk(p.a), ' vs ', lnk(p.b)), h('div', { text: p.diff }), p.tip ? h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:3px', text: '외우는 법: ' + p.tip }) : null);
    })));
  }
  function drawBooks() {
    if (!(D.books || []).length) { booksEl.append(emptyCard('작법서', '작법사전.json')); return; }
    var kinds = []; (D.books || []).forEach(function (b) { if (kinds.indexOf(b.kind) < 0) kinds.push(b.kind); });
    kinds.forEach(function (k) {
      booksEl.append(h('h3', { style: 'margin:14px 2px 8px;font-size:15px', text: k }), h('div', { cls: 'dc-books' }, (D.books || []).filter(function (b) { return b.kind === k; }).map(function (b) {
        return h('div', { cls: 'dc-book', id: 'dc-b-' + b.id },
          h('h3', { text: b.title_ko || b.title_orig }), h('div', { cls: 'o', text: [b.title_ko ? b.title_orig : '', b.author, b.year].filter(Boolean).join(' · ') }),
          h('div', { cls: 'o', text: '국내판: ' + (b.ko_pub || '국내 번역 미확인') }),
          h('div', { style: 'margin-top:6px' }, h('b', { text: '좋은 점 ' }), b.best_for),
          (b.key_ideas || []).length ? h('div', { cls: 'dc-tags' }, b.key_ideas.map(function (t) { var c = byTerm(t); return c ? h('button', { text: t, onclick: function () { open(c.id); } }) : h('span', { text: t }); })) : null,
          b.open_when ? h('div', null, h('b', { text: '이럴 때 ' }), b.open_when) : null,
          window.STC && (b.link === 'save_the_cat' || STC_IDS.test(b.id)) ? h('button', { cls: 'sx-btn sm pri', style: 'justify-self:start', text: '이 책의 「보드」 따라 하기', onclick: board }) : null,
          b.caveat ? h('div', { cls: 'sx-muted', style: 'font-size:12.3px' }, '주의: ' + b.caveat) : null,
          h('div', { cls: 'dc-src', style: 'margin-top:4px' }, h('span', { cls: 'dc-ok ' + (b.verified ? 'y' : 'n'), text: b.verified ? '서지 확인' : '일부 확인 못 함' }),
            (b.urls || []).filter(function (u) { return /^https:\/\//.test(u); }).slice(0, 3).map(function (u, i) { return h('span', null, ' ', h('a', { href: u, target: '_blank', rel: 'noopener', text: '근거' + (i + 1) })); })));
      })));
    });
  }
  X.register('dict', {
    mount: function (el) { build(el); },
    show: function (o) { var TM = { epi: 'e', salesx: 'm', cut: 'z', cut80: 'z', needs: 'n', lect: 'L', fun: 'g' }; if (o && TM[o.tab]) { var t3 = setInterval(function () { if (D && chipsEl) { clearInterval(t3); tab = TM[o.tab]; draw(); } }, 80); setTimeout(function () { clearInterval(t3); }, 5000); return; } if (o && o.tab === 'weak') { var t2 = setInterval(function () { if (D && chipsEl) { clearInterval(t2); tab = 'k'; draw(); } }, 80); setTimeout(function () { clearInterval(t2); }, 5000); return; } if (o && o.tab === 'forms') { var t1 = setInterval(function () { if (D && chipsEl) { clearInterval(t1); tab = 'f'; draw(); } }, 80); setTimeout(function () { clearInterval(t1); }, 5000); return; } if (o && o.tab === 'stc') { if (D && chipsEl) board(); else { var t0 = setInterval(function () { if (D && chipsEl) { clearInterval(t0); board(); } }, 100); setTimeout(function () { clearInterval(t0); }, 5000); } return; } if (o && o.id && D && chipsEl) open(o.id); else if (o && o.id) { var t = setInterval(function () { if (D && chipsEl) { clearInterval(t); open(o.id); } }, 100); setTimeout(function () { clearInterval(t); }, 5000); } }
  });
})();
