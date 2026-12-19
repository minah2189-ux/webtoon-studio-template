/* 회차 한눈에 — 탭 여러 개로 웹툰 1~WORK.last화를 펼쳐 본다.
   ① 등장인물 표 + 곡선: 회차(세로) × 인물(가로) 점. 아래 곡선은 실제 별점(craft/내작품_네이버별점.json)과 작가가 매긴 긴장도.
      등장 자료 = 원작·각색 정리표(craft/원작각색_정리표.json) 웹툰 화마다 「등장인물」(AI 정리 · 작가 확인 전).
   ② 안 거둔 복선: 같은 정리표의 화마다 「떡밥」. 작가 표시(다음 시즌에서 거둠/버림)와 메모는 kv/epgrid.
   ③ N화 시점 관계도: 인물 분석(chars/인물분석.json)의 관계 사건을 회차로 잘라 그때까지의 관계만 보여 준다.
   ④ 가상 독자: 글콘티 한 화를 성격이 다른 가상 독자(최대 3명)에게 읽힌다. 실제 반응·흥행 예측이 아니다. 결과는 kv/vreader.
   ⑤ 전체 찾기: 글콘티 본문(conti/글콘티.json) · 원작 원문(원작/원작.json, 원작이 있을 때만) · 설정 정리 · 생각 보관함을 한 번에.
   ⑥ 옆에 펼치기: 어느 화면에서든 오른쪽에 설정·인물·생각 보관함을 띄워 둔다(원고 보면서).
   ⑦ 구조 점검: 화마다 대충 적은 메모(또는 쓴 글콘티)를 7가지 기준으로 Claude가 점검. 결과는 kv/structchk.
   ⑧ 누가 무엇을 아는가: craft/정보_인지표.json.
   craft 자료는 기본으로 없다. 없으면 탭마다 「아직 자료가 없어요」 안내만 보인다.
   지어낸 숫자를 쓰지 않는다. 자료에 없으면 「자료에서 확인 못 함」. */
