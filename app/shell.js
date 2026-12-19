/* 웹툰 작가실 — 화면 틀
   - 기존 홈페이지 본체(.wrap 안의 탭·저장·메모·형광펜·설계판·회의)는 그대로 두고 둘레만 바꾼다.
     옛 탭 버튼 줄은 숨기되 지우지 않는다(showTab 이 쓴다). 옛 메모 도구 줄은 상단 「메모」 안으로 옮긴다.
   - 화면: 홈 · 스토리 설계판 캔버스 · 캐릭터 서사 · 원작·각색 비교(원작 있을 때) · 콘티 분석 · 독자 반응·매출 · 기록.
     각 화면은 따로 만든 파일(plan.js 등)이 STUDIO.register 로 붙는다.
   - 저장: 기존 저장소 연결(db_bridge.js)의 /api/<이름> 을 그대로 쓴다 → kv/<이름> 에 저장, 저장할 때마다 이전 판이 hist 에 남는다.
   - 화면 글은 textContent 또는 esc() 를 거쳐서만 넣는다. */
(function () {
  'use strict';
  if (window.STUDIO) return;
  var D = window.STUDIO_DATA || { s1: null, refs: [], inv: [] };
  var WK = window.WORK || {};

  /* ---------- 작은 도구 ---------- */
  function h(tag, props) {
    var n = document.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'cls') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'style') n.style.cssText = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) add(n, arguments[i]);
    return n;
  }
  function add(n, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(n, x); }); return; }
    n.append(c.nodeType ? c : String(c));
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function when(ms) {
    if (!ms) return '';
    var d = new Date(ms), z = function (n) { return String(n).padStart(2, '0'); };
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes());
  }
  function rid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var toastEl = null, toastT = 0;
  function toast(msg, bad) {
    if (!toastEl) { toastEl = h('div', { cls: 'sx-toast', role: 'status' }); document.body.append(toastEl); }
    toastEl.textContent = msg; toastEl.style.background = bad ? '#7a2e3a' : '';
    toastEl.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, bad ? 7000 : 3500);
  }
  // 마크다운 일부(제목·목록·굵게·인용·코드·https 링크)를 안전하게 그린다. 먼저 모두 이스케이프한다.
  function mdHtml(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), out = [], list = null;
    function inl(s) {
      s = esc(s);
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
      s = s.replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, function (_, t, u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; });
      s = s.replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g, function (_, a, u) {
        var lab = u.replace(/^https:\/\/(www\.)?/, '').replace(/^github\.com\/[^/]+\/[^/]+\/pull\/(\d+).*/, 'PR #$1');
        if (lab.length > 42) lab = lab.slice(0, 40) + '…';
        return a + '<a href="' + u + '" target="_blank" rel="noopener">' + lab + '</a>';
      });
      return s;
    }
    function close() { if (list) { out.push(list === 'table' ? '</table></div>' : '</' + list + '>'); list = null; } }
    lines.forEach(function (l) {
      var m;
      if (/^\s*$/.test(l)) { close(); return; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { close(); var lv = Math.min(5, Math.max(3, m[1].length + 2)); out.push('<h' + lv + '>' + inl(m[2]) + '</h' + lv + '>'); return; }
      if ((m = /^\s*[-*•]\s+(.*)$/.exec(l))) { if (list !== 'ul') { close(); list = 'ul'; out.push('<ul>'); } out.push('<li>' + inl(m[1]) + '</li>'); return; }
      if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(l))) { if (list !== 'ol') { close(); list = 'ol'; out.push('<ol>'); } out.push('<li>' + inl(m[1]) + '</li>'); return; }
      if ((m = /^>\s?(.*)$/.exec(l))) { close(); out.push('<blockquote>' + inl(m[1]) + '</blockquote>'); return; }
      if (/^\s*\|.*\|\s*$/.test(l)) {
        if (/^\s*\|[\s:|-]+\|\s*$/.test(l)) return;
        var cells = l.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return inl(c.trim()); });
        if (list !== 'table') { close(); list = 'table'; out.push('<div class="sx-mdt"><table class="sx-tbl"><tr>' + cells.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>'); return; }
        out.push('<tr>' + cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'); return; }
      close(); out.push('<p>' + inl(l) + '</p>');
    });
    close();
    return out.join('');
  }
  function md(el, text) { el.classList.add('sx-md'); el.innerHTML = mdHtml(text); return el; }
  function firstLine(t) { return String(t || '').split('\n').map(function (s) { return s.replace(/^[#>*\-\s]+/, '').replace(/\*\*/g, '').trim(); }).filter(Boolean)[0] || '(제목 없음)'; }
  // 브라우저 confirm() 은 홈페이지 틀(샌드박스) 안에서 막혀 아무 일도 안 일어날 수 있어 화면 안 확인창을 쓴다
  function ok(msg, fn, label) { dlg('확인', h('p', { style: 'white-space:pre-wrap;margin:4px 2px;font-size:14px;line-height:1.6', text: msg }), [['취소'], [label || '확인', function () { fn(); }, 1]]); }
  function dlg(title, body, buttons) {
    var bg = h('div', { cls: 'sx-dlg', style: 'position:fixed;inset:0;z-index:95;background:rgba(10,10,35,.45);display:flex;align-items:center;justify-content:center;padding:16px' });
    var box = h('div', { cls: 'sx-card', style: 'width:min(720px,96vw);max-height:88vh;display:flex;flex-direction:column' });
    var close = function () { bg.remove(); document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    var bd = h('div', { cls: 'sx-bd', style: 'overflow:auto;flex:1' }, body);
    var foot = h('div', { style: 'display:flex;gap:8px;justify-content:flex-end;padding:10px 14px;border-top:1px solid var(--line);flex-wrap:wrap' });
    (buttons || [['닫기']]).forEach(function (b) { foot.append(h('button', { cls: 'sx-btn' + (b[2] ? ' pri' : ''), text: b[0], onclick: function () { var r = b[1] && b[1](); if (r !== false) close(); } })); });
    box.append(h('div', { cls: 'sx-hd sx-noep' }, h('span', { text: title }), h('button', { cls: 'sx-more', text: '닫기 ✕', onclick: close })), bd, foot);
    bg.append(box); bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.append(bg); document.addEventListener('keydown', key);
    return { close: close, box: box };
  }
  /* 근거 회차 바로 열기: 「원작 12화」「원작 12~13화」 → 원작 원문 그 화(?r=), 「웹툰 7화」 → 그 화 원고 */
  function epRef(t) {
    t = String(t || '');
    var m = WK.origin ? /원작\s*(?:제\s*)?(\d{1,4})(?:\s*[~\-–]\s*(\d{1,4}))?\s*화?/.exec(t) : null;
    if (m) return { k: 'o', a: +m[1], b: m[2] ? +m[2] : +m[1] };
    m = /웹툰\s*(\d{1,3})(?:\s*[~\-–]\s*(\d{1,3}))?\s*화/.exec(t);
    if (m) return { k: 'w', a: +m[1], b: m[2] ? +m[2] : +m[1] };
    return null;
  }
  function openEp(t) {
    var r = epRef(t); if (!r) return false;
    // 웹툰 회차는 완성 원고(그림) 화면으로 연다. 글콘티는 그 화면의 「글콘티 나란히」·「콘티 분석에서 열기」
    if (r.k === 'w') { if (r.a < 1 || r.a > (WK.last || 9999)) { toast('웹툰은 1~' + (WK.last || 0) + '화까지 있습니다', true); return true; } if (window.MANU && window.MANU.open) window.MANU.open(r.a); go('lib', { sub: 'scan' }); setTimeout(function () { if (window.MANU && window.MANU.open) window.MANU.open(r.a); }, 120); return true; }
    if (!WK.origin || r.a < 1 || r.a > (WK.originLast || 0)) { toast(WK.origin ? '원작 원문은 1~' + (WK.originLast || 0) + '화까지 있습니다' : '원작이 없는 작품입니다', true); return true; }
    var a = 1 + Math.floor((r.a - 1) / 50) * 50, b = Math.min(a + 49, WK.originLast), p3 = function (n) { return ('00' + n).slice(-3); };
    var url = '../원작/원작_' + p3(a) + '-' + p3(b) + '.html?r=' + (r.b > r.a && r.b <= b ? r.a + '-' + r.b : r.a) + '#c' + r.a;
    var fr = h('iframe', { src: url, title: '원작 원문', style: 'width:100%;height:68vh;border:1px solid var(--line);border-radius:10px;background:#fff' });
    var d = dlg('원작 ' + r.a + (r.b > r.a ? '~' + r.b : '') + '화 원문', fr, [['원작·각색 비교에서 보기', function () { go('cmp', { q: '원작 ' + r.a + '화' }); }], ['닫기']]);
    d.box.style.width = 'min(980px,96vw)';
    return true;
  }
  // 화면 어디든 「원작 N화」「웹툰 N화」 글자를 바로 링크로 바꾼다(입력 칸·버튼·이미 링크인 곳은 건드리지 않음)
  var EPRX = /(원작|웹툰)\s*(?:제\s*)?(\d{1,4}(?:\s*[·,]\s*\d{1,4})*)(?:\s*[~\-–]\s*(\d{1,4}))?\s*화/g;
  var SKIP = /^(A|BUTTON|TEXTAREA|INPUT|SELECT|OPTION|SCRIPT|STYLE|CODE|SVG|svg|text|H1|IFRAME)$/;
  function linkifyEps(root) {
    if (!root || !root.ownerDocument) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (!n.nodeValue || n.nodeValue.indexOf('화') < 0 || !/원작|웹툰/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      for (var e = n.parentNode; e && e !== root.parentNode; e = e.parentNode) { if (e.nodeType === 1 && (SKIP.test(e.nodeName) || e.isContentEditable || (e.classList && e.classList.contains('sx-noep')))) return NodeFilter.FILTER_REJECT; }
      return NodeFilter.FILTER_ACCEPT; } });
    var list = [], n; while ((n = tw.nextNode())) list.push(n);
    list.forEach(function (tn) {
      var t = tn.nodeValue, last = 0, m, frag = null; EPRX.lastIndex = 0;
      while ((m = EPRX.exec(t))) {
        if (m[3] && !/[·,]/.test(m[2]) && +m[3] - +m[2] > 10) continue; // 「웹툰 1~50화」처럼 넓은 범위는 링크로 만들지 않음
        frag = frag || document.createDocumentFragment();
        if (m.index > last) frag.append(t.slice(last, m.index));
        if (/[·,]/.test(m[2])) {
          // 「웹툰 6·14·21화」: 숫자마다 따로 누를 수 있게
          var kk = m[1], nums = m[2].split(/(\s*[·,]\s*)/);
          frag.append(kk + ' ');
          nums.forEach(function (x, i) {
            if (i % 2) { frag.append(x); return; }
            var last1 = i === nums.length - 1 && m[3];
            var lab = last1 ? x + '~' + m[3] : x;
            var b = epLink(kk + ' ' + lab + '화', 'sx-epin'); b.textContent = lab; frag.append(b);
          });
          frag.append('화');
        } else frag.append(epLink(m[0], 'sx-epin'));
        last = m.index + m[0].length;
      }
      if (!frag) return;
      if (last < t.length) frag.append(t.slice(last));
      tn.parentNode.replaceChild(frag, tn);
    });
  }
  function watchEps() {
    var q = [], tm = 0;
    var mo = new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !(n.classList && n.classList.contains('sx-eplink'))) q.push(n); else if (n.nodeType === 3 && n.parentNode) q.push(n.parentNode); }); });
      if (q.length && !tm) tm = setTimeout(function () { tm = 0; var l = q; q = []; l.forEach(function (n) { if (n.isConnected && n.closest && n.closest('#sx-main .sx-view, .sx-dlg, #pane-meet') && !(n.closest('#sx-legacy') && !n.closest('#pane-meet'))) linkifyEps(n); }); }, 120);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    document.querySelectorAll('#sx-main .sx-view').forEach(linkifyEps);
  }
  function epLink(t, cls) {
    var r = epRef(t);
    if (!r) return h('span', { cls: cls || '', title: t, text: t });
    return h('button', { cls: (cls || '') + ' sx-eplink', title: (r.k === 'o' ? '원작 원문 열기: ' : '완성 원고(그림) 열기: ') + t, text: t, onclick: function (e) { e.stopPropagation(); openEp(t); } });
  }

  /* ---------- 저장 (kv/<이름>, 저장할 때마다 이전 판 보관) ---------- */
  var cache = {}, timers = {}, waiting = {};
  /* 작가·스튜디오 자료를 홈페이지 파일로 함께 올린 것(craft/). 저장된 값이 있으면 그것이 먼저, 빈 칸만 채운다 */
  var SEEDS = { perf: '매출_자료.json' };
  function seedMerge(d, sd) {
    if (!sd) return;
    if (sd.rev && (!d.rev || (d.rev.ver || 0) < (sd.rev.ver || 0))) d.rev = sd.rev;
    if (sd.rows) { d.rows = d.rows || {}; Object.keys(sd.rows).forEach(function (k) { if (!d.rows[k]) d.rows[k] = sd.rows[k]; }); }
    if (sd.hist && !(d.hist || []).some(function (x) { return x.what === sd.hist[0].what; })) d.hist = (d.hist || []).concat(sd.hist);
  }
  var store = {
    get: function (name) {
      if (cache[name]) return Promise.resolve(cache[name]);
      if (waiting[name]) return waiting[name];
      waiting[name] = fetch('/api/' + name, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { cache[name] = d && typeof d === 'object' ? d : {}; return cache[name]; })
        .catch(function () { try { cache[name] = JSON.parse(localStorage.getItem('sx_' + name) || '{}'); } catch (e) { cache[name] = {}; } return cache[name]; })
        .then(function (d) { return SEEDS[name] ? fetch('../craft/' + encodeURIComponent(SEEDS[name]), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (sd) { seedMerge(d, sd); return d; }, function () { return d; }) : d; })
        .then(function (d) { delete waiting[name]; return d; });
      return waiting[name];
    },
    // 바꾼 뒤 부르면 0.8초 뒤 한 번에 저장한다
    save: function (name) {
      var d = cache[name]; if (!d) return;
      try { localStorage.setItem('sx_' + name, JSON.stringify(d)); } catch (e) { }
      clearTimeout(timers[name]);
      timers[name] = setTimeout(function () {
        fetch('/api/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
          .then(function (r) { if (!r.ok) throw 0; STUDIO.emit('saved', name); })
          .catch(function () { toast('저장하지 못했습니다 — 이 기기에는 남아 있습니다. 다시 고치면 또 저장합니다', true); });
      }, 800);
    }
  };

  /* ---------- 이벤트 ---------- */
  var subs = {};
  function on(ev, fn) { (subs[ev] = subs[ev] || []).push(fn); }
  function emit(ev, a, b) { (subs[ev] || []).forEach(function (f) { try { f(a, b); } catch (e) { console.error(e); } }); }

  /* ---------- 상태 표시 ---------- */
  var ST = { dis: '논의 중', can: '활용 후보', wip: '작업 중', fix: '확정 설정', pub: '공개 원고', no: '폐기·비채택' };
  function tag(st, label) { return h('span', { cls: 'sx-tg ' + (st || 'dis'), text: label || ST[st] || st }); }
  function srcChip(t) {
    t = String(t || '');
    var k = /^원작/.test(t) ? 'o' : /^웹툰|글콘티|공개/.test(t) ? 'w' : /Codex|Claude|ChatGPT|AI|회의/.test(t) ? 'a' : 'm';
    return h('span', { cls: 'sx-src ' + k, text: t });
  }

  /* ---------- 과거 분석 자료 (원문은 그대로, 상태와 이력은 kv/refs 에 따로) ---------- */
  var REF_ST = { old: ['dis', '과거 제안'], open: ['wip', '미해결 · 검토 중'], chg: ['can', '이후 방향 변경'], drop: ['no', '폐기'], fix: ['fix', '확정'] };
  var USE_NAME = { plan: '스토리 설계판', char: '캐릭터 서사', room: '공동 작가실', cmp: '원작·각색 비교', conti: '콘티 분석', sales: '독자 반응·매출' };
  var refs = {
    all: D.refs || [],
    byId: function (id) { return refs.all.filter(function (r) { return r.id === id; })[0]; },
    state: function (id) { var s = (cache.refs || {})[id]; if (s && s.st) return s; var r = refs.byId(id); return { st: (r && r.st0) || 'old', hist: [] }; },
    setState: function (id, st, note) {
      return store.get('refs').then(function (d) {
        var cur = d[id] || { st: 'old', hist: [] };
        cur.hist = (cur.hist || []).concat([{ from: cur.st || 'old', to: st, note: note || '', ts: Date.now(), who: '작가' }]);
        cur.st = st; d[id] = cur; store.save('refs'); emit('refs'); return cur;
      });
    },
    forUse: function (use) { return refs.all.filter(function (r) { return (r.use || []).indexOf(use) >= 0; }); },
    text: function (r) { return (r.cells || []).join(' '); },
    match: function (q, list) {
      var ts = String(q || '').split(/[\s,.·「」『』()\[\]?!]+/).map(function (w) { return w.replace(/(으로|에서|에게|까지|부터|처럼|보다|하고|은|는|이|가|을|를|의|에|로|와|과|도|만)$/, ''); }).filter(function (w) { return w.length >= 2; });
      if (!ts.length) return [];
      return (list || refs.all).map(function (r) { var t = refs.text(r) + ' ' + r.kind, n = 0; ts.forEach(function (w) { if (t.indexOf(w) >= 0) n++; }); return [n, r]; })
        .filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; });
    },
    // 카드 한 장. opts: {compact, pick(r) 담기 단추, extra(el) 추가 단추}
    card: function (r, opts) {
      opts = opts || {};
      var s = refs.state(r.id), sv = REF_ST[s.st] || REF_ST.old;
      var head = h('div', { cls: 'h' }, tag(sv[0], sv[1]), h('span', { cls: 'sx-src m', text: r.kind }),
        r.mark ? h('span', { cls: 'sx-chip', text: r.mark }) : null,
        h('span', { cls: 'sx-muted', style: 'font-size:11px', text: (r.date ? r.date + ' · ' : '') + '기존 홈페이지 「' + (TABNAME[r.tab] || r.tab) + '」' }));
      var body = h('div', { cls: 'c' });
      (r.cells || []).forEach(function (c, i) {
        if (!c) return;
        var hd = (r.head || [])[i];
        var line = h('div', null, hd ? h('b', { text: hd }) : null, opts.compact && c.length > 160 ? c.slice(0, 158) + '…' : c);
        body.append(line);
      });
      var acts = h('div', { cls: 'acts' });
      if (opts.pick) acts.append(h('button', { cls: 'sx-btn sm', text: opts.pickLabel || '작업 공간에 담기', onclick: function () { opts.pick(r); } }));
      acts.append(h('button', { cls: 'sx-btn sm gh', text: '상태·이력', onclick: function () { refs.edit(r); } }));
      acts.append(h('button', { cls: 'sx-btn sm gh', text: '원래 표에서 보기', onclick: function () { refs.show(r); } }));
      if (opts.extra) opts.extra(acts, r);
      var el = h('div', { cls: 'sx-ref', 'data-ref': r.id }, head, body, acts);
      if (s.hist && s.hist.length) el.append(h('div', { cls: 'sx-note', text: '바뀐 기록 ' + s.hist.length + '건 · 마지막 ' + when(s.hist[s.hist.length - 1].ts) + (s.hist[s.hist.length - 1].note ? ' · ' + s.hist[s.hist.length - 1].note : '') }));
      return el;
    },
    edit: function (r) {
      var s = refs.state(r.id);
      var sel = h('select', { cls: 'sx-sel' });
      Object.keys(REF_ST).forEach(function (k) { var o = h('option', { value: k, text: REF_ST[k][1] }); if (k === s.st) o.selected = true; sel.append(o); });
      var note = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '이유나 근거 (예: 작가 결정으로 취소)' });
      var hist = h('div');
      (s.hist || []).slice().reverse().forEach(function (x) {
        hist.append(h('div', { cls: 'sx-li' }, h('div', null, h('div', { cls: 't', text: (REF_ST[x.from] || [0, x.from])[1] + ' → ' + (REF_ST[x.to] || [0, x.to])[1] }), h('div', { cls: 's', text: when(x.ts) + ' · ' + (x.who || '') + (x.note ? ' · ' + x.note : '') }))));
      });
      if (!(s.hist || []).length) hist.append(h('div', { cls: 'sx-note', text: '아직 바뀐 기록이 없습니다. 기본 상태는 「과거 제안」입니다.' }));
      dlg('과거 자료의 지금 상태', [
        h('p', { cls: 'sx-note', text: '원래 표의 글은 고치지 않습니다. 여기서는 지금 이 자료를 어떻게 다루는지만 정하고, 바꿀 때마다 기록이 남습니다. AI는 상태를 바꾸지 않습니다.' }),
        refs.card(r, { compact: false }), h('div', { cls: 'sx-sec', text: '지금 상태' }), sel, h('div', { cls: 'sx-sec', text: '바꾸는 이유' }), note,
        h('div', { cls: 'sx-sec', text: '바뀐 기록' }), hist],
        [['취소'], ['저장', function () { if (sel.value === s.st && !note.value.trim()) return; refs.setState(r.id, sel.value, note.value.trim()).then(function () { toast('상태를 바꿨습니다 · 기록에 남았습니다'); }); }, 1]]);
    },
    show: function (r) {
      go('lib', { sub: r.tab });
      setTimeout(function () {
        var pane = document.getElementById('pane-' + r.tab); if (!pane) return;
        var want = (r.cells[0] || '').slice(0, 24), hit = null;
        pane.querySelectorAll('details').forEach(function (d) { if (!d.open && d.textContent.indexOf(want) >= 0) d.open = true; });
        pane.querySelectorAll('td,li').forEach(function (td) { if (!hit && td.textContent.indexOf(want) >= 0) hit = td; });
        if (hit) { hit.scrollIntoView({ block: 'center' }); flash(hit.closest('tr') || hit); }
      }, 80);
    }
  };
  var TABNAME = { settings: '설정 정리', wonjak: '원작·각색 정리표', howto: '보는 법', sofar: '웹툰 지금까지', timeline: '타임라인', plan: '편성표', board: '스토리 설계판(목록)', meet: 'AI 회의', bundles: '원작 어디를 쓸까', links: '앞뒤 연결', looks: '인물', map: '원작 지도', drop: '원작 어디에', trash: '휴지통', visit: '접속 기록' };
  function flash(el) { if (!el) return; var o = el.style.outline; el.style.outline = '3px solid #8c80d0'; el.style.outlineOffset = '2px'; setTimeout(function () { el.style.outline = o; }, 2200); }

  /* ---------- AI ---------- */
  var ERR = {
    not_granted: '이 화면이 Claude를 쓰도록 허락되지 않았습니다(허락 창에서 「허용」을 누르면 됩니다)',
    rate_limited: 'Claude 사용량 한도나 호출이 너무 많습니다. 조금 뒤 다시 누르세요',
    sampling_disabled: '이 계정에서 화면 안 Claude 호출을 쓸 수 없습니다',
    session_expired: 'Claude 로그인이 끝났습니다. 다시 로그인해 주세요',
    prompt_too_large: '보낼 글이 너무 깁니다. 나눠서 보내 주세요',
    refused: 'Claude가 이 요청에 답하지 않았습니다',
    empty_completion: 'Claude가 빈 답을 냈습니다. 다시 눌러 주세요',
    upstream_error: '연결이 끊겼습니다. 다시 누르면 다시 묻습니다',
    cancelled: '멈춤',
    invalid_json: 'Claude 답을 정해진 형식으로 읽지 못했습니다. 다시 눌러 주세요',
    images_unavailable: '이 화면에서는 그림을 Claude에게 보낼 수 없습니다(글만 분석합니다)',
    image_rejected: '그림 하나를 Claude가 받지 않았습니다(형식·크기). 다른 파일로 다시 올려 주세요',
    not_declared: '이 화면에 Claude 호출이 꺼져 있습니다', capability_disabled: '이 화면에서 Claude 호출을 쓸 수 없습니다'
  };
  var samp = null;
  function useCap(name) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function w() {
        if (window.claude && typeof window.claude.use === 'function') {
          var done = false, tm = setTimeout(function () { if (!done) { done = true; res(null); } }, 65000);
          window.claude.use(name).then(function (x) { if (!done) { done = true; clearTimeout(tm); res(x); } }, function () { if (!done) { done = true; clearTimeout(tm); res(null); } });
        } else if (Date.now() - t0 < 15000) setTimeout(w, 100); else res(null);
      })();
    });
  }
  var RULES = [
    '너는 웹툰 《' + (WK.title || '작품') + '》 공동 작가실의 AI다. 작가의 ' + (WK.origin ? '각색·' : '') + '콘티 작업을 돕는다.',
    '판단 순서: ' + ((WK.priority && WK.priority.length) ? WK.priority.map(function (x, i) { return (i + 1) + ') ' + x; }).join(' ') : '1) 다음 화를 보고 싶게 만드는 재미 2) ' + (WK.hero || '주인공') + '의 성장과 통쾌함 3) 독자가 좋아할 캐릭터 4) 기대를 쌓고 터뜨리는 보상 5) 완결까지 끌고 갈 중심 스토리 6) 재독에서 살아나는 복선 7) 설정 정합성') + '.',
    '- ' + (WK.origin ? '원작 사실, ' : '') + '공개 원고·작가 확정, 너의 제안을 구별해 적는다. 무엇도 확정하지 않는다(작가가 정한다). 원고는 고치지 않고 분석과 제안만 한다.',
    '- 근거가 없는 것은 추측이라고 밝힌다. 실제 데이터가 없으면 숫자를 지어내지 않는다.',
    '- 구체적인 사건·인물의 선택·결과·컷으로 말한다. 다른 AI 의견에 동조만 하지 말고 독립적으로 판단한다.',
    '- 피드백·설계 전에 함께 받은 확정 설정·작가 결정·원고를 확인하고 그 위에서만 말한다. 기존 설정을 임의로 바꾸거나 앞뒤가 안 맞는 제안을 하지 않는다. 기존 설정과 부딪치는 제안은 「기존 설정과 충돌: (무엇, 근거)」로 밝히고 작가에게 묻는다. 모르는 설정은 지어내지 말고 「자료에서 확인 못 함」이라고 쓴다.',
    WK.origin ? '- 회차는 반드시 「원작 55화」「웹툰 44화」처럼 원작인지 웹툰인지 붙여 쓴다. 여러 화는 「웹툰 6·14·21화」처럼 앞에 한 번 붙인다.' : '- 회차는 「웹툰 44화」처럼 쓴다. 여러 화는 「웹툰 6·14·21화」처럼 앞에 한 번 붙인다.',
    '- 원고 근거: 글콘티와 완성 원고를 함께 본다. 글콘티와 그림이 다르면 그림이 맞다. 그림을 못 봤으면 「글콘티 기준, 원고 미확인」.',
    WK.origin ? '- 판단 기준은 현재 웹툰 각색판(나온 원고·글콘티와 작가 확정 설정)이다. 원작은 참고 자료라, 각색이 원작과 다르다는 이유만으로 오류로 지적하지 않는다.' : '',
    (WK.rules && WK.rules.length) ? WK.rules.map(function (x) { return '- ' + x; }).join('\n') : '',
    '- 한국어로, 짧은 제목과 목록으로.'
  ].filter(Boolean).join('\n');
  var BLOBS = {};
  var ai = {
    // 작가 질문함의 답(확정·생각 메모·나중에)이 이 화면의 모든 Claude 요청에 함께 간다
    get RULES() { try { var n = STUDIO.asks && STUDIO.asks.notes ? STUDIO.asks.notes() : ''; return n ? RULES + '\n\n' + n : RULES; } catch (e) { return RULES; } },
    ERR: ERR,
    sample: function () { if (!samp) samp = useCap('sample'); return samp; },
    // Claude 를 이 화면에서 바로 부른다. opts: {images:[Blob], onText, signal, tier}
    claude: function (input, opts) { return ai._call(input, opts || {}, false); },
    // 답을 JSON 값으로 받는다(sample.json: 앞뒤 설명·코드 울타리를 너그럽게 읽음). 못 읽으면 code 'invalid_json'
    json: function (input, opts) { return ai._call(input, opts || {}, true); },
    // 한 번에 보낼 수 있는 그림 수(이 화면이 그림을 못 보내면 0)
    imgMax: function () { return ai.sample().then(function (s) { return s && s.limits ? s.limits().then(function (l) { return (l && l.images && l.images.maxCount) || 0; }, function () { return 0; }) : 0; }); },
    _call: function (input, opts, asJson) {
      return ai.sample().then(function (s) {
        if (!s) throw { code: 'not_granted', message: '이 화면에서는 Claude를 부를 수 없습니다(Claude 앱·claude.ai 안에서 열어 주세요)' };
        var o = { cache: false, modelTier: opts.tier || 'complex' };
        if (opts.signal) o.signal = opts.signal;
        if (opts.onText) o.onText = opts.onText;
        if (opts.tools) o.tools = opts.tools;
        input = ai.clamp(input);
        var go = function () {
          if (asJson) return (s.json ? s.json(input, o) : s(input, o).then(function (r) { var m = /[\[{][\s\S]*[\]}]/.exec(r.text); try { return JSON.parse(m[0]); } catch (e) { throw { code: 'invalid_json', message: '', text: r.text }; } }));
          return s(input, o).then(function (r) { return r.text + (r.truncated ? '\n\n(길이 제한으로 여기서 끊겼습니다)' : ''); });
        };
        if (opts.images && opts.images.length) {
          return s.limits().then(function (l) {
            if (l && l.images) { o.images = opts.images.slice(0, l.images.maxCount || opts.images.length); if (opts.onImages) opts.onImages(o.images.length, opts.images.length); }
            else if (opts.onImages) opts.onImages(0, opts.images.length);
            return go();
          }, go);
        }
        return go();
      });
    },
    // 한 번에 보낼 수 있는 글은 256KiB. 넘으면 뒤를 줄이고 줄였다고 적는다
    clamp: function (input) {
      if (typeof input !== 'string') return input;
      var enc = new TextEncoder(), max = 240000;
      if (enc.encode(input).length <= max) return input;
      var lo = 0, hi = input.length;
      while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (enc.encode(input.slice(0, mid)).length <= max - 400) lo = mid; else hi = mid - 1; }
      return input.slice(0, lo) + '\n\n(자료가 한 번에 보낼 수 있는 양을 넘어 여기서 줄였습니다. 위에 있는 것만 보고 판단하고, 빠진 부분은 판단하지 마라.)';
    },
    // 올린 그림을 다시 Claude에게 보낼 때: 파일 주소에서 받아 오고, 안 되면 화면에 그린 그림에서 다시 만든다
    blob: function (url) {
      if (BLOBS[url]) return Promise.resolve(BLOBS[url]);
      return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).catch(function () {
        return new Promise(function (res) {
          var im = new Image(); im.onload = function () { try { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(function (b) { res(b); }, 'image/jpeg', 0.88); } catch (e) { res(null); } };
          im.onerror = function () { res(null); }; im.src = url;
        });
      }).then(function (b) { if (b) BLOBS[url] = b; return b; });
    },
    keepBlob: function (url, b) { BLOBS[url] = b; },
    errText: function (e) { var c = (e && e.code) || 'upstream_error'; return (ERR[c] || (e && e.message) || c); },
    chatgptUrl: function (prompt) { return 'https://chatgpt.com/?q=' + encodeURIComponent(String(prompt).slice(0, 7000)); }
  };

  /* ---------- 스토리 설계판 자료(기존 SB)에 담기 ---------- */
  var board = {
    ready: function () {
      return new Promise(function (res) {
        if (window.SB) { board.hook(); return res(true); }
        try { if (typeof window.sbInit === 'function') window.sbInit(); } catch (e) { }
        var n = 0; (function w() { if (window.SB) { board.hook(); return res(true); } if (n++ > 100) return res(false); setTimeout(w, 100); })();
      });
    },
    // 기존 설계판이 저장할 때(sbChanged)마다 새 화면들도 다시 그리도록 알린다. 저장 동작은 그대로.
    hook: function () {
      if (!window.sbChanged || window.sbChanged.__sx) return;
      var orig = window.sbChanged, t = 0;
      window.sbChanged = function () { var r = orig.apply(this, arguments); clearTimeout(t); t = setTimeout(function () { emit('board'); }, 60); return r; };
      window.sbChanged.__sx = 1;
    },
    // {title, text, src, kind, lane(이름), st, ref, b(판 id), meet, ep}
    add: function (o) {
      return board.ready().then(function (ok) {
        if (!ok) { toast('스토리 설계판을 불러오지 못했습니다', true); return null; }
        var b = o.b && window.SB.boards[o.b] ? window.SB.boards[o.b] : window.sbCur();
        var laneName = o.lane || '회의에서 담은 것';
        var lane = (b.lanes || []).filter(function (l) { return l.name === laneName; })[0];
        if (!lane) { lane = { id: window.sbId('l'), name: laneName }; b.lanes.unshift(lane); window.sbTouchBoard(b); }
        var id = window.sbId('n');
        var n = { id: id, b: b.id, lane: lane.id, ord: window.sbNextOrd(b.id, lane.id), title: String(o.title || firstLine(o.text)).slice(0, 80), text: o.text || '', kind: o.kind || 'ai', src: o.src || '', ts: Date.now(), st: o.st || 'dis' };
        if (o.ref) n.ref = o.ref;
        if (o.meet) n.meet = o.meet;
        if (o.ep) n.ep = o.ep;
        if (o.cx != null) { n.cx = o.cx; n.cy = o.cy; }
        window.SB.notes[id] = n; window.sbChanged();
        toast('「' + n.title.slice(0, 30) + '」 — 설계판 「' + laneName + '」 칸에 담았습니다');
        return id;
      });
    }
  };

  /* ---------- 고른 글자 → 카드 (대사·사건·장면·감정선·메모) ---------- */
  var popEl = null, popCtx = null;
  function pickable(container, ctx) {
    container.addEventListener('mouseup', function () { setTimeout(function () { showPop(container, ctx); }, 10); });
    container.addEventListener('touchend', function () { setTimeout(function () { showPop(container, ctx); }, 250); });
  }
  function showPop(container, ctx) {
    var s = window.getSelection(), t = s ? s.toString().trim() : '';
    if (!popEl) {
      popEl = h('div', { id: 'sx-pop', style: 'position:fixed;z-index:80;display:none;gap:3px;background:var(--navy2);border-radius:10px;padding:5px;box-shadow:0 10px 30px rgba(10,10,40,.35)' });
      ['대사', '사건', '장면', '감정선', '메모'].forEach(function (k) {
        popEl.append(h('button', { style: 'border:0;background:none;color:#fff;font-size:12px;padding:5px 9px;border-radius:7px;cursor:pointer;font-family:inherit', text: '＋' + k, onclick: function () {
          var c = popCtx; if (!c || !c.text) return;
          var f = typeof c.ctx === 'function' ? c.ctx() : c.ctx;
          board.add({ title: '[' + k + '] ' + firstLine(c.text).slice(0, 60), text: c.text, src: (f.src || '') + ' · 고른 부분', kind: f.kind || 'ai', lane: f.lane || '회의에서 담은 것', st: 'dis' });
          popEl.style.display = 'none'; try { window.getSelection().removeAllRanges(); } catch (e) { }
        } }));
      });
      document.body.append(popEl);
      document.addEventListener('mousedown', function (e) { if (popEl && !popEl.contains(e.target)) popEl.style.display = 'none'; });
    }
    if (!t || t.length < 2 || !s.anchorNode || !container.contains(s.anchorNode)) { popEl.style.display = 'none'; return; }
    var r = s.getRangeAt(0).getBoundingClientRect();
    popCtx = { text: t, ctx: ctx };
    popEl.style.display = 'flex';
    popEl.style.left = Math.max(8, Math.min(window.innerWidth - 340, r.left)) + 'px';
    popEl.style.top = Math.max(70, r.top - 44) + 'px';
  }


  /* ---------- AI별 독립 의견 + 상호 비평 (콘티 분석·매출·원작 비교·캐릭터가 함께 쓴다) ----------
     세 AI의 역할을 고정하지 않는다. 각자 같은 자료 전체를 독립적으로 분석하고, 그다음 서로의 의견을 비평한다.
     - Claude: 이 화면에서 바로(작가 본인 Claude 사용량). 자료가 길면 앞부분부터 넣을 수 있는 만큼.
     - Codex: 깊이 회의를 켠 경우(WORK.deep)에만. 작가의 작품 저장소 회의 PR로 부른다.
     - ChatGPT: 자동으로 부를 길이 없다. 자료와 요청을 채운 ChatGPT 창을 열고, 답은 붙여 넣기로 받는다.
     저장: kv/aiops[key] = {c:{text,ts}, x:{mid}, g:{text,ts,via}, cr:{text,ts}}  */
  var AIW = { c: ['Claude', '이 화면에서 바로 · 전체 자료 독립 분석', 'C'], x: ['Codex', '깊이 회의(회의 PR) · 저장소 원문까지 읽고 독립 분석', 'Cx'], g: ['ChatGPT', 'ChatGPT 창 · 독립 분석 → 답 붙여 넣기', 'G'] };
  // opts: {key, kind:'conti'|'sales'|'cmp'|'char', title, material:()=>string, task:string, src, lane, images:()=>[Blob]}
  function aiPanel(opts) {
    var box = h('div', { cls: 'sx-aipanel' });
    var bar = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px' });
    var grid = h('div', { cls: 'sx-aio' });
    var crit = h('div', { style: 'margin-top:12px' });
    var secs = {}, ctl = null, unwatch = null, xPosts = [];
    box.append(bar, grid, crit);
    function rec() { return store.get('aiops').then(function (d) { d[opts.key] = d[opts.key] || {}; return d[opts.key]; }); }
    function put(fn) { return store.get('aiops').then(function (d) { d[opts.key] = d[opts.key] || {}; fn(d[opts.key]); store.save('aiops'); }); }
    function sec(k) {
      var one = h('div', { cls: 'cv1', text: '아직 의견이 없습니다' });
      var st = h('span', { cls: 'sx-tg dis', text: '요청 전' });
      var body = h('div', { cls: 'bd2' });
      var d = h('details', { cls: k }, h('summary', null, h('span', { cls: 'sx-who ' + k, text: AIW[k][2] }), h('div', null, h('div', { cls: 'nm' }, AIW[k][0] + ' ', st), h('div', { cls: 'rl', text: AIW[k][1] })), h('span', { html: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>' }), one), body);
      pickable(body, function () { return { src: (opts.src || opts.title || '') + ' · ' + AIW[k][0] + ' 의견', kind: 'ai', lane: opts.lane || '회의에서 담은 것' }; });
      secs[k] = { d: d, one: one, st: st, body: body };
      grid.append(d);
    }
    (WK.deep ? ['c', 'x', 'g'] : ['c', 'g']).forEach(sec);
    function setSec(k, state, text, extra) {
      var s = secs[k];
      s.st.className = 'sx-tg ' + ({ done: 'can', run: 'wip', err: 'no', wait: 'wip' }[state] || 'dis');
      s.st.textContent = { done: '의견 있음', run: '쓰는 중', err: '실패', wait: '기다리는 중' }[state] || '요청 전';
      s.one.textContent = text ? firstLine(text).slice(0, 120) : (state === 'err' ? '실패' : '아직 의견이 없습니다');
      s.body.replaceChildren();
      if (text) s.body.append(md(h('div'), text));
      if (extra) add(s.body, extra);
      if (text && state === 'done') s.body.append(h('div', { cls: 'acts' },
        h('button', { cls: 'sx-btn sm', text: '통째로 설계판에', onclick: function () { board.add({ title: '[' + AIW[k][0] + '] ' + firstLine(text).slice(0, 60), text: text, src: (opts.src || opts.title || '') + ' · ' + AIW[k][0], kind: 'ai', lane: opts.lane || '회의에서 담은 것', st: 'dis' }); } }),
        h('span', { cls: 'sx-note', text: '글자를 긁어 고르면 그 부분만 담깁니다' })));
    }
    function material() { var m = String(opts.material() || ''); return m; }
    function prompt(extra) {
      return [ai.RULES, '', '=== 자료: ' + (opts.title || '') + ' ===', material().slice(0, 60000), '', '=== 할 일 ===', opts.task, extra || '',
        '다른 AI의 의견을 보지 않은 상태에서 너 혼자 독립적으로 전체 자료를 분석하라. 역할을 좁히지 말고 재미·캐릭터·연출·인과·독자 반응 등 필요한 모든 관점에서 보라. 근거(화·컷·줄)를 밝힌다. 끝에 「작업 중 제안 · 확정 아님」.'].join('\n');
    }
    function runClaude() {
      if (ctl) { ctl.abort(); return; }
      ctl = new AbortController(); var t0 = '';
      setSec('c', 'run', '');
      secs.c.d.open = true;
      var imgs = opts.images ? opts.images() : [];
      ai.claude(prompt(imgs.length ? '그림콘티 이미지 ' + imgs.length + '장이 함께 붙어 있다. 컷 구성·시선·표정·연출을 이미지로 직접 보고 판단하라.' : ''), { signal: ctl.signal, images: imgs, onText: function (x) { t0 = x.text; secs.c.one.textContent = firstLine(t0).slice(0, 120); secs.c.body.replaceChildren(md(h('div'), t0)); } })
        .then(function (t) { setSec('c', 'done', t); put(function (r) { r.c = { text: t, ts: Date.now() }; }); },
          function (e) { setSec('c', 'err', t0, h('div', { cls: 'sx-note', style: 'color:#b03a48', text: ai.errText(e) })); })
        .then(function () { ctl = null; drawBar(); });
      drawBar();
    }
    function runCodex() {
      if (!window.LIVE) { toast('공동 작가실 연결이 아직 준비되지 않았습니다. 잠시 뒤 다시 눌러 주세요', true); return; }
      var topic = '[' + (opts.title || '') + ' · ' + ({ conti: '콘티 분석', sales: '독자 반응·매출', cmp: '원작·각색 비교', char: '캐릭터 분석' }[opts.kind] || '분석') + ']\n' + opts.task +
        '\n\n각 AI(Claude 깊이 회의·Codex·ChatGPT)는 역할을 나누지 말고 아래 자료 전체를 각자 독립적으로 분석한 뒤, 서로의 의견을 비평하고 더 나은 수정 방향을 제시한다.\n\n=== 자료 ===\n' + material().slice(0, 30000);
      setSec('x', 'wait', '', h('div', { cls: 'sx-note', text: '깊이 회의를 만드는 중…' }));
      window.LIVE.start(topic, { quick: false, deep: true, kind: opts.kind, ctx: opts.key, stay: true }).then(function (mid) {
        put(function (r) { r.x = { mid: mid, ts: Date.now() }; }); watch(mid);
      }, function () { setSec('x', 'err', '', h('div', { cls: 'sx-note', text: '회의를 만들지 못했습니다' })); });
    }
    function watch(mid) {
      if (unwatch) { try { unwatch(); } catch (e) { } unwatch = null; }
      if (!window.LIVE || !window.LIVE.watch) return;
      unwatch = window.LIVE.watch(mid, function (ps) {
        if (!ps) return;
        xPosts = ps;
        var cx = ps.filter(function (p) { return p.who === 'Codex' && p.text; });
        var deep = ps.filter(function (p) { return p.who === 'Claude' && p.via === 'deep' && p.text; });
        var gp = ps.filter(function (p) { return p.who === 'ChatGPT' && p.text; });
        var goRoom = h('button', { cls: 'sx-btn sm gh', text: '공동 작가실에서 이 회의 보기', onclick: function () { window.LIVE.open(mid); } });
        if (cx.length) setSec('x', 'done', cx.map(function (p) { return p.text; }).join('\n\n---\n\n'), [deep.length ? h('details', null, h('summary', { text: 'Claude 깊이 회의 의견 ' + deep.length + '개' }), md(h('div'), deep.map(function (p) { return p.text; }).join('\n\n---\n\n'))) : null, goRoom]);
        else {
          var m = (window.LIVE.meetings() || []).filter(function (x) { return x.id === mid; })[0] || {};
          var p = m.p_codex || {}, pd = m.p_deep || {};
          setSec('x', p.st === 'failed' || pd.st === 'failed' ? 'err' : 'wait', deep.length ? '' : '', [h('div', { cls: 'sx-note', text: 'Codex를 부르는 중입니다. ' + [pd.note, pd.err, p.note, p.err].filter(Boolean).join(' · ') + ' (보통 수 분)' }),
            deep.length ? h('details', { open: true }, h('summary', { text: '먼저 도착한 Claude 깊이 회의 의견' }), md(h('div'), deep.map(function (p) { return p.text; }).join('\n\n---\n\n'))) : null, goRoom]);
        }
        if (gp.length) setSec('g', 'done', gp.map(function (p) { return p.text; }).join('\n\n---\n\n'));
      });
    }
    function gptPrompt() {
      return '웹툰 《' + (WK.title || '') + '》 작가실 — ' + (opts.title || '') + '\n' + opts.task + '\n다른 AI 의견 없이 독립적으로 분석하고, 근거(화·컷)를 밝혀 줘. 원고를 고치지 말고 제안만.\n\n=== 자료 ===\n' + material().slice(0, 5500);
    }
    function runGpt() {
      var ta = h('textarea', { cls: 'sx-input', rows: 8, style: 'width:100%', placeholder: 'ChatGPT의 답을 붙여 넣으세요(선택).' });
      dlg('ChatGPT 의견', [h('p', { cls: 'sx-note', text: 'ChatGPT를 바깥에서 자동으로 부를 길이 없습니다. 「ChatGPT 창 열기」는 자료와 요청을 채운 새 창을 엽니다(자료가 길면 앞부분 5,500자만). 답을 아래에 붙여 넣으면 다른 의견과 함께 비평에 쓰입니다.' }),
        h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px' }, h('button', { cls: 'sx-btn', text: 'ChatGPT 창 열기', onclick: function () { window.open(ai.chatgptUrl(gptPrompt()), '_blank', 'noopener'); } }),
          h('button', { cls: 'sx-btn gh', text: '요청 글 복사', onclick: function () { navigator.clipboard.writeText(gptPrompt()).then(function () { toast('복사했습니다'); }); } })), ta],
        [['닫기'], ['답 저장', function () { var t = ta.value.trim(); if (!t) return false; setSec('g', 'done', t); put(function (r) { r.g = { text: t, ts: Date.now(), via: 'paste' }; }); }, 1]]);
    }
    function runCrit() {
      var have = [];
      if (secs.c._t) have.push('【Claude】\n' + secs.c._t);
      var cx = xPosts.filter(function (p) { return p.who === 'Codex' && p.text; }).map(function (p) { return p.text; }).join('\n\n');
      if (cx) have.push('【Codex】\n' + cx);
      var dp = xPosts.filter(function (p) { return p.who === 'Claude' && p.via === 'deep' && p.text; }).map(function (p) { return p.text; }).join('\n\n');
      if (dp) have.push('【Claude 깊이 회의】\n' + dp);
      if (secs.g._t) have.push('【ChatGPT】\n' + secs.g._t);
      if (have.length < 2) { toast('비평하려면 두 AI 이상의 의견이 필요합니다', true); return; }
      crit.replaceChildren(h('div', { cls: 'sx-note', text: 'Claude가 서로의 의견을 비평하는 중…' }));
      var out = h('div');
      var input = [ai.RULES, '', '=== 자료: ' + (opts.title || '') + ' ===', material().slice(0, 30000), '', '=== AI별 독립 의견 ===', have.join('\n\n').slice(0, 40000), '', '=== 할 일 ===',
        '위 의견들을 서로 비평하라. 1) 의견마다 가장 강한 점과 가장 약한 점(근거와 함께) 2) 서로 충돌하는 지점과 어느 쪽이 맞는지 3) 모두 놓친 것 4) 셋을 넘어서는 더 나은 수정 방향(구체적인 사건·컷·대사 단위). 동조만 하지 말고 독립적으로 판단하라. 끝에 「작업 중 제안 · 확정 아님」.'].join('\n');
      ai.claude(input, { onText: function (x) { md(out, x.text); } }).then(function (t) {
        md(out, t); put(function (r) { r.cr = { text: t, ts: Date.now() }; });
        drawCrit(t);
      }, function (e) { crit.replaceChildren(h('div', { cls: 'sx-note', style: 'color:#b03a48', text: ai.errText(e) })); });
      crit.replaceChildren(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '상호 비평 · 쓰는 중' }), h('div', { cls: 'sx-bd' }, out)));
      var r = xPosts.length && window.LIVE && rec().then(function (rr) { if (rr.x && rr.x.mid) window.LIVE.send('지금까지 나온 AI별 의견을 서로 비평해 줘. 각 의견의 강점·약점, 충돌 지점, 모두 놓친 것, 더 나은 수정 방향을 구체적으로.', { mid: rr.x.mid, quick: false, deep: true }); });
    }
    function drawCrit(t) {
      var b = md(h('div'), t);
      pickable(b, function () { return { src: (opts.src || opts.title || '') + ' · 상호 비평', kind: 'review', lane: opts.lane || '회의에서 담은 것' }; });
      crit.replaceChildren(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, h('span', { text: '상호 비평 (Claude가 정리 · 깊이 회의를 부른 경우 Codex도 회의에서 비평)' }), h('button', { cls: 'sx-more', text: '설계판에 담기', onclick: function () { board.add({ title: '[상호 비평] ' + (opts.title || ''), text: t, src: (opts.src || '') + ' · 상호 비평', kind: 'review', lane: opts.lane || '회의에서 담은 것', st: 'dis' }); } })), h('div', { cls: 'sx-bd' }, b)));
    }
    function drawBar() {
      bar.replaceChildren(
        WK.deep ? h('button', { cls: 'sx-btn pri sm', text: '세 AI에게 독립 의견 받기', onclick: function () { runClaude(); runCodex(); } }) : null,
        h('button', { cls: 'sx-btn sm' + (WK.deep ? '' : ' pri'), text: ctl ? 'Claude 멈추기' : (WK.deep ? 'Claude만' : 'Claude 의견 받기'), onclick: runClaude }),
        WK.deep ? h('button', { cls: 'sx-btn sm', text: 'Codex(깊이 회의)', onclick: runCodex }) : null,
        h('button', { cls: 'sx-btn sm', text: 'ChatGPT', onclick: runGpt }),
        h('button', { cls: 'sx-btn sm', text: '서로 비평', onclick: runCrit }),
        h('span', { style: 'flex:1' }),
        h('button', { cls: 'sx-btn sm gh', text: '모두 펼치기', onclick: function () { Object.keys(secs).forEach(function (k) { secs[k].d.open = true; }); } }),
        h('button', { cls: 'sx-btn sm gh', text: '모두 접기', onclick: function () { Object.keys(secs).forEach(function (k) { secs[k].d.open = false; }); } }));
    }
    var origSet = setSec;
    setSec = function (k, state, text, extra) { if (!secs[k]) return; secs[k]._t = state === 'done' ? text : secs[k]._t; origSet(k, state, text, extra); };
    drawBar();
    rec().then(function (r) {
      if (r.c && r.c.text) setSec('c', 'done', r.c.text, h('div', { cls: 'sx-note', text: X_WHEN(r.c.ts) + ' 의견' }));
      if (r.g && r.g.text) setSec('g', 'done', r.g.text);
      if (r.x && r.x.mid) { if (window.LIVE) watch(r.x.mid); else on('live', function (t) { if (t === 'ready') watch(r.x.mid); }); }
      if (r.cr && r.cr.text) drawCrit(r.cr.text);
    });
    box.dispose = function () { if (unwatch) try { unwatch(); } catch (e) { } };
    return box;
  }
  function X_WHEN(ms) { return when(ms); }

  /* ---------- 화면 이동 ---------- */
  var ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    room: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    treat: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11"/>',
    lib: '<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="M15.5 4.5l3.6 1 -4 15-3.6-1z"/>',
    plan: '<rect x="3" y="3" width="7" height="5" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="8.5" y="15" width="7" height="5" rx="1"/><path d="M6.5 8v3h11V8M12 11v4"/>',
    char: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5M15 14.6c2.6-.3 4.8 1.2 5.5 4.4"/>',
    cmp: '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>',
    conti: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16"/>',
    sales: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    rec: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    ask: '<path d="M4 5h16v11h-9l-5 4v-4H4z"/><path d="M10 9.2a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4M12 14h.01"/>',
    dict: '<path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1V19c-3-1-6-.8-9 1-3-1.8-6-2-9-1z"/><path d="M12 6.5V20"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.2v.6M12 16.8h.01"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h10"/>', srch: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', memo: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    board: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 21h10"/>',
    grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18"/><circle cx="14" cy="14" r="1.4" fill="currentColor"/><circle cx="18" cy="6" r="1.2" fill="currentColor"/>',
    idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
  };
  function svg(k, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + (ICON[k] || '') + '</svg>'; }
  var NAV = [['home', '홈'], ['room', '공동 작가실'], ['ask', '작가 질문함'], ['idea', '생각 보관함'], ['grid', '회차 한눈에'], ['lib', '자료실'], ['dict', '작법 사전'], ['plan', '스토리 설계판'], ['treat', '트리트먼트 판'], ['char', '캐릭터 서사'], ['cmp', '원작·각색 비교'], ['conti', '콘티 분석'], ['sales', '독자 반응·매출'], ['rec', '기록'], ['help', '사용 안내']];
  if (!WK.origin) NAV = NAV.filter(function (n) { return n[0] !== 'cmp'; });
  // 자료실 하위: 기존 탭(그대로) + 새로 모은 것
  var LIB = [
    ['g', '설정'], ['settings', WK.origin ? '설정 정리 (원작 → 각색)' : '설정 정리'], WK.origin ? ['wonjak', '원작·각색 정리표 (회차·에피소드·떡밥)'] : null,
    ['g', '웹툰'], ['manu', '원고 3분류 (글콘티·그림콘티·완성 원고)'], ['scan', '원고 보기 (그림 · 스크롤)'], ['sofar', '웹툰 글콘티' + (WK.last ? ' 1~' + WK.last + '화' : '')], ['timeline', '타임라인'], ['looks', '인물'], ['links', '앞뒤 연결'],
    WK.origin ? ['g', '원작'] : null, WK.origin ? ['map', '원작 지도'] : null,
    ['g', '작품 방향'], ['howto', '보는 법'], ['plan', '편성표'], ['refs', '과거 분석 자료'],
    ['g', '관리'], ['upload', '올린 자료'], ['trash', '휴지통']
  ].filter(Boolean);
  var LEGACY_OF = { room: 'meet', 'plan-list': 'board' };
  var VIEWS = {}, cur = { v: '', sub: '' };
  function register(id, def) { VIEWS[id] = def; }
  function legacyShow(id) {
    document.body.classList.remove('sx-legacy-off');
    try { origShowTab(id); } catch (e) { console.error(e); }
  }
  function go(v, opts) {
    opts = opts || {};
    if (!NAVSET[v] && v !== 'plan-list') v = 'home';
    var sub = opts.sub || '';
    document.querySelectorAll('.sx-view').forEach(function (e) { e.classList.remove('on'); });
    var leg = LEGACY_OF[v];
    if (v === 'lib') {
      sub = sub || cur.libSub || 'sofar'; cur.libSub = sub;
      libShow(sub);
    } else if (v === 'rec' && sub === 'visit') {
      document.getElementById('sv-rec').classList.add('on'); legacyShow('visit');
    } else if (leg) {
      legacyShow(leg);
      var lv = document.getElementById('sv-' + v); if (lv) lv.classList.add('on');
    } else {
      document.body.classList.add('sx-legacy-off');
      var el = document.getElementById('sv-' + v);
      if (el) el.classList.add('on');
    }
    var navId = v === 'plan-list' ? 'plan' : v;
    document.querySelectorAll('[data-sxgo]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-sxgo') === navId); });
    cur.v = v; cur.sub = sub;
    try { localStorage.setItem('sx_view', JSON.stringify({ v: v, sub: sub })); } catch (e) { }
    var hash = '#' + v + (sub ? '/' + sub : '');
    /* 뒤로 가기 (잘못 눌러 뒤로 가기를 눌러도 사이트에서 나가지 않게):
       화면을 옮길 때마다 기록을 하나 쌓아, 브라우저 뒤로 가기가 바로 앞 화면으로 돌아오게 한다 */
    var st = { sx: 1, v: v, sub: sub, o: navOpts(opts) };
    try { if (opts.fromPop || navBusy) history.replaceState(st, '', hash); else if (!history.state || !history.state.sx || history.state.v !== v || history.state.sub !== sub || JSON.stringify(history.state.o || {}) !== JSON.stringify(st.o)) history.pushState(st, '', hash); } catch (e) { }
    var def = VIEWS[navId];
    if (def && def.show) { try { def.show(opts); } catch (e) { console.error(e); } }
    stripRender(navId);
    if (!opts.keepScroll) window.scrollTo(0, 0);
    emit('view', v, opts);
  }
  var NAVSET = {}; NAV.forEach(function (n) { NAVSET[n[0]] = 1; });
  var navBusy = false;
  // 화면 안 위치(인물·회차·탭)처럼 다시 열 때 필요한 값만 기록에 담는다
  function navOpts(o) { var r = {}; ['id', 'tab', 'mode', 'ep', 'name', 'q', 'cat', 'center', 'sel'].forEach(function (k) { if (o && o[k] != null && o[k] !== '') r[k] = o[k]; }); return r; }
  // 한 화면 안에서 위치가 바뀔 때(인물 바꾸기·회차 바꾸기) 뒤로 가기 기록을 하나 더 쌓는다
  function navMark(o) {
    if (navBusy) return;
    var st = { sx: 1, v: cur.v, sub: cur.sub, o: navOpts(o) }, hs = history.state;
    if (hs && hs.sx && hs.v === st.v && JSON.stringify(hs.o || {}) === JSON.stringify(st.o)) return;
    // 같은 화면에서 방금 쌓은 기록을 자세히 채우는 것이면(예: 인물 id 만 있던 것에 탭이 붙음) 새 칸을 만들지 않는다
    var sub0 = hs && hs.sx && hs.v === st.v && Object.keys(hs.o || {}).every(function (k) { return String(hs.o[k]) === String(st.o[k]); });
    try { if (sub0) history.replaceState(st, '', location.hash); else history.pushState(st, '', location.hash); } catch (e) { }
  }

  /* ---------- 틀 만들기 ---------- */
  var origShowTab = window.showTab;
  function sky(el, seed) {
    var w = 1600, hh = 200, s = seed || 7, rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    var o = '<svg class="sx-sky" viewBox="0 0 ' + w + ' ' + hh + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sxg' + seed + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#151a3d"/><stop offset=".55" stop-color="#2a2466"/><stop offset="1" stop-color="#4a3a8c"/></linearGradient></defs><rect width="' + w + '" height="' + hh + '" fill="url(#sxg' + seed + ')"/>';
    for (var i = 0; i < 90; i++) o += '<circle cx="' + (rnd() * w).toFixed(0) + '" cy="' + (rnd() * hh * .75).toFixed(0) + '" r="' + (rnd() * 1.2 + .3).toFixed(2) + '" fill="#fff" opacity="' + (rnd() * .6 + .2).toFixed(2) + '"/>';
    var layer = function (base, amp, col, op) {
      var p = 'M0 ' + hh + ' L0 ' + base;
      for (var x = 0; x <= w; x += 40) { var t = rnd(); var y = base - (t > .86 ? amp * 1.7 : t > .6 ? amp : amp * .35); p += ' L' + x + ' ' + y.toFixed(0) + ' L' + (x + 20) + ' ' + y.toFixed(0); if (t > .9) p += ' L' + (x + 26) + ' ' + (y - amp * .8).toFixed(0) + ' L' + (x + 32) + ' ' + y.toFixed(0); }
      return o += '<path d="' + p + ' L' + w + ' ' + hh + 'Z" fill="' + col + '" opacity="' + op + '"/>';
    };
    layer(hh * .78, 26, '#3b3580', .45); layer(hh * .86, 22, '#24204f', .7); layer(hh * .93, 14, '#121733', .95);
    el.insertAdjacentHTML('afterbegin', o + '</svg>');
  }
  var MARK = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="#c9c4ec" stroke-width="1.6"/><path d="M20 4 23 17 36 20 23 23 20 36 17 23 4 20 17 17z" fill="#ece8fa"/><circle cx="20" cy="20" r="3" fill="#c9a75e"/></svg>';

  function build() {
    if (document.getElementById('sx-top')) return;
    document.body.classList.add('sx-on');
    try { var th = localStorage.getItem('sx_theme'); if (th) document.documentElement.setAttribute('data-theme', th); } catch (e) { }
    try { var z = +localStorage.getItem('sx_z'); if (z) document.documentElement.style.setProperty('--z', z); } catch (e) { }
    try { if (localStorage.getItem('sx_wide') === '1') document.body.classList.add('sx-wide'); } catch (e) { }
    deviceMode();

    /* 상단 띠 */
    var top = h('header', { id: 'sx-top' });
    sky(top, 3);
    var srch = h('input', { type: 'search', placeholder: (WK.origin ? '원작·' : '') + '글콘티·과거 분석·회의 찾기 (예: 12화, 인물 이름)', 'aria-label': '전체 찾기' });
    var zv = h('span', { text: Math.round(cssZ() * 100) + '%' });
    var memoBtn = h('button', { cls: 'sx-ib sx-hide-m', html: svg('memo') + '메모', title: '메모 쓰는 사람·색, 메모 모아 보기, 형광펜 메모, 내 메모장(F2), 알림' });
    top.append(h('div', { cls: 'sx-in' },
      h('button', { cls: 'sx-brand', onclick: function () { go('home'); }, html: MARK + '<span><b>' + esc(WK.short || WK.title || '작품') + ' 작가실</b><small>' + esc(WK.title || '') + ' · ' + (WK.origin ? '각색과 ' : '') + '장편 설계</small></span>' }),
      h('label', { cls: 'sx-srch', html: svg('srch') }, srch),
      h('div', { cls: 'sx-qa' },
        h('button', { cls: 'sx-ib pri', html: svg('plus') + '새 회의', onclick: function () { go('room'); emit('newMeeting'); } }),
        memoBtn,
        h('button', { cls: 'sx-ib sx-hide-m', html: svg('up') + '올리기', title: '자료(md·txt) 올리기 — 자료실 「올린 자료」', onclick: function () { go('lib', { sub: 'upload' }); } }),
        h('div', { cls: 'sx-scl sx-hide-m', title: '글자·화면 크기' }, h('button', { text: '가-', 'aria-label': '작게', onclick: function () { setZ(-0.1); } }), zv, h('button', { text: '가+', 'aria-label': '크게', onclick: function () { setZ(0.1); } })),
        h('button', { cls: 'sx-ib', id: 'sx-helpbtn', html: svg('help') + '<span class="sx-hide-m">사용 안내</span>', title: '지금 보고 있는 화면의 사용 방법', onclick: function () { go('help', { sec: cur.v === 'help' ? '' : cur.v }); } }),
        h('button', { cls: 'sx-ib', html: svg('moon'), 'aria-label': '밝게·어둡게', title: '밝게·어둡게', onclick: toggleTheme }))));
    function cssZ() { return +getComputedStyle(document.documentElement).getPropertyValue('--z') || 1; }
    function setZ(d) { var z = Math.max(.8, Math.min(1.5, Math.round((cssZ() + d) * 10) / 10)); document.documentElement.style.setProperty('--z', z); zv.textContent = Math.round(z * 100) + '%'; try { localStorage.setItem('sx_z', z); } catch (e) { } emit('zoom', z); }

    /* 옛 메모 도구 줄을 「메모」 안으로 옮긴다(기능 그대로) */
    var memoBox = h('div', { id: 'sx-memo' });
    var mb = document.querySelector('.top .memo-bar');
    if (mb) memoBox.append(mb); else memoBox.append(h('span', { text: '메모 도구를 찾지 못했습니다' }));
    memoBtn.addEventListener('click', function () { memoBox.classList.toggle('on'); });
    document.addEventListener('mousedown', function (e) { if (memoBox.classList.contains('on') && !memoBox.contains(e.target) && !memoBtn.contains(e.target)) memoBox.classList.remove('on'); });

    /* 왼쪽 메뉴 */
    var side = h('nav', { id: 'sx-side', 'aria-label': '작업 공간' });
    NAV.forEach(function (n) {
      if (n[0] === 'rec') side.append(h('hr'));
      side.append(h('button', { cls: 'sx-nv', 'data-sxgo': n[0], html: svg(n[0]) + '<span>' + n[1] + '</span>', onclick: function () { go(n[0]); } }));
    });
    side.append(h('button', { cls: 'sx-nv sx-tog', html: svg('menu') + '<span>메뉴 펼치기</span>', onclick: function () { document.body.classList.toggle('sx-wide'); try { localStorage.setItem('sx_wide', document.body.classList.contains('sx-wide') ? '1' : '0'); } catch (e) { } } }));
    var bnav = h('nav', { id: 'sx-bnav' });
    [['home', '홈'], ['room', '작가실'], ['plan', '설계판'], ['lib', '자료실'], ['more', '더 보기']].forEach(function (n) {
      bnav.append(h('button', { 'data-sxgo': n[0], html: svg(n[0] === 'more' ? 'menu' : n[0]) + n[1], onclick: function () { if (n[0] === 'more') moreMenu(); else go(n[0]); } }));
    });

    /* 본문 */
    var main = h('main', { id: 'sx-main' });
    ['home', 'room', 'ask', 'idea', 'grid', 'lib', 'dict', 'plan', 'treat', 'char', 'cmp', 'conti', 'sales', 'rec', 'help'].forEach(function (v) { main.append(h('section', { cls: 'sx-view', id: 'sv-' + v })); });
    var legacy = h('div', { id: 'sx-legacy' }); LEGACY_EL = legacy;
    var wrap = document.querySelector('body > .wrap');
    if (wrap) { wrap.parentNode.insertBefore(main, wrap); legacy.append(wrap); }
    else document.body.append(main);
    main.append(legacy, h('div', { id: 'sx-stripbox' }));
    document.body.prepend(top, side, bnav, memoBox);

    /* 검색 */
    var find = h('div', { id: 'sx-find', role: 'listbox' });
    document.body.append(find);
    var ft = 0;
    srch.addEventListener('input', function () { clearTimeout(ft); ft = setTimeout(function () { search(srch.value, find); }, 220); });
    srch.addEventListener('keydown', function (e) { if (e.key === 'Escape') { find.classList.remove('on'); srch.blur(); } });
    document.addEventListener('mousedown', function (e) { if (!find.contains(e.target) && e.target !== srch) find.classList.remove('on'); });

    /* 기존 showTab 을 감싸 새 틀과 함께 움직이게(기존 글 안의 「…탭 보기」 연결도 그대로 동작) */
    /* 기존 본체는 열릴 때 마지막 탭(wt_tab)을 다시 띄운다. 새 틀에서는 열 때 마지막 작업 공간이 우선이므로,
       작가가 아직 아무것도 누르지 않은 첫 몇 초 동안의 그 호출은 자료실 기본 탭으로만 기억한다. */
    var booting = true, endBoot = function () { booting = false; };
    setTimeout(endBoot, 6000);
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, endBoot, { once: true, capture: true }); });
    window.showTab = function (id) {
      if (window.__sxInner) return origShowTab(id);
      if (booting) { if (cur.v !== 'lib' && !/^(meet|board|visit)$/.test(id)) cur.libSub = id; return; }
      var map = { meet: ['room'], board: ['plan-list'], visit: ['rec', 'visit'] };
      if (map[id]) { go(map[id][0], { sub: map[id][1] || '' }); return; }
      go('lib', { sub: id });
    };
    var inner = origShowTab;
    origShowTab = function (id) { window.__sxInner = 1; try { inner(id); } finally { window.__sxInner = 0; } };

    buildHome(); buildLib(); buildRec(); buildRoomHead();
    try { watchEps(); } catch (e) { console.error(e); }
    Object.keys(VIEWS).forEach(function (k) { var d = VIEWS[k]; if (d.mount && !d._m) { d._m = 1; try { d.mount(document.getElementById('sv-' + k)); } catch (e) { console.error(e); } } });
    store.get('refs').then(function () { emit('refs'); });

    var start = parseHash() || (function () { try { return JSON.parse(localStorage.getItem('sx_view') || 'null'); } catch (e) { return null; } })() || { v: 'home' };
    // 맨 처음 화면 앞에 한 칸을 두어, 처음 화면에서 뒤로 가기를 눌러도 바로 나가지 않고 한 번 알려 준다
    try { history.replaceState({ sx: 1, guard: 1 }, '', location.hash || '#' + start.v); } catch (e) { }
    go(start.v, { sub: start.sub });
    window.addEventListener('popstate', function (e) {
      var st = e.state;
      if (st && st.guard) { toast('처음 화면입니다 · 한 번 더 뒤로 가면 작품 제작실을 나갑니다'); return; }
      if (!st || !st.sx) return;
      navBusy = true;
      try { go(st.v, Object.assign({}, st.o || {}, { sub: st.sub, fromPop: true })); } finally { navBusy = false; }
    });
    window.addEventListener('hashchange', function () { var p = parseHash(); if (p && (p.v !== cur.v || p.sub !== cur.sub)) go(p.v, { sub: p.sub }); });
  }
  function parseHash() { var m = /^#([a-z-]+)(?:\/([\w-]+))?$/.exec(location.hash || ''); return m && (NAVSET[m[1]] || m[1] === 'plan-list') ? { v: m[1], sub: m[2] || '' } : null; }
  function toggleTheme() {
    var r = document.documentElement, dark = r.getAttribute('data-theme') === 'dark' || (!r.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    r.setAttribute('data-theme', dark ? 'light' : 'dark');
    try { localStorage.setItem('sx_theme', dark ? 'light' : 'dark'); } catch (e) { }
    emit('theme');
  }
  function moreMenu() {
    var box = h('div', { cls: 'sx-tiles' });
    NAV.forEach(function (n) { box.append(h('button', { cls: 'sx-tile', onclick: function () { d.close(); go(n[0]); }, html: '<b>' + svg(n[0]) + n[1] + '</b>' })); });
    /* 휴대폰에서는 맨 위 「메모」「올리기」「가-/가+」 단추가 숨으므로 여기에 모은다 */
    var tools = h('div', { cls: 'sx-tiles sx-more-tools' });
    var call = function (fn) { return function () { d.close(); try { if (typeof window[fn] === 'function') window[fn](); else toast('이 화면에서는 쓸 수 없습니다'); } catch (e) { console.error(e); } }; };
    [['형광펜 메모', call('dhToggle')], ['내 메모장', call('mnToggle')], ['메모 모아 보기', call('memoList')],
     ['자료 올리기', function () { d.close(); go('lib', { sub: 'upload' }); }],
     ['글자 작게', function () { zoomBy(-0.1); }], ['글자 크게', function () { zoomBy(0.1); }]].forEach(function (t) {
      tools.append(h('button', { cls: 'sx-tile', onclick: t[1], html: '<b>' + t[0] + '</b>' }));
    });
    var d = dlg('작업 공간', h('div', {}, box, h('div', { cls: 'sx-more-h', text: '메모 · 도구' }), tools));
  }
  function zoomBy(dz) {
    var z0 = +getComputedStyle(document.documentElement).getPropertyValue('--z') || 1;
    var z = Math.max(.8, Math.min(1.5, Math.round((z0 + dz) * 10) / 10));
    document.documentElement.style.setProperty('--z', z); try { localStorage.setItem('sx_z', z); } catch (e) { } emit('zoom');
    toast('글자 크기 ' + Math.round(z * 100) + '%');
  }

  /* ---------- 휴대폰·아이패드 (앱처럼 보기 쉽게, 컴퓨터용과 별개로) ----------
     손가락으로 쓰는 기기면 sx-touch, 폭 760 이하면 sx-phone, 손가락 + 761~1366이면 sx-tablet.
     아이패드 사파리는 스스로를 맥이라고 알리므로 화면 폭이 아니라 터치 여부로 가른다. 컴퓨터 화면은 바뀌지 않는다. */
  function deviceMode() {
    var b = document.body, de = document.documentElement;
    var touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
    var fine = false; try { fine = matchMedia('(pointer:fine)').matches && !matchMedia('(any-pointer:coarse)').matches; } catch (e) { }
    if (fine) touch = false;
    function set() {
      var w = window.innerWidth;
      b.classList.toggle('sx-touch', touch);
      b.classList.toggle('sx-phone', w <= 760);
      b.classList.toggle('sx-tablet', touch && w > 760 && w <= 1366);
      de.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
    }
    set();
    var t = 0; var later = function () { clearTimeout(t); t = setTimeout(set, 120); };
    window.addEventListener('resize', later); window.addEventListener('orientationchange', later);
    if (touch) touchHighlight();
  }
  /* 손가락 기기에는 「오른쪽 클릭」이 없다 → 글자를 길게 눌러 고르면 아래에 「형광펜 메모」 단추가 뜬다(기존 형광펜 기능 그대로 호출) */
  function touchHighlight() {
    var btn = null, parts = null, tm = 0;
    function hide() { if (btn) btn.style.display = 'none'; }
    function show() {
      var sel = window.getSelection && window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount || typeof window.dhFromSelection !== 'function') { hide(); return; }
      var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (!node || !node.closest || !node.closest('#sx-main') || node.closest('input,textarea,select,[contenteditable=true],#hlNote,#hlPanel')) { hide(); return; }
      var r = sel.getRangeAt(0).getBoundingClientRect(); if (!r || (!r.width && !r.height)) { hide(); return; }
      if (!btn) {
        btn = h('button', { id: 'sx-hlbtn', type: 'button', text: '✎ 형광펜 메모' });
        var grab = function (e) { e.preventDefault(); try { parts = window.dhFromSelection(); } catch (x) { parts = null; } };
        btn.addEventListener('touchstart', grab, { passive: false });
        btn.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); if (!parts) grab(e); });
        btn.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var p = parts; parts = null;
          if (!p) { try { p = window.dhFromSelection(); } catch (x) { p = null; } }
          var br = btn.getBoundingClientRect(); hide();
          if (p && typeof window.dhNoteNew === 'function') window.dhNoteNew(p, br.left + window.scrollX, br.top + window.scrollY);
          else toast('형광펜을 붙일 글자를 다시 골라 주세요');
        });
        document.body.append(btn);
      }
      var top = Math.min(window.innerHeight - 110, r.bottom + 14), left = Math.max(8, Math.min(window.innerWidth - 150, r.left));
      btn.style.top = top + 'px'; btn.style.left = left + 'px'; btn.style.display = 'block';
    }
    document.addEventListener('selectionchange', function () { clearTimeout(tm); tm = setTimeout(show, 350); });
    window.addEventListener('scroll', function () { if (btn && btn.style.display === 'block') { clearTimeout(tm); tm = setTimeout(show, 200); } }, { passive: true });
  }

  /* ---------- 전체 찾기 ---------- */
  function search(q, box) {
    q = String(q || '').trim(); box.replaceChildren();
    if (q.length < 1) { box.classList.remove('on'); return; }
    var add = function (head, items) { if (!items.length) return; box.append(h('div', { cls: 'fh', text: head })); items.forEach(function (x) { box.append(x); }); };
    var res = [];
    var mEp = /^(\d{1,3})\s*화?$/.exec(q);
    if (D.s1) {
      Object.keys(D.s1.sum).forEach(function (n) {
        var s = D.s1.sum[n];
        if ((mEp && +mEp[1] === +n) || (!mEp && s.indexOf(q) >= 0)) res.push(h('button', { cls: 'fr', onclick: function () { box.classList.remove('on'); go('plan', { season: 1, ep: +n }); } }, '웹툰 ' + n + '화 · ', s.slice(0, 70) + '…', h('small', { text: '스토리 설계판 시즌 1에서 보기' })));
      });
    }
    add('웹툰 글콘티 요약', res.slice(0, 8));
    var rr = refs.all.filter(function (r) { return refs.text(r).indexOf(q) >= 0 || r.kind.indexOf(q) >= 0; }).slice(0, 8).map(function (r) {
      return h('button', { cls: 'fr', onclick: function () { box.classList.remove('on'); refs.show(r); } }, r.cells[0].slice(0, 60), h('small', { text: r.kind + ' · 기존 「' + (TABNAME[r.tab] || r.tab) + '」' }));
    });
    add('과거 분석 자료', rr);
    var docs = [];
    document.querySelectorAll('#sx-legacy .pane').forEach(function (p) {
      if (docs.length >= 10) return;
      p.querySelectorAll('h2,h3,h4,summary,td,li,p').forEach(function (el) {
        if (docs.length >= 10 || el.children.length > 6) return;
        var t = el.textContent; var i = t.indexOf(q); if (i < 0) return;
        var tab = p.id.slice(5);
        docs.push(h('button', { cls: 'fr', onclick: function () { box.classList.remove('on'); go(tab === 'meet' ? 'room' : tab === 'board' ? 'plan-list' : 'lib', { sub: tab }); setTimeout(function () { var d = el.closest('details'); if (d) d.open = true; el.scrollIntoView({ block: 'center' }); flash(el); }, 80); } },
          (i > 20 ? '…' : '') + t.slice(Math.max(0, i - 20), i + 50).replace(/\s+/g, ' '), h('small', { text: '홈페이지 「' + (TABNAME[tab] || tab) + '」' })));
      });
    });
    add('홈페이지 문서', docs);
    emit('search', q, function (head, items) { add(head, items); });
    if (!box.children.length) box.append(h('div', { cls: 'fh', text: '찾은 것이 없습니다' }));
    box.classList.add('on');
  }

  /* ---------- 하단 작업 공간 미리보기 ---------- */
  var TILES = [['ask', '작가 질문함', '미해결 쟁점 · 생각만 적어도 됨'], ['plan', '스토리 설계판', '시즌별 캔버스'], ['char', '캐릭터 서사', '인물 × 사건 격자'], ['room', '공동 작가실', 'AI와 회의'], WK.origin ? ['cmp', '원작·각색 비교', '다섯 줄 나란히'] : null, ['conti', '콘티 분석', '올려서 AI 점검'], ['sales', '독자 반응·매출', '실제와 추정 구분']].filter(Boolean);
  var tilePv = {};
  function stripRender(v) {
    var box = document.getElementById('sx-stripbox'); if (!box) return;
    var strip = h('div', { cls: 'sx-strip' }, h('div', { cls: 'sx-hd2', text: '작업 공간' }));
    var grid = h('div', { cls: 'sx-tiles' });
    TILES.forEach(function (t) {
      if (t[0] === v) return;
      var pv = h('div', { cls: 'pv' }), p = h('p', { text: t[2] });
      try { if (tilePv[t[0]]) tilePv[t[0]](pv, p); else pv.innerHTML = miniSvg(t[0]); } catch (e) { pv.innerHTML = miniSvg(t[0]); }
      grid.append(h('button', { cls: 'sx-tile', onclick: function () { go(t[0]); } }, h('b', { html: svg(t[0]) + esc(t[1]) }), p, pv));
    });
    strip.append(grid);
    box.replaceChildren(v === 'home' ? '' : strip);
    var hs = document.getElementById('sx-homestrip'); if (hs) { hs.replaceChildren(); TILES.forEach(function (t) { var pv = h('div', { cls: 'pv' }), p = h('p', { text: t[2] }); try { if (tilePv[t[0]]) tilePv[t[0]](pv, p); else pv.innerHTML = miniSvg(t[0]); } catch (e) { pv.innerHTML = miniSvg(t[0]); } hs.append(h('button', { cls: 'sx-tile', onclick: function () { go(t[0]); } }, h('b', { html: svg(t[0]) + esc(t[1]) }), p, pv)); }); }
  }
  function miniSvg(k) {
    var L = 'var(--line2)', P = 'var(--plum2)', o = '<svg viewBox="0 0 200 74" preserveAspectRatio="none">';
    if (k === 'plan') { [[14, 10], [80, 10], [146, 10], [40, 44], [112, 44]].forEach(function (p) { o += '<rect x="' + p[0] + '" y="' + p[1] + '" width="44" height="18" rx="4" fill="var(--panel)" stroke="' + P + '"/>'; }); o += '<path d="M36 28 62 44M102 28 84 44M146 28 134 44" stroke="' + P + '" fill="none"/>'; }
    else if (k === 'char') { for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) o += '<rect x="' + (10 + c * 31) + '" y="' + (8 + r * 16) + '" width="27" height="12" rx="3" fill="' + ((r + c) % 3 ? 'var(--panel)' : P) + '" stroke="' + L + '" opacity="' + ((r + c) % 3 ? 1 : .55) + '"/>'; }
    else if (k === 'ask') { o += '<rect x="8" y="8" width="58" height="58" rx="5" fill="var(--panel)" stroke="' + L + '"/>'; [16, 28, 40, 52].forEach(function (y, i) { o += '<rect x="14" y="' + y + '" width="46" height="7" rx="3" fill="' + (i === 1 ? P : L) + '"/>'; }); o += '<rect x="74" y="8" width="56" height="34" rx="5" fill="var(--panel)" stroke="' + L + '"/><rect x="136" y="8" width="56" height="34" rx="5" fill="var(--panel)" stroke="' + L + '"/><rect x="74" y="48" width="118" height="18" rx="5" fill="' + P + '" opacity=".25"/>'; }
    else if (k === 'room') { o += '<rect x="8" y="8" width="40" height="58" rx="5" fill="var(--panel)" stroke="' + L + '"/><rect x="54" y="8" width="90" height="58" rx="5" fill="var(--panel)" stroke="' + L + '"/><rect x="150" y="8" width="42" height="58" rx="5" fill="var(--panel)" stroke="' + L + '"/><rect x="62" y="16" width="60" height="9" rx="4" fill="#cc7350" opacity=".5"/><rect x="74" y="31" width="62" height="9" rx="4" fill="#4c6be0" opacity=".5"/><rect x="62" y="46" width="52" height="9" rx="4" fill="#1a9a76" opacity=".5"/>'; }
    else if (k === 'cmp') { for (var i = 0; i < 5; i++) o += '<rect x="' + (8 + i * 38) + '" y="8" width="33" height="58" rx="4" fill="var(--panel)" stroke="' + L + '"/><rect x="' + (12 + i * 38) + '" y="14" width="25" height="6" rx="2" fill="' + P + '" opacity=".6"/>'; }
    else if (k === 'conti') { [10, 26, 38, 56].forEach(function (y, i) { o += '<rect x="20" y="' + y + '" width="70" height="' + [13, 9, 15, 10][i] + '" rx="3" fill="var(--panel)" stroke="' + (i === 2 ? '#d98a6a' : L) + '"/>'; }); [14, 26, 38, 50].forEach(function (y, i) { o += '<rect x="104" y="' + y + '" width="' + [70, 50, 80, 62][i] + '" height="6" rx="3" fill="' + P + '" opacity=".6"/>'; }); }
    else if (k === 'sales') { o += '<path d="M8 60 40 52 72 54 104 40 136 34 168 22 192 18" fill="none" stroke="' + P + '" stroke-width="2"/><path d="M104 40 136 30 168 16 192 10 192 26 168 30 136 40 104 44z" fill="' + P + '" opacity=".18"/>'; }
    return o + '</svg>';
  }

  /* ---------- 홈 ---------- */
  function buildHome() {
    var v = document.getElementById('sv-home');
    var hero = h('div', { cls: 'sx-hero' }); sky(hero, 11);
    var cont = h('div', { cls: 'cont' }, h('b', { text: '이어서 작업' }), h('div', { cls: 'meta', id: 'sx-cont-meta', text: '마지막으로 보던 곳을 불러오는 중…' }), h('div', { id: 'sx-cont-btns', style: 'display:flex;gap:6px;flex-wrap:wrap' }));
    hero.append(h('div', { cls: 'in2' },
      h('div', null, h('div', { style: 'font-size:12px;color:#c9c4ec;margin-bottom:6px', text: '지금 이야기 위치' }),
        h('h2', { text: WK.now || ('웹툰 글콘티 1~' + (WK.last || 0) + '화 → 다음 이야기 설계 중') }),
        h('p', { text: '지금까지의 사건과 앞으로의 설계를 스토리 설계판 한 캔버스에서 이어 봅니다. 각 화가 실제로 공개됐는지는 작가가 표시한 것만 「공개」로 보입니다.' })),
      cont));
    var grid = h('div', { cls: 'sx-grid3', style: 'margin-top:14px' });
    var cMeet = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, '최근 회의', h('button', { cls: 'sx-more', text: '작가실로 →', onclick: function () { go('room'); } })), h('div', { cls: 'sx-bd', id: 'sx-h-meet' }, h('div', { cls: 'sx-note', text: '회의 목록을 불러오는 중…' })));
    var cIssue = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, '미해결 쟁점 · 작가 결정 필요', h('button', { cls: 'sx-more', text: '과거 자료 →', onclick: function () { go('lib', { sub: 'refs' }); } })), h('div', { cls: 'sx-bd', id: 'sx-h-issue' }));
    var cIdea = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, '생각 보관함 · 목차별로 담기', h('button', { cls: 'sx-more', text: '카드로 펼치기 →', onclick: function () { go('idea'); } })), h('div', { cls: 'sx-bd', id: 'sx-h-idea' }, h('div', { cls: 'sx-note', text: '불러오는 중…' })));
    var cChg = h('div', { cls: 'sx-card', style: 'grid-column:1/-1' }, h('div', { cls: 'sx-hd' }, '최근 수정 자료', h('button', { cls: 'sx-more', text: '기록 →', onclick: function () { go('rec'); } })), h('div', { cls: 'sx-bd', id: 'sx-h-chg' }, h('div', { cls: 'sx-note', text: '불러오는 중…' })));
    var cAsk = h('div', { cls: 'sx-card', style: 'grid-column:1/-1' }, h('div', { cls: 'sx-hd' }, '작가 질문함 · 정할 것과 미해결 쟁점', h('button', { cls: 'sx-more', text: '질문함 →', onclick: function () { go('ask'); } })), h('div', { cls: 'sx-bd', id: 'sx-h-ask' }, h('div', { cls: 'sx-note', text: '불러오는 중…' })));
    var BIG = WK.bigBoard || '';
    var cBig = !BIG ? null : h('div', { cls: 'sx-card', style: 'grid-column:1/-1' }, h('div', { cls: 'sx-hd' }, '결말까지 큰 그림 판 (화이트보드)'),
      h('div', { cls: 'sx-bd', style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' },
        h('a', { cls: 'sx-btn pri', href: BIG, target: '_blank', rel: 'noopener', style: 'text-decoration:none', text: '큰 그림 판 열기 ↗' }),
        h('button', { cls: 'sx-btn', text: '정리본 보기', onclick: bigShow }),
        h('span', { cls: 'sx-muted', id: 'sx-h-big', style: 'font-size:12.5px', text: '원본은 판 하나 · 「판 옮겨」 할 때 정리본으로 옮겨져 회의가 읽습니다' })));
    if (cBig) grid.append(cBig);
    grid.append(cAsk, cMeet, cIssue, cIdea, cChg);
    v.append(hero, grid, h('div', { cls: 'sx-strip' }, h('div', { cls: 'sx-hd2', text: '작업 공간' }), h('div', { cls: 'sx-tiles', id: 'sx-homestrip' })));
    register('home', { show: homeFill });
  }
  function bigShow() {
    fetch('/api/cv-bigboard', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var box = h('div', { style: 'max-height:65vh;overflow:auto;font-size:13.5px' });
      if (!d || !d.md) { box.append(h('div', { cls: 'sx-note', text: '아직 옮긴 정리본이 없습니다' })); }
      else { md(box, d.md); }
      dlg('큰 그림 판 정리본 (사본 · 고치는 곳은 판)', box, [['닫기']]);
    }).catch(function () { toast('정리본을 불러오지 못했습니다', true); });
  }
  function homeFill() {
    var last = null; try { last = JSON.parse(localStorage.getItem('sx_last') || 'null'); } catch (e) { }
    var meta = document.getElementById('sx-cont-meta'), btns = document.getElementById('sx-cont-btns');
    btns.replaceChildren();
    if (last && last.v && last.v !== 'home') { meta.textContent = '마지막: ' + ((NAV.filter(function (n) { return n[0] === last.v; })[0] || [0, last.v])[1]) + (last.sub ? ' · ' + (TABNAME[last.sub] || last.sub) : '') + ' · ' + when(last.ts); btns.append(h('button', { cls: 'sx-btn sm', text: '이어서 열기', onclick: function () { go(last.v, { sub: last.sub }); } })); }
    else meta.textContent = '작업 공간을 고르세요';
    btns.append(h('button', { cls: 'sx-btn sm', text: '새 회의', onclick: function () { go('room'); emit('newMeeting'); } }), h('button', { cls: 'sx-btn sm', text: '설계판', onclick: function () { go('plan'); } }));
    // 미해결 쟁점: 작가 결정 필요 + 결말안 미해결 중 아직 「확정·폐기」가 아닌 것
    var iss = document.getElementById('sx-h-issue'); iss.replaceChildren();
    var open = refs.all.filter(function (r) { var st = refs.state(r.id).st; return (r.kind === '작가 결정 필요' || /비어 있음|반쯤|갈림/.test(r.cells.join(' ')) && r.kind === '기존 결말안의 미해결 문제') && st !== 'fix' && st !== 'drop'; });
    open.slice(0, 6).forEach(function (r) { iss.append(h('div', { cls: 'sx-li' }, h('div', null, h('div', { cls: 't', text: (r.cells.length > 1 ? r.cells[1] : r.cells[0]).slice(0, 70) }), h('div', { cls: 's' }, tag(REF_ST[refs.state(r.id).st][0], REF_ST[refs.state(r.id).st][1]), r.kind)))); });
    if (!open.length) iss.append(h('div', { cls: 'sx-note', text: '열린 쟁점이 없습니다' }));
    chgFill();
    emit('homeFill');
  }
  // 최근 수정 자료: 저장할 때마다 남는 이전 판 기록(histidx)에서 이름마다 마지막 저장 시각을 모아 최근 것부터
  function chgFill() {
    var box = document.getElementById('sx-h-chg'); if (!box) return;
    useCap('db').then(function (db) {
      if (!db) { box.replaceChildren(h('div', { cls: 'sx-note', text: '저장소에 연결하지 못했습니다' })); return; }
      var names = Object.keys(KVNAME);
      return Promise.all(names.map(function (n) { return db.doc('histidx/' + n).get().then(function (s) { var l = s && s.exists ? (s.data().list || []) : []; return [n, l.length ? Math.max.apply(null, l) : 0, l.length]; }, function () { return [n, 0, 0]; }); })).then(function (rows) {
        rows = rows.filter(function (r) { return r[1]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
        if (!rows.length) { box.replaceChildren(h('div', { cls: 'sx-note', text: '아직 저장 기록이 없습니다' })); return; }
        var wrap = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:4px 18px' });
        rows.forEach(function (r) { wrap.append(h('div', { cls: 'sx-li', style: 'border-top:0;padding:6px 0' }, h('div', null, h('div', { cls: 't', text: KVNAME[r[0]] }), h('div', { cls: 's', text: '마지막 저장 ' + when(r[1]) + ' · 이전 판 ' + r[2] + '개' })))); });
        box.replaceChildren(wrap);
      });
    }).catch(function () { box.replaceChildren(h('div', { cls: 'sx-note', text: '불러오지 못했습니다' })); });
  }

  /* ---------- 자료실 ---------- */
  var libTree = null, libBox = null;
  function buildLib() {
    var v = document.getElementById('sv-lib');
    libTree = h('div', { cls: 'sx-tree' });
    LIB.forEach(function (x) {
      if (x[0] === 'g') { libTree.append(h('div', { cls: 'g', text: x[1] })); return; }
      libTree.append(h('button', { 'data-lib': x[0], text: x[1], onclick: function () { go('lib', { sub: x[0] }); } }));
    });
    libBox = h('div');
    v.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '자료실' }), h('span', { cls: 'sx-sub', text: '기존 홈페이지 자료는 그대로 — 용도별로 묶었습니다' })), h('div', { cls: 'sx-lib' }, libTree, libBox));
    // 올린 자료 칸(#upBox)을 「올린 자료」로 옮긴다 — 같은 칸이라 올리기·보기·내려받기·지우기 그대로
    var up = document.getElementById('upBox');
    libBox._up = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '올린 자료 — md·txt 올리기·보기·내려받기' }), h('div', { cls: 'sx-bd' }, up ? up : h('div', { cls: 'sx-empty', text: '올리기 칸을 찾지 못했습니다' })));
    libBox._refs = h('div');
    libBox._set = h('div'); libBox._wj = h('div');
    libBox._manu = manuPage();
    libBox._scan = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' }));
  }

  /* 원고 3분류: 글콘티 · 그림콘티 · 완성 원고. 그림은 「원고 보기」에 올리고, 공개 링크는 만들지 않는다. */
  function manuPage() {
    var M = WK.manu || {};
    var R = [
      ['글콘티', '회차별 텍스트 콘티 — 컷·대사·지문.', M.conti || (WK.last ? '1~' + WK.last + '화' : '아직 없음'), '이 홈페이지 · 작품 저장소', '웹툰 N화 글콘티', function () { go('lib', { sub: 'sofar' }); }, '글콘티 열기'],
      ['그림콘티', '그림으로 그린 콘티 이미지.', M.storyboard || '「원고 보기」에 올린 만큼', '「원고 보기」', '웹툰 N화 그림콘티', function () { go('lib', { sub: 'scan' }); }, '원고 보기 (스크롤)'],
      ['완성 원고', '완성 그림 원고 이미지.', M.final || '「원고 보기」에 올린 만큼', '「원고 보기」', '웹툰 N화 완성 원고', function () { go('lib', { sub: 'scan' }); }, '원고 보기 (스크롤)']
    ];
    var tb = h('table', { cls: 'sx-tbl', style: 'width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.65' },
      h('thead', null, h('tr', null, ['분류', '무엇', '회차·수량', '있는 곳', '근거 표기', ''].map(function (t) { return h('th', { style: 'text-align:left;padding:7px 8px;border-bottom:2px solid var(--line);white-space:nowrap', text: t }); }))),
      h('tbody', null, R.map(function (r) { return h('tr', null,
        h('td', { style: 'padding:8px;border-bottom:1px solid var(--line);font-weight:800;white-space:nowrap', text: r[0] }),
        h('td', { style: 'padding:8px;border-bottom:1px solid var(--line)', text: r[1] }),
        h('td', { style: 'padding:8px;border-bottom:1px solid var(--line)', text: r[2] }),
        h('td', { style: 'padding:8px;border-bottom:1px solid var(--line)', text: r[3] }),
        h('td', { style: 'padding:8px;border-bottom:1px solid var(--line);white-space:nowrap', text: '「' + r[4] + '」' }),
        h('td', { style: 'padding:8px;border-bottom:1px solid var(--line)' }, h('button', { cls: 'sx-btn sm gh', text: r[6], onclick: r[5] }))); })));
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '원고 3분류 — 글콘티 · 그림콘티 · 완성 원고' }), h('div', { cls: 'sx-bd' },
      h('div', { style: 'overflow-x:auto' }, tb),
      h('ul', { style: 'font-size:13.5px;line-height:1.8;margin:12px 0 0;padding-left:20px' },
        h('li', { text: '셋은 서로 대신하지 않습니다. 완성 원고가 최종이고, 글콘티와 그림이 줄 단위로 다르면 그림이 맞습니다.' }),
        h('li', { text: '아직 완성 원고가 없는 화의 글콘티·그림콘티를 근거로 쓸 때는 「최종 편집 전」으로 적고 확정 사실처럼 쓰지 않습니다.' }),
        h('li', { text: '그림콘티·완성 원고 그림은 「원고 보기」에 올려 두고 회차별로 스크롤해 봅니다. 이 홈페이지는 작가 계정 전용이고, 그림의 공개 링크는 만들지 않습니다.' }),
        h('li', { text: 'AI는 회의·피드백에서 글콘티와 완성 원고를 함께 근거로 씁니다. 원고 보기에 그 화 그림이 없으면 「글콘티 기준, 원고 미확인」으로 적습니다.' }))));
  }
  function libShow(sub) {
    var v = document.getElementById('sv-lib'); v.classList.add('on');
    libTree.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lib') === sub); });
    var legacy = legacyEl();
    // 이 작품에 없는 자료실 칸(예: 오리지널 작품의 원작 지도)을 주소로 열면 글콘티로
    var LEGACY_SUBS = { upload: 1, refs: 1, manu: 1, scan: 1, settings: 1, wonjak: WK.origin ? 1 : 0 };
    if (!LEGACY_SUBS[sub] && !(legacy && legacy.querySelector('#pane-' + sub))) sub = 'sofar';
    if (sub === 'wonjak' && !WK.origin) sub = 'settings';
    libTree.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lib') === sub); });
    if (sub === 'upload' || sub === 'refs' || sub === 'manu' || sub === 'scan' || sub === 'settings' || sub === 'wonjak') {
      document.body.classList.add('sx-legacy-off');
      backLegacy();   // 옛 화면을 떼어 내지 않고 본문 자리로 돌려 숨긴다
      libBox.replaceChildren(sub === 'wonjak' ? libBox._wj : sub === 'settings' ? libBox._set : sub === 'upload' ? libBox._up : sub === 'manu' ? libBox._manu : sub === 'scan' ? libBox._scan : libBox._refs);
      // 올리기 칸이 화면에 붙은 뒤 한 번 더 켠다
      if (sub === 'upload' && !document.getElementById('upList') && typeof window.upInit === 'function') { try { window.upInit(); } catch (e) { console.error(e); } }
      if (sub === 'scan' && window.MANU && !libBox._scan._m) { libBox._scan._m = 1; window.MANU.mount(libBox._scan.firstChild); }
      if (sub === 'refs') refsPage(libBox._refs);
      if (sub === 'wonjak') { if (window.WONJAK) window.WONJAK.mount(libBox._wj); else libBox._wj.replaceChildren(h('div', { cls: 'sx-empty', text: '원작·각색 정리표 화면을 불러오지 못했습니다' })); }
      if (sub === 'settings') { if (window.SETTINGS) window.SETTINGS.mount(libBox._set); else libBox._set.replaceChildren(h('div', { cls: 'sx-empty', text: '설정 정리 화면을 불러오지 못했습니다' })); }
    } else {
      // 「웹툰 글콘티」 맨 위에 글콘티 올리기 칸
      if (sub === 'sofar' && window.MANU && window.MANU.contiUp) { if (!libBox._ct) { libBox._ct = h('div'); window.MANU.contiUp(libBox._ct); } libBox.replaceChildren(libBox._ct, legacy); }
      else libBox.replaceChildren(legacy);
      legacyShow(sub);
    }
  }
  // 옛 자료 화면(#sx-legacy)은 자료실 칸으로 옮겨 다닌다. 새 칸(설정 정리 등)이 그 칸을 비우면 문서에서 떨어져 나가
  // getElementById 로 다시 찾지 못해 빈 화면이 될 수 있어, 처음 찾은 것을 붙잡아 둔다.
  var LEGACY_EL = null;
  function legacyEl() { if (!LEGACY_EL) LEGACY_EL = document.getElementById('sx-legacy'); return LEGACY_EL; }
  function backLegacy() { var main = document.getElementById('sx-main'), lg = legacyEl(), sb = document.getElementById('sx-stripbox'); if (lg && lg.parentNode !== main) main.insertBefore(lg, sb); }
  on('view', function (v) { if (v !== 'lib') backLegacy(); try { localStorage.setItem('sx_last', JSON.stringify({ v: cur.v, sub: cur.sub, ts: Date.now() })); } catch (e) { } });

  // 과거 분석 자료 전체 목록 (상태별·종류별·작업 공간별)
  var refFilter = { st: '', kind: '', use: '', q: '' };
  function refsPage(box) {
    box.replaceChildren();
    var kinds = []; refs.all.forEach(function (r) { if (kinds.indexOf(r.kind) < 0) kinds.push(r.kind); });
    var selK = h('select', { cls: 'sx-sel' }, h('option', { value: '', text: '모든 종류 (' + refs.all.length + ')' }));
    kinds.forEach(function (k) { var n = refs.all.filter(function (r) { return r.kind === k; }).length; selK.append(h('option', { value: k, text: k + ' (' + n + ')' })); });
    selK.value = refFilter.kind;
    var selS = h('select', { cls: 'sx-sel' }, h('option', { value: '', text: '모든 상태' })); Object.keys(REF_ST).forEach(function (k) { selS.append(h('option', { value: k, text: REF_ST[k][1] })); }); selS.value = refFilter.st;
    var selU = h('select', { cls: 'sx-sel' }, h('option', { value: '', text: '모든 작업 공간' })); Object.keys(USE_NAME).forEach(function (k) { selU.append(h('option', { value: k, text: USE_NAME[k] + '에 연결' })); }); selU.value = refFilter.use;
    var q = h('input', { cls: 'sx-input', placeholder: '찾기', value: refFilter.q });
    var list = h('div');
    function paint() {
      refFilter = { st: selS.value, kind: selK.value, use: selU.value, q: q.value.trim() };
      list.replaceChildren();
      var xs = refs.all.filter(function (r) { return (!refFilter.kind || r.kind === refFilter.kind) && (!refFilter.st || refs.state(r.id).st === refFilter.st) && (!refFilter.use || (r.use || []).indexOf(refFilter.use) >= 0) && (!refFilter.q || refs.text(r).indexOf(refFilter.q) >= 0); });
      list.append(h('div', { cls: 'sx-note', text: xs.length + '줄' }));
      xs.forEach(function (r) { list.append(refs.card(r, { pick: function (x) { board.add({ title: x.cells[0], text: x.cells.join('\n'), src: '과거 분석 · ' + x.kind + ' · ' + (x.date || ''), kind: 'review', lane: '과거 분석에서 가져온 것', ref: x.id, st: 'dis' }); }, pickLabel: '설계판에 담기' })); });
    }
    [selK, selS, selU].forEach(function (s) { s.addEventListener('change', paint); });
    q.addEventListener('input', paint);
    box.append(h('div', { cls: 'sx-card' },
      h('div', { cls: 'sx-hd' }, '과거 분석 자료 — 구조적 장애물·서사 공백·캐릭터별 보완·결말안 미해결 문제'),
      h('div', { cls: 'sx-bd' },
        h('p', { cls: 'sx-note', text: '기존 홈페이지 표의 줄을 글자 그대로 옮긴 카드입니다(' + refs.all.length + '줄). 원래 표도 그 탭에 그대로 있습니다. 상태 기본값은 「과거 제안」이고, 「상태·이력」에서 작가가 바꿀 때마다 기록이 남습니다. 「당시 표기」는 원래 표에 적혀 있던 말입니다. 각 카드는 스토리 설계판·캐릭터 서사·공동 작가실·원작·각색 비교·콘티 분석에 연결돼 있습니다.' }),
        h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0' }, selK, selS, selU, q), list)));
    paint();
  }
  on('refs', function () { if (cur.v === 'lib' && cur.sub === 'refs') refsPage(libBox._refs); });

  /* ---------- 공동 작가실 머리 (기존 「AI 회의」 탭 위) ---------- */
  function buildRoomHead() {
    var v = document.getElementById('sv-room');
    v.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '공동 작가실' }), h('span', { cls: 'sx-sub', text: (WK.deep ? 'Claude·Codex·ChatGPT와' : 'Claude와') + ' 회의 · 고른 부분만 담아 조합' })));
  }

  /* ---------- 기록 ---------- */
  function buildRec() {
    var v = document.getElementById('sv-rec');
    var seg = h('div', { cls: 'sx-seg' });
    var body = h('div', { style: 'margin-top:12px' });
    [['hist', '변경 이력 · 되돌리기'], ['inv', '개편 대조표'], ['visit', '접속 기록']].forEach(function (x) {
      seg.append(h('button', { 'data-rs': x[0], text: x[1], onclick: function () { go('rec', { sub: x[0] }); } }));
    });
    v.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '기록' }), h('span', { cls: 'sx-sub', text: '저장할 때마다 남는 이전 판 · 개편 전후 대조' })), seg, body);
    register('rec', { show: function (o) {
      var sub = (o && o.sub) || 'hist';
      seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-rs') === sub); });
      if (sub === 'visit') { body.replaceChildren(h('p', { cls: 'sx-note', text: '아래는 기존 「접속 기록」 탭입니다.' })); return; }
      document.body.classList.add('sx-legacy-off');
      if (sub === 'inv') invPage(body); else histPage(body);
    } });
  }
  var KVNAME = { memos: '메모', hl: '원작 형광펜', dochl: '문서 형광펜', edits: '문서 고친 것', plan: '편성표', 'note-me': '내 메모장', board: '스토리 설계판', uploads: '올린 자료 목록', studio: '설계판 캔버스·회차 상태·캐릭터·비교', conti: '콘티 분석', perf: '실제 성과 데이터', refs: '과거 자료 상태', asks: '작가 질문함 답·논의', chars: '캐릭터 작가 선택', cmp: '원작·각색 비교', aiops: 'AI별 의견' , ideas: '생각 보관함', epgrid: '회차 한눈에 (긴장도·복선 표시)', vreader: '가상 독자 반응', structchk: '구조 점검 메모·결과'};
  function histPage(body) {
    body.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    useCap('db').then(function (db) {
      if (!db) { body.replaceChildren(h('div', { cls: 'sx-empty', text: '저장소에 연결하지 못했습니다' })); return; }
      var names = Object.keys(KVNAME);
      Promise.all(names.map(function (n) { return db.doc('histidx/' + n).get().then(function (s) { return [n, s && s.exists ? (s.data().list || []) : []]; }, function () { return [n, []]; }); })).then(function (rows) {
        var card = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '저장할 때마다 남는 이전 판 (이름마다 최근 30개)' }));
        var bd = h('div', { cls: 'sx-bd' });
        bd.append(h('p', { cls: 'sx-note', text: '「이 판 보기」로 그때 내용을 확인하고, 「이 판으로 되돌리기」를 누르면 지금 내용 위에 그 판을 다시 저장합니다(지금 내용도 이전 판으로 남으니 다시 되돌릴 수 있습니다).' }));
        rows.forEach(function (r) {
          var list = r[1].slice().sort(function (a, b) { return b - a; });
          var det = h('details', null, h('summary', { text: KVNAME[r[0]] + ' — ' + list.length + '개' + (list[0] ? ' · 마지막 ' + when(list[0]) : '') }));
          list.slice(0, 30).forEach(function (ts) {
            det.append(h('div', { cls: 'sx-li' }, h('div', { style: 'flex:1' }, h('div', { cls: 't', text: when(ts) })),
              h('button', { cls: 'sx-btn sm', text: '이 판 보기', onclick: function () { loadHist(db, r[0], ts).then(function (s) { dlg(KVNAME[r[0]] + ' · ' + when(ts), h('pre', { style: 'white-space:pre-wrap;font-size:12px;max-height:60vh;overflow:auto', text: pretty(s) })); }); } }),
              h('button', { cls: 'sx-btn sm', text: '이 판으로 되돌리기', onclick: function () {
                dlg('되돌리기', h('p', { text: KVNAME[r[0]] + '을(를) ' + when(ts) + ' 판으로 되돌릴까요? 지금 내용은 이전 판으로 남습니다. 되돌린 뒤 페이지를 새로 고칩니다.' }), [['취소'], ['되돌리기', function () {
                  loadHist(db, r[0], ts).then(function (s) { return fetch('/api/' + r[0], { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: s }); }).then(function (x) { if (!x.ok) throw 0; toast('되돌렸습니다. 새로 고칩니다'); setTimeout(function () { location.reload(); }, 900); }).catch(function () { toast('되돌리지 못했습니다', true); });
                }, 1]]);
              } })));
          });
          bd.append(det);
        });
        card.append(bd); body.replaceChildren(card);
      });
    });
  }
  function pretty(s) { try { return JSON.stringify(JSON.parse(s), null, 1).slice(0, 200000); } catch (e) { return String(s || ''); } }
  function loadHist(db, name, ts) {
    var p = 'hist/' + name + '@' + ts;
    return db.doc(p).get().then(function (snap) {
      var d = snap && snap.exists ? snap.data() : null; if (!d) return '';
      if (d.s != null) return d.s;
      var ps = []; for (var i = 0; i < (d.n || 0); i++) ps.push(db.doc(p + '~' + i).get());
      return Promise.all(ps).then(function (ss) { return ss.map(function (x) { return x && x.exists ? x.data().s || '' : ''; }).join(''); });
    });
  }
  function invPage(body) {
    var inv = D.inv || [];
    var card = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '개편 대조표 — 기존 홈페이지 항목이 새 화면 어디에 있는지' }));
    var bd = h('div', { cls: 'sx-bd' });
    bd.append(h('p', { cls: 'sx-note', text: '빌드할 때 기존 홈페이지의 탭·제목·표를 모두 세어 이 표를 만들고, 화면이 열릴 때 그 항목이 지금 페이지 안에 실제로 있는지 다시 확인합니다. 「찾음」이 아닌 줄이 있으면 누락입니다.' }));
    var t = h('table', { cls: 'sx-tbl' }, h('tr', null, ['기존 탭', '제목·항목', '종류', '새 화면 위치', '지금 페이지에'].map(function (x) { return h('th', { text: x }); })));
    var miss = 0;
    inv.forEach(function (x) {
      var ok = true;
      if (x.sel) { try { ok = !!document.querySelector(x.sel) || !!(libBox && libBox._up && libBox._up.querySelector(x.sel)); } catch (e) { ok = false; } }   // 올린 자료 칸은 「자료실 › 올린 자료」를 열 때만 화면에 붙는다
      if (ok && x.text) { var p = document.getElementById('pane-' + x.tab); ok = !!(p && p.textContent.indexOf(x.text) >= 0); }
      if (!ok) miss++;
      t.append(h('tr', null, h('td', { text: TABNAME[x.tab] || x.tab || '' }), h('td', { text: x.name }), h('td', { text: x.kind }), h('td', { text: x.where }), h('td', null, ok ? tag('pub', '찾음') : tag('no', '없음'))));
    });
    bd.append(h('p', { style: 'font-weight:700', text: '항목 ' + inv.length + '개 · 찾음 ' + (inv.length - miss) + ' · 없음 ' + miss }), h('div', { cls: 'sx-scroll', style: 'max-height:70vh' }, t));
    card.append(bd); body.replaceChildren(card);
  }

  /* ---------- 내보내기 ---------- */
  window.STUDIO = {
    h: h, esc: esc, when: when, rid: rid, toast: toast, md: md, mdHtml: mdHtml, firstLine: firstLine, dlg: dlg, svg: svg, flash: flash,
    data: D, store: store, on: on, emit: emit, ST: ST, tag: tag, srcChip: srcChip, refs: refs, REF_ST: REF_ST, USE_NAME: USE_NAME,
    epRef: epRef, openEp: openEp, epLink: epLink, navMark: navMark, ok: ok,
    ai: ai, board: board, pickable: pickable, aiPanel: aiPanel, go: go, register: function (id, def) { register(id, def); if (document.getElementById('sx-top') && def.mount && !def._m) { def._m = 1; try { def.mount(document.getElementById('sv-' + id)); } catch (e) { console.error(e); } } },
    tile: function (id, fn) { tilePv[id] = fn; }, cur: function () { return cur; }, useCap: useCap, sky: sky
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else setTimeout(build, 0);
})();
