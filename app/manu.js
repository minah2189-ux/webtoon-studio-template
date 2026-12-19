/* 원고 보기 — 완성 원고·그림콘티 그림을 회차별로 세로 스크롤
   - 그림은 이 홈페이지(작가 계정 전용 비공개 Claude 아티팩트)의 파일 저장소(assets)에만 둔다. 공개 링크·외부 서비스에는 올리지 않는다.
     저장 한도: 파일 5,000개 · 1GB. 그래서 올릴 때 너비 720px 이하·WebP 0.8로 줄인다 — 원본 파일은 작가 PC에 그대로.
   - 목록: kv/manu {eps:{"12":{kind:'완성 원고'|'그림콘티', imgs:[{id,url,name,w,h,b}], ts, files}}}
   - 그림콘티만 있는 화는 「최종 편집 전」으로 표시한다. 그 화에 완성 원고를 올리면 완성 원고가 기본이 되고,
     먼저 올린 그림콘티는 지우지 않고 M.sk[화]에 따로 남긴다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  document.head.append(h('style', { text: [
    '.mn-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
    '.mn-eps{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px}',
    '.mn-eps button{font:inherit;font-size:12.5px;min-width:44px;padding:4px 6px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--mut);cursor:pointer}',
    '.mn-eps button.has{color:var(--ink);border-color:var(--acc);font-weight:700}.mn-eps button.sk{border-style:dashed}',
    '.mn-eps button.on{background:var(--acc);color:#fff;border-color:var(--acc)}',
    '.mn-lay{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}.mn-lay.side{grid-template-columns:minmax(0,760px) minmax(280px,1fr)}',
    '.mn-col{display:flex;flex-direction:column;align-items:center;background:#15172b;border-radius:14px;padding:10px 0}',
    '.mn-col img{display:block;width:100%;max-width:720px;height:auto;margin:0}',
    '.mn-col .ph{color:#aab;font-size:12px;padding:6px}',
    '.mn-txt{position:sticky;top:74px;max-height:calc(100vh - 100px);overflow:auto;white-space:pre-wrap;font-size:13.3px;line-height:1.75;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--card)}',
    '.mn-bar{position:sticky;top:64px;z-index:3;display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--panel);margin-bottom:10px}',
    '.mn-bar b{font-size:15px}',
    '.mn-prog{border:1px solid var(--acc);border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:13px;background:var(--accs)}',
    '.mn-prog .bar{height:8px;border-radius:6px;background:var(--line);overflow:hidden;margin-top:6px}.mn-prog .bar i{display:block;height:100%;background:var(--acc);width:0}',
    '.mn-drop{border:2px dashed var(--acc);border-radius:12px;padding:16px;text-align:center;color:var(--acc);background:var(--accs);font-size:13.5px}.mn-over{outline:3px solid var(--acc);outline-offset:-3px;background:var(--accs)!important}',
    '.mn-grp{max-height:42vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:4px 10px;font-size:13px;line-height:1.8}',
    '@media (max-width:980px){.mn-lay.side{grid-template-columns:1fr}.mn-txt{position:static;max-height:none}}'
  ].join('\n') }));

  var KIND = ['완성 원고', '그림콘티'];
  var M = null, root = null, cur = 0, side = false, busy = null, TXT = null, skv = false;
  var WK = window.WORK || {}, LAST = +WK.last || 0;
  // 「다 됐어 → GitHub」 요청: 작가가 누를 때만 kv/ghup 에 요청을 남긴다. 홈페이지는 GitHub에 직접 올리지 않는다.
  // kv/ghup {eps:{N:{st:'wait'|'done'|'fail', ts, kind, files, pieces, imgs, conti:{name,text,len}}}, ct:{N:{name,len,ts,warn}}}
  // 작가의 Claude Code 세션이 이 요청을 읽어 작가 저장소에 올리고 st 를 'done'(dts) 또는 'fail'(msg)로 바꾼다.
  var G = null;
  function gload() { return G ? Promise.resolve(G) : X.store.get('ghup').then(function (d) { G = d; G.eps = G.eps || {}; return G; }); }
  function lastEp() { return Math.max(LAST, Object.keys(M.eps).map(Number).filter(function (k) { return M.eps[k] && M.eps[k].imgs && M.eps[k].imgs.length; }).reduce(function (a, b) { return Math.max(a, b); }, 0)); }
  function load() { return M ? Promise.resolve(M) : X.store.get('manu').then(function (d) { M = d; M.eps = M.eps || {}; M.sk = M.sk || {}; return M; }); }
  // 올릴 묶음의 열쇠: 「화|종류」 — 같은 화의 완성 원고와 그림콘티를 따로 다룬다
  function gk(n, kd) { return n + '|' + kd; }
  function gkSplit(k) { var a = String(k).split('|'); return [+a[0] || 0, a[1] || '완성 원고']; }
  // 이 종류를 이 화에 올리면 놓일 자리(완성 원고가 있는 화에 그림콘티를 올리면 따로 보관 칸)
  function slotOf(n, kd) { var e = M.eps[n]; if (kd === '그림콘티' && e && e.kind === '완성 원고') return M.sk[n]; if (kd === '완성 원고' && e && e.kind === '그림콘티') return null; return e; }
  function save() { M.ts = Date.now(); X.store.save('manu'); }
  // 그림콘티만 올라간 화(완성 원고가 아직 없는 화)를 「최종 편집 전」으로 본다
  function pre(n) { var e = M && M.eps && M.eps[n]; return !!(e && e.kind === '그림콘티' && e.imgs && e.imgs.length); }
  function kindLabel(n, e) { return (e && e.kind || '') + (pre(n) ? ' · 최종 편집 전' : ''); }
  function txt() { if (!TXT) TXT = fetch('../conti/' + encodeURIComponent('글콘티.json'), { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); return TXT; }

  var guard = false;
  function mount(el) {
    // 놓을 자리를 빗나가 브라우저가 그림 파일을 열어 버리는 일을 막는다
    if (!guard) { guard = true; ['dragover', 'drop'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) e.preventDefault(); }); }); }
    root = el; el.replaceChildren(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    Promise.all([load(), gload().catch(function () { G = { eps: {} }; })]).then(function () { if (!cur) { var ks = Object.keys(M.eps).map(Number).sort(function (a, b) { return a - b; }); cur = ks[0] || 1; } draw(); });
  }
  function stats() {
    var n = 0, b = 0, eps = 0; Object.keys(M.eps).forEach(function (k) { var e = M.eps[k]; if (e.imgs && e.imgs.length) { eps++; n += e.imgs.length; e.imgs.forEach(function (i) { b += i.b || 0; }); } });
    Object.keys(M.sk || {}).forEach(function (k) { (M.sk[k].imgs || []).forEach(function (i) { n++; b += i.b || 0; }); });
    return { n: n, b: b, eps: eps };
  }
  function draw() {
    if (!root) return;
    var st = stats();
    var wrap = h('div');
    wrap.append(h('div', { cls: 'ch-warn', style: 'margin-bottom:10px' }, h('b', { text: '원고 보기 · ' }),
      '작가님이 올린 완성 원고·그림콘티를 회차별로 위에서 아래로 스크롤해 봅니다. 그림은 이 비공개 홈페이지(작가 계정 전용)에 저장되고, 공개 링크는 만들지 않습니다. 한 화가 끝나면 그 화의 「다 됐어 → GitHub」를 누르세요. 올리기 요청이 저장되고, 작가님의 Claude Code 세션이 그 요청을 가져가 작가님 GitHub 저장소에 올립니다. 공동 작가실의 Claude는 여기 올린 그림을 글콘티와 함께 근거로 씁니다.'));
    if (busy) wrap.append(busy.el);
    wrap.append(h('div', { cls: 'mn-top' },
      h('button', { cls: 'sx-btn pri', text: '원고 올리기 (폴더째 · 끌어다 놓기 가능)', onclick: function () { uploadDlg(); }, disabled: !!busy }),
      st.n ? h('button', { cls: 'sx-btn sm gh', text: '저장 공간 줄이기', title: '이미 올린 그림을 WebP로 다시 저장해 공간을 절반 가까이 비웁니다(PC 원본 필요 없음) · 한 번 누르면 모든 화', onclick: slimDlg, disabled: !!busy }) : null,
      h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: '올린 화 ' + st.eps + '개 · 그림 ' + st.n + '장 · ' + (st.b / 1048576).toFixed(0) + 'MB / 1,024MB' })));
    var ck = checkRows();
    if (ck) {
      var okN = ck.filter(function (r) { return r.ep && r.got >= r.want && !r.miss.length; }).length, bad = ck.filter(function (r) { return !r.ep || r.got < r.want || r.miss.length; });
      var wantT = ck.reduce(function (a, r) { return a + r.want; }, 0), gotT = ck.reduce(function (a, r) { return a + Math.min(r.got, r.want); }, 0);
      wrap.append(h('div', { cls: 'sx-card', style: 'margin-bottom:10px' }, h('div', { cls: 'sx-bd', style: 'font-size:13px;line-height:1.7' },
        h('b', { text: 'CSV 대조 · ' }), (M.ref.src || []).map(function (x) { return x.name + ' ' + x.rows + '줄'; }).join(' · ') + ' 기준 — ',
        h('b', { text: okN + '개 화 완료' }), ' · 목록 ' + wantT + '장 중 ' + gotT + '장 올라감' + (bad.length ? ' · 확인할 화 ' + bad.length + '개' : ' · 빠진 파일 없음'),
        bad.length ? h('details', null, h('summary', { text: '빠진 화·파일 보기' }), h('pre', { style: 'white-space:pre-wrap;font-size:12px;margin:4px 0', text: bad.map(function (r) { return (r.ep ? r.ep + '화' : '회차 모름') + ' (' + r.kind + (pre(r.ep) ? ' · 최종 편집 전' : '') + '): 목록 ' + r.want + '장 · 올라감 ' + r.got + '장' + (r.miss.length ? ' · 빠진 파일 ' + r.miss.slice(0, 40).join(', ') + (r.miss.length > 40 ? ' 외 ' + (r.miss.length - 40) + '개' : '') : ''); }).join('\n') })) : null)));
    }
    var eps = h('div', { cls: 'mn-eps' });
    for (var i = 1, L = lastEp() + 1; i <= L; i++) (function (n) {
      var e = M.eps[n], has = e && e.imgs && e.imgs.length;
      eps.append(h('button', { cls: (has ? 'has' : '') + (has && e.kind === '그림콘티' ? ' sk' : '') + (n === cur ? ' on' : ''), title: has ? kindLabel(n, e) + ' · ' + e.imgs.length + '장' : '아직 안 올림', text: n + '화', onclick: function () { cur = n; draw(); window.scrollTo(0, root.getBoundingClientRect().top + window.scrollY - 70); } }));
    })(i);
    wrap.append(eps, h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin:-6px 0 10px', text: '진한 테두리 = 완성 원고 있음 · 점선 = 그림콘티 · 흐린 칸 = 아직 안 올림' }));
    wrap.append(view(cur));
    root.replaceChildren(wrap);
    if (!root._dz) { root._dz = 1; dropZone(root, function (fs) { if (!busy) uploadDlg(fs); }); }
  }
  function view(n) {
    var sk = M.sk[n] && M.sk[n].imgs && M.sk[n].imgs.length ? M.sk[n] : null, onSk = !!(sk && skv);
    var e = onSk ? sk : M.eps[n], imgs = e && e.imgs || [];
    var sw = sk ? h('span', { cls: 'sx-seg', style: 'display:inline-flex;gap:2px' },
      h('button', { cls: 'sx-btn sm' + (onSk ? ' gh' : ' pri'), text: (M.eps[n] && M.eps[n].kind || '완성 원고') + ' ' + ((M.eps[n] && M.eps[n].imgs || []).length) + '장', onclick: function () { skv = false; draw(); } }),
      h('button', { cls: 'sx-btn sm' + (onSk ? ' pri' : ' gh'), text: '그림콘티 ' + sk.imgs.length + '장 (따로 보관)', onclick: function () { skv = true; draw(); } })) : null;
    var bar = h('div', { cls: 'mn-bar' },
      h('button', { cls: 'sx-btn sm gh', text: '◀ ' + (n - 1) + '화', disabled: n <= 1, onclick: function () { cur = n - 1; draw(); } }),
      h('b', { text: '웹툰 ' + n + '화' }), imgs.length ? h('span', { cls: 'sx-tg ' + (pre(n) ? 'wip' : 'pub'), text: kindLabel(n, e) + ' · ' + imgs.length + '장' }) : h('span', { cls: 'sx-muted', text: '그림 없음' }), sw,
      h('span', { style: 'flex:1' }),
      h('label', { style: 'font-size:12.5px;display:flex;gap:4px;align-items:center' }, (function () { var c = h('input', { type: 'checkbox' }); c.checked = side; c.onchange = function () { side = c.checked; draw(); }; return c; })(), '글콘티 나란히'),
      h('button', { cls: 'sx-btn sm gh', text: '콘티 분석에서 열기', onclick: function () { X.go('conti', { ep: n, tab: 'view' }); } }),
      imgs.length ? h('button', { cls: 'sx-btn sm gh', text: onSk ? '따로 보관한 그림콘티 지우기' : '이 화 그림 지우기', onclick: function () { delEp(n, onSk); } }) : null,
      h('button', { cls: 'sx-btn sm gh', text: (n + 1) + '화 ▶', disabled: n > lastEp(), onclick: function () { cur = n + 1; draw(); } }));
    if (!onSk) bar.insertBefore(ghBtn(n, e || { imgs: [] }), bar.children[3] || null);   // 그림이 아직 없어도 글콘티만 올릴 수 있다
    var col = h('div', { cls: 'mn-col' });
    if (!imgs.length) col.append(h('div', { cls: 'ph', style: 'padding:40px 16px;text-align:center;line-height:1.8', text: n + '화 그림을 아직 올리지 않았습니다. 위 「원고 올리기」에서 이 화 폴더(또는 그림 여러 장)를 고르세요. 그림콘티와 완성 원고는 「종류」에서 고릅니다.' }));
    imgs.forEach(function (im, i) { col.append(h('img', { src: im.url, alt: n + '화 ' + (i + 1) + '번째 · ' + (im.name || ''), loading: i < 3 ? 'eager' : 'lazy', width: im.w || null, height: im.h || null, title: (i + 1) + ' / ' + imgs.length + ' · ' + (im.name || '') })); });
    if (imgs.length) col.append(h('div', { style: 'padding:14px' }, n <= lastEp() ? h('button', { cls: 'sx-btn pri', text: '다음 화 (' + (n + 1) + '화) ▶', onclick: function () { cur = n + 1; draw(); window.scrollTo(0, root.getBoundingClientRect().top + window.scrollY - 70); } }) : h('span', { cls: 'ph', text: '마지막 화입니다' })));
    var lay = h('div', { cls: 'mn-lay' + (side ? ' side' : '') }, col);
    if (side) { var t = h('div', { cls: 'mn-txt', text: '글콘티 불러오는 중…' }); lay.append(t); txt().then(function (d) { t.textContent = (pre(n) ? '[' + n + '화 글콘티 · 최종 편집 전]\n\n' : '[' + n + '화 글콘티]\n\n') + (d[String(n)] || '이 화 글콘티가 없습니다.'); }); }
    return h('div', null, bar, lay);
  }
  function ghState(n, e) {
    var g = G && G.eps[n]; if (!g) return null;
    if (g.st === 'done' && e && e.ts && g.dts && e.ts > g.dts) return 'stale';
    return g.st;
  }
  function ghBtn(n, e) {
    var g = G && G.eps[n], st = ghState(n, e);
    var t = !st ? '다 됐어 → GitHub' : st === 'wait' ? '⏳ GitHub 올리기 대기 중' : st === 'done' ? '✓ GitHub에 올라감 · ' + X.when(g.dts) : st === 'stale' ? '그림이 바뀜 → 다시 GitHub' : '⚠ GitHub 올리기 실패 → 다시';
    return h('button', { cls: 'sx-btn sm' + (!st || st === 'stale' || st === 'fail' ? ' pri' : ' gh'), text: t, title: '이 화 원고와 글콘티를 작가님 GitHub 저장소에 올리도록 요청합니다', onclick: function () { ghDlg(n, e); } });
  }
  function ghDlg(n, e) {
    var g = G.eps[n] || null, st = ghState(n, e), picked = null;
    e = e || { imgs: [] }; e.imgs = e.imgs || [];
    var files = {}; e.imgs.forEach(function (i) { files[i.p || String(i.name || '').replace(/\s*\(\d+(?:\/\d+)?\)$/, '')] = 1; });
    var nf = Object.keys(files).length;
    var info = h('div', { cls: 'sx-muted', style: 'font-size:12.5px', text: '고른 파일 없음' + (e.imgs.length ? ' — 그림만 올립니다.' : '.') + (n <= LAST ? ' (저장소에 있는 ' + n + '화 글콘티는 그대로 둡니다)' : '') });
    var fin = h('input', { type: 'file', accept: '.txt,text/plain' });
    fin.onchange = function () {
      var f = fin.files && fin.files[0]; if (!f) { picked = null; return; }
      readText(f).then(function (t) {
        if (!t.trim()) { picked = null; info.textContent = f.name + ' — 비어 있는 파일입니다. 다른 파일을 고르세요.'; return; }
        picked = { name: f.name, text: t, len: t.length };
        var m = f.name.match(/(\d{1,3})\s*화/), warn = m && +m[1] !== n ? ' ⚠ 파일 이름은 ' + m[1] + '화입니다. ' + n + '화 글콘티가 맞는지 확인하세요.' : '';
        info.textContent = f.name + ' · ' + t.length.toLocaleString() + '자 · 첫 줄: ' + t.trim().split('\n')[0].slice(0, 40) + warn;
      });
    };
    var cur0 = g && g.st === 'done' ? h('div', { style: 'padding:8px 10px;border-radius:10px;background:var(--accs)', text: '지난번 올림: ' + X.when(g.dts) + (g.conti ? ' · 글콘티 「' + (g.conti.name || '') + '」' : ' · 글콘티 없이') + (st === 'stale' ? ' — 그 뒤에 이 화 그림을 다시 올리셨습니다.' : '') }) : g && g.st === 'fail' ? h('div', { cls: 'ch-warn', style: 'color:var(--bad,#c0392b)', text: '지난번 실패: ' + (g.msg || '이유 기록 없음') }) : null;
    X.dlg(n + '화 다 됐어 → GitHub', h('div', { style: 'display:grid;gap:10px;font-size:13.5px;line-height:1.65' },
      e.imgs.length ? h('div', null, h('b', { text: n + '화 ' + (e.kind || '') + ' ' + nf + '개 파일' }), (e.imgs.length !== nf ? '(긴 그림이라 ' + e.imgs.length + '조각)' : '') + '을 작가님 GitHub 저장소에 올리도록 요청합니다.')
        : h('div', null, h('b', { text: n + '화 그림은 아직 없습니다. ' }), '글콘티만 먼저 올릴 수 있습니다. 그림은 나중에 「원고 올리기」로 올린 뒤 이 버튼을 다시 누르면 됩니다.'),
      cur0,
      h('div', null, h('b', { text: '글콘티 (.txt) ' }), h('span', { cls: 'sx-muted', text: '— 같이 올릴 글콘티 파일을 고르세요. 없으면 비워 두세요.' }), h('div', { style: 'margin-top:4px' }, fin), info),
      h('ul', { style: 'margin:0;padding-left:18px;font-size:12.5px', cls: 'sx-muted' },
        h('li', { text: '올라가는 그림은 이 홈페이지에 저장된 판(너비 720px 이하 WebP)입니다. PC 원본은 그대로입니다.' }),
        h('li', { text: '이 버튼은 올리기 요청만 저장합니다. 작가님의 Claude Code 세션이 다음에 이 요청을 가져가 올리고, 끝나면 버튼이 「✓ GitHub에 올라감」으로 바뀝니다. 바로 올리려면 Claude Code에 「' + n + '화 올려」라고 하세요.' }),
        h('li', { text: '글콘티는 저장소 작품/글콘티 폴더에 그 화 파일로 들어갑니다(이전 판은 작품/글콘티/이전 에 남음). 내용은 고치지 않습니다.' }),
        h('li', { text: '저장소를 비공개로 두면 공개 링크는 생기지 않습니다.' }))),
      [['취소'], ['올리기 요청', function () {
        if (fin.files && fin.files[0] && !picked) { X.toast('글콘티 파일을 읽는 중입니다. 잠시 뒤 다시 누르세요', true); return false; }
        if (!e.imgs.length && !picked) { X.toast('그림이 없는 화는 글콘티 파일을 골라야 합니다', true); return false; }
        G.eps[n] = { st: 'wait', ts: Date.now(), kind: e.imgs.length ? (e.kind || '완성 원고') : '글콘티만', files: nf, pieces: e.imgs.length,
          imgs: e.imgs.map(function (i) { return { id: i.id, name: i.name, p: i.p || '', b: i.b || 0 }; }), conti: picked };
        G.ts = Date.now(); X.store.save('ghup');
        X.toast(n + '화 GitHub 올리기 요청을 저장했습니다. 작가님의 Claude Code 세션이 가져가 올립니다');
        draw();
      }, 1]]);
  }
  function delEp(n, isSk) {
    var e = isSk ? M.sk[n] : M.eps[n]; if (!e) return;
    X.ok(n + '화 ' + (e.kind || '') + ' 그림 ' + e.imgs.length + '장을 홈페이지에서 지울까요? 작가 PC의 원본 파일은 그대로입니다.' + (!isSk && M.sk[n] ? ' 따로 보관한 그림콘티가 이 화의 그림으로 돌아옵니다.' : ''), function () {
      X.useCap('assets').then(function (as) {
        var ids = e.imgs.map(function (i) { return i.id; });
        if (isSk) { delete M.sk[n]; skv = false; } else if (M.sk[n]) { M.eps[n] = M.sk[n]; delete M.sk[n]; } else delete M.eps[n];
        save(); draw();
        if (as) ids.reduce(function (p, id) { return p.then(function () { return as.delete(id).catch(function () { }); }); }, Promise.resolve());
      });
    }, '지우기');
  }

  /* ---------- 올리기 ---------- */
  function epOf(path) {
    var segs = String(path || '').split('/'), m, i;
    for (i = segs.length - 1; i >= 0; i--) { m = /(?:^|[^\d])(\d{1,3})\s*화/.exec(segs[i]); if (m) return +m[1]; }
    // 이름에 「N화」가 있어야 회차로 읽는다(다른 숫자를 회차로 잘못 읽지 않도록).
    return 0;
  }
  function nat(a, b) { return a.localeCompare(b, 'ko', { numeric: true }); }
  /* ---------- 이미지 목록 CSV 기준 (있을 때만) ----------
     고른 폴더 안에 이름에 「완성…목록」·「콘티…목록」이 든 CSV가 있으면 그것을 읽어, 목록에 있는 그림만 올리고 회차도 목록대로 나눈다.
     CSV가 없으면 파일·폴더 이름의 「N화」로 회차를 나눈다.
     목록에 없는 그림(오류 JPG·다른 판본)은 올리지 않는다. 올린 뒤 목록과 회차별로 대조해 빠진 파일을 보여 준다.
     CSV 열 이름은 모르므로: 값이 그림 파일 이름(.jpg 등)인 열 = 파일 열, 이름에 회차·화·ep가 든 숫자 열 = 회차 열. 없으면 경로의 「N화」. */
  var IMGRE = /\.(jpe?g|png|webp)$/i;
  function readText(f) {
    return f.arrayBuffer().then(function (buf) {
      var t = new TextDecoder('utf-8').decode(buf);
      if (t.indexOf('\uFFFD') >= 0) { try { t = new TextDecoder('euc-kr').decode(buf); } catch (e) { } }
      return t.replace(/^﻿/, '');
    });
  }
  function parseCSV(t) {
    var first = t.split('\n')[0], d = first.split('\t').length > first.split(',').length ? '\t' : ',';
    var rows = [], row = [], cell = '', q = false, i, c;
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === d) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim(); }); });
  }
  function segsOf(p) { return String(p || '').trim().replace(/\\/g, '/').toLowerCase().split('/').filter(Boolean); }
  function csvRefs(name, rows) {
    var head = rows[0] || [], body = rows.slice(1), nc = head.length, pc = -1, best = 0, ec = -1, fc = -1, c, k;
    for (c = 0; c < nc; c++) { k = body.filter(function (r) { return IMGRE.test(String(r[c] || '').trim()); }).length; if (k > best) { best = k; pc = c; } }
    for (c = 0; c < nc; c++) {
      if (c === pc) continue;
      if (/회차|화수|^\s*화\s*$|episode|^\s*ep/i.test(head[c] || '')) {
        k = body.filter(function (r) { return /^\s*\d{1,3}\s*화?\s*$/.test(String(r[c] || '')); }).length;
        if (k >= body.length * 0.8) { ec = c; break; }
      }
    }
    // 파일 열에 이름만 있고 폴더가 따로 있으면(폴더·경로 열) 합친다
    if (pc >= 0 && body.every(function (r) { return segsOf(r[pc]).length <= 1; })) {
      for (c = 0; c < nc; c++) if (c !== pc && c !== ec && /폴더|경로|path|dir|folder/i.test(head[c] || '')) { fc = c; break; }
    }
    var kindName = /콘티/.test(name) ? '그림콘티' : '완성 원고';
    var entries = pc < 0 ? [] : body.map(function (r, i) {
      var p = String(r[pc] || '').trim(); if (!p) return null;
      if (fc >= 0 && String(r[fc] || '').trim()) p = String(r[fc]).trim().replace(/[\\/]+$/, '') + '/' + p;
      var ep = ec >= 0 ? parseInt(r[ec], 10) : epOf(p.replace(/\\/g, '/'));
      return { ep: ep || 0, path: p, segs: segsOf(p), kind: kindName, row: i + 2, csv: name };
    }).filter(Boolean);
    return { name: name, kind: kindName, rows: body.length, head: head, pcol: head[pc] || (pc >= 0 ? (pc + 1) + '번째 열' : ''), ecol: ec >= 0 ? head[ec] : '', fcol: fc >= 0 ? head[fc] : '', entries: entries };
  }
  function tailScore(a, b) { var n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++; return n; }
  function relOf(f) { return f._rel || f.webkitRelativePath || f.name; }
  /* 끌어다 놓기(드래그 앤 드롭): 폴더째 놓아도 안의 하위 폴더까지 모두 읽는다.
     놓은 파일에는 폴더 경로를 _rel 로 붙여, 폴더째 고르기와 똑같이 회차·CSV를 맞춘다. */
  function readEntry(en) {
    if (!en) return Promise.resolve([]);
    if (en.isFile) return new Promise(function (res) { en.file(function (f) { try { f._rel = String(en.fullPath || f.name).replace(/^\//, ''); } catch (e) { } res([f]); }, function () { res([]); }); });
    if (!en.isDirectory) return Promise.resolve([]);
    var rd = en.createReader(), all = [];
    return new Promise(function (res) {
      (function more() {
        rd.readEntries(function (list) {
          if (!list.length) { Promise.all(all.map(readEntry)).then(function (xs) { res([].concat.apply([], xs)); }); return; }
          all = all.concat([].slice.call(list)); more();
        }, function () { Promise.all(all.map(readEntry)).then(function (xs) { res([].concat.apply([], xs)); }); });
      })();
    });
  }
  function dropFiles(ev) {
    var dt = ev.dataTransfer, items = dt && dt.items ? [].slice.call(dt.items) : [];
    var ents = items.map(function (it) { return it.kind === 'file' && it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; });
    if (ents.some(Boolean)) return Promise.all(ents.map(readEntry)).then(function (xs) { return [].concat.apply([], xs); });
    return Promise.resolve([].slice.call(dt && dt.files || []));
  }
  function dropZone(el, onFiles) {
    var n = 0;
    el.addEventListener('dragenter', function (e) { e.preventDefault(); n++; el.classList.add('mn-over'); });
    el.addEventListener('dragover', function (e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; });
    el.addEventListener('dragleave', function () { if (--n <= 0) { n = 0; el.classList.remove('mn-over'); } });
    el.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); n = 0; el.classList.remove('mn-over'); dropFiles(e).then(function (fs) { if (fs.length) onFiles(fs); }); });
  }
  // 목록 항목 ↔ 고른 그림 짝짓기: 파일 이름이 같고, 뒤에서부터 폴더 이름이 많이 겹치는 그림. 동점이면 판별 못 함.
  function matchCSV(lists, files) {
    var byBase = {}, used = new Map(), out = { pairs: [], missing: [], ambiguous: [], dup: [] };
    files.forEach(function (f) { var sg = segsOf(relOf(f)); (byBase[sg[sg.length - 1]] = byBase[sg[sg.length - 1]] || []).push({ f: f, sg: sg }); });
    lists.forEach(function (L) {
      L.entries.forEach(function (e) {
        var cands = byBase[e.segs[e.segs.length - 1]] || [];
        if (!cands.length) { out.missing.push(e); return; }
        var sc = cands.map(function (c) { return tailScore(c.sg, e.segs) + (e.ep && epOf(relOf(c.f)) === e.ep ? 0.5 : 0); });
        var mx = Math.max.apply(null, sc), top = cands.filter(function (c, i) { return sc[i] === mx; });
        if (top.length > 1) { out.ambiguous.push(e); return; }
        if (used.has(top[0].f)) { out.dup.push(e); return; }
        used.set(top[0].f, e); out.pairs.push({ f: top[0].f, e: e });
      });
    });
    out.extra = files.filter(function (f) { return !used.has(f); });
    return out;
  }
  function uploadDlg(pre0) {
    if (pre0 && !Array.isArray(pre0)) pre0 = null;
    var dropped = pre0 ? pre0.slice() : [];
    var kind = h('select', { cls: 'sx-sel' }, KIND.map(function (k) { return h('option', { value: k, text: k }); }));
    var fold = h('input', { type: 'file', multiple: true }); fold.setAttribute('webkitdirectory', ''); fold.setAttribute('directory', '');
    var many = h('input', { type: 'file', multiple: true, accept: 'image/*' });
    var epIn = h('input', { cls: 'sx-input', type: 'number', min: 1, max: 999, placeholder: '예: 12', style: 'width:90px' });
    var skip = h('input', { type: 'checkbox' }); skip.checked = true;
      var sum = h('div', { cls: 'mn-grp', text: '폴더나 그림을 고르거나 끌어다 놓으면 여기에 회차별로 나눠 보여 줍니다.' });
    var dzTxt = h('span', { text: dropped.length ? '끌어다 놓은 파일 ' + dropped.length + '개' : '여기로 원고 폴더(또는 한 화 폴더·그림)를 끌어다 놓으세요' });
    var dz = h('div', { cls: 'mn-drop' }, h('b', { text: '⬇ ' }), dzTxt);
    var onDrop = function (fs) { dropped = dropped.concat(fs); dzTxt.textContent = '끌어다 놓은 파일 ' + dropped.length + '개 · 더 놓으면 합쳐집니다'; scan(); };
    dropZone(dz, onDrop);
    setTimeout(function () { var b = dz.parentElement; if (b && !b._dz) { b._dz = 1; dropZone(b, onDrop); } }, 0);   // 창 어디에 놓아도 받는다
    var groups = {}, refs = null, seq = 0, useRef = false;
    // 그림콘티만 있는 화의 완성 원고는 CSV 목록에 아직 없을 수 있다. 「종류」가 완성 원고이면 목록 밖이어도 그 화 완성 원고로 받는다
    // 그림콘티와 완성 원고 파일 이름이 같을 수 있어 폴더 이름으로 가린다 — 「콘티」면 그림콘티, 「원고」면 완성 원고, 둘 다 없으면 「종류」 칸대로
    function preKind(f) { var p = relOf(f).normalize('NFC'); return /콘티/.test(p) ? '그림콘티' : /원고/.test(p) ? '완성 원고' : kind.value; }
    function takeNew(list, head) {
      if (kind.value !== '완성 원고') return list;
      var rest = [], got = {};
      list.forEach(function (f) { var n = epOf(relOf(f)) || +epIn.value || 0; if (pre(n)) { var k = gk(n, '완성 원고'); f._p = relOf(f); (groups[k] = groups[k] || []).push(f); got[n] = (got[n] || 0) + 1; } else rest.push(f); });
      var ks = Object.keys(got);
      if (ks.length) { useRef = true; head.push(h('div', { style: 'font-weight:700;color:var(--accent,#5b3fd6)', text: '목록(CSV)에 없는 그림콘티 화의 그림을 완성 원고로 받습니다 — ' + ks.map(function (n) { return n + '화 ' + got[n] + '장'; }).join(' · ') + '. 먼저 올린 그림콘티는 지우지 않고 따로 남깁니다.' })); }
      return rest;
    }
    function scan() {
      var my = ++seq;
      var all = [].slice.call(fold.files || []).concat([].slice.call(many.files || []), dropped);
      var fs = all.filter(function (f) { return IMGRE.test(f.name); });
      var csvs = all.filter(function (f) { return /\.(csv|tsv)$/i.test(f.name) && /(완성|콘티).*목록/.test(f.name.normalize('NFC')); });
      sum.textContent = csvs.length ? '목록(CSV) 읽는 중…' : '';
      Promise.all(csvs.map(function (f) { return readText(f).then(function (t) { return csvRefs(f.name.normalize('NFC'), parseCSV(t)); }); })).then(function (lists) {
        if (my !== seq) return;
        groups = {}; refs = null; useRef = false;
        var head = [], mt = null;
        if (lists.length) {
          mt = matchCSV(lists, fs);
          mt.pairs.forEach(function (p) { var n = p.e.ep || epOf(relOf(p.f)) || 0, k = gk(n, p.e.kind || kind.value); p.f._p = relOf(p.f); (groups[k] = groups[k] || []).push(p.f); });
          mt.extra = takeNew(mt.extra, head);
          refs = { ts: Date.now(), src: lists.map(function (L) { return { name: L.name, kind: L.kind, rows: L.rows, pcol: L.pcol, ecol: L.ecol, fcol: L.fcol }; }), eps: {} };
          lists.forEach(function (L) { L.entries.forEach(function (e) { var k = String(e.ep || 0); (refs.eps[k] = refs.eps[k] || []).push(e.segs.slice(-2).join('/')); }); });
          var tot = { '완성 원고': 0, '그림콘티': 0 };
          lists.forEach(function (L) { tot[L.kind] += L.entries.length; });
          head.push(h('div', { style: 'font-weight:700', text: 'CSV 기준으로 올립니다 — ' + lists.map(function (L) { return L.name + ' ' + L.entries.length + '줄'; }).join(' · ') }));
          lists.forEach(function (L) { head.push(h('div', { cls: 'sx-muted', text: L.name + ': 파일 열 「' + (L.pcol || '못 찾음') + '」' + (L.fcol ? ' + 폴더 열 「' + L.fcol + '」' : '') + ' · 회차 열 「' + (L.ecol || '없음 → 경로의 「N화」로 판단') + '」' })); });
          head.push(h('div', { text: '목록과 짝지은 그림 ' + mt.pairs.length + '장' + (mt.extra.length ? ' · 목록에 없어 안 올리는 그림 ' + mt.extra.length + '장' : '') + (mt.missing.length ? ' · 목록에 있는데 폴더에 없는 파일 ' + mt.missing.length + '개' : '') + (mt.ambiguous.length ? ' · 같은 이름이 여러 곳에 있어 못 고른 파일 ' + mt.ambiguous.length + '개' : '') }));
          var bad = mt.missing.map(function (e) { return '없음: ' + e.csv + ' ' + e.row + '줄 ' + e.path; })
            .concat(mt.ambiguous.map(function (e) { return '판별 못 함: ' + e.csv + ' ' + e.row + '줄 ' + e.path; }))
            .concat(mt.dup.map(function (e) { return '중복: ' + e.csv + ' ' + e.row + '줄 ' + e.path; }));
          if (bad.length) head.push(h('details', null, h('summary', { text: '확인할 파일 ' + bad.length + '개 보기' }), h('pre', { style: 'white-space:pre-wrap;font-size:12px;margin:4px 0', text: bad.slice(0, 300).join('\n') })));
          if (mt.extra.length) head.push(h('details', null, h('summary', { text: '목록에 없어 안 올리는 그림 ' + mt.extra.length + '장 보기' }), h('pre', { style: 'white-space:pre-wrap;font-size:12px;margin:4px 0', text: mt.extra.slice(0, 300).map(relOf).join('\n') })));
        } else if (M.ref && M.ref.eps && fs.length) {
          // 폴더에 CSV가 없으면 앞서 읽어 둔 CSV 목록(M.ref)으로 파일 이름을 맞춘다 — 한 화 폴더만 골라도 된다
          var byName = {};
          Object.keys(M.ref.eps).forEach(function (k) { M.ref.eps[k].forEach(function (t) { var b = t.split('/').pop(); (byName[b] = byName[b] || {})[k] = 1; }); });
          var out = [], amb = [];
          fs.forEach(function (f) {
            var b = segsOf(relOf(f)).pop(), eps = Object.keys(byName[b] || {});
            if (eps.length > 1) { var guess = epOf(relOf(f)); eps = eps.filter(function (k) { return +k === guess; }); }
            if (eps.length === 1) { var k1 = gk(+eps[0], pre(+eps[0]) ? preKind(f) : kind.value); f._p = relOf(f); (groups[k1] = groups[k1] || []).push(f); } else if (eps.length > 1) amb.push(f); else out.push(f);
          });
          head.push(h('div', { style: 'font-weight:700', text: '앞서 읽어 둔 CSV 목록 기준으로 올립니다 (' + (M.ref.src || []).map(function (x) { return x.name + ' ' + x.rows + '줄'; }).join(' · ') + ', ' + X.when(M.ref.ts) + ')' }));
          var out0 = out.length; out = takeNew(out, head);
          head.push(h('div', { text: '목록과 맞는 그림 ' + (fs.length - out0 - amb.length) + '장' + (out.length ? ' · 목록에 없어 안 올리는 그림 ' + out.length + '장' : '') + (amb.length ? ' · 여러 화에 같은 이름이라 못 고른 그림 ' + amb.length + '장' : '') }));
          if (out.length) head.push(h('details', null, h('summary', { text: '목록에 없는 그림 ' + out.length + '장 보기 (새 화라면 CSV에 넣고 원고 폴더째 고르세요)' }), h('pre', { style: 'white-space:pre-wrap;font-size:12px;margin:4px 0', text: out.slice(0, 300).map(relOf).join('\n') })));
          useRef = true;
        } else {
          fs.forEach(function (f) { var p = relOf(f), n = epOf(p) || +epIn.value || 0, k = gk(n, kind.value); f._p = p; (groups[k] = groups[k] || []).push(f); });
          if ((fold.files && fold.files.length) || dropped.length) {
            var top = String(relOf((fold.files && fold.files[0]) || dropped[0])).split('/')[0];
            head.push(h('div', { cls: 'sx-muted', text: '고른 폴더 「' + top + '」에 이미지 목록(CSV)이 없어 파일·폴더 이름의 「N화」로 회차를 나눕니다. 이름에 「N화」가 없는 그림은 위 「회차」 칸에 적은 화로 올립니다.' }));
          }
        }
        Object.keys(groups).forEach(function (k) { groups[k].sort(function (a, b) { return nat(relOf(a), relOf(b)); }); });
        sum.replaceChildren();
        var ks = Object.keys(groups).sort(function (a, b) { var x = gkSplit(a), y = gkSplit(b); return x[0] - y[0] || (x[1] < y[1] ? 1 : -1); });
        if (!ks.length) { sum.append.apply(sum, head.concat([h('div', { text: '올릴 그림이 없습니다.' })])); return; }
        var total = 0, epSet = {};
        var lines = ks.map(function (key) {
          var kk = gkSplit(key), k = kk[0], kd = kk[1]; if (k) epSet[k] = 1;
          total += groups[key].length; var e = slotOf(k, kd), had = e && e.imgs && e.imgs.length, same = had && sameSet(e, groups[key]);
          var ref = refs && refs.eps[String(k)] ? refs.eps[String(k)].length : 0, cur0 = M.eps[k];
          var keep = kd === '완성 원고' && cur0 && cur0.kind === '그림콘티' ? ' · 지금 있는 그림콘티 ' + cur0.imgs.length + '장은 따로 남김' : kd === '그림콘티' && cur0 && cur0.kind === '완성 원고' ? ' · 완성 원고는 그대로, 그림콘티는 따로 보관' : '';
          return h('div', { text: (k ? k + '화' : '회차 모름') + ' — ' + kd + ' ' + groups[key].length + '장' + (refs && k ? ' (목록 ' + ref + '장)' : '') + (k ? '' : ' (회차를 못 찾음: 위 「회차」 칸에 적으면 그 화로 올립니다)') + (pre(k) ? ' · 최종 편집 전' : '') + keep + (same ? ' · 이미 같은 장수 있음' : had ? ' · 이미 ' + doneCount(e) + '장 있음 → 새로 바꿈' : '') });
        });
        sum.append.apply(sum, head.concat([h('div', { style: 'font-weight:700;margin-top:4px', text: '모두 ' + total + '장 · ' + Object.keys(epSet).length + '개 화' })], lines));
      }).catch(function (e) { if (my === seq) sum.textContent = '목록(CSV)을 읽지 못했습니다: ' + (e && e.message || e); });
    }
    [fold, many].forEach(function (i) { i.addEventListener('change', scan); }); if (dropped.length) setTimeout(scan, 0); epIn.addEventListener('input', scan); kind.addEventListener('change', scan);
    X.dlg('원고 올리기', h('div', { style: 'display:grid;gap:9px;font-size:13.5px;line-height:1.6' },
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, '종류', kind, '회차(이름에 없을 때)', epIn),
      h('div', null, h('b', { text: '폴더째 고르기 ' }), h('span', { cls: 'sx-muted', text: '— 원고 폴더를 고르세요. 폴더·파일 이름의 「12화」 같은 화수로 회차를 나눕니다. 폴더 안에 이미지 목록 CSV(이름에 「완성…목록」·「콘티…목록」)가 있으면 목록에 있는 그림만, 목록의 회차대로 올립니다. 그림콘티만 있던 화에 완성 원고를 올리면 그림콘티는 지우지 않고 따로 남깁니다.' }), h('div', null, fold)),
      dz,
      h('div', null, h('b', { text: '그림 여러 장 고르기 ' }), h('span', { cls: 'sx-muted', text: '— 한 화씩 올릴 때.' }), h('div', null, many)),
      sum,
      h('label', { style: 'display:flex;gap:6px;align-items:center' }, skip, '이미 같은 장수가 올라간 화는 건너뛰기 (중간에 멈췄다가 다시 올릴 때)'),
      h('div', { cls: 'sx-muted', style: 'font-size:12px', text: '올릴 때 너비 720px 이하·WebP 형식으로 줄여 저장합니다(원본은 PC에 그대로, 보기에는 거의 차이 없음). 저장 한도가 1GB라 앞으로 나올 화까지 들어가도록 줄이는 것입니다. 올리는 동안 이 창(홈페이지)을 열어 두세요. 멈추거나 창이 닫혀도, 다시 같은 폴더를 고르면 다 올라간 화는 건너뜁니다.' })),
      [['취소'], ['올리기', function () {
        var ks = Object.keys(groups).filter(function (k) { return gkSplit(k)[0]; });
        if (skip.checked) ks = ks.filter(function (k) { var kk = gkSplit(k), e = slotOf(kk[0], kk[1]); return !(e && e.imgs && e.imgs.length && sameSet(e, groups[k])); });
        if (refs) { M.ref = refs; save(); }   // (CSV를 다시 읽으면 목록 전체를 그 CSV로 바꾼다 — 예전과 같음)
        if (!ks.length) { X.toast(Object.keys(groups).length ? '모든 화가 이미 올라가 있습니다' : '올릴 그림이 없습니다(회차를 알 수 없는 파일은 「회차」 칸을 채우세요)', !Object.keys(groups).length); draw(); return !Object.keys(groups).length ? false : undefined; }
        run(ks.map(function (k) { var kk = gkSplit(k); return [kk[0], groups[k], kk[1]]; }), kind.value);
      }, 1]]);
  }
  // 이미 올라간 그 화가 이번에 고른 파일과 같은가(장수와 파일 이름이 모두 같을 때만 건너뜀)
  function sameSet(e, files) {
    if (doneCount(e) !== files.length) return false;
    var want = {}; files.forEach(function (f) { want[segsOf(relOf(f)).pop()] = 1; });
    return (e.imgs || []).every(function (i) { return i.p && want[segsOf(i.p).pop()]; });
  }
  // 한 화에 실제로 올라간 원본 파일 수(긴 그림은 조각이 여럿이라 이름으로 센다)
  function doneCount(e) { var s = {}; (e.imgs || []).forEach(function (i) { s[i.p || String(i.name || '').replace(/ \(\d+\)$/, '')] = 1; }); return Object.keys(s).length; }
  // 목록(CSV)과 회차별 대조
  function checkRows() {
    if (!M.ref || !M.ref.eps) return null;
    var rows = [];
    Object.keys(M.ref.eps).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) {
      var want = M.ref.eps[String(k)] || [], e = pre(k) && M.sk[k] ? M.sk[k] : M.eps[k], got = {};
      (e && e.imgs || []).forEach(function (i) { got[segsOf(i.p || i.name).slice(-2).join('/')] = 1; got[segsOf(i.p || i.name).slice(-1)[0]] = 1; });
      var miss = e ? want.filter(function (w) { return !got[w] && !got[w.split('/').pop()]; }) : want.slice();
      rows.push({ ep: k, want: want.length, got: e ? doneCount(e) : 0, miss: miss, kind: e && e.kind || (pre(k) ? '그림콘티' : '완성 원고') });
    });
    return rows;
  }

  /* ---------- 저장 공간 줄이기 ----------
     저장 한도 1GB. 이미 올라간 그림을 이 브라우저에서 불러와 너비 720px·WebP 0.8로 다시 저장하고,
     새 그림이 저장된 뒤에만 예전 그림을 지운다(화 단위). PC 원본은 필요 없다. 중간에 멈추거나 창을 닫아도 끝난 화까지는 그대로 남는다.
     끝나면 어디에도 연결되지 않은 파일(원고 보기·콘티 분석 어느 기록에도 없는 그림)을 세어, 작가가 누르면 지운다. */
  // 웹툰 원고는 대개 너비가 720px 안팎이라 너비로는 거의 안 줄어든다. WebP 0.8로 다시 저장하면 화질 차이 없이 크게 준다.
  // 줄인 그림에는 q:'webp80'을 적어 다시 하지 않는다.
  var SLIM_W = 720, FMT = 'webp80';
  function needSlim(i) { return i.q !== FMT; }
  // 캔버스를 WebP(0.8)로, 브라우저가 WebP를 못 만들면 JPEG(0.75)로
  function toSmall(c, cb) { c.toBlob(function (b) { if (b && b.type === 'image/webp') cb(b, FMT); else c.toBlob(function (j) { cb(j, 'jpg75'); }, 'image/jpeg', 0.75); }, 'image/webp', 0.8); }
  function reencode(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('그림을 불러오지 못함 (' + r.status + ')'); return r.blob(); }).then(function (b) {
      return new Promise(function (res, rej) {
        var u = URL.createObjectURL(b), img = new Image();
        img.onload = function () {
          var W = Math.min(SLIM_W, img.naturalWidth), H = Math.max(1, Math.round(img.naturalHeight * W / img.naturalWidth)), c = document.createElement('canvas');
          c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0, W, H); URL.revokeObjectURL(u);
          toSmall(c, function (nb, f) { nb ? res({ b: nb, w: W, h: H, old: b.size, f: f }) : rej(new Error('다시 저장 실패')); });
        };
        img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('그림을 열지 못함')); };
        img.src = u;
      });
    });
  }
  function slimDlg() {
    var ks = Object.keys(M.eps).map(Number).filter(function (k) { return (M.eps[k].imgs || []).some(needSlim); }).sort(function (a, b) { return a - b; });
    var cnt = 0, bytes = 0; ks.forEach(function (k) { M.eps[k].imgs.forEach(function (i) { if (needSlim(i)) { cnt++; bytes += i.b || 0; } }); });
    if (!ks.length) { orphanCheck(true); return; }
    X.ok('아직 줄이지 않은 그림 ' + cnt + '조각(' + ks.length + '개 화, 약 ' + (bytes / 1048576).toFixed(0) + 'MB)을 한 번에 다시 저장합니다(WebP 형식, 너비 그대로, 보기에는 거의 차이 없음).\n예상으로 ' + (bytes * 0.35 / 1048576).toFixed(0) + '~' + (bytes * 0.5 / 1048576).toFixed(0) + 'MB 정도가 비워집니다(그림마다 다름). 버튼은 이번 한 번만 누르면 모든 화를 차례로 합니다.\n\n· PC 원본은 필요 없고, 이 브라우저에서 처리합니다.\n· 화마다 새 그림이 저장된 뒤에만 예전 그림을 지웁니다.\n· 하는 동안 이 창을 열어 두세요. 멈춰도 끝난 화까지는 그대로 남고, 다시 누르면 남은 화부터 합니다.\n· 원고 보기에서 보이는 폭(최대 720px)과 같아서 보기에는 차이가 거의 없습니다.', function () { slimRun(ks); }, '줄이기 시작');
  }
  function slimRun(ks) {
    X.useCap('assets').then(function (as) {
      if (!as) { X.toast('이 화면에서는 저장소를 고칠 수 없습니다(파일 저장 허락 필요)', true); return; }
      var total = ks.reduce(function (a, k) { return a + M.eps[k].imgs.filter(needSlim).length; }, 0), done = 0, stop = false, fail = [], freed = 0;
      var info = h('div'), bar = h('i');
      busy = { el: h('div', { cls: 'mn-prog' }, info, h('div', { cls: 'bar' }, bar), h('button', { cls: 'sx-btn sm gh', style: 'margin-top:6px', text: '멈추기', onclick: function () { stop = true; info.textContent = '멈추는 중… (지금 하는 화까지 끝냅니다)'; } })) };
      draw();
      var tick = function (n) { info.textContent = '저장 공간 줄이는 중 · ' + n + '화 · ' + done + ' / ' + total + '조각 · 지금까지 ' + (freed / 1048576).toFixed(0) + 'MB 비움' + (fail.length ? ' · 실패 ' + fail.length : ''); bar.style.width = (done / Math.max(1, total) * 100).toFixed(1) + '%'; };
      var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
      ks.reduce(function (p, n) {
        return p.then(function () {
          if (stop) return;
          var e = M.eps[n], olds = [], next = [], touched = false;
          tick(n);
          return e.imgs.reduce(function (q, im) {
            return q.then(function () {
              if (!needSlim(im)) { next.push(im); return; }
              return reencode(im.url).then(function (r) {
                if (r.b.size >= (im.b || r.old) * 0.9) { var keep = {}; for (var k2 in im) keep[k2] = im[k2]; keep.q = FMT; next.push(keep); touched = true; return; }   // 거의 안 줄면 그대로 두고 표시만
                return as.upload(r.b).then(function (u) {
                  var ni = {}; for (var key in im) ni[key] = im[key];
                  ni.id = u.id; ni.url = u.url; ni.w = r.w; ni.h = r.h; ni.b = u.sizeBytes || r.b.size; ni.q = r.f;
                  freed += (im.b || r.old) - ni.b; next.push(ni); olds.push(im.id);
                });
              }).catch(function (err) { next.push(im); fail.push(n + '화 ' + (im.name || '') + ': ' + (err && err.message || err)); }).then(function () { done++; tick(n); });
            });
          }, Promise.resolve()).then(function () {
            if (!olds.length) { if (touched) { e.imgs = next; save(); } return; }
            e.imgs = next; e.slim = Date.now(); save();
            return wait(1800).then(function () {   // 새 목록이 저장된 뒤 예전 그림을 지운다
              return olds.reduce(function (r, id) { return r.then(function () { return as.delete(id).catch(function () { }); }); }, Promise.resolve());
            });
          });
        });
      }, Promise.resolve()).then(function () {
        busy = null; draw();
        X.toast((stop ? '멈췄습니다 · ' : '다 줄였습니다 · ') + (freed / 1048576).toFixed(0) + 'MB 비움' + (fail.length ? ' · 실패 ' + fail.length + '조각(그대로 둠)' : ''), !!fail.length);
        if (fail.length) X.dlg('다시 저장하지 못한 그림 (예전 그림 그대로 둠)', h('pre', { style: 'white-space:pre-wrap;font-size:12.5px', text: fail.join('\n') }), [['닫기']]);
        else if (!stop) orphanCheck(false);
      });
    });
  }
  // 어디에도 연결되지 않은 파일: 원고 보기(kv/manu)·콘티 분석(kv/conti) 기록 어디에도 id가 없는 그림
  function orphanCheck(alone) {
    // 콘티 분석 기록은 서버에서 꼭 읽어야 한다(못 읽으면 그쪽 그림을 「연결 안 됨」으로 잘못 셀 수 있어 아예 멈춘다)
    var contiSrv = fetch('/api/conti', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('콘티 분석 기록을 읽지 못함'); return r.json(); });
    Promise.all([X.useCap('assets'), contiSrv]).then(function (r) {
      var as = r[0]; if (!as || !as.list) { if (alone) X.toast('줄일 그림이 없습니다'); return; }
      var refs = JSON.stringify(M) + JSON.stringify(r[1] || {});
      return as.list().then(function (L) {
        var all = (L && L.assets) || [], usage = L && L.usage || {};
        var orphan = all.filter(function (a) { var id = a.id || a.opaque_id; return id && refs.indexOf(id) < 0; });
        var ob = orphan.reduce(function (s, a) { return s + (a.sizeBytes || a.size_bytes || 0); }, 0);
        var used = '지금 저장소: ' + (usage.bytes != null ? (usage.bytes / 1048576).toFixed(0) + 'MB' : '?') + ' / ' + (usage.maxBytes || usage.max_bytes ? ((usage.maxBytes || usage.max_bytes) / 1048576).toFixed(0) + 'MB' : '1,024MB') + ' · 파일 ' + (usage.files != null ? usage.files : all.length) + '개';
        if (!orphan.length) { X.dlg('저장 공간', h('p', { text: (alone ? '더 줄일 그림이 없습니다. ' : '') + used + ' · 어디에도 연결되지 않은 파일은 없습니다.' }), [['닫기']]); return; }
        X.dlg('저장 공간', h('div', { style: 'font-size:13.5px;line-height:1.7' }, h('p', { text: (alone ? '더 줄일 그림은 없습니다. ' : '') + used }),
          h('p', { text: '원고 보기·콘티 분석 어느 기록에도 연결되지 않은 파일이 ' + orphan.length + '개(' + (ob / 1048576).toFixed(1) + 'MB) 있습니다. 올리다 멈춘 화의 조각 등입니다. 지우면 공간이 비워지고, 화면에서 보이는 그림은 바뀌지 않습니다.' })),
          [['그대로 두기'], ['연결 안 된 파일 지우기', function () {
            orphan.reduce(function (p, a) { return p.then(function () { return as.delete(a.id || a.opaque_id).catch(function () { }); }); }, Promise.resolve()).then(function () { X.toast(orphan.length + '개 지웠습니다 · ' + (ob / 1048576).toFixed(1) + 'MB 비움'); });
          }, 1]]);
      });
    }).catch(function (e) { X.toast('저장소를 확인하지 못했습니다: ' + (e && e.message || e), true); });
  }
  // 올릴 때도 WebP 0.8(못 만들면 JPEG 0.75) — 저장 공간 때문에
  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var W = Math.min(720, img.naturalWidth), s = W / img.naturalWidth, H = Math.max(1, Math.round(img.naturalHeight * s));
        var step = 8000, out = [];
        for (var y = 0; y < H; y += step) (function (y) {
          var hh = Math.min(step, H - y), c = document.createElement('canvas'); c.width = W; c.height = hh;
          c.getContext('2d').drawImage(img, 0, y / s, img.naturalWidth, hh / s, 0, 0, W, hh);
          out.push(new Promise(function (r) { toSmall(c, function (b, f) { r({ b: b, w: W, h: hh, f: f }); }); }));
        })(y);
        URL.revokeObjectURL(url); Promise.all(out).then(res);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error(file.name + ' 을(를) 열지 못했습니다')); };
      img.src = url;
    });
  }
  function run(list, kind) {
    X.useCap('assets').then(function (as) {
      if (!as) { X.toast('이 화면에서는 그림을 저장할 수 없습니다(파일 저장 허락 필요)', true); return; }
      var total = list.reduce(function (s, g) { return s + g[1].length; }, 0), done = 0, stop = false, fail = [];
      var info = h('div'), bar = h('i');
      busy = { el: h('div', { cls: 'mn-prog' }, info, h('div', { cls: 'bar' }, bar), h('button', { cls: 'sx-btn sm gh', style: 'margin-top:6px', text: '멈추기', onclick: function () { stop = true; info.textContent = '멈추는 중… (지금 올리는 화까지 끝냅니다)'; } })) };
      draw();
      var tick = function (n) { info.textContent = n + '화 올리는 중 · ' + done + ' / ' + total + '장' + (fail.length ? ' · 실패 ' + fail.length : ''); bar.style.width = (done / total * 100).toFixed(1) + '%'; };
      list.reduce(function (p, g) {
        return p.then(function () {
          if (stop) return;
          var n = g[0], files = g[1], kd = g[2] || kind, imgs = [];
          tick(n);
          return files.reduce(function (q, f) {
            return q.then(function () {
              return shrink(f).then(function (parts) {
                return parts.reduce(function (r, pt, i) { return r.then(function () { return as.upload(pt.b).then(function (u) { imgs.push({ id: u.id, url: u.url, name: f.name + (parts.length > 1 ? ' (' + (i + 1) + ')' : ''), p: f._p || relOf(f), w: pt.w, h: pt.h, b: u.sizeBytes || pt.b.size, q: pt.f }); }); }); }, Promise.resolve());
              }).catch(function (e) { fail.push(n + '화 ' + f.name + ': ' + (e && e.message || e)); }).then(function () { done++; tick(n); });
            });
          }, Promise.resolve()).then(function () {
            if (!imgs.length) return;
            var old = M.eps[n], ne = { kind: kd, imgs: imgs, ts: Date.now(), files: files.length };
            if (kd === '그림콘티' && old && old.kind === '완성 원고') { old = M.sk[n]; M.sk[n] = ne; }          // 완성 원고는 그대로, 그림콘티 보관 칸만 바꿈
            else if (kd === '완성 원고' && old && old.kind === '그림콘티') { var o2 = M.sk[n]; M.sk[n] = old; M.eps[n] = ne; old = o2; }   // 그림콘티는 지우지 않고 보관 칸으로
            else M.eps[n] = ne;
            save();
            if (old && old.imgs) old.imgs.forEach(function (i) { as.delete(i.id).catch(function () { }); });   // 같은 화를 새로 올리면 이전 그림은 지운다(작가가 고른 동작)
          });
        });
      }, Promise.resolve()).then(function () {
        busy = null; cur = list[0][0]; skv = false; draw();
        X.toast((stop ? '멈췄습니다 · ' : '다 올렸습니다 · ') + done + '장' + (fail.length ? ' · 실패 ' + fail.length + '장' : ''), !!fail.length);
        if (fail.length) X.dlg('올리지 못한 그림', h('pre', { style: 'white-space:pre-wrap;font-size:12.5px', text: fail.join('\n') }), [['닫기']]);
      });
    });
  }
  // 다른 화면(콘티 분석·회의)이 쓰는 입구: 그 화 그림 목록
  /* ---------- 웹툰 글콘티: 글콘티 올리기 → 다 됐어 → GitHub ----------
     1) 「글콘티 올리기」: txt 를 홈페이지에 저장(화수는 파일 이름의 「N화」). 본문은 cv-ctupNNN, 목록은 kv/ghup 의 ct.
     2) 화마다 「다 됐어 → GitHub」: 작가가 누를 때만 kv/ghup 에 올리기 요청을 남긴다. 누르기 전에는 GitHub 에 아무것도 가지 않는다.
        같은 화에 그림 올리기 요청이 대기 중이면 그 요청에 글콘티만 붙인다. */
  function ctKey(n) { return 'cv-ctup' + ('00' + n).slice(-3); }
  function contiUp(box) {
    var list = h('div', { style: 'display:grid;gap:6px;margin-top:10px' });
    var fin = h('input', { type: 'file', accept: '.txt,text/plain', multiple: true, style: 'display:none' });
    function gst(n) {
      var g = G.eps[n], c = G.ct[n]; if (!g || !g.conti) return null;
      if (g.st === 'done' && c && c.ts > (g.dts || 0)) return 'stale';
      return g.st;
    }
    function paint() {
      var ks = Object.keys(G.ct).map(Number).sort(function (a, b) { return b - a; });
      setTimeout(syncList, 0);
      list.replaceChildren(ks.length ? '' : h('div', { cls: 'sx-muted', style: 'font-size:13px', text: '아직 올린 글콘티가 없습니다. 「글콘티 올리기」를 누르세요.' }));
      ks.forEach(function (n) {
        var c = G.ct[n], st = gst(n), g = G.eps[n];
        var t = !st ? '다 됐어 → GitHub' : st === 'wait' ? '⏳ GitHub 올리기 대기 중' : st === 'done' ? '✓ GitHub에 올라감 · ' + X.when(g.dts) : st === 'stale' ? '글콘티가 바뀜 → 다시 GitHub' : '⚠ GitHub 올리기 실패 → 다시';
        list.append(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;padding:6px 8px;border:1px solid var(--line);border-radius:10px' },
          h('b', { style: 'font-size:14px;min-width:44px', text: n + '화' }), h('span', { text: c.name }),
          h('span', { cls: 'sx-muted', text: (c.len || 0).toLocaleString() + '자 · ' + X.when(c.ts) + ' 올림' + (c.warn ? '' : '') }),
          c.warn ? h('span', { style: 'color:var(--bad,#c0392b)', text: '⚠ 파일 첫 줄은 ' + c.warn + '화' }) : '',
          h('span', { style: 'flex:1' }),
          h('button', { cls: 'sx-btn sm', text: '보기', onclick: function () { X.store.get(ctKey(n)).then(function (d) { X.dlg(n + '화 글콘티 — ' + c.name, h('pre', { style: 'white-space:pre-wrap;font-family:inherit;font-size:13.5px;line-height:1.7;max-height:65vh;overflow:auto;margin:0', text: (d && d.text) || '(내용 없음)' }), [['닫기']]); }); } }),
          h('button', { cls: 'sx-btn sm' + (!st || st === 'stale' || st === 'fail' ? ' pri' : ''), text: t, title: '누르면 이 화 글콘티를 작가님 GitHub 저장소에 올리도록 요청합니다', onclick: function () { ghConti(n); } }),
          h('button', { cls: 'sx-btn sm', text: '지우기', onclick: function () {
            X.ok(n + '화 글콘티를 홈페이지에서 지울까요? (작가 PC 파일과 이미 GitHub에 올라간 것은 그대로입니다)', function () { delete G.ct[n]; if (G.eps[n] && G.eps[n].st === 'wait' && !(G.eps[n].imgs || []).length) delete G.eps[n]; G.ts = Date.now(); X.store.save('ghup'); paint(); }, '지우기');
          } })));
      });
    }
    // 아래 「웹툰 지금까지」 글콘티 목록에도 올린 새 화(WORK.last 다음 화부터)를 붙인다
    function syncList() {
      var idx = document.querySelector('#pane-sofar .episode-index'), last = document.getElementById('sf' + LAST);
      if (!idx || !last) return;
      [].slice.call(document.querySelectorAll('#pane-sofar .ct-new')).forEach(function (x) { x.remove(); });
      var after = last;
      Object.keys(G.ct).map(Number).filter(function (n) { return n > LAST; }).sort(function (a, b) { return a - b; }).forEach(function (n) {
        var c = G.ct[n], id = 'sf' + n;
        idx.append(h('a', { cls: 'ct-new', href: '#' + id, text: n + '화 (새)', onclick: function () { var d = document.getElementById(id); if (d) d.open = true; } }));
        var pre = h('pre', { cls: 'script-source', text: '여는 중…' });
        var d = h('details', { cls: 'sf ct-new', id: id }, h('summary', null, h('b', { text: '웹툰 ' + n + '화 ' }), '새 글콘티 · 위 칸에서 올린 「' + c.name + '」 (' + X.when(c.ts) + ')'),
          h('p', { cls: 'note', text: '홈페이지에 올린 판 그대로입니다. 사건 요약은 아직 없습니다.' + (c.warn ? ' ⚠ 파일 첫 줄은 ' + c.warn + '화입니다.' : '') }), pre);
        d.addEventListener('toggle', function () { if (d.open && !pre._ok) { pre._ok = 1; X.store.get(ctKey(n)).then(function (x) { pre.textContent = (x && x.text) || '(내용 없음)'; }); } });
        after.after(d); after = d;
      });
    }
    function ghConti(n) {
      var c = G.ct[n];
      X.dlg(n + '화 다 됐어 → GitHub', h('div', { style: 'display:grid;gap:8px;font-size:13.5px;line-height:1.65' },
        h('div', null, h('b', { text: n + '화 글콘티 「' + c.name + '」' }), ' (' + (c.len || 0).toLocaleString() + '자)를 작가님 GitHub 저장소에 올리도록 요청합니다.'),
        c.warn ? h('div', { style: 'color:var(--bad,#c0392b)', text: '⚠ 파일 첫 줄에는 ' + c.warn + '화라고 적혀 있습니다. ' + n + '화 글콘티가 맞는지 확인하세요.' }) : '',
        h('ul', { cls: 'sx-muted', style: 'margin:0;padding-left:18px;font-size:12.5px' },
          h('li', { text: '저장소 작품/글콘티 폴더에 그 화 파일로 들어갑니다. 이전 판은 작품/글콘티/이전 에 남습니다. 내용은 고치지 않습니다.' }),
          h('li', { text: '이 버튼은 올리기 요청만 저장합니다. 작가님의 Claude Code 세션이 다음에 이 요청을 가져가 올립니다. 바로 올리려면 Claude Code에 「' + n + '화 올려」라고 하세요.' }),
          h('li', { text: '저장소를 비공개로 두면 공개 링크는 생기지 않습니다.' }))),
        [['취소'], ['올리기 요청', function () {
          X.store.get(ctKey(n)).then(function (d) {
            var text = (d && d.text) || ''; if (!text.trim()) { X.toast('글콘티 내용을 읽지 못했습니다. 다시 올려 주세요', true); return; }
            var cc = { name: c.name, text: text, len: text.length }, old = G.eps[n];
            if (old && old.st === 'wait') { old.conti = cc; old.ts = Date.now(); }
            else G.eps[n] = { st: 'wait', ts: Date.now(), kind: '글콘티만', files: 0, pieces: 0, imgs: [], conti: cc };
            G.ts = Date.now(); X.store.save('ghup'); X.toast(n + '화 글콘티 GitHub 올리기 요청을 저장했습니다. 작가님의 Claude Code 세션이 가져가 올립니다'); paint();
          });
        }, 1]]);
    }
    fin.onchange = function () {
      var fs = [].slice.call(fin.files || []), bad = [];
      Promise.all(fs.map(function (f) { return readText(f).then(function (t) { var m = f.name.match(/(\d{1,3})\s*화/); return { name: f.name, text: t, n: m ? +m[1] : 0 }; }); })).then(function (rs) {
        var ok = rs.filter(function (r) { if (!r.n || !r.text.trim()) { bad.push(r.name); return false; } return true; });
        return Promise.all(ok.map(function (r) {
          return X.store.get(ctKey(r.n)).then(function (d) {
            d.text = r.text; d.ep = r.n; d.ts = Date.now(); X.store.save(ctKey(r.n));
            var m = r.text.trim().split('\n')[0].match(/(\d{1,3})\s*화/);
            G.ct[r.n] = { name: r.name, len: r.text.length, ts: Date.now(), warn: m && +m[1] !== r.n ? +m[1] : 0 };
          });
        })).then(function () {
          fin.value = ''; G.ts = Date.now(); X.store.save('ghup'); paint();
          if (ok.length) X.toast(ok.map(function (r) { return r.n + '화'; }).join(', ') + ' 글콘티를 홈페이지에 올렸습니다. GitHub에는 「다 됐어 → GitHub」를 눌러야 올라갑니다');
          if (bad.length) X.toast('파일 이름에 「N화」가 없거나 빈 파일이라 뺐습니다: ' + bad.join(', '), true);
        });
      });
    };
    box.replaceChildren(h('div', { cls: 'sx-card', style: 'margin-bottom:14px' }, h('div', { cls: 'sx-bd' },
      h('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, h('b', { style: 'font-size:15px', text: '새 글콘티 (' + (LAST ? (LAST + 1) + '화~ · ' : '') + '고친 판)' }), h('span', { style: 'flex:1' }),
        h('button', { cls: 'sx-btn pri', text: '글콘티 올리기', onclick: function () { fin.click(); } }), fin),
      h('div', { cls: 'sx-muted', style: 'font-size:12.5px;margin-top:4px', text: '① 「글콘티 올리기」로 txt 파일을 고르면(여러 개 가능) 파일 이름의 「12화」처럼 화수를 읽어 홈페이지에 저장합니다. ② 다 됐으면 그 화의 「다 됐어 → GitHub」를 누르세요. 누르기 전에는 GitHub에 올라가지 않습니다.' }),
      list)));
    gload().catch(function () { G = { eps: {} }; }).then(function () { G.ct = G.ct || {}; paint(); });
  }
  window.MANU = { contiUp: contiUp, open: function (n) { cur = +n || cur; skv = false; if (root && M && root.isConnected) { draw(); window.scrollTo(0, root.getBoundingClientRect().top + window.scrollY - 70); } }, mount: mount, imgs: function (n) { return load().then(function () { var e = M.eps[n], sk = M.sk[n]; return e ? { kind: e.kind, pre: pre(n), imgs: e.imgs.slice(), sk: sk && sk.imgs ? sk.imgs.slice() : null } : null; }); } };
})();
