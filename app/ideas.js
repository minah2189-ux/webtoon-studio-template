/* 생각 보관함
   - 담기: 어느 화면에서든 오른쪽 아래 「생각 담기」(또는 Ctrl+Shift+I), 홈의 「생각 보관함」 칸. 목차를 고르거나 새로 추가.
   - 펼치기: 「생각 보관함」 메뉴 = 큰 판. 「목차별로 펼치기」(목차마다 한 줄, 카드를 다른 줄로 끌면 목차가 바뀜)와
     「자유 판」(아무 데나 끌어 두기) 두 가지. 필요한 목차만 골라 펼칠 수 있다.
   - 카드마다 고치기·목차 바꾸기·폐기. 폐기한 카드는 폐기함에서 되살리거나 완전히 지운다.
   - 작가의 생각일 뿐 확정이 아니다. 회의 AI에는 「작가 생각 보관함 · 확정 아님」으로만 전한다.
   - 기록: kv/ideas {v:1, cats:[{id,name,c}], items:{id:{id,t,cat,ts,up,x,y,o,drop,dropTs}}} */
(function () {
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var DEEP = !!(window.WORK && window.WORK.deep === true);   // 큰 그림 판 보내기는 연동을 쓸 때만
  var BIG_URL = (window.WORK && window.WORK.bigBoardUrl) || '';
  var COLORS = ['#6a5fb0', '#c0703f', '#2f8f6f', '#b5487a', '#3f6fc0', '#a08a2a', '#7a7f99', '#4f9bb0', '#8a5cc0', '#c05050'];
  var DEF = ['플롯 전개', '캐릭터', '설정·세계관', '대사 조각', '장면·연출', '사이다·보상', '기타'];
  var S = null, loading = null, saveT = 0;
  var CW = 232, GAP = 18, TOPH = 46;      // 카드 폭, 줄 간격, 줄 제목 높이
  var view = { mode: 'col', pick: {}, q: '', zoom: 1 };
  try { var vv = JSON.parse(localStorage.getItem('sx_idea_view') || 'null'); if (vv) { view.mode = vv.mode || 'col'; view.pick = vv.pick || {}; view.zoom = vv.zoom || 1; } } catch (e) { }
  function keepView() { try { localStorage.setItem('sx_idea_view', JSON.stringify({ mode: view.mode, pick: view.pick, zoom: view.zoom })); } catch (e) { } }

  function fresh() { return { v: 1, cats: DEF.map(function (n, i) { return { id: 'c' + i, name: n, c: COLORS[i % COLORS.length] }; }), items: {} }; }
  function load(force) {
    if (S && !force) return Promise.resolve(S);
    if (loading) return loading;
    loading = fetch('/api/ideas', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      S = (d && d.cats && d.cats.length) ? d : fresh(); S.items = S.items || {}; loading = null; return S;
    }, function (e) { loading = null; if (!S) S = fresh(); throw e; });
    return loading;
  }
  function save(msg) {
    clearTimeout(saveT);
    return new Promise(function (res) {
      saveT = setTimeout(function () {
        fetch('/api/ideas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S) })
          .then(function (r) { if (!r.ok) throw 0; if (msg) X.toast(msg); res(true); }, function () { X.toast('저장하지 못했습니다. 잠시 뒤 다시 해 주세요', true); res(false); });
      }, 250);
    });
  }
  /* 큰 그림 판으로 보내기 (WORK.deep === true 일 때만 보임)
     홈페이지는 다른 판(화이트보드)에 직접 쓸 수 없어, 보낼 카드를 kv/bigsend 에 「대기」로 적는다.
     Claude가 채팅의 「판으로 보내」 또는 자동 작업에서 판의 「생각 보관함에서 보낸 카드」 칸에 노란 카드(얘기 중 · 확정 아님)로 더하고,
     더한 것을 kv/bigsent {req:{el, ts}} 에 적는다. 판에 이미 있는 것은 바꾸지 않는다. */
  var Q = null, SENT = {};
  function qLoad() {
    if (!DEEP) { Q = { items: {} }; SENT = {}; return Promise.resolve(Q); }
    return Promise.all([fetch('/api/bigsend', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; }),
      fetch('/api/bigsent', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }, function () { return {}; })]).then(function (a) {
      Q = a[0] || {}; Q.items = Q.items || {}; SENT = (a[1] && a[1].done) || {}; return Q;
    });
  }
  function qSave(msg) { return fetch('/api/bigsend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Q) }).then(function (r) { if (!r.ok) throw 0; if (msg) X.toast(msg); }, function () { X.toast('보내기 요청을 저장하지 못했습니다', true); }); }
  // 카드 하나의 판 상태: '' | 'wait' | 'done'
  function sendSt(it) {
    if (!Q) return '';
    var reqs = Object.keys(Q.items).map(function (k) { return Q.items[k]; }).filter(function (r) { return r.id === it.id; }).sort(function (a, b) { return b.ts - a.ts; });
    if (!reqs.length) return '';
    return SENT[reqs[0].req] ? 'done' : 'wait';
  }
  function lastDone(it) { var r = Object.keys(Q ? Q.items : {}).map(function (k) { return Q.items[k]; }).filter(function (r) { return r.id === it.id && SENT[r.req]; }).sort(function (a, b) { return b.ts - a.ts; })[0]; return r ? SENT[r.req] : null; }
  function sendCards(list) {
    if (!DEEP) return Promise.resolve();
    return qLoad().then(function () {
      var n = 0;
      list.forEach(function (it) {
        if (sendSt(it) === 'wait') return;
        var req = X.rid('q'); Q.items[req] = { req: req, id: it.id, t: it.t, cat: cat(it.cat).name, ts: Date.now() }; n++;
      });
      if (!n) { X.toast('이미 보낼 차례인 카드입니다'); return; }
      return qSave('큰 그림 판으로 보낼 카드 ' + n + '장 · 대기 중 (급하면 채팅에 「판으로 보내」)').then(function () { draw(); X.emit('ideas'); });
    });
  }
  function unsend(it) {
    return qLoad().then(function () {
      Object.keys(Q.items).forEach(function (k) { var r = Q.items[k]; if (r.id === it.id && !SENT[r.req]) delete Q.items[k]; });
      return qSave('보내기를 취소했습니다').then(function () { draw(); });
    });
  }
  function waitCount() { return Q ? Object.keys(Q.items).filter(function (k) { return !SENT[Q.items[k].req]; }).length : 0; }

  function cat(id) { return S.cats.filter(function (c) { return c.id === id; })[0] || S.cats[S.cats.length - 1]; }
  function live() { return Object.keys(S.items).map(function (k) { return S.items[k]; }).filter(function (it) { return !it.drop; }); }
  function dropped() { return Object.keys(S.items).map(function (k) { return S.items[k]; }).filter(function (it) { return it.drop; }).sort(function (a, b) { return (b.dropTs || 0) - (a.dropTs || 0); }); }
  function lastCat() { try { var c = localStorage.getItem('sx_idea_cat'); if (c && S.cats.some(function (x) { return x.id === c; })) return c; } catch (e) { } return S.cats[0].id; }
  function addItem(t, cid) {
    t = String(t || '').trim(); if (!t) return null;
    var id = X.rid('i'), now = Date.now();
    S.items[id] = { id: id, t: t, cat: cid, ts: now, up: now, o: now };
    try { localStorage.setItem('sx_idea_cat', cid); } catch (e) { }
    save('보관함에 담았습니다 · ' + cat(cid).name);
    X.emit('ideas'); return id;
  }

  document.head.append(h('style', { text: [
    '.id-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.id-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line2);background:var(--panel);color:var(--ink2);border-radius:999px;padding:4px 11px;font-size:12.5px;cursor:pointer}',
    '.id-chip i{width:9px;height:9px;border-radius:50%;display:inline-block}',
    '.id-chip.on{border-color:var(--plum);background:var(--accs);color:var(--ink);font-weight:700}',
    '.id-chip.add{border-style:dashed}',
    '.id-cap textarea{width:100%;box-sizing:border-box;min-height:74px;resize:vertical;font-size:13.5px;line-height:1.6}',
    '.id-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}',
    '.id-board{position:relative;overflow:auto;height:calc(100vh - 240px);min-height:420px;border:1px solid var(--line);border-radius:14px;',
    ' background-color:var(--panel2);background-image:radial-gradient(var(--line2) 1px,transparent 1px);background-size:22px 22px;cursor:grab;touch-action:none}',
    '.id-board.pan{cursor:grabbing}',
    '.id-world{position:relative;transform-origin:0 0}',
    '.id-colh{position:absolute;z-index:1;top:8px;height:30px;display:flex;align-items:center;gap:7px;font-weight:800;font-size:13.5px;color:var(--ink);padding:0 10px;border-radius:9px;background:var(--panel);border:1px solid var(--line)}',
    '.id-colh small{font-weight:600;color:var(--ink3)}',
    '.id-colbg{position:absolute;top:0;border-radius:12px;background:rgba(140,128,208,.06);z-index:0;pointer-events:none}',
    '.id-colbg.hot{background:rgba(140,128,208,.18);outline:2px dashed var(--plum2)}',
    '.id-card{position:absolute;width:' + CW + 'px;box-sizing:border-box;background:var(--panel);border:1px solid var(--line2);border-top:5px solid var(--c);border-radius:11px;',
    ' box-shadow:0 2px 8px rgba(30,20,90,.10);padding:8px 10px 6px;z-index:2;font-size:13px;line-height:1.6;color:var(--ink);cursor:grab;user-select:none}',
    '.id-card.drag{z-index:20;box-shadow:0 14px 30px rgba(30,20,90,.28);cursor:grabbing;opacity:.95}',
    '.id-card .k{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--ink3);margin-bottom:3px}',
    '.id-card .k b{color:var(--c);font-weight:800}',
    '.id-card .t{white-space:pre-wrap;word-break:break-word}',
    '.id-card .f{display:flex;gap:2px;justify-content:flex-end;margin-top:5px}',
    '.id-card .f button{border:0;background:none;color:var(--ink3);font-size:12px;padding:2px 6px;border-radius:6px;cursor:pointer}',
    '.id-card .f button:hover{background:var(--panel3);color:var(--ink)}',
    '.id-card textarea{width:100%;box-sizing:border-box;min-height:90px;font-size:13px;line-height:1.55;user-select:text}',
    '.id-card.ed{cursor:default;outline:2px solid var(--plum2);z-index:15}',
    '#id-fab{position:fixed;right:18px;bottom:22px;z-index:65;display:flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:10px 16px;',
    ' background:var(--plum);color:#fff;font-size:13px;font-weight:700;box-shadow:0 8px 22px rgba(60,40,150,.35);cursor:pointer}',
    '#id-fab:hover{background:#5a4fa0}',
    '@media (max-width:820px){#id-fab{bottom:76px;right:12px;padding:9px 13px}}',
    '.id-recent .sx-li{cursor:pointer}',
    '.id-send{font-size:11px;font-weight:700;border-radius:6px;padding:1px 7px;margin:0 0 4px;display:inline-block}',
    '.id-send.wait{background:#fbf0dc;color:#8a5a12}.id-send.done{background:#e3f3ec;color:#1d6b4f}',
    ':root[data-theme=dark] .id-send.wait{background:#3d2f17;color:#f0c879}:root[data-theme=dark] .id-send.done{background:#173d31;color:#8fd9b8}',
    '.id-sendbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:-2px 0 10px}'
  ].join('\n') }));

  /* ---------- 담기 (목차 고르기·추가) ---------- */
  function catPicker(sel, onPick) {
    var box = h('div', { cls: 'id-chips' });
    function draw() {
      box.replaceChildren();
      S.cats.forEach(function (c) {
        box.append(h('button', { type: 'button', cls: 'id-chip' + (c.id === sel ? ' on' : ''), onclick: function () { sel = c.id; onPick(sel); draw(); } }, h('i', { style: 'background:' + c.c }), c.name));
      });
      box.append(h('button', { type: 'button', cls: 'id-chip add', text: '+ 목차 추가', onclick: function () { addCatInline(box, function (c) { sel = c.id; onPick(sel); draw(); }); } }));
    }
    draw(); return box;
  }
  function addCatInline(box, done) {
    var inp = h('input', { cls: 'sx-input', placeholder: '새 목차 이름 (예: 시즌 2, 새 인물)', style: 'width:220px' });
    var go = function () { var n = inp.value.trim(); if (!n) { inp.focus(); return; } var c = newCat(n); save('목차 추가 · ' + n); done(c); };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } if (e.key === 'Escape') row.remove(); });
    var row = h('span', { style: 'display:inline-flex;gap:6px;align-items:center' }, inp, h('button', { type: 'button', cls: 'sx-btn sm pri', text: '추가', onclick: go }));
    var old = box.querySelector('.add'); if (old) old.replaceWith(row); else box.append(row);
    inp.focus();
  }
  function newCat(n) {
    var same = S.cats.filter(function (c) { return c.name === n; })[0]; if (same) return same;
    var c = { id: X.rid('c'), name: n, c: COLORS[S.cats.length % COLORS.length] };
    var etc = S.cats.length && S.cats[S.cats.length - 1].name === '기타' ? S.cats.length - 1 : S.cats.length;
    S.cats.splice(etc, 0, c); X.emit('ideas'); return c;
  }
  function capture(pre) {
    load().catch(function () { }).then(function () {
      var sel = lastCat();
      var ta = h('textarea', { cls: 'sx-ta', placeholder: '떠오른 장면·대사·설정·캐릭터 생각을 한 줄이라도 적어 두세요. 확정이 아니어도 됩니다.' });
      if (pre) ta.value = pre;
      var body = h('div', { cls: 'id-cap' }, ta, h('div', { style: 'font-size:12.5px;color:var(--ink3);margin:10px 0 6px', text: '목차 고르기 (새로 만들어도 됩니다)' }), catPicker(sel, function (s) { sel = s; }),
        h('div', { style: 'font-size:12px;color:var(--ink3);margin-top:10px', text: 'Ctrl+Enter = 담기 · 담은 것은 「생각 보관함」 메뉴에서 카드로 펼쳐 봅니다' }));
      var d = X.dlg('생각 담기', body, [['취소'], ['담기', function () { if (!ta.value.trim()) { ta.focus(); return false; } addItem(ta.value, sel); }, 1]]);
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (ta.value.trim()) { addItem(ta.value, sel); d.close(); } } });
      setTimeout(function () { ta.focus(); }, 30);
    });
  }

  /* ---------- 큰 판 ---------- */
  var sendBar = null;
  var el = null, boardEl = null, world = null, countEl = null, chipBox = null, dropBtn = null;
  function shown() {
    var picked = Object.keys(view.pick).filter(function (k) { return view.pick[k]; });
    var q = view.q.trim().toLowerCase();
    return live().filter(function (it) {
      if (picked.length && !view.pick[cat(it.cat).id]) return false;
      if (q && it.t.toLowerCase().indexOf(q) < 0 && cat(it.cat).name.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function shownCats() {
    var picked = S.cats.filter(function (c) { return view.pick[c.id]; });
    return picked.length ? picked : S.cats;
  }
  function mount(root) {
    el = root;
    var search = h('input', { cls: 'sx-input', placeholder: '카드 찾기', style: 'width:170px', oninput: function () { view.q = search.value; draw(); } });
    var seg = h('div', { cls: 'sx-seg' });
    [['col', '목차별로 펼치기'], ['free', '자유 판']].forEach(function (m) {
      seg.append(h('button', { 'data-m': m[0], text: m[1], onclick: function () { view.mode = m[0]; keepView(); syncSeg(); draw(); } }));
    });
    function syncSeg() { seg.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-m') === view.mode; b.style.background = on ? 'var(--plum)' : ''; b.style.color = on ? '#fff' : ''; }); }
    var zoomLb = h('span', { style: 'font-size:12px;color:var(--ink3);min-width:38px;text-align:center' });
    function zoom(z) { view.zoom = Math.max(.4, Math.min(1.6, Math.round(z * 10) / 10)); keepView(); zoomLb.textContent = Math.round(view.zoom * 100) + '%'; draw(); }
    countEl = h('span', { cls: 'sx-muted', style: 'font-size:12.5px' });
    dropBtn = h('button', { cls: 'sx-btn sm', onclick: trashDlg });
    chipBox = h('div', { cls: 'id-chips' });
    boardEl = h('div', { cls: 'id-board' }); world = h('div', { cls: 'id-world' }); boardEl.append(world);
    panBoard(boardEl);
    el.append(
      h('div', { cls: 'sx-ph' }, h('h1', { text: '생각 보관함' }), h('span', { cls: 'sx-sub', text: '담아 둔 생각을 목차별 카드로 펼쳐 봅니다 · 작가 생각일 뿐 확정 아님' })),
      h('div', { cls: 'id-top' },
        h('button', { cls: 'sx-btn pri', text: '+ 생각 담기', onclick: function () { capture(); } }),
        seg, search,
        h('span', { style: 'display:inline-flex;gap:4px;align-items:center' }, h('button', { cls: 'sx-btn sm', text: '−', title: '작게', onclick: function () { zoom(view.zoom - .1); } }), zoomLb, h('button', { cls: 'sx-btn sm', text: '+', title: '크게', onclick: function () { zoom(view.zoom + .1); } })),
        h('button', { cls: 'sx-btn sm', text: '목차 편집', onclick: catDlg }),
        h('button', { cls: 'sx-btn sm', text: '자유 판 다시 정렬', title: '자유 판의 카드 자리를 목차별 줄로 다시 놓습니다', onclick: function () { ok2('자유 판의 카드 자리를 모두 목차별 줄로 다시 놓을까요?', function () { live().forEach(function (it) { delete it.x; delete it.y; }); save('다시 정렬했습니다'); draw(); }); } }),
        dropBtn, countEl),
      sendBar = h('div', { cls: 'id-sendbar' }),
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px' }, h('span', { style: 'font-size:12.5px;color:var(--ink2);font-weight:700', text: '펼칠 목차' }), chipBox),
      boardEl,
      h('div', { style: 'font-size:12px;color:var(--ink3);margin-top:6px', text: '카드를 끌어 옮깁니다(목차별로 펼치기에서는 다른 줄로 끌면 목차가 바뀝니다) · 빈 곳을 끌면 판이 움직입니다 · 카드 글을 두 번 누르면 고칩니다 · 어디서든 오른쪽 아래 「생각 담기」 또는 Ctrl+Shift+I' }));
    syncSeg(); zoomLb.textContent = Math.round(view.zoom * 100) + '%';
  }
  function ok2(msg, fn) { X.ok(msg, fn); }
  function drawChips() {
    chipBox.replaceChildren();
    var any = S.cats.some(function (c) { return view.pick[c.id]; });
    chipBox.append(h('button', { cls: 'id-chip' + (any ? '' : ' on'), text: '전체', onclick: function () { view.pick = {}; keepView(); draw(); } }));
    S.cats.forEach(function (c) {
      var n = live().filter(function (it) { return cat(it.cat).id === c.id; }).length;
      chipBox.append(h('button', { cls: 'id-chip' + (view.pick[c.id] ? ' on' : ''), onclick: function () { view.pick[c.id] = !view.pick[c.id]; keepView(); draw(); } }, h('i', { style: 'background:' + c.c }), c.name + ' ' + n));
    });
  }
  function colX(i) { return 16 + i * (CW + GAP); }
  // 목차별 줄 안의 카드 순서(o) → 자리. 카드 높이는 그려 본 뒤 잰다.
  function drawSendBar(items) {
    if (!sendBar) return;
    if (!DEEP) { sendBar.replaceChildren(); sendBar.style.display = 'none'; return; }
    var w = waitCount();
    sendBar.replaceChildren(
      BIG_URL ? h('a', { cls: 'sx-btn sm', href: BIG_URL, target: '_blank', rel: 'noopener', style: 'text-decoration:none', text: '큰 그림 판 열기 ↗' }) : '',
      (function () { var fresh = items.filter(function (it) { return sendSt(it) === ''; }); return h('button', { cls: 'sx-btn sm', text: '보이는 카드 중 안 보낸 것 판으로 (' + fresh.length + ')', disabled: !fresh.length, onclick: function () { X.ok('아직 판에 안 보낸 카드 ' + fresh.length + '장을 큰 그림 판으로 보낼까요?\n판의 「생각 보관함에서 보낸 카드」 칸에 노란 카드(얘기 중 · 확정 아님)로 들어갑니다.', function () { sendCards(fresh); }, '보내기'); } }); })(),
      h('span', { style: 'font-size:12.5px;color:' + (w ? '#8a5a12' : 'var(--ink3)') + ';font-weight:' + (w ? 700 : 400), text: w ? '판으로 보낼 차례 ' + w + '장 · 채팅에 「판으로 보내」라고 하면 들어가요' : '「판으로」를 누른 카드는 큰 그림 판에 노란 카드로 들어가요' }));
  }
  function draw() {
    if (!el || !S) return;
    drawChips();
    var items = shown(), cats = shownCats();
    dropBtn.textContent = '폐기함 ' + dropped().length;
    drawSendBar(items);
    countEl.textContent = '카드 ' + items.length + '장' + (items.length !== live().length ? ' / 전체 ' + live().length : '');
    world.replaceChildren();
    world.style.transform = 'scale(' + view.zoom + ')';
    if (!live().length) {
      world.style.width = '100%'; world.style.height = '100%';
      world.append(h('div', { cls: 'sx-empty', style: 'position:absolute;left:24px;top:24px;right:24px', text: '아직 담은 생각이 없습니다. 「+ 생각 담기」나 오른쪽 아래 버튼으로 담아 보세요.' }));
      return;
    }
    var colIdx = {}; cats.forEach(function (c, i) { colIdx[c.id] = i; });
    var nodes = items.map(function (it) { var n = cardEl(it); world.append(n); return { it: it, n: n }; });
    var maxX = 0, maxY = 0;
    if (view.mode === 'col') {
      cats.forEach(function (c, i) {
        var cnt = items.filter(function (it) { return cat(it.cat).id === c.id; }).length;
        world.append(h('div', { cls: 'id-colbg', 'data-col': c.id, style: 'left:' + (colX(i) - 8) + 'px;width:' + (CW + 16) + 'px' }));
        world.append(h('div', { cls: 'id-colh', style: 'left:' + colX(i) + 'px;width:' + CW + 'px;box-sizing:border-box;border-left:5px solid ' + c.c }, c.name, h('small', { text: cnt + '장' })));
      });
      var ys = cats.map(function () { return TOPH; });
      nodes.sort(function (a, b) { return (a.it.o || a.it.ts) - (b.it.o || b.it.ts); }).forEach(function (o) {
        var i = colIdx[cat(o.it.cat).id]; if (i == null) { o.n.remove(); return; }
        o.n.style.left = colX(i) + 'px'; o.n.style.top = ys[i] + 'px';
        ys[i] += o.n.offsetHeight + 12;
      });
      maxX = colX(cats.length); maxY = Math.max.apply(null, ys) + 40;
      world.querySelectorAll('.id-colbg').forEach(function (b) { b.style.height = maxY + 'px'; });
    } else {
      // 자리가 없는 카드는 목차별 줄 자리에 놓는다
      var ys2 = S.cats.map(function () { return 16; }), allIdx = {}; S.cats.forEach(function (c, i) { allIdx[c.id] = i; });
      nodes.sort(function (a, b) { return (a.it.o || a.it.ts) - (b.it.o || b.it.ts); }).forEach(function (o) {
        var it = o.it;
        if (it.x == null || it.y == null) { var i = allIdx[cat(it.cat).id] || 0; it.x = colX(i); it.y = ys2[i]; ys2[i] += o.n.offsetHeight + 12; it._auto = 1; }
        o.n.style.left = it.x + 'px'; o.n.style.top = it.y + 'px';
        maxX = Math.max(maxX, it.x + CW + 40); maxY = Math.max(maxY, it.y + o.n.offsetHeight + 40);
      });
    }
    var W = Math.max(maxX + 200, boardEl.clientWidth / view.zoom), H = Math.max(maxY + 200, boardEl.clientHeight / view.zoom);
    world.style.width = W + 'px'; world.style.height = H + 'px';
    // 크기 줄였을 때 스크롤 범위를 맞춘다
    world.style.marginRight = (W * view.zoom - W) + 'px'; world.style.marginBottom = (H * view.zoom - H) + 'px';
  }
  function cardEl(it) {
    var c = cat(it.cat);
    var n = h('div', { cls: 'id-card', style: '--c:' + c.c, 'data-id': it.id });
    var t = h('div', { cls: 't', text: it.t });
    n.append(h('div', { cls: 'k' }, h('b', { text: c.name }), h('span', { text: X.when(it.up || it.ts) })), t,
      h('div', { cls: 'f' },
        h('button', { text: '고치기', onclick: function (e) { e.stopPropagation(); edit(n, it); } }),
        h('button', { text: '목차', title: '목차 바꾸기', onclick: function (e) { e.stopPropagation(); moveDlg(it); } }),
        (function () {
          if (!DEEP) return '';
          var st = sendSt(it);
          if (st === 'wait') return h('button', { text: '판 보내기 취소', title: '아직 판에 들어가기 전입니다', onclick: function (e) { e.stopPropagation(); unsend(it); } });
          return h('button', { text: st === 'done' ? '판으로 또' : '판으로', title: st === 'done' ? '판에 이미 보냈습니다. 고친 글로 새 카드를 하나 더 보냅니다(판에 있는 카드는 그대로)' : '큰 그림 판(화이트보드)으로 보냅니다', onclick: function (e) { e.stopPropagation(); sendCards([it]); } });
        })(),
        h('button', { text: '폐기', title: '폐기함으로 보냅니다(되살릴 수 있음)', onclick: function (e) { e.stopPropagation(); discard(it); } })));
    var st0 = DEEP ? sendSt(it) : '';
    if (st0) n.insertBefore(h('div', { cls: 'id-send ' + st0, text: st0 === 'wait' ? '큰 그림 판으로 보낼 차례 · 대기 중' : '큰 그림 판에 보냄 ✓ ' + X.when((lastDone(it) || {}).ts) }), t);
    n.addEventListener('dblclick', function (e) { if (!e.target.closest('button,textarea,select,input')) edit(n, it); });
    dragCard(n, it);
    return n;
  }
  function edit(n, it) {
    if (n.classList.contains('ed')) return;
    n.classList.add('ed');
    var sel = cat(it.cat).id;
    var ta = h('textarea', { cls: 'sx-ta' }); ta.value = it.t;
    var pick = h('select', { cls: 'sx-sel', style: 'font-size:12px;padding:3px 6px' }, S.cats.map(function (c) { return h('option', { value: c.id, text: c.name }); }));
    pick.value = sel;
    var done = function (keep) {
      if (keep) {
        var v = ta.value.trim(); if (!v) { ta.focus(); return; }
        var moved = pick.value !== cat(it.cat).id;
        if (v !== it.t || moved) { it.t = v; if (moved) { it.cat = pick.value; it.o = Date.now(); delete it.x; delete it.y; } it.up = Date.now(); save('고쳤습니다'); X.emit('ideas'); }
      }
      draw();
    };
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); done(true); } if (e.key === 'Escape') done(false); });
    n.replaceChildren(h('div', { cls: 'k' }, h('b', { text: '고치는 중' })), ta,
      h('div', { style: 'display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap' }, pick,
        h('button', { cls: 'sx-btn sm pri', text: '저장', onclick: function () { done(true); } }), h('button', { cls: 'sx-btn sm', text: '취소', onclick: function () { done(false); } })));
    setTimeout(function () { ta.focus(); }, 20);
  }
  function moveDlg(it) {
    var sel = cat(it.cat).id;
    X.dlg('목차 바꾸기', h('div', null, h('p', { style: 'margin:0 0 10px;font-size:13px;white-space:pre-wrap', text: it.t.slice(0, 160) }), catPicker(sel, function (s) { sel = s; })),
      [['취소'], ['옮기기', function () { if (sel !== cat(it.cat).id) { it.cat = sel; it.o = Date.now(); it.up = Date.now(); delete it.x; delete it.y; save('목차를 바꿨습니다 · ' + cat(sel).name); X.emit('ideas'); draw(); } }, 1]]);
  }
  function discard(it) {
    it.drop = true; it.dropTs = Date.now(); save(); X.emit('ideas'); draw();
    undoToast('폐기함으로 보냈습니다', function () { it.drop = false; delete it.dropTs; save('되살렸습니다'); X.emit('ideas'); draw(); });
  }
  function undoToast(msg, undo) {
    var b = h('div', { cls: 'sx-toast on', role: 'status', style: 'display:flex;gap:12px;align-items:center;bottom:70px' }, msg, h('button', { cls: 'sx-btn sm', text: '되돌리기', onclick: function () { undo(); b.remove(); } }));
    document.body.append(b); setTimeout(function () { b.remove(); }, 7000);
  }
  function trashDlg() {
    var box = h('div');
    function fill() {
      box.replaceChildren();
      var l = dropped();
      if (!l.length) { box.append(h('div', { cls: 'sx-empty', text: '폐기함이 비어 있습니다' })); return; }
      box.append(h('p', { style: 'margin:0 0 8px;font-size:12.5px;color:var(--ink3)', text: '폐기한 카드는 판에 안 보이고 회의 AI에도 전하지 않습니다. 되살리면 원래 목차로 돌아갑니다.' }));
      l.forEach(function (it) {
        box.append(h('div', { cls: 'sx-li', style: 'align-items:flex-start' },
          h('div', { style: 'flex:1' }, h('div', { cls: 't', style: 'white-space:pre-wrap', text: it.t }), h('div', { cls: 's', text: cat(it.cat).name + ' · 폐기 ' + X.when(it.dropTs) })),
          h('div', { style: 'display:flex;gap:6px' },
            h('button', { cls: 'sx-btn sm', text: '되살리기', onclick: function () { it.drop = false; delete it.dropTs; save('되살렸습니다'); X.emit('ideas'); fill(); draw(); } }),
            h('button', { cls: 'sx-btn sm', text: '완전히 지우기', onclick: function () { X.ok('이 카드를 완전히 지울까요? 되돌릴 수 없습니다.\n\n' + it.t.slice(0, 120), function () { delete S.items[it.id]; save('지웠습니다'); fill(); draw(); }, '지우기'); } }))));
      });
    }
    fill();
    X.dlg('폐기함', box, [['닫기']]);
  }
  function catDlg() {
    var box = h('div');
    function fill() {
      box.replaceChildren(h('p', { style: 'margin:0 0 8px;font-size:12.5px;color:var(--ink3)', text: '이름을 고치면 바로 저장됩니다. 목차를 지우면 그 안의 카드는 「기타」(없으면 맨 아래 목차)로 옮겨집니다.' }));
      S.cats.forEach(function (c, i) {
        var n = live().filter(function (it) { return cat(it.cat).id === c.id; }).length;
        var inp = h('input', { cls: 'sx-input', value: c.name, style: 'flex:1;min-width:120px' });
        inp.addEventListener('change', function () { var v = inp.value.trim(); if (v && v !== c.name) { c.name = v; save('목차 이름을 바꿨습니다'); X.emit('ideas'); draw(); } else inp.value = c.name; });
        var col = h('input', { type: 'color', value: c.c, style: 'width:34px;height:30px;border:0;background:none;padding:0' });
        col.addEventListener('change', function () { c.c = col.value; save(); draw(); });
        box.append(h('div', { style: 'display:flex;gap:6px;align-items:center;margin:5px 0' }, col, inp, h('span', { style: 'font-size:12px;color:var(--ink3);width:44px', text: n + '장' }),
          h('button', { cls: 'sx-btn sm', text: '↑', disabled: i === 0, onclick: function () { S.cats.splice(i - 1, 0, S.cats.splice(i, 1)[0]); save(); fill(); draw(); } }),
          h('button', { cls: 'sx-btn sm', text: '↓', disabled: i === S.cats.length - 1, onclick: function () { S.cats.splice(i + 1, 0, S.cats.splice(i, 1)[0]); save(); fill(); draw(); } }),
          h('button', { cls: 'sx-btn sm', text: '지우기', disabled: S.cats.length < 2, onclick: function () {
            X.ok('「' + c.name + '」 목차를 지울까요?' + (n ? '\n안의 카드 ' + n + '장은 다른 목차로 옮겨집니다.' : ''), function () {
              S.cats.splice(i, 1);
              var to = S.cats.filter(function (x) { return x.name === '기타'; })[0] || S.cats[S.cats.length - 1];
              Object.keys(S.items).forEach(function (k) { if (S.items[k].cat === c.id) { S.items[k].cat = to.id; delete S.items[k].x; delete S.items[k].y; } });
              delete view.pick[c.id]; keepView(); save('목차를 지웠습니다'); X.emit('ideas'); fill(); draw();
            }, '지우기');
          } })));
      });
      var add = h('div', { cls: 'id-chips', style: 'margin-top:10px' }, h('button', { cls: 'id-chip add', text: '+ 목차 추가', onclick: function () { addCatInline(add, function () { fill(); draw(); }); } }));
      box.append(add);
    }
    fill();
    X.dlg('목차 편집', box, [['닫기']]);
  }

  /* 끌기: 카드 */
  function dragCard(n, it) {
    n.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || n.classList.contains('ed') || e.target.closest('button,textarea,select,input')) return;
      e.stopPropagation();
      var sx = e.clientX, sy = e.clientY, ox = parseFloat(n.style.left) || 0, oy = parseFloat(n.style.top) || 0, moved = false, hot = null;
      function mv(ev) {
        var dx = (ev.clientX - sx) / view.zoom, dy = (ev.clientY - sy) / view.zoom;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        if (!moved) { try { n.setPointerCapture(ev.pointerId); } catch (x) { } }
        moved = true; n.classList.add('drag');
        n.style.left = Math.max(0, ox + dx) + 'px'; n.style.top = Math.max(0, oy + dy) + 'px';
        if (view.mode === 'col') {
          var c = colAt(ox + dx + CW / 2);
          world.querySelectorAll('.id-colbg').forEach(function (b) { b.classList.toggle('hot', !!c && b.getAttribute('data-col') === c.id); });
          hot = c;
        }
      }
      function up() {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        n.classList.remove('drag');
        if (!moved) return;
        var nx = parseFloat(n.style.left) || 0, ny = parseFloat(n.style.top) || 0;
        if (view.mode === 'free') { it.x = Math.round(nx); it.y = Math.round(ny); delete it._auto; save(); draw(); return; }
        if (!hot) { draw(); return; }
        // 그 줄 안에서 놓은 높이에 맞춰 순서를 정한다
        var mates = shown().filter(function (o) { return o.id !== it.id && cat(o.cat).id === hot.id; }).sort(function (a, b) { return (a.o || a.ts) - (b.o || b.ts); });
        var tops = mates.map(function (o) { var m = world.querySelector('.id-card[data-id="' + o.id + '"]'); return m ? parseFloat(m.style.top) + m.offsetHeight / 2 : 0; });
        var k = 0; while (k < tops.length && tops[k] < ny + 20) k++;
        var before = mates[k - 1], after = mates[k];
        var lo = before ? (before.o || before.ts) : (after ? (after.o || after.ts) - 1000 : Date.now());
        var hi = after ? (after.o || after.ts) : lo + 2000;
        var changed = cat(it.cat).id !== hot.id;
        it.cat = hot.id; it.o = (lo + hi) / 2; if (changed) { it.up = Date.now(); delete it.x; delete it.y; }
        save(changed ? '목차를 바꿨습니다 · ' + hot.name : ''); if (changed) X.emit('ideas'); draw();
      }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  }
  function colAt(x) {
    var cats = shownCats();
    for (var i = 0; i < cats.length; i++) if (x >= colX(i) - GAP / 2 && x < colX(i) + CW + GAP / 2) return cats[i];
    return null;
  }
  /* 끌기: 빈 곳 → 판 움직이기 */
  function panBoard(b) {
    b.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('.id-card,button,input,textarea,select')) return;
      var sx = e.clientX, sy = e.clientY, l = b.scrollLeft, t = b.scrollTop;
      b.classList.add('pan'); try { b.setPointerCapture(e.pointerId); } catch (x) { }
      function mv(ev) { b.scrollLeft = l - (ev.clientX - sx); b.scrollTop = t - (ev.clientY - sy); }
      function up() { b.classList.remove('pan'); b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); }
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
  }

  /* ---------- 홈 칸 · 어디서나 담기 ---------- */
  function homeCard() {
    var box = document.getElementById('sx-h-idea'); if (!box) return;
    load().then(function () {
      var sel = lastCat();
      var ta = h('textarea', { cls: 'sx-ta', placeholder: '떠오른 생각 바로 적기 (Ctrl+Enter = 담기)', style: 'width:100%;box-sizing:border-box;min-height:58px;resize:vertical;font-size:13px' });
      var put = function () { if (!ta.value.trim()) { ta.focus(); return; } addItem(ta.value, sel); ta.value = ''; };
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); put(); } });
      var recent = h('div', { cls: 'id-recent', style: 'margin-top:10px' });
      live().sort(function (a, b) { return (b.up || b.ts) - (a.up || a.ts); }).slice(0, 4).forEach(function (it) {
        var c = cat(it.cat);
        recent.append(h('div', { cls: 'sx-li', onclick: function () { X.go('idea'); } }, h('div', null, h('div', { cls: 't', text: it.t.slice(0, 70) }), h('div', { cls: 's' }, h('span', { style: 'color:' + c.c + ';font-weight:700', text: c.name }), ' · ' + X.when(it.up || it.ts)))));
      });
      if (!live().length) recent.append(h('div', { cls: 'sx-note', text: '아직 담은 생각이 없습니다' }));
      box.replaceChildren(ta, h('div', { style: 'margin-top:8px' }, catPicker(sel, function (s) { sel = s; })),
        h('div', { style: 'display:flex;gap:6px;margin-top:8px' }, h('button', { cls: 'sx-btn sm pri', text: '담기', onclick: put }), h('button', { cls: 'sx-btn sm', text: '카드로 펼쳐 보기 →', onclick: function () { X.go('idea'); } })), recent);
    }, function () { box.replaceChildren(h('div', { cls: 'sx-note', text: '보관함을 불러오지 못했습니다' })); });
  }
  X.on('homeFill', homeCard);
  X.on('ideas', function () { if (X.cur().v === 'home') homeCard(); });

  function fab() {
    if (document.getElementById('id-fab')) return;
    document.body.append(h('button', { id: 'id-fab', title: '생각 담기 (Ctrl+Shift+I)', html: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>생각 담기', onclick: function () { capture(); } }));
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.code === 'KeyI')) { e.preventDefault(); capture(String(window.getSelection ? window.getSelection() : '').trim().slice(0, 2000)); }
    });
  }
  if (document.body) fab(); else document.addEventListener('DOMContentLoaded', fab);

  /* 회의 AI에 전하는 글: 작가 생각 · 확정 아님 */
  function notes() {
    if (!S) return '';
    var l = live().sort(function (a, b) { return (b.up || b.ts) - (a.up || a.ts); }).slice(0, 60);
    if (!l.length) return '';
    return '[작가 생각 보관함 · 확정 아님 — 존중하되 확정 설정처럼 쓰지 말 것]\n' + l.map(function (it) { return '- [' + cat(it.cat).name + '] ' + it.t.replace(/\s+/g, ' ').slice(0, 300); }).join('\n');
  }
  X.ideas = { ready: load, notes: notes, capture: capture, send: sendCards };
  load().catch(function () { });

  X.register('idea', {
    mount: function (root) { Promise.all([load().catch(function () { }), qLoad()]).then(function () { mount(root); draw(); }); },
    show: function () { Promise.all([load(true).catch(function () { }), qLoad()]).then(function () { if (el) draw(); }); }
  });
  X.tile('idea', function (b) { load().then(function () { b.append(h('div', { cls: 'sx-note', text: '카드 ' + live().length + '장 · 목차 ' + S.cats.length + '개' })); }, function () { }); });
})();
