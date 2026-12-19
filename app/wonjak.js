/* 원작·각색 정리표
   - 자료: craft/원작각색_정리표.json · craft/원작각색_정리표_엑셀.json(엑셀 파일을 base64 로 담음)
   - 표: 에피소드(세로 병합) | 회차(세로 병합) | 항목 | 내용. 화마다 접기/펼치기. 보기: 전체 / 에피소드 줄만 / 떡밥만 / 새 설정만.
   - 원작이 없는 작품(WORK.origin === false)이면 안내만 보인다.
   - 화면 글은 textContent 로만 넣는다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var W = window.WORK || {};
  document.head.append(h('style', { text: [
    '.wj-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0 10px}',
    '.wj-seg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden}',
    '.wj-seg button{font:inherit;font-size:13px;padding:6px 12px;border:0;background:var(--panel);color:var(--ink);cursor:pointer}',
    '.wj-seg button+button{border-left:1px solid var(--line)}.wj-seg button.on{background:var(--acc);color:#fff}',
    '.wj-btn{font:inherit;font-size:12.5px;padding:6px 11px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);cursor:pointer}',
    '.wj-q{flex:1;min-width:180px;font:inherit;font-size:14px;padding:7px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink)}',
    '.wj-tb{width:100%;border-collapse:separate;border-spacing:0;font-size:13.3px;line-height:1.62;table-layout:fixed}',
    '.wj-tb th{position:sticky;top:64px;z-index:1;background:var(--soft);text-align:left;font-size:12px;color:var(--mut);padding:7px 9px;border-bottom:1px solid var(--line)}',
    '.wj-tb td{vertical-align:top;padding:7px 9px;border-bottom:1px solid var(--line);border-left:1px solid var(--line);overflow-wrap:anywhere}',
    '.wj-tb col.e{width:150px}.wj-tb col.n{width:92px}.wj-tb col.k{width:104px}',
    '.wj-tb td.ep{background:color-mix(in srgb,var(--acc) 10%,transparent);border-left:0;vertical-align:middle!important;text-align:center}.wj-tb td.ep .rg{margin-left:auto;margin-right:auto}',
    '.wj-tb td.ep b{display:block;font-size:14.5px;color:var(--acc);line-height:1.35}.wj-tb td.ep small{display:block;color:var(--mut);font-size:11.5px;margin-top:4px}',
    '.wj-tb td.ep .rg{display:inline-block;margin-top:6px;font-size:12px;font-weight:800;background:var(--acc);color:#fff;border-radius:999px;padding:1px 9px}',
    '.wj-tb td.ep .rg *{color:#fff!important;background:none!important;border:0!important;padding:0!important;font-size:12px!important}',
    '.wj-tb td.hw{background:color-mix(in srgb,var(--acc) 4%,transparent);font-weight:800;white-space:nowrap}',
    '.wj-tb td.hw button.t{display:block;margin-top:6px;font:inherit;font-size:11.5px;font-weight:600;padding:1px 8px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink2);cursor:pointer}',
    '.wj-tb td.k{font-weight:700;color:var(--ink2);font-size:12.5px}',
    '.wj-tb tr.er td.k,.wj-tb tr.er td.v{background:color-mix(in srgb,var(--acc) 6%,transparent)}',
    '.wj-tb tr.sd td.k{color:#7d5f1c}.wj-tb tr.st td.k{color:#2d6f7d}',
    '.wj-tag{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:0 8px;margin-right:5px;vertical-align:1px}',
    '.wj-tag.ai{background:color-mix(in srgb,#6b5fd0 18%,transparent);color:#4d42a8}',
    '.wj-tag.ask{background:color-mix(in srgb,#c9a75e 26%,transparent);color:#7d5f1c}',
    '[data-theme=dark] .wj-tag{color:#e4e2ff!important}',
    '.wj-pl div{margin:1px 0}.wj-pl b{display:inline-block;min-width:1.6em;color:var(--acc)}',
    '.wj-sd .q{font-weight:700}.wj-sd .r{color:var(--ink2);font-size:12.6px}.wj-sd .r b{color:var(--ink)}',
    '.wj-st{display:inline-block;font-size:11.5px;font-weight:800;border-radius:999px;padding:0 8px;margin-right:4px}',
    '.wj-st.s0{background:color-mix(in srgb,#3d9a6a 18%,transparent);color:#2c7a52}.wj-st.s1{background:color-mix(in srgb,#c9a75e 26%,transparent);color:#7d5f1c}',
    '.wj-st.s2{background:color-mix(in srgb,#b03a48 15%,transparent);color:#9b2f3c}.wj-st.s3{background:color-mix(in srgb,#8a8fb0 22%,transparent);color:#4b4f70}',
    '.wj-set button{font:inherit;font-size:12px;border:0;background:var(--soft);color:var(--acc);border-radius:999px;padding:0 8px;margin-left:4px;cursor:pointer}',
    '.wj-who .f{font-size:10.5px;font-weight:800;color:#fff;background:#6b5fd0;border-radius:999px;padding:0 6px;margin-right:4px}',
    '.wj-mp{display:flex;flex-wrap:wrap;gap:4px}',
    '.wj-note{font-size:12.5px;color:var(--mut);margin-top:4px}',
    'mark.wj{background:color-mix(in srgb,#c9a75e 45%,transparent);color:inherit;border-radius:3px}',
    '@media(max-width:760px){.wj-tb col.e{width:84px}.wj-tb col.n{width:64px}.wj-tb col.k{width:70px}.wj-tb{font-size:12.6px}}'
  ].join('\n') }));

  var D = null, loading = null;
  var F = { side: 'o', view: 'all', q: '', open: {}, ep: {} };   // ep: 판별로 고른 에피소드 id('' = 전체)
  try { var sv = JSON.parse(localStorage.getItem('wj_view') || '{}'); if (sv.side) F.side = sv.side; if (sv.view) F.view = sv.view; if (sv.open) F.open = sv.open; if (sv.ep) F.ep = sv.ep; } catch (e) { }
  function keep() { try { localStorage.setItem('wj_view', JSON.stringify({ side: F.side, view: F.view, open: F.open, ep: F.ep })); } catch (e) { } }
  function load() {
    if (D) return Promise.resolve(D);
    if (!loading) loading = fetch('../craft/' + encodeURIComponent('원작각색_정리표.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { D = d; return d; }, function (e) { loading = null; throw e; });
    return loading;
  }

  // 화 하나를 줄로 편다 (엑셀 파일과 같은 순서)
  function rowsOf(ep, sideName) {
    var out = [];
    (ep.rows || []).forEach(function (r) { out.push({ lab: '에피소드', k: r.k, kind: 'ep', tag: r.tag || '', v: r.v }); });
    (ep.hwa || []).forEach(function (w) {
      var lab = sideName + ' ' + w.n + '화';
      out.push({ lab: lab, k: '줄거리', kind: 'plot', w: w });
      out.push({ lab: lab, k: '처음 → 끝', kind: 'state', w: w });
      out.push({ lab: lab, k: '새 설정', kind: 'set', w: w });
      out.push({ lab: lab, k: '인물·역할', kind: 'who', w: w });
      out.push({ lab: lab, k: '변화', kind: 'chg', w: w });
      out.push({ lab: lab, k: '재미·보상·훅', kind: 'fun', w: w });
      (w.seeds || []).forEach(function (s) { out.push({ lab: lab, k: '떡밥 #' + s.no, kind: 'seed', w: w, s: s }); });
      out.push({ lab: lab, k: '각색 대응', kind: 'map', w: w });
      out.push({ lab: lab, k: '근거', kind: 'ev', w: w });
    });
    return out;
  }
  function text(r) {   // 찾기용 글
    var w = r.w, s = r.s;
    if (r.kind === 'ep') return r.v;
    if (r.kind === 'plot') return w.plot.map(function (p) { return p.v; }).join(' ');
    if (r.kind === 'state') return w.state.from + ' ' + w.state.to;
    if (r.kind === 'set') return w.set.map(function (x) { return x.t + ' ' + x.st; }).join(' ');
    if (r.kind === 'who') return w.who.map(function (x) { return x.name + ' ' + x.role; }).join(' ');
    if (r.kind === 'chg') return w.change.in + ' ' + w.change.out;
    if (r.kind === 'fun') return w.fun.fun + ' ' + w.fun.reward + ' ' + w.fun.hook;
    if (r.kind === 'seed') return [s.kind, s.q, s.ask, s.pay.o, s.pay.w, s.st, s.s2, s.note].join(' ');
    if (r.kind === 'map') return w.map.join(' ');
    return w.ev.join(' ') + ' ' + (w.note || '');
  }
  function tagChip(t) { return t ? h('span', { cls: 'wj-tag ' + (t === '작가 확인 필요' ? 'ask' : 'ai'), text: t }) : null; }
  var ST_CLS = { '회수': 's0', '일부': 's1', '미회수': 's2', '각색에서 뺌': 's3', '반복': 's3' };
  function mapLink(t) { var m = /^(원작|웹툰) \d+화/.exec(t); return m ? h('span', null, X.epLink(m[0]), t.slice(m[0].length)) : h('span', { text: t }); }
  function toSettings(q) { if (window.SETTINGS && window.SETTINGS.find) window.SETTINGS.find(q); X.go('lib', { sub: 'settings' }); }
  function body(r) {
    var w = r.w, s = r.s;
    switch (r.kind) {
      case 'ep': return [tagChip(r.tag), r.v];
      case 'plot': return h('div', { cls: 'wj-pl' }, w.plot.map(function (p) { return h('div', null, h('b', { text: p.k }), p.v); }));
      case 'state': return [h('b', { text: '처음 ' }), w.state.from, h('b', { text: '  →  끝 ' }), w.state.to];
      case 'set': return h('div', { cls: 'wj-set' }, w.set.map(function (x) {
        return h('div', null, '· ' + x.t, x.st ? h('button', { title: '자료실 「설정 정리」에서 이 항목 보기', text: '설정표: ' + x.st, onclick: function () { toSettings(x.st); } }) : h('span', { cls: 'wj-note', text: '  (설정표에 항목 없음)' }));
      }));
      case 'who': return h('div', { cls: 'wj-who' }, w.who.map(function (x) { return h('div', null, x.first ? h('span', { cls: 'f', title: '이 화가 첫 등장(또는 첫 언급)', text: '첫' }) : null, h('b', { text: x.name }), ' — ' + x.role); }));
      case 'chg': return [h('div', null, h('b', { text: '내면 ' }), w.change.in), h('div', null, h('b', { text: '외면 ' }), w.change.out)];
      case 'fun': return [tagChip(w.fun.tag), h('div', null, h('b', { text: '재미 ' }), w.fun.fun), h('div', null, h('b', { text: '보상 ' }), w.fun.reward), h('div', null, h('b', { text: '엔딩 훅 ' }), w.fun.hook)];
      case 'seed': return h('div', { cls: 'wj-sd' },
        h('div', null, h('span', { cls: 'wj-st ' + (ST_CLS[s.st] || 's3'), text: s.st }), h('span', { cls: 'wj-note', text: s.kind + ' · ' }), h('span', { cls: 'q', text: '「' + s.q + '」' })),
        h('div', { cls: 'r' }, h('b', { text: '독자 질문 ' }), s.ask),
        h('div', { cls: 'r' }, h('b', { text: '회수 · 원작 ' }), s.pay.o),
        h('div', { cls: 'r' }, h('b', { text: '회수 · 웹툰 ' }), s.pay.w),
        s.s2 ? h('div', { cls: 'r' }, h('b', { text: '다음 시즌 ' }), s.s2) : null,
        s.note ? h('div', { cls: 'wj-note', text: '메모 · ' + s.note }) : null);
      case 'map': return h('div', { cls: 'wj-mp' }, w.map.map(mapLink));
      default: return [h('div', { cls: 'wj-mp' }, w.ev.map(mapLink)), w.note ? h('div', { cls: 'wj-note', text: w.note }) : null];
    }
  }
  function keepRow(r) {
    if (F.view === 'ep') return r.kind === 'ep';
    if (F.view === 'seed') return r.kind === 'seed' || r.kind === 'plot';
    if (F.view === 'set') return r.kind === 'set' || r.kind === 'plot';
    return true;
  }

  function empty(box) {
    box.replaceChildren(h('div', { cls: 'sx-empty' },
      h('b', { text: '아직 자료가 없어요' }),
      h('div', { cls: 'wj-note', text: '어떻게 넣는지 · 원작 본문과 글콘티를 넣은 뒤 AI에게 「원작·각색 정리표 만들어줘」라고 하면 작품 폴더의 craft/원작각색_정리표.json 이 만들어지고, 여기에 표로 보여요.' })));
  }
  function usable(d) { return d && d.o && d.w && Array.isArray(d.o.eps) && Array.isArray(d.w.eps) && (d.o.eps.length || d.w.eps.length); }
  function mount(box) {
    if (W.origin === false) {
      box.replaceChildren(h('div', { cls: 'sx-empty' }, h('b', { text: '오리지널 작품이라 이 화면은 쓰지 않아요' }),
        h('div', { cls: 'wj-note', text: '원작이 없는 작품이라 원작과 각색을 나란히 비교할 내용이 없습니다. 설정은 자료실 「설정 정리」에서 볼 수 있어요.' })));
      return;
    }
    box.replaceChildren(h('div', { cls: 'sx-note', text: '원작·각색 정리표를 불러오는 중…' }));
    load().then(function (d) { if (usable(d)) paint(box, d); else empty(box); }, function () { empty(box); });
  }
  function paint(box, d) {
    var seg = function (opts, key) {
      return h('div', { cls: 'wj-seg' }, opts.map(function (o) { return h('button', { cls: F[key] === o[0] ? 'on' : '', text: o[1], onclick: function () { F[key] = o[0]; keep(); paint(box, d); } }); }));
    };
    var q = h('input', { cls: 'wj-q', placeholder: '찾기 (예: 인물 이름, 설정 이름, 미회수)', value: F.q });
    var tblBox = h('div');
    q.addEventListener('input', function () { F.q = q.value.trim(); draw(); });
    var xl = h('button', { cls: 'wj-btn', text: '엑셀로 내려받기 (병합 칸)', onclick: download });
    var allOpen = h('button', { cls: 'wj-btn', text: '모두 펼치기', onclick: function () { setAll(true); } });
    var allShut = h('button', { cls: 'wj-btn', text: '모두 접기 (줄거리만)', onclick: function () { setAll(false); } });
    var sideName0 = F.side === 'o' ? '원작' : '웹툰';
    var epSel = h('select', { cls: 'wj-btn', title: '한 에피소드만 보기' }, h('option', { value: '', text: '에피소드: 전체 (' + d[F.side].eps.length + '개)' }),
      d[F.side].eps.map(function (ep) { return h('option', { value: ep.id, text: sideName0 + ' ' + ep.from + '~' + ep.to + '화 · ' + ep.title }); }));
    epSel.value = F.ep[F.side] || '';
    if (epSel.value !== (F.ep[F.side] || '')) F.ep[F.side] = '';
    epSel.addEventListener('change', function () { F.ep[F.side] = epSel.value; keep(); draw(); });
    function setAll(v) { d[F.side].eps.forEach(function (ep) { ep.hwa.forEach(function (w) { F.open[F.side + w.n] = v; }); }); keep(); draw(); }
    box.replaceChildren(
      h('div', { cls: 'sx-note' }, h('b', { text: (d.title || '원작·각색 정리표') + ' · ' }), [d.scope, d.by].filter(Boolean).join(' · ')),
      h('ul', { style: 'font-size:12.8px;line-height:1.7;margin:6px 0 4px;padding-left:18px;color:var(--ink2)' }, (d.how || []).map(function (t) { return h('li', { text: t }); })),
      h('div', { cls: 'wj-top' }, seg([['o', '원작판'], ['w', '웹툰(각색)판']], 'side'), seg([['all', '전체'], ['ep', '에피소드 줄만'], ['seed', '떡밥만'], ['set', '새 설정만']], 'view'), allOpen, allShut, xl),
      h('div', { cls: 'wj-top' }, epSel, q),
      tblBox);
    draw();

    function draw() {
      var side = d[F.side], sideName = F.side === 'o' ? '원작' : '웹툰';
      var ws = F.q.split(/\s+/).filter(Boolean);
      var tb = h('tbody');
      side.eps.forEach(function (ep) {
        if (F.ep[F.side] && F.ep[F.side] !== ep.id) return;
        var rows = rowsOf(ep, sideName).filter(function (r) {
          if (!keepRow(r)) return false;
          if (r.kind !== 'ep' && F.view === 'all' && !F.open[F.side + r.w.n] && r.kind !== 'plot' && !ws.length) return false;   // 접힌 화는 줄거리만
          if (ws.length) { var t = (r.k + ' ' + r.lab + ' ' + text(r)).toLowerCase(); return ws.every(function (x) { return t.indexOf(x.toLowerCase()) >= 0; }); }
          return true;
        });
        if (!rows.length) return;
        var groups = []; rows.forEach(function (r) { var g = groups[groups.length - 1]; if (g && g.lab === r.lab) g.rows.push(r); else groups.push({ lab: r.lab, rows: [r] }); });
        var first = true;
        groups.forEach(function (g) {
          g.rows.forEach(function (r, i) {
            var tr = h('tr', { cls: r.kind === 'ep' ? 'er' : r.kind === 'seed' ? 'sd' : r.kind === 'set' ? 'st' : '' });
            if (first) {
              first = false;
              var td = h('td', { cls: 'ep' }, h('b', { text: ep.title }), h('span', { cls: 'rg', text: sideName + ' ' + ep.from + '~' + ep.to + '화' }), ep.sub ? h('small', { text: ep.sub }) : null, h('small', { text: ep.title_by }), ep.partial ? h('small', { text: ep.partial }) : null);
              td.rowSpan = rows.length; td.setAttribute('data-l', '에피소드'); tr.append(td);
            }
            if (i === 0) {
              var hw = h('td', { cls: 'hw' });
              if (r.kind === 'ep') hw.append(h('span', { text: '에피소드' }));
              else {
                hw.append(X.epLink(g.lab));
                if (F.view === 'all' && !ws.length) {
                  var op = !!F.open[F.side + r.w.n];
                  hw.append(h('button', { cls: 't', text: op ? '접기' : '펼치기', title: op ? '줄거리만 남기기' : '설정·인물·변화·재미·떡밥까지 보기', onclick: function () { F.open[F.side + r.w.n] = !op; keep(); draw(); } }));
                }
              }
              hw.rowSpan = g.rows.length; hw.setAttribute('data-l', '회차'); tr.append(hw);
            }
            tr.append(h('td', { cls: 'k', text: r.k }), h('td', { cls: 'v' }, body(r)));
            tb.append(tr);
          });
        });
      });
      if (!tb.children.length) { tblBox.replaceChildren(h('div', { cls: 'sx-empty', text: '맞는 줄이 없습니다' })); return; }
      var t = h('table', { cls: 'wj-tb' }, h('colgroup', null, h('col', { cls: 'e' }), h('col', { cls: 'n' }), h('col', { cls: 'k' }), h('col')),
        h('thead', null, h('tr', null, h('th', { text: '에피소드' }), h('th', { text: '회차' }), h('th', { text: '항목' }), h('th', { text: '내용' }))), tb);
      tblBox.replaceChildren(t);
      if (ws.length) mark(tb, ws);
    }
  }
  function mark(root, ws) {
    var rx = new RegExp('(' + ws.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), ns = [], n;
    while ((n = walk.nextNode())) if (rx.test(n.nodeValue)) ns.push(n);
    ns.forEach(function (n) {
      var f = document.createDocumentFragment(); n.nodeValue.split(rx).forEach(function (p, i) { f.append(i % 2 ? h('mark', { cls: 'wj', text: p }) : document.createTextNode(p)); });
      n.parentNode.replaceChild(f, n);
    });
  }
  function download() {
    var use = window.claude && window.claude.use ? window.claude.use('downloads') : Promise.resolve(null);
    Promise.all([use, fetch('../craft/' + encodeURIComponent('원작각색_정리표_엑셀.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw { code: 'nofile' }; return r.json(); }).then(function (j) { var s = atob(j.b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u]); })]).then(function (a) {
      if (!a[0]) { X.toast('이 화면에서는 내려받기를 쓸 수 없습니다'); return; }
      return a[0].save({ filename: '원작각색_정리표.xlsx', data: a[1] }).then(function () { X.toast('엑셀 파일을 내려받았습니다'); });
    }).catch(function (e) {
      var c = e && e.code;
      X.toast(c === 'declined' ? '내려받기를 취소했습니다' : c === 'nofile' ? '엑셀 파일을 찾지 못했습니다' : c === 'rate_limited' ? '잠시 뒤 다시 눌러 주세요' : '내려받지 못했습니다 (' + (c || '알 수 없음') + ')');
    });
  }
  window.WONJAK = { mount: mount };
})();
