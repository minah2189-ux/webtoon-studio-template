/* 원작·각색 비교 — 소재 하나를 다섯 줄로 나란히
   ① 원작 원문·주요 대사(원작 색인에서 찾음) ② 웹툰에서 이미 쓴 것(글콘티 요약)
   ③ 기존 각색 방향 · 원작의 문제점(분석표 원문) ④ 새로 제안된 것(설계판의 AI 제안·검토 카드)
   ⑤ 내가 조합 중(작가가 고르고 고친 것)
   ①②의 처리(유지·변형·이동·통합·삭제)는 작가가 고른 것만 저장되고, 바꿀 때마다 기록이 남는다(kv/cmp). AI는 처리를 정하지 않는다.
   오리지널 작품(WORK.origin === false)이면 안내 한 줄만 보인다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h, S1 = (X.data && X.data.s1) || { sum: {} };
  var W = window.WORK || {};
  var NO_ORIGIN = W.origin === false;
  var OLAST = +W.originLast || 0, WLAST = +W.last || 0;
  var OR_RANGE = OLAST ? '원작 1~' + OLAST + '화' : '원작';
  var WT_RANGE = WLAST ? '웹툰 1~' + WLAST + '화' : '웹툰';
  document.head.append(h('style', { text: [
    '.cp-cols{display:grid;grid-template-columns:repeat(5,minmax(220px,1fr));gap:10px;overflow-x:auto;padding-bottom:6px;align-items:start}',
    '.cp-col{border:1px solid var(--line);border-radius:14px;background:var(--panel);min-width:0;display:flex;flex-direction:column;max-height:calc(100vh - 250px)}',
    '.cp-col>.cp-hd{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:800;font-size:13.5px}',
    '.cp-col>.cp-hd i{width:10px;height:10px;border-radius:3px;display:inline-block}',
    '.cp-col>.cp-hd small{font-weight:400;color:var(--mut);margin-left:auto}',
    '.cp-col>.cp-bd{overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:8px}',
    '.cp-it{border:1px solid var(--line);border-radius:10px;padding:7px 9px;font-size:12.8px;line-height:1.6;background:var(--panel2,var(--panel))}',
    '.cp-it .h{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:3px}',
    '.cp-it .t{white-space:pre-wrap;word-break:break-word;max-height:9.6em;overflow:hidden}',
    '.cp-it.open .t{max-height:none}',
    '.cp-it .a{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;align-items:center}',
    '.cp-it select{font-family:inherit;font-size:11.5px;border:1px solid var(--line2);border-radius:7px;padding:2px 4px;background:var(--panel);color:var(--ink)}',
    '.cp-flow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 12px;font-size:12px}',
    '.cp-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px}',
    '.cp-top input{font-family:inherit;font-size:13.5px;border:1px solid var(--line2);border-radius:9px;padding:6px 9px;background:var(--panel);color:var(--ink);min-width:260px}'
  ].join('\n') }));

  var COLS = [['o', '원작 원문·주요 대사', '#8f6fd6'], ['w', '웹툰에서 이미 쓴 것', '#6f9ae8'], ['a', '기존 각색 방향 · 원작의 문제점', '#c9a75e'], ['p', '새로 제안된 것', '#cc7350'], ['m', '내가 조합 중', '#5b4db0']];
  var PROC = ['미정', '유지', '변형', '이동', '통합', '삭제'];
  var PRESET = W.hero && W.hero !== '주인공' ? [W.hero] : [];
  var D = null, root, qIn, cols = {}, flow, aiBox, cur = '';
  function tid(q) { return 't_' + q.replace(/\s+/g, '_').slice(0, 40); }
  function topic() { return (D.topics || []).filter(function (t) { return t.id === cur; })[0]; }
  function dec(key) { var t = (D.dec || {})[cur] || {}; return t[key] || { v: '미정', hist: [] }; }
  function setDec(key, v) {
    D.dec = D.dec || {}; D.dec[cur] = D.dec[cur] || {};
    var o = D.dec[cur][key] || { v: '미정', hist: [] };
    o.hist = (o.hist || []).concat([{ from: o.v, to: v, ts: Date.now(), who: '작가' }]); o.v = v; D.dec[cur][key] = o; X.store.save('cmp');
  }
  function mine() { D.mine = D.mine || {}; D.mine[cur] = D.mine[cur] || []; return D.mine[cur]; }
  function terms(q) { return String(q || '').split(/[\s,·]+/).filter(function (w) { return w.length >= 1; }); }
  function hitAll(text, ts) { return ts.every(function (w) { return text.indexOf(w) >= 0; }); }

  function build(el) {
    root = el;
    qIn = h('input', { type: 'search', placeholder: '소재 (예: 인물 이름, 사건, 물건)' });
    qIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') openTopic(qIn.value.trim()); });
    var sel = h('select', { cls: 'sx-sel', title: '저장된 소재', onchange: function () { if (sel.value) openTopic((D.topics.filter(function (t) { return t.id === sel.value; })[0] || {}).q); } });
    root._sel = sel;
    var pre = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px' }, PRESET.map(function (p) { return h('button', { cls: 'sx-chip', style: 'cursor:pointer', text: p, onclick: function () { openTopic(p); } }); }));
    flow = h('div', { cls: 'cp-flow' });
    var grid = h('div', { cls: 'cp-cols' });
    COLS.forEach(function (c) {
      var bd = h('div', { cls: 'cp-bd' }), cnt = h('small');
      grid.append(h('div', { cls: 'cp-col' }, h('div', { cls: 'cp-hd' }, h('i', { style: 'background:' + c[2] }), c[1], cnt), bd));
      cols[c[0]] = { bd: bd, cnt: cnt };
    });
    aiBox = h('div', { style: 'margin-top:14px' });
    // 원작 결말과 각색 총평 (craft 자료가 있을 때만)
    var rvBox = h('details', { cls: 'sx-card', style: 'margin:0 0 12px' });
    fetch('../craft/' + encodeURIComponent('원작결말_각색총평.json'), { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (R) {
      if (!R) { rvBox.remove(); return; }
      if (R.fix) rvBox.before(h('p', { cls: 'sx-note', style: 'margin:0 0 8px;padding:8px 12px;border-left:4px solid #7c5cff;background:rgba(124,92,255,.08);font-weight:600', text: '⚠️ ' + R.fix }));
      rvBox.append(h('summary', { cls: 'sx-hd', style: 'cursor:pointer' }, h('span', { text: '📝 ' + R.title + ' ' }), h('span', { cls: 'sx-tg wip', text: 'Claude 의견 · ' + R.date + ' · 확정 아님' })));
      var bd = h('div', { cls: 'sx-bd' }, h('p', { cls: 'sx-note', text: (R.by || '') + ' · 근거: ' + (R.basis || '') }));
      (R.sections || []).forEach(function (sec) {
        bd.append(h('h3', { style: 'margin:14px 0 6px;font-size:15px', text: sec.h }));
        var tb = h('tbody');
        sec.items.forEach(function (it) { tb.append(h('tr', null, h('td', { style: 'white-space:nowrap;font-weight:700;vertical-align:top', text: it[0] }), h('td', { style: 'line-height:1.65', text: it[1] }), h('td', { cls: 'sx-muted', style: 'font-size:12px;vertical-align:top', text: it[2] || '' }))); });
        bd.append(h('div', { style: 'overflow:auto' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, ['항목', '내용', '근거'].map(function (t) { return h('th', { text: t }); }))), tb)));
      });
      rvBox.append(bd);
    }).catch(function () { rvBox.remove(); });
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '원작·각색 비교' }), h('span', { cls: 'sx-sub', text: '소재 하나를 다섯 줄로 나란히 · 원작의 문제점과 각색판의 개선 방향' })),
rvBox,
            h('div', { cls: 'cp-top' }, qIn, h('button', { cls: 'sx-btn pri', text: '나란히 보기', onclick: function () { openTopic(qIn.value.trim()); } }), sel), pre, flow, grid,
      h('p', { cls: 'sx-note', text: '①②의 처리(유지·변형·이동·통합·삭제)는 작가가 고른 것만 저장되고 바꿀 때마다 기록이 남습니다. ③은 넣어 둔 분석표 원문입니다. ④는 설계판의 AI 제안·검토 카드입니다. 아무것도 확정되지 않습니다.' }),
      aiBox);
  }
  function drawSel() {
    var s = root._sel; s.replaceChildren(h('option', { value: '', text: '저장된 소재 (' + (D.topics || []).length + ')' }));
    (D.topics || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).forEach(function (t) { var o = h('option', { value: t.id, text: t.q + (D.mine && D.mine[t.id] && D.mine[t.id].length ? ' · 조합 ' + D.mine[t.id].length : '') }); if (t.id === cur) o.selected = true; s.append(o); });
  }
  function openTopic(q) {
    q = String(q || '').trim(); if (!q) return;
    qIn.value = q; cur = tid(q);
    D.topics = D.topics || [];
    var t = topic();
    if (!t) { D.topics.push({ id: cur, q: q, ts: Date.now() }); } else t.ts = Date.now();
    D.last = cur; X.store.save('cmp');
    drawSel(); fill(q);
  }
  function item(key, chip, text, opts) {
    opts = opts || {};
    var d = dec(key);
    var t = h('div', { cls: 't', text: text });
    var el = h('div', { cls: 'cp-it' }, h('div', { cls: 'h' }, chip, opts.tag || null), t);
    var a = h('div', { cls: 'a' });
    if (opts.proc) {
      var s = h('select', { 'aria-label': '처리', title: '작가가 고른 처리' }, PROC.map(function (p) { return h('option', { value: p, text: p }); }));
      s.value = d.v;
      s.addEventListener('change', function () { setDec(key, s.value); X.toast('처리 「' + s.value + '」 · 기록에 남았습니다'); el.querySelector('.ph') && (el.querySelector('.ph').textContent = histLine(key)); });
      a.append(s);
    }
    a.append(h('button', { cls: 'sx-btn sm gh', text: '조합에 넣기', onclick: function () { addMine(text, opts.src || chip.textContent); } }));
    if (opts.more) a.append(opts.more);
    if (text.length > 220) a.append(h('button', { cls: 'sx-btn sm gh', text: '펼치기', onclick: function (e) { el.classList.toggle('open'); e.target.textContent = el.classList.contains('open') ? '접기' : '펼치기'; } }));
    el.append(a);
    if (opts.proc && d.hist && d.hist.length) el.append(h('div', { cls: 'sx-note ph', text: histLine(key) }));
    X.pickable(t, { src: (opts.src || chip.textContent) + ' · 원작·각색 비교 「' + qIn.value + '」', kind: opts.kind || 'adapt', lane: '회의에서 담은 것' });
    return el;
  }
  function histLine(key) { var d = dec(key), x = d.hist[d.hist.length - 1]; return x ? '처리 바뀐 기록 ' + d.hist.length + '건 · 마지막 ' + X.when(x.ts) + ' ' + x.from + '→' + x.to : ''; }
  function fill(q) {
    var ts = terms(q);
    Object.keys(cols).forEach(function (k) { cols[k].bd.replaceChildren(); cols[k].cnt.textContent = ''; });
    flow.replaceChildren();
    // ① 원작
    cols.o.bd.append(h('div', { cls: 'sx-note', text: OR_RANGE + '에서 찾는 중… (처음 한 번은 몇 초)' }));
    var findP = window.LIVE && window.LIVE.find ? window.LIVE.find(q, '원작', 14) : new Promise(function (res) { X.on('live', function (t) { if (t === 'ready' && window.LIVE.find) res(window.LIVE.find(q, '원작', 14)); }); });
    findP.then(function (hits) {
      if (qIn.value !== q) return;
      cols.o.bd.replaceChildren(); cols.o.cnt.textContent = hits.length + '곳';
      if (!hits.length) cols.o.bd.append(h('div', { cls: 'sx-note', text: '원작에서 찾지 못했습니다' }));
      var eps = [];
      hits.sort(function (a, b) { return epOf(a.ref) - epOf(b.ref); }).forEach(function (x) {
        var n = epOf(x.ref); if (n && eps.indexOf(n) < 0) eps.push(n);
        cols.o.bd.append(item('o:' + x.ref, X.srcChip(x.ref.replace(/\s*\(\d+\/\d+\)$/, '')), x.snippet.replace(/\s+/g, ' '), { proc: true, src: x.ref, kind: 'orig', more: h('button', { cls: 'sx-btn sm gh', text: '원문', onclick: function () { window.LIVE.read(x.ref).then(function (t) { X.dlg(x.ref, h('div', { style: 'white-space:pre-wrap;font-size:13.5px;line-height:1.75', text: t })); }); } }) }));
      });
      flow.replaceChildren(h('b', { text: '원작 흐름' }));
      eps.forEach(function (n, i) { if (i) flow.append('→'); flow.append(h('span', { cls: 'sx-src o', text: '원작 ' + n + '화' })); });
    }, function () { cols.o.bd.replaceChildren(h('div', { cls: 'sx-note', text: '원작 색인을 읽지 못했습니다' })); });
    // ② 웹툰
    var wn = Object.keys(S1.sum || {}).map(Number).sort(function (a, b) { return a - b; }).filter(function (n) { return hitAll(S1.sum[n], ts); });
    if (wn.length < 3 && ts.length > 1) wn = Object.keys(S1.sum || {}).map(Number).map(function (n) { return [ts.filter(function (w) { return S1.sum[n].indexOf(w) >= 0; }).length, n]; }).filter(function (x) { return x[0]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, 24).map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; });
    cols.w.cnt.textContent = wn.length + '화';
    if (!wn.length) cols.w.bd.append(h('div', { cls: 'sx-note', text: (Object.keys(S1.sum || {}).length ? WT_RANGE + ' 요약에서 찾지 못했습니다' : '아직 글콘티 요약 자료가 없어요 · 글콘티를 넣으면 여기서 찾습니다') }));
    wn.forEach(function (n) { cols.w.bd.append(item('w:' + n, X.srcChip('웹툰 ' + n + '화'), S1.sum[n], { proc: true, src: '웹툰 ' + n + '화 글콘티', kind: 'adapt', more: h('button', { cls: 'sx-btn sm gh', text: '설계판', onclick: function () { X.go('plan', { ep: n }); } }) })); });
    // ③ 기존 각색 방향 · 원작의 문제점
    var rs = X.refs.match(q, X.refs.forUse('cmp').concat(X.refs.forUse('char'))).filter(function (r, i, a) { return a.indexOf(r) === i; }).slice(0, 30);
    cols.a.cnt.textContent = rs.length + '줄';
    if (!rs.length) cols.a.bd.append(h('div', { cls: 'sx-note', text: '기존 분석표에서 겹치는 줄이 없습니다' }));
    rs.forEach(function (r) { cols.a.bd.append(X.refs.card(r, { compact: true, pickLabel: '조합에 넣기', pick: function (rr) { addMine(rr.cells.map(function (c, i) { return (rr.head[i] ? rr.head[i] + ': ' : '') + c; }).join('\n'), '과거 분석 · ' + rr.kind); } })); });
    // ④ 새로 제안된 것
    X.board.ready().then(function () {
      if (qIn.value !== q) return;
      var ns = Object.keys(window.SB.notes).map(function (k) { return window.SB.notes[k]; }).filter(function (n) { var tx = (n.title || '') + ' ' + (n.text || ''); return !n.del && (n.kind === 'ai' || n.kind === 'review') && (hitAll(tx, ts) || ts.filter(function (w) { return tx.indexOf(w) >= 0; }).length >= Math.max(1, ts.length - 1)); }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 30);
      cols.p.cnt.textContent = ns.length + '장';
      if (!ns.length) cols.p.bd.append(h('div', { cls: 'sx-note', text: '설계판에 이 소재의 AI 제안이 없습니다. 아래 「AI별 의견」으로 받을 수 있습니다.' }));
      ns.forEach(function (n) { cols.p.bd.append(item('p:' + n.id, X.srcChip((n.src || 'AI 제안').slice(0, 40)), (n.title ? n.title + '\n' : '') + (n.text || ''), { tag: X.tag(n.st || 'dis'), src: n.src, kind: 'ai', more: h('button', { cls: 'sx-btn sm gh', text: '설계판', onclick: function () { X.go('plan', { note: n.id }); } }) })); });
    });
    drawMine();
    // AI 의견
    aiBox.replaceChildren(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: 'AI별 의견 · 충돌 검사와 개선 방향' }), h('div', { cls: 'sx-bd' }, X.aiPanel({
      key: 'cmp:' + cur, kind: 'cmp', title: '원작·각색 비교 「' + q + '」', src: '원작·각색 비교 「' + q + '」', lane: '회의에서 담은 것',
      task: '작품 「' + (W.title || '') + '」. 소재 「' + q + '」에 대해 원작' + (W.originTitle ? '(' + W.originTitle + ')' : '') + '과 웹툰 각색(' + (WLAST ? '1~' + WLAST + '화' : '글콘티') + ')·기존 각색 방향을 비교하라. 1) 원작의 매력과 즉각적 보상 중 반드시 지킬 것 2) 원작의 구조적 문제·서사 공백 3) 웹툰에서 이미 바뀐 점과 그 효과 4) 기존 각색 방향과 부딪히는 곳 5) 유지·변형·이동·통합·삭제 중 무엇이 좋을지 근거와 함께(결정은 작가가 한다).',
      material: function () { return colText(); }
    }))));
  }
  function epOf(ref) { var m = /원작\s*(?:제)?\s*(\d+)/.exec(ref || ''); return m ? +m[1] : 0; }
  function colText() {
    var out = [];
    COLS.forEach(function (c) {
      var t = [].slice.call(cols[c[0]].bd.querySelectorAll('.cp-it,.sx-ref')).map(function (e) { return '- ' + e.textContent.replace(/\s+/g, ' ').slice(0, 600); });
      out.push('## ' + c[1] + '\n' + (t.join('\n') || '(없음)'));
    });
    return out.join('\n\n');
  }
  function addMine(text, src) {
    mine().push({ id: X.rid('m'), text: text, src: src || '', ts: Date.now(), hist: [] });
    X.store.save('cmp'); drawMine(); drawSel(); X.toast('「내가 조합 중」에 넣었습니다');
  }
  function drawMine() {
    var bd = cols.m.bd; bd.replaceChildren();
    var ms = mine();
    cols.m.cnt.textContent = ms.length + '개';
    if (!ms.length) bd.append(h('div', { cls: 'sx-note', text: '왼쪽 줄의 「조합에 넣기」나 글자를 긁어 고른 것을 모아 고칩니다.' }));
    ms.forEach(function (m, i) {
      var ta = h('textarea', { cls: 'sx-input', rows: 4, style: 'width:100%;font-size:12.8px' }); ta.value = m.text;
      bd.append(h('div', { cls: 'cp-it' }, h('div', { cls: 'h' }, X.tag('wip', '작업 중'), X.srcChip(String(m.src || '').slice(0, 40))), ta,
        h('div', { cls: 'a' },
          h('button', { cls: 'sx-btn sm', text: '저장', onclick: function () { if (ta.value === m.text) return; m.hist = (m.hist || []).concat([{ ts: Date.now(), prev: m.text }]).slice(-20); m.text = ta.value; X.store.save('cmp'); X.toast('저장 · 이전 글은 기록에'); } }),
          h('button', { cls: 'sx-btn sm gh', text: '설계판에', onclick: function () { X.board.add({ title: '[원작·각색 조합] ' + qIn.value + ' — ' + X.firstLine(m.text).slice(0, 40), text: m.text, src: '원작·각색 비교 「' + qIn.value + '」 · ' + (m.src || ''), kind: 'me', lane: '회의에서 담은 것', st: 'wip' }); } }),
          i ? h('button', { cls: 'sx-btn sm gh', text: '위로', onclick: function () { ms.splice(i - 1, 0, ms.splice(i, 1)[0]); X.store.save('cmp'); drawMine(); } }) : null,
          h('button', { cls: 'sx-btn sm gh', text: '빼기', onclick: function () { X.ok('조합에서 뺄까요? (기록에는 남습니다)', function () { D.out = (D.out || []).concat([Object.assign({ topic: cur, outTs: Date.now() }, m)]).slice(-200); ms.splice(i, 1); X.store.save('cmp'); drawMine(); }, '빼기'); } })),
        (m.hist || []).length ? h('div', { cls: 'sx-note', text: '고친 기록 ' + m.hist.length + '건' }) : null));
    });
    if (ms.length > 1) bd.append(h('button', { cls: 'sx-btn sm', text: 'Claude로 하나로 합치기', onclick: function () {
      var out = h('div', { cls: 'sx-note', text: 'Claude가 합치는 중…' });
      bd.append(out);
      X.ai.claude(X.ai.RULES + '\n\n=== 작가가 고른 조각 (소재 「' + qIn.value + '」) ===\n' + ms.map(function (m, i) { return (i + 1) + '. [' + m.src + ']\n' + m.text; }).join('\n\n') + '\n\n=== 할 일 ===\n이 조각들을 각색판의 한 방향(사건·선택·결과)으로 합쳐라. 원작 사실·웹툰에서 이미 쓴 것·제안을 구분하고, 살린 것/버린 것을 조각별 한 줄로. 끝에 「작업 중 제안 · 확정 아님」.', { onText: function (x) { out.className = ''; X.md(out, x.text); } })
        .then(function (t) { out.className = ''; X.md(out, t); out.append(h('button', { cls: 'sx-btn sm', text: '이 결과를 조합에 넣기', onclick: function () { addMine(t, 'Claude 합치기'); } })); }, function (e) { out.textContent = X.ai.errText(e); });
    } }));
  }

  X.register('cmp', {
    mount: function (el) {
      if (NO_ORIGIN) { el.append(h('p', { cls: 'sx-note', text: '오리지널 작품이라 이 화면은 쓰지 않아요' })); return; }
      build(el); X.store.get('cmp').then(function (d) { D = d; drawSel(); });
    },
    show: function (o) {
      if (NO_ORIGIN) return;
      X.store.get('cmp').then(function (d) {
        D = d;
        if (o && o.q) return openTopic(o.q);
        if (!cur) {
          var q0 = (topic() || {}).q || ((D.topics || []).filter(function (t) { return t.id === D.last; })[0] || {}).q || '';
          if (q0) openTopic(q0);
          else flow.replaceChildren(h('span', { cls: 'sx-note', text: '위 칸에 소재를 적고 「나란히 보기」를 누르세요.' }));
        }
      });
    }
  });
})();
