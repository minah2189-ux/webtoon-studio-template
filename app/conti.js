/* 콘티 분석 — 글콘티·그림콘티를 올려 직접 분석, AI별 독립 의견과 상호 비평, 수정 전후 비교와 예상 독자 반응,
   필요한 부분만 설계판에 담기, 과거에 지적한 문제가 실제로 해결됐는지 검수.
   - 기존 글콘티 1~WORK.last화: ../conti/글콘티.json ({"1": "1화 글콘티 전문", ...})을 읽기만 한다. 없으면 빈 목록.
   - 올린 판: 목록·평가는 kv/conti, 본문은 판마다 kv/cv-<id>, 그림은 아티팩트 파일 저장소(assets)에.
   - 점수는 모두 「AI 추정 · 실제 데이터 아님」이다. 원고는 고치지 않는다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h, S1 = (X.data && X.data.s1) || { sum: {} }; S1.sum = S1.sum || {};
  var WK = window.WORK || {}, LAST = +WK.last || 0, CAP = +WK.cutCap || 0, HERO = WK.hero || '주인공', TITLE = WK.title || '이 작품';
  // AI 프롬프트에 붙이는 작품 정보
  function workLine() { return '\n\n=== 작품 ===\n《' + TITLE + '》 · 주인공 ' + HERO + (CAP ? ' · 한 화 최대 ' + CAP + '컷(작가 설정)' : ''); }
  document.head.append(h('style', { text: [
    '.ct-grid{display:grid;grid-template-columns:200px minmax(0,1fr);gap:14px;align-items:start}',
    '.ct-eps{position:sticky;top:78px;max-height:calc(100vh - 92px);overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:8px}',
    '.ct-eps button{display:flex;width:100%;justify-content:space-between;gap:6px;border:0;background:none;color:inherit;font:inherit;font-size:12.8px;text-align:left;padding:5px 8px;border-radius:8px;cursor:pointer}',
    '.ct-eps button:hover{background:var(--soft)}.ct-eps button.on{background:var(--acc);color:#fff}',
    '.ct-eps button i{font-style:normal;font-size:11px;opacity:.8}',
    '.ct-vbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}',
    '.ct-vbar select{font-family:inherit;font-size:12.5px;border:1px solid var(--line2);border-radius:9px;padding:5px 8px;background:var(--panel);color:var(--ink);max-width:280px}',
    '.ct-text{white-space:pre-wrap;font-size:13.5px;line-height:1.8;max-height:70vh;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--panel)}',
    '.ct-imgs{display:flex;flex-direction:column;align-items:center;gap:4px;max-height:75vh;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:8px;background:#1d1f33}',
    '.ct-imgs img{max-width:min(720px,100%);display:block}',
    '.ct-diff{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid var(--line);border-radius:12px;overflow:auto;max-height:72vh;font-size:12.8px;line-height:1.65}',
    '.ct-diff div{padding:1px 8px;white-space:pre-wrap;word-break:break-word;border-bottom:1px solid color-mix(in srgb,var(--line) 50%,transparent)}',
    '.ct-diff .del{background:color-mix(in srgb,#d95f6b 16%,transparent)}.ct-diff .ins{background:color-mix(in srgb,#3d9a6a 16%,transparent)}.ct-diff .emp{background:color-mix(in srgb,var(--line) 30%,transparent)}',
    '.ct-diff .hd2{position:sticky;top:0;background:var(--panel);font-weight:800;z-index:1}',
    '.ct-bars .r{display:grid;grid-template-columns:150px 1fr 1fr;gap:8px;align-items:center;font-size:12.5px;margin:4px 0}',
    '.ct-bars .tr{height:10px;border-radius:5px;background:var(--line);position:relative;overflow:hidden}',
    '.ct-bars .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:#8c80d0}.ct-bars .tr.b i{background:#5b4db0}',
    '.ct-bars .why{grid-column:2/-1;font-size:12px;color:var(--mut);margin-top:-2px}',
    '.ct-chk td{vertical-align:top}',
    '.ct-perf{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px;border-top:1px dashed var(--line);padding-top:8px;margin-top:4px}',
    '.ct-cut td{vertical-align:top;font-size:12.5px}.ct-cut img{width:96px;border-radius:6px;display:block;cursor:zoom-in}',
    '.ct-cut .sev3{background:color-mix(in srgb,#d95f6b 10%,transparent)}.ct-cut .sev2{background:color-mix(in srgb,#c9a75e 10%,transparent)}',
    '.ct-prog{font-size:12.5px;margin:8px 0}',
    '@media (max-width:860px){.ct-grid{grid-template-columns:1fr}.ct-eps{position:static;max-height:220px}.ct-diff{grid-template-columns:1fr}}'
  ].join('\n') }));

  var CRIT = ['지루함 위험 구간', '설명 과다', '액션 가독성·타격감', '표정·감정 전달', HERO + '의 비중·매력·사이다', '기대·보상 시점', '엔딩 후킹', '다음 화 결제 동력', '캐릭터 말투·가치관 일치'];
  var C = null, BASE = null, baseP = null, cur = { ep: 0, a: '', b: '', tab: 'view' }, root, list, main;
  var STAGE = ['글콘티', '그림콘티', '수정 글콘티', '수정 그림콘티', '완성 원고'];

  function loadBase() {
    if (baseP) return baseP;
    baseP = fetch('../conti/' + encodeURIComponent('글콘티.json'), { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { BASE = d; return d; }, function () { BASE = {}; return BASE; });
    return baseP;
  }
  function doc(ep) { C.docs = C.docs || {}; return C.docs['ep' + ep]; }
  function versions(ep) {
    var out = [];
    if (ep >= 1 && ep <= LAST) out.push({ vid: 'base' + ep, ts: 0, stage: '글콘티', note: '기존 글콘티 (승인 자료 · 읽기만)', base: true, imgs: [] });
    var d = doc(ep); if (d) out = out.concat(d.vers || []);
    return out;
  }
  function vName(v) { return v.manu ? cur.ep + '화 ' + v.stage + (v.pre ? ' · 최종 편집 전' : '') + ' (원고 보기)' : v.base ? '기존 글콘티 ' + cur.ep + '화' : (v.stage || '판') + ' · ' + X.when(v.ts) + (v.note ? ' · ' + v.note.slice(0, 24) : ''); }
  var textCache = {};
  function vText(v) {
    if (!v) return Promise.resolve('');
    if (v.base) return loadBase().then(function (b) { return b[String(cur.ep)] || ''; });
    if (textCache[v.vid] != null) return Promise.resolve(textCache[v.vid]);
    return X.store.get('cv-' + v.vid).then(function (d) { textCache[v.vid] = (d && d.text) || ''; return textCache[v.vid]; });
  }
  function vById(id) { return versions(cur.ep).filter(function (v) { return v.vid === id; })[0]; }
  function imgBlobs(v, max) {
    var imgs = (v && v.imgs || []).slice(0, max || 20);
    return Promise.all(imgs.map(function (im) { return X.ai.blob(im.url); })).then(function (bs) { return bs.filter(Boolean); });
  }
  /* 실제 성과(작가가 「독자 반응·매출」에 넣은 값만). 없으면 빈칸 */
  var PERF = null, MET = [['views', '조회수'], ['paid', '유료 결제'], ['revenue', '매출(원)'], ['likes', '좋아요'], ['comments', '댓글'], ['rating', '별점']];
  function perfRow(ep) { return PERF && PERF.rows && PERF.rows[ep] || null; }
  function perfText(ep) {
    var r = perfRow(ep); if (!r) return '';
    var a = MET.filter(function (m) { return r[m[0]] != null && r[m[0]] !== ''; }).map(function (m) { return m[1] + ' ' + r[m[0]]; });
    return a.length ? a.join(' · ') + (r.date ? ' (기준 ' + r.date + ')' : '') + (r.src ? ' · 출처 ' + r.src : '') : '';
  }
  function perfNear(ep) {
    if (!PERF || !PERF.rows) return '';
    var o = []; for (var n = Math.max(1, ep - 3); n <= ep + 3; n++) { var t = perfText(n); if (t) o.push(n + '화: ' + t); }
    return o.length ? '\n\n=== 실제 성과 (작가가 넣은 값, 이 화 앞뒤) ===\n' + o.join('\n') + '\n이 수치는 사실이다. 콘티의 어느 장면이 이 수치와 관련될 수 있는지는 가설로만 말하라.' : '\n\n(이 화 앞뒤의 실제 성과 수치는 아직 입력되지 않았다. 수치를 지어내지 마라.)';
  }

  function slice(file) {
    // 세로로 긴 그림콘티는 잘라서, 큰 그림은 줄여서 올린다(너비 최대 1000px)
    return new Promise(function (res) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var W = Math.min(1000, img.naturalWidth), s = W / img.naturalWidth, H = Math.round(img.naturalHeight * s), step = Math.round(W * 2.6), out = [];
        for (var y = 0; y < H; y += step) {
          var hh = Math.min(step, H - y), c = document.createElement('canvas'); c.width = W; c.height = hh;
          c.getContext('2d').drawImage(img, 0, y / s, img.naturalWidth, hh / s, 0, 0, W, hh);
          out.push(new Promise(function (r) { c.toBlob(function (b) { r(b); }, 'image/jpeg', 0.86); }));
        }
        URL.revokeObjectURL(url);
        Promise.all(out).then(res);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res([]); };
      img.src = url;
    });
  }
  function uploadDlg(ep) {
    var epIn = h('input', { cls: 'sx-input', type: 'number', min: 1, max: 999, value: ep || cur.ep || '', style: 'width:90px' });
    var st = h('select', { cls: 'sx-sel' }, STAGE.map(function (s) { return h('option', { value: s, text: s }); }));
    var note = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '이 판 설명 (예: 엔딩 컷 수정본, 작가 2차)' });
    var ta = h('textarea', { cls: 'sx-input', rows: 9, style: 'width:100%', placeholder: '글콘티를 붙여 넣거나 아래에서 .txt·.md 파일을 고르세요' });
    var tf = h('input', { type: 'file', accept: '.txt,.md,text/plain' });
    tf.addEventListener('change', function () { var f = tf.files[0]; if (!f) return; f.text().then(function (t) { ta.value = t; var m = /(\d+)\s*화/.exec(f.name); if (m && !epIn.value) epIn.value = m[1]; }); });
    var imf = h('input', { type: 'file', accept: 'image/*', multiple: true });
    var msg = h('div', { cls: 'sx-note' });
    X.dlg('콘티 올리기', [
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('span', { text: '화수' }), epIn, h('span', { text: '단계' }), st),
      h('div', { cls: 'sx-sec', text: '글 (글콘티)' }), ta, tf,
      h('div', { cls: 'sx-sec', text: '그림 (그림콘티 · 여러 장, 세로로 긴 그림은 잘라서 올립니다)' }), imf,
      h('div', { cls: 'sx-sec', text: '설명' }), note, msg,
      h('p', { cls: 'sx-note', text: '올린 콘티는 비공개 저장소에만 저장됩니다. 원래 판은 지우지 않고 판마다 따로 남습니다.' })],
      [['취소'], ['올리기', function () {
        var n = +epIn.value; if (!n) { msg.textContent = '화수를 적어 주세요'; return false; }
        var files = [].slice.call(imf.files || []);
        if (!ta.value.trim() && !files.length) { msg.textContent = '글이나 그림이 필요합니다'; return false; }
        msg.textContent = '올리는 중…';
        save(n, st.value, note.value.trim(), ta.value, files).then(function (v) { X.toast(n + '화 ' + st.value + ' 판을 올렸습니다'); open(n, { b: v.vid }); }, function (e) { X.toast('올리지 못했습니다: ' + (e && e.message || e), true); });
      }, 1]]);
  }
  function save(ep, stage, note, text, files) {
    var vid = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var up = !files.length ? Promise.resolve([]) : X.useCap('assets').then(function (as) {
      if (!as) throw new Error('이 화면에서는 그림을 저장할 수 없습니다(파일 저장 허락 필요)');
      var all = [];
      return files.reduce(function (p, f) { return p.then(function () { return slice(f).then(function (bs) { return bs.reduce(function (q, b, i) { return q.then(function () { return as.upload(b).then(function (r) { X.ai.keepBlob(r.url, b); all.push({ id: r.id, url: r.url, name: f.name + (bs.length > 1 ? ' (' + (i + 1) + '/' + bs.length + ')' : '') }); }); }); }, Promise.resolve()); }); }); }, Promise.resolve()).then(function () { return all; });
    });
    return up.then(function (imgs) {
      return X.store.get('cv-' + vid).then(function (d) {
        d.text = text || ''; d.ep = ep; d.ts = Date.now(); X.store.save('cv-' + vid); textCache[vid] = d.text;
        C.docs = C.docs || {};
        var dd = C.docs['ep' + ep] = C.docs['ep' + ep] || { id: 'ep' + ep, ep: ep, vers: [] };
        var v = { vid: vid, ts: Date.now(), stage: stage, note: note, len: (text || '').length, imgs: imgs };
        dd.vers.push(v); dd.ts = Date.now(); X.store.save('conti');
        return v;
      });
    });
  }

  /* ---------- 화면 ---------- */
  function build(el) {
    root = el;
    list = h('div', { cls: 'ct-eps' });
    main = h('div');
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '콘티 분석' }), h('span', { cls: 'sx-sub', text: '글콘티·그림콘티를 올려 세 AI가 각자 분석하고 서로 비평 · 수정 전후 비교 · 과거 지적 사항 검수' }),
      h('span', { style: 'flex:1' }), h('button', { cls: 'sx-btn pri', text: '콘티 올리기', onclick: function () { uploadDlg(); } })),
      h('div', { cls: 'ct-grid' }, list, main));
  }
  function drawList() {
    list.replaceChildren(h('button', { cls: cur.ep === -1 ? 'on' : '', onclick: function () { open(-1); } }, '여러 화 한꺼번에', h('i', { text: '범위' })));
    var eps = {}; for (var i = 1; i <= LAST; i++) eps[i] = 1;
    Object.keys(C.docs || {}).forEach(function (k) { eps[C.docs[k].ep] = 1; });
    Object.keys(eps).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) {
      var d = doc(n), cnt = d ? (d.vers || []).length : 0;
      list.append(h('button', { cls: cur.ep === n ? 'on' : '', onclick: function () { open(n); } }, n + '화', h('i', { text: (cnt ? '올린 판 ' + cnt : '') + (n > LAST ? ' 새 화' : '') })));
    });
  }
  function open(ep, o) {
    o = o || {};
    cur.ep = ep;
    var vs = versions(ep);
    cur.b = o.b || (vs.length ? vs[vs.length - 1].vid : '');
    cur.a = o.a || (vs.length > 1 ? vs[vs.length - 2].vid : cur.b);
    if (o.tab) cur.tab = o.tab;
    if (X.navMark) X.navMark({ ep: ep, tab: cur.tab });
    C.last = ep; X.store.save('conti');
    drawList(); draw();
  }
  function draw() {
    if (cur.ep === -1) return drawRange();
    var vs = versions(cur.ep);
    var head = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' },
      h('div', { style: 'display:flex;gap:8px;align-items:baseline;flex-wrap:wrap' }, h('b', { style: 'font-size:18px', text: cur.ep + '화' }),
        S1.sum[cur.ep] ? h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: S1.sum[cur.ep].slice(0, 140) + '…' }) : h('span', { cls: 'sx-muted', text: n2txt(cur.ep) })),
      h('div', { cls: 'ct-vbar' }, h('span', { text: '수정 전' }), vsel('a', vs), h('span', { text: '→ 수정 후' }), vsel('b', vs),
        h('button', { cls: 'sx-btn sm', text: '이 화 새 판 올리기', onclick: function () { uploadDlg(cur.ep); } }),
        h('button', { cls: 'sx-btn sm gh', text: '설계판에서 보기', onclick: function () { if (cur.ep <= LAST) X.go('plan', { ep: cur.ep }); } })),
      h('div', { cls: 'ct-perf' }, h('b', { text: '실제 성과' }), perfText(cur.ep) ? h('span', { text: perfText(cur.ep) }) : h('span', { cls: 'sx-muted', text: '이 화 수치 없음 (빈칸)' }),
        h('button', { cls: 'sx-btn sm gh', text: perfText(cur.ep) ? '수치 보기·고치기' : '수치 넣기', onclick: function () { X.go('sales', { tab: 'data', ep: cur.ep }); } }))));
    var seg = h('div', { cls: 'sx-seg', style: 'margin:12px 0' });
    [['view', '원고 보기'], ['diff', '수정 전후 비교'], ['cut', '컷 분석 (원고 그림)'], ['score', '점검 (AI 추정)'], ['next', '다음 화 약속'], ['chk', '과거 지적 사항 검수'], ['ai', 'AI별 의견·상호 비평']].forEach(function (t) {
      seg.append(h('button', { cls: cur.tab === t[0] ? 'on' : '', text: t[1], onclick: function () { cur.tab = t[0]; if (X.navMark) X.navMark({ ep: cur.ep, tab: cur.tab }); draw(); } }));
    });
    var body = h('div');
    main.replaceChildren(head, seg, body);
    ({ view: tabView, diff: tabDiff, cut: tabCut, score: tabScore, next: tabNext, chk: tabChk, ai: tabAi })[cur.tab](body);
  }
  function n2txt(ep) { return ep > LAST ? '새 화 (회차 요약 없음)' : '회차 요약 없음'; }
  function vsel(k, vs) {
    var s = h('select', { onchange: function () { cur[k] = s.value; draw(); } }, vs.map(function (v) { return h('option', { value: v.vid, text: vName(v) + (v.imgs && v.imgs.length ? ' · 그림 ' + v.imgs.length : '') }); }));
    s.value = cur[k]; return s;
  }
  function tabView(body) {
    var v = vById(cur.b); if (!v) { body.append(h('p', { cls: 'sx-note', text: LAST || Object.keys(C.docs || {}).length ? '이 화의 판이 없습니다. 「콘티 올리기」로 올려 주세요.' : '아직 글콘티가 없어요. 오른쪽 위 「콘티 올리기」로 글콘티(.txt·.md)를 올리거나, 자료실의 「글콘티 올리기」를 쓰세요.' })); return; }
    var t = h('div', { cls: 'ct-text', text: '읽는 중…' });
    vText(v).then(function (x) { t.textContent = x || '(글 없음)'; });
    X.pickable(t, { src: cur.ep + '화 ' + vName(v), kind: v.base ? 'adapt' : 'me', lane: '회의에서 담은 것' });
    var parts = [h('p', { cls: 'sx-note', text: '글자를 긁어 고르면 대사·사건·장면으로 설계판에 담을 수 있습니다.' + (v.base ? ' 이 판은 승인 자료라 읽기만 합니다.' : '') })];
    if (v.imgs && v.imgs.length) parts.push(h('div', { cls: 'sx-grid2' }, t, h('div', { cls: 'ct-imgs' }, v.imgs.map(function (im) { return h('img', { src: im.url, alt: im.name, loading: 'lazy' }); }))));
    else parts.push(t);
    body.append.apply(body, parts);
  }
  function lcsDiff(a, b) {
    var A = a.split('\n'), B = b.split('\n'), n = A.length, m = B.length;
    if (n * m > 4e6) return null;
    var L = []; for (var i = 0; i <= n; i++) L.push(new Uint16Array(m + 1));
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { out.push(['=', A[i], B[j]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', A[i++], null]); else out.push(['+', null, B[j++]]); }
    while (i < n) out.push(['-', A[i++], null]); while (j < m) out.push(['+', null, B[j++]]);
    return out;
  }
  function tabDiff(body) {
    var va = vById(cur.a), vb = vById(cur.b);
    if (!va || !vb || va === vb) { body.append(h('p', { cls: 'sx-note', text: '위에서 「수정 전」과 「수정 후」에 서로 다른 판을 고르세요. 같은 화에 새 판을 올리면 기존 글콘티와 비교할 수 있습니다.' })); }
    var box = h('div', { cls: 'ct-diff' }), stat = h('div', { cls: 'sx-note' });
    if (va && vb && va !== vb) Promise.all([vText(va), vText(vb)]).then(function (t) {
      var d = lcsDiff(t[0], t[1]);
      box.append(h('div', { cls: 'hd2', text: '수정 전 · ' + vName(va) }), h('div', { cls: 'hd2', text: '수정 후 · ' + vName(vb) }));
      if (!d) { box.append(h('div', { text: '글이 너무 길어 줄 비교를 하지 못했습니다' }), h('div')); return; }
      var del = 0, ins = 0;
      d.forEach(function (r) {
        if (r[0] === '=') { box.append(h('div', { text: r[1] }), h('div', { text: r[2] })); }
        else if (r[0] === '-') { del++; box.append(h('div', { cls: 'del', text: r[1] }), h('div', { cls: 'emp' })); }
        else { ins++; box.append(h('div', { cls: 'emp' }), h('div', { cls: 'ins', text: r[2] })); }
      });
      stat.textContent = '빠진 줄 ' + del + ' · 더한 줄 ' + ins + '. 바뀐 부분을 긁어 고르면 설계판에 담을 수 있습니다.';
    });
    X.pickable(box, { src: cur.ep + '화 수정 전후 비교', kind: 'me', lane: '회의에서 담은 것' });
    var rx = h('div', { style: 'margin-top:14px' });
    var key = cur.a + '|' + cur.b, saved = (C.rx || {})[key];
    var run = h('button', { cls: 'sx-btn pri sm', text: saved ? '예상 독자 반응 다시 비교' : '예상 독자 반응 비교 (Claude)', onclick: function () {
      if (!va || !vb || va === vb) return X.toast('서로 다른 두 판을 고르세요', true);
      var out = h('div'); rx.replaceChildren(h('div', { cls: 'sx-note', text: 'Claude가 두 판을 읽는 중…' }), out);
      Promise.all([vText(va), vText(vb), imgBlobs(va, 8), imgBlobs(vb, 8)]).then(function (t) {
        var input = X.ai.RULES + workLine() + '\n\n=== 수정 전 (' + vName(va) + ') ===\n' + t[0].slice(0, 40000) + '\n\n=== 수정 후 (' + vName(vb) + ') ===\n' + t[1].slice(0, 40000) +
          (t[2].length + t[3].length ? '\n\n(그림콘티 이미지: 수정 전 ' + t[2].length + '장, 수정 후 ' + t[3].length + '장이 순서대로 붙어 있다)' : '') +
          '\n\n=== 할 일 ===\n두 판을 장면 단위로 비교해 독자가 어떻게 반응할지 예상하라. 실제 데이터가 아니라 정성 추정이며 숫자(%·조회수·매출)를 지어내지 않는다.\n## 장면별 예상 반응 (수정 전 → 수정 후, 컷 번호와 함께)\n## 이탈 위험이 줄거나 늘어난 곳\n## 기대·보상·사이다 타이밍 변화\n## 엔딩 후킹과 다음 화 결제 동력 변화\n## 그래도 남은 문제와 더 나은 수정안\n끝에 「AI 정성 추정 · 실제 데이터 아님」.';
        return X.ai.claude(input, { images: t[2].concat(t[3]), onText: function (x) { X.md(out, x.text); } });
      }).then(function (txt) {
        X.md(out, txt); C.rx = C.rx || {}; C.rx[key] = { text: txt, ts: Date.now() }; X.store.save('conti');
        rx.replaceChildren(rxCard(txt, Date.now()));
      }, function (e) { rx.replaceChildren(h('div', { cls: 'sx-note', style: 'color:#b03a48', text: X.ai.errText(e) })); });
    } });
    if (saved) rx.append(rxCard(saved.text, saved.ts));
    body.append(stat, box, h('div', { style: 'display:flex;gap:6px;margin-top:12px;flex-wrap:wrap' }, run), rx);
  }
  function rxCard(txt, ts) {
    var b = X.md(h('div'), txt);
    X.pickable(b, { src: cur.ep + '화 예상 독자 반응 비교 (AI 추정)', kind: 'review', lane: '회의에서 담은 것' });
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, h('span', { text: '예상 독자 반응 비교 · AI 정성 추정 · ' + X.when(ts) }), h('button', { cls: 'sx-more', text: '설계판에 담기', onclick: function () { X.board.add({ title: '[' + cur.ep + '화 반응 비교] ' + X.firstLine(txt).slice(0, 40), text: txt, src: cur.ep + '화 수정 전후 예상 반응 (AI 추정)', kind: 'review', lane: '회의에서 담은 것', st: 'dis' }); } })), h('div', { cls: 'sx-bd' }, b));
  }
  function charChecks() {
    var cs = (X.data && X.data.chars) || {}, out = [];
    Object.keys(cs).forEach(function (k) { var c = cs[k]; if (c && (c.conti_checks || []).length) out.push({ id: k, name: c.name, checks: c.conti_checks }); });
    return out;
  }
  function chosenChars(text) {
    return charChecks().filter(function (c) { return [c.name].concat((X.data.chars[c.id] || {}).aliases || []).some(function (n) { return n && text.indexOf(n) >= 0; }); });
  }
  /* 컷 분석: 올린 그림콘티를 실제로 Claude에게 보내 컷마다 읽는다. 한 번에 보낼 수 있는 장수만큼 나눠 차례로 보내고,
     멈춰도 끝난 데까지는 저장되며 다음에 이어서 한다. 결과는 C.cuts[판 id]. */
  var cutRun = null;
  function tabCut(body) {
    var v0 = vById(cur.b);
    if (v0 && (v0.imgs || []).length) return tabCutWith(body, v0);
    // 이 판에 그림이 없으면 「자료실 › 원고 보기」에 올린 그 화 완성 원고·그림콘티를 쓴다
    var wait = h('p', { cls: 'sx-note', text: '그림 찾는 중…' }); body.append(wait);
    (window.MANU ? window.MANU.imgs(cur.ep) : Promise.resolve(null)).catch(function () { return null; }).then(function (m) {
      wait.remove();
      if (m && m.imgs && m.imgs.length) return tabCutWith(body, { vid: 'manu-' + cur.ep + (m.pre && m.kind === '완성 원고' ? '-완성' : ''), base: true, manu: true, stage: m.kind || '완성 원고', pre: m.pre, imgs: m.imgs });
      body.append(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' }, h('p', { cls: 'sx-note', text: cur.ep + '화 그림이 아직 홈페이지에 없습니다. 「자료실 › 원고 보기」에서 원고 폴더를 올리면, 여기서 그 화 완성 원고(없으면 그림콘티)를 Claude가 실제 그림을 보고 컷마다 분석합니다.' }),
        h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' },
          h('button', { cls: 'sx-btn pri sm', text: '원고 보기로 가서 폴더 올리기', onclick: function () { if (X.go) X.go('lib', { sub: 'scan' }); else location.hash = '#lib'; } }),
          h('button', { cls: 'sx-btn sm gh', text: '이 화 그림콘티만 따로 올리기', onclick: function () { uploadDlg(cur.ep); } })))));
    });
  }
  function tabCutWith(body, v) {
    var KW = v.manu ? (v.stage + (v.pre ? '(최종 편집 전)' : '')) : '그림콘티';
    C.cuts = C.cuts || {};
    var R = C.cuts[v.vid] || { items: [], flow: [], done: 0, total: v.imgs.length };
    R.total = v.imgs.length;
    var only = false;
    var prog = h('div', { cls: 'ct-prog' }), tblBox = h('div'), sumBox = h('div');
    var btn = h('button', { cls: 'sx-btn pri sm' }), stop = h('button', { cls: 'sx-btn sm gh', text: '멈추기', style: 'display:none', onclick: function () { if (cutRun) cutRun.stop = true; stop.textContent = '이번 묶음 끝나면 멈춤'; } });
    var fil = h('label', { style: 'font-size:12.5px;display:inline-flex;gap:4px;align-items:center' }, h('input', { type: 'checkbox', onchange: function (e) { only = e.target.checked; table(); } }), '문제 있는 컷만');
    function label() { btn.textContent = !R.done ? '그림 ' + R.total + '장 컷 분석 시작 (Claude)' : R.done < R.total ? (R.total - R.done) + '장 남음 · 이어서 분석' : '처음부터 다시 분석'; }
    function status(t) { prog.replaceChildren(h('span', { text: t })); }
    function table() {
      var rows = (R.items || []).filter(function (c) { return !only || (+c.sev || 0) >= 2; });
      if (!rows.length) { tblBox.replaceChildren(h('p', { cls: 'sx-note', text: R.items && R.items.length ? '문제로 표시된 컷이 없습니다.' : '아직 분석하지 않았습니다.' })); return; }
      var t = h('table', { cls: 'sx-tbl ct-cut' }, h('tr', null, ['그림', '컷', '보이는 것', '연출·가독성', '글·대사', '글콘티와 차이', '좋은 점', '문제', '수정 제안', ''].map(function (x) { return h('th', { text: x }); })));
      rows.forEach(function (c) {
        var im = v.imgs[(+c.img || 1) - 1];
        var add = h('button', { cls: 'sx-btn sm gh', text: '설계판에', onclick: function () { X.board.add({ title: '[' + cur.ep + '화 그림 ' + c.img + (c.cut ? ' · ' + c.cut : '') + '] ' + String(c.issue || c.good || '').slice(0, 40), text: ['보이는 것: ' + (c.see || ''), '연출: ' + (c.staging || ''), '글·대사: ' + (c.text || ''), '글콘티와 차이: ' + (c.script || ''), '좋은 점: ' + (c.good || ''), '문제: ' + (c.issue || ''), '수정 제안: ' + (c.fix || '')].join('\n'), src: cur.ep + '화 ' + vName(v) + ' 컷 분석 (AI 의견)', kind: 'review', lane: '회의에서 담은 것', st: 'dis' }); } });
        t.append(h('tr', { cls: 'sev' + (+c.sev || 0) }, h('td', null, im ? h('img', { src: im.url, alt: '그림 ' + c.img, loading: 'lazy', onclick: function () { X.dlg(cur.ep + '화 그림 ' + c.img, h('img', { src: im.url, style: 'max-width:100%' })); } }) : null, h('div', { cls: 'sx-muted', text: '그림 ' + c.img })),
          h('td', { text: c.cut || '' }), h('td', { text: c.see || '' }), h('td', { text: c.staging || '' }), h('td', { text: c.text || '' }), h('td', { text: c.script || '' }), h('td', { text: c.good || '' }),
          h('td', null, (+c.sev || 0) >= 2 ? X.tag((+c.sev >= 3 ? 'wip' : 'can'), +c.sev >= 3 ? '꼭 고칠 것' : '고치면 좋음') : null, h('div', { text: c.issue || '' })), h('td', { text: c.fix || '' }), h('td', null, add)));
      });
      var box = h('div', { cls: 'sx-scroll' }, t);
      X.pickable(box, { src: cur.ep + '화 ' + vName(v) + ' 컷 분석 (AI 의견)', kind: 'review', lane: '회의에서 담은 것' });
      tblBox.replaceChildren(box);
    }
    function summary() {
      if (!R.sum) { sumBox.replaceChildren(); return; }
      var S = R.sum, b = h('div', { cls: 'sx-bd' }, h('div', { style: 'white-space:pre-wrap', text: S.overall || '' }),
        (S.top || []).length ? h('ol', null, S.top.map(function (x) { return h('li', { text: '그림 ' + x.img + ': ' + (x.issue || '') + (x.fix ? ' → ' + x.fix : '') }); })) : null,
        S.reader ? h('div', { cls: 'sx-ref' }, h('div', { cls: 'h' }, X.tag('dis', '예상 독자 반응 · AI 추정')), h('div', { cls: 'c', text: S.reader })) : null);
      X.pickable(b, { src: cur.ep + '화 컷 분석 총평 (AI 의견)', kind: 'review', lane: '회의에서 담은 것' });
      sumBox.replaceChildren(h('div', { cls: 'sx-card', style: 'margin-bottom:12px' }, h('div', { cls: 'sx-hd' }, h('span', { text: '흐름 총평 · ' + X.when(S.ts) }), h('button', { cls: 'sx-more', text: '설계판에 담기', onclick: function () { X.board.add({ title: '[' + cur.ep + '화 컷 분석 총평] ' + X.firstLine(S.overall || '').slice(0, 40), text: (S.overall || '') + '\n\n' + (S.top || []).map(function (x) { return '- 그림 ' + x.img + ': ' + x.issue + ' → ' + (x.fix || ''); }).join('\n'), src: cur.ep + '화 컷 분석 (AI 의견)', kind: 'review', lane: '회의에서 담은 것', st: 'dis' }); } })), b));
    }
    function save() { C.cuts[v.vid] = R; X.store.save('conti'); }
    function runAll() {
      if (cutRun) return;
      if (R.done >= R.total) R = { items: [], flow: [], done: 0, total: v.imgs.length };
      cutRun = { stop: false }; btn.disabled = true; stop.style.display = ''; stop.textContent = '멈추기';
      var text = '';
      Promise.all([vText(v), X.ai.imgMax(), v.base ? Promise.resolve('') : loadBase().then(function (b) { return b[String(cur.ep)] || ''; })]).then(function (r) {
        text = r[0] || r[2] || ''; var max = r[1];
        if (!max) throw { code: 'images_unavailable' };
        var per = Math.min(max, 6);
        var chars = chosenChars(text);
        function batch() {
          if (cutRun.stop || R.done >= R.total) return;
          var a = R.done, b = Math.min(R.total, a + per);
          status('그림 ' + (a + 1) + '~' + b + ' / ' + R.total + '장을 Claude가 보는 중…');
          return imgBlobs({ imgs: v.imgs.slice(a, b) }, per).then(function (bl) {
            if (!bl.length) throw { code: 'image_rejected', message: '그림을 불러오지 못했습니다' };
            var input = X.ai.RULES + workLine() + '\n\n=== ' + cur.ep + '화 ' + KW + ' 컷 분석 ===\n이번에 붙인 그림은 이 화 ' + KW + '의 ' + (a + 1) + '번부터 ' + b + '번까지다(세로 스크롤 순서, 긴 그림은 잘라 올린 조각). 그림 번호는 붙인 순서대로 ' + (a + 1) + ', ' + (a + 2) + '… 이다.' +
              (S1.sum[cur.ep] ? '\n\n=== 이 화 요약 ===\n' + S1.sum[cur.ep] : '') +
              (text ? '\n\n=== 이 화 글콘티 (대조용) ===\n' + text.slice(0, 30000) : '\n\n(대조할 글콘티가 없다. 글콘티와 차이 칸은 비워라)') +
              (R.flow.length ? '\n\n=== 앞 그림까지의 흐름 (네가 앞서 정리한 것) ===\n' + R.flow.slice(-4).join('\n') : '') +
              (chars.length ? '\n\n=== 등장인물 점검 기준 (AI 초안 · 작가 미승인) ===\n' + chars.map(function (c) { return '- ' + c.name + ': ' + c.checks.map(function (e) { return e.t || e; }).join(' / '); }).join('\n') : '') +
              perfNear(cur.ep) +
              '\n\n=== 할 일 ===\n그림을 직접 보고 컷마다 판단하라. 보이지 않는 것은 짐작하지 말고 「안 보임」이라고 적어라. 세로 스크롤 웹툰 기준으로 시선 흐름·컷 크기와 여백·액션 가독성과 타격감·표정과 감정 전달·말풍선 배치와 글 양·' + HERO + '의 존재감과 사이다·다음 컷으로 넘기고 싶은 힘을 본다. 글콘티와 다르게 그려진 부분은 어느 쪽이 더 재미있는지까지 말하라. 수정 제안은 컷 구성·구도·표정·대사로 구체적으로. sev는 0(문제 없음)~3(꼭 고칠 것).\n반드시 다음 JSON 한 덩어리만 출력하라:\n{"cuts":[{"img":' + (a + 1) + ',"cut":"그림 안 컷 위치(예: 위/1컷)","see":"보이는 것","staging":"연출·가독성","text":"글·대사","script":"글콘티와 차이","good":"좋은 점","issue":"문제","fix":"수정 제안","sev":0}],"flow":"이 묶음까지 이야기 흐름 한두 문장"}';
            return X.ai.json(input, { images: bl, tier: 'complex' });
          }).then(function (j) {
            var cuts = (j && j.cuts) || [];
            cuts.forEach(function (c) { c.img = Math.max(a + 1, Math.min(b, +c.img || a + 1)); });
            R.items = (R.items || []).concat(cuts); if (j && j.flow) R.flow.push((a + 1) + '~' + b + ': ' + j.flow);
            R.done = b; R.ts = Date.now(); save(); table(); label();
            return batch();
          });
        }
        return batch();
      }).then(function () {
        if (R.done >= R.total && !cutRun.stop && R.items.length) {
          status('컷 ' + R.items.length + '개를 모아 흐름 총평을 쓰는 중…');
          return X.ai.json(X.ai.RULES + workLine() + '\n\n=== ' + cur.ep + '화 ' + KW + ' 컷 분석 결과 (네가 그림을 보고 쓴 것) ===\n' + R.items.map(function (c) { return '그림 ' + c.img + ' ' + (c.cut || '') + ' | ' + (c.see || '') + ' | 연출: ' + (c.staging || '') + ' | 문제(' + (c.sev || 0) + '): ' + (c.issue || '') + ' | 제안: ' + (c.fix || ''); }).join('\n') +
            '\n\n=== 흐름 ===\n' + R.flow.join('\n') + perfNear(cur.ep) +
            '\n\n=== 할 일 ===\n이 화 ' + KW + ' 전체를 재미·지루한 구간·액션 가독성·감정 전달·' + HERO + '의 사이다·엔딩 후킹·다음 화 결제 동력으로 총평하고, 가장 먼저 고칠 곳을 최대 5개 골라라. JSON만:\n{"overall":"총평 서너 문장","top":[{"img":1,"issue":"문제","fix":"수정 제안"}],"reader":"예상 독자 반응 두세 문장"}').then(function (j) {
            R.sum = { overall: j.overall || '', top: j.top || [], reader: j.reader || '', ts: Date.now() }; save(); summary();
          });
        }
      }).then(function () {
        status(R.done >= R.total ? '그림 ' + R.total + '장 분석 끝 · ' + X.when(R.ts) : '그림 ' + R.done + ' / ' + R.total + '장까지 저장됨. 이어서 분석할 수 있습니다.');
      }, function (e) {
        status('그림 ' + R.done + ' / ' + R.total + '장까지 저장됨 · 멈춘 이유: ' + X.ai.errText(e));
        X.toast(X.ai.errText(e), true);
      }).then(function () { cutRun = null; btn.disabled = false; stop.style.display = 'none'; label(); });
    }
    btn.onclick = runAll; label();
    status(R.done ? (R.done >= R.total ? '그림 ' + R.total + '장 분석 끝 · ' + X.when(R.ts) : '그림 ' + R.done + ' / ' + R.total + '장까지 분석됨') : '올린 그림 ' + R.total + '장 · 한 번에 최대 6장씩 차례로 보냅니다.');
    body.append(h('p', { cls: 'sx-note', text: (v.manu ? '「원고 보기」에 올린 ' + cur.ep + '화 ' + KW + '를' : '올린 그림콘티를') + ' Claude가 직접 보고 컷마다 읽습니다. 결과는 AI 의견이며 원고는 고치지 않습니다. 표의 글을 긁어 고르거나 「설계판에」로 필요한 컷만 설계판에 담을 수 있습니다.' }),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px' }, btn, stop, fil), prog, sumBox, tblBox);
    summary(); table();
    X.ai.imgMax().then(function (n) { if (!n) { btn.disabled = true; status('이 화면에서는 그림을 Claude에게 보낼 수 없습니다(Claude 앱·claude.ai 안에서 열어 주세요). 지금까지 저장된 분석은 그대로 볼 수 있습니다.'); } });
  }
  function tabScore(body) {
    var va = vById(cur.a), vb = vById(cur.b);
    var key = function (v) { return v && v.vid; };
    var ev = C.evals || {};
    var bars = h('div', { cls: 'ct-bars' });
    function draw2() {
      var A = va && ev[key(va)], B = vb && ev[key(vb)];
      bars.replaceChildren(h('div', { cls: 'r', style: 'font-weight:700' }, h('span', { text: '항목 (5가 좋음)' }), h('span', { text: '수정 전' + (A ? '' : ' · 아직 없음') }), h('span', { text: '수정 후' + (B ? '' : ' · 아직 없음') })));
      CRIT.forEach(function (k) {
        var a = A && (A.items || []).filter(function (x) { return x.k === k; })[0], b = B && (B.items || []).filter(function (x) { return x.k === k; })[0];
        var tr = function (x, cls) { return h('div', { cls: 'tr ' + (cls || ''), title: x ? x.score + '/5' : '' }, x ? h('i', { style: 'width:' + (Math.max(0, Math.min(5, +x.score || 0)) * 20) + '%' }) : null); };
        bars.append(h('div', { cls: 'r' }, h('span', { text: k }), tr(a), tr(b, 'b'), (a || b) ? h('div', { cls: 'why', text: [a ? '전: ' + (a.score || '') + ' ' + (a.why || '') + (a.cuts ? ' (' + a.cuts + ')' : '') : '', b ? '후: ' + (b.score || '') + ' ' + (b.why || '') + (b.cuts ? ' (' + b.cuts + ')' : '') : ''].filter(Boolean).join(' / ') }) : null));
      });
      var rd = [A && A.reader ? '전: ' + A.reader : '', B && B.reader ? '후: ' + B.reader : ''].filter(Boolean).join('\n');
      if (rd) bars.append(h('div', { cls: 'sx-ref' }, h('div', { cls: 'h' }, X.tag('dis', '예상 독자 반응 · AI 추정')), h('div', { cls: 'c', style: 'white-space:pre-wrap', text: rd })));
    }
    function run(v) {
      if (!v) return;
      X.toast('Claude가 ' + vName(v) + ' 판을 점검합니다');
      Promise.all([vText(v), imgBlobs(v, 16)]).then(function (t) {
        var chars = chosenChars(t[0]);
        var input = X.ai.RULES + workLine() + '\n\n=== 콘티: ' + cur.ep + '화 ' + vName(v) + ' ===\n' + t[0].slice(0, 60000) + (t[1].length ? '\n(그림콘티 이미지 ' + t[1].length + '장이 붙어 있다. 컷·시선·표정·동선을 직접 보고 판단하라)' : '') +
          (chars.length ? '\n\n=== 등장인물 점검 기준 (AI 초안 · 작가 미승인) ===\n' + chars.map(function (c) { return '- ' + c.name + ': ' + c.checks.map(function (e) { return e.t || e; }).join(' / '); }).join('\n') : '') +
          perfNear(cur.ep) + '\n\n=== 할 일 ===\n아래 항목마다 1~5점(5가 좋음)과 짧은 이유, 해당 컷 번호를 매겨라. 실제 독자 데이터가 아니라 너의 정성 추정이다. 반드시 다음 JSON 한 덩어리만 출력하라(앞뒤 설명 없이):\n{"items":[{"k":"항목 이름","score":1,"why":"이유","cuts":"컷 번호"}],"reader":"예상 독자 반응 두세 문장"}\n항목: ' + CRIT.join(', ');
        return X.ai.json(input, { images: t[1] });
      }).then(function (j) {
        if (!j || !j.items) { X.toast('점검 결과를 읽지 못했습니다. 다시 눌러 주세요', true); return; }
        C.evals = C.evals || {}; C.evals[v.vid] = { items: j.items || [], reader: j.reader || '', ts: Date.now() }; X.store.save('conti'); ev = C.evals; draw2();
      }, function (e) { X.toast(X.ai.errText(e), true); });
    }
    draw2();
    body.append(h('p', { cls: 'sx-note', text: '점수는 Claude의 정성 추정입니다. 실제 독자 반응·매출 데이터가 아닙니다. 등장인물의 말투·가치관 기준은 캐릭터 서사의 AI 초안(작가 미승인)을 씁니다.' }),
      h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px' }, h('button', { cls: 'sx-btn sm', text: '수정 전 판 점검', onclick: function () { run(va); } }), h('button', { cls: 'sx-btn pri sm', text: '수정 후 판 점검', onclick: function () { run(vb); } })),
      h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' }, bars)));
  }
  function tabChk(body) {
    var vb = vById(cur.b);
    var rs = X.refs.forUse('conti');
    var key = vb && vb.vid, done = key && (C.checks || {})[key];
    var tbl = h('table', { cls: 'sx-tbl ct-chk' }, h('tr', null, ['과거 지적 (원문)', '당시', '이 판에서', '근거'].map(function (x) { return h('th', { text: x }); })));
    rs.forEach(function (r, i) {
      var res = done && (done.items || []).filter(function (x) { return x.i === i; })[0];
      var vt = res ? ({ '해결': 'pub', '부분': 'can', '미해결': 'wip', '해당 없음': 'dis' }[res.v] || 'dis') : 'dis';
      tbl.append(h('tr', null, h('td', null, h('div', { cls: 'sx-muted', style: 'font-size:11px', text: r.kind }), (r.cells || []).join(' · ').slice(0, 300)), h('td', null, X.tag(X.REF_ST[X.refs.state(r.id).st][0], X.REF_ST[X.refs.state(r.id).st][1])), h('td', null, res ? X.tag(vt, res.v) : '—'), h('td', { text: res ? res.why : '' })));
    });
    var ccs = vb ? null : null;
    var run = h('button', { cls: 'sx-btn pri sm', text: done ? '다시 검수' : '이 판에서 해결됐는지 Claude로 검수', onclick: function () {
      if (!vb) return;
      X.toast('Claude가 과거 지적 사항 ' + rs.length + '개를 이 판과 대조합니다');
      Promise.all([vText(vb), imgBlobs(vb, 12)]).then(function (t) {
        var chars = chosenChars(t[0]);
        var input = X.ai.RULES + workLine() + '\n\n=== 콘티: ' + cur.ep + '화 ' + vName(vb) + ' ===\n' + t[0].slice(0, 60000) +
          '\n\n=== 과거에 지적한 문제 (과거 분석 자료 원문, 번호) ===\n' + rs.map(function (r, i) { return i + '. [' + r.kind + '] ' + (r.cells || []).join(' / '); }).join('\n') +
          (chars.length ? '\n\n=== 등장인물 점검 기준 (AI 초안) ===\n' + chars.map(function (c, k) { return 'C' + k + '. ' + c.name + ': ' + c.checks.map(function (e) { return e.t || e; }).join(' / '); }).join('\n') : '') +
          '\n\n=== 할 일 ===\n과거 지적마다 이 판(이 화)에서 해결됐는지 판정하라. 이 화와 관계없는 지적은 「해당 없음」. 근거는 컷 번호·대사로. 반드시 JSON 한 덩어리만:\n{"items":[{"i":0,"v":"해결|부분|미해결|해당 없음","why":"근거"}],"chars":[{"name":"인물","ok":"말투·가치관이 맞는 곳","bad":"어긋나거나 무너진 곳(컷)","fix":"제안"}]}';
        return X.ai.json(input, { images: t[1] });
      }).then(function (j) {
        if (!j || !j.items) { X.toast('검수 결과를 읽지 못했습니다. 다시 눌러 주세요', true); return; }
        C.checks = C.checks || {}; C.checks[key] = { items: j.items || [], chars: j.chars || [], ts: Date.now() }; X.store.save('conti'); draw();
      }, function (e) { X.toast(X.ai.errText(e), true); });
    } });
    body.append(h('p', { cls: 'sx-note', text: rs.length ? '과거 분석 자료의 지적 사항과 작가가 채택한 「콘티 피드백 사항」을 함께 놓고, 고른 판(수정 후)에서 실제로 해결·적용됐는지 봅니다. 판정은 AI 의견이고, 과거 자료의 상태는 작가만 바꿉니다.' : '아직 과거 지적 사항 자료가 없어요. 과거 분석 자료나 콘티 피드백을 넣으면 여기서 이 판과 대조합니다.' }),
      h('div', { style: 'margin-bottom:10px' }, run, done ? h('span', { cls: 'sx-note', style: 'margin-left:8px', text: X.when(done.ts) + ' 검수' }) : null), h('div', { cls: 'sx-scroll' }, tbl));
    if (done && (done.chars || []).length) {
      var cb = h('div', { cls: 'sx-card', style: 'margin-top:12px' }, h('div', { cls: 'sx-hd', text: '캐릭터 점검 (말투·가치관·감정 계기·무너짐) · AI 의견' }), h('div', { cls: 'sx-bd' }, done.chars.map(function (c) { return h('div', { cls: 'sx-ref' }, h('div', { cls: 'h' }, h('b', { text: c.name })), h('div', { cls: 'c' }, h('div', { text: '맞는 곳: ' + (c.ok || '') }), h('div', { text: '어긋난 곳: ' + (c.bad || '') }), h('div', { text: '제안: ' + (c.fix || '') }))); })));
      X.pickable(cb, { src: cur.ep + '화 캐릭터 점검 (AI)', kind: 'review', lane: '회의에서 담은 것' });
      body.append(cb);
    }
  }
  /* 다음 화 약속: 이 화가 건 기대 → 다음 화가 반드시 줄 보상(언제·최소 기준·안 주면 생길 일) → 앞 화 약속을 이 화가 갚았나 → 다음 화 콘티가 있으면 지키나. */
  function epText(n) {
    var d = doc(n), vs = d ? (d.vers || []).filter(function (v) { return v.len; }) : [];
    if (vs.length) {
      var v = vs[vs.length - 1];
      if (textCache[v.vid] != null) return Promise.resolve({ t: textCache[v.vid], name: n + '화 ' + (v.stage || '판') + ' (올린 판 ' + X.when(v.ts) + ')' });
      return X.store.get('cv-' + v.vid).then(function (dd) { textCache[v.vid] = (dd && dd.text) || ''; return { t: textCache[v.vid], name: n + '화 ' + (v.stage || '판') + ' (올린 판 ' + X.when(v.ts) + ')' }; });
    }
    return loadBase().then(function (b) { var t = b[String(n)] || ''; return { t: t, name: t ? n + '화 기존 글콘티' : '' }; });
  }
  function tabNext(body) {
    var vb = vById(cur.b);
    if (!vb) { body.append(h('p', { cls: 'sx-note', text: '이 화의 판이 없습니다. 「이 화 새 판 올리기」로 글콘티를 올리면 볼 수 있습니다.' })); return; }
    C.promises = C.promises || {};
    var R = C.promises[vb.vid];
    var box = h('div');
    var VT = { '갚음': 'pub', '지킴': 'pub', '일부': 'can', '미룸': 'wip', '어김': 'wip', '없음': 'dis', '해당 없음': 'dis' };
    function li(arr, f) { return h('ol', { style: 'margin:4px 0 0 18px;padding:0' }, (arr || []).map(function (x) { return h('li', { style: 'margin:4px 0' }, f(x)); })); }
    function show() {
      if (!R) { box.replaceChildren(h('p', { cls: 'sx-note', text: '아직 보지 않았습니다. 위 버튼을 누르면 Claude가 이 판과 앞뒤 화를 함께 읽습니다.' })); return; }
      var card = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: cur.ep + '화 → ' + (cur.ep + 1) + '화 약속 · AI 의견 · ' + X.when(R.ts) }), h('div', { cls: 'sx-bd' },
        h('div', { cls: 'sx-sec', text: '이 화가 독자에게 건 기대' }),
        li(R.made, function (x) { return [h('b', { text: x.what || '' }), x.strength ? ' ' : null, x.strength ? X.tag(x.strength === '강' ? 'wip' : x.strength === '중' ? 'can' : 'dis', '기대 ' + x.strength) : null, x.cut ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: x.cut }) : null]; }),
        h('div', { cls: 'sx-sec', text: '그래서 ' + (cur.ep + 1) + '화에서 반드시 줄 것' }),
        li(R.must, function (x) { return [h('b', { text: x.what || '' }), x.when ? ' ' : null, x.when ? X.tag('pub', x.when) : null,
          x.min ? h('div', { style: 'font-size:12.5px', text: '최소 이만큼: ' + x.min }) : null,
          x.why ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: '안 주면: ' + x.why }) : null,
          x.canon ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: '설정 근거: ' + x.canon }) : null]; }),
        R.avoid ? h('div', null, h('div', { cls: 'sx-sec', text: (cur.ep + 1) + '화에서 하면 안 되는 것' }), h('div', { style: 'font-size:13px;white-space:pre-wrap', text: R.avoid })) : null,
        R.last ? h('div', null, h('div', { cls: 'sx-sec', text: '끝 컷의 마지막 말·장면' }), h('div', { style: 'font-size:13px', text: R.last })) : null,
        h('div', { cls: 'sx-sec', text: '앞뒤 화 대조' }),
        R.prev ? h('div', { style: 'font-size:13px;margin:3px 0' }, X.tag(VT[R.prev.v] || 'dis', (cur.ep - 1) + '화 약속 → 이 화: ' + (R.prev.v || '')), ' ', R.prev.why || '') : null,
        R.next ? h('div', { style: 'font-size:13px;margin:3px 0' }, X.tag(VT[R.next.v] || 'dis', '이 약속 → ' + (cur.ep + 1) + '화: ' + (R.next.v || '')), ' ', R.next.why || '') : null,
        h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin-top:8px', text: '읽은 자료: ' + (R.src || []).join(' · ') + ' · AI 정성 판단, 실제 독자 반응 아님' })));
      X.pickable(card, { src: cur.ep + '화 다음 화 약속 (AI)', kind: 'review', lane: '회의에서 담은 것' });
      box.replaceChildren(card);
    }
    var btn = h('button', { cls: 'sx-btn pri sm', text: R ? '다시 보기' : '이 판의 다음 화 약속 보기', onclick: function () {
      btn.disabled = true; X.toast('Claude가 ' + cur.ep + '화와 앞뒤 화를 읽습니다');
      Promise.all([vText(vb), imgBlobs(vb, 12), cur.ep > 1 ? epText(cur.ep - 1) : Promise.resolve({ t: '', name: '' }), epText(cur.ep + 1)]).then(function (t) {
        var me = t[0], prev = t[2], next = t[3];
        var cf = X.refs.forUse('conti').filter(function (r) { return /^cf-/.test(r.id); });
        var src = [cur.ep + '화 ' + vName(vb)]; if (prev.name) src.push(prev.name + ' 끝부분'); if (next.name) src.push(next.name + ' 앞부분'); else src.push((cur.ep + 1) + '화 콘티 없음');
        var input = X.ai.RULES + workLine() +
          '\n\n=== 이번 화: ' + cur.ep + '화 ' + vName(vb) + ' ===\n' + me.slice(0, 50000) + (t[1].length ? '\n(그림 ' + t[1].length + '장이 붙어 있다. 끝 컷의 표정·시선도 직접 보라)' : '') +
          (prev.t ? '\n\n=== 앞 화: ' + prev.name + ' — 끝부분 ===\n' + prev.t.slice(-8000) : '') +
          (next.t ? '\n\n=== 다음 화: ' + next.name + ' — 앞부분 ===\n' + next.t.slice(0, 14000) : '\n\n(다음 화 ' + (cur.ep + 1) + '화 콘티는 아직 없다. 이 결과가 ' + (cur.ep + 1) + '화를 쓸 때의 점검표가 된다.)') +
          perfNear(cur.ep) +
          (cf.length ? '\n\n=== 작가가 채택한 콘티 피드백 사항 ===\n' + cf.map(function (r) { return '- ' + (r.cells || []).slice(0, 2).join(' / '); }).join('\n') : '') +
          '\n\n=== 할 일 ===\n이번 화가 독자에게 건 기대를 찾고, 이 방향이면 다음 화가 반드시 줘야 할 보상을 작가에게 알려라.\n' +
          '1) made: 이 화가 건 기대(약속). 끝 컷 후킹, 예고된 대결·복수·비밀·능력·관계 변화. 컷 번호와 대사를 원문 그대로. 기대 세기 강·중·약.\n' +
          '2) must: 다음 화에서 반드시 줄 보상. when(첫 장면·중반·끝), min(최소 이만큼은: 사건·대사 수준으로 구체적으로), why(안 주면 독자가 느낄 것), canon(이 보상이 기대는 받은 원고·확정 설정의 근거). 보상은 받은 원고에 이미 있는 인물·능력·관계·설정으로만 쓴다. 새 능력·새 설정이 필요하면 「자료에서 확인 못 함」 또는 「기존 설정과 충돌: 무엇, 근거」로 밝히고 작가의 선택으로 남긴다. 사건을 갈아엎기보다 순서·배치·끝 컷 마지막 말로 해결되는 방법을 먼저 낸다.\n' +
          '3) avoid: 다음 화에서 하면 안 되는 것(약속을 첫 장면에서 뒤집기, 회수 미루기 등).\n' +
          '4) last: 이 화 끝 컷의 마지막 말·장면이 누구 것이고 독자에게 무엇을 남기는지.\n' +
          '5) prev: 앞 화가 건 약속을 이 화가 갚았는지(갚음·일부·미룸·해당 없음) 근거 컷과 함께.\n' +
          '6) next: 다음 화 콘티를 받았다면 must를 지키는지(지킴·일부·어김), 받지 않았으면 「없음」.\n' +
          '반드시 JSON 한 덩어리만:\n{"made":[{"what":"","cut":"","strength":"강|중|약"}],"must":[{"what":"","when":"첫 장면|중반|끝","min":"","why":"","canon":""}],"avoid":"","last":"","prev":{"v":"갚음|일부|미룸|해당 없음","why":""},"next":{"v":"지킴|일부|어김|없음","why":""}}';
        return X.ai.json(input, { images: t[1] }).then(function (j) { return { j: j, src: src }; });
      }).then(function (o) {
        var j = o.j;
        if (!j || !j.must) { X.toast('결과를 읽지 못했습니다. 다시 눌러 주세요', true); return; }
        R = C.promises[vb.vid] = { made: j.made || [], must: j.must || [], avoid: j.avoid || '', last: j.last || '', prev: j.prev || null, next: j.next || null, src: o.src, ts: Date.now() };
        X.store.save('conti'); btn.textContent = '다시 보기'; show();
      }, function (e) { X.toast(X.ai.errText(e), true); }).then(function () { btn.disabled = false; });
    } });
    body.append(h('p', { cls: 'sx-note', text: '이 화가 독자에게 건 기대와, 이 방향이면 다음 화에서 반드시 줘야 할 보상(언제·최소 얼마나·안 주면 생길 일)을 Claude가 알려 줍니다. 앞 화 끝부분과 다음 화 앞부분(있으면), 「독자 반응·매출」에 넣은 실제 수치(있으면), 작가가 채택한 콘티 피드백 사항을 함께 읽습니다. 다음 화가 아직 없으면 이 결과가 다음 화를 쓸 때의 점검표가 됩니다. AI 의견이며 원고는 고치지 않습니다.' }),
      h('div', { style: 'margin-bottom:10px' }, btn), box);
    show();
  }
  function tabAi(body) {
    var va = vById(cur.a), vb = vById(cur.b);
    if (!vb) { body.append(h('p', { cls: 'sx-note', text: '판이 없습니다.' })); return; }
    var ta = '', tb = '';
    Promise.all([vText(va), vText(vb)]).then(function (t) { ta = t[0]; tb = t[1]; });
    var imgs = []; imgBlobs(vb, 16).then(function (b) { imgs = b; });
    body.append(X.aiPanel({
      key: 'conti:' + vb.vid, kind: 'conti', title: cur.ep + '화 ' + vName(vb), src: '콘티 분석 ' + cur.ep + '화', lane: '회의에서 담은 것',
      task: '《' + TITLE + '》 ' + cur.ep + '화 콘티를 분석하라. 재미·지루한 구간·설명 과다·' + HERO + '의 매력과 사이다·캐릭터 말투와 가치관·감정선·액션 가독성·표정과 시선·컷 연출·기대와 보상 시점·엔딩 후킹·다음 화 결제 동력(이 화가 건 기대와 다음 화에서 반드시 줄 보상)·시즌 전체 흐름과의 연결. 문제마다 컷 번호와 구체적인 수정안(사건·대사·컷 구성). 원고는 고치지 말고 제안만. 깊이 회의라면 앞뒤 화 글콘티도 읽어라.' + (CAP ? ' 한 화 최대 ' + CAP + '컷(작가 설정)을 넘기지 않는 수정안으로.' : '') + (va && va !== vb ? ' 수정 전 판과 비교한 평가도 함께.' : ''),
      material: function () { return (perfNear(cur.ep) ? '## 실제 성과' + perfNear(cur.ep).replace(/^\n+=== [^\n]+===/, '') + '\n\n' : '') + '## 수정 후 (' + vName(vb) + ')\n' + tb + (va && va !== vb ? '\n\n## 수정 전 (' + vName(va) + ')\n' + ta.slice(0, 20000) : ''); },
      images: function () { return imgs; }
    }));
  }
  function maxDoc() { return Object.keys((C && C.docs) || {}).reduce(function (m, k) { return Math.max(m, +C.docs[k].ep || 0); }, 0); }
  function drawRange() {
    var MX = Math.max(1, LAST, maxDoc()), R0 = C.range || [1, Math.min(10, MX)];
    var a = h('input', { cls: 'sx-input', type: 'number', min: 1, max: MX, value: R0[0], style: 'width:80px' }), b = h('input', { cls: 'sx-input', type: 'number', min: 1, max: MX, value: R0[1], style: 'width:80px' });
    var box = h('div', { style: 'margin-top:12px' });
    var go = function () {
      var x = Math.max(1, Math.min(MX, +a.value || 1)), y = Math.max(x, Math.min(MX, +b.value || x)); C.range = [x, y]; X.store.save('conti');
      if (!LAST && !maxDoc()) { box.replaceChildren(h('p', { cls: 'sx-note', text: '아직 글콘티가 없어요. 「콘티 올리기」로 글콘티를 올리면 여러 화를 한꺼번에 분석할 수 있습니다.' })); return; }
      loadBase().then(function (base) {
        var full = [], sum = [];
        for (var n = x; n <= y; n++) { full.push('### ' + n + '화\n' + (base[String(n)] || '')); if (S1.sum[n]) sum.push(n + '화: ' + S1.sum[n]); }
        var mat = (sum.length ? '## 회차 요약 (' + x + '~' + y + '화)\n' + sum.join('\n') + '\n\n' : '') + '## 글콘티 전문\n' + full.join('\n\n');
        box.replaceChildren(h('p', { cls: 'sx-note', text: x + '~' + y + '화 · 글콘티 ' + Math.round(mat.length / 1000) + '천 자. Claude에는 요약과 앞에서부터 들어갈 만큼의 전문이, 깊이 회의에는 전문 전체를 읽으라는 요청이 갑니다.' }),
          X.aiPanel({ key: 'conti:range:' + x + '-' + y, kind: 'conti', title: '글콘티 ' + x + '~' + y + '화 전체', src: '콘티 분석 ' + x + '~' + y + '화', lane: '회의에서 담은 것',
            task: '《' + TITLE + '》 웹툰 글콘티 ' + x + '~' + y + '화 전체를 분석하라. 구간 전체의 재미 곡선, 지루한 구간, ' + HERO + '의 성장·사이다 배치, 캐릭터 매력과 일관성, 복선과 회수, 엔딩 후킹 패턴, 결제 동력, 이후 전개로의 연결. 문제마다 화·컷 번호와 구체적인 수정 방향. 깊이 회의라면 해당 화 글콘티 전문을 모두 읽어라.',
            material: function () { return mat; } }));
      });
    };
    main.replaceChildren(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' }, h('b', { text: '여러 화 한꺼번에 분석' }), h('div', { cls: 'ct-vbar' }, a, h('span', { text: '화부터' }), b, h('span', { text: '화까지' }), h('button', { cls: 'sx-btn pri sm', text: '열기', onclick: go })))), box);
    go();
  }

  X.register('conti', {
    mount: function (el) { build(el); },
    show: function (o) {
      o = o || {};
      Promise.all([X.store.get('conti'), X.store.get('perf')]).then(function (r) {
        var d = r[0]; PERF = r[1];
        C = d;
        if (o.ep) return open(+o.ep, { tab: o.tab });
        if (!cur.ep) open(C.last || 1); else { drawList(); draw(); }
      });
    }
  });
  X.tile('conti', function (box) { var n = C ? Object.keys(C.docs || {}).reduce(function (s, k) { return s + (C.docs[k].vers || []).length; }, 0) : 0; box.append(h('div', { cls: 'sx-note', text: (LAST ? '기존 글콘티 ' + LAST + '화 · ' : '기존 글콘티 없음 · ') + '올린 판 ' + n + '개' })); });
})();
