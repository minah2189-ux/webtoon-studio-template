/* 독자 반응·매출 분석
   - 실제 데이터는 작가가 넣은 것만(kv/perf). 숫자를 지어내지 않는다. 데이터가 모자라면 「근거 부족」으로 둔다.
   - 앞으로 전망은 작가가 넣은 실제 데이터에서만 계산한다(최근 구간 추세 + 흩어짐으로 보수·기준·낙관 범위). 계산식과 가정을 화면에 밝힌다.
   - 전망을 저장해 두면, 나중에 들어온 실제 값과 비교해 예측 정확도를 보여 준다.
   - AI 의견은 세 AI가 같은 데이터를 각자 분석하고 서로 비평한다(STUDIO.aiPanel). */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h, S1 = (X.data && X.data.s1) || { sum: {}, ev: [] }; S1.sum = S1.sum || {}; S1.ev = S1.ev || [];
  var WK = window.WORK || {}, LAST = +WK.last || 0, TITLE = WK.title || '이 작품';
  document.head.append(h('style', { text: [
    '.sl-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}',
    '.sl-kpi{padding:12px 14px}.sl-kpi small{display:block;color:var(--mut);font-size:12px}.sl-kpi b{display:block;font-size:22px;margin:4px 0}.sl-kpi span{font-size:12px;color:var(--mut)}',
    '.sl-fig svg{width:100%;height:300px;display:block}',
    '.sl-tbl input{width:88px;font:inherit;font-size:12.5px;border:1px solid var(--line2);border-radius:6px;padding:3px 5px;background:var(--panel);color:var(--ink)}',
    '.sl-tbl td,.sl-tbl th{white-space:nowrap}', '.sl-tbl tr.sl-hit td{background:color-mix(in srgb,#8c80d0 18%,transparent)}',
    '.sl-lg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink2);margin-top:6px}',
    '@media (max-width:900px){.sl-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}'
  ].join('\n') }));
  var MET = [['views', '조회수'], ['paid', '유료 결제(건)'], ['revenue', '매출(원)'], ['likes', '좋아요'], ['comments', '댓글'], ['rating', '별점']];
  var ALIAS = { views: /조회|view/i, paid: /결제|구매|유료|paid/i, revenue: /매출|수익|revenue|원/i, likes: /좋아요|like|하트/i, comments: /댓글|comment/i, rating: /별점|평점|rating/i, date: /날짜|일자|기준|date/i, ep: /^\s*(화|회차|에피소드|ep|episode|no)\s*$/i };
  var CT = null;
  /* 콘티 분석(kv/conti)에서 이 화의 가장 최근 AI 점검·컷 분석 총평을 찾는다. 모두 AI 추정 */
  function contiEval(n) {
    if (!CT) return null;
    var d = (CT.docs || {})['ep' + n];
    var vids = ['base' + n].concat(d && d.vers ? d.vers.map(function (v) { return v.vid; }) : []);
    var best = null;
    vids.forEach(function (id) {
      var e = (CT.evals || {})[id]; if (e && (!best || e.ts > best.ts)) best = { ts: e.ts, vid: id, items: e.items || [], reader: e.reader || '', cut: best && best.cut };
      var c = (CT.cuts || {})[id]; if (c && c.sum && (!best || !best.cut || c.sum.ts > best.cut.ts)) { best = best || { ts: c.sum.ts, vid: id, items: [], reader: '' }; best.cut = c.sum; }
    });
    if (best && best.items.length) best.avg = best.items.reduce(function (a, x) { return a + (+x.score || 0); }, 0) / best.items.length;
    return best;
  }
  function evalLine(n) {
    var e = contiEval(n); if (!e) return '';
    return (e.items.length ? '평균 ' + e.avg.toFixed(1) + '/5 · 낮은 항목: ' + (e.items.filter(function (x) { return (+x.score || 0) <= 2; }).map(function (x) { return x.k + ' ' + x.score; }).join(', ') || '없음') : '') + (e.reader ? ' · 예상 반응: ' + e.reader : '') + (e.cut ? ' · 컷 분석 총평: ' + e.cut.overall : '');
  }
  var P = null, met = 'views', tab = 'data', root, body;
  function num(v) { if (v == null || v === '') return null; var n = +String(v).replace(/[,\s원건회]/g, ''); return isFinite(n) ? n : null; }
  function rows() { P.rows = P.rows || {}; return P.rows; }
  function series(m) { var r = rows(); return Object.keys(r).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return [n, num(r[n][m])]; }).filter(function (x) { return x[1] != null; }); }
  function fmt(v) { if (v == null) return '—'; var a = Math.abs(v); return a >= 1e8 ? (v / 1e8).toFixed(1) + '억' : a >= 1e4 ? (v / 1e4).toFixed(1) + '만' : String(Math.round(v * 10) / 10); }
  function maxEp() { return Math.max.apply(null, [0].concat(Object.keys(rows()).map(Number))); }
  function touch(why) { P.hist = (P.hist || []).concat([{ ts: Date.now(), who: '작가', what: why }]).slice(-300); X.store.save('perf'); }

  /* ---------- 전망 (실제 데이터에서만) ---------- */
  function forecast(m, k) {
    var s = series(m).filter(function (x) { return x[1] > 0; });
    if (s.length < 8) return { ok: false, why: '실제 데이터가 ' + s.length + '화뿐이라 전망을 내지 않습니다(8화 이상 필요)' };
    var tail = s.slice(-Math.min(20, s.length));
    var xs = tail.map(function (x) { return x[0]; }), ys = tail.map(function (x) { return Math.log(x[1]); });
    var n = xs.length, mx = xs.reduce(function (a, b) { return a + b; }) / n, my = ys.reduce(function (a, b) { return a + b; }) / n;
    var sxy = 0, sxx = 0; for (var i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); }
    var b = sxx ? sxy / sxx : 0, a = my - b * mx;
    var res = 0; for (i = 0; i < n; i++) res += Math.pow(ys[i] - (a + b * xs[i]), 2);
    var sd = Math.sqrt(res / Math.max(1, n - 2));
    var last = s[s.length - 1][0], out = [];
    var st = last + 1;
    for (var e = st; e < st + (k || 20); e++) { var c = a + b * e; out.push({ ep: e, lo: Math.exp(c - sd), mid: Math.exp(c), hi: Math.exp(c + sd) }); }
    return { ok: true, basis: tail[0][0] + '~' + tail[tail.length - 1][0] + '화 실제 ' + m, slope: b, sd: sd, n: n, pts: out,
      how: '최근 ' + n + '화(' + tail[0][0] + '~' + tail[tail.length - 1][0] + '화) 실제 값에 지수 추세선을 맞추고, 실제 값이 추세선에서 흩어진 정도(로그 표준편차 ' + sd.toFixed(3) + ')만큼 아래·위를 보수·낙관으로 잡았습니다. 화당 변화율 ' + ((Math.exp(b) - 1) * 100).toFixed(2) + '%. 휴재·프로모션·유료 전환 같은 바깥 요인은 반영하지 않습니다.' };
  }

  /* ---------- 화면 ---------- */
  function build(el) {
    root = el; body = h('div');
    var seg = h('div', { cls: 'sx-seg' });
    [['data', '실제 데이터'], ['fc', '앞으로 전망'], ['acc', '예측 정확도'], ['ai', 'AI별 의견·상호 비평'], ['idea', '아이디어 반응 검토']].forEach(function (t) { seg.append(h('button', { 'data-t': t[0], text: t[1], onclick: function () { tab = t[0]; draw(); } })); });
    root._seg = seg;
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '독자 반응·매출' }), h('span', { cls: 'sx-sub', text: '실제 데이터와 AI 추정을 섞지 않습니다' }), h('span', { style: 'flex:1' }),
      h('button', { cls: 'sx-btn', text: '표 붙여 넣기', onclick: pasteDlg }), h('button', { cls: 'sx-btn pri', text: '데이터 넣기', onclick: function () { tab = 'data'; draw(); setTimeout(function () { var i = root.querySelector('.sl-tbl input'); if (i) i.focus(); }, 50); } })),
      seg, h('div', { style: 'height:12px' }), body);
  }
  function kpis() {
    var s = series('views'), p = series('paid'), r = series('revenue');
    var trend = function (q) { if (q.length < 10) return null; var a = q.slice(-5), b = q.slice(-10, -5); var av = function (x) { return x.reduce(function (t, y) { return t + y[1]; }, 0) / x.length; }; return (av(a) / av(b) - 1) * 100; };
    var t = trend(s), fc = forecast(met, 20);
    return h('div', { cls: 'sl-kpis' },
      h('div', { cls: 'sx-card sl-kpi' }, h('small', { text: '실제 데이터가 있는 회차' }), h('b', { text: Object.keys(rows()).length ? Object.keys(rows()).length + '화' : '없음' }), h('span', { text: Object.keys(rows()).length ? '작가가 넣은 값만' : '회차별로 넣거나 표를 붙여 넣으세요' })),
      h('div', { cls: 'sx-card sl-kpi' }, h('small', { text: '실제 매출 합계' }), h('b', { text: r.length ? fmt(r.reduce(function (a, x) { return a + x[1]; }, 0)) + '원' : '—' }), h('span', { text: r.length ? r.length + '화 기준' : '실제 데이터 필요' })),
      h('div', { cls: 'sx-card sl-kpi' }, h('small', { text: '최근 5화 조회 추세 (앞 5화 대비)' }), h('b', { text: t == null ? '—' : (t > 0 ? '+' : '') + t.toFixed(1) + '%' }), h('span', { text: t == null ? '조회수 10화 이상 필요' : '실제 값으로 계산' })),
      h('div', { cls: 'sx-card sl-kpi' }, h('small', { text: '다음 20화 전망 (' + (MET.filter(function (x) { return x[0] === met; })[0] || [0, ''])[1] + ')' }), h('b', { text: fc.ok ? fmt(fc.pts[0].lo) + '~' + fmt(fc.pts[0].hi) : '근거 부족' }), h('span', { text: fc.ok ? fc.pts[0].ep + '화 기준 보수~낙관 · 추정' : fc.why })));
  }
  function chart(m, withFc) {
    var s = series(m), fc = withFc ? forecast(m, 20) : { ok: false };
    var W = 900, H = 300, L = 56, R = 16, T = 16, B = 30;
    var maxEp = Math.max(2, LAST, s.length ? s[s.length - 1][0] : 0, fc.ok ? fc.pts[fc.pts.length - 1].ep : 0), minEp = 1;
    var vals = s.map(function (x) { return x[1]; }).concat(fc.ok ? fc.pts.map(function (p) { return p.hi; }) : []);
    var vmax = vals.length ? Math.max.apply(null, vals) * 1.08 : 1;
    var xp = function (e) { return L + (W - L - R) * (e - minEp) / (maxEp - minEp); }, yp = function (v) { return T + (H - T - B) * (1 - v / vmax); };
    var o = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="회차별 ' + m + '">';
    for (var g = 0; g <= 4; g++) { var v = vmax * g / 4; o += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yp(v) + '" y2="' + yp(v) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (yp(v) + 4) + '" text-anchor="end" font-size="11" fill="var(--mut)">' + fmt(v) + '</text>'; }
    var stp = maxEp > 200 ? 50 : maxEp > 100 ? 20 : maxEp > 20 ? 10 : maxEp > 10 ? 5 : 1;
    for (var e = stp; e <= maxEp; e += stp) o += '<text x="' + xp(e) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="var(--mut)">' + e + '화</text>';
    (S1.ev || []).forEach(function (ev, i) { var r = /(\d+)/.exec(ev[0]); if (r && i) o += '<line x1="' + xp(+r[1]) + '" x2="' + xp(+r[1]) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--line)" stroke-dasharray="2 4"/>'; });
    (P.events || []).forEach(function (ev) { if (!ev.ep) return; o += '<line x1="' + xp(ev.ep) + '" x2="' + xp(ev.ep) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#c9a75e" stroke-width="1.5"/><text x="' + (xp(ev.ep) + 3) + '" y="' + (T + 11) + '" font-size="11" fill="#a8863e">' + X.esc(ev.type) + '</text>'; });
    if (fc.ok) {
      o += '<path d="M' + fc.pts.map(function (p) { return xp(p.ep) + ' ' + yp(p.hi); }).join(' L') + ' L' + fc.pts.slice().reverse().map(function (p) { return xp(p.ep) + ' ' + yp(p.lo); }).join(' L') + 'Z" fill="#8c80d0" opacity=".18"/>';
      o += '<path d="M' + fc.pts.map(function (p) { return xp(p.ep) + ' ' + yp(p.mid); }).join(' L') + '" fill="none" stroke="#8c80d0" stroke-width="2" stroke-dasharray="6 5"/>';
      o += '<text x="' + xp(fc.pts[0].ep) + '" y="' + (T + 26) + '" font-size="11" fill="#6b5fc7">추정 →</text>';
    }
    if (s.length) {
      o += '<path d="M' + s.map(function (x) { return xp(x[0]) + ' ' + yp(x[1]); }).join(' L') + '" fill="none" stroke="#3a3f7a" stroke-width="2.2"/>';
      s.forEach(function (x) { o += '<circle cx="' + xp(x[0]) + '" cy="' + yp(x[1]) + '" r="2.6" fill="#3a3f7a"><title>' + x[0] + '화 ' + fmt(x[1]) + '</title></circle>'; });
    } else o += '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" font-size="14" fill="var(--mut)">아직 실제 데이터가 없습니다</text>';
    return h('div', { cls: 'sl-fig', html: o + '</svg>' });
  }
  function metSel() { var s = h('select', { cls: 'sx-sel', onchange: function () { met = s.value; draw(); } }, MET.map(function (m) { return h('option', { value: m[0], text: m[1] }); })); s.value = met; return s; }
  function draw() {
    if (!P) return;   // 자료를 아직 읽는 중
    root._seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === tab); });
    body.replaceChildren(kpis());
    ({ data: tData, fc: tFc, acc: tAcc, ai: tAi, idea: tIdea })[tab]();
  }
  function tData() {
    if (!Object.keys(rows()).length) body.append(h('div', { cls: 'sx-card', style: 'margin-bottom:14px' }, h('div', { cls: 'sx-bd', style: 'font-size:13.5px;line-height:1.75' },
      h('b', { text: '매출·조회 자료를 올리면 여기서 봐요' }),
      h('div', { cls: 'sx-muted', text: '어떻게 넣는지: 위 「표 붙여 넣기」에 엑셀·구글 시트 표(첫 줄 = 화, 조회수, 결제, 매출, 좋아요, 댓글, 별점, 날짜)를 복사해 붙여 넣거나, 아래 표에 회차별로 직접 적으세요. 넣은 값만 쓰고, AI가 숫자를 지어내지 않습니다.' }))));
    body.append(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, h('span', { text: '회차별 실제 값 ' }), metSel()), h('div', { cls: 'sx-bd' }, chart(met, false),
      h('div', { cls: 'sl-lg' }, h('span', { text: '━ 실제 (작가가 넣은 값)' }), h('span', { style: 'color:#a8863e', text: '│ 휴재·프로모션·유료 전환 등 바깥 요인' }), h('span', { text: '┊ 구간 경계' })))));
    var t = h('table', { cls: 'sx-tbl sl-tbl' }, h('tr', null, h('th', { text: '화' }), MET.map(function (m) { return h('th', { text: m[1] }); }), h('th', { text: '기준일' }), h('th', { text: '출처' }), h('th', { text: '콘티 점검 (AI 추정)' })));
    for (var n = 1, N = Math.max(LAST, maxEp()) || 10; n <= N; n++) (function (n) {
      var r = rows()[n] || {};
      var cell = function (k, w) { var i = h('input', { value: r[k] == null ? '' : r[k], style: w ? 'width:' + w + 'px' : '', 'aria-label': n + '화 ' + k }); i.addEventListener('change', function () { var rr = rows()[n] = rows()[n] || {}; var v = i.value.trim(); if (v === '') delete rr[k]; else rr[k] = /date|src/.test(k) ? v : (num(v) == null ? v : num(v)); if (!Object.keys(rr).length) delete rows()[n]; touch(n + '화 ' + k); }); return h('td', null, i); };
      t.append(h('tr', null, h('td', { text: n + '화' }), MET.map(function (m) { return cell(m[0]); }), cell('date', 100), cell('src', 140),
        h('td', null, (function () { var e = contiEval(n); return h('button', { cls: 'sx-btn sm gh', title: e ? evalLine(n) : '', text: e ? (e.items.length ? '평균 ' + e.avg.toFixed(1) + '/5' : '컷 총평') + ' · 보기' : '콘티 열기', onclick: function () { X.go('conti', { ep: n, tab: e && e.items.length ? 'score' : e ? 'cut' : 'view' }); } }); })())));
    })(n);
    var ev = h('div');
    (P.events || []).forEach(function (e, i) { ev.append(h('div', { cls: 'sx-li' }, h('div', null, h('div', { cls: 't', text: (e.ep ? e.ep + '화 · ' : '') + e.type + (e.date ? ' · ' + e.date : '') }), h('div', { cls: 's', text: e.note || '' })), h('button', { cls: 'sx-btn sm gh', text: '빼기', onclick: function () { P.events.splice(i, 1); touch('바깥 요인 빼기'); draw(); } }))); });
    var eEp = h('input', { cls: 'sx-input', type: 'number', placeholder: '화', style: 'width:70px' }), eTy = h('select', { cls: 'sx-sel' }, ['휴재', '프로모션', '유료 전환', '플랫폼 노출', '외부 화제', '기타'].map(function (x) { return h('option', { value: x, text: x }); })), eDt = h('input', { cls: 'sx-input', placeholder: '날짜', style: 'width:110px' }), eNo = h('input', { cls: 'sx-input', placeholder: '설명', style: 'width:220px' });
    body.append(h('div', { cls: 'sx-grid2', style: 'margin-top:14px;align-items:start' },
      h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '회차별 입력 (바꾸면 바로 저장 · 기록에 남음)' }), h('div', { cls: 'sx-bd' }, h('p', { cls: 'sx-note', text: '연재 플랫폼의 작가 페이지·정산서 등 실제 자료의 값만 넣으세요. 빈칸은 「데이터 없음」으로 둡니다. 표에 없는 화는 「표 붙여 넣기」로 넣으면 늘어납니다.' }), h('div', { cls: 'sx-scroll', style: 'max-height:60vh' }, t))),
      h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '고려할 바깥 요인' }), h('div', { cls: 'sx-bd' }, ev, h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px' }, eEp, eTy, eDt, eNo, h('button', { cls: 'sx-btn sm', text: '더하기', onclick: function () { P.events = (P.events || []).concat([{ ep: +eEp.value || 0, type: eTy.value, date: eDt.value.trim(), note: eNo.value.trim(), ts: Date.now() }]); touch('바깥 요인 더하기'); draw(); } }))))));
  }
  function pasteDlg() {
    var ta = h('textarea', { cls: 'sx-input', rows: 10, style: 'width:100%', placeholder: '첫 줄은 제목 줄 (예: 화, 조회수, 결제, 매출, 좋아요, 댓글, 별점, 날짜)\n엑셀·구글 시트에서 복사해 붙여 넣으면 됩니다(탭·쉼표 모두)' });
    var src = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '출처 (예: 플랫폼 작가 페이지, 확인한 날짜)' });
    var msg = h('div', { cls: 'sx-note' });
    X.dlg('표 붙여 넣기', [ta, h('div', { cls: 'sx-sec', text: '출처' }), src, msg], [['취소'], ['넣기', function () {
      var lines = ta.value.trim().split(/\r?\n/).filter(Boolean); if (lines.length < 2) { msg.textContent = '제목 줄과 값 줄이 필요합니다'; return false; }
      var sp = lines[0].indexOf('\t') >= 0 ? '\t' : ',';
      var hd = lines[0].split(sp).map(function (x) { return x.trim(); });
      var map = hd.map(function (c) { for (var k in ALIAS) if (ALIAS[k].test(c)) return k; return null; });
      if (map.indexOf('ep') < 0) map[0] = 'ep';
      var n = 0;
      lines.slice(1).forEach(function (l) {
        var cs = l.split(sp), r = {}, ep = 0;
        cs.forEach(function (c, i) { var k = map[i]; if (!k) return; if (k === 'ep') ep = parseInt(c, 10); else if (k === 'date') r.date = c.trim(); else if (num(c) != null) r[k] = num(c); });
        if (!ep) return; if (src.value.trim()) r.src = src.value.trim();
        rows()[ep] = Object.assign(rows()[ep] || {}, r); n++;
      });
      touch('표 붙여 넣기 ' + n + '줄'); draw(); X.toast(n + '화 값을 넣었습니다 · 알아본 열: ' + map.filter(Boolean).join(', '));
    }, 1]]);
  }
  function tFc() {
    var fc = forecast(met, 20);
    var box = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd' }, h('span', { text: '실제 → 앞으로 전망 ' }), metSel()), h('div', { cls: 'sx-bd' }, chart(met, true),
      h('div', { cls: 'sl-lg' }, h('span', { text: '━ 실제' }), h('span', { style: 'color:#6b5fc7', text: '┅ 기준 추정' }), h('span', { style: 'color:#6b5fc7', text: '▆ 보수~낙관 범위 (추정)' }))));
    body.append(box);
    if (!fc.ok) { body.append(h('div', { cls: 'sx-card', style: 'margin-top:12px' }, h('div', { cls: 'sx-bd' }, h('b', { text: '근거 부족' }), h('p', { text: fc.why + '. 「실제 데이터」에서 값을 넣으면 그 값으로만 계산합니다. AI가 숫자를 짐작해 채우지 않습니다.' })))); return; }
    var t = h('table', { cls: 'sx-tbl' }, h('tr', null, ['화', '보수 (추정)', '기준 (추정)', '낙관 (추정)'].map(function (x) { return h('th', { text: x }); })));
    fc.pts.forEach(function (p, i) { if (i % 2 === 0 || i === fc.pts.length - 1) t.append(h('tr', null, h('td', { text: p.ep + '화' }), h('td', { text: fmt(p.lo) }), h('td', { text: fmt(p.mid) }), h('td', { text: fmt(p.hi) }))); });
    body.append(h('div', { cls: 'sx-grid2', style: 'margin-top:12px;align-items:start' },
      h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '전망 값 · 모두 추정' }), h('div', { cls: 'sx-bd' }, t)),
      h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '어떻게 계산했나' }), h('div', { cls: 'sx-bd' }, h('p', { text: fc.how }),
        h('button', { cls: 'sx-btn pri sm', text: '이 전망 저장 (나중에 실제와 비교)', onclick: function () { P.fc = (P.fc || []).concat([{ id: X.rid('f'), ts: Date.now(), met: met, basis: fc.basis, how: fc.how, pts: fc.pts }]); touch('전망 저장'); X.toast('저장했습니다 · 「예측 정확도」에서 실제 값과 비교합니다'); } })))));
  }
  function tAcc() {
    var fs = (P.fc || []).slice().reverse();
    if (!fs.length) { body.append(h('p', { cls: 'sx-note', text: '저장한 전망이 없습니다. 「앞으로 전망」에서 저장해 두면, 그 회차의 실제 값이 들어올 때 오차를 계산합니다.' })); return; }
    fs.forEach(function (f) {
      var hit = f.pts.map(function (p) { var a = num((rows()[p.ep] || {})[f.met]); return a == null ? null : { ep: p.ep, a: a, p: p, inR: a >= p.lo && a <= p.hi, err: Math.abs(a - p.mid) / a }; }).filter(Boolean);
      var mape = hit.length ? hit.reduce(function (s, x) { return s + x.err; }, 0) / hit.length * 100 : null;
      body.append(h('div', { cls: 'sx-card', style: 'margin-bottom:10px' }, h('div', { cls: 'sx-hd', text: X.when(f.ts) + ' 저장 · ' + ((MET.filter(function (m) { return m[0] === f.met; })[0] || [0, f.met])[1]) + ' · 근거 ' + f.basis }),
        h('div', { cls: 'sx-bd' }, hit.length ? h('p', null, '실제 값이 들어온 ' + hit.length + '화 · 범위 안 ' + hit.filter(function (x) { return x.inR; }).length + '화 · 평균 오차 ' + mape.toFixed(1) + '%') : h('p', { cls: 'sx-note', text: '아직 이 전망의 회차(' + f.pts[0].ep + '~' + f.pts[f.pts.length - 1].ep + '화)에 실제 값이 없습니다.' }),
          hit.length ? h('table', { cls: 'sx-tbl' }, h('tr', null, ['화', '실제', '기준 추정', '범위', '오차'].map(function (x) { return h('th', { text: x }); })), hit.map(function (x) { return h('tr', null, h('td', { text: x.ep + '화' }), h('td', { text: fmt(x.a) }), h('td', { text: fmt(x.p.mid) }), h('td', null, x.inR ? X.tag('pub', '안') : X.tag('wip', '밖')), h('td', { text: (x.err * 100).toFixed(1) + '%' })); })) : null)));
    });
  }
  function material() {
    var r = rows(), ks = Object.keys(r).map(Number).sort(function (a, b) { return a - b; });
    var csv = ['화,' + MET.map(function (m) { return m[1]; }).join(',') + ',기준일,출처'].concat(ks.map(function (n) { return n + ',' + MET.map(function (m) { return r[n][m[0]] == null ? '' : r[n][m[0]]; }).join(',') + ',' + (r[n].date || '') + ',' + (r[n].src || ''); })).join('\n');
    var ev = (P.events || []).map(function (e) { return '- ' + (e.ep ? e.ep + '화 ' : '') + e.type + ' ' + (e.date || '') + ' ' + (e.note || ''); }).join('\n');
    var arcs = (S1.ev || []).map(function (e) { return '- ' + e[0] + ' ' + e[1] + ': ' + e[2]; }).join('\n');
    var refsT = X.refs.forUse('sales').map(function (x) { return '- [' + x.kind + '] ' + x.cells.join(' / '); }).join('\n');
    var sums = ks.length ? ks.filter(function (n) { return S1.sum[n]; }).map(function (n) { return n + '화: ' + S1.sum[n]; }).join('\n') : '';
    var evs = []; for (var q = 1, qn = Math.max(LAST, maxEp()); q <= qn; q++) { var el = evalLine(q); if (el) evs.push(q + '화: ' + el); }
    return '## 작품\n《' + TITLE + '》\n\n## 실제 데이터 (작가 입력, ' + ks.length + '화)\n' + (ks.length ? csv : '(없음 — 숫자를 짐작하지 말 것)') + '\n\n## 바깥 요인\n' + (ev || '(없음)') + (arcs ? '\n\n## 구간 구조\n' + arcs : '') + '\n\n## 과거 분석 (엔딩 후킹·독자가 아는 것)\n' + refsT.slice(0, 12000) + (sums ? '\n\n## 데이터가 있는 회차의 요약\n' + sums.slice(0, 20000) : '') + (evs.length ? '\n\n## 콘티 점검 결과 (AI 정성 추정 · 실제 데이터 아님. 실제 수치와 나란히 보고 어느 연출이 수치와 함께 움직였는지 가설로만 말할 것)\n' + evs.join('\n').slice(0, 30000) : '');
  }
  function tAi() {
    body.append(X.aiPanel({ key: 'sales', kind: 'sales', title: '독자 반응·매출 (실제 데이터)', src: '독자 반응·매출 분석', lane: '회의에서 담은 것',
      task: '《' + TITLE + '》의 실제 데이터(있는 만큼)와 회차 구조, 콘티 점검 결과(AI 추정)를 함께 보고 분석하라. 1) 조회·결제·반응이 오르내린 회차와 그때의 이야기(사건·보상·엔딩 후킹) 2) 이탈·결제를 움직인 것으로 보이는 요인(상관이지 인과가 아님을 구분) 3) 앞으로의 회차에서 살릴 것과 피할 것 4) 앞으로의 흥행 전망을 높일 구체적인 회차 설계 제안. 실제 데이터에 없는 숫자는 지어내지 말고, 데이터가 없으면 「근거 부족」이라고 쓴다.',
      material: material }));
  }
  function tIdea() {
    X.board.ready().then(function (ok) {
      if (!ok) return;
      var ns = Object.keys(window.SB.notes).map(function (k) { return window.SB.notes[k]; }).filter(function (n) { return !n.del && (n.st === 'can' || n.st === 'wip'); }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 30);
      body.append(h('p', { cls: 'sx-note', text: '설계판에서 「활용 후보」·「작업 중」인 아이디어입니다. 예상 독자 반응은 AI 정성 추정이며, 실제 데이터가 있으면 그것을 근거로 씁니다.' }));
      if (!ns.length) body.append(h('p', { cls: 'sx-note', text: '아직 활용 후보·작업 중 카드가 없습니다.' }));
      ns.forEach(function (n) {
        var out = h('div');
        body.append(h('div', { cls: 'sx-card', style: 'margin-bottom:10px' }, h('div', { cls: 'sx-hd' }, h('span', null, X.tag(n.st), ' ', n.title || ''), h('button', { cls: 'sx-more', text: '예상 반응 보기 (Claude)', onclick: function () {
          out.replaceChildren(h('div', { cls: 'sx-note', text: 'Claude가 보는 중…' }));
          X.ai.claude(X.ai.RULES + '\n\n=== 작품 ===\n《' + TITLE + '》' + '\n\n=== 아이디어 ===\n' + n.title + '\n' + n.text + '\n\n' + material().slice(0, 30000) + '\n\n=== 할 일 ===\n이 아이디어가 실제로 연재되면 독자가 어떻게 반응할지 정성 추정하라: 기대감, 보상 쾌감, 이탈 위험, 댓글 반응 예상, 결제 동력. 실제 데이터에 근거한 부분과 추측을 구분하고 숫자를 지어내지 않는다. 더 반응이 좋아질 수정안 하나. 끝에 「AI 정성 추정 · 실제 데이터 아님」.', { onText: function (x) { X.md(out, x.text); } })
            .then(function (t) { X.md(out, t); X.pickable(out, { src: '예상 반응 · 「' + (n.title || '').slice(0, 30) + '」 (AI 추정)', kind: 'review', lane: '회의에서 담은 것' }); }, function (e) { out.textContent = X.ai.errText(e); });
        } })), h('div', { cls: 'sx-bd' }, h('div', { cls: 'sx-note', text: (n.text || '').slice(0, 200) }), out)));
      });
    });
  }
  X.register('sales', {
    mount: function (el) { build(el); },
    show: function (o) {
      o = o || {};
      if (o.tab) tab = o.tab;
      Promise.all([X.store.get('perf'), X.store.get('conti')]).then(function (r) {
        P = r[0]; CT = r[1]; if (!series('views').length && series('revenue').length) met = 'revenue'; draw();
        if (o.ep) setTimeout(function () { var i = root.querySelector('.sl-tbl input[aria-label="' + o.ep + '화 views"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); i.closest('tr').classList.add('sl-hit'); } }, 60);
      });
    }
  });
})();