(function () {
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var WK = window.WORK || {}, HERO = WK.hero || '주인공', LAST = +WK.last || 0, ORIGIN = WK.origin !== false, OLAST = +WK.originLast || 0;
  var RANGE = LAST ? '1~' + LAST + '화' : '(글콘티 없음)';
  var HERO_RX = new RegExp(String(HERO).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  var J = {};
  function getJ(path) {
    if (!J[path]) J[path] = fetch('../' + path.split('/').map(encodeURIComponent).join('/'), { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function (e) { delete J[path]; throw e; });
    return J[path];
  }
  // 자료가 없을 때 보이는 안내
  function emptyNote(what, how) {
    return h('div', { cls: 'sx-empty' }, h('b', { text: '아직 자료가 없어요' + (what ? ' · ' + what : '') }),
      how ? h('div', { style: 'font-size:12.5px;color:var(--ink2);margin-top:6px;line-height:1.7', text: '어떻게 넣는지 · ' + how }) : null);
  }
  var HOW_WJ = ORIGIN ? '원작 본문과 글콘티를 넣은 뒤 AI에게 「원작·각색 정리표 만들어줘」라고 하면 craft/원작각색_정리표.json 이 생기고 여기에 보여요.'
    : '이 탭은 회차별 정리표(craft/원작각색_정리표.json 의 웹툰 쪽)를 씁니다. AI에게 「회차별 정리표 만들어줘」라고 하면 만들어져요.';
  var HOW_CJ = '글콘티를 넣은 뒤 AI에게 「인물 분석 만들어줘」라고 하면 chars/인물분석.json 이 생기고 여기에 보여요.';
  var HOW_GJ = '작품 폴더 conti/글콘티.json 에 화마다 글콘티를 넣으면 여기에 보여요.';
  var HOW_KJ = '글콘티를 넣은 뒤 AI에게 「누가 무엇을 아는가 표 만들어줘」라고 하면 craft/정보_인지표.json 이 생기고 여기에 보여요.';
  var WJ = function () { return getJ('craft/원작각색_정리표.json'); };
  var RJ = function () { return getJ('craft/내작품_네이버별점.json'); };
  var CJ = function () { return getJ('chars/인물분석.json'); };
  var GJ = function () { return getJ('conti/글콘티.json'); };
  var SJ = function () { return getJ('craft/설정_정리.json'); };
  var K = null;   // kv/epgrid {tension:{n:1~5}, seeds:{key:{m:'s2'|'drop'|'', memo}}, cols:[이름]}
  function kv() { if (K) return Promise.resolve(K); return fetch('/api/epgrid', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; }).then(function (d) { K = d || {}; K.tension = K.tension || {}; K.seeds = K.seeds || {}; return K; }); }
  var kvT = 0;
  function kvSave(msg) { clearTimeout(kvT); kvT = setTimeout(function () { fetch('/api/epgrid', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(K) }).then(function (r) { if (!r.ok) throw 0; if (msg) X.toast(msg); }, function () { X.toast('저장하지 못했습니다', true); }); }, 300); }

  document.head.append(h('style', { text: [
    '.ov-tabs{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 12px;border-bottom:1px solid var(--line)}',
    '.ov-tabs button{border:0;background:none;padding:9px 14px 10px;font-size:13.5px;color:var(--ink2);border-bottom:3px solid transparent;margin-bottom:-1px;cursor:pointer;font-weight:600}',
    '.ov-tabs button.on{color:var(--ink);border-bottom-color:var(--plum);font-weight:800}',
    '.ov-lb{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:1px 8px;border-radius:999px;background:var(--panel3);color:var(--ink2);font-weight:700}',
    '.ov-lb.real{background:#e3f3ec;color:#1d6b4f}.ov-lb.ai{background:#efeafc;color:#5b4db0}.ov-lb.me{background:#fbf0dc;color:#8a5a12}',
    ':root[data-theme=dark] .ov-lb.real{background:#173d31;color:#8fd9b8}:root[data-theme=dark] .ov-lb.ai{background:#2a2556;color:#c3b8ff}:root[data-theme=dark] .ov-lb.me{background:#3d2f17;color:#f0c879}',
    '.ck-rows{display:flex;flex-direction:column;gap:6px}.ck-row{display:flex;gap:6px;align-items:flex-start}.ck-n{display:flex;align-items:center;gap:4px;font-size:12.5px;color:var(--ink2);white-space:nowrap;padding-top:6px}',
    '.ck-auto td.ck-bad{background:#fbe3e6;color:#8a1f2c;font-weight:700}.ck-auto td.ck-warn{background:#fbf0dc;color:#8a5a12;font-weight:700}:root[data-theme=dark] .ck-auto td.ck-bad{background:#4a1c24;color:#ffb3bd}:root[data-theme=dark] .ck-auto td.ck-warn{background:#3d2f17;color:#f0c879}',
    '.ov-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
    '.ov-wrap{overflow:auto;max-height:calc(100vh - 330px);min-height:360px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}',
    '.ov-t{border-collapse:separate;border-spacing:0;font-size:12.5px;color:var(--ink)}',
    '.ov-t th,.ov-t td{border-bottom:1px solid var(--line);padding:6px 8px;background:var(--panel);vertical-align:middle}',
    '.ov-t thead th{position:sticky;top:0;z-index:3;background:var(--panel2);font-weight:700;color:var(--ink2);white-space:nowrap}',
    '.ov-t .sl{position:sticky;left:0;z-index:2}.ov-t thead .sl{z-index:4}',
    '.ov-t tr.epst td{border-top:2px solid var(--line2)}',
    '.ov-t td.ep{font-weight:800;white-space:nowrap;cursor:pointer}',
    '.ov-t td.flow{min-width:240px;max-width:320px;line-height:1.5}',
    '.ov-t td.flow small{display:block;color:var(--ink3)}',
    '.ov-t th.cc{writing-mode:vertical-rl;text-orientation:mixed;height:88px;padding:6px 3px;font-size:12px;cursor:pointer}',
    '.ov-t th.cc.on{color:var(--plum);background:var(--accs)}',
    '.ov-t td.dot{text-align:center;padding:4px 3px;min-width:28px}',
    '.ov-t td.dot i{display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--c)}',
    '.ov-t td.dot i.f{box-shadow:0 0 0 3px var(--panel),0 0 0 5px var(--c)}',
    '.ov-t td.colon{background:var(--accs)}',
    '.ov-t tfoot td{position:sticky;bottom:0;background:var(--panel2);font-size:11.5px;color:var(--ink2);z-index:2;text-align:center}',
    '.ov-ten{display:inline-flex;gap:2px}.ov-ten b{width:7px;height:16px;border-radius:2px;background:var(--line);cursor:pointer;display:inline-block}.ov-ten b.on{background:#d06a4c}',
    '.ov-curve{margin-top:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:10px 14px}',
    '.ov-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}',
    '.ov-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;box-shadow:var(--sh);font-size:13px;line-height:1.65;color:var(--ink);display:flex;flex-direction:column;gap:6px}',
    '.ov-card .hd{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--ink3)}',
    '.ov-card .q{font-weight:700}',
    '.ov-card .p{font-size:12.5px;color:var(--ink2);background:var(--panel2);border-radius:9px;padding:6px 9px}',
    '.ov-card .p b{color:var(--ink)}',
    '.ov-card.m-s2{border-color:#2f8f6f;box-shadow:0 0 0 2px rgba(47,143,111,.18)}.ov-card.m-drop{opacity:.55}',
    '.ov-st{font-size:11px;font-weight:800;padding:1px 8px;border-radius:999px;color:#fff}',
    '.ov-rel{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px;align-items:start}',
    '.ov-rel svg{width:100%;height:auto;background:var(--panel);border:1px solid var(--line);border-radius:14px}',
    '.ov-tl{border-left:3px solid var(--line2);margin:6px 0 4px 6px;padding-left:12px}',
    '.ov-tl div{margin:6px 0;font-size:12.5px;line-height:1.55}.ov-tl div.fut{opacity:.4}',
    '.ov-tl div b{color:var(--plum);margin-right:4px}',
    '.ov-pp{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}',
    '.ov-pp label{display:flex;flex-direction:column;gap:4px;border:1px solid var(--line2);border-radius:12px;padding:10px 12px;background:var(--panel);cursor:pointer;font-size:12.5px;line-height:1.55;color:var(--ink2)}',
    '.ov-pp label.on{border-color:var(--plum);box-shadow:0 0 0 2px var(--accs)}',
    '.ov-pp label b{color:var(--ink);font-size:13.5px}',
    '.ov-hit mark{background:#ffe27a;color:#1c1e35;border-radius:3px;padding:0 1px}',
    '.ov-res{border:1px solid var(--line);border-radius:12px;background:var(--panel);margin:8px 0;overflow:hidden}',
    '.ov-res .rh{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:var(--panel2);font-weight:700;font-size:13px;cursor:pointer}',
    '.ov-res .rb div{padding:6px 12px;border-top:1px solid var(--line);font-size:12.5px;line-height:1.6;cursor:pointer}',
    '.ov-res .rb div:hover{background:var(--panel3)}',
    '#ov-side{position:fixed;top:64px;right:0;bottom:0;width:380px;z-index:58;background:var(--panel);border-left:1px solid var(--line2);box-shadow:-10px 0 30px rgba(30,20,90,.12);display:none;flex-direction:column}',
    'body.ov-side-on #ov-side{display:flex}',
    'body.ov-side-on #sx-main{margin-right:380px}',
    'body.ov-side-on #id-fab{right:398px}',
    '#ov-side .sh{display:flex;gap:6px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line)}',
    '#ov-side .sb{flex:1;overflow:auto;padding:10px 12px;font-size:13px;line-height:1.6;color:var(--ink)}',
    '#ov-side .it{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:0 0 8px;background:var(--panel2)}',
    '#ov-side .it b{display:block;margin-bottom:2px}',
    '#ov-side .it small{color:var(--ink3)}',
    '@media (max-width:1100px){body.ov-side-on #sx-main{margin-right:0}#ov-side{width:min(380px,92vw)}}',
    '@media (max-width:820px){.ov-rel{grid-template-columns:1fr}}',
    '.kn-leg{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px;font-size:12px}',
    '.kn-wrap{max-height:70vh;overflow:auto;border:1px solid var(--line);border-radius:12px}',
    '.kn-t{border-collapse:separate;border-spacing:0;font-size:12.5px;min-width:100%}',
    '.kn-t th,.kn-t td{padding:4px 6px;border-bottom:1px solid var(--line);vertical-align:middle;white-space:nowrap}',
    '.kn-t tr:first-child th{position:sticky;top:0;background:var(--panel2,var(--panel));z-index:2;font-size:12px}',
    '.kn-t th.kn-h{position:sticky;left:0;background:var(--panel);z-index:1;text-align:left;white-space:normal;min-width:170px;max-width:240px}',
    '.kn-t tr:first-child th.kn-h{z-index:3}',
    '.kn-t th.kn-h small{display:block;font-weight:400;color:var(--ink3);font-size:11px;line-height:1.35}',
    '.kn-t tr.kn-g td{background:var(--accs);font-weight:800;color:var(--acc);position:sticky;left:0}',
    '.kn-c{display:inline-flex;align-items:center;gap:3px;border:1px solid transparent;border-radius:8px;padding:2px 8px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;min-width:58px;justify-content:center}',
    '.kn-c i{font-style:normal;color:#b03a48}',
    '.kn-c.on{outline:2px solid var(--acc);outline-offset:1px}',
    '.kn-0{background:#eef0f4;color:#566}.kn-1{background:#fff4d8;color:#8a6212}.kn-2{background:#ffe2c6;color:#9a4a0c}.kn-3{background:#e0dcfb;color:#43379a}.kn-4{background:#4a3f95;color:#fff}.kn-x{background:none;color:var(--ink3);border-color:var(--line)}',
    ':root[data-theme=dark] .kn-0{background:#2a2f3a;color:#b9c2d0}:root[data-theme=dark] .kn-1{background:#3b3115;color:#f1cf7a}:root[data-theme=dark] .kn-2{background:#43280f;color:#f6b27a}:root[data-theme=dark] .kn-3{background:#2d2766;color:#cfc6ff}',
    '.kn-ev{margin:4px 0 0 18px;padding:0;display:flex;flex-direction:column;gap:8px}',
    '.kn-ev .q,.kn-fl .q{color:var(--ink);margin-top:2px}.kn-ev small{color:var(--ink3)}',
    '.kn-flag{color:#b03a48;font-weight:700}',
    '.kn-fl{margin-top:10px;font-size:13px}.kn-fl summary{cursor:pointer;font-weight:700}.kn-fl ol,.kn-fl ul{margin:6px 0 0 18px;padding:0;line-height:1.7}',
    'body.sx-touch .kn-c{min-height:34px;min-width:64px}'
  ].join('\n') }));

  var TABS = [['cast', '등장인물 표 · 곡선'], ['seed', '안 거둔 복선'], ['rel', 'N화 시점 관계도'], ['reader', '가상 독자'], ['know', '누가 무엇을 아는가'], ['chk', '구조 점검'], ['find', '전체 찾기']];
  var el = null, body = null, tab = 'cast', tabBtns = {};
  function mount(root) {
    el = root;
    var tb = h('div', { cls: 'ov-tabs' });
    TABS.forEach(function (t) { tabBtns[t[0]] = h('button', { text: t[1], onclick: function () { show(t[0]); X.navMark({ tab: t[0] }); } }); tb.append(tabBtns[t[0]]); });
    body = h('div');
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '회차 한눈에' }), h('span', { cls: 'sx-sub', text: '웹툰 ' + RANGE + '를 인물·복선·관계·독자 눈으로 펼쳐 봅니다 · 다음 설계용' })), tb, body);
  }
  function show(t, o) {
    tab = t || tab; Object.keys(tabBtns).forEach(function (k) { tabBtns[k].classList.toggle('on', k === tab); });
    body.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    var f = { cast: tCast, seed: tSeed, rel: tRel, reader: tReader, know: tKnow, chk: tChk, find: tFind }[tab];
    Promise.resolve(f(o || {})).catch(function (e) { if (e && e.message) console.error(e); body.replaceChildren(emptyNote('', '필요한 자료 파일을 넣으면 여기에 보여요.')); });
  }
  function lb(k, t) { return h('span', { cls: 'ov-lb ' + k, text: t }); }
  function epNum(s) { var m = /웹툰\s*(\d{1,3})/.exec(String(s || '')); return m ? +m[1] : null; }

  /* ---------- 공통: 웹툰 화 목록 ---------- */
  var HW = null;
  function hwa() {
    if (HW) return Promise.resolve(HW);
    return WJ().then(function (w) {
      var list = [];
      (((w || {}).w || {}).eps || []).forEach(function (e, ei) { (e.hwa || []).forEach(function (x, i) { list.push({ n: x.n, ep: e, ei: ei, first: i === 0, x: x }); }); });
      list.sort(function (a, b) { return a.n - b.n; });
      HW = list; return list;
    }, function () { return []; });
  }
  /* 이름 → 인물: 정리표의 이름을 캐릭터 명단(이름·별칭)에 맞춘다. 「갑·을」처럼 묶인 이름은 둘로, 괄호는 뗀다. */
  function nameMap(C) {
    var m = {};
    (C.roster || []).forEach(function (r) { m[r.name] = r; (r.aliases || []).forEach(function (a) { if (!m[a]) m[a] = r; }); });
    return m;
  }
  function splitNames(n) { return String(n || '').split(/[·,]/).map(function (s) { return s.replace(/\s*\(.*\)\s*$/, '').trim(); }).filter(Boolean); }

  /* ---------- ① 등장인물 표 + 곡선 ---------- */
  var castSel = null, castFrom = 1, castTo = LAST || 1, hiCol = null;
  function tCast() {
    return Promise.all([hwa(), CJ().catch(function () { return {}; }), RJ().catch(function () { return null; }), kv()]).then(function (a) {
      var list = a[0], C = a[1] || {}, R = a[2], NM = nameMap(C);
      if (!list.length) { body.replaceChildren(emptyNote('회차별 등장인물', HOW_WJ)); return; }
      var MAXN = LAST || list[list.length - 1].n;
      var rate = {}; ((R && R.eps) || []).forEach(function (e) { rate[e[0]] = e[1]; });
      // 화마다 나온 인물(명단 기준 id, 없으면 이름 그대로)
      var cnt = {}, label = {}, rows = list.map(function (o) {
        var got = {};
        (o.x.who || []).forEach(function (w) { splitNames(w.name).forEach(function (nm) { var r = NM[nm]; var id = r ? r.id : 'n:' + nm; label[id] = r ? r.name : nm; if (!got[id] || w.first) got[id] = { role: w.role || '', first: !!w.first }; }); });
        Object.keys(got).forEach(function (id) { cnt[id] = (cnt[id] || 0) + 1; });
        return { o: o, got: got };
      });
      var named = Object.keys(cnt).filter(function (id) { return id.indexOf('n:') !== 0; }).sort(function (x, y) { return cnt[y] - cnt[x]; });
      if (!castSel) castSel = (K.cols && K.cols.length ? K.cols : named.slice(0, 14)).filter(function (id) { return cnt[id]; });
      var pal = ['#6a5fb0', '#c0703f', '#2f8f6f', '#b5487a', '#3f6fc0', '#a08a2a', '#4f9bb0', '#8a5cc0', '#c05050', '#5a8a3a', '#7a7f99', '#d08a2a', '#3a7a8a', '#9a4a6a'];
      var colC = function (id) { var i = Object.keys(cnt).sort().indexOf(id); return pal[(i < 0 ? 0 : i) % pal.length]; };
      // 위 막대
      var fromI = h('input', { cls: 'sx-input', type: 'number', min: 1, max: MAXN, value: castFrom, style: 'width:64px' });
      var toI = h('input', { cls: 'sx-input', type: 'number', min: 1, max: MAXN, value: castTo, style: 'width:64px' });
      var rng = function () { castFrom = Math.max(1, Math.min(MAXN, +fromI.value || 1)); castTo = Math.max(castFrom, Math.min(MAXN, +toI.value || MAXN)); tCast(); };
      fromI.addEventListener('change', rng); toI.addEventListener('change', rng);
      var epSel = h('select', { cls: 'sx-sel', onchange: function () { if (!epSel.value) return; var p = epSel.value.split('-'); fromI.value = p[0]; toI.value = p[1]; rng(); } }, h('option', { value: '', text: '에피소드로 고르기' }), h('option', { value: '1-' + MAXN, text: '전체 1~' + MAXN + '화' }));
      var seenEp = {}; list.forEach(function (o) { if (!seenEp[o.ep.id]) { seenEp[o.ep.id] = 1; epSel.append(h('option', { value: o.ep.from + '-' + o.ep.to, text: o.ep.from + '~' + o.ep.to + '화 · ' + o.ep.title })); } });
      var pickBtn = h('button', { cls: 'sx-btn sm', text: '인물 고르기 (' + castSel.length + ')', onclick: function () { pickCols(named, cnt, label); } });
      var bar = h('div', { cls: 'ov-bar' }, h('b', { style: 'font-size:13px', text: '회차' }), fromI, '~', toI, epSel, pickBtn,
        lb('ai', '등장 = 정리표(글콘티·원고 대조) · AI 정리'), lb('real', '별점 = 실제 독자'), lb('me', '긴장 = 작가가 매김'));
      // 표
      var thead = h('tr', null, h('th', { cls: 'sl', text: '회차' }), h('th', { text: '이 화 흐름' }), h('th', { text: '별점' }), h('th', { text: '긴장 (작가)' }));
      castSel.forEach(function (id) { thead.append(h('th', { cls: 'cc' + (hiCol === id ? ' on' : ''), style: 'color:' + colC(id), title: label[id] + ' · 눌러서 강조', text: label[id], onclick: function () { hiCol = hiCol === id ? null : id; tCast(); } })); });
      var tb = h('tbody');
      var vis = rows.filter(function (r) { return r.o.n >= castFrom && r.o.n <= castTo; });
      vis.forEach(function (r, i) {
        var o = r.o, x = o.x, fun = x.fun || {};
        var flow = h('td', { cls: 'flow' }, h('div', { text: (fun.fun || (x.state && x.state.to) || '').slice(0, 90) }),
          h('small', { text: (fun.reward && !/^없음/.test(fun.reward) ? '보상 · ' + fun.reward.slice(0, 40) + '  ' : '') + (fun.hook ? '끝 · ' + fun.hook.slice(0, 40) : '') }));
        var ten = h('span', { cls: 'ov-ten', title: '이 화 긴장도(작가). 같은 칸을 다시 누르면 지웁니다' });
        var tv = +(K.tension[o.n] || 0);
        for (var k = 1; k <= 5; k++) (function (k) { ten.append(h('b', { cls: k <= tv ? 'on' : '', onclick: function () { if (+K.tension[o.n] === k) delete K.tension[o.n]; else K.tension[o.n] = k; kvSave(); tCast(); } })); })(k);
        var tr = h('tr', { cls: o.first && i ? 'epst' : '' },
          h('td', { cls: 'ep sl', title: o.ep.from + '~' + o.ep.to + '화 · ' + o.ep.title + ' · 눌러서 원고 열기', onclick: function () { X.openEp && X.openEp('웹툰 ' + o.n + '화'); } }, o.n + '화', o.first ? h('div', { style: 'font-size:10.5px;font-weight:600;color:var(--ink3);white-space:normal;max-width:90px', text: o.ep.title }) : null),
          flow, h('td', { style: 'text-align:right;font-variant-numeric:tabular-nums', text: rate[o.n] != null ? rate[o.n].toFixed(2) : '—' }), h('td', null, ten));
        castSel.forEach(function (id) { var g = r.got[id]; tr.append(h('td', { cls: 'dot' + (hiCol === id ? ' colon' : ''), style: '--c:' + colC(id), title: g ? label[id] + (g.first ? ' · 첫 등장' : '') + (g.role ? ' — ' + g.role : '') : '' }, g ? h('i', { cls: g.first ? 'f' : '' }) : null)); });
        tb.append(tr);
      });
      var tf = h('tr', null, h('td', { cls: 'sl', style: 'text-align:left', text: '등장' }), h('td', { colspan: 3, style: 'text-align:left', text: castFrom + '~' + castTo + '화 중' }));
      castSel.forEach(function (id) {
        var on = vis.filter(function (r) { return r.got[id]; }).map(function (r) { return r.o.n; });
        var lastAll = rows.filter(function (r) { return r.got[id]; }).map(function (r) { return r.o.n; }).pop();
        tf.append(h('td', { title: label[id] + ' · 이 구간 ' + on.length + '화 · 마지막 등장 ' + (lastAll || '—') + '화' + (lastAll ? ' (' + MAXN + '화까지 ' + (MAXN - lastAll) + '화 공백)' : ''), html: '<b>' + on.length + '</b><br>' + (lastAll ? '끝 ' + lastAll : '') }));
      });
      var table = h('table', { cls: 'ov-t' }, h('thead', null, thead), tb, h('tfoot', null, tf));
      // 한 번도 안 나온 인물(명단에 있는데 지금까지 등장 0)
      var never = (C.roster || []).filter(function (r) { return !cnt[r.id]; }).slice(0, 12);
      var note = h('div', { style: 'font-size:12.5px;color:var(--ink2);margin-top:8px;line-height:1.7' },
        h('b', { text: '점 읽는 법 · ' }), '동그라미 = 그 화에 나옴, 테두리 동그라미 = 첫 등장. 표 맨 아래 「끝 N」은 마지막으로 나온 화입니다. ',
        never.length ? h('span', null, h('b', { text: '1~' + MAXN + '화에 아직 안 나온 인물: ' }), never.map(function (r) { return r.name + (r.web_first ? '(' + r.web_first + ')' : ''); }).join(' · ')) : null);
      body.replaceChildren(bar, h('div', { cls: 'ov-wrap' }, table), note, curve(vis.map(function (r) { return r.o.n; }), rate));
    });
  }
  function pickCols(named, cnt, label) {
    var sel = {}; castSel.forEach(function (id) { sel[id] = 1; });
    var box = h('div', { cls: 'id-chips' });
    var others = Object.keys(cnt).filter(function (id) { return named.indexOf(id) < 0; }).sort(function (a, b) { return cnt[b] - cnt[a]; });
    function chip(id) { var b = h('button', { cls: 'id-chip' + (sel[id] ? ' on' : ''), text: label[id] + ' ' + cnt[id], onclick: function () { sel[id] = !sel[id]; b.classList.toggle('on', !!sel[id]); } }); return b; }
    named.forEach(function (id) { box.append(chip(id)); });
    var box2 = h('div', { cls: 'id-chips', style: 'margin-top:8px' }); others.forEach(function (id) { box2.append(chip(id)); });
    X.dlg('표에 보일 인물 고르기', h('div', null, h('p', { style: 'margin:0 0 8px;font-size:12.5px;color:var(--ink3)', text: '숫자 = ' + RANGE + ' 중 나온 화 수. 고른 것은 저장되어 다음에도 그대로 보입니다.' }), box, h('div', { style: 'font-size:12px;color:var(--ink3);margin-top:12px', text: '이름 없는 인물·단역' }), box2),
      [['취소'], ['처음대로', function () { castSel = named.slice(0, 14); K.cols = []; kvSave(); tCast(); }], ['적용', function () { castSel = named.concat(others).filter(function (id) { return sel[id]; }); K.cols = castSel; kvSave('표 인물을 저장했습니다'); tCast(); }, 1]]);
  }
  function curve(ns, rate) {
    if (!ns.length) return '';
    var W = 1000, H = 190, L = 40, R = 14, T = 14, B = 28;
    var xs = function (i) { return L + (ns.length < 2 ? (W - L - R) / 2 : i * (W - L - R) / (ns.length - 1)); };
    var rv = ns.map(function (n) { return rate[n]; }).filter(function (v) { return v != null; });
    var lo = rv.length ? Math.floor(Math.min.apply(null, rv) * 2) / 2 : 8, hi = 10;
    var yR = function (v) { return T + (hi - v) / (hi - lo || 1) * (H - T - B); };
    var yT = function (v) { return T + (5 - v) / 4 * (H - T - B); };
    var o = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto" role="img" aria-label="회차별 별점과 긴장도">';
    [lo, (lo + hi) / 2, hi].forEach(function (v) { o += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yR(v) + '" y2="' + yR(v) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (yR(v) + 4) + '" font-size="11" text-anchor="end" fill="var(--ink3)">' + v.toFixed(1) + '</text>'; });
    var pR = [], pT = [];
    ns.forEach(function (n, i) { if (rate[n] != null) pR.push(xs(i).toFixed(1) + ',' + yR(rate[n]).toFixed(1)); if (K.tension[n]) pT.push([xs(i), yT(+K.tension[n]), n]); });
    if (pR.length) o += '<polyline points="' + pR.join(' ') + '" fill="none" stroke="#2f8f6f" stroke-width="2"/>';
    if (pT.length) { o += '<polyline points="' + pT.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#d06a4c" stroke-width="2" stroke-dasharray="5 4"/>'; pT.forEach(function (p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#d06a4c"/>'; }); }
    var step = Math.max(1, Math.ceil(ns.length / 20));
    ns.forEach(function (n, i) { if (i % step === 0 || i === ns.length - 1) o += '<text x="' + xs(i) + '" y="' + (H - 8) + '" font-size="11" text-anchor="middle" fill="var(--ink3)">' + n + '</text>'; });
    // 별점 가장 낮은 세 화 표시
    ns.filter(function (n) { return rate[n] != null; }).sort(function (a, b) { return rate[a] - rate[b]; }).slice(0, 3).forEach(function (n) { var i = ns.indexOf(n); o += '<circle cx="' + xs(i) + '" cy="' + yR(rate[n]) + '" r="4" fill="#fff" stroke="#b03a48" stroke-width="2"/><text x="' + xs(i) + '" y="' + (yR(rate[n]) - 8) + '" font-size="11" text-anchor="middle" fill="#b03a48">' + n + '화 ' + rate[n].toFixed(2) + '</text>'; });
    o += '</svg>';
    return h('div', { cls: 'ov-curve' }, h('div', { style: 'display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:12.5px;margin-bottom:4px' }, h('b', { text: '곡선' }),
      h('span', { html: '<i style="display:inline-block;width:18px;height:3px;background:#2f8f6f;vertical-align:middle"></i> 실제 별점 (별점 자료가 있을 때)' }),
      h('span', { html: '<i style="display:inline-block;width:18px;border-top:3px dashed #d06a4c;vertical-align:middle"></i> 작가 긴장도 (표의 「긴장」 칸을 누르면 생깁니다)' }),
      h('span', { cls: 'sx-muted', text: '빨간 동그라미 = 이 구간 별점 가장 낮은 세 화' })), h('div', { html: o }));
  }

  /* ---------- ② 안 거둔 복선 ---------- */
  var seedF = { st: { '미회수': 1, '일부': 1 }, s2: false, mine: '', q: '' };
  var ST_C = { '미회수': '#b03a48', '일부': '#c0703f', '회수': '#2f8f6f', '반복': '#7a7f99' };
  function tSeed() {
    return Promise.all([hwa(), kv()]).then(function (a) {
      var all = [];
      a[0].forEach(function (o) { (o.x.seeds || []).forEach(function (s) { all.push({ n: o.n, ep: o.ep, s: s, key: o.n + '-' + s.no }); }); });
      if (!all.length) { body.replaceChildren(emptyNote('복선(떡밥)', HOW_WJ)); return; }
      var cnt = {}; all.forEach(function (x) { cnt[x.s.st] = (cnt[x.s.st] || 0) + 1; });
      var bar = h('div', { cls: 'ov-bar' });
      Object.keys(ST_C).forEach(function (st) { bar.append(h('button', { cls: 'id-chip' + (seedF.st[st] ? ' on' : ''), onclick: function () { seedF.st[st] = !seedF.st[st]; tSeed(); } }, h('i', { style: 'background:' + ST_C[st] }), st + ' ' + (cnt[st] || 0))); });
      bar.append(h('button', { cls: 'id-chip' + (seedF.s2 ? ' on' : ''), text: '다음 시즌에 쓸 수 있다고 적힌 것만', onclick: function () { seedF.s2 = !seedF.s2; tSeed(); } }));
      var mine = h('select', { cls: 'sx-sel', onchange: function () { seedF.mine = mine.value; tSeed(); } }, [['', '작가 표시: 전부'], ['s2', '다음 시즌에서 거둠'], ['drop', '버림'], ['none', '아직 표시 안 함']].map(function (x) { return h('option', { value: x[0], text: x[1] }); })); mine.value = seedF.mine;
      var q = h('input', { cls: 'sx-input', placeholder: '찾기 (인물·단어)', value: seedF.q, style: 'width:160px' });
      q.addEventListener('change', function () { seedF.q = q.value.trim(); tSeed(); });
      bar.append(mine, q, lb('ai', '정리표 · AI가 글콘티·원고 대조 · 작가 확인 전'));
      var list = all.filter(function (x) {
        if (!seedF.st[x.s.st]) return false;
        if (seedF.s2 && !/쓸 수/.test(x.s.s2 || '')) return false;
        var m = (K.seeds[x.key] || {}).m || '';
        if (seedF.mine === 's2' && m !== 's2') return false; if (seedF.mine === 'drop' && m !== 'drop') return false; if (seedF.mine === 'none' && m) return false;
        if (seedF.q && JSON.stringify(x.s).indexOf(seedF.q) < 0) return false;
        return true;
      });
      var grid = h('div', { cls: 'ov-grid' });
      list.forEach(function (x) {
        var s = x.s, rec = K.seeds[x.key] || {}, pay = s.pay || {};
        var card = h('div', { cls: 'ov-card' + (rec.m ? ' m-' + rec.m : '') },
          h('div', { cls: 'hd' }, h('span', { cls: 'ov-st', style: 'background:' + (ST_C[s.st] || '#7a7f99'), text: s.st }), h('b', { style: 'color:var(--ink)', text: '웹툰 ' + x.n + '화에 심음' }), s.kind ? '· ' + s.kind : '', rec.m === 's2' ? lb('me', '작가: 다음 시즌에서 거둠') : rec.m === 'drop' ? lb('me', '작가: 버림') : null),
          h('div', { cls: 'q', text: s.q }),
          s.ask ? h('div', { style: 'font-size:12.5px;color:var(--ink2)', text: '독자가 궁금한 것 · ' + s.ask }) : null,
          h('div', { cls: 'p' }, h('b', { text: '웹툰 회수 · ' }), pay.w || '자료에서 확인 못 함'),
          pay.o && ORIGIN ? h('div', { cls: 'p' }, h('b', { text: '원작 · ' }), pay.o) : null,
          s.s2 ? h('div', { style: 'font-size:12.5px', html: '<b>다음 시즌</b> · ' + X.esc(s.s2) }) : null,
          rec.memo ? h('div', { style: 'font-size:12.5px;background:#fbf0dc;color:#5a3c0a;border-radius:8px;padding:5px 8px', text: '작가 메모 · ' + rec.memo }) : null,
          h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:4px' },
            h('button', { cls: 'sx-btn sm' + (rec.m === 's2' ? ' pri' : ''), text: '다음 시즌에서 거둠', onclick: function () { mark(x.key, rec.m === 's2' ? '' : 's2'); } }),
            h('button', { cls: 'sx-btn sm', text: rec.m === 'drop' ? '버림 취소' : '버림', onclick: function () { mark(x.key, rec.m === 'drop' ? '' : 'drop'); } }),
            h('button', { cls: 'sx-btn sm', text: '메모', onclick: function () { memoDlg(x.key, rec.memo || ''); } }),
            h('button', { cls: 'sx-btn sm', text: '생각 보관함에', onclick: function () { X.ideas && X.ideas.capture('[복선 · 웹툰 ' + x.n + '화] ' + s.q + (s.ask ? '\n→ ' + s.ask : '') + '\n'); } })));
        grid.append(card);
      });
      body.replaceChildren(bar, h('div', { style: 'font-size:12.5px;color:var(--ink2);margin:0 0 10px', text: '보이는 것 ' + list.length + '개 / 전체 ' + all.length + '개. 「다음 시즌에서 거둠」「버림」은 작가 표시라 확정 설정이 아니고, 회의 AI가 참고만 합니다.' }), list.length ? grid : h('div', { cls: 'sx-empty', text: '조건에 맞는 복선이 없습니다' }));
    });
  }
  function mark(key, m) { K.seeds[key] = K.seeds[key] || {}; K.seeds[key].m = m; K.seeds[key].ts = Date.now(); kvSave(m === 's2' ? '다음 시즌에서 거둘 것으로 표시' : m === 'drop' ? '버림으로 표시' : '표시를 지웠습니다'); tSeed(); }
  function memoDlg(key, v) {
    var ta = h('textarea', { cls: 'sx-ta', style: 'width:100%;box-sizing:border-box;min-height:90px' }); ta.value = v;
    X.dlg('복선 메모', ta, [['취소'], ['저장', function () { K.seeds[key] = K.seeds[key] || {}; K.seeds[key].memo = ta.value.trim(); kvSave('메모 저장'); tSeed(); }, 1]]);
    setTimeout(function () { ta.focus(); }, 30);
  }

  /* ---------- ③ N화 시점 관계도 ---------- */
  var relC = '', relN = LAST || 1, relSel = null;
  function tRel() {
    return CJ().catch(function () { return null; }).then(function (C) {
      var ids = C ? Object.keys(C.chars || {}).filter(function (k) { return (C.chars[k].rel || []).length; }) : [];
      if (!ids.length) { body.replaceChildren(emptyNote('인물 관계', HOW_CJ)); return; }
      if (ids.indexOf(relC) < 0) relC = ids[0];
      var R = {}; (C.roster || []).forEach(function (r) { R[r.id] = r; });
      var me = C.chars[relC];
      var sel = h('select', { cls: 'sx-sel', onchange: function () { relC = sel.value; relSel = null; tRel(); } }, ids.map(function (k) { return h('option', { value: k, text: C.chars[k].name }); })); sel.value = relC;
      var nLab = h('b', { style: 'min-width:60px;font-size:14px', text: relN + '화' });
      var sl = h('input', { type: 'range', min: 1, max: LAST || 1, value: relN, style: 'flex:1;min-width:200px' });
      sl.addEventListener('input', function () { relN = +sl.value; nLab.textContent = relN + '화'; drawRel(); });
      var bar = h('div', { cls: 'ov-bar' }, '중심 인물', sel, h('span', { text: '웹툰' }), sl, nLab, lb('ai', '관계 = 인물 분석 · AI 초안 · 작가 미승인'));
      var mapBox = h('div'), side = h('div');
      body.replaceChildren(bar, h('div', { cls: 'ov-rel' }, mapBox, side), h('div', { style: 'font-size:12px;color:var(--ink3);margin-top:8px', text: '선이 진할수록 그 화까지 둘 사이에 일어난 일이 많습니다. 흐린 사람 = 그 화까지 아직 안 나왔거나 둘 사이 일이 아직 없음. 사람을 누르면 오른쪽에 그때까지의 일이 나옵니다.' }));
      function evs(r) {
        var out = [];
        var cl = function (t) { return String(t || '').replace(/^\s*(웹툰|원작)\s*\d{1,3}(~\d{1,3})?화\s*/, ''); };
        (r.events || []).forEach(function (e) { var n = epNum(e.ep); out.push({ n: n, t: cl(e.t), src: e.ep }); });
        (r.turning_points || []).forEach(function (e) { (e.ev || []).forEach(function (s) { var n = epNum(s); if (n) out.push({ n: n, t: e.t, src: s, tp: 1 }); }); });
        var ph = r.phases || {}; ['past', 's1', 's2'].forEach(function (k) { (ph[k] || []).forEach(function (e) { (e.ev || []).forEach(function (s) { var n = epNum(s); if (n) out.push({ n: n, t: e.t, src: s }); }); }); });
        var seen = {}; return out.filter(function (e) { var k = e.n + '|' + e.t; if (seen[k]) return false; seen[k] = 1; return true; }).sort(function (a, b) { return (a.n || 999) - (b.n || 999); });
      }
      function firstN(id) { var r = R[id]; return r ? epNum(r.web_first) : null; }
      function drawRel() {
        var rels = me.rel || [];
        var W = 640, H = 520, cx = W / 2, cy = H / 2, rad = 200;
        var o = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
        var pts = rels.map(function (r, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / rels.length; return { r: r, x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) }; });
        pts.forEach(function (p) {
          var e = evs(p.r), past = e.filter(function (x) { return x.n && x.n <= relN; }), fn = firstN(p.r.to);
          var on = past.length && (!fn || fn <= relN);
          var w = Math.min(6, 1 + past.length);
          o += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p.x + '" y2="' + p.y + '" stroke="' + (on ? 'var(--plum)' : 'var(--line2)') + '" stroke-width="' + (on ? w : 1) + '" stroke-dasharray="' + (on ? '' : '4 4') + '" opacity="' + (on ? .85 : .6) + '"/>';
          if (on) { var last = past[past.length - 1]; var mx = (cx + p.x) / 2, my = (cy + p.y) / 2; var t = last.t.length > 16 ? last.t.slice(0, 16) + '…' : last.t; o += '<g><rect x="' + (mx - 64) + '" y="' + (my - 11) + '" width="128" height="22" rx="11" fill="var(--panel)" stroke="var(--line2)"/><text x="' + mx + '" y="' + (my + 4) + '" font-size="10.5" text-anchor="middle" fill="var(--ink2)">' + X.esc(last.n + '화 ' + t) + '</text></g>'; }
        });
        pts.forEach(function (p) {
          var e = evs(p.r), fn = firstN(p.r.to), past = e.filter(function (x) { return x.n && x.n <= relN; });
          var on = past.length && (!fn || fn <= relN), nm = p.r.to_name || (R[p.r.to] || {}).name || p.r.to;
          var bw = Math.max(112, nm.length * 14 + 24); o += '<g data-to="' + X.esc(p.r.to) + '" style="cursor:pointer" opacity="' + (on ? 1 : .45) + '"><rect x="' + (p.x - bw / 2) + '" y="' + (p.y - 20) + '" width="' + bw + '" height="40" rx="12" fill="var(--panel)" stroke="' + (relSel === p.r.to ? 'var(--plum)' : 'var(--line2)') + '" stroke-width="' + (relSel === p.r.to ? 2.5 : 1) + '"/><text x="' + p.x + '" y="' + (p.y - 2) + '" font-size="13" font-weight="700" text-anchor="middle" fill="var(--ink)">' + X.esc(nm) + '</text><text x="' + p.x + '" y="' + (p.y + 13) + '" font-size="10" text-anchor="middle" fill="var(--ink3)">' + X.esc((p.r.emotions || []).slice(0, 2).join(' · ')) + '</text></g>';
        });
        o += '<circle cx="' + cx + '" cy="' + cy + '" r="44" fill="var(--plum)"/><text x="' + cx + '" y="' + (cy + 5) + '" font-size="15" font-weight="800" text-anchor="middle" fill="#fff">' + X.esc(me.name) + '</text></svg>';
        mapBox.innerHTML = o;
        mapBox.querySelectorAll('g[data-to]').forEach(function (g) { g.addEventListener('click', function () { relSel = g.getAttribute('data-to'); drawRel(); }); });
        // 오른쪽: 고른 사람(없으면 전체 요약)
        side.replaceChildren();
        var pick = rels.filter(function (r) { return r.to === relSel; })[0];
        if (!pick) {
          side.append(h('div', { cls: 'ov-card' }, h('b', { text: relN + '화까지 ' + me.name + '의 관계' }), rels.map(function (r) {
            var past = evs(r).filter(function (x) { return x.n && x.n <= relN; }); var last = past[past.length - 1];
            return h('div', { style: 'font-size:12.5px;border-top:1px solid var(--line);padding-top:5px;cursor:pointer', onclick: function () { relSel = r.to; drawRel(); } }, h('b', { text: (r.to_name || r.to) + ' ' }), last ? last.n + '화 · ' + last.t : h('span', { cls: 'sx-muted', text: '이 화까지 둘 사이 사건 없음' }));
          })));
          return;
        }
        var all = evs(pick);
        side.append(h('div', { cls: 'ov-card' }, h('div', { cls: 'hd' }, h('b', { style: 'font-size:14px;color:var(--ink)', text: me.name + ' ↔ ' + (pick.to_name || pick.to) }), h('button', { cls: 'sx-more', text: '전체로', onclick: function () { relSel = null; drawRel(); } })),
          (pick.emotions || []).length ? h('div', { style: 'font-size:12.5px', text: '감정 · ' + pick.emotions.join(' · ') }) : null,
          h('div', { cls: 'ov-tl' }, all.length ? all.map(function (e) { return h('div', { cls: e.n && e.n <= relN ? '' : 'fut' }, h('b', { text: e.n ? e.n + '화' : (e.src || '') }), e.t); }) : h('div', { text: '사건 자료 없음' })),
          h('div', { style: 'font-size:12px;color:var(--ink3)', text: '흐린 줄 = ' + relN + '화 뒤에 일어나는 일' + (ORIGIN ? ' (원작 사건은 회차 줄에서 빠집니다)' : '') }),
          h('button', { cls: 'sx-btn sm', text: '인물 화면에서 자세히', onclick: function () { X.go('char', { mode: 'one', id: relC, tab: 'rel' }); } })));
      }
      drawRel();
    });
  }

  /* ---------- ④ 가상 독자 ---------- */
  var PERS = [
    ['cider', '사이다파', '「답답한 건 딱 한 화까지. ' + HERO + '가 언제 갚아 주냐가 전부」', '참는 구간이 길어지는 곳, 갚아 주는 장면의 시원함, ' + HERO + '가 밀리는 시간'],
    ['char', '캐릭터 몰입파', '「좋아하는 인물이 나오면 끝까지 본다」', '인물마다 말투·매력이 살아 있는지, 관계가 움직이는지, 아끼는 인물이 소모되는지'],
    ['lore', '설정·떡밥파', '「앞에서 깐 것, 뒤에서 거두는지 본다」', '설정이 앞뒤 맞는지, 떡밥이 쌓이는지, 규칙이 갑자기 바뀌는지'],
    ['cmt', '회차 댓글러', '「이번 화 끝나면 바로 댓글 단다」', '댓글로 터질 장면, 웃긴 컷, 다음 화를 기다리게 하는 마지막 컷'],
    ['light', '가볍게 보는 독자', '「출퇴근 지하철에서 3분 스크롤」', '처음 몇 컷에서 바로 들어가지는지, 누가 누군지 헷갈리는지, 설명이 긴 곳'],
    ['pay', '결제 망설이는 독자', '「미리보기 쿠키 쓸지 지금 고민 중」', '이 화를 돈 내고 먼저 볼 만큼 다음이 궁금한지, 보상이 확실한지'],
    ['genre', '장르 고인물', '「이 장르는 다 봤다. 뻔하면 바로 하차」', '익숙한 전개 속에서 이 작품만의 것이 있는지, 뻔한 곳']
  ];
  if (ORIGIN) PERS.push(['orig', '원작 독자', '「원작' + (WK.originKind ? '(' + WK.originKind + ')' : '') + '은 다 읽었다. 각색이 어떤지 본다」', '원작의 좋은 점이 살았는지, 바뀐 곳이 더 재미있는지']);
  var rdSel = { cider: 1, char: 1, pay: 1 }, rdEp = LAST || 'paste', R2 = null;
  function rdKv() { if (R2) return Promise.resolve(R2); return fetch('/api/vreader', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; }).then(function (d) { R2 = d || {}; R2.runs = R2.runs || []; return R2; }); }
  function tReader() {
    return Promise.all([GJ().catch(function () { return {}; }), rdKv()]).then(function (a) {
      var G = a[0] || {};
      var epS = h('select', { cls: 'sx-sel' }, h('option', { value: 'paste', text: '직접 붙여넣기 (새 화 초안)' })); for (var n = LAST; n >= 1; n--) epS.append(h('option', { value: n, text: '웹툰 ' + n + '화 글콘티' }));
      if (!LAST) rdEp = 'paste';
      epS.value = String(rdEp);
      var paste = h('textarea', { cls: 'sx-ta', placeholder: '아직 홈페이지에 없는 새 화 글콘티를 붙여 넣으세요 (예: ' + (LAST + 1) + '화 초안)', style: 'width:100%;box-sizing:border-box;min-height:120px;display:' + (rdEp === 'paste' ? 'block' : 'none') });
      epS.addEventListener('change', function () { rdEp = epS.value === 'paste' ? 'paste' : +epS.value; paste.style.display = rdEp === 'paste' ? 'block' : 'none'; });
      var pp = h('div', { cls: 'ov-pp' });
      PERS.forEach(function (p) {
        var lab = h('label', { cls: rdSel[p[0]] ? 'on' : '' }, h('span', { style: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'checkbox', checked: !!rdSel[p[0]], onchange: function (e) { var n = Object.keys(rdSel).filter(function (k) { return rdSel[k]; }).length; if (e.target.checked && n >= 3) { e.target.checked = false; X.toast('한 번에 3명까지 고를 수 있습니다'); return; } rdSel[p[0]] = e.target.checked; lab.classList.toggle('on', e.target.checked); } }), h('b', { text: p[1] })), h('span', { text: p[2] }), h('small', { style: 'color:var(--ink3)', text: '보는 것 · ' + p[3] }));
        pp.append(lab);
      });
      var out = h('div', { cls: 'ov-grid', style: 'margin-top:12px' });
      var run = h('button', { cls: 'sx-btn pri', text: '읽혀 보기', onclick: function () { go(); } });
      function go() {
        var who = PERS.filter(function (p) { return rdSel[p[0]]; });
        if (!who.length) { X.toast('독자를 한 명 이상 고르세요', true); return; }
        var text = rdEp === 'paste' ? paste.value.trim() : String(G[rdEp] || '');
        if (!text) { X.toast(rdEp === 'paste' ? '글콘티를 붙여 넣어 주세요' : '그 화 글콘티를 찾지 못했습니다', true); return; }
        var prev = rdEp !== 'paste' && G[rdEp - 1] ? String(G[rdEp - 1]).slice(-1500) : (rdEp === 'paste' && LAST ? String(G[LAST] || '').slice(-1500) : '');
        var label = rdEp === 'paste' ? '붙여 넣은 새 화' : '웹툰 ' + rdEp + '화';
        out.replaceChildren(); run.disabled = true;
        Promise.all(who.map(function (p) {
          var box = h('div', { cls: 'sx-note', text: '읽는 중…' });
          out.append(h('div', { cls: 'ov-card' }, h('div', { cls: 'hd' }, h('b', { style: 'color:var(--ink);font-size:14px', text: p[1] }), lb('ai', '가상 독자 · 실제 반응 아님')), box));
          var input = X.ai.RULES + '\n\n=== 할 일 ===\n너는 웹툰 《' + (WK.title || '이 작품') + '》를 매주 보는 가상의 독자다. 성격: ' + p[1] + ' — ' + p[2] + '. 이 독자가 특히 보는 것: ' + p[3] + '.\n' +
            '아래 ' + label + ' 글콘티(웹툰 대본)를 이 독자로서 읽고 한국어로 답하라. 작품 설정·인물을 지어내지 말고, 글콘티에 있는 것만 근거로 말하라. 글콘티 줄이나 대사를 「」로 짧게 인용해 근거를 댄다. 실제 독자 반응이나 흥행 예측이 아니라 이 성격의 독자 한 명이 느낄 법한 반응을 적는 연습이다.\n' +
            '형식(마크다운, 짧게):\n**한 줄 반응**: …\n**좋았던 곳**: 2개까지\n**지루하거나 헷갈린 곳**: 2개까지(없으면 없음)\n**다음 화 결제**: 한다 / 고민 / 안 한다 — 이유 한 줄\n**이 독자가 달 댓글**: 「…」\n\n' +
            (prev ? '=== 바로 앞 화의 끝부분(참고) ===\n' + prev + '\n\n' : '') + '=== ' + label + ' 글콘티 ===\n' + text;
          return X.ai.claude(input, { onText: function (x) { X.md(box, x.text); } }).then(function (t) {
            X.md(box, t); R2.runs.unshift({ ts: Date.now(), ep: label, p: p[1], t: t }); R2.runs = R2.runs.slice(0, 60);
          }, function (e) { box.replaceChildren(h('div', { style: 'color:#b03a48', text: X.ai.errText ? X.ai.errText(e) : '부르지 못했습니다' })); });
        })).then(function () { run.disabled = false; fetch('/api/vreader', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(R2) }).catch(function () { }); });
      }
      var hist = h('div');
      if (R2.runs.length) {
        var det = h('details', { style: 'margin-top:14px' }, h('summary', { style: 'cursor:pointer;font-weight:700;font-size:13px', text: '지난 반응 ' + R2.runs.length + '개' }));
        R2.runs.slice(0, 30).forEach(function (r) { var b = h('div', { cls: 'ov-card', style: 'margin-top:8px' }, h('div', { cls: 'hd' }, h('b', { style: 'color:var(--ink)', text: r.ep + ' · ' + r.p }), X.when(r.ts)), h('div')); X.md(b.lastChild, r.t); det.append(b); });
        hist.append(det);
      }
      body.replaceChildren(
        h('div', { cls: 'ov-bar' }, '읽힐 글콘티', epS, run, lb('ai', '가상 독자 · 실제 반응·흥행 예측 아님')),
        paste, h('div', { style: 'font-size:12.5px;color:var(--ink2);margin:6px 0 8px', text: '독자 성격 (최대 3명). 독자마다 Claude를 한 번씩 부릅니다(Claude 구독 안, 추가 요금 없음).' }), pp, out, hist);
    });
  }

  /* ---------- ⑦ 구조 점검
     기본은 「짜기 전」: 화마다 한두 줄 대충 적은 메모만으로 점검한다. 메모에 없는 건 탓하지 않고 「정할 질문」 한 줄로 돌려준다.
     「이미 쓴 화」: 웹툰 글콘티를 고르면 자동 표(AI 없이 글콘티·별점에서 셈) + Claude 점검(컷 번호로 짚기).
     결과는 「AI 의견 · 확정 아님」. 원고·설정은 바꾸지 않는다. 메모·결과는 kv/structchk. */
  var CHK_RULES = [
    [HERO + '의 한 방', '이 화에서 ' + HERO + '가 직접 해서 상황이 바뀌는 행동이 있나'],
    ['첫 장면', '첫 원고(첫 몇 컷)에 지금 장면의 ' + HERO + '가 나오나. 앞 화가 크게 터졌으면 더 중요. 회상은 행동 바로 앞 1~2컷'],
    ['헛수고 점검', '방금 이긴 게 바로 취소되면(되살아남·「안 통했다」), 이번엔 뭐가 달라졌나 — 새 정보 / 새 기술 / 커지는 대가 중 하나'],
    ['화 끝', '마지막 장면·대사가 이 화에서 가장 센가. 개그는 다음 화 첫머리로. 앞이 심심하면 지난 화에서 이미 본 장면을 줄이고 사이다를 앞으로'],
    ['조연 결판', '조연이 결판을 가져가는 화면 ' + HERO + ' 반응 1~2컷이 있나'],
    ['또 미루기', '기대를 올린 뒤 회상·개그로 또 미루지 않았나'],
    ['누가 아나', '인물이 그 시점에 아직 모르는 정보로 행동·대사하지 않나(「누가 무엇을 아는가」 표 기준). 걸리면 [검증 필요 — 누가 무엇을 어떻게 알았는지]로 표시하고, 시선 한 컷·대사 한 줄로 메우는 법을 (제안)']
  ];
  var CK = null, ckMode = 'plan', ckFrom = Math.max(1, LAST - 4), ckTo = Math.max(1, LAST);
  function ckKv() { if (CK) return Promise.resolve(CK); return fetch('/api/structchk', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; }).then(function (d) { CK = d || {}; CK.plan = CK.plan || { q: '', rows: [{ n: LAST + 1, t: '' }, { n: LAST + 2, t: '' }, { n: LAST + 3, t: '' }] }; CK.runs = CK.runs || []; return CK; }); }
  var ckT = 0;
  function ckSave(now) { clearTimeout(ckT); ckT = setTimeout(function () { fetch('/api/structchk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(CK) }).catch(function () { }); }, now ? 0 : 600); }
  /* 글콘티에서 AI 없이 세는 것 */
  var SPK = /^\s*([^\s—\[][^—\n]{0,16}?)\s*(?:\(([^)]*)\))?\s*—\s*(.+)$/;
  function ckStat(t) {
    t = String(t || '');
    var blocks = t.split(/\n\s*\[(?:원고\s*)?\d{3}\]/), first = blocks.length > 1 ? blocks[1] : t.slice(0, 600);
    var lines = t.split('\n'), choi = 0, last = '', all = 0;
    lines.forEach(function (l) { var m = SPK.exec(l); if (!m || /^컷\s*\d/.test(l)) return; all++; if (HERO_RX.test(m[1]) && !/상태창/.test(m[1])) choi++; last = m[1].trim() + ' — ' + m[3].trim(); });
    // 첫 원고에 주인공: 주인공이 말하는 줄이나, 지문(대사 아닌 줄)에 주인공이 나올 때만. 남의 대사 속 이름은 안 셈.
    var f1 = String(first).split('\n').some(function (l) { var m = SPK.exec(l); if (m && !/^컷\s*\d/.test(l)) return HERO_RX.test(m[1]); return HERO_RX.test(l); });
    return { choi: choi, all: all, first: f1, last: last, blocks: blocks.length - 1 };
  }
  function tChk(o) {
    if (o && o.from) { ckMode = 'done'; ckFrom = +o.from; ckTo = +(o.to || o.from); }
    return Promise.all([ckKv(), GJ().catch(function () { return {}; }), hwa(), RJ().catch(function () { return null; }), KJ().catch(function () { return null; })]).then(function (a) {
      var G = a[1] || {}, HWL = a[2], R = a[3], P = CK.plan, KW = a[4];
      function knowBlock(N) { if (!KW || N < 1) return ''; return '=== 누가 무엇을 아는가 (웹툰 ' + N + '화까지, 0 모름·1 이상함·2 의심·3 앎·4 원리까지 (처음 그 단계에 오른 화), 원고 근거로 AI 정리 · 작가 확인 전) ===\n' + knText(KW, LAST ? Math.min(LAST, N) : N) + '\n근거 없음 = 자료에서 확인 못 함(모른다는 뜻이 아님). 이 표에 없는 정보는 판단하지 말고 ❓.\n\n'; }
      var rate = {}; ((R && R.eps) || []).forEach(function (e) { rate[e[0]] = e[1]; });
      var byN = {}; HWL.forEach(function (x) { byN[x.n] = x.x; });
      function plotOf(n) { var x = byN[n]; return x ? (x.plot || []).map(function (p) { return p.k + ': ' + p.v; }).join(' / ') : ''; }

      var modeS = h('select', { cls: 'sx-sel ck-mode' }, h('option', { value: 'plan', text: '짜기 전 · 대충 적은 메모로' }), h('option', { value: 'done', text: '이미 쓴 화 · 웹툰 글콘티로' }));
      modeS.value = ckMode; modeS.addEventListener('change', function () { ckMode = modeS.value; tChk(); });
      var out = h('div', { style: 'margin-top:12px' });
      var rulesBox = h('details', { style: 'margin:6px 0 10px' }, h('summary', { style: 'cursor:pointer;font-size:12.5px;color:var(--ink2);font-weight:700', text: '무엇을 점검하나요 (7가지)' }),
        h('ol', { style: 'margin:6px 0 0 18px;padding:0;font-size:12.5px;line-height:1.7;color:var(--ink2)' }, CHK_RULES.map(function (r) { return h('li', null, h('b', { text: r[0] }), ' — ' + r[1]); })));
      var qIn = h('input', { cls: 'sx-in', placeholder: '이 구간의 질문 한 줄 (몰라도 비워 두세요. 예: 「' + HERO + '는 약속을 지킬 수 있을까?」)', value: P.q || '', style: 'flex:1;min-width:260px', oninput: function () { P.q = qIn.value; ckSave(); } });
      var run = h('button', { cls: 'sx-btn pri', text: '구조 점검', onclick: function () { go(); } });
      var top = [];

      if (ckMode === 'plan') {
        var rowsBox = h('div', { cls: 'ck-rows' });
        function drawRows() {
          rowsBox.replaceChildren();
          P.rows.forEach(function (r, i) {
            var nIn = h('input', { cls: 'sx-in', type: 'number', min: 1, max: 999, value: r.n, style: 'width:64px', oninput: function () { r.n = +nIn.value || r.n; ckSave(); } });
            var ta = h('textarea', { cls: 'sx-ta', placeholder: i === 0 ? '대충 한두 줄이면 돼요. 예: 「' + HERO + '가 라이벌을 이김. 친구는 비밀을 숨김. 끝에 정체가 들킴」' : '이 화에 일어날 일 (한두 줄, 대충)', style: 'flex:1;min-height:44px;resize:vertical', oninput: function () { r.t = ta.value; ckSave(); } });
            ta.value = r.t || '';
            var del = h('button', { cls: 'sx-btn', text: '빼기', title: '이 줄을 뺍니다', onclick: function () { P.rows.splice(i, 1); ckSave(); drawRows(); } });
            rowsBox.append(h('div', { cls: 'ck-row' }, h('span', { cls: 'ck-n' }, '웹툰', nIn, '화'), ta, del));
          });
          rowsBox.append(h('button', { cls: 'sx-btn', text: '+ 화 하나 더', onclick: function () { var l = P.rows[P.rows.length - 1]; P.rows.push({ n: l ? l.n + 1 : LAST + 1, t: '' }); ckSave(); drawRows(); } }));
        }
        drawRows();
        top = [h('div', { cls: 'sx-note', style: 'margin-bottom:8px', text: '글콘티를 자세히 안 써도 돼요. 화마다 한두 줄 메모면 충분해요. 메모에 없는 건 Claude가 탓하지 않고 「정할 질문」 하나로 돌려줘요. 적은 메모는 자동 저장돼요.' }),
          h('div', { cls: 'ov-bar' }, qIn), rowsBox];
      } else {
        var fS = h('select', { cls: 'sx-sel' }), tS = h('select', { cls: 'sx-sel' });
        for (var n = 1; n <= LAST; n++) { fS.append(h('option', { value: n, text: '웹툰 ' + n + '화' })); tS.append(h('option', { value: n, text: '웹툰 ' + n + '화' })); }
        fS.value = ckFrom; tS.value = ckTo;
        function fix() { ckFrom = +fS.value; ckTo = +tS.value; if (ckTo < ckFrom) { ckTo = ckFrom; tS.value = ckTo; } if (ckTo - ckFrom > 5) { ckTo = ckFrom + 5; tS.value = ckTo; X.toast('한 번에 6화까지 봅니다'); } drawAuto(); }
        fS.addEventListener('change', fix); tS.addEventListener('change', fix);
        var auto = h('div');
        function drawAuto() {
          var t = h('table', { cls: 'sx-tbl ck-auto' }, h('tr', null, ['화', '별점', HERO + ' 대사', '첫 원고에 ' + HERO, '정리표 보상', '마지막 대사'].map(function (x) { return h('th', { text: x }); })));
          for (var n = ckFrom; n <= ckTo; n++) {
            var s = ckStat(G[n]), x = byN[n], fun = (x && x.fun) || {};
            t.append(h('tr', null,
              h('td', null, X.epLink ? X.epLink('웹툰 ' + n + '화') : '웹툰 ' + n + '화'),
              h('td', { text: rate[n] != null ? String(rate[n]) : '없음' }),
              h('td', { cls: s.choi <= 2 ? 'ck-bad' : '', text: s.choi + '줄 / 전체 ' + s.all }),
              h('td', { cls: s.first ? '' : 'ck-warn', text: s.first ? '나옴' : '안 나옴' }),
              h('td', { text: String(fun.reward || '자료에서 확인 못 함').slice(0, 90) }),
              h('td', { text: (s.last || '자료에서 확인 못 함').slice(0, 70) })));
          }
          auto.replaceChildren(h('div', { style: 'font-size:12.5px;color:var(--ink2);margin:4px 0 6px' }, lb('real', 'AI 없이 셈'), ' 글콘티 줄을 센 것이라 그림과 다를 수 있어요. 빨강 = ' + HERO + ' 대사 2줄 이하, 노랑 = 첫 원고에 ' + HERO + ' 없음.'), h('div', { cls: 'sx-mdt' }, t));
        }
        drawAuto();
        top = LAST ? [h('div', { cls: 'ov-bar' }, '보는 화', fS, '부터', tS, '까지'), h('div', { cls: 'ov-bar' }, qIn), auto] : [emptyNote('글콘티', HOW_GJ)];
      }

      function go() {
        var label, input, rulesTxt = CHK_RULES.map(function (r, i) { return (i + 1) + '. ' + r[0] + ': ' + r[1]; }).join('\n');
        var q = (P.q || '').trim();
        if (ckMode === 'plan') {
          var rows = P.rows.filter(function (r) { return String(r.t || '').trim(); });
          if (!rows.length) { X.toast('한 화라도 메모를 적어 주세요', true); return; }
          var f0 = rows[0].n, ctx = [];
          for (var k = Math.max(1, f0 - 5); k < f0 && k <= LAST; k++) { var pl = plotOf(k); if (pl) ctx.push('웹툰 ' + k + '화: ' + pl); }
          var prevEnd = f0 - 1 >= 1 && f0 - 1 <= LAST ? String(G[f0 - 1] || '').slice(-1500) : '';
          label = '계획 웹툰 ' + rows.map(function (r) { return r.n; }).join('·') + '화';
          input = X.ai.RULES + '\n\n=== 할 일: 짜기 전 구조 점검 ===\n작가가 다음 화들을 짜기 전에 화마다 한두 줄 대충 적은 메모다. 메모가 짧은 건 정상이다. 자세히 쓰라고 요구하지 말고, 메모만 보고 판단할 수 없는 항목은 ⚠️가 아니라 ❓로 두고 「정할 질문」 한 줄만 적어라.\n' +
            '점검 7가지:\n' + rulesTxt + '\n\n' +
            '선택지를 줄 때는 아래 「지금까지의 웹툰」에 나온 인물·능력·설정만 쓴다. 새 능력·새 설정·새 인물을 만들지 않는다. 필요하면 「기존 설정과 충돌: 무엇, 근거」로 밝힌다. 모르는 건 「자료에서 확인 못 함」. 선택지는 모두 (제안)이다.\n' +
            '형식(마크다운, 짧게):\n## 화별 점검\n화마다 「### 웹툰 N화」 아래 표 | 점검 | 결과 | 한 줄 | (결과는 ✅ / ⚠️ 고칠 곳 / ❓ 아직 안 정함). 표 아래 **정할 것 하나**: 질문 한 줄 + 선택지 A·B (제안, 각각 한 줄, 근거 화).\n' +
            '## 아크 표\n| 화 | ' + HERO + '의 한 방 | 이번에 달라지는 것 | 끝 장면·대사 | — 메모에 없는 칸은 「비어 있음」.\n' + (q ? '' : '이 구간의 질문 한 줄을 (제안)으로 하나 적는다.\n') +
            '## 가장 먼저 정할 것 1개\n한두 줄.\n\n' +
            (q ? '=== 이 구간의 질문 (작가) ===\n' + q + '\n\n' : '') +
            '=== 지금까지의 웹툰 (정리표 요약, 글콘티·원고 대조, AI 정리) ===\n' + (ctx.join('\n') || '자료에서 확인 못 함') + '\n\n' +
            knowBlock(f0 - 1) + (prevEnd ? '=== 바로 앞 웹툰 ' + (f0 - 1) + '화 글콘티 끝부분 ===\n' + prevEnd + '\n\n' : '') +
            '=== 작가 메모 ===\n' + rows.map(function (r) { return '웹툰 ' + r.n + '화: ' + String(r.t).trim(); }).join('\n');
        } else {
          var eps = []; for (var n = ckFrom; n <= ckTo; n++) if (G[n]) eps.push(n);
          if (!eps.length) { X.toast('그 화 글콘티를 찾지 못했습니다', true); return; }
          label = '웹툰 ' + ckFrom + (ckTo > ckFrom ? '~' + ckTo : '') + '화';
          var per = Math.floor(60000 / eps.length);
          input = X.ai.RULES + '\n\n=== 할 일: 이미 쓴 화 구조 점검 ===\n아래 웹툰 글콘티를 화마다 7가지로 점검한다. 걸리는 곳은 원고·컷 번호로 짚는다(컷 번호가 없으면 [원고 번호]). 고칠 방법은 「순서만 바꾸기」 → 「줄이기」 → 「새 컷 (제안)」 순으로 쉬운 것부터. 대사를 새로 쓰지 말고, 꼭 필요하면 (제안)으로 한 줄만.\n' +
            '점검 7가지:\n' + rulesTxt + '\n\n' +
            '형식(마크다운, 짧게):\n## 화별 점검\n화마다 「### 웹툰 N화」 아래 표 | 점검 | 결과 | 어디(컷) | 고칠 방법 | (결과 ✅/⚠️). 문제 없으면 짧게.\n## 아크 표\n| 화 | ' + HERO + '의 한 방 | 이번에 달라지는 것 | 끝 장면·대사 |\n## 가장 먼저 고칠 한 곳\n한두 줄.\n\n' +
            (q ? '=== 이 구간의 질문 (작가) ===\n' + q + '\n\n' : '') + knowBlock(ckFrom - 1) +
            eps.map(function (n) { return '=== 웹툰 ' + n + '화 글콘티' + (rate[n] != null ? ' · 별점 ' + rate[n] : '') + ' ===\n' + String(G[n]).slice(0, per); }).join('\n\n');
        }
        var box = h('div', { cls: 'sx-note', text: '점검하는 중… (1~2분)' });
        out.replaceChildren(h('div', { cls: 'ov-card' }, h('div', { cls: 'hd' }, h('b', { style: 'color:var(--ink);font-size:14px', text: label + ' 구조 점검' }), lb('ai', 'AI 의견 · 확정 아님')), box));
        run.disabled = true;
        X.ai.claude(input, { onText: function (x) { X.md(box, x.text); } }).then(function (t) {
          X.md(box, t); CK.runs.unshift({ ts: Date.now(), mode: ckMode, label: label, q: q, memo: ckMode === 'plan' ? P.rows.map(function (r) { return r.n + ': ' + (r.t || ''); }).join('\n') : '', t: t }); CK.runs = CK.runs.slice(0, 40); ckSave(1); drawHist();
        }, function (e) { box.replaceChildren(h('div', { style: 'color:#b03a48', text: X.ai.errText ? X.ai.errText(e) : '부르지 못했습니다' })); }).then(function () { run.disabled = false; });
      }
      var hist = h('div');
      function drawHist() {
        hist.replaceChildren();
        if (!CK.runs.length) return;
        var det = h('details', { style: 'margin-top:14px' }, h('summary', { style: 'cursor:pointer;font-weight:700;font-size:13px', text: '지난 점검 ' + CK.runs.length + '개' }));
        CK.runs.slice(0, 20).forEach(function (r) {
          var b = h('div', { cls: 'ov-card', style: 'margin-top:8px' }, h('div', { cls: 'hd' }, h('b', { style: 'color:var(--ink)', text: r.label }), X.when(r.ts), lb('ai', 'AI 의견')));
          if (r.memo) b.append(h('div', { cls: 'p', style: 'white-space:pre-wrap', text: '그때 메모\n' + r.memo }));
          var m = h('div'); X.md(m, r.t); b.append(m); det.append(b);
        });
        hist.append(det);
      }
      drawHist();
      body.replaceChildren(h('div', { cls: 'ov-bar' }, '무엇을', modeS, run, lb('ai', '결과는 AI 의견 · 확정 아님 · 원고는 안 바뀜'), h('button', { cls: 'sx-btn sm gh', text: '✔ ' + (WK.cutCap ? WK.cutCap + '컷 ' : '') + '짤 때 점검표 열기', title: '작법 사전 → 컷 작법 · 짤 때 점검표 (직접 체크)', onclick: function () { X.go('dict', { tab: 'cut80' }); } })), rulesBox);
      top.forEach(function (x) { body.append(x); });
      body.append(h('div', { style: 'font-size:12.5px;color:var(--ink2);margin:8px 0', text: '「구조 점검」은 Claude를 한 번 부릅니다(Claude 구독 안, 추가 요금 없음).' }), out, hist);
    });
  }

  /* ---------- ⑤ 전체 찾기 ---------- */
  var fq = '', fSrc = { g: 1, o: 1, s: 1, i: 1 }, ORIG = null;
  function orig() {
    if (ORIG) return ORIG;
    if (!ORIGIN) { ORIG = Promise.resolve([]); return ORIG; }
    // 원작 본문: 원작/원작.json {"1": "원작 1화 본문", ...}. 없으면 조용히 건너뛴다.
    ORIG = fetch('../' + encodeURIComponent('원작') + '/' + encodeURIComponent('원작.json'), { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
      return Object.keys(d || {}).sort(function (a, b) { return a - b; }).map(function (k) { return { ep: '원작 ' + k + '화', t: String(d[k] || '') }; });
    }, function () { return []; });
    return ORIG;
  }
  function snip(t, q, max) {
    var out = [], i = -1, from = 0, lq = q.toLowerCase(), lt = t.toLowerCase();
    while ((i = lt.indexOf(lq, from)) >= 0 && out.length < (max || 3)) { out.push(t.slice(Math.max(0, i - 40), i + q.length + 60).replace(/\s+/g, ' ')); from = i + q.length; }
    return out;
  }
  function countIn(t, q) { var n = 0, i = -1, lt = t.toLowerCase(), lq = q.toLowerCase(); while ((i = lt.indexOf(lq, i + 1)) >= 0) n++; return n; }
  function mk(s, q) { var e = X.esc(s), qe = X.esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return e.replace(new RegExp(qe, 'gi'), function (m) { return '<mark>' + m + '</mark>'; }); }
  /* ---------- ⑧ 누가 무엇을 아는가 (인물별 정보 인지 현황표, 0~4단계)
     자료: craft/정보_인지표.json (원고에서 근거를 모아 AI가 정리 · 작가 확인 전). 정보 항목·인물은 자료 파일에서만 읽는다. 칸 = 그 화 시점까지 오른 가장 높은 단계. 근거 없는 칸은 「자료에서 확인 못 함」.
     「모름(0)」은 장면에 모른다는 게 보일 때만. 작가 고침 메모는 kv/knownote {cells:{'정보id|인물':{t,ts}}} — 확정 설정이 아니다. */
  var KJ = function () { return getJ('craft/정보_인지표.json'); };
  var KN = null, knAt = LAST || 1, knWho = '', knCell = null;
  function knKv() { if (KN) return Promise.resolve(KN); return fetch('/api/knownote', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; }).then(function (d) { KN = d || {}; KN.cells = KN.cells || {}; return KN; }); }
  var knT = 0;
  function knSave() { clearTimeout(knT); knT = setTimeout(function () { fetch('/api/knownote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(KN) }).then(function (r) { if (!r.ok) throw 0; X.toast('메모 저장됨'); }).catch(function () { X.toast('저장하지 못했습니다', true); }); }, 700); }
  var KLV = ['모름', '이상함', '의심', '앎', '원리까지'];
  /* N화 시점 상태: {item|who: {lv, first(그 단계에 처음 오른 화), last(마지막 근거), evs[]}} */
  function knState(K, N) {
    var S = {};
    (K.events || []).forEach(function (e) {
      if (e.ep > N) return;
      var k = e.item + '|' + e.who, s = S[k] || (S[k] = { lv: -1, first: null, evs: [], drop: null, sub: {} });
      s.evs.push(e);
      if (e.level > s.lv) { s.lv = e.level; s.first = e.ep; }
      // 이미 안 뒤에 모르는 것처럼 나옴 — 같은 세부 사실(sub)끼리만, 여러 사람을 묶은 「기타 인물」은 빼고
      var sk = e.sub || '', sl = s.sub[sk] == null ? -1 : s.sub[sk];
      if (e.level === 0 && sl >= 3 && e.who !== '기타 인물') s.drop = e;
      if (e.level > sl) s.sub[sk] = e.level;
    });
    return S;
  }
  /* 구조 점검에 넣는 짧은 글 */
  function knText(K, N) {
    var S = knState(K, N), out = [];
    (K.items || []).forEach(function (it) {
      var parts = [];
      (K.chars || []).forEach(function (c) { var s = S[it.id + '|' + c]; if (s && s.lv >= 0) parts.push(c + ' ' + s.lv + '(' + KLV[s.lv] + ', ' + s.first + '화)'); });
      out.push('- ' + it.id + ' ' + it.name + ': ' + (parts.join(' · ') || '근거 없음'));
    });
    return out.join('\n');
  }
  X.knowCtx = function (N) { return KJ().then(function (K) { return knText(K, N); }, function () { return ''; }); };
  function tKnow() {
    return Promise.all([KJ().catch(function () { return null; }), knKv()]).then(function (a) {
      var K = a[0];
      if (!K || !(K.items || []).length) { body.replaceChildren(emptyNote('정보 인지표', HOW_KJ)); return; }
      var S = knState(K, knAt), MAXK = LAST || (K.events || []).reduce(function (m, e) { return Math.max(m, +e.ep || 0); }, 1);
      var chars = (K.chars || []).filter(function (c) { return (K.events || []).some(function (e) { return e.who === c; }); });
      var vis = knWho ? [knWho] : chars;
      var atS = h('select', { cls: 'sx-sel' }); for (var n = 1; n <= MAXK; n++) atS.append(h('option', { value: n, text: '웹툰 ' + n + '화' }));
      atS.value = knAt; atS.addEventListener('change', function () { knAt = +atS.value; tKnow(); });
      var whoS = h('select', { cls: 'sx-sel' }, h('option', { value: '', text: '인물 모두' }), chars.map(function (c) { return h('option', { value: c, text: c }); }));
      whoS.value = knWho; whoS.addEventListener('change', function () { knWho = whoS.value; tKnow(); });
      var legend = h('div', { cls: 'kn-leg' }, KLV.map(function (t, i) { return h('span', { cls: 'kn-c kn-' + i, text: i + ' ' + t }); }), h('span', { cls: 'kn-c kn-x', text: '— 근거 없음' }));
      var t = h('table', { cls: 'sx-tbl kn-t' }, h('tr', null, h('th', { cls: 'kn-h', text: '정보 \\ 인물' }), vis.map(function (c) { return h('th', { text: c }); })));
      var group = '';
      (K.items || []).forEach(function (it) {
        if (it.group && it.group !== group) { group = it.group; t.append(h('tr', { cls: 'kn-g' }, h('td', { colspan: vis.length + 1, text: group }))); }
        var tr = h('tr', null, h('th', { cls: 'kn-h', title: it.desc || '' }, h('b', { text: it.name }), it.desc ? h('small', { text: it.desc }) : null));
        vis.forEach(function (c) {
          var k = it.id + '|' + c, s = S[k], memo = KN.cells[k] && KN.cells[k].t;
          var lv = s && s.lv >= 0 ? s.lv : -1;
          var b = h('button', { cls: 'kn-c ' + (lv >= 0 ? 'kn-' + lv : 'kn-x') + (knCell === k ? ' on' : ''), title: lv >= 0 ? c + ' · ' + KLV[lv] + ' · ' + s.first + '화' : '자료에서 확인 못 함', onclick: function () { knCell = knCell === k ? null : k; tKnow(); } },
            lv >= 0 ? lv + ' · ' + s.first + '화' : '—', (s && s.drop) || memo ? h('i', { text: s && s.drop ? '!' : '✎' }) : null);
          tr.append(h('td', null, b));
        });
        t.append(tr);
      });
      var detail = h('div');
      if (knCell) {
        var p = knCell.split('|'), it0 = (K.items || []).filter(function (x) { return x.id === p[0]; })[0] || { name: p[0] }, s0 = S[knCell];
        var box = h('div', { cls: 'ov-card kn-d' }, h('div', { cls: 'hd' }, h('b', { style: 'color:var(--ink);font-size:14px', text: p[1] + ' — ' + it0.name }), lb('ai', 'AI 정리 · 작가 확인 전'), h('button', { cls: 'sx-btn sm', text: '닫기', onclick: function () { knCell = null; tKnow(); } })));
        if (it0.desc) box.append(h('div', { cls: 'p', style: 'color:var(--ink2)', text: it0.desc }));
        if (!s0) box.append(h('div', { cls: 'sx-note', text: '웹툰 ' + knAt + '화까지 근거가 없습니다 — 자료에서 확인 못 함. 「모름」과 다릅니다(모른다는 장면도 없음).' }));
        else {
          var ol = h('ol', { cls: 'kn-ev' });
          s0.evs.forEach(function (e) {
            ol.append(h('li', null, h('span', { cls: 'kn-c kn-' + e.level, text: e.level + ' ' + KLV[e.level] }), ' ', X.epLink ? X.epLink('웹툰 ' + e.ep + '화') : '웹툰 ' + e.ep + '화', ' · ' + (e.how || ''),
              h('div', { cls: 'q', text: '「' + e.q + '」' }), h('small', { text: e.src + (e.note ? ' · ' + e.note : '') + (e.sure === '추정' ? ' · 추정' : '') })));
          });
          box.append(ol);
          if (s0.drop) box.append(h('div', { cls: 'kn-flag', text: '[검증 필요 — ' + s0.drop.ep + '화에서 이미 안 것을 모르는 것처럼 나옴: 「' + s0.drop.q + '」]' }));
        }
        var ta = h('textarea', { cls: 'sx-ta', placeholder: '작가 고침·메모 (예: 「이 인물은 12화에 직접 봤음」). 확정 설정이 아니라 메모로 저장돼요.', style: 'width:100%;min-height:54px', oninput: function () { KN.cells[knCell] = { t: ta.value, ts: Date.now() }; knSave(); } });
        ta.value = (KN.cells[knCell] && KN.cells[knCell].t) || '';
        box.append(ta);
        detail.append(box);
        setTimeout(function () { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }, 60);
      }
      var flags = (K.flags || []).filter(function (f) { return f.ep <= knAt && (!knWho || f.who === knWho); });
      Object.keys(S).forEach(function (k) { var s = S[k]; if (s.drop && (!knWho || k.split('|')[1] === knWho)) flags.push({ ep: s.drop.ep, who: k.split('|')[1], item: k.split('|')[0], q: s.drop.q, src: s.drop.src, issue: '[검증 필요 — 이미 안 것을 모르는 것처럼 나옴]' }); });
      flags.sort(function (x, y) { return x.ep - y.ep; });
      var fl = h('details', { cls: 'kn-fl' }, h('summary', { text: '검증 필요 ' + flags.length + '곳 (웹툰 ' + knAt + '화까지)' }),
        h('ol', null, flags.map(function (f) { return h('li', null, X.epLink ? X.epLink('웹툰 ' + f.ep + '화') : '웹툰 ' + f.ep + '화', ' · ' + (f.who || '') + ' · ' + (f.item || '') + ' ', h('b', { text: f.issue }), f.q ? h('div', { cls: 'q', text: '「' + f.q + '」 ' + (f.src || '') }) : null); })));
      var solved = (K.solved || []).filter(function (f) { return f.ep <= knAt && (!knWho || f.who === knWho); });
      var sol = solved.length ? h('details', { cls: 'kn-fl' }, h('summary', { text: '앞 화에서 풀린 확인 ' + solved.length + '곳 (합친 표 기준 · 한번 보세요)' }),
        h('ol', null, solved.map(function (f) { return h('li', null, X.epLink ? X.epLink('웹툰 ' + f.ep + '화') : '웹툰 ' + f.ep + '화', ' · ' + (f.who || '') + ' · ' + (f.item || '') + ' ', h('span', { text: f.issue }), h('div', { cls: 'q', style: 'color:#1d6b4f', text: f.solved })); }))) : null;
      var news = (K.news || []).length ? h('details', { cls: 'kn-fl' }, h('summary', { text: '표에 아직 안 넣은 비밀 후보 ' + K.news.length + '개' }), h('ul', null, K.news.map(function (x) { return h('li', null, h('b', { text: x.name }), ' — ' + (x.why || '') + (x.ev ? ' (' + x.ev + ')' : '')); }))) : null;
      body.replaceChildren(
        h('div', { cls: 'ov-bar' }, '몇 화 시점', atS, whoS, lb('ai', 'AI 정리 · 작가 확인 전'), h('button', { cls: 'sx-btn sm gh', text: '구조 점검에서 대조', title: '구조 점검이 이 표와 맞춰 「[검증 필요 — …]」를 짚어 줍니다', onclick: function () { show('chk'); X.navMark({ tab: 'chk' }); } })),
        h('div', { cls: 'sx-note', style: 'margin-bottom:8px', text: (K.note || '') }),
        legend, h('div', { cls: 'sx-scroll kn-wrap' }, t), detail, fl, sol || '', news || '',
        h('details', { cls: 'kn-fl' }, h('summary', { text: '이 표를 쓰는 법 (콘티 3단계)' }), h('ol', null, (K.howto || []).map(function (x) { return h('li', { text: x }); }))));
    });
  }

  function tFind(o) {
    if (o && o.q) fq = o.q;
    var inp = h('input', { cls: 'sx-input', value: fq, placeholder: '찾을 말 (예: 인물 이름, 장소, 물건)', style: 'width:280px;font-size:14px' });
    var res = h('div');
    var go = function () { fq = inp.value.trim(); if (!fq) { res.replaceChildren(); return; } runFind(res); };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    var chips = h('div', { cls: 'id-chips' });
    [['g', '웹툰 글콘티 ' + RANGE + ' 본문'], ORIGIN ? ['o', '원작' + (OLAST ? ' 1~' + OLAST + '화' : '') + ' 원문'] : null, ['s', '설정 정리'], ['i', '생각 보관함']].filter(Boolean).forEach(function (x) { chips.append(h('button', { cls: 'id-chip' + (fSrc[x[0]] ? ' on' : ''), text: x[1], onclick: function (e) { fSrc[x[0]] = !fSrc[x[0]]; e.target.classList.toggle('on', !!fSrc[x[0]]); if (fq) runFind(res); } })); });
    body.replaceChildren(h('div', { cls: 'ov-bar' }, inp, h('button', { cls: 'sx-btn pri', text: '찾기', onclick: go })), h('div', { style: 'margin-bottom:10px' }, chips), res);
    setTimeout(function () { inp.focus(); }, 30);
    if (fq) runFind(res);
  }
  function runFind(res) {
    var q = fq; res.replaceChildren(h('div', { cls: 'sx-note', text: '「' + q + '」 찾는 중…' + (ORIGIN ? ' (원작 원문은 처음 한 번 불러오는 데 몇 초 걸립니다)' : '') }));
    var jobs = [fSrc.g ? GJ() : null, fSrc.o && ORIGIN ? orig() : null, fSrc.s ? SJ() : null, fSrc.i && X.ideas ? X.ideas.ready() : null].map(function (p) { return p ? p.catch(function () { return null; }) : Promise.resolve(null); });
    Promise.all(jobs).then(function (a) {
      if (q !== fq) return;
      res.replaceChildren();
      var total = 0;
      function group(title, items, open) {
        if (!items.length) return;
        var n = items.reduce(function (s, x) { return s + x.c; }, 0); total += n;
        var rb = h('div', { cls: 'rb' }), sec = h('div', { cls: 'ov-res ov-hit' }, h('div', { cls: 'rh', onclick: function () { rb.style.display = rb.style.display === 'none' ? '' : 'none'; } }, h('span', { text: title }), h('span', { cls: 'sx-muted', text: items.length + '곳 · ' + n + '번' })), rb);
        if (!open) rb.style.display = 'none';
        items.forEach(function (x) { rb.append(h('div', { onclick: x.open, html: '<b>' + X.esc(x.where) + '</b> <span style="color:var(--ink3)">(' + x.c + ')</span><br>' + x.sn.map(function (s) { return '…' + mk(s, q) + '…'; }).join('<br>') })); });
        res.append(sec);
      }
      if (a[0]) { var g = []; Object.keys(a[0]).sort(function (x, y) { return x - y; }).forEach(function (n) { var t = String(a[0][n] || ''), c = countIn(t, q); if (c) g.push({ where: '웹툰 ' + n + '화 글콘티', c: c, sn: snip(t, q, 3), open: function () { contiView(+n, t, q); } }); }); group('웹툰 글콘티 본문', g, true); }
      if (a[1]) { var o = []; a[1].forEach(function (e) { var c = countIn(e.t, q); if (c) o.push({ where: e.ep, c: c, sn: snip(e.t, q, 2), open: function () { var m = /(\d+)/.exec(e.ep); if (m && X.openEp) X.openEp('원작 ' + m[1] + '화'); } }); }); group('원작 원문', o, false); }
      if (a[2]) { var s = []; (a[2].rows || []).forEach(function (r) { var t = [r.cat, r.item, ORIGIN ? r.orig : '', r.adapt || r.text, ORIGIN ? r.change : '', r.why].filter(Boolean).join(' · '), c = countIn(t, q); if (c) s.push({ where: r.cat + ' · ' + r.item, c: c, sn: snip(t, q, 2), open: function () { X.go('lib', { sub: 'settings' }); } }); }); group('설정 정리', s, false); }
      if (a[3]) { var it = []; Object.keys(a[3].items || {}).forEach(function (k) { var x = a[3].items[k]; if (x.drop) return; var c = countIn(x.t, q); if (c) it.push({ where: '생각 보관함', c: c, sn: snip(x.t, q, 1), open: function () { X.go('idea'); } }); }); group('생각 보관함', it, true); }
      if (!total) res.append(h('div', { cls: 'sx-empty', text: '「' + q + '」를 찾지 못했습니다' }));
    });
  }
  function contiView(n, t, q) {
    var box = h('div', { cls: 'ov-hit', style: 'white-space:pre-wrap;font-size:13.5px;line-height:1.75;max-height:66vh;overflow:auto' });
    box.innerHTML = mk(t, q);
    var d = X.dlg('웹툰 ' + n + '화 글콘티 · 「' + q + '」', box, [['원고(그림)로 보기', function () { X.openEp && X.openEp('웹툰 ' + n + '화'); }], ['닫기']]);
    d.box.style.width = 'min(900px,96vw)';
    setTimeout(function () { var m = box.querySelector('mark'); if (m) box.scrollTop = m.offsetTop - 80; }, 50);
  }
  // 위쪽 찾기 칸에서도 「전체 회차에서 찾기」로 넘어갈 수 있게
  X.on('search', function (q, add) { if (!q || q.length < 1) return; add('본문 전체', [h('button', { cls: 'fr', onclick: function () { var f = document.getElementById('sx-find'); if (f) f.classList.remove('on'); X.go('grid', { tab: 'find', q: q }); } }, '「' + q + '」 글콘티 본문 · ' + (ORIGIN ? '원작 원문 · ' : '') + '설정 · 생각 보관함 전체에서 찾기 →', h('small', { text: '회차 한눈에 · 전체 찾기' }))]); });

  /* ---------- ⑥ 옆에 펼치기 ---------- */
  var sideTab = 'set', sideQ = '';
  function sidePanel() {
    var p = document.getElementById('ov-side');
    if (p) return p;
    var q = h('input', { cls: 'sx-input', placeholder: '찾기', style: 'flex:1;min-width:0' });
    var seg = h('div', { cls: 'sx-seg' });
    var sb = h('div', { cls: 'sb' });
    [['set', '설정'], ['who', '인물'], ['idea', '생각']].forEach(function (t) { seg.append(h('button', { 'data-t': t[0], text: t[1], onclick: function () { sideTab = t[0]; fill(); } })); });
    q.addEventListener('input', function () { sideQ = q.value.trim(); fill(); });
    p = h('aside', { id: 'ov-side', 'aria-label': '옆에 펼친 자료' }, h('div', { cls: 'sh' }, seg, q, h('button', { cls: 'sx-btn sm', text: '닫기', onclick: toggleSide })), sb);
    document.body.append(p);
    function fill() {
      seg.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-t') === sideTab; b.style.background = on ? 'var(--plum)' : ''; b.style.color = on ? '#fff' : ''; });
      sb.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
      var lq = sideQ.toLowerCase(), hit = function (t) { return !lq || String(t).toLowerCase().indexOf(lq) >= 0; };
      if (sideTab === 'set') SJ().then(function (S) {
        var rows = (S.rows || []).filter(function (r) { return hit([r.cat, r.item, r.adapt || r.text, ORIGIN ? r.orig : ''].join(' ')); });
        sb.replaceChildren(h('div', { style: 'font-size:11.5px;color:var(--ink3);margin-bottom:6px', text: '설정 정리 · ' + (ORIGIN ? '각색(웹툰) 기준 ' : '') + rows.length + '개' }));
        rows.slice(0, 120).forEach(function (r) { sb.append(h('div', { cls: 'it' }, h('b', { text: r.item }), h('small', { text: (r.cat || '') + (ORIGIN && r.change ? ' · ' + r.change : '') + (r.status ? ' · ' + r.status : '') }), h('div', { text: r.adapt || r.text || (ORIGIN ? r.orig : '') || '' }))); });
      }, function () { sb.replaceChildren(h('div', { cls: 'sx-note', text: '아직 설정 정리 자료가 없어요 (craft/설정_정리.json)' })); });
      if (sideTab === 'who') CJ().catch(function () { return {}; }).then(function (C) {
        if (!(C.roster || []).length) { sb.replaceChildren(h('div', { cls: 'sx-note', text: '아직 인물 자료가 없어요 (chars/인물분석.json)' })); return; }
        var rows = (C.roster || []).filter(function (r) { return hit([r.name, (r.aliases || []).join(' '), r.one_line, r.affiliation].join(' ')); });
        sb.replaceChildren(h('div', { style: 'font-size:11.5px;color:var(--ink3);margin-bottom:6px', text: '인물 ' + rows.length + '명 · 한 줄 소개는 AI 정리(작가 미승인)' }));
        rows.forEach(function (r) { sb.append(h('div', { cls: 'it' }, h('b', { text: r.name + ((r.aliases || []).length ? ' (' + r.aliases.join(', ') + ')' : '') }), h('small', { text: [r.grade, r.affiliation, r.web_first ? '첫 등장 ' + r.web_first : ''].filter(Boolean).join(' · ') }), h('div', { text: r.one_line || '' }))); });
      });
      if (sideTab === 'idea') (X.ideas ? X.ideas.ready() : Promise.reject()).then(function (S) {
        var cats = {}; (S.cats || []).forEach(function (c) { cats[c.id] = c; });
        var l = Object.keys(S.items || {}).map(function (k) { return S.items[k]; }).filter(function (x) { return !x.drop && hit(x.t); }).sort(function (a, b) { return (b.up || b.ts) - (a.up || a.ts); });
        sb.replaceChildren(h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px' }, h('span', { style: 'font-size:11.5px;color:var(--ink3)', text: '생각 ' + l.length + '장' }), h('button', { cls: 'sx-btn sm', text: '+ 담기', onclick: function () { X.ideas.capture(); } })));
        l.forEach(function (x) { var c = cats[x.cat] || {}; sb.append(h('div', { cls: 'it', style: 'border-left:4px solid ' + (c.c || 'var(--line2)') }, h('small', { text: c.name || '' }), h('div', { style: 'white-space:pre-wrap', text: x.t }))); });
      }, function () { sb.replaceChildren(h('div', { cls: 'sx-note', text: '생각 보관함을 불러오지 못했습니다' })); });
    }
    p._fill = fill; X.on('ideas', function () { if (document.body.classList.contains('ov-side-on') && sideTab === 'idea') fill(); });
    return p;
  }
  function toggleSide() {
    var p = sidePanel(); var on = !document.body.classList.contains('ov-side-on');
    document.body.classList.toggle('ov-side-on', on); if (on) p._fill();
    try { localStorage.setItem('sx_side', on ? '1' : '0'); } catch (e) { }
    var b = document.getElementById('ov-side-btn'); if (b) b.classList.toggle('pri', on);
  }
  function sideBtn() {
    var top = document.getElementById('sx-top'); if (!top) { setTimeout(sideBtn, 300); return; }
    if (document.getElementById('ov-side-btn')) return;
    var memo = Array.prototype.filter.call(top.querySelectorAll('button'), function (b) { return /메모/.test(b.textContent) && b.classList.contains('sx-ib'); })[0];
    var b = h('button', { id: 'ov-side-btn', cls: 'sx-ib sx-hide-m', title: '어느 화면에서든 오른쪽에 설정·인물·생각 보관함을 띄웁니다 (원고 보면서)', html: X.svg('cmp') + '옆에 펼치기', onclick: toggleSide });
    if (memo) memo.parentNode.insertBefore(b, memo); else top.append(b);
    try { if (localStorage.getItem('sx_side') === '1') toggleSide(); } catch (e) { }
  }
  sideBtn();

  X.register('grid', {
    mount: function (root) { mount(root); },
    show: function (o) { show((o && o.tab) || tab, o); }
  });
  X.tile('grid', function (b) { b.append(h('div', { cls: 'sx-note', text: '인물 점 · 별점 곡선 · 복선 · 관계 · 가상 독자 · 구조 점검' })); });
})();
