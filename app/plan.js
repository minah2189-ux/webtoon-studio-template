/* 스토리 설계판 — 지금까지(웹툰 1~WORK.last화 글콘티)와 다음 설계를 한 캔버스에서
   - 지금까지: 회차 요약·구간·복선 연결은 X.data.s1 (홈페이지 「웹툰 지금까지」와 같은 자료). 고치지 않는다.
     회차마다 「제작 상태」와 「실제 공개 여부」를 따로 표시한다. 공개 여부는 작가가 표시한 것만 「공개」이고, 나머지는 「확인 필요」.
   - 이어짐: 마지막 화 시점 목표 → 다음 설계 출발, 지금까지 심은 복선(미회수 포함), 인물의 마지막 화 상태.
   - 복선 선: 원작·각색 정리표(craft/원작각색_정리표.json)의 화마다 떡밥을 회수 상태별 색으로 긋는다. 미회수·일부 = 심은 화 → 이어짐 칸 카드,
     회수·반복 = 심은 화 → 웹툰 회수 기록에 나온 마지막 화. 선·카드를 누르면 어떤 복선인지 나온다. 요약 연결은 「요약 연결」로 따로 켠다.
     자료가 없거나 원작이 없는 작품이면 복선 선은 0개로 조용히 비운다.
   - 다음 설계: 스토리 설계판(SB) 쪽지를 칸(lane)별 띠로 펼친다. 쪽지를 끌어 옮기면 자리(cx·cy)가 설계판 저장으로 함께 저장된다.
   - 작가가 그은 연결선·회차 상태는 kv/studio 에 저장(저장할 때마다 이전 판이 기록에 남는다).
   - 화면 글은 textContent 로만 넣는다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h, D = X.data || {}, S1 = D.s1 || { sum: {}, chk: {}, ev: [], cn: [], chars: [] };
  var WK = window.WORK || {}, HERO = WK.hero || '주인공', LAST = +WK.last || 0, ORIGIN = WK.origin !== false;
  var RANGE = LAST ? '1~' + LAST + '화' : '(글콘티 없음)';
  var LASTEP = LAST ? LAST + '화' : '마지막 화';
  var LANE_FROM = '지금까지에서 이어지는 것';
  var css = [
    '.pv-wrap{position:relative;height:calc(100vh - 168px);min-height:520px;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--canvas,#f4f3fb)}',
    '.pv-cv{position:absolute;inset:0;overflow:hidden;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;background-image:radial-gradient(circle,var(--line2) 1px,transparent 1px);background-size:24px 24px}',
    '.pv-cv img,.pv-cv svg{-webkit-user-drag:none;user-drag:none}.pv-cv.pan,.pv-cv.pan *{cursor:grabbing!important}.pv-cv.pan .pv-world{will-change:transform}.pv-cv.pan .pv-nd{pointer-events:none;transition:none}',
    '.pv-world{position:absolute;left:0;top:0;transform-origin:0 0}',
    '.pv-svg{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}',
    '.pv-reg{position:absolute;border-radius:22px;border:1.5px dashed var(--line2);background:color-mix(in srgb,var(--panel) 45%,transparent)}',
    '.pv-reg>.t{position:absolute;left:22px;top:-34px;font-size:22px;font-weight:800;letter-spacing:-.02em;color:var(--ink);white-space:nowrap}',
    '.pv-reg>.t small{font-size:13px;font-weight:500;color:var(--mut);margin-left:10px}',
    '.pv-lane{position:absolute;left:0;right:0;height:0;border-top:1px solid var(--line)}',
    '.pv-lane span{position:absolute;left:16px;top:6px;font-size:12.5px;font-weight:700;color:var(--mut);white-space:nowrap}',
    '.pv-lane em{font-style:normal;color:var(--acc);margin-right:6px}',
    '.pv-nd{position:absolute;width:236px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 10px;font-size:12.5px;line-height:1.5;box-shadow:0 2px 6px rgba(30,30,80,.06);cursor:pointer;user-select:none;overflow:hidden}',
    '.pv-nd:hover{border-color:var(--acc)}',
    '.pv-nd.sel{outline:3px solid var(--acc);outline-offset:1px}',
    '.pv-nd.linkfrom{outline:3px dashed #c9a75e;outline-offset:2px}',
    '.pv-nd b{display:block;font-size:13px;line-height:1.35;margin:2px 0}',
    '.pv-nd .k{display:flex;flex-wrap:wrap;gap:4px;align-items:center}',
    '.pv-nd .l{color:var(--ink2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.pv-nd.big{width:300px;border-width:2px;border-color:var(--plum2,#8c80d0)}',
    '.pv-nd.arc{border-left:5px solid var(--plum2,#8c80d0)}',
    '.pv-nd.ep{width:236px;padding:6px 9px;min-height:54px}',
    '.pv-nd.ep .l{-webkit-line-clamp:2}.pv-nd.ep.full .l{display:block;-webkit-line-clamp:unset;overflow:visible;font-size:13px;line-height:1.6}',
    '.pv-nd.ep.ck{box-shadow:inset 0 -3px 0 #e0b25a}',
    '.pv-nd.ep.cn{border-right:4px solid #c9a75e}',
    '.pv-nd.k-orig{border-left:5px solid #7d9bd1}.pv-nd.k-adapt{border-left:5px solid #6bb38f}.pv-nd.k-ai{border-left:5px solid #b08ad6}.pv-nd.k-me{border-left:5px solid #c9a75e}.pv-nd.k-review{border-left:5px solid #d98a8a}',
    '.pv-nd.ch{border-top:4px solid #c9a75e}',
    '.pv-nd.fs{border-top:4px solid #c9a75e}.pv-nd.fs.open{border-top-color:#c26464}',
    '.pv-tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px}',
    '.pv-tb select{font-family:inherit;font-size:12.5px;border:1px solid var(--line2);border-radius:9px;background:var(--panel);color:var(--ink);padding:5px 8px}',
    '.pv-tb label{font-size:12.5px;display:flex;gap:4px;align-items:center}',
    '.pv-zoom{position:absolute;right:12px;bottom:12px;display:flex;gap:4px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:4px;z-index:3}',
    '.pv-zoom span{font-size:12px;min-width:44px;text-align:center}',
    '.pv-mini{position:absolute;left:12px;bottom:12px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:4px;z-index:3;cursor:pointer}',
    '.pv-info{position:absolute;top:10px;right:10px;bottom:62px;width:min(400px,92%);background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(20,20,60,.18);z-index:4;display:none;flex-direction:column}',
    '.pv-info.on{display:flex}',
    '.pv-info .pv-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:800}',
    '.pv-info .pv-bd{padding:10px 12px;overflow:auto;flex:1;font-size:13.5px;line-height:1.7}',
    '.pv-info .pv-bd textarea,.pv-info .pv-bd input[type=text]{width:100%;box-sizing:border-box;font-family:inherit;font-size:13.5px;border:1px solid var(--line2);border-radius:9px;padding:7px 9px;background:var(--panel);color:var(--ink)}',
    '.pv-info .pv-bd select{font-family:inherit;font-size:12.5px;border:1px solid var(--line2);border-radius:8px;padding:4px 6px;background:var(--panel);color:var(--ink)}',
    '.pv-info .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}',
    '.pv-tray{position:absolute;top:10px;left:10px;bottom:62px;width:min(360px,88%);background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(20,20,60,.18);z-index:4;display:none;flex-direction:column}',
    '.pv-tray.on{display:flex}',
    '.pv-tray .pv-bd{overflow:auto;padding:8px 10px;flex:1}',
    '.pv-beat{position:absolute;border-left:1px dashed var(--plum2,#8c80d0);background:color-mix(in srgb,var(--acc) 6%,transparent)}',
    '.pv-beat span{position:absolute;top:6px;left:8px;font-size:12px;font-weight:700;color:var(--acc);white-space:nowrap}',
    '.pv-lbl{font-size:11px;fill:var(--mut)}',
    '.pv-svg .pv-hit{pointer-events:stroke;cursor:pointer}.pv-svg .pv-hit:hover+path{stroke-width:4.5px;opacity:1}',
    '.pv-st{display:inline-block;font-size:10.5px;font-weight:800;padding:0 7px;border-radius:999px;color:#fff;line-height:17px}',
    '.pv-nd.sd{height:84px;box-sizing:border-box;padding:6px 9px;border-left:5px solid var(--sdc,#b03a48)}.pv-nd.sd b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pv-nd.sd .l{-webkit-line-clamp:1}.pv-nd.sd.drop{opacity:.45}',
    '.pv-nd.lg{width:236px;border-top:4px solid #8c80d0}.pv-nd.lg .l{display:block;-webkit-line-clamp:unset}',
    '.pv-sdc{display:inline-flex;gap:3px;align-items:center;font-size:11px;color:var(--mut);margin-left:2px}.pv-sdc i{display:inline-block;width:8px;height:8px;border-radius:50%}',
    '.pv-chip{display:inline-flex;gap:5px;align-items:center;font-size:12px;border:1px solid var(--line2);border-radius:999px;padding:3px 9px;background:var(--panel);color:var(--ink2);cursor:pointer;font-family:inherit}.pv-chip.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,var(--panel));color:var(--ink);font-weight:700}.pv-chip i{width:16px;height:3px;border-radius:2px;display:inline-block}',
    '.pv-seedli{display:flex;gap:6px;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--line);cursor:pointer;font-size:13px;line-height:1.5}.pv-seedli:hover{background:color-mix(in srgb,var(--acc) 6%,transparent)}',
    '@media (max-width:760px){.pv-wrap{height:calc(100vh - 210px)}}'
  ].join('\n');
  document.head.append(h('style', { text: css }));

  /* ---------- 자료 ---------- */
  var PROD = ['글콘티', '그림콘티', '작화 중', '완성', '확인 필요'];
  var PUB = ['공개', '공개 예정', '미공개', '확인 필요'];
  var studio = null;   // kv/studio {epst:{n:{prod,pub,ts,note}}, links:[{id,a,b,t,ts}], epHist:[]}
  function epst(n) { var e = studio && studio.epst && studio.epst[n]; return { prod: (e && e.prod) || '글콘티', pub: (e && e.pub) || '확인 필요', note: (e && e.note) || '' }; }
  function setEp(n, ch, why) {
    studio.epst = studio.epst || {};
    var cur = epst(n), nx = Object.assign({}, cur, ch, { ts: Date.now() });
    studio.epst[n] = nx;
    studio.epHist = (studio.epHist || []).concat([{ n: n, from: cur, to: { prod: nx.prod, pub: nx.pub }, ts: Date.now(), who: '작가', note: why || '' }]).slice(-500);
    X.store.save('studio');
  }
  function pubTag(p) { return p === '공개' ? X.tag('pub', '공개') : p === '공개 예정' ? X.tag('can', '공개 예정') : p === '미공개' ? X.tag('wip', '미공개') : X.tag('dis', '공개 확인 필요'); }
  var epRange = function (s) { var m = /(\d+)(?:~(\d+))?화/.exec(s) || [0, 0, 0]; return [+m[1], +(m[2] || m[1])]; };
  var firstEp = function (s) { return +((/(\d+)/.exec(s) || [0, 0])[1]); };
  var cut = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; };

  /* ---------- 복선(정리표 떡밥) ---------- */
  var ST_C = { '미회수': '#b03a48', '일부': '#c0703f', '회수': '#2f8f6f', '반복': '#7a7f99' };
  var ST_T = { '미회수': '안 거둔 것', '일부': '일부만 거둔 것', '회수': '거둔 것', '반복': '반복되는 것' };
  var SEEDS = null, SEEDK = {}, EPG = { seeds: {} }, HL = '';
  var SDF = { '미회수': 1 };
  try { var _f = JSON.parse(localStorage.getItem('sx_plan_sd') || 'null'); if (_f && typeof _f === 'object') SDF = _f; } catch (e) { }
  // 웹툰 회수 기록에서 웹툰 화 번호만 뽑는다(원작 N화·「1~N화」 같은 범위는 뺌)
  function epsIn(w) { w = String(w || '').replace(/원작\s*\d+(~\d+)?화/g, '').replace(/\d+\s*~\s*\d+화/g, ''); var out = []; (w.match(/\d{1,3}(?=화)/g) || []).forEach(function (x) { x = +x; if (x >= 1 && (!LAST || x <= LAST) && out.indexOf(x) < 0) out.push(x); }); return out.sort(function (a, b) { return a - b; }); }
  function loadSeeds() {
    if (!ORIGIN) { SEEDS = []; return Promise.resolve(); }
    var a = fetch('../craft/' + encodeURIComponent('원작각색_정리표.json'), { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
    var b = fetch('/api/epgrid', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; });
    return Promise.all([a, b]).then(function (x) {
      EPG = x[1] || {}; EPG.seeds = EPG.seeds || {};
      var list = [];
      (((x[0] || {}).w || {}).eps || []).forEach(function (e) { (e.hwa || []).forEach(function (hw) { (hw.seeds || []).forEach(function (sd) {
        var m = epsIn((sd.pay || {}).w), later = m.filter(function (k) { return k > hw.n; });
        var o = { key: hw.n + '-' + sd.no, n: hw.n, s: sd, st: sd.st || '미회수', eps: m, to: later.length ? later[later.length - 1] : 0 };
        list.push(o); SEEDK[o.key] = o;
      }); }); });
      list.sort(function (p, q) { return p.n - q.n || p.s.no - q.s.no; });
      SEEDS = list;
    }, function () { SEEDS = []; });
  }
  function seedMark(o) { return (EPG.seeds[o.key] || {}).m || ''; }
  function seedsAt(n) { return (SEEDS || []).filter(function (o) { return o.n === n; }); }
  function brSeeds() { return (SEEDS || []).filter(function (o) { return (o.st === '미회수' || o.st === '일부') && SDF[o.st]; }); }
  function brBottom() { return 70 + 44 + 170 + brSeeds().length * 94 + (cnT && cnT.checked ? (S1.cn || []).length * 112 + 40 : 0) + 60; }
  function stPill(st) { return h('span', { cls: 'pv-st', style: 'background:' + (ST_C[st] || '#7a7f99'), text: st }); }

  /* ---------- 자리 ---------- */
  var AW = 252, AX = 90, TOP = 70;
  var nArc = (S1.ev || []).length || 14;
  var S1W = AX * 2 + nArc * AW;
  var B0 = S1W + 260, BW = 3 * 270 + 120;
  var S20 = B0 + BW + 260;
  var S2W = 2800, S2H = 1400, S1H = 1300;
  (S1.ev || []).forEach(function (ev) { var m = /(\d+)(?:~(\d+))?화/.exec(ev[0]) || [0, 0, 0]; S1H = Math.max(S1H, 520 + (+(m[2] || m[1]) - m[1] + 1) * 80 + 60); });
  S1H = Math.max(S1H, 70 + 44 + 10 * 112 + 40);
  var S1H0 = S1H, EPFULL = true;
  try { EPFULL = localStorage.getItem('sx_plan_full') !== '0'; } catch (e) { }

  /* ---------- 뼈대 ---------- */
  var root, cv, world, svg, beatsBox, info, tray, zv, miniEl, saveEl, seaSeg, boardSel, cnT, lkT, beatSel, sdBar, svgTop;
  var Z = 0.5, PX = 20, PY = 50;
  var cards = {};   // key → {el, kind, data}
  var SEL = '', LINKFROM = '';
  function build(el) {
    root = el;
    var hdr = h('div', { cls: 'sx-ph' }, h('h1', { text: '스토리 설계판' }), h('span', { cls: 'sx-sub', text: '지금까지(웹툰 ' + RANGE + ' 글콘티) → 다음 설계를 한 캔버스에서 · 작업 중 · 확정 아님' }));
    seaSeg = h('div', { cls: 'sx-seg' });
    [['s1', '지금까지'], ['br', '이어짐'], ['s2', '다음 설계'], ['all', '전체']].forEach(function (x) { seaSeg.append(h('button', { 'data-r': x[0], text: x[1], onclick: function () { focusRegion(x[0]); } })); });
    boardSel = h('select', { title: '다음 설계 영역에 펼칠 설계판', onchange: function () { if (window.SB && window.SB.boards[boardSel.value]) { window.SB.cur = boardSel.value; window.sbChanged(); } } });
    cnT = h('input', { type: 'checkbox', checked: false, onchange: drawAll });
    lkT = h('input', { type: 'checkbox', checked: true, onchange: drawLinks });
    beatSel = h('select', { title: '구조 이론을 겹쳐 봅니다', onchange: drawBeats }, [['', '구조 겹쳐보기 없음'], ['kj', '기승전결'], ['3', '3막 구조'], ['stc', '세이브 더 캣 15비트'], ['circle', '스토리 서클(8단계)'], ['mckee', '맥키 가치 전환']].map(function (x) { return h('option', { value: x[0], text: x[1] }); }));
    saveEl = h('span', { cls: 'sx-muted', style: 'font-size:12px' });
    var tb = h('div', { cls: 'pv-tb' }, seaSeg, h('span', { cls: 'sx-muted', style: 'font-size:12px;margin-left:4px', text: '다음 설계 판' }), boardSel,
      h('label', { title: '회차 카드에 글콘티 요약을 끝까지 보여 줍니다. 끄면 두 줄만' }, h('input', { type: 'checkbox', checked: EPFULL, onchange: function (e) { EPFULL = e.target.checked; try { localStorage.setItem('sx_plan_full', EPFULL ? '1' : '0'); } catch (x) { } drawAll(); } }), '회차 요약 전부'),
      sdBar = h('span', { style: 'display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap' }), h('label', { title: '「웹툰 지금까지」 표의 앞뒤 연결 요약' }, cnT, '요약 연결'), h('label', null, lkT, '내가 그은 연결'), beatSel,
      h('button', { cls: 'sx-btn sm', text: '＋ 카드', title: '다음 설계 판에 새 카드(작가 메모)', onclick: newCard }),
      h('button', { cls: 'sx-btn sm', text: '과거 분석 꺼내기', title: '예전 분석표의 줄을 캔버스에 놓습니다', onclick: function () { tray.classList.toggle('on'); if (tray.classList.contains('on')) drawTray(); } }),
      h('button', { cls: 'sx-btn sm gh', text: '회차 상태 한꺼번에', title: '지금까지 회차의 제작 상태·공개 여부를 범위로 정합니다', onclick: bulkDlg }),
      h('button', { cls: 'sx-btn sm gh', text: '목록 보기(기존 설계판)', onclick: function () { X.go('plan-list'); } }), saveEl);
    cv = h('div', { cls: 'pv-cv' });
    world = h('div', { cls: 'pv-world' });
    beatsBox = h('div');
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'pv-svg'); svg.setAttribute('width', '1'); svg.setAttribute('height', '1');
    world.append(beatsBox, svg);
    cv.append(world);
    info = h('div', { cls: 'pv-info' });
    tray = h('div', { cls: 'pv-tray' });
    zv = h('span', { text: '50%' });
    miniEl = h('div', { cls: 'pv-mini', title: '누르면 그 자리로' });
    var zoom = h('div', { cls: 'pv-zoom' }, h('button', { cls: 'sx-btn sm gh', text: '−', 'aria-label': '작게', onclick: function () { zoomAt(1 / 1.2); } }), zv, h('button', { cls: 'sx-btn sm gh', text: '+', 'aria-label': '크게', onclick: function () { zoomAt(1.2); } }), h('button', { cls: 'sx-btn sm gh', text: '맞춤', onclick: function () { focusRegion(curRegion); } }));
    var wrap = h('div', { cls: 'pv-wrap' }, cv, info, tray, zoom, miniEl);
    el.append(hdr, tb, wrap, h('p', { cls: 'sx-note', style: 'margin-top:8px', text: '빈 곳을 끌면 화면이 움직이고, 휠로 확대·축소합니다. 카드를 누르면 오른쪽에 자세히 · 상태 · 연결이 나옵니다. 다음 설계 카드는 끌어서 옮길 수 있고 자리는 자동 저장됩니다. 지금까지 카드는 글콘티 요약 그대로입니다.' }));
    bindPan(); drawSdBar();
    miniEl.addEventListener('click', function (e) { var r = miniEl.getBoundingClientRect(), s = miniScale(); var wx = (e.clientX - r.left - 4) / s, wy = (e.clientY - r.top - 4) / s; PX = cv.clientWidth / 2 - wx * Z; PY = cv.clientHeight / 2 - wy * Z; apply(); });
  }

  /* ---------- 그리기 ---------- */
  function card(key, x, y, cls, kids, data) {
    var el = h('div', { cls: 'pv-nd ' + (cls || ''), 'data-k': key, style: 'left:' + x + 'px;top:' + y + 'px' }, kids);
    world.append(el);
    cards[key] = { el: el, data: data || {} };
    return el;
  }
  function lane(x0, w, y, n, t) { var l = h('div', { cls: 'pv-lane', style: 'left:' + x0 + 'px;width:' + w + 'px;right:auto;top:' + y + 'px' }, h('span', null, h('em', { text: n }), t)); world.append(l); }
  function region(x, y, w, hh, t, sub) { world.append(h('div', { cls: 'pv-reg', style: 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px' }, h('div', { cls: 't' }, t, h('small', { text: sub || '' })))); }
  function drawSdBar() {
    if (!sdBar) return;
    var cnt = {}; (SEEDS || []).forEach(function (o) { cnt[o.st] = (cnt[o.st] || 0) + 1; });
    sdBar.replaceChildren(h('span', { cls: 'sx-muted', style: 'font-size:12px', text: '복선 선' }));
    ['미회수', '일부', '회수', '반복'].forEach(function (k) {
      sdBar.append(h('button', { cls: 'pv-chip' + (SDF[k] ? ' on' : ''), title: ST_T[k] + ' · 정리표 ' + (cnt[k] || 0) + '개 · 누르면 켜고 끔', onclick: function () { SDF[k] = !SDF[k]; try { localStorage.setItem('sx_plan_sd', JSON.stringify(SDF)); } catch (e) { } drawSdBar(); drawAll(); } }, h('i', { style: 'background:' + ST_C[k] }), k + ' ' + (SEEDS ? cnt[k] || 0 : '…')));
    });
  }
  function drawAll() {
    if (!world) return;
    [].slice.call(world.querySelectorAll('.pv-nd,.pv-lane,.pv-reg')).forEach(function (e) { e.remove(); });
    cards = {}; miniKey = '';
    drawS1(); drawBridge(); drawS2();
    drawLinks(); drawBeats(); apply();
    if (SEL && cards[SEL]) cards[SEL].el.classList.add('sel');
  }
  // 회차 카드 높이: 요약 전부 보기면 실제 글 길이로 재서 겹치지 않게 쌓는다
  function epKids(n) {
    var st = epst(n), sd = seedsAt(n), dots = null;
    if (sd.length) { dots = h('span', { cls: 'pv-sdc', title: '이 화에 심은 복선 (정리표)' }, '복선'); ['미회수', '일부', '회수', '반복'].forEach(function (k) { var c = sd.filter(function (o) { return o.st === k; }).length; if (c) dots.append(h('i', { style: 'background:' + ST_C[k] }), String(c)); }); }
    return [h('div', { cls: 'k' }, h('b', { style: 'display:inline;margin:0', text: n + '화' }), h('span', { cls: 'sx-chip', text: st.prod }), pubTag(st.pub), dots), h('div', { cls: 'l', text: (S1.sum || {})[n] || '' })];
  }
  function epLayout() {
    var Y = {}, bottom = 0, meas = null;
    if (EPFULL) { meas = h('div', { style: 'position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none' }); document.body.append(meas); }
    (S1.ev || []).forEach(function (ev) {
      var r = epRange(ev[0]), y = 520;
      for (var n = r[0]; n <= r[1]; n++) {
        Y[n] = y;
        var hh = 70;
        if (meas) { var el = h('div', { cls: 'pv-nd ep full', style: 'position:relative' }, epKids(n)); meas.append(el); hh = el.offsetHeight || 190; }
        y += hh + 10;
      }
      bottom = Math.max(bottom, y);
    });
    if (meas) meas.remove();
    S1H = Math.max(S1H0, bottom + 60, brBottom());
    return Y;
  }
  function drawS1() {
    var EY = epLayout();
    region(20, 0, S1W, S1H, '지금까지', '웹툰 ' + RANGE + ' 글콘티 · 회차마다 제작 상태와 공개 여부 따로');
    lane(20, S1W, TOP - 10, '①', '지금까지 흐름');
    lane(20, S1W, 300, '②', '구간 — 사건 순서 ' + (S1.ev || []).length + '개');
    lane(20, S1W, 500, '③', '회차 (누르면 전문 · 상태)');
    var topText = S1.top || (LAST ? '웹툰 ' + RANGE + '의 큰 흐름. (글콘티 기준 · 공개 여부는 회차별)' : '아직 글콘티가 없습니다. 글콘티를 넣으면 회차 카드가 여기 깔립니다.');
    card('s1top', AX, TOP + 20, 'big', [h('div', { cls: 'k' }, X.srcChip('웹툰 ' + RANGE + ' 글콘티')), h('b', { text: '지금까지 — 웹툰 ' + RANGE }), h('div', { cls: 'l', text: topText })], { type: 'note', title: '지금까지 — 웹툰 ' + RANGE, text: '근거: 글콘티 ' + RANGE + ' 요약' + (S1.upd ? ' (' + S1.upd + ' 홈페이지 반영본)' : '') + '. 회차별 공개 여부는 작가가 표시한 것만 「공개」입니다.' });
    card('s1goal', AX + 4 * AW, TOP + 20, 'big', [h('div', { cls: 'k' }, X.srcChip('웹툰 ' + LASTEP)), h('b', { text: LASTEP + ' 시점 ' + HERO + '의 목표' }), h('div', { cls: 'l', text: S1.goal || '' })], { type: 'note', title: LASTEP + ' 시점 ' + HERO + '의 목표', text: S1.goal || '' });
    card('s1end', AX + 8 * AW, TOP + 20, '', [h('div', { cls: 'k' }, X.tag('dis', '작가 확인 필요')), h('b', { text: LASTEP + '가 이번 시즌 마지막 화인가' }), h('div', { cls: 'l', text: (S1.chk || {})[String(LAST)] || '' })], { type: 'note', title: LASTEP + '가 이번 시즌 마지막 화인가', text: (S1.chk || {})[String(LAST)] || '' });
    (S1.ev || []).forEach(function (ev, i) {
      var r = epRange(ev[0]);
      card('s1a' + i, AX + i * AW, 320, 'arc', [h('div', { cls: 'k' }, X.srcChip('웹툰 ' + ev[0])), h('b', { text: ev[1] }), h('div', { cls: 'l', text: ev[2] })], { type: 'arc', i: i, range: ev[0], title: ev[1], text: ev[2] });
      for (var n = r[0]; n <= r[1]; n++) {
        var ck = (S1.chk || {})[n];
        card('s1e' + n, AX + i * AW, EY[n], 'ep' + (ck ? ' ck' : '') + (EPFULL ? ' full' : ''), epKids(n), { type: 'ep', n: n });
      }
    });
    if (cnT && cnT.checked) (S1.cn || []).forEach(function (c) { [firstEp(c[0]), firstEp(c[1])].forEach(function (n) { var e = cards['s1e' + n]; if (e) e.el.classList.add('cn'); }); });
  }
  function drawBridge() {
    region(B0, 0, BW, S1H, '이어짐', '사건 · 복선 · 인물 변화');
    var cx = [B0 + 40, B0 + 40 + 270, B0 + 40 + 540];
    lane(B0, BW, TOP - 10, '→', '사건 · 복선 · 인물');
    world.append(h('div', { cls: 'sx-muted', style: 'position:absolute;left:' + cx[0] + 'px;top:' + (TOP + 14) + 'px;font-size:13px;font-weight:700', text: '사건: ' + LASTEP + ' 목표 → 다음 설계 출발' }));
    world.append(h('div', { cls: 'sx-muted', style: 'position:absolute;left:' + cx[1] + 'px;top:' + (TOP + 14) + 'px;font-size:13px;font-weight:700', text: '복선: 지금까지 심은 것 → 다음 설계' }));
    world.append(h('div', { cls: 'sx-muted', style: 'position:absolute;left:' + cx[2] + 'px;top:' + (TOP + 14) + 'px;font-size:13px;font-weight:700', text: '인물: ' + LASTEP + ' 시점 → 다음 설계' }));
    card('br-goal', cx[0], TOP + 44, 'big', [h('div', { cls: 'k' }, X.srcChip('웹툰 ' + LASTEP)), h('b', { text: LASTEP + ' 목표' }), h('div', { cls: 'l', text: S1.goal || '' })], { type: 'note', title: LASTEP + ' 시점 목표', text: S1.goal || '' });
    var start = s2Start();
    card('br-start', cx[0], TOP + 250, '', [h('div', { cls: 'k' }, X.tag(start ? (start.st || 'dis') : 'dis')), h('b', { text: '다음 설계 출발 사건' }), h('div', { cls: 'l', text: start ? start.title + ' — ' + cut(start.text, 80) : '다음 설계 판 첫 칸의 첫 카드가 여기 이어집니다. 아직 없습니다.' })], { type: 'note', title: '다음 설계 출발 사건', text: start ? start.title + '\n' + start.text : '다음 설계 판의 첫 칸 첫 카드를 출발 사건으로 봅니다.', target: start ? 'n:' + start.id : '' });
    var cnt = {}; (SEEDS || []).forEach(function (o) { cnt[o.st] = (cnt[o.st] || 0) + 1; });
    var on = ['미회수', '일부', '회수', '반복'].filter(function (k) { return SDF[k]; });
    var lgShort = !ORIGIN ? '원작이 없는 작품이라 정리표 복선 선은 쓰지 않습니다. 직접 그은 연결선은 「내가 그은 연결」로 켜고 끕니다.'
      : !SEEDS ? '정리표를 불러오는 중…'
      : !SEEDS.length ? '복선 자료가 아직 없어요. 원작·각색 정리표(craft/원작각색_정리표.json)를 만들면 여기에 선이 그어집니다.'
      : '빨강 = 안 거둔 것 ' + (cnt['미회수'] || 0) + ' · 주황 = 일부만 ' + (cnt['일부'] || 0) + ' · 초록 = 지금까지 안에서 거둠 ' + (cnt['회수'] || 0) + ' · 회색 = 반복 ' + (cnt['반복'] || 0) + '. 안 거둔 것·일부는 아래 카드로, 거둔 것은 거둔 화로 이어집니다. 선이나 카드를 누르면 어떤 복선인지 나옵니다. 지금 켠 것: ' + (on.join('·') || '없음');
    card('br-lg', cx[1], TOP + 44, 'lg', [h('div', { cls: 'k' }, X.srcChip(ORIGIN ? '원작·각색 정리표 · AI 정리 · 작가 확인 전' : '복선')), h('b', { text: '복선 선 보는 법' }),
      h('div', { cls: 'l', text: lgShort })], { type: 'note', title: '복선 선 보는 법', text: '선 색은 원작·각색 정리표의 「회수 상태」입니다.\n· 빨강 = 미회수(웹툰 ' + RANGE + '에서 아직 안 거둠) → 오른쪽 「이어짐」 칸 카드로 이어짐\n· 주황 = 일부만 거둠 → 이어짐 칸 카드로\n· 초록 = 회수(지금까지 안에서 거둠) → 심은 화에서 거둔 화로\n· 회색 = 반복되는 장치 → 마지막으로 나온 화로\n\n위 도구줄의 「복선 선」 버튼으로 색마다 켜고 끕니다. 선 위에 마우스를 올리면 굵어지고, 누르면 오른쪽에 심은 화·내용·거둔 곳이 나옵니다.\n\n「요약 연결」을 켜면 「웹툰 지금까지」 표의 앞뒤 연결 요약이 보입니다.\n\n정리표는 AI가 글콘티·원고를 대조한 것이라 작가 확인 전입니다. 「회차 한눈에 → 안 거둔 복선」에서 다음 시즌에서 거둠/버림을 표시할 수 있습니다.' });
    var y = TOP + 44 + 170;
    brSeeds().forEach(function (o) {
      var mk = seedMark(o);
      card('br-sd' + o.key, cx[1], y, 'sd' + (mk === 'drop' ? ' drop' : ''), [h('div', { cls: 'k' }, stPill(o.st), h('span', { cls: 'sx-chip', text: '웹툰 ' + o.n + '화에 심음' }), mk === 's2' ? X.tag('can', '다음 시즌에서 거둠') : mk === 'drop' ? X.tag('no', '버림') : null), h('b', { text: o.s.q || '' }), h('div', { cls: 'l', text: o.s.ask ? '→ ' + o.s.ask : (o.s.kind || '') })], { type: 'sd', key: o.key });
      cards['br-sd' + o.key].el.style.setProperty('--sdc', ST_C[o.st]);
      y += 94;
    });
    if (cnT && cnT.checked) {
      y += 30;
      world.append(h('div', { cls: 'sx-muted', style: 'position:absolute;left:' + cx[1] + 'px;top:' + (y - 24) + 'px;font-size:12.5px;font-weight:700', text: '요약 연결 (「웹툰 지금까지」 표)' }));
      (S1.cn || []).forEach(function (c, i) {
        var open = /미회수/.test(c[3] || '');
        card('br-cn' + i, cx[1], y + i * 112, 'fs' + (open ? ' open' : ''), [h('div', { cls: 'k' }, X.srcChip('웹툰 ' + firstEp(c[0]) + '→' + firstEp(c[1]) + '화'), open ? X.tag('wip', '미회수') : X.tag('pub', '이어짐')), h('b', { text: cut(c[0], 40) }), h('div', { cls: 'l', text: c[2] + ' · ' + (c[3] || '') })], { type: 'cn', i: i });
      });
    }
    (S1.chars || []).forEach(function (c, i) {
      card('br-ch' + i, cx[2], TOP + 44 + i * 112, 'ch', [h('div', { cls: 'k' }, X.srcChip('웹툰 ' + LASTEP + ' 시점')), h('b', { text: c[0] }), h('div', { cls: 'l', text: c[2] || c[1] })], { type: 'ch', i: i });
    });
  }
  function s2Start() {
    if (!window.SB) return null;
    var b = window.sbCur(); var l = (b.lanes || [])[0]; if (!l) return null;
    var ns = Object.keys(window.SB.notes).map(function (k) { return window.SB.notes[k]; }).filter(function (n) { return n.b === b.id && n.lane === l.id && !n.del; }).sort(function (a, c) { return (a.ord || 0) - (c.ord || 0); });
    return ns[0] || null;
  }
  var KIND = { orig: '원작 사실', adapt: '각색 설정', ai: 'AI 제안', me: '작가', review: '검토·과거 분석' };
  function drawS2() {
    if (!window.SB) { region(S20, 0, S2W, S2H, '다음 설계', '설계판을 불러오는 중…'); return; }
    var b = window.sbCur();
    boardSel.replaceChildren();
    Object.keys(window.SB.boards).map(function (k) { return window.SB.boards[k]; }).filter(function (x) { return !x.del; }).forEach(function (x) { var o = h('option', { value: x.id, text: x.name }); if (x.id === b.id) o.selected = true; boardSel.append(o); });
    var y = TOP + 40, maxX = 0, PER = 9, CW = 262, CH = 132;
    var laneTops = [];
    (b.lanes || []).forEach(function (l, li) {
      var ns = Object.keys(window.SB.notes).map(function (k) { return window.SB.notes[k]; }).filter(function (n) { return n.b === b.id && n.lane === l.id && !n.del; }).sort(function (a, c) { return (a.ord || 0) - (c.ord || 0); });
      laneTops.push([y, l, ns.length]);
      var rows = Math.max(1, Math.ceil(ns.length / PER));
      ns.forEach(function (n, i) {
        var x = n.cx != null ? n.cx : S20 + 60 + (i % PER) * CW;
        var yy = n.cy != null ? n.cy : y + 30 + Math.floor(i / PER) * CH;
        maxX = Math.max(maxX, x + CW);
        card('n:' + n.id, x, yy, 'k-' + (n.kind || 'me'), [h('div', { cls: 'k' }, X.tag(n.st || 'dis'), h('span', { cls: 'sx-src ' + ({ orig: 'o', adapt: 'w', ai: 'a', review: 'a' }[n.kind] || 'm'), text: KIND[n.kind] || '작가' }), n.ep ? h('span', { cls: 'sx-chip', text: '웹툰 ' + n.ep + '화' }) : null), h('b', { text: n.title || '(제목 없음)' }), h('div', { cls: 'l', text: n.text || '' })], { type: 'sb', id: n.id });
      });
      y += 30 + rows * CH + 40;
    });
    S2W = Math.max(2400, maxX - S20 + 120); S2H = Math.max(S1H, y + 40);
    var cnt = Object.keys(window.SB.notes).filter(function (k) { var n = window.SB.notes[k]; return n.b === b.id && !n.del; }).length;
    region(S20, 0, S2W, S2H, '다음 설계', '설계판 「' + b.name + '」 · 카드 ' + cnt + '장 · 작업 중 · 확정 아님' + (cnt ? '' : ' — 위 「다음 설계 판」에서 다른 판을 고를 수 있습니다'));
    laneTops.forEach(function (t, i) { lane(S20, S2W, t[0], String(i + 1), t[1].name + ' · ' + t[2] + '장'); });
    // 영역 표지는 카드 뒤로
    [].slice.call(world.querySelectorAll('.pv-reg')).forEach(function (r) { world.insertBefore(r, world.firstChild); });
  }
  function center(k, side) {
    var c = cards[k]; if (!c) return null; var e = c.el;
    var x = e.offsetLeft, y = e.offsetTop, w = e.offsetWidth, hh = e.offsetHeight;
    return side === 'r' ? [x + w, y + hh / 2] : side === 'l' ? [x, y + hh / 2] : side === 't' ? [x + w / 2, y] : [x + w / 2, y + hh];
  }
  function path(a, b, color, dash, label, w, hit, tip, op) {
    var A = center(a, 'r'), B = center(b, 'l'); if (!A || !B) return '';
    var d;
    if (Math.abs(cards[a].el.offsetLeft - cards[b].el.offsetLeft) < 5) {
      // 같은 줄(같은 구간)의 위아래 화: 오른쪽으로 둥글게 돌아 잇는다
      B = center(b, 'r'); var bx = Math.max(A[0], B[0]) + Math.min(140, 30 + Math.abs(B[1] - A[1]) / 8);
      d = 'M' + A[0] + ' ' + A[1] + ' C' + bx + ' ' + A[1] + ',' + bx + ' ' + B[1] + ',' + B[0] + ' ' + B[1];
    } else {
      if (B[0] < A[0]) { A = center(a, 'b'); B = center(b, 't'); if (B[1] < A[1]) { A = center(a, 't'); B = center(b, 'b'); } }
      var mx = (A[0] + B[0]) / 2;
      d = Math.abs(B[0] - A[0]) > Math.abs(B[1] - A[1]) ? 'M' + A[0] + ' ' + A[1] + ' C' + mx + ' ' + A[1] + ',' + mx + ' ' + B[1] + ',' + B[0] + ' ' + B[1] : 'M' + A[0] + ' ' + A[1] + ' C' + A[0] + ' ' + (A[1] + B[1]) / 2 + ',' + B[0] + ' ' + (A[1] + B[1]) / 2 + ',' + B[0] + ' ' + B[1];
    }
    var o = hit ? '<path class="pv-hit" data-ln="' + X.esc(hit) + '" d="' + d + '" fill="none" stroke="transparent" stroke-width="14">' + (tip ? '<title>' + X.esc(tip) + '</title>' : '') + '</path>' : '';
    o += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 1.8) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' opacity="' + (op || '.85') + '" marker-end="url(#pvar)"/>';
    if (label) o += '<text class="pv-lbl" x="' + ((A[0] + B[0]) / 2) + '" y="' + ((A[1] + B[1]) / 2 - 6) + '" text-anchor="middle">' + X.esc(label) + '</text>';
    return o;
  }
  function drawLinks() {
    if (!svg) return;
    var o = '<defs><marker id="pvar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="#8c80d0"/></marker></defs>';
    for (var i = 0; i < nArc - 1; i++) o += path('s1a' + i, 's1a' + (i + 1), '#8c80d0', '', '', 1.4);
    o += path('s1top', 's1goal', '#8c80d0', '5 5') + path('s1goal', 's1end', '#8c80d0', '5 5') + path('s1end', 'br-goal', '#8c80d0', '5 5') + path('br-goal', 'br-start', '#c9a75e', '', '다음으로');
    var st = cards['br-start'] && cards['br-start'].data.target; if (st && cards[st]) o += path('br-start', st, '#c9a75e', '6 4', '출발');
    if (cnT && cnT.checked) (S1.cn || []).forEach(function (c, i) {
      var a = 's1e' + firstEp(c[0]), b = 's1e' + firstEp(c[1]), open = /미회수/.test(c[3] || ''), tip = '요약 연결 · ' + c[0] + ' → ' + c[1];
      o += path(a, 'br-cn' + i, open ? '#c26464' : '#c9a75e', open ? '2 5' : '6 4', '', 1.3, 'cn:' + i, tip);
      if (cards[b] && b !== a) o += path(b, 'br-cn' + i, open ? '#c26464' : '#c9a75e', '2 4', '', 1, 'cn:' + i, tip);
    });
    var top = '';
    (SEEDS || []).forEach(function (sd) {
      var hl = HL === sd.key || HL === 'ep:' + sd.n || (HL === 'ep:' + sd.to && (sd.st === '회수' || sd.st === '반복'));
      if (!SDF[sd.st] && !hl) return;
      var a = 's1e' + sd.n, b = (sd.st === '미회수' || sd.st === '일부') ? 'br-sd' + sd.key : (sd.to ? 's1e' + sd.to : '');
      if (!b || !cards[a] || !cards[b]) return;
      var dim = (HL && !hl) || seedMark(sd) === 'drop';
      // 고른 복선 선은 카드 위에 그려서 가려지지 않게
      var put = function (x) { if (hl) top += x; else o += x; };
      put(path(a, b, ST_C[sd.st], sd.st === '회수' ? '' : sd.st === '반복' ? '2 4' : '7 4', '', hl ? 3.4 : 1.6, 'sd:' + sd.key, sd.st + ' · 웹툰 ' + sd.n + '화에 심음' + (b.indexOf('s1e') === 0 ? ' → ' + sd.to + '화' : '') + '\n' + (sd.s.q || '') + '\n(누르면 자세히)', hl ? '1' : dim ? '.22' : '.8'));
    });
    if (lkT && lkT.checked) ((studio && studio.links) || []).forEach(function (l) { if (!l.del) o += path(l.a, l.b, '#6b5fc7', '', l.t || '', 2.2); });
    svg.innerHTML = o;
    if (!svgTop) { svgTop = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svgTop.setAttribute('class', 'pv-svg'); svgTop.setAttribute('width', '1'); svgTop.setAttribute('height', '1'); }
    if (world.lastChild !== svgTop) world.append(svgTop);
    svgTop.innerHTML = top ? '<defs><marker id="pvar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="#8c80d0"/></marker></defs>' + top.replace(/url\(#pvar\)/g, 'url(#pvar2)') : '';
    mini();
  }
  var BEATS = {
    kj: [['기', 0, .25], ['승', .25, .55], ['전', .55, .8], ['결', .8, 1]],
    '3': [['1막 · 설정', 0, .25], ['2막 · 대립', .25, .75], ['3막 · 해결', .75, 1]],
    stc: ['오프닝', '주제 제시', '설정', '기폭제', '고민', '2막 진입', 'B 스토리', '재미와 놀이', '중간점', '다가오는 악당', '절망', '영혼의 밤', '3막 진입', '피날레', '마지막 이미지'].map(function (t, i) { return [t, i / 15, (i + 1) / 15]; }),
    circle: ['안락', '욕구', '낯선 곳', '적응', '획득', '대가', '귀환', '변화'].map(function (t, i) { return [t, i / 8, (i + 1) / 8]; }),
    mckee: [['가치 + (안전)', 0, .3], ['가치 − (위협)', .3, .6], ['가치 −− (부정의 부정)', .6, .85], ['가치 + 반전', .85, 1]]
  };
  function drawBeats() {
    if (!beatsBox) return;
    beatsBox.replaceChildren();
    var b = BEATS[beatSel && beatSel.value]; if (!b) return;
    [[20 + AX, S1W - AX, S1H], [S20 + 40, S2W - 80, S2H]].forEach(function (r) {
      b.forEach(function (x, i) { beatsBox.append(h('div', { cls: 'pv-beat', style: 'left:' + (r[0] + x[1] * r[1]) + 'px;top:0;width:' + ((x[2] - x[1]) * r[1]) + 'px;height:' + r[2] + 'px;' + (i % 2 ? 'background:transparent' : '') }, h('span', { text: x[0] }))); });
    });
  }

  /* ---------- 움직이기 ---------- */
  var curRegion = 'all', cvW = 0, cvH = 0;
  // 끌 때 버벅임 방지: 화면 갱신은 한 프레임에 한 번, 미니맵의 카드는 바뀔 때만 다시 그림
  var rafId = 0;
  function apply() { if (!world || rafId) return; rafId = requestAnimationFrame(function () { rafId = 0; applyNow(); }); }
  function applyNow() { if (!world) return; world.style.transform = 'translate(' + PX + 'px,' + PY + 'px) scale(' + Z + ')'; var zt = Math.round(Z * 100) + '%'; if (zv.textContent !== zt) zv.textContent = zt; mini(); }
  function zoomAt(f, mx, my) {
    if (mx == null) { mx = cv.clientWidth / 2; my = cv.clientHeight / 2; }
    var z0 = Z; Z = Math.max(0.12, Math.min(2, Z * f)); PX = mx - (mx - PX) * Z / z0; PY = my - (my - PY) * Z / z0; apply();
  }
  function focusRegion(r) {
    curRegion = r;
    seaSeg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-r') === r); });
    try { localStorage.setItem('sx_plan_r', r); } catch (e) { }
    var W = cv.clientWidth || 1000, H = cv.clientHeight || 600;
    var box = r === 's1' ? [0, -50, S1W + 40, 1100] : r === 'br' ? [B0 - 40, -50, BW + 80, 1350] : r === 's2' ? [S20 - 20, -50, Math.min(S2W + 40, 3000), 1200] : [0, -50, S20 + S2W + 40, Math.max(S1H, S2H) + 80];
    Z = Math.max(0.12, Math.min(1.1, Math.min(W / box[2], H / box[3])));
    if (r !== 'all') Z = Math.max(Z, 0.42);
    PX = -box[0] * Z + 10; PY = -box[1] * Z + 10; apply();
  }
  function focusCard(k) {
    var c = cards[k]; if (!c) return;
    Z = Math.max(Z, 0.8);
    PX = cv.clientWidth / 2 - (c.el.offsetLeft + c.el.offsetWidth / 2) * Z - (info.classList.contains('on') ? 180 : 0);
    PY = cv.clientHeight / 2 - (c.el.offsetTop + c.el.offsetHeight / 2) * Z; apply();
    select(k); X.flash(c.el);
  }
  function bindPan() {
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var r = cv.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    // 빈 보드에서 끌 때 브라우저가 글자 선택·끌어 놓기(🚫)로 가로채지 않게
    cv.addEventListener('dragstart', function (e) { e.preventDefault(); });
    cv.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('input,textarea,select,[contenteditable="true"],.pv-tools')) return;
      e.preventDefault();
      try { var sl = window.getSelection(); if (sl && !sl.isCollapsed) sl.removeAllRanges(); } catch (er) { }
      var nd = e.target.closest('.pv-nd'); var x0 = e.clientX, y0 = e.clientY, moved = false;
      var ln = !nd && e.target.closest('[data-ln]'); ln = ln ? ln.getAttribute('data-ln') : '';
      cv.setPointerCapture(e.pointerId);
      var key = nd && nd.getAttribute('data-k');
      var dragN = key && key.slice(0, 2) === 'n:' ? window.SB && window.SB.notes[key.slice(2)] : null;
      var l0 = nd ? nd.offsetLeft : 0, t0 = nd ? nd.offsetTop : 0, px = PX, py = PY;
      cvW = cv.clientWidth; cvH = cv.clientHeight;
      if (!nd) cv.classList.add('pan');
      var mv = function (ev) {
        var dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        moved = true;
        if (dragN) { nd.style.left = (l0 + dx / Z) + 'px'; nd.style.top = (t0 + dy / Z) + 'px'; if (!linkRaf) linkRaf = requestAnimationFrame(function () { linkRaf = 0; drawLinks(); }); }
        else { PX = px + dx; PY = py + dy; apply(); }
      };
      var up = function () {
        cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.classList.remove('pan'); cvW = cvH = 0;
        if (!moved) { if (key) clickCard(key); else if (ln) lineClick(ln); else select(''); return; }
        if (dragN) { miniKey = ''; mini(); dragN.cx = Math.round(nd.offsetLeft); dragN.cy = Math.round(nd.offsetTop); skipRedraw = true; window.sbChanged(); saved(); }
      };
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    });
  }
  var skipRedraw = false, linkRaf = 0;
  function saved() { var d = new Date(); saveEl.textContent = '자동 저장됨 ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function miniScale() { return 200 / (S20 + S2W + 40); }
  var miniKey = '', miniView = null;
  function mini() {
    if (!miniEl || !world) return;
    var s = miniScale(), hh = Math.max(S1H, S2H) * s, key = Object.keys(cards).length + ':' + S1W + ':' + S2W + ':' + S2H;
    if (key !== miniKey || !miniView || !miniEl.contains(miniView)) {
      miniKey = key;
      var o = '<svg width="200" height="' + Math.round(hh + 8) + '"><g transform="translate(4,4)">';
      o += '<rect x="0" y="0" width="' + (S1W * s) + '" height="' + (S1H * s) + '" fill="none" stroke="#c9c4ec"/><rect x="' + (B0 * s) + '" y="0" width="' + (BW * s) + '" height="' + (S1H * s) + '" fill="none" stroke="#e3cf98"/><rect x="' + (S20 * s) + '" y="0" width="' + (S2W * s) + '" height="' + (S2H * s) + '" fill="none" stroke="#c9c4ec"/>';
      Object.keys(cards).forEach(function (k) { var e = cards[k].el; o += '<rect x="' + (e.offsetLeft * s) + '" y="' + (e.offsetTop * s) + '" width="' + Math.max(1, e.offsetWidth * s) + '" height="2" fill="#8c80d0" opacity=".6"/>'; });
      o += '<rect class="vw" fill="none" stroke="#6b5fc7" stroke-width="1.5" rx="2"/></g></svg>';
      miniEl.innerHTML = o; miniView = miniEl.querySelector('.vw');
    }
    miniView.setAttribute('x', -PX / Z * s); miniView.setAttribute('y', -PY / Z * s);
    miniView.setAttribute('width', (cvW || cv.clientWidth) / Z * s); miniView.setAttribute('height', (cvH || cv.clientHeight) / Z * s);
  }

  /* ---------- 고르기 · 자세히 ---------- */
  function select(k) {
    if (SEL && cards[SEL]) cards[SEL].el.classList.remove('sel');
    SEL = k;
    if (HL && (!k || (k !== 'br-sd' + HL && k !== 's1e' + HL.slice(3)))) { HL = ''; drawLinks(); }
    if (!k) { info.classList.remove('on'); return; }
    if (cards[k]) cards[k].el.classList.add('sel');
  }
  function lineClick(id) {
    if (id.indexOf('cn:') === 0) { var k = 'br-cn' + id.slice(3); if (cards[k]) { select(k); showInfo(k); } return; }
    if (id.indexOf('sd:') === 0) seedInfo(id.slice(3));
  }
  function clickCard(k) {
    if (LINKFROM) {
      var from = LINKFROM; LINKFROM = '';
      if (cards[from]) cards[from].el.classList.remove('linkfrom');
      if (from !== k) {
        // prompt() 는 홈페이지 틀 안에서 막힐 수 있어 화면 안 창으로
        var inp = h('input', { cls: 'sx-input', style: 'width:100%;box-sizing:border-box', placeholder: '비워도 됩니다. 예: 복선 → 회수, 원인 → 결과' });
        var add = function () { studio.links = (studio.links || []).concat([{ id: X.rid('k'), a: from, b: k, t: inp.value.trim().slice(0, 40), ts: Date.now() }]); X.store.save('studio'); drawLinks(); X.toast('연결했습니다'); saved(); };
        var dd = X.dlg('연결 이름', inp, [['취소'], ['연결', add, 1]]);
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { add(); dd.close(); } });
        setTimeout(function () { inp.focus(); }, 30);
      }
      select(k); showInfo(k); return;
    }
    select(k); showInfo(k);
  }
  function infoShell(title, body) {
    info.replaceChildren(h('div', { cls: 'pv-hd' }, h('span', { text: title }), h('button', { cls: 'sx-more', text: '닫기 ✕', onclick: function () { select(''); } })), h('div', { cls: 'pv-bd' }, body));
    info.classList.add('on');
  }
  function linkRow(k) {
    var ls = ((studio && studio.links) || []).filter(function (l) { return !l.del && (l.a === k || l.b === k); });
    var box = h('div');
    box.append(h('div', { cls: 'row' }, h('button', { cls: 'sx-btn sm', text: '다른 카드와 잇기', onclick: function () { LINKFROM = k; cards[k].el.classList.add('linkfrom'); X.toast('이을 카드를 누르세요 (지금까지 · 이어짐 · 다음 설계 어디든)'); } })));
    ls.forEach(function (l) {
      var other = l.a === k ? l.b : l.a, oc = cards[other];
      box.append(h('div', { cls: 'sx-li' }, h('div', null, h('div', { cls: 't', text: (l.a === k ? '→ ' : '← ') + (oc ? cardName(other) : '(없어진 카드)') + (l.t ? ' · ' + l.t : '') }),
        h('div', { cls: 'row' }, oc ? h('button', { cls: 'sx-btn sm gh', text: '가기', onclick: function () { focusCard(other); showInfo(other); } }) : null,
          h('button', { cls: 'sx-btn sm gh', text: '연결 지우기', onclick: function () { l.del = Date.now(); X.store.save('studio'); drawLinks(); showInfo(k); } })))));
    });
    return box;
  }
  function cardName(k) {
    var d = (cards[k] || {}).data || {};
    if (d.type === 'ep') return '웹툰 ' + d.n + '화';
    if (d.type === 'arc') return d.range + ' ' + d.title;
    if (d.type === 'sb') { var n = window.SB && window.SB.notes[d.id]; return n ? n.title : '카드'; }
    if (d.type === 'cn') return '복선 ' + (S1.cn[d.i] || [''])[0];
    if (d.type === 'sd') { var so = SEEDK[d.key]; return so ? '복선 ' + so.n + '화 · ' + cut(so.s.q, 30) : '복선'; }
    if (d.type === 'ch') return (S1.chars[d.i] || [''])[0];
    return d.title || k;
  }
  function meetBtn(topic, ctx) {
    return h('button', { cls: 'sx-btn sm', text: '이 카드로 회의', title: 'Claude가 바로 답하고, 원하면 깊이 회의도 부릅니다', onclick: function () {
      if (!window.LIVE) { X.toast('공동 작가실이 아직 준비되지 않았습니다', true); return; }
      window.LIVE.start(topic, { quick: true, deep: false, kind: 'plan', ctx: ctx }).catch(function () { X.toast('회의를 만들지 못했습니다', true); });
    } });
  }
  function showInfo(k) {
    var d = (cards[k] || {}).data || {};
    if (d.type === 'ep') { if (HL !== 'ep:' + d.n && seedsAt(d.n).length) { HL = 'ep:' + d.n; drawLinks(); } return epInfo(d.n, k); }
    if (d.type === 'sb') return noteInfo(d.id, k);
    if (d.type === 'sd') return seedInfo(d.key);
    if (d.type === 'arc') {
      var r = epRange(d.range), eps = h('div', { cls: 'sx-chips' });
      for (var n = r[0]; n <= r[1]; n++) (function (n) { eps.append(h('button', { cls: 'sx-chip', style: 'cursor:pointer', text: n + '화', onclick: function () { focusCard('s1e' + n); showInfo('s1e' + n); } })); })(n);
      return infoShell(d.range + ' · ' + d.title, [h('div', { cls: 'row' }, X.srcChip('웹툰 ' + d.range + ' 글콘티')), h('p', { text: d.text }), h('div', { cls: 'sx-sec', text: '회차' }), eps, h('div', { cls: 'sx-sec', text: '연결' }), linkRow(k), h('div', { cls: 'row' }, meetBtn('[설계판] 지금까지 구간 「' + d.range + ' ' + d.title + '」\n' + d.text + '\n\n이 구간에서 다음 설계로 이어 쓸 것과 보완할 것을 짚어 줘.', 'arc:' + d.range))]);
    }
    if (d.type === 'cn') {
      var c = S1.cn[d.i];
      return infoShell('복선 · 이어짐', [h('div', { cls: 'row' }, X.srcChip('웹툰 ' + firstEp(c[0]) + '화'), h('span', { text: '→' }), X.srcChip('웹툰 ' + firstEp(c[1]) + '화')), h('p', null, h('b', { text: c[0] })), h('p', { text: '→ ' + c[1] }), h('p', { text: c[2] }), h('p', { cls: 'sx-note', text: '판정: ' + (c[3] || '') }),
        h('div', { cls: 'row' }, h('button', { cls: 'sx-btn sm gh', text: firstEp(c[0]) + '화 보기', onclick: function () { focusCard('s1e' + firstEp(c[0])); } }), h('button', { cls: 'sx-btn sm gh', text: firstEp(c[1]) + '화 보기', onclick: function () { focusCard('s1e' + firstEp(c[1])); } }),
          h('button', { cls: 'sx-btn sm', text: '다음 설계 판에 회수 카드 만들기', onclick: function () { X.board.add({ title: '[복선 회수] ' + cut(c[0], 50), text: c[0] + '\n→ ' + c[1] + '\n' + c[2] + '\n판정: ' + (c[3] || ''), src: '웹툰 ' + firstEp(c[0]) + '→' + firstEp(c[1]) + '화 복선', kind: 'adapt', lane: LANE_FROM, st: 'dis' }); } })),
        h('div', { cls: 'sx-sec', text: '연결' }), linkRow(k)]);
    }
    if (d.type === 'ch') {
      var ch = S1.chars[d.i];
      return infoShell(ch[0] + ' · 지금까지에서 다음 설계로', [h('div', { cls: 'row' }, X.srcChip('웹툰 ' + RANGE + ' 글콘티')), h('div', { cls: 'sx-sec', text: '지금까지' }), h('p', { text: ch[1] }), h('div', { cls: 'sx-sec', text: LASTEP + ' 시점' }), h('p', { text: ch[2] }),
        h('div', { cls: 'row' }, h('button', { cls: 'sx-btn sm', text: '캐릭터 서사에서 보기', onclick: function () { X.go('char', { name: ch[0] }); } }),
          h('button', { cls: 'sx-btn sm gh', text: '다음 설계 판에 인물 변화 카드', onclick: function () { X.board.add({ title: '[인물 변화] ' + ch[0] + ' — ' + LASTEP + ' 이후', text: LASTEP + ' 시점: ' + ch[2] + '\n\n다음에 바뀔 것: (작가 메모)', src: '웹툰 ' + LASTEP + ' 시점 인물 상태', kind: 'me', lane: LANE_FROM, st: 'dis' }); } })),
        h('div', { cls: 'sx-sec', text: '연결' }), linkRow(k)]);
    }
    infoShell(d.title || '카드', [h('p', { style: 'white-space:pre-wrap', text: d.text || '' }), d.target ? h('button', { cls: 'sx-btn sm', text: '그 카드로 가기', onclick: function () { focusCard(d.target); showInfo(d.target); } }) : null, h('div', { cls: 'sx-sec', text: '연결' }), linkRow(k)]);
  }
  function seedInfo(key) {
    var o = SEEDK[key]; if (!o) return;
    var s = o.s, pay = s.pay || {}, rec = EPG.seeds[key] || {}, bk = 'br-sd' + key;
    select(cards[bk] ? bk : ''); HL = key; drawLinks();
    var eps = h('div', { cls: 'row' }, h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: '나온 화' }), h('button', { cls: 'sx-chip', style: 'cursor:pointer;font-weight:800', text: o.n + '화 (심음)', onclick: function () { focusCard('s1e' + o.n); seedInfo(key); } }));
    o.eps.filter(function (n) { return n !== o.n; }).forEach(function (n) { eps.append(h('button', { cls: 'sx-chip', style: 'cursor:pointer', text: n + '화', onclick: function () { focusCard('s1e' + n); seedInfo(key); } })); });
    infoShell('복선 · 웹툰 ' + o.n + '화에 심음', [
      h('div', { cls: 'row' }, stPill(o.st), h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: ST_T[o.st] || '' }), s.kind ? h('span', { cls: 'sx-chip', text: s.kind }) : null),
      h('p', { style: 'margin:6px 0' }, h('b', { text: s.q || '' })),
      s.ask ? h('p', { style: 'margin:0 0 6px', text: '독자가 궁금한 것 · ' + s.ask }) : null,
      eps,
      h('div', { cls: 'sx-sec', text: '웹툰에서 거둔 곳' }), h('p', { style: 'white-space:pre-wrap;margin:0', text: pay.w || '자료에서 확인 못 함' }),
      pay.o && ORIGIN ? [h('div', { cls: 'sx-sec', text: '원작에서는' }), h('p', { style: 'white-space:pre-wrap;margin:0', text: pay.o })] : null,
      s.s2 ? [h('div', { cls: 'sx-sec', text: '다음 시즌' }), h('p', { style: 'margin:0', text: s.s2 })] : null,
      s.note ? h('div', { cls: 'sx-note', text: '메모 · ' + s.note }) : null,
      rec.m || rec.memo ? h('div', { cls: 'sx-ref' }, h('div', { cls: 'h' }, X.tag('dis', '작가 표시')), h('div', { cls: 'c', text: (rec.m === 's2' ? '다음 시즌에서 거둠' : rec.m === 'drop' ? '버림' : '') + (rec.memo ? (rec.m ? ' · ' : '') + rec.memo : '') })) : null,
      h('div', { cls: 'sx-note', text: '출처: 원작·각색 정리표(AI가 글콘티·원고 대조 · 작가 확인 전). 확정 설정이 아닙니다.' }),
      h('div', { cls: 'row' },
        o.to && o.st !== '미회수' && o.st !== '일부' ? h('button', { cls: 'sx-btn sm gh', text: o.to + '화(거둔 화) 보기', onclick: function () { focusCard('s1e' + o.to); seedInfo(key); } }) : null,
        o.st !== '회수' ? h('button', { cls: 'sx-btn sm', text: '다음 설계 판에 회수 카드 만들기', onclick: function () { X.board.add({ title: '[복선 회수] ' + cut(s.q, 50), text: s.q + (s.ask ? '\n→ ' + s.ask : '') + '\n웹툰: ' + (pay.w || '') + (s.s2 ? '\n다음 시즌: ' + s.s2 : ''), src: '웹툰 ' + o.n + '화 복선 · 정리표', kind: 'adapt', lane: LANE_FROM, st: 'dis' }); } }) : null,
        h('button', { cls: 'sx-btn sm gh', text: '다음 시즌에서 거둠/버림 표시하러', title: '회차 한눈에 → 안 거둔 복선', onclick: function () { X.go('grid', { tab: 'seed' }); } }),
        X.ideas ? h('button', { cls: 'sx-btn sm gh', text: '생각 보관함에', onclick: function () { X.ideas.capture('[복선 · 웹툰 ' + o.n + '화] ' + s.q + (s.ask ? '\n→ ' + s.ask : '') + '\n'); } }) : null)]);
  }
  function seedList(arr) {
    return arr.map(function (o) { return h('div', { cls: 'pv-seedli', onclick: function () { seedInfo(o.key); } }, stPill(o.st), h('span', { text: cut(o.s.q, 70) })); });
  }
  function epInfo(n, k) {
    var st = epst(n), sum = (S1.sum || {})[n] || '', ck = (S1.chk || {})[n];
    var prod = h('select', null, PROD.map(function (x) { return h('option', { value: x, text: x }); })); prod.value = st.prod;
    var pub = h('select', null, PUB.map(function (x) { return h('option', { value: x, text: x }); })); pub.value = st.pub;
    var save = function () { setEp(n, { prod: prod.value, pub: pub.value }); drawAll(); select(k); showInfo(k); X.toast(n + '화 상태를 바꿨습니다 · 기록에 남았습니다'); };
    prod.addEventListener('change', save); pub.addEventListener('change', save);
    var hist = ((studio && studio.epHist) || []).filter(function (x) { return x.n == n; }).slice(-5).reverse();
    var body = h('p', { style: 'white-space:pre-wrap', text: sum });
    X.pickable(body, { src: '웹툰 ' + n + '화 글콘티 요약', kind: 'adapt', lane: LANE_FROM });
    infoShell('웹툰 ' + n + '화', [
      h('div', { cls: 'row' }, X.srcChip('웹툰 ' + n + '화 글콘티'), pubTag(st.pub)),
      h('div', { cls: 'row' }, h('span', { text: '제작 상태' }), prod, h('span', { text: '공개 여부' }), pub),
      h('div', { cls: 'sx-note', text: '공개 여부는 작가가 고른 것만 표시합니다. 기본은 「확인 필요」입니다.' }),
      body,
      ck ? h('div', { cls: 'sx-ref' }, h('div', { cls: 'h' }, X.tag('dis', '작가 확인 필요')), h('div', { cls: 'c', text: ck })) : null,
      h('div', { cls: 'row' },
        h('button', { cls: 'sx-btn sm', text: '다음 설계 판에 담기', onclick: function () { X.board.add({ title: '[웹툰 ' + n + '화] ' + cut(sum, 40), text: sum, src: '웹툰 ' + n + '화 글콘티', kind: 'adapt', lane: LANE_FROM, st: 'dis', ep: n }); } }),
        meetBtn('[설계판] 웹툰 ' + n + '화\n' + sum + '\n\n이 화에서 다음 설계로 이어지는 사건·복선·인물 변화를 짚어 줘.', 'ep:' + n),
        h('button', { cls: 'sx-btn sm gh', text: '콘티 분석으로', onclick: function () { X.go('conti', { ep: n }); } })),
      seedsAt(n).length ? [h('div', { cls: 'sx-sec', text: '이 화에 심은 복선 ' + seedsAt(n).length + '개 (누르면 자세히)' }), seedList(seedsAt(n))] : null,
      (function () { var got = (SEEDS || []).filter(function (o) { return o.to === n && (o.st === '회수' || o.st === '반복'); }); return got.length ? [h('div', { cls: 'sx-sec', text: '이 화에서 거둔 복선 ' + got.length + '개' }), seedList(got)] : null; })(),
      h('div', { cls: 'sx-sec', text: '연결' }), linkRow(k),
      hist.length ? h('div', { cls: 'sx-sec', text: '상태 바뀐 기록' }) : null,
      hist.map(function (x) { return h('div', { cls: 'sx-note', text: X.when(x.ts) + ' · ' + x.from.prod + '/' + x.from.pub + ' → ' + x.to.prod + '/' + x.to.pub + (x.note ? ' · ' + x.note : '') }); })]);
  }
  function noteInfo(id, k) {
    var n = window.SB && window.SB.notes[id]; if (!n) return;
    var b = window.SB.boards[n.b] || {}, ln = (b.lanes || []).filter(function (l) { return l.id === n.lane; })[0] || {};
    var ti = h('input', { type: 'text' }); ti.value = n.title || '';
    var tx = h('textarea', { rows: 9 }); tx.value = n.text || '';
    var st = h('select', null, ['dis', 'can', 'wip', 'fix', 'no'].map(function (s) { return h('option', { value: s, text: X.ST[s] }); })); st.value = n.st || 'dis';
    var laneSel = h('select', null, (b.lanes || []).map(function (l) { return h('option', { value: l.id, text: l.name }); })); laneSel.value = n.lane;
    var out = h('div');
    var save = function () {
      var changed = ti.value !== (n.title || '') || tx.value !== (n.text || '') || st.value !== (n.st || 'dis') || laneSel.value !== n.lane;
      if (!changed) return;
      n.hist = (n.hist || []).concat([{ ts: Date.now(), who: '작가', prev: { title: n.title || '', text: n.text || '', st: n.st || 'dis', lane: n.lane } }]).slice(-30);
      if (laneSel.value !== n.lane) { n.lane = laneSel.value; delete n.cx; delete n.cy; n.ord = window.sbNextOrd(n.b, n.lane); }
      n.title = ti.value.slice(0, 80); n.text = tx.value; n.st = st.value; n.ts = Date.now();
      window.sbChanged(); saved(); X.toast('저장했습니다 · 이전 글은 기록에 남았습니다');
    };
    var aiBtn = h('button', { cls: 'sx-btn sm', text: 'Claude 검토', title: '이 화면에서 바로 Claude가 재미·인과·정전 충돌을 봅니다', onclick: function () {
      out.replaceChildren(h('div', { cls: 'sx-note', text: 'Claude가 보는 중…' }));
      var input = X.ai.RULES + (WK.title ? '\n\n=== 작품: ' + WK.title + ' (주인공 ' + HERO + (ORIGIN ? '' : ' · 원작 없음(오리지널)') + ') ===' : '') + '\n\n=== 스토리 설계판 카드 ===\n칸: ' + (ln.name || '') + '\n제목: ' + (n.title || '') + '\n' + (n.text || '') + '\n\n=== 지금까지 마지막(' + LASTEP + ') 목표 ===\n' + (S1.goal || '') +
        '\n\n=== 할 일 ===\n이 카드를 독자 재미·' + HERO + ' 성장·보상·지금까지 글콘티와의 인과 기준으로 검토하라. 1) 가장 좋은 점 2) 가장 약한 점 3) 더 나은 대안 사건 하나(선택·결과까지) 4) ' + (ORIGIN ? '원작·' : '') + '지금까지 글콘티와 부딪힐 수 있는 곳(확인 못 한 것은 추측이라고). 짧게.';
      var o2 = h('div');
      X.ai.claude(input, { onText: function (t) { X.md(o2, t.text); } }).then(function (t) {
        X.md(o2, t); X.pickable(o2, { src: 'Claude 검토 · 「' + cut(n.title, 30) + '」', kind: 'review', lane: ln.name || '회의에서 담은 것' });
        out.replaceChildren(o2, h('div', { cls: 'row' }, h('button', { cls: 'sx-btn sm gh', text: '검토를 옆 카드로 담기', onclick: function () { X.board.add({ title: '[Claude 검토] ' + cut(n.title, 50), text: t, src: 'Claude 검토 · ' + X.when(Date.now()), kind: 'review', lane: ln.name, st: 'dis' }); } }), h('span', { cls: 'sx-note', text: '글자를 긁으면 고른 부분만 담을 수 있습니다' })));
      }, function (e) { out.replaceChildren(h('div', { cls: 'sx-note', style: 'color:#b03a48', text: X.ai.errText(e) })); });
      out.replaceChildren(o2);
    } });
    var refCard = n.ref && X.refs.byId(n.ref) ? X.refs.card(X.refs.byId(n.ref), { compact: true }) : null;
    infoShell('다음 설계 카드', [
      h('div', { cls: 'row' }, X.tag(n.st || 'dis'), h('span', { cls: 'sx-src m', text: KIND[n.kind] || '작가' }), n.src ? X.srcChip(n.src.slice(0, 60)) : null),
      h('div', { cls: 'row' }, h('span', { text: '상태' }), st, h('span', { text: '칸' }), laneSel),
      ti, h('div', { style: 'height:6px' }), tx,
      h('div', { cls: 'row' }, h('button', { cls: 'sx-btn sm pri', text: '저장', onclick: save }), aiBtn,
        meetBtn('[설계판] 「' + (n.title || '') + '」\n' + (n.text || '') + '\n\n이 카드를 더 재미있게 만들 방향과 지금까지 글콘티와의 연결을 짚어 줘.', 'note:' + n.id),
        n.cx != null ? h('button', { cls: 'sx-btn sm gh', text: '자리 되돌리기', title: '끌어 놓은 자리를 지우고 칸 안 순서 자리로', onclick: function () { delete n.cx; delete n.cy; window.sbChanged(); } }) : null,
        h('button', { cls: 'sx-btn sm gh', text: '휴지통으로', onclick: function () { X.ok('이 카드를 휴지통으로 옮길까요? (기존 설계판 목록 보기의 휴지통에서 되살릴 수 있습니다)', function () { window.sbDel(n.id); select(''); }, '휴지통으로'); } })),
      refCard ? [h('div', { cls: 'sx-sec', text: '가져온 과거 분석(원문)' }), refCard] : null,
      out,
      h('div', { cls: 'sx-sec', text: '연결' }), linkRow(k),
      (n.hist || []).length ? [h('div', { cls: 'sx-sec', text: '고친 기록 (이전 글)' }), (n.hist || []).slice(-6).reverse().map(function (x) { return h('div', { cls: 'sx-note', text: X.when(x.ts) + ' · ' + (x.prev ? (X.ST[x.prev.st] || '') + ' · ' + cut(x.prev.title, 30) + ' / ' + cut(x.prev.text, 80) : '') }); })] : null]);
  }

  /* ---------- 새 카드 · 과거 분석 꺼내기 · 회차 상태 한꺼번에 ---------- */
  function newCard() {
    X.board.ready().then(function (ok) {
      if (!ok) return;
      var b = window.sbCur();
      var laneSel = h('select', null, (b.lanes || []).map(function (l) { return h('option', { value: l.name, text: l.name }); }), h('option', { value: '작가 메모', text: '(새 칸) 작가 메모' }));
      var ti = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '제목' }), tx = h('textarea', { cls: 'sx-input', rows: 6, style: 'width:100%;margin-top:6px', placeholder: '사건·선택·결과' });
      X.dlg('다음 설계 판에 새 카드', [h('div', { cls: 'sx-sec', text: '칸' }), laneSel, h('div', { cls: 'sx-sec', text: '내용' }), ti, tx],
        [['취소'], ['만들기', function () {
          if (!ti.value.trim() && !tx.value.trim()) return false;
          var wx = (cv.clientWidth / 2 - PX) / Z, wy = (cv.clientHeight / 2 - PY) / Z;
          var inS2 = wx > S20;
          X.board.add({ title: ti.value.trim() || X.firstLine(tx.value), text: tx.value, src: '작가 · ' + X.when(Date.now()), kind: 'me', lane: laneSel.value, st: 'dis', cx: inS2 ? Math.round(wx - 118) : null, cy: inS2 ? Math.round(wy - 40) : null });
        }, 1]]);
    });
  }
  var trayKind = '';
  function drawTray() {
    var list = X.refs.forUse('plan');
    var kinds = []; list.forEach(function (r) { if (kinds.indexOf(r.kind) < 0) kinds.push(r.kind); });
    var sel = h('select', { style: 'width:100%', onchange: function () { trayKind = sel.value; drawTray(); } }, h('option', { value: '', text: '모든 종류 (' + list.length + ')' }), kinds.map(function (k) { return h('option', { value: k, text: k + ' (' + list.filter(function (r) { return r.kind === k; }).length + ')' }); }));
    sel.value = trayKind;
    var bd = h('div', { cls: 'pv-bd' }, h('p', { cls: 'sx-note', text: '기존 홈페이지 분석표의 줄을 원문 그대로 가져옵니다. 「캔버스에 놓기」를 누르면 지금 보는 자리에 카드가 생깁니다(칸: 과거 분석에서 가져온 것).' }), sel);
    list.filter(function (r) { return !trayKind || r.kind === trayKind; }).forEach(function (r) {
      bd.append(X.refs.card(r, { compact: true, pickLabel: '캔버스에 놓기', pick: function (rr) {
        var wx = (cv.clientWidth / 2 - PX) / Z, wy = (cv.clientHeight / 2 - PY) / Z;
        X.board.add({ title: '[' + rr.kind + '] ' + cut(rr.cells[0], 50), text: rr.cells.map(function (c, i) { return (rr.head[i] ? rr.head[i] + ': ' : '') + c; }).join('\n'), src: '과거 분석 · ' + rr.kind + (rr.date ? ' · ' + rr.date : ''), kind: 'review', lane: '과거 분석에서 가져온 것', st: 'dis', ref: rr.id, cx: wx > S20 ? Math.round(wx - 118) : null, cy: wx > S20 ? Math.round(wy - 40) : null });
      } }));
    });
    tray.replaceChildren(h('div', { cls: 'pv-hd', style: 'display:flex;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:800' }, h('span', { text: '과거 분석 꺼내기' }), h('button', { cls: 'sx-more', text: '닫기 ✕', onclick: function () { tray.classList.remove('on'); } })), bd);
  }
  function bulkDlg() {
    var M = LAST || 1;
    var a = h('input', { cls: 'sx-input', type: 'number', min: 1, max: M, value: 1, style: 'width:80px' }), b = h('input', { cls: 'sx-input', type: 'number', min: 1, max: M, value: M, style: 'width:80px' });
    var prod = h('select', { cls: 'sx-sel' }, h('option', { value: '', text: '(그대로)' }), PROD.map(function (x) { return h('option', { value: x, text: x }); }));
    var pub = h('select', { cls: 'sx-sel' }, h('option', { value: '', text: '(그대로)' }), PUB.map(function (x) { return h('option', { value: x, text: x }); }));
    var note = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '근거 (예: 연재 페이지에서 공개 회차 확인)' });
    var cnt = {}; for (var n = 1; n <= LAST; n++) { var p = epst(n).pub; cnt[p] = (cnt[p] || 0) + 1; }
    X.dlg('지금까지 회차 상태 한꺼번에 정하기', [
      h('p', { cls: 'sx-note', text: '지금: ' + Object.keys(cnt).map(function (k) { return k + ' ' + cnt[k] + '화'; }).join(' · ') + '. ' + RANGE + ' 글콘티가 모두 공개된 원고는 아닙니다. 실제로 공개된 범위를 작가가 정해 주세요.' }),
      h('div', { cls: 'row', style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, a, h('span', { text: '화부터' }), b, h('span', { text: '화까지' })),
      h('div', { cls: 'row', style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px' }, h('span', { text: '제작 상태' }), prod, h('span', { text: '공개 여부' }), pub),
      h('div', { cls: 'sx-sec', text: '근거' }), note],
      [['취소'], ['적용', function () {
        var x = Math.max(1, Math.min(M, +a.value || 1)), y = Math.max(x, Math.min(M, +b.value || M));
        if (!prod.value && !pub.value) return false;
        for (var n = x; n <= y; n++) { var ch = {}; if (prod.value) ch.prod = prod.value; if (pub.value) ch.pub = pub.value; setEp(n, ch, note.value.trim()); }
        drawAll(); X.toast(x + '~' + y + '화 상태를 바꿨습니다 · 기록에 남았습니다');
      }, 1]]);
  }

  /* ---------- 붙이기 ---------- */
  var mounted = false, dirty = true;
  X.register('plan', {
    mount: function (el) {
      build(el); mounted = true;
      loadSeeds().then(function () { drawSdBar(); dirty = true; if (studio && X.cur().v === 'plan') { var keep = SEL; drawAll(); dirty = false; if (keep && cards[keep]) select(keep); } });
      X.store.get('studio').then(function (d) { studio = d; studio.links = studio.links || []; X.board.ready().then(function () { dirty = true; if (X.cur().v === 'plan') refresh(); }); });
    },
    show: function (o) {
      if (!mounted) return;
      refresh(o);
    }
  });
  function refresh(o) {
    o = o || {};
    if (!studio) return;
    if (dirty || !Object.keys(cards).length) { drawAll(); dirty = false; }
    requestAnimationFrame(function () {
      if (o.ep) { focusRegion('s1'); focusCard('s1e' + o.ep); showInfo('s1e' + o.ep); return; }
      if (o.note && cards['n:' + o.note]) { focusCard('n:' + o.note); showInfo('n:' + o.note); return; }
      if (o.lane) { focusRegion('s2'); return; }
      if (!refresh.done) { refresh.done = 1; var r = 'all'; try { r = localStorage.getItem('sx_plan_r') || 'all'; } catch (e) { } focusRegion(r); }
      else { drawLinks(); apply(); }
    });
  }
  X.on('board', function () {
    if (skipRedraw) { skipRedraw = false; return; }
    dirty = true;
    if (X.cur().v === 'plan' && studio) { var keep = SEL; drawAll(); dirty = false; if (keep && cards[keep]) { select(keep); if (info.classList.contains('on')) showInfo(keep); } }
  });
  X.on('refs', function () { if (tray && tray.classList.contains('on')) drawTray(); });
  X.tile('plan', function (box) {
    var n = window.SB ? Object.keys(window.SB.notes).filter(function (k) { return !window.SB.notes[k].del; }).length : 0;
    box.append(h('div', { cls: 'sx-note', text: '지금까지 ' + (LAST ? LAST + '화' : '글콘티 없음') + ' / 다음 설계 카드 ' + n + '장' }));
  });
  window.__planCheck = function () { return { cards: Object.keys(cards).length, s1eps: Object.keys(cards).filter(function (k) { return /^s1e/.test(k); }).length, s2: Object.keys(cards).filter(function (k) { return /^n:/.test(k); }).length, links: ((studio && studio.links) || []).length }; };
})();
