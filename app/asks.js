/* 작가 질문함 · 미해결 쟁점
   작가만 정할 수 있는 설정 충돌·창작 문제를 모아 두는 곳. 질문은 두 가지로 들어온다.
   - 「AI에게 질문 뽑기」: Claude가 작가의 글콘티(conti/글콘티.json)와 인물 분석(chars/인물분석.json)을 읽고 뽑는다.
   - 「질문 직접 적기」: 작가가 떠오른 질문을 적는다. 인물 분석 초안의 open_questions·conflicts·relmap.questions 도 자동으로 모인다.
   분류(세계관·캐릭터·스킬·스토리·제작 관리). 사실 확인은 AI가 원문 대조로 답과 근거를 남기고 작가가 OK,
   설정 충돌은 자료를 나란히, 창작 문제는 AI 제안과 토론. 작가 답은 확정 없이 생각만 적어 둘 수 있고, 해결된 질문도 지우지 않는다.
   - 기록: kv/asks {q:[질문], a:{id:{st, memo, pick, n, talk:[], links:[], hist:[], ts}}, log:[]}
   - 답을 적어도 원고·확정 설정 문서는 바뀌지 않는다. 「확정」은 작가가 누른 것만, 기록으로 남는다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  document.head.append(h('style', { text: [
    '.ak-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0 12px}',
    '.ak-cats{display:flex;gap:4px;flex-wrap:wrap}.ak-cats button{font:inherit;font-size:13px;border:1px solid var(--line2);background:var(--panel);color:var(--ink);border-radius:999px;padding:5px 13px;cursor:pointer}',
    '.ak-cats button.on{background:var(--acc);border-color:var(--acc);color:#fff}.ak-cats button i{font-style:normal;opacity:.75;margin-left:4px;font-size:11.5px}',
    '.ak-lay{display:grid;grid-template-columns:minmax(240px,330px) minmax(0,1fr);gap:14px;align-items:start}',
    '.ak-list{border:1px solid var(--line);border-radius:14px;background:var(--panel);overflow:auto;max-height:calc(100vh - 170px);position:sticky;top:78px}',
    '.ak-list button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;font:inherit;padding:10px 12px;cursor:pointer}',
    '.ak-list button:hover{background:var(--soft)}.ak-list button.on{background:color-mix(in srgb,var(--acc) 14%,transparent);box-shadow:inset 3px 0 0 var(--acc)}',
    '.ak-list b{display:block;font-size:13.5px;line-height:1.45}.ak-list small{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11.5px;color:var(--mut);margin-top:3px}',
    '.ak-list .gh{padding:8px 12px;font-size:11.5px;font-weight:800;color:var(--mut);background:var(--soft);border-bottom:1px solid var(--line)}',
    '.ak-d h2{font-size:19px;margin:0 0 4px}.ak-meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--mut);margin-bottom:10px}',
    '.ak-srcs{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin:10px 0}',
    '.ak-src{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--panel)}',
    '.ak-src .lb{font-size:11.5px;font-weight:800;color:var(--acc);letter-spacing:.02em}.ak-src .q{font-size:13.5px;line-height:1.65;margin:6px 0;white-space:pre-wrap}',
    '.ak-src .wh{font-size:11.5px;color:var(--mut);line-height:1.5}.ak-src code{font-size:10.8px;word-break:break-all;background:var(--soft);padding:1px 5px;border-radius:5px}',
    '.ak-box{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;background:var(--panel)}',
    '.ak-box .hd{font-size:12px;font-weight:800;margin-bottom:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}',
    '.ak-ai{background:color-mix(in srgb,#8c80d0 9%,var(--panel))}.ak-ok{background:color-mix(in srgb,#3d9a6a 9%,var(--panel))}',
    '.ak-ok ul,.ak-box ul{margin:4px 0;padding-left:18px;font-size:13px;line-height:1.65}',
    '.ak-opts{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}',
    '.ak-opts button{font:inherit;font-size:12.8px;border:1px solid var(--line2);background:var(--panel);color:var(--ink);border-radius:999px;padding:5px 12px;cursor:pointer}',
    '.ak-opts button.on{background:var(--acc);border-color:var(--acc);color:#fff}',
    '.ak-d textarea{width:100%;min-height:84px;font:inherit;font-size:13.5px;border:1px solid var(--line2);border-radius:10px;padding:9px 11px;background:var(--panel);color:var(--ink);resize:vertical}',
    '.ak-acts{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}',
    '.ak-talk .m{border-left:3px solid var(--line2);padding:4px 10px;margin:8px 0;font-size:13.2px;line-height:1.7}',
    '.ak-talk .m.me{border-color:#c9a75e}.ak-talk .m.ai{border-color:#8c80d0}.ak-talk .who{font-size:11.5px;font-weight:800;color:var(--mut)}',
    '.ak-hist div{font-size:12px;color:var(--mut);margin:3px 0}',
    '.ak-links{display:flex;gap:6px;flex-wrap:wrap}',
    '.ak-list button.ak-fold{display:flex;justify-content:space-between;align-items:center;padding:8px 12px}.ak-list button.ak-fold b{font-size:13px}.ak-list button.ak-fold small{margin:0}.ak-list button.ak-fold.on{background:var(--soft);box-shadow:none}',
    '.ak-list button.ak-drawer-in{background:var(--soft);border-top:1px dashed var(--line2)}.ak-drawer-in b{font-size:12.8px!important;color:var(--mut)}',
    '.ak-drawer{display:flex;gap:6px;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid var(--line);background:var(--soft)}.ak-list .ak-drawer button{width:auto;display:inline-flex;border:1px solid var(--line2);padding:4px 10px}',
    '@media (max-width:860px){.ak-lay{grid-template-columns:1fr}.ak-list{position:static;max-height:300px}}'
  ].join('\n') }));

  var CATS = ['세계관', '캐릭터', '스킬', '스토리', '제작 관리'];
  var ST = { open: ['wip', '미해결'], memo: ['can', '생각 메모'], later: ['dis', '나중에 결정'], ai: ['pub', 'AI 원문 대조 · OK 대기'], fix: ['fix', '확정 (작가)'] };
  var KIND = { fact: '사실 오류 · AI가 원문 대조', conflict: '설정 충돌 · 자료 나란히', creative: '창작 문제 · AI 제안과 토론', prod: '제작 관리' };

  var W = window.WORK || {}, HERO = W.hero || '주인공', ORIG = W.origin !== false, LAST = W.last || 0;
  // 저장된 질문(AI가 뽑은 것 + 작가가 적은 것). 목록에서 뺀 것(del)은 기록만 남는다
  function topQs() { return ((A && A.q) || []).filter(function (q) { return q && !q.del; }); }

  function hash(s) { var x = 5381; for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); }
  function qid(ch, t) { return 'c-' + ch + '-' + hash(String(t)); }
  function guessCat(t) {
    var c = [];
    if (/스킬|능력|아이템|장비|무기|등급|지속|수치|시스템|레벨/.test(t)) c.push('스킬');
    if (/세계|설정|역사|조직|국가|지역|종족|규칙|법칙/.test(t)) c.push('세계관');
    if (/회차|몇 화|장면|결말|등장|에피|회상|배치|전개|복선|원작 \d/.test(t)) c.push('스토리');
    if (!c.length || /성격|관계|나이|감정|로맨스|목표|이유|기억/.test(t)) c.unshift('캐릭터');
    return c;
  }

  var openCh = {}, A = null, F = null, loadP = null, root, listEl, detEl, cat = '전체', filt = 'open', qtext = '', curId = '';
  function load() {
    if (loadP) return loadP;
    loadP = Promise.all([
      X.store.get('asks'),
      fetch('../chars/' + encodeURIComponent('인물분석.json'), { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return { chars: {}, roster: [] }; })
    ]).then(function (r) { A = r[0]; A.a = A.a || {}; A.q = Array.isArray(A.q) ? A.q : []; F = r[1] && typeof r[1] === 'object' ? r[1] : { chars: {}, roster: [] }; return A; });
    return loadP;
  }
  function chName(id) { var c = F && F.chars && F.chars[id]; if (c) return c.name; var r = ((F && F.roster) || []).filter(function (x) { return x.id === id; })[0]; return r ? r.name : (id || ''); }
  function coveredBy(ch, t) { var hit = null; topQs().forEach(function (q) { (q.covers || []).forEach(function (c) { if (!hit && c[0] === ch && String(t).indexOf(c[1]) >= 0) hit = q; }); }); return hit; }
  var ALL = null;
  function all() {
    if (ALL) return ALL;
    var out = topQs().map(function (q) { return Object.assign({ top: 1 }, q); });
    var cs = (F && F.chars) || {};
    Object.keys(cs).forEach(function (k) {
      var c = cs[k];
      (c.open_questions || []).forEach(function (t) {
        t = t.t || t; if (coveredBy(k, t)) return;
        out.push({ id: qid(k, t), t: t, cat: guessCat(t), tag: c.name + ' 분석에서', kind: 'creative', ch: k, link: ['char'], fromChar: 1,
          srcs: [{ lb: c.name + ' 분석 초안 (AI · 작가 미승인)', q: t, path: 'chars/인물분석.json · ' + k + ' · open_questions', when: (c.date || '') + ' · ' + (c.by || '') }] });
      });
    });
    var names = {}; Object.keys(cs).forEach(function (k) { names[cs[k].name] = 1; });
    ((F && F.light) || []).forEach(function (c) {
      if (cs[c.id] || names[c.name]) return; // 심층 분석이 있는 인물은 그쪽 것을 쓴다
      (c.open_questions || []).forEach(function (t) { t = t.t || t; out.push({ id: qid(c.id, t), t: t, cat: guessCat(t), tag: c.name + ' 간단 분석에서', kind: 'creative', ch: c.id, link: ['char'], fromChar: 1, srcs: [{ lb: c.name + ' 간단 분석 (AI · 작가 미승인)', q: t, path: 'chars/인물분석.json · light', when: (c.date || '') + ' · ' + (c.by || '') }] }); });
      // 간단 분석의 「충돌」은 대부분 원문 대조로 확인된 자료 오류다: AI가 해결한 사실로 보존
      (c.conflicts || []).forEach(function (x) { var t = x.t || (typeof x === 'string' ? x : JSON.stringify(x)); out.push({ id: qid(c.id, 'cf:' + t), t: c.name + ' · ' + t.slice(0, 70) + (t.length > 70 ? '…' : ''), cat: ['제작 관리'], tag: '자료 대조 · ' + c.name, kind: 'fact', ch: c.id, link: ['char'], fromChar: 1,
        res: { v: t, ev: x.ev || [], by: (c.by || 'Claude 조사 에이전트') + ' 원문 대조', ts: c.date || '' } }); });
    });
    // 관계 지도 AI 초기 분류에서 나온 창작 결정 (분류 자체는 AI가 정하고, 작가만 정할 수 있는 것만 여기로)
    var RMq = (F && F.relmap) || {};
    (RMq.questions || []).forEach(function (q) {
      if (!q || !q.id) return;
      out.push({ id: 'rm-' + q.id, t: q.title || q.q, cat: ['캐릭터'], tag: '관계 지도 분류에서', kind: 'creative', ch: (q.chars || [])[0] || '', link: ['char'], fromChar: 1, opts: (q.opts || []).length ? q.opts : undefined,
        srcs: [{ lb: '관계 지도 AI 초기 분류 (Claude · 작가 미승인)', q: (q.q || '') + (q.why ? '\n\n왜 작가 결정인가: ' + q.why : ''), path: 'chars/인물분석.json · relmap.questions', when: (RMq.date || '') + ' · ' + (RMq.by || '') }] });
    });
    ALL = out; return out;
  }
  function rec(id) { return A.a[id] || {}; }
  function stOf(q) { var r = rec(q.id); if (q.kind === 'fact' && (!r.st || r.st === 'memo' || r.st === 'open')) return 'ai'; return r.st || 'open'; }
  function setRec(q, patch, why) {
    var r = A.a[q.id] || {};
    var from = stOf(q);
    var same = Object.keys(patch).every(function (k) { return JSON.stringify(r[k] == null ? '' : r[k]) === JSON.stringify(patch[k] == null ? '' : patch[k]); });
    if (same) return null;
    Object.assign(r, patch, { ts: Date.now() });
    r.hist = (r.hist || []).concat([{ ts: r.ts, from: from, to: r.st || from, why: why || '', memo: r.memo ? String(r.memo).slice(0, 300) : '', pick: r.pick || '' }]).slice(-60);
    A.a[q.id] = r; A.log = (A.log || []).concat([{ ts: r.ts, id: q.id, t: q.t, st: r.st || from, why: why || '' }]).slice(-800);
    X.store.save('asks'); X.emit('asks', q.id);
    return r;
  }
  function find(id) { return all().filter(function (q) { return q.id === id; })[0]; }

  /* ---------- 목록 ---------- */
  function pass(q) {
    // 원문 대조 사실은 왼쪽 목록에 섞지 않고 「확인된 사실」 서랍에만 둔다
    if ((filt === 'fact') !== (q.kind === 'fact')) return false;
    if (filt !== 'fact' && cat !== '전체' && (q.cat || []).indexOf(cat) < 0) return false;
    var s = stOf(q);
    if (filt === 'open' && !(s === 'open' || s === 'memo')) return false;
    if (filt === 'later' && s !== 'later') return false;
    if (filt === 'done' && s !== 'fix') return false;
    if (qtext && (q.t + ' ' + chName(q.ch) + ' ' + (q.tag || '')).indexOf(qtext) < 0) return false;
    return true;
  }
  function drawList() {
    var qs = all();
    root._cats.replaceChildren.apply(root._cats, ['전체'].concat(CATS).map(function (c) {
      var n = qs.filter(function (q) { var s = stOf(q); return (c === '전체' || (q.cat || []).indexOf(c) >= 0) && (s === 'open' || s === 'memo'); }).length;
      return h('button', { cls: cat === c ? 'on' : '', onclick: function () { cat = c; drawList(); } }, c, h('i', { text: n ? '미해결 ' + n : '' }));
    }));
    listEl.replaceChildren();
    var vis = qs.filter(pass);
    if (!vis.some(function (q) { return q.id === curId; })) { curId = (vis[0] || {}).id || ''; }
    var ORD = ((F && F.roster) || []).map(function (r) { return r.id; });
    var rank = function (q) { var i = ORD.indexOf(q.ch); return i < 0 ? 500 + (((F.chars || {})[q.ch]) ? 0 : 300) : i; };
    var facts = qs.filter(function (q) { return q.kind === 'fact'; }), wait = facts.filter(function (q) { return stOf(q) !== 'fix'; });
    var groups = filt === 'fact'
      ? [['OK 대기 · 근거를 보고 맞으면 OK', wait.filter(pass)], ['작가 OK · 확정', facts.filter(function (q) { return stOf(q) === 'fix' && pass(q); })]]
      : [['먼저 정할 것 · Claude가 뽑은 질문 · 작가가 적은 질문', vis.filter(function (q) { return q.top; })],
        ['인물 분석에서 나온 질문 · 원문 그대로', vis.filter(function (q) { return !q.top; }).sort(function (a, b) { return rank(a) - rank(b); })]];
    if (filt === 'fact') {
      listEl.append(h('div', { cls: 'ak-drawer' }, h('button', { cls: 'sx-btn sm gh', text: '← 질문 목록으로', onclick: function () { filt = 'open'; curId = ''; syncSel(); drawList(); drawDet(); } }),
        wait.length ? h('button', { cls: 'sx-btn sm', text: '대기 ' + wait.length + '개 모두 OK', onclick: function () {
          X.ok('원문 대조 결과 ' + wait.length + '개를 모두 「작가 OK · 확정」으로 기록할까요?\n원고·설정 문서는 바뀌지 않고, 하나씩 언제든 되돌릴 수 있습니다.', function () {
          wait.forEach(function (q) { setRec(q, { st: 'fix', fixed: q.res.v }, '작가 OK (한꺼번에)'); }); X.toast(wait.length + '개를 확정했습니다'); drawList(); drawDet(); }, '모두 확정'); } }) : null));
    }
    var item = function (q) {
        var s = stOf(q);
        listEl.append(h('button', { cls: q.id === curId ? 'on' : '', onclick: function () { curId = q.id; drawList(); drawDet(); if (window.innerWidth < 860) detEl.scrollIntoView({ block: 'start' }); } },
          h('b', { text: q.t }), h('small', null, X.tag(ST[s][0], ST[s][1]), h('span', { text: q.tag || (q.cat || []).join(' · ') }), q.ch && !q.top ? h('span', { text: chName(q.ch) }) : null)));
    };
    groups.forEach(function (g, gi) {
      if (!g[1].length) return;
      listEl.append(h('div', { cls: 'gh', text: g[0] + ' (' + g[1].length + ')' }));
      // 인물 분석 질문은 인물별로 접어 둔다(찾기 중이거나 보고 있는 질문의 인물만 펼침)
      if (filt !== 'fact' && gi === 1 && !qtext) {
        var by = {}, order = [];
        g[1].forEach(function (q) { if (!by[q.ch]) { by[q.ch] = []; order.push(q.ch); } by[q.ch].push(q); });
        order.forEach(function (ch) {
          var on = openCh[ch] || by[ch].some(function (q) { return q.id === curId; });
          listEl.append(h('button', { cls: 'ak-fold' + (on ? ' on' : ''), onclick: function () { if (on) { openCh[ch] = false; if (by[ch].some(function (q) { return q.id === curId; })) curId = ''; } else { openCh[ch] = true; curId = by[ch][0].id; } drawList(); drawDet(); } },
            h('b', { text: (on ? '▾ ' : '▸ ') + chName(ch) }), h('small', { text: '질문 ' + by[ch].length + '개' })));
          if (on) by[ch].forEach(item);
        });
        return;
      }
      g[1].forEach(item);
    });
    if (!qs.length) listEl.append(h('div', { cls: 'sx-note', style: 'padding:14px', text: '아직 질문이 없어요. 위 「AI에게 질문 뽑기」나 「질문 직접 적기」로 시작하세요.' }));
    else if (!vis.length) listEl.append(h('div', { cls: 'sx-note', style: 'padding:14px', text: filt === 'open' ? '이 분류에 미해결 질문이 없습니다.' : '조건에 맞는 질문이 없습니다.' }));
    // 서랍 입구: 목록 맨 아래 한 줄
    if (filt !== 'fact' && facts.length) listEl.append(h('button', { cls: 'ak-drawer-in', onclick: function () { filt = 'fact'; curId = (wait[0] || facts[0]).id; syncSel(); drawList(); drawDet(); } },
      h('b', { text: '🗂 원문 대조로 확인된 사실 ' + facts.length + '개' }), h('small', { text: wait.length ? '작가 OK 대기 ' + wait.length + '개 · 열기' : '모두 확정 · 열기' })));

  }

  /* ---------- 상세 ---------- */
  function drawDet() {
    var q = find(curId); if (!q) { if (all().length) detEl.replaceChildren(); else detEl.replaceChildren(guide()); return; }
    detEl.replaceChildren(detail(q, {}));
  }
  function detail(q, o) {
    o = o || {};
    var r = rec(q.id), s = stOf(q);
    var el = h('div', { cls: 'ak-d sx-card' }), bd = h('div', { cls: 'sx-bd' }); el.append(bd);
    bd.append(h('h2', { text: q.t }), h('div', { cls: 'ak-meta' }, X.tag(ST[s][0], ST[s][1]), h('span', { text: (q.tag || '') + ' · ' + KIND[q.kind] }), r.ts ? h('span', { text: '마지막 ' + X.when(r.ts) }) : null));
    // 자료 나란히
    if ((q.srcs || []).length) bd.append(h('div', { cls: 'ak-srcs' }, q.srcs.map(function (x) {
      return h('div', { cls: 'ak-src' }, h('div', { cls: 'lb', text: x.lb }), h('div', { cls: 'q', text: x.q }), x.when ? h('div', { cls: 'wh', text: '작성 시점: ' + x.when }) : null, x.path ? h('div', { cls: 'wh' }, h('code', { text: x.path })) : null);
    })));
    // 사실 오류: AI가 원문 대조로 해결한 결과와 근거
    if (q.res) {
      bd.append(h('div', { cls: 'ak-box ak-ok' }, h('div', { cls: 'hd' }, X.tag('pub', '원문 대조 결과'), h('span', { text: q.res.by + ' · ' + q.res.ts })),
        h('div', { style: 'font-weight:700;font-size:14px', text: q.res.v }),
        h('div', { cls: 'hd', style: 'margin-top:8px', text: '근거' }), h('ul', null, q.res.ev.map(function (e) { return h('li', { text: e }); })),
        (q.res.docs || []).length ? h('div', null, h('div', { cls: 'hd', style: 'margin-top:6px', text: '이 내용을 다르게 적은 기존 문서 (원문은 고치지 않음 · 정정 근거는 이 기록)' }), h('ul', null, q.res.docs.map(function (e) { return h('li', { text: e }); }))) : null,
        q.res.note ? h('p', { cls: 'sx-note', text: q.res.note }) : null,
        h('p', { cls: 'sx-note', text: '근거를 보고 맞으면 아래 「맞아요 · OK」 한 번으로 확정됩니다. 회의는 열리지 않습니다.' })));
    }
    // AI 검토 의견
    if (q.ai) bd.append(h('div', { cls: 'ak-box ak-ai' }, h('div', { cls: 'hd' }, X.tag('dis', 'AI 검토 의견'), h('span', { text: 'Claude · 자료 대조 · 작가 미승인' })), h('div', { style: 'font-size:13.5px;line-height:1.7', text: q.ai })));
    // 고르기 (선택은 생각 메모로만 남는다)
    if ((q.opts || []).length) bd.append(h('div', { cls: 'ak-opts' }, h('span', { style: 'font-size:12.5px;color:var(--mut);align-self:center', text: '지금 생각:' }), q.opts.map(function (t) {
      return h('button', { cls: r.pick === t ? 'on' : '', text: t, onclick: function () { setRec(q, { pick: r.pick === t ? '' : t, st: s === 'fix' ? 'fix' : (s === 'ai' ? 'ai' : 'memo') }, r.pick === t ? '고른 것 지움' : '지금 생각: ' + t); rerender(); } });
    })));
    if (q.type === 'pub' || q.type === 'ep') {
      var n = h('input', { cls: 'sx-input', type: 'number', min: 1, max: q.type === 'pub' ? (LAST || 9999) : 9999, value: r.n || '', placeholder: '화 번호', style: 'width:96px' });
      n.addEventListener('change', function () { var v = parseInt(n.value, 10); setRec(q, { n: v > 0 ? v : null, st: s === 'fix' ? 'fix' : 'memo' }, q.type === 'pub' ? '공개 ' + (v || '빈칸') + '화까지' : (v || '빈칸') + '화'); rerender(); });
      var row = h('div', { cls: 'ak-opts' }, h('span', { style: 'font-size:13px;align-self:center', text: q.type === 'pub' ? '1화부터' : '다음 전개 (' + (LAST + 1) + '화부터) 중' }), n, h('span', { style: 'font-size:13px;align-self:center', text: q.type === 'pub' ? '화까지 공개' : '화' }));
      if (q.type === 'pub') row.append(h('button', { text: '설계판 「공개 여부」에 반영', onclick: function () { applyPub(q, +n.value); } }));
      bd.append(row);
    }
    // 작가 의견
    var ta = h('textarea', { placeholder: '작가 의견 또는 새로운 아이디어 작성… (확정하지 않고 생각만 적어 두셔도 됩니다)' });
    ta.value = r.memo || '';
    bd.append(ta);
    var talkBox = h('div', { cls: 'ak-talk' });
    if (q.kind === 'fact') {
      ta.placeholder = '틀린 데가 있을 때만 적어 주세요. 맞으면 「맞아요 · OK」 한 번이면 확정됩니다.';
      bd.append(h('div', { cls: 'ak-acts' },
        s === 'fix'
          ? h('button', { cls: 'sx-btn sm gh', text: 'OK 취소', onclick: function () { setRec(q, { st: 'ai' }, 'OK 취소'); rerender(); } })
          : h('button', { cls: 'sx-btn pri sm', text: '맞아요 · OK (확정)', onclick: function () { setRec(q, { st: 'fix', fixed: q.res.v, memo: ta.value }, '작가 OK'); X.toast('확정했습니다 · 「확인된 사실」 서랍에 보관'); rerender(); } }),
        h('button', { cls: 'sx-btn sm', text: '틀린 데가 있어요 · AI가 다시 확인', onclick: function () { if (!ta.value.trim()) { ta.focus(); X.toast('어디가 이상한지 위 칸에 적어 주세요', true); return; } setRec(q, { memo: ta.value }, '이의 제기'); discuss(q, ta.value, talkBox); } }),
        s === 'fix' ? X.tag('pub', '작가 OK · 확정') : null));
      drawTalk(q, talkBox); bd.append(talkBox, links(q));
      var fh = (r.hist || []).slice().reverse();
      if (fh.length) bd.append(h('details', { cls: 'ak-box ak-hist' }, h('summary', { style: 'cursor:pointer;font-size:12.5px;font-weight:700', text: '기록 ' + fh.length + '개 · 지우지 않음' }),
        fh.map(function (x) { return h('div', { text: X.when(x.ts) + ' · ' + (x.why || '') + ' · ' + ST[x.from][1] + ' → ' + ST[x.to][1] + (x.memo ? ' · 「' + x.memo.slice(0, 80) + '」' : '') }); })));
      return el;
    }
    bd.append(h('div', { cls: 'ak-acts' },
      h('button', { cls: 'sx-btn pri sm', text: '생각 메모로 저장', title: '확정이 아닌 지금 생각으로 저장합니다. AI 회의·분석이 참고합니다', onclick: function () {
        var st = s === 'fix' ? 'fix' : q.kind === 'fact' ? 'ai' : (ta.value.trim() || r.pick ? 'memo' : s === 'later' ? 'later' : 'open');
        if (!setRec(q, { memo: ta.value, st: st }, '의견 저장')) { X.toast('이미 저장돼 있습니다' + (r.ts ? ' (' + X.when(r.ts) + ')' : '') + ' · 이걸로 정한 거면 「확정」을 누르세요'); return; }
        X.toast('저장했습니다 · 확정은 아닙니다 · AI 회의에도 함께 전달됩니다'); rerender(); } }),
      h('button', { cls: 'sx-btn sm', text: 'AI와 논의', onclick: function () { if (ta.value !== (r.memo || '')) setRec(q, { memo: ta.value }, '의견 저장 (논의 전)'); discuss(q, ta.value, talkBox); } }),
      h('button', { cls: 'sx-btn sm gh', text: '나중에 결정', onclick: function () { setRec(q, { memo: ta.value, st: 'later' }, '나중에 결정'); X.toast('「나중에 결정」으로 옮겼습니다 · 지우지 않습니다'); rerender(); } }),
      h('button', { cls: 'sx-btn sm gh', text: s === 'fix' ? '확정 풀기' : '확정', onclick: function () {
        if (s === 'fix') { setRec(q, { st: 'memo' }, '확정 풀기'); rerender(); return; }
        var what = (ta.value.trim() || r.pick || (r.n ? r.n + '화' : '') || (q.res && q.res.v) || '');
        if (!what) { X.toast('확정할 내용을 먼저 적거나 골라 주세요', true); return; }
        X.ok('「' + what.slice(0, 300) + '」\n\n이 내용을 작가 확정으로 기록할까요? 이후 AI는 이것을 정해진 답으로 씁니다. 원고·설정 문서는 바뀌지 않고, 언제든 풀 수 있습니다.', function () {
          setRec(q, { memo: ta.value, st: 'fix', fixed: what }, '확정: ' + what.slice(0, 80)); X.toast('확정했습니다'); rerender(); }, '확정');
      } }),
      h('span', { style: 'flex:1' }),
      q.top ? h('button', { cls: 'sx-btn sm gh', text: '목록에서 빼기', title: '질문을 목록에서 뺍니다. 적어 둔 답과 기록은 지우지 않습니다', onclick: function () { X.ok('이 질문을 목록에서 뺄까요? 적어 둔 답과 기록은 지우지 않습니다.', function () { var x = (A.q || []).filter(function (y) { return y.id === q.id; })[0]; if (x) { x.del = Date.now(); ALL = null; X.store.save('asks'); X.emit('asks', q.id); } curId = ''; drawList(); drawDet(); }, '빼기'); } }) : null,
      window.LIVE && window.LIVE.start ? h('button', { cls: 'sx-btn sm gh', text: '깊이 회의 (공동 작가실로 이동)', title: '공동 작가실에 회의를 열고 AI가 저장소 원문을 읽고 각자 의견을 냅니다', onclick: function () { deep(q, ta.value); } }) : null));
    bd.append(h('div', { cls: 'sx-note', style: 'margin:4px 2px 8px;font-size:12px;line-height:1.6' },
      h('b', { text: '생각 메모로 저장' }), ' = 지금 생각(확정 아님). AI가 참고하되 더 나은 안을 낼 수 있습니다 · ',
      h('b', { text: '나중에 결정' }), ' = 보류 · ',
      h('b', { text: '확정' }), ' = 작가 결정으로 기록. 이후 AI는 이것을 정해진 답으로 씁니다(원고·설정 문서는 그대로). 「이후에 안 나온다」처럼 정한 것이면 확정을 누르세요.'));
    // 논의 기록
    drawTalk(q, talkBox); bd.append(talkBox);
    // 연결
    bd.append(links(q));
    // 결정 과정
    var hs = (r.hist || []).slice().reverse();
    if (hs.length) bd.append(h('details', { cls: 'ak-box ak-hist' }, h('summary', { style: 'cursor:pointer;font-size:12.5px;font-weight:700', text: '결정 과정 기록 ' + hs.length + '개 · 지우지 않음' }),
      hs.map(function (x) { return h('div', { text: X.when(x.ts) + ' · ' + (x.why || '') + ' · ' + ST[x.from][1] + ' → ' + ST[x.to][1] + (x.memo ? ' · 「' + x.memo.slice(0, 80) + (x.memo.length > 80 ? '…' : '') + '」' : '') }); })));
    function rerender() { if (o.onChange) o.onChange(); if (o.inChar) el.replaceWith(detail(q, o)); else { drawList(); drawDet(); } }
    return el;
  }
  function drawTalk(q, box) {
    var t = rec(q.id).talk || [];
    box.replaceChildren();
    if (!t.length) return;
    box.append(h('div', { cls: 'hd', style: 'font-size:12px;font-weight:800;margin-top:6px', text: '논의 기록 · 지우지 않음' }));
    t.forEach(function (m) {
      var b = h('div', { cls: 'm ' + (m.who === '작가' ? 'me' : 'ai') }, h('div', { cls: 'who', text: m.who + ' · ' + X.when(m.ts) + (m.who !== '작가' ? ' · AI 의견' : '') }));
      var c = h('div'); if (m.who === '작가') c.textContent = m.text; else X.md(c, m.text); b.append(c);
      if (m.who !== '작가') b.append(h('button', { cls: 'sx-btn sm gh', text: '설계판에 담기', onclick: function () { X.board.add({ title: '[작가 질문] ' + q.t.slice(0, 40), text: m.text, src: '작가 질문 「' + q.t.slice(0, 30) + '」 · ' + m.who + ' (AI 의견)', kind: 'review', lane: '작가 질문에서', st: 'dis' }); } }));
      box.append(b);
    });
    X.pickable(box, { src: '작가 질문 「' + q.t.slice(0, 30) + '」 논의', kind: 'review', lane: '작가 질문에서' });
  }
  function charMat(id) {
    var c = F && F.chars && F.chars[id]; if (!c) return '';
    var pick = function (k) { var v = c[k]; return v ? (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 7000) : ''; };
    return '\n\n=== ' + c.name + ' 분석 초안 (AI 초안 · 작가 미승인. k=orig 원작, web 웹툰, author 작가 자료, ai 해석, prop 제안) ===\n한 줄: ' + (c.one_line || '') + '\n깊이: ' + pick('deep') + '\n변화: ' + pick('arc') + '\n비교: ' + pick('compare') + '\n스킬: ' + pick('skills') + '\n위험: ' + pick('risks');
  }
  function qMat(q) {
    var r = rec(q.id);
    return '=== 쟁점 ===\n' + q.t + ' (' + (q.tag || '') + ' · ' + KIND[q.kind] + ')\n' +
      (q.srcs || []).map(function (x) { return '- ' + x.lb + ': ' + x.q.replace(/\n/g, ' / ') + ' [' + (x.path || '') + ' · 작성 시점 ' + (x.when || '?') + ']'; }).join('\n') +
      (q.res ? '\n원문 대조 결과: ' + q.res.v + '\n근거: ' + q.res.ev.join(' / ') : '') +
      (q.ai ? '\nClaude 검토 의견: ' + q.ai : '') + ((q.opts || []).length ? '\n선택지: ' + q.opts.join(' / ') : '') +
      (r.pick ? '\n작가가 지금 고른 생각: ' + r.pick : '') + (r.n ? '\n작가가 적은 화: ' + r.n : '');
  }
  function discuss(q, mine, box) {
    var r = rec(q.id), talk = (r.talk || []).slice();
    if (mine && mine.trim()) talk.push({ who: '작가', text: mine.trim(), ts: Date.now() });
    var input = X.ai.RULES + '\n\n=== 작품 ===\n' + (W.title || '') + ' · 주인공 ' + HERO + ' · ' + (ORIG ? '원작 ' + (W.originTitle || '있음') : '원작 없음(오리지널)') + '\n\n' + qMat(q) + (q.ch ? charMat(q.ch) : '') +
      (talk.length ? '\n\n=== 지금까지 논의 ===\n' + talk.map(function (m) { return m.who + ': ' + m.text; }).join('\n\n') : '') +
      '\n\n=== 할 일 ===\n작가와 이 쟁점을 함께 푼다. ' + (q.kind === 'fact' ? '원문 대조 결과가 맞는지 근거로 다시 확인하고, 작가 의견이 있으면 그에 답하라.' : '작가 의견이 있으면 먼저 그 의견의 좋은 점과 위험을 짚고, 해결 방향을 두세 개 제안하라. 각 방향은 구체적인 사건·장면·대사·회차 위치로 쓰고, 재미와 다음 화 결제 동력, ' + HERO + '의 성장·사이다, 캐릭터 매력, 이미 쓴 원고와의 충돌 여부로 비교하라.') +
      ' 근거는 ' + (ORIG ? '원작 화·' : '') + '글콘티 화·문서 이름으로. 모르면 모른다고 쓰고 지어내지 마라. 비채택 아이디어를 표현만 바꿔 다시 내지 마라. 결정은 작가가 한다. 마지막 줄에 「지금 정하지 않아도 되는지, 언제까지 정하면 되는지」 한 줄.';
    var live = h('div', { cls: 'm ai' }, h('div', { cls: 'who', text: 'Claude · 쓰는 중…' })), c = h('div'); live.append(c);
    if (mine && mine.trim()) setRec(q, { talk: talk, st: stOf(q) === 'open' ? 'memo' : stOf(q) }, 'AI와 논의: 작가 의견');
    drawTalk(q, box); box.append(live);
    X.ai.claude(input, { onText: function (x) { X.md(c, x.text); } }).then(function (t) {
      var rr = rec(q.id); setRec(q, { talk: (rr.talk || talk).concat([{ who: 'Claude', text: t, ts: Date.now() }]) }, 'AI와 논의: Claude 답');
      drawTalk(q, box);
    }, function (e) { live.replaceChildren(h('div', { cls: 'sx-note', style: 'color:#b03a48', text: X.ai.errText(e) })); });
  }
  function deep(q, mine) {
    var topic = '[작가 질문] ' + q.t + '\n\n' + qMat(q) + (mine && mine.trim() ? '\n\n작가 의견: ' + mine.trim() : '') + '\n\n관련 원문을 저장소에서 직접 읽고 각자 독립적으로 해결 방향을 제안한 뒤 서로 비평하라. 결정은 작가가 한다.';
    window.LIVE.start(topic, { quick: true, deep: true, kind: 'meet', ctx: 'ask:' + q.id }).then(function (mid) {
      var r = rec(q.id); setRec(q, { meets: (r.meets || []).concat([{ mid: mid, ts: Date.now() }]) }, '공동 작가실 깊이 회의 열기');
    }, function (e) { X.toast('회의를 열지 못했습니다: ' + (e && e.message || e), true); });
  }
  function links(q) {
    var r = rec(q.id), box = h('div', { cls: 'ak-box' }, h('div', { cls: 'hd', text: '연결 · 이 질문과 함께 보는 곳' }));
    var row = h('div', { cls: 'ak-links' });
    if (q.ch) {
      row.append(h('button', { cls: 'sx-btn sm', text: chName(q.ch) + ' · 캐릭터 서사', onclick: function () { X.go('char', { id: q.ch, tab: 'q' }); } }));
      if ((q.link || []).indexOf('skill') >= 0) row.append(h('button', { cls: 'sx-btn sm', text: chName(q.ch) + ' · 스킬', onclick: function () { X.go('char', { id: q.ch, tab: 'skill' }); } }));
    }
    if (q.type === 'ep' && r.n) row.append(h('button', { cls: 'sx-btn sm', text: '설계판 ' + r.n + '화', onclick: function () { X.go('plan', { ep: r.n }); } }));
    (r.meets || []).forEach(function (m, i) { row.append(h('button', { cls: 'sx-btn sm', text: '깊이 회의 ' + (i + 1) + ' · ' + X.when(m.ts), onclick: function () { X.go('room'); if (window.LIVE && window.LIVE.open) window.LIVE.open(m.mid); } })); });
    (r.cards || []).forEach(function (c) { row.append(h('button', { cls: 'sx-btn sm gh', text: '설계판 카드 · ' + X.when(c.ts), onclick: function () { X.go('plan'); } })); });
    row.append(h('button', { cls: 'sx-btn sm gh', text: '이 쟁점을 설계판에 카드로', onclick: function () {
      var r2 = rec(q.id), lines = [q.t, '', (q.srcs || []).map(function (x) { return x.lb + ': ' + x.q; }).join('\n')];
      if (q.res) lines.push('', '원문 대조: ' + q.res.v);
      if (r2.pick) lines.push('', '작가 생각: ' + r2.pick); if (r2.memo) lines.push('작가 의견: ' + r2.memo);
      lines.push('', '상태: ' + ST[stOf(q)][1] + ' · 작가 질문함에서');
      var lane = (q.cat || []).indexOf('스토리') >= 0 ? '작가 질문에서' : '작가 질문에서';
      Promise.resolve(X.board.add({ title: '[' + ST[stOf(q)][1] + '] ' + q.t.slice(0, 50), text: lines.join('\n'), src: '작가 질문함 · ' + (q.tag || ''), kind: stOf(q) === 'fix' ? 'me' : 'review', lane: lane, st: stOf(q) === 'fix' ? 'wip' : 'dis', ep: q.type === 'ep' && r2.n ? r2.n : undefined })).then(function () {
        setRec(q, { cards: (rec(q.id).cards || []).concat([{ ts: Date.now() }]) }, '설계판에 카드로 연결');
      });
    } }));
    box.append(row, h('p', { cls: 'sx-note', style: 'margin:6px 0 0', text: '여기 적은 답은 ' + (q.ch ? chName(q.ch) + '의 캐릭터 서사 「질문·위험」 탭에도 함께 보입니다. ' : '') + '원고와 확정 설정 문서는 바뀌지 않습니다.' }));
    return box;
  }
  function applyPub(q, n) {
    if (!(n >= 1 && (!LAST || n <= LAST))) { X.toast((LAST ? '1~' + LAST + ' 사이 ' : '') + '화 번호를 먼저 적어 주세요', true); return; }
    X.store.get('studio').then(function (s) {
      s.epst = s.epst || {};
      var todo = []; for (var i = 1; i <= n; i++) { var e = s.epst[i] || {}; if ((e.pub || '확인 필요') !== '공개') todo.push(i); }
      if (!todo.length) { X.toast('1~' + n + '화는 이미 모두 「공개」입니다'); return; }
      X.ok('설계판에서 1~' + n + '화 중 ' + todo.length + '개 화의 공개 여부를 「공개」로 바꿀까요?\n제작 상태와 ' + (n + 1) + '화 이후는 그대로 둡니다. 회차 기록에 남습니다.', function () {
      todo.forEach(function (i) {
        var e = s.epst[i] || {}, from = { prod: e.prod || '글콘티', pub: e.pub || '확인 필요' };
        s.epst[i] = Object.assign({}, e, { prod: from.prod, pub: '공개', ts: Date.now() });
        s.epHist = (s.epHist || []).concat([{ n: i, from: from, to: { prod: from.prod, pub: '공개' }, ts: Date.now(), who: '작가', note: '작가 질문함: 1~' + n + '화 공개' }]).slice(-500);
      });
      X.store.save('studio'); X.emit('epst');
      setRec(q, { n: n, st: 'fix', fixed: '1~' + n + '화 공개' }, '설계판 공개 여부에 반영 (' + todo.length + '개 화)');
      X.toast(todo.length + '개 화를 「공개」로 표시했습니다'); drawList(); drawDet();
      }, '공개로 표시');
    });
  }

  /* ---------- 질문 넣기: AI가 뽑기 · 작가가 적기 ---------- */
  var CONTI = null;
  function conti() { if (!CONTI) CONTI = fetch('../conti/' + encodeURIComponent('글콘티.json'), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); return CONTI; }
  function contiMat(C0, budget) {
    C0 = C0 && typeof C0 === 'object' ? C0 : {};
    var ks = Object.keys(C0).filter(function (k) { return C0[k]; }).sort(function (a, b) { return (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0); });
    if (!ks.length) return '';
    var per = Math.max(400, Math.floor(budget / ks.length));
    return ks.map(function (k) { var t = String(C0[k]); return '--- ' + k + '화 ---\n' + (t.length > per ? t.slice(0, per) + '…(이하 생략)' : t); }).join('\n\n').slice(0, budget);
  }
  function charsMat() {
    var cs = (F && F.chars) || {}, out = [];
    Object.keys(cs).forEach(function (k) { var c = cs[k] || {}; out.push('- ' + k + ' · ' + (c.name || k) + ((c.aliases || []).length ? ' (' + c.aliases.join(', ') + ')' : '') + ': ' + String(c.one_line || '').slice(0, 200)); });
    ((F && F.roster) || []).forEach(function (r) { if (r && r.id && !cs[r.id]) out.push('- ' + r.id + ' · ' + (r.name || r.id) + (r.one_line ? ': ' + String(r.one_line).slice(0, 120) : '')); });
    return out.slice(0, 150).join('\n');
  }
  function cleanQ(x, by) {
    if (!x || typeof x !== 'object') return null;
    var t = String(x.t || x.title || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (!t) return null;
    var kind = KIND[x.kind] ? x.kind : 'creative';
    var known = Object.keys((F && F.chars) || {}).concat(((F && F.roster) || []).map(function (r) { return r && r.id; }));
    var ch = x.ch && known.indexOf(String(x.ch)) >= 0 ? String(x.ch) : '';
    var cat = (Array.isArray(x.cat) ? x.cat : [x.cat]).filter(function (c) { return CATS.indexOf(c) >= 0; }); if (!cat.length) cat = guessCat(t);
    var q = { id: (by === '작가' ? 'me-' : 'ai-') + hash(t), t: t, cat: cat, tag: cat.join(' · '), kind: kind, ch: ch, link: ch ? ['char'] : ['plan'], by: by, ts: Date.now(),
      srcs: (Array.isArray(x.srcs) ? x.srcs : []).filter(function (y) { return y && y.q; }).slice(0, 6).map(function (y) { return { lb: String(y.lb || '자료'), q: String(y.q).slice(0, 1200), path: String(y.path || ''), when: String(y.when || '') }; }) };
    if (cat.indexOf('스킬') >= 0) q.link.push('skill');
    if (x.ai) q.ai = String(x.ai).slice(0, 2000);
    var op = (Array.isArray(x.opts) ? x.opts : []).map(String).filter(Boolean).slice(0, 5); if (op.length) q.opts = op;
    if (kind === 'fact') {
      var rs = x.res || {};
      if (rs.v) q.res = { v: String(rs.v), ev: (Array.isArray(rs.ev) ? rs.ev : []).map(String).slice(0, 8), by: 'Claude 원문 대조', ts: new Date().toISOString().slice(0, 10) };
      else q.kind = 'creative';
    }
    return q;
  }
  function addMany(list, by) {
    A.q = A.q || []; var have = {}, n = 0;
    A.q.forEach(function (q) { have[q.id] = 1; have[q.t] = 1; });
    (list || []).forEach(function (x) { var q = cleanQ(x, by); if (!q || have[q.id] || have[q.t]) return; have[q.id] = have[q.t] = 1; A.q.push(q); n++; });
    if (n) { A.log = (A.log || []).concat([{ ts: Date.now(), id: '', t: by + ' 질문 ' + n + '개 추가', st: 'open', why: '질문 추가' }]).slice(-800); ALL = null; X.store.save('asks'); X.emit('asks', ''); }
    return n;
  }
  function genQs(btn, st) {
    if (!X.ai || !X.ai.json) { X.toast('AI 연결이 아직 준비되지 않았습니다', true); return; }
    btn.disabled = true; st.textContent = '글콘티와 인물 자료를 읽는 중…';
    Promise.all([load(), conti()]).then(function (r) {
      var C0 = r[1] || {}, cm = contiMat(C0, 90000), chm = charsMat();
      if (!cm && !chm) { btn.disabled = false; st.textContent = ''; X.toast('읽을 글콘티가 아직 없습니다. conti/글콘티.json 을 먼저 넣어 주세요', true); return; }
      st.textContent = 'Claude가 질문을 뽑는 중… (1~2분 걸릴 수 있어요)';
      var have = topQs().map(function (q) { return '- ' + q.t; }).join('\n'), nt = notes();
      var input = X.ai.RULES + '\n\n=== 작품 ===\n제목: ' + (W.title || '') + '\n주인공: ' + HERO + '\n' +
        (ORIG ? '원작: ' + (W.originTitle || '') + (W.originKind ? ' (' + W.originKind + ')' : '') + (W.originLast ? ' · ' + W.originLast + '화' : '') : '원작 없음(오리지널)') +
        '\n글콘티: ' + (LAST ? '1~' + LAST + '화' : Object.keys(C0).length + '화 분량') +
        (chm ? '\n\n=== 인물 (id · 이름: 한 줄) ===\n' + chm : '') +
        (cm ? '\n\n=== 글콘티 (화별, 길면 앞부분만) ===\n' + cm : '') +
        (have ? '\n\n=== 이미 있는 질문 (겹치지 말 것) ===\n' + have : '') + (nt ? '\n\n' + nt : '') +
        '\n\n=== 할 일 ===\n위 자료만 근거로, 작가가 직접 정해야 하는 질문을 최대 12개 뽑아라. 종류: conflict = 자료끼리 어긋나는 설정(두 자료를 나란히 인용), creative = 앞으로 정해야 할 창작 문제(인물·복선·전개), prod = 제작 관리, fact = 원문만 보면 답이 나오는 사실 확인(이때는 답과 근거를 res 에 적는다). ' +
        '인용은 원문 그대로, 위치는 「n화」로. 자료에 없는 설정은 지어내지 마라. 원고에 이미 답이 있는 것은 creative 로 묻지 마라. 결정은 작가가 한다. JSON만:\n' +
        '{"questions":[{"t":"질문 제목(한 줄)","cat":["세계관·캐릭터·스킬·스토리·제작 관리 중 1~2개"],"kind":"conflict|creative|prod|fact","ch":"관련 인물 id(없으면 빈칸)","srcs":[{"lb":"자료 이름 (예: 글콘티 12화)","q":"원문 인용","when":"n화"}],"ai":"AI 검토 의견(두세 문장)","opts":["고를 수 있는 방향 2~4개"],"res":{"v":"fact 일 때만: 답","ev":["근거"]}}]}';
      return X.ai.json(input).then(function (j) {
        var n = addMany((j && j.questions) || [], 'Claude');
        btn.disabled = false; st.textContent = n ? '새 질문 ' + n + '개를 넣었습니다' : '새로 넣을 질문이 없었습니다 (이미 있는 질문과 겹침)';
        filt = 'open'; syncSel(); drawList(); drawDet();
      });
    }).catch(function (e) { btn.disabled = false; st.textContent = ''; X.toast(X.ai.errText ? X.ai.errText(e) : String((e && e.message) || e), true); });
  }
  function addQ() {
    load().then(function () {
      var t = h('input', { cls: 'sx-input', style: 'width:100%;box-sizing:border-box', placeholder: '예: 두 사람이 처음 만난 장소를 어디로 할까' });
      var cs = h('select', { cls: 'sx-sel' }, CATS.map(function (c) { return h('option', { value: c, text: c }); }));
      var cids = Object.keys((F && F.chars) || {});
      var chs = h('select', { cls: 'sx-sel' }, [h('option', { value: '', text: '관련 인물 없음' })].concat(cids.map(function (k) { return h('option', { value: k, text: chName(k) }); })));
      var memo = h('textarea', { cls: 'sx-input', style: 'width:100%;box-sizing:border-box;min-height:70px;font:inherit', placeholder: '지금 생각 (없으면 비워 두세요 · 확정 아님)' });
      var lab = function (x) { return h('div', { style: 'font-size:12px;font-weight:800;color:var(--mut);margin:8px 0 4px', text: x }); };
      X.dlg('질문 직접 적기', h('div', null, lab('질문 (한 줄)'), t, lab('분류 · 관련 인물'), h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, cs, cids.length ? chs : null), lab('지금 생각'), memo), [
        ['넣기', function () {
          if (!t.value.trim()) { X.toast('질문을 한 줄 적어 주세요', true); t.focus(); return false; }
          var n = addMany([{ t: t.value, cat: [cs.value], kind: 'creative', ch: chs.value }], '작가');
          if (!n) { X.toast('같은 질문이 이미 있습니다', true); return; }
          var q = find(A.q[A.q.length - 1].id);
          if (q && memo.value.trim()) setRec(q, { memo: memo.value.trim(), st: 'memo' }, '작가가 적은 질문');
          curId = q ? q.id : ''; filt = 'open'; cat = '전체'; syncSel(); drawList(); drawDet(); X.toast('질문을 넣었습니다');
        }, 1], ['취소']]);
      setTimeout(function () { t.focus(); }, 30);
    });
  }
  function guide() {
    var A0 = W.author || '작가';
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd', style: 'line-height:1.75' },
      h('h3', { style: 'margin:0 0 6px', text: '아직 질문이 없어요' }),
      h('p', { style: 'margin:0 0 8px;font-size:13.5px', text: '작가 질문함은 ' + A0 + '님만 정할 수 있는 설정 충돌·창작 문제를 모아 두는 곳입니다. 답은 언제든, 생각만 적어 두셔도 됩니다.' }),
      h('ol', { style: 'margin:4px 0 8px;padding-left:20px;font-size:13px' },
        h('li', { text: '위 「AI에게 질문 뽑기」를 누르면 Claude가 글콘티(conti/글콘티.json)와 인물 분석(chars/인물분석.json)을 읽고 질문을 뽑아 넣습니다.' }),
        h('li', { text: '떠오른 질문은 「질문 직접 적기」로 넣으세요.' }),
        h('li', { text: '인물 분석에 「작가 확인이 필요한 질문」이 있으면 여기에 자동으로 모입니다.' })),
      h('p', { cls: 'sx-note', style: 'margin:0', text: '적은 답은 확정이 아니며, 원고·설정 문서는 바뀌지 않습니다. 「확정」은 ' + A0 + '님이 누른 것만 기록됩니다.' })));
  }

  function syncSel() { var sel = root && root.querySelector('select'); if (sel) sel.value = filt; }
  function build(el) {
    root = el;
    root._cats = h('div', { cls: 'ak-cats' });
    var fs = h('select', { cls: 'sx-sel', 'aria-label': '상태로 거르기', onchange: function () { filt = fs.value; drawList(); drawDet(); } }, [['open', '미해결·생각 중'], ['later', '나중에 결정'], ['done', '확정 (보존)'], ['all', '전체 질문'], ['fact', '원문 대조 사실 (서랍)']].map(function (x) { return h('option', { value: x[0], text: x[1] }); }));
    var sq = h('input', { cls: 'sx-input', placeholder: '질문·인물 찾기', style: 'width:170px' });
    var gst = h('span', { cls: 'sx-muted', style: 'font-size:12px' });
    var gb = h('button', { cls: 'sx-btn sm pri', text: 'AI에게 질문 뽑기', title: 'Claude가 글콘티와 인물 분석을 읽고 작가님이 정해야 할 질문을 뽑아 넣습니다', onclick: function () { genQs(gb, gst); } });
    root._gen = function () { genQs(gb, gst); };
    sq.addEventListener('input', function () { qtext = sq.value.trim(); drawList(); drawDet(); });
    listEl = h('div', { cls: 'ak-list' }); detEl = h('div');
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '작가 질문함' }), h('span', { cls: 'sx-sub', text: '질문·미해결 쟁점 관리 · 답은 언제든, 생각만 적어도 됩니다' })),
      h('p', { cls: 'sx-note', text: '원문 대조로 확인되는 사실은 AI가 직접 확인하고 근거를 남깁니다. 설정 충돌은 자료를 나란히 놓고, 창작 문제는 AI와 논의합니다. 저장한 의견은 확정이 아니며, 해결되거나 확정된 질문도 지우지 않습니다.' }),
      h('div', { cls: 'ak-top' }, gb, h('button', { cls: 'sx-btn sm', text: '질문 직접 적기', onclick: addQ }), gst),
      h('div', { cls: 'ak-top' }, root._cats, h('span', { style: 'flex:1' }), fs, sq), h('div', { cls: 'ak-lay' }, listEl, detEl));
  }

  // 모든 AI 요청에 붙는 작가 답 요약(캐시에서 바로 · 불러오기 전이면 빈 문자열)
  function notes() {
    if (!A || !F) return '';
    var qs = all(), fix = [], memo = [], later = [];
    qs.forEach(function (q) {
      var r = A.a[q.id]; if (!r) return;
      if (q.kind === 'fact' && stOf(q) === 'fix') return;
      var s = stOf(q), who = q.ch ? ' (' + chName(q.ch) + ')' : '';
      var m = r.memo && String(r.memo).trim() ? ' 메모: 「' + String(r.memo).trim().replace(/\s+/g, ' ').slice(0, 300) + '」' : '';
      if (s === 'fix') fix.push('- ' + q.t + who + ' → 확정: ' + String(r.fixed || r.pick || r.memo || '').slice(0, 300) + (r.memo && r.memo !== r.fixed ? m : ''));
      else if (s === 'later') later.push('- ' + q.t + who + m);
      else if (r.pick || r.n || m) memo.push('- ' + (q.kind === 'fact' ? '[원문 대조 결과에 대한 의견] ' : '') + q.t + who + (r.pick ? ' → 지금 생각: ' + r.pick : '') + (r.n ? ' · ' + r.n + '화' : '') + m);
    });
    var facts = topQs().filter(function (q) { return q.kind === 'fact' && q.res; }).map(function (q) { return '- ' + q.t + ' → ' + q.res.v + (stOf(q) === 'fix' ? ' (작가 OK)' : ''); });
    var out = ['=== 작가 질문함 (홈페이지 · 작가 답변) ===',
      '확정 = 작가가 확정으로 기록한 결정(원고·설정 문서에는 아직 옮겨지지 않았을 수 있음). 생각 메모 = 작가의 현재 생각일 뿐 확정이 아니다: 존중하되 확정처럼 쓰지 말고, 더 나은 안이 있으면 근거와 함께 낸다. 나중에 결정 = 지금 정하지 않기로 한 것: 먼저 결정을 재촉하지 않는다.'];
    if (fix.length) out.push('[확정]', fix.join('\n'));
    if (memo.length) out.push('[생각 메모 · 확정 아님]', memo.join('\n'));
    if (later.length) out.push('[나중에 결정]', later.join('\n'));
    if (facts.length) out.push('[원문 대조로 확인된 사실 · AI 확인 · 다시 틀리지 말 것]', facts.join('\n'));
    if (out.length < 3) return '';
    var t = out.join('\n');
    return t.length > 6000 ? t.slice(0, 6000) + '\n…(이하 생략 · 홈페이지 작가 질문함에서 전체 확인)' : t;
  }
  function counts(id) {
    var c = { fix: 0, memo: 0, open: 0, later: 0 };
    if (!A) return c;
    all().forEach(function (q) {
      if (!(q.ch === id || (q.covers || []).some(function (x) { return x[0] === id; }))) return;
      if (q.kind === 'fact') return; var s = stOf(q); c[s] = (c[s] || 0) + 1;
    });
    return c;
  }

  X.asks = {
    ready: load,
    notes: notes,
    counts: function (id) { return load().then(function () { return counts(id); }); },
    // 캐릭터 서사 「질문·위험」 탭: 그 인물과 연결된 쟁점(먼저 정할 것 포함)의 상세 칸
    forChar: function (id) {
      return load().then(function () {
        return all().filter(function (q) { return q.ch === id || (q.covers || []).some(function (c) { return c[0] === id; }); }).map(function (q) { return detail(q, { inChar: 1 }); });
      });
    },
    open: function (id) { var q = find(id); curId = id; filt = q && q.kind === 'fact' ? 'fact' : 'all'; X.go('ask'); },
    // 캐릭터 「스킬·장비」 표: 그 인물과 연결된 스킬 쟁점 중 작가가 확정한 것
    skillFixes: function (id) {
      return load().then(function () {
        return all().filter(function (q) { return (q.link || []).indexOf('skill') >= 0 && (q.ch === id || (q.covers || []).some(function (c) { return c[0] === id; })) && stOf(q) === 'fix'; }).map(function (q) {
          var r = rec(q.id); return { id: q.id, t: q.t, cover: ((q.covers || []).filter(function (c) { return c[0] === id; })[0] || [])[1] || '', pick: r.pick || '', fixed: r.fixed || r.memo || '', ts: r.ts };
        });
      });
    },
    openCount: function () { return load().then(function () { return all().filter(function (q) { var s = stOf(q); return s === 'open' || s === 'memo'; }).length; }); }
  };

  load();
  X.register('ask', {
    mount: function (el) { build(el); },
    show: function (o) { load().then(function () { o = o || {}; if (o.id) { var q = find(o.id); curId = o.id; filt = q && q.kind === 'fact' ? 'fact' : 'all'; } if (o.cat) cat = o.cat; syncSel(); drawList(); drawDet(); }); }
  });
  X.tile('ask', function (b) { X.asks.openCount().then(function (n) { b.append(h('div', { cls: 'sx-note', text: '미해결 ' + n + '개 · 생각만 적어도 됨' })); }); });
  X.on('homeFill', function () {
    var el = document.getElementById('sx-h-ask'); if (!el) return;
    load().then(function () {
      el.replaceChildren();
      var t = topQs().filter(function (q) { var s = stOf(q); return q.kind !== 'fact' && (s === 'open' || s === 'memo'); });
      if (!all().length) { el.append(h('div', { cls: 'sx-note', text: '아직 질문이 없어요 · 작가 질문함에서 「AI에게 질문 뽑기」를 누르면 Claude가 글콘티를 읽고 질문을 뽑습니다.' })); return; }
      t.slice(0, 5).forEach(function (q) { var s = stOf(q); el.append(h('div', { cls: 'sx-li', style: 'cursor:pointer', onclick: function () { X.asks.open(q.id); } }, h('div', null, h('div', { cls: 't', text: q.t }), h('div', { cls: 's' }, X.tag(ST[s][0], ST[s][1]), ' ' + (q.tag || ''))))); });
      var f = all().filter(function (q) { return q.kind === 'fact' && stOf(q) !== 'fix'; }).length;
      X.asks.openCount().then(function (n) { el.append(h('div', { cls: 'sx-note', style: 'margin-top:6px', text: '미해결 ' + n + '개' + (f ? ' · 원문 대조 사실 OK 대기 ' + f + '개 (서랍)' : '') })); });
    });
  });
})();
