/* 설정 정리
   - 자료: craft/설정_정리.json ({note, groups:{코드:이름}, rows:[…], open:[…]}).
     원작이 있으면(WORK.origin) 원작 → 각색 비교 표, 오리지널이면 작품 설정 표로 보인다.
     AI 제안·미정은 표에 넣지 않고 맨 아래 「아직 정하지 않은 것」에 따로.
   - 회의에서 담은 쪽지 중 「확정 설정」은 「회의에서 확정한 설정」에, 「활용 후보」는 「확정 대기 정리안」에 보인다.
   - 작가 메모 칸: 줄마다 작가의 의문·판단을 적는다(kv/setnote {rows:{'분류|항목':{t,ts,hist}}}). 메모는 확정 설정이 아니다.
   - 주제별로 묶어 보기: 주제 아래 문장을 줄줄이 붙이는 좁은 보기(원작만 / 각색만 / 둘 다).
   - 처음 나온 화: r.first {o:{ep,ref,q}, w:{ep,ref,q}}. 없으면 표시하지 않는다.
   - 화면 글은 textContent 로만 넣는다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var W = window.WORK || {};
  function hasOrigin() { return W.origin !== false; }
  function setText(r) { return r.adapt || r.text || ''; }
  document.head.append(h('style', { text: [
    '.st-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0 10px}',
    '.st-top input{flex:1;min-width:200px;font:inherit;font-size:14px;padding:7px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card,var(--panel));color:var(--ink)}',
    '.st-top select{font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink)}',
    '.st-top input[type=checkbox]{flex:none;min-width:0;padding:0;width:auto}.st-top label{white-space:nowrap}',
    '.st-chips{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px}',
    '.st-chips button{font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer}',
    '.st-chips button.on{background:var(--acc);border-color:var(--acc);color:#fff}.st-chips button i{font-style:normal;opacity:.75;margin-left:4px;font-size:11px}',
    '.st-tb{width:100%;border-collapse:separate;border-spacing:0;font-size:13.2px;line-height:1.6}',
    '.st-tb th{position:sticky;top:64px;z-index:1;background:var(--soft);text-align:left;font-size:12px;color:var(--mut);padding:7px 9px;border-bottom:1px solid var(--line)}',
    '.st-tb td{vertical-align:top;padding:8px 9px;border-bottom:1px solid var(--line)}',
    '.st-tb tr.gr td{background:color-mix(in srgb,var(--acc) 9%,transparent);font-weight:800;font-size:13.5px;color:var(--acc)}',
    '.st-tb .it b{display:block;font-size:13.5px}.st-tb .it small{color:var(--mut);font-size:11.5px}',
    '.st-tb td.o{width:26%}.st-tb td.a{width:26%}.st-tb td.w{width:17%;color:var(--ink2)}',
    '.st-ch{display:inline-block;font-size:11.5px;font-weight:800;border-radius:999px;padding:1px 9px;white-space:nowrap}',
    '.st-ch.k0{background:color-mix(in srgb,#8a8fb0 20%,transparent);color:#4b4f70}',
    '.st-ch.k1{background:color-mix(in srgb,#6b5fd0 18%,transparent);color:#4d42a8}',
    '.st-ch.k2{background:color-mix(in srgb,#c9a75e 24%,transparent);color:#7d5f1c}',
    '.st-ch.k3{background:color-mix(in srgb,#b03a48 15%,transparent);color:#9b2f3c}',
    '.st-ch.k4{background:color-mix(in srgb,#3d9a6a 17%,transparent);color:#2c7a52}',
    '.st-ch.k5{background:color-mix(in srgb,#3d8a9a 17%,transparent);color:#2d6f7d}',
    '[data-theme=dark] .st-ch{color:#e4e2ff!important}',
    '.st-ev{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}.st-ev span,.st-ev button{font:inherit;font-size:11px;padding:0 7px;border-radius:999px;background:var(--soft);border:0;color:var(--ink2)}',
    '.st-ev button{cursor:pointer;color:var(--acc)}',
    '.st-cf{margin-top:6px;font-size:12px;color:#9b2f3c;background:color-mix(in srgb,#b03a48 9%,transparent);border-radius:8px;padding:4px 8px}',
    '[data-theme=dark] .st-cf{color:#f0a0aa}',
    '.st-st{font-size:11px;color:var(--mut);margin-top:4px}',
    '.st-sec{margin-top:16px}',
    '.st-views{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 8px}.st-views button{font:inherit;font-size:12.8px;padding:5px 12px;border-radius:9px;border:1px solid var(--line2);background:var(--panel);color:var(--ink);cursor:pointer}.st-views button.on{background:var(--acc);border-color:var(--acc);color:#fff}',
    '.st-first{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px;font-size:11px;color:var(--mut)}.st-first b{font-weight:700}',
    '.st-mb{font:inherit;font-size:11px;margin-top:5px;padding:1px 8px;border-radius:999px;border:1px dashed #c9a75e;background:none;color:#7d5f1c;cursor:pointer}',
    '.st-memo{background:color-mix(in srgb,#f3d27a 22%,var(--panel));border-left:4px solid #c9a75e;border-radius:0 10px 10px 0;padding:7px 11px;margin:6px 0 0;font-size:13px;line-height:1.65;white-space:pre-wrap}',
    '.st-memo .s{font-size:11px;color:var(--mut);margin-bottom:2px;white-space:normal}',
    '.st-tb tr.mr td{border-bottom:1px solid var(--line);padding-top:0}',
    '.st-ed textarea{width:100%;min-height:70px;font:inherit;font-size:13.5px;line-height:1.6;border:1px solid #c9a75e;border-radius:9px;padding:7px 10px;background:var(--panel);color:var(--ink);box-sizing:border-box}',
    '.st-ed .b{display:flex;gap:6px;margin-top:4px;align-items:center;flex-wrap:wrap}',
    '.st-tp{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.7}',
    '.st-tp td{border:1px solid var(--line);vertical-align:top;padding:8px 12px}',
    '.st-tp td.c{width:150px;background:var(--soft);font-weight:800;text-align:center;vertical-align:middle}',
    '.st-tp .h{font-weight:800;font-size:13.5px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}',
    '.st-tp .v{margin-top:4px}.st-tp .v i{font-style:normal;font-size:11px;font-weight:800;border-radius:6px;padding:0 6px;margin-right:6px}',
    '.st-tp .v.o i{background:color-mix(in srgb,#8a8fb0 22%,transparent);color:#4b4f70}.st-tp .v.a i{background:color-mix(in srgb,#6b5fd0 18%,transparent);color:#4d42a8}',
    '[data-theme=dark] .st-tp .v i{color:#e4e2ff}',
    '@media (max-width:760px){.st-tp td.c{width:76px;font-size:12px}}',
    '.st-n{border:1px solid var(--line);border-radius:12px;padding:9px 12px;margin:6px 0;background:var(--panel);font-size:13px;line-height:1.65}',
    '.st-n b{font-size:13.5px}.st-n .s{font-size:11.5px;color:var(--mut);margin:2px 0 4px}.st-n .t{white-space:pre-wrap}',
    '@media (max-width:860px){.st-tb thead{display:none}.st-tb,.st-tb tbody,.st-tb tr,.st-tb td{display:block;width:auto!important}.st-tb tr{border:1px solid var(--line);border-radius:12px;margin:8px 0;padding:4px 0}.st-tb td{border:0;padding:4px 10px}.st-tb td[data-l]:before{content:attr(data-l);display:block;font-size:11px;font-weight:800;color:var(--mut)}.st-tb tr.gr{border:0}}'
  ].join('\n') }));

  var CH = { '유지': 'k0', '변형': 'k1', '통합': 'k5', '대체': 'k2', '재배치': 'k2', '삭제': 'k3', '신규': 'k4', '아직 미등장': 'k0' };
  var GROUP = {};   // 갈래 이름은 자료(d.groups)에서 읽는다
  var meetEl = null;
  var D = null, loading = null, F = { q: '', g: '', ch: '', cf: false, mm: false, v: 't', side: 'oa' };
  try { var sv = JSON.parse(localStorage.getItem('st_view') || '{}'); if (sv.v) F.v = sv.v; if (sv.side) F.side = sv.side; } catch (e) { }
  function keyOf(r) { return (r.cat || '') + '|' + (r.item || ''); }
  var NOTE = null;
  function notes() { return X.store.get('setnote').then(function (d) { d.rows = d.rows || {}; NOTE = d; return d; }); }
  function memoOf(r) { return NOTE && NOTE.rows[keyOf(r)]; }
  function firstBox(r) {
    var f = Object.assign({}, r.first || {}), kids = [];
    if (!hasOrigin()) delete f.o;
    if (f.o) kids.push(h('span', null, h('b', { text: '처음 · ' }), X.epLink(f.o.ref || ('원작 ' + f.o.ep + '화'))));
    if (f.w) kids.push(h('span', null, h('b', { text: f.o ? ' ' : '처음 · ' }), X.epLink(f.w.ref || ('웹툰 ' + f.w.ep + '화'))));
    if (!kids.length) return null;
    var t = [f.o && f.o.q ? '원작: 「' + f.o.q + '」' : '', f.w && f.w.q ? '웹툰: 「' + f.w.q + '」' : '', f.note ? '메모: ' + f.note : ''].filter(Boolean).join('\n');
    var el = h('div', { cls: 'st-first', title: t }, kids); return el;
  }
  // 작가 메모: 보기·고치기. 고칠 때마다 이전 글을 hist 에 남긴다.
  // row 를 주면(표 보기) 단추만 칸 안에 두고, 메모 글·고치는 칸은 그 줄 아래 전체 폭 줄(row)에 펼친다.
  function memoBox(r, redraw, row) {
    var m = memoOf(r), wrap = h('div'), btnBox = row ? h('div') : wrap;
    function show(on) { if (row) row.style.display = on ? '' : 'none'; }
    function view() {
      wrap.replaceChildren(); if (row) btnBox.replaceChildren();
      if (m && m.t) wrap.append(h('div', { cls: 'st-memo' }, h('div', { cls: 's', text: '작가 메모 · ' + X.when(m.ts) + ' · 확정 설정 아님' }), h('div', { text: m.t })));
      btnBox.append(h('button', { cls: 'st-mb', text: m && m.t ? '✎ 메모 고치기' : '✎ 작가 메모', onclick: edit }));
      show(!!(m && m.t));
    }
    function edit() {
      var ta = h('textarea', { placeholder: '의문·판단을 자유롭게 (예: 앞 화 설명과 맞지 않는 것 같음, 확인 필요)' }); ta.value = (m && m.t) || '';
      show(true); if (row) btnBox.replaceChildren();
      wrap.replaceChildren(h('div', { cls: 'st-ed' }, ta, h('div', { cls: 'b' },
        h('button', { cls: 'sx-btn sm', text: '저장', onclick: function () {
          var t = ta.value.trim(), k = keyOf(r), old = NOTE.rows[k];
          if (!t && !old) { view(); return; }
          var hist = (old && old.hist) || []; if (old && old.t) hist = hist.concat([{ t: old.t, ts: old.ts }]).slice(-20);
          NOTE.rows[k] = { t: t, ts: Date.now(), hist: hist }; m = NOTE.rows[k];
          X.store.save('setnote'); X.toast('작가 메모를 저장했습니다'); if (redraw) redraw(); else view();
        } }),
        h('button', { cls: 'sx-btn sm gh', text: '취소', onclick: view }),
        h('span', { cls: 'sx-note', text: '메모는 이 줄에만 붙고, 설정 표 내용은 바뀌지 않습니다' }))));
      ta.focus();
    }
    if (row) row.firstChild.append(wrap);
    view(); return btnBox;
  }
  function load() {
    if (D) return Promise.resolve(D);
    if (!loading) loading = fetch('../craft/' + encodeURIComponent('설정_정리.json'), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { D = (d && typeof d === 'object') ? d : { rows: [], missing: true }; return D; },
        function () { loading = null; return { rows: [], open: [], missing: true }; });
    return loading;
  }
  function txt(r) { var m = memoOf(r); return [r.cat, r.item, r.orig, setText(r), r.change, r.why, (r.ev_orig || []).join(' '), (r.ev_adapt || []).join(' '), r.conflict, m && m.t].join(' '); }
  function evList(a) {
    return h('div', { cls: 'st-ev' }, (a || []).map(function (t) { return X.epLink(t); }));
  }
  function cell(label, cls, kids) { var td = h('td', { cls: cls || '' }, kids); td.setAttribute('data-l', label); return td; }

  function mount(box) {
    box.replaceChildren(h('div', { cls: 'sx-note', text: '설정 정리를 불러오는 중…' }));
    Promise.all([load(), notes().catch(function () { NOTE = { rows: {} }; })]).then(function (a) { paint(box, a[0]); }, function () { paint(box, { rows: [], open: [], missing: true }); });
  }
  function emptyNote() {
    return h('div', { cls: 'sx-empty' }, h('b', { text: '아직 자료가 없어요' }),
      h('div', { cls: 'sx-note', text: '어떻게 넣는지 · 글콘티' + (hasOrigin() ? '와 원작 본문을' : '를') + ' 넣은 뒤 AI에게 「설정 정리표 만들어줘」라고 하면 작품 폴더의 craft/설정_정리.json 이 만들어지고, 여기에 표로 보여요.' }));
  }
  function paint(box, d) {
    var rows = Array.isArray(d.rows) ? d.rows : [];
    var OR = hasOrigin();
    GROUP = (d.groups && typeof d.groups === 'object') ? d.groups : {};
    rows.forEach(function (r) { if (r.group && !GROUP[r.group]) GROUP[r.group] = r.group; });
    if (!OR) { F.ch = ''; F.side = 'a'; if (F.v !== 'p') F.v = 't'; }
    var q = h('input', { placeholder: '찾기 (예: 설정 이름, 장소, 12화)', value: F.q });
    var sg = h('select', null, h('option', { value: '', text: '모든 갈래 (' + rows.length + ')' }));
    Object.keys(GROUP).forEach(function (k) { var n = rows.filter(function (r) { return r.group === k; }).length; if (n) sg.append(h('option', { value: k, text: GROUP[k].split(' (')[0] + ' (' + n + ')' })); });
    sg.value = F.g;
    var cf = h('label', { style: 'font-size:12.5px;display:flex;gap:4px;align-items:center' }, h('input', { type: 'checkbox', checked: F.cf }), '기존 설정과 충돌 표시만');
    var mm = h('label', { style: 'font-size:12.5px;display:flex;gap:4px;align-items:center' }, h('input', { type: 'checkbox', checked: F.mm }), '작가 메모 있는 것만');
    var views = h('div', { cls: 'st-views' });
    function viewPaint() {
      var saveV = function () { try { localStorage.setItem('st_view', JSON.stringify({ v: F.v, side: F.side })); } catch (e) { } };
      var b = function (on, t, fn) { return h('button', { cls: on ? 'on' : '', text: t, onclick: function () { fn(); saveV(); viewPaint(); draw(); } }); };
      views.replaceChildren(b(F.v === 't', OR ? '표로 보기 (원작·각색 나란히)' : '표로 보기', function () { F.v = 't'; }), b(F.v === 'p', '주제별로 보기', function () { F.v = 'p'; }));
      if (F.v === 'p' && OR) views.append(h('span', { style: 'width:10px' }), b(F.side === 'o', '원작만', function () { F.side = 'o'; }), b(F.side === 'a', '각색만', function () { F.side = 'a'; }), b(F.side === 'oa', '둘 다', function () { F.side = 'oa'; }));
    }
    var chips = h('div', { cls: 'st-chips' });
    var list = h('div');
    function chipPaint() {
      if (!OR) { chips.replaceChildren(); return; }
      chips.replaceChildren(h('span', { cls: 'sx-muted', style: 'font-size:12px;align-self:center', text: '어떻게 바꿨나:' }));
      [''].concat(Object.keys(CH)).forEach(function (k) {
        var n = k ? rows.filter(function (r) { return r.change === k; }).length : rows.length;
        if (k && !n) return;
        chips.append(h('button', { cls: F.ch === k ? 'on' : '', onclick: function () { F.ch = k; chipPaint(); draw(); } }, k || '전부', h('i', { text: String(n) })));
      });
    }
    function draw() {
      F.q = q.value.trim(); F.g = sg.value; F.cf = cf.querySelector('input').checked; F.mm = mm.querySelector('input').checked;
      var ws = F.q.split(/\s+/).filter(Boolean);
      var xs = rows.filter(function (r) {
        if (F.g && r.group !== F.g) return false;
        if (F.ch && r.change !== F.ch) return false;
        if (F.cf && !r.conflict) return false;
        if (F.mm && !(memoOf(r) && memoOf(r).t)) return false;
        var t = txt(r); return ws.every(function (w) { return t.indexOf(w) >= 0; });
      });
      if (!rows.length) { list.replaceChildren(emptyNote()); return; }
      if (F.v === 'p') { drawTopic(xs); return; }
      var NC = OR ? 5 : 2;
      var tb = h('tbody');
      var lastG = null;
      xs.forEach(function (r) {
        if (r.group !== lastG) { lastG = r.group; tb.append(h('tr', { cls: 'gr' }, h('td', { colspan: NC, text: GROUP[r.group] || r.group || '' }))); }
        var mrow = h('tr', { cls: 'mr' }, h('td', { colspan: NC }));
        var itemCell = cell('항목', 'it', [h('small', { text: r.cat || '' }), h('b', { text: r.item || '' }), h('div', { cls: 'st-st', text: r.status || '' }), firstBox(r), memoBox(r, draw, mrow)]);
        var cf2 = r.conflict ? h('div', { cls: 'st-cf', text: r.conflict }) : null;
        if (OR) tb.append(h('tr', null, itemCell,
          cell('원작', 'o', [h('div', { text: r.orig || '자료에서 확인 못 함' }), evList(r.ev_orig)]),
          cell('각색 (웹툰)', 'a', [h('div', { text: setText(r) || '자료에서 확인 못 함' }), evList(r.ev_adapt), cf2]),
          cell('어떻게 바꿨나', '', [h('span', { cls: 'st-ch ' + (CH[r.change] || 'k0'), text: r.change || '-' })]),
          cell('바꾼 이유 (자료에 적힌 것만)', 'w', [h('div', { text: r.why || '자료에 적힌 이유 없음' })])));
        else tb.append(h('tr', null, itemCell,
          cell('설정', '', [h('div', { text: setText(r) || '자료에서 확인 못 함' }), evList(r.ev_adapt || r.ev), cf2])));
        tb.append(mrow);
      });
      var heads = OR ? ['항목', '원작', '각색 (웹툰)', '어떻게 바꿨나', '바꾼 이유'] : ['항목', '설정'];
      list.replaceChildren(h('div', { cls: 'sx-note', style: 'margin-bottom:6px', text: xs.length + '줄' + (xs.length < rows.length ? ' (전체 ' + rows.length + '줄 중)' : '') }),
        xs.length ? h('table', { cls: 'st-tb' }, h('thead', null, h('tr', null, heads.map(function (t) { return h('th', { text: t }); }))), tb)
          : h('div', { cls: 'sx-empty', text: '맞는 줄이 없습니다' }));
    }
    // 주제별 보기: 왼쪽에 주제(분류), 오른쪽에 항목마다 원작·각색 문장을 아래로 쌓는다. 가로로 늘리지 않는다.
    function drawTopic(xs) {
      var by = {}, order = [];
      xs.forEach(function (r) { var c = r.cat || '기타'; if (!by[c]) { by[c] = []; order.push(c); } by[c].push(r); });
      var tb = h('tbody'), lastG = null;
      order.forEach(function (c) {
        var g = by[c][0].group;
        if (g !== lastG) { lastG = g; tb.append(h('tr', null, h('td', { colspan: 2, style: 'background:color-mix(in srgb,var(--acc) 9%,transparent);font-weight:800;color:var(--acc)', text: GROUP[g] || g || '' }))); }
        by[c].forEach(function (r, i) {
          var body = h('td', null,
            h('div', { cls: 'h' }, h('span', { text: r.item || '' }), OR ? h('span', { cls: 'st-ch ' + (CH[r.change] || 'k0'), text: r.change || '-' }) : null),
            firstBox(r),
            OR && F.side !== 'a' ? h('div', { cls: 'v o' }, h('i', { text: '원작' }), r.orig || '자료에서 확인 못 함') : null,
            !OR ? h('div', { cls: 'v' }, setText(r) || '자료에서 확인 못 함')
              : F.side !== 'o' ? h('div', { cls: 'v a' }, h('i', { text: '각색' }), setText(r) || '자료에서 확인 못 함') : null,
            r.conflict && (!OR || F.side !== 'o') ? h('div', { cls: 'st-cf', text: r.conflict }) : null,
            memoBox(r, draw));
          var tr = h('tr'); if (i === 0) tr.append(h('td', { cls: 'c', rowspan: by[c].length, text: c })); tr.append(body); tb.append(tr);
        });
      });
      list.replaceChildren(h('div', { cls: 'sx-note', style: 'margin-bottom:6px', text: order.length + '개 주제 · ' + xs.length + '줄' + (xs.length < rows.length ? ' (전체 ' + rows.length + '줄 중)' : '') }),
        xs.length ? h('table', { cls: 'st-tp' }, tb) : h('div', { cls: 'sx-empty', text: '맞는 줄이 없습니다' }));
    }
    q.addEventListener('input', draw); sg.addEventListener('change', draw); cf.addEventListener('change', draw); mm.addEventListener('change', draw);
    chipPaint(); viewPaint();

    var meet = h('div');
    var open = h('details', { cls: 'st-sec' }, h('summary', { style: 'cursor:pointer;font-weight:800', text: '아직 정하지 않은 것 · AI 제안 (표에 넣지 않음) — ' + (d.open || []).length + '개' }),
      h('div', null, (d.open || []).map(function (o) { return h('div', { cls: 'st-n' }, h('b', { text: o.item || '' }), h('div', { cls: 't', text: o.note || '' })); })));

    box.replaceChildren(h('div', { cls: 'sx-card' },
      h('div', { cls: 'sx-hd' }, OR ? '설정 정리 — 지금 확정된 세계관 설정 (원작 → 각색)' : '설정 정리 — 지금 확정된 세계관 설정'),
      h('div', { cls: 'sx-bd' },
        h('p', { cls: 'sx-note', text: (d.note || '') }),
        views, h('div', { cls: 'st-top' }, q, sg, cf, mm), chips, list,
        h('div', { cls: 'st-sec' }, h('div', { style: 'font-weight:800;margin-bottom:4px', text: '회의에서 정리한 설정' }),
          h('div', { cls: 'sx-note', text: '공동 작가실 줄기 끝 「정리해서 설정 정리안으로 담기」로 담은 쪽지입니다. 작업 공간에서 상태를 「확정 설정」으로 바꾼 것만 확정입니다.' }), meet),
        open)));
    draw(); meetEl = meet; meetPaint(meet);
  }
  function meetPaint(el) {
    X.board.ready().then(function (ok) {
      if (!ok || !window.SB) { el.replaceChildren(h('div', { cls: 'sx-note', text: '스토리 설계판을 불러오지 못했습니다' })); return; }
      var ns = Object.values(window.SB.notes).filter(function (n) { return !n.del && (n.st === 'fix' || (n.st === 'can' && /줄기/.test(n.src || ''))); })
        .sort(function (a, b) { return (b.ts2 || b.ts || 0) - (a.ts2 || a.ts || 0); });
      var fix = ns.filter(function (n) { return n.st === 'fix'; }), can = ns.filter(function (n) { return n.st !== 'fix'; });
      function one(n) {
        return h('div', { cls: 'st-n' }, h('div', null, X.tag(n.st), ' ', h('b', { text: n.title || '(제목 없음)' })), h('div', { cls: 's', text: (n.src || '') }),
          h('div', { cls: 't', text: String(n.text || '').slice(0, 1200) }));
      }
      el.replaceChildren(
        h('div', { style: 'font-size:12.5px;font-weight:700;margin-top:6px', text: '확정 설정 (' + fix.length + ')' }),
        fix.length ? h('div', null, fix.map(one)) : h('div', { cls: 'sx-note', text: '아직 없습니다' }),
        h('div', { style: 'font-size:12.5px;font-weight:700;margin-top:10px', text: '확정 대기 정리안 (' + can.length + ')' }),
        can.length ? h('div', null, can.map(one)) : h('div', { cls: 'sx-note', text: '아직 없습니다' }));
    });
  }
  // 다른 화면에서 항목 이름으로 찾아 들어올 때: 찾기 칸에 넣고 표 보기로
  function find(q) { F.q = q || ''; F.g = ''; F.ch = ''; F.cf = false; F.mm = false; F.v = 't'; }
  window.SETTINGS = { mount: mount, find: find };
  X.on('board', function () { if (meetEl && document.body.contains(meetEl)) meetPaint(meetEl); });
})();
