/* 실시간 공동 작가실
   「AI 회의」 탭의 <section id="live-room"> 에 붙는다. 왼쪽 참고 자료 · 가운데 대화(대화/AI별 비교/요약) · 오른쪽 작업 공간.
   다른 화면(콘티 분석·매출·캐릭터)은 window.LIVE 로 같은 회의 길을 쓴다.

   참여 경로:
   - Claude 바로(기본): 이 화면에서 window.claude 의 sample 로 바로 답한다. 원작(있으면)·각색 문서·회의 기록을 페이지 안에서 찾아 근거로 쓴다.
   - 토론: 같은 Claude 가 역할 셋(상업 편집자 · 설정·캐릭터 검수 · 반대 의견)으로 나눠 차례로 쓰고 정리한다.
   - 깊이 회의 · Codex · ChatGPT: 바깥 연동을 따로 갖춘 경우에만 쓴다. window.WORK.deep === true 일 때만 보인다(기본 꺼짐).
     예약 작업 id 는 WORK.deepTrigger 로 넣는다(없으면 댓글로 Claude 세션을 부르는 길만 쓴다).

   저장: live/<회의 id> {id, topic, ts, upd, req, pr, prUrl, p_quick, p_deep, p_codex, p_chatgpt}  (p_* = {st, at, err, note, url})
         talk/<글 id>  {id, m:'live/<회의 id>', who, via, to, text, ts, re, st, err, src}
   화면 글은 textContent 로만 넣는다(답·저장 자료를 마크업으로 쓰지 않는다). */
(async function liveRoom() {
  'use strict';
  const root = document.getElementById('live-room');
  if (!root || root.dataset.on) return;
  root.dataset.on = '1';

  /* ---------- 작품 설정 (window.WORK) ---------- */
  const W = window.WORK || {};
  const DEEP = W.deep === true;                 // 깊이 회의·Codex·ChatGPT (기본 꺼짐)
  const ORIGIN = W.origin !== false;            // 원작이 있는 작품인가
  const TITLE = W.title || '이 작품';
  const HERO = W.hero || '주인공';
  const OLAST = +W.originLast || 0, WLAST = +W.last || 0;
  const EPMAX = WLAST || 999;
  const ORANGE = OLAST ? '원작 1~' + OLAST + '화' : '원작';
  const EPREF = ORIGIN ? '원작·웹툰 화수' : '웹툰 화수';

  /* ---------- 작은 도구 ---------- */
  function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    if (props) for (const k of Object.keys(props)) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'cls') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'style') n.style.cssText = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : String(c));
    return n;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function when(ms) {
    if (!ms) return '';
    const d = new Date(ms), z = n => String(n).padStart(2, '0');
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes());
  }
  function ago(ms) {
    if (!ms) return '';
    const s = Math.round((Date.now() - ms) / 1000);
    if (s < 60) return s + '초 전';
    if (s < 3600) return Math.round(s / 60) + '분 전';
    return when(ms);
  }


  /* ---------- 모양 (새 화면 틀의 색을 따른다) ---------- */
  document.head.append(h('style', { text: `
#live-room{margin:0 0 16px;color:var(--ink,#1e2140)}
#live-room button{font-family:inherit}
#live-room textarea,#live-room input[type=search],#live-room input[type=text],#live-room select{font-family:inherit;font-size:13.5px;border:1px solid var(--line2,#cfd0e6);border-radius:9px;background:var(--panel,#fff);color:var(--ink,#1e2140);padding:7px 9px;box-sizing:border-box}
#live-room textarea{width:100%;resize:vertical;line-height:1.55}
.lr3{display:grid;grid-template-columns:var(--lrL,270px) 8px minmax(0,1fr) 8px var(--lrR,320px);gap:6px;align-items:start}
.lr-grip{align-self:stretch;cursor:col-resize;border-radius:6px;position:relative;touch-action:none;min-height:200px}
.lr-grip::after{content:'';position:absolute;top:0;bottom:0;left:3px;width:2px;border-radius:2px;background:var(--line,#e4e4f0)}
.lr-grip:hover::after,.lr-grip.on::after{background:var(--acc,#6b5fc7);left:2px;width:4px}
.lr-grip span{position:sticky;top:45vh;display:block;margin:0 auto;width:8px;height:38px;border-radius:5px;background:var(--line2,#cfd0e6);z-index:1}
.lr-grip:hover span,.lr-grip.on span{background:var(--acc,#6b5fc7)}
body.lr-drag{cursor:col-resize!important;user-select:none}
.lr3>div{min-width:0}
.lr3 .lr-col select,.lr3 .lr-col input,.lr3 .lr-col textarea{max-width:100%;box-sizing:border-box}
.lr-col{display:flex;flex-direction:column;gap:12px}
.lr-col .sx-card .sx-bd{padding:10px 12px}
.lr-sticky{position:sticky;top:78px;max-height:calc(100vh - 92px);overflow:auto}
.lr-mlist .it{display:block;width:100%;text-align:left;border:1px solid transparent;background:none;border-radius:9px;padding:6px 8px;cursor:pointer;font-size:13px;color:inherit;line-height:1.35}
.lr-mlist .it:hover{background:var(--soft,#f1effb)}
.lr-mlist .it.cur{background:var(--acc,#6b5fc7);color:#fff}
.lr-mlist .it small{display:block;font-size:11px;opacity:.75;margin-top:2px}
.lr-kinds{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
.lr-kinds button{border:1px solid var(--line2,#cfd0e6);background:var(--panel,#fff);color:inherit;border-radius:99px;font-size:11.5px;padding:2px 9px;cursor:pointer}
.lr-kinds button.on{background:var(--acc,#6b5fc7);border-color:var(--acc,#6b5fc7);color:#fff}
.lr-head{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.lr-topic{font-size:16px;font-weight:800;letter-spacing:-.01em;white-space:pre-wrap;word-break:break-word;max-height:4.8em;overflow:hidden}
.lr-topic.full{max-height:none}
.lr-parts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.lr-part{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#e3e2f0);border-radius:99px;padding:3px 10px 3px 4px;font-size:12px;background:var(--panel,#fff)}
.lr-part .dot{width:9px;height:9px;border-radius:50%;background:#b9bccb;margin-left:4px}
.lr-part.asked .dot,.lr-part.working .dot{background:#d29a2a;animation:lrp 1.2s infinite}
.lr-part.done .dot{background:#3d9a6a}.lr-part.failed .dot{background:#c0454f}
@keyframes lrp{50%{opacity:.35}}
.lr-pdet{font-size:12px;color:var(--mut,#6b6d88);margin-top:6px}
.lr-pdet table{width:100%;border-collapse:collapse}.lr-pdet td{border-top:1px solid var(--line,#e3e2f0);padding:4px 6px;vertical-align:top}
.lr-pdet button{font-size:11.5px}
.lr-chat{display:flex;flex-direction:column;gap:10px;padding:2px}
.lr-ps{border:1px solid var(--line,#e3e2f0);border-left:4px solid #8a8fb0;background:var(--panel,#fff);border-radius:12px;padding:9px 12px;font-size:14px;line-height:1.7}
.lr-ps.w-작가{border-left-color:#c9a75e;background:var(--soft2,#fbf8ef)}
.lr-ps.w-Claude{border-left-color:#d9773a}.lr-ps.r-ed{border-left-color:#d9773a;border-left-style:double}.lr-ps.r-canon{border-left-color:#3d8a9a;border-left-style:double}.lr-ps.r-contra{border-left-color:#b04a6a;border-left-style:double}.lr-ps.r-sum{border-left-color:#7a6bd0;background:var(--soft,#f6f4fd)}.lr-ps.w-Codex{border-left-color:#5b5bd6}.lr-ps.w-ChatGPT{border-left-color:#10a37f}
.lr-ps .m{font-size:11.5px;color:var(--mut,#6b6d88);display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.lr-ps .m b{color:var(--ink,#1e2140);font-size:12.5px}
.lr-ps .rel{border:1px solid var(--line2,#cfd0e6);border-radius:99px;padding:0 8px;background:none;color:inherit;font-size:11px;cursor:pointer}
.lr-ps .x{margin-top:4px;word-break:break-word}
.lr-ps .im,.lr-att{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.lr-ps .im img,.lr-att img{width:84px;height:84px;object-fit:cover;object-position:top;border:1px solid var(--line,#ddd);border-radius:8px;cursor:zoom-in;background:#fff}
.lr-att .a{position:relative}.lr-att .a button{position:absolute;top:2px;right:2px;border:0;border-radius:999px;width:20px;height:20px;line-height:18px;padding:0;background:rgba(0,0,0,.6);color:#fff;cursor:pointer}
.lr-drop{outline:2px dashed var(--acc,#6b4fd6);outline-offset:4px}
.lr-ps .x.fold{max-height:13.5em;overflow:hidden;-webkit-mask-image:linear-gradient(#000 70%,transparent)}
.lr-ps .err{color:#b03a48;font-size:12.5px;margin-top:3px;white-space:pre-wrap}
.lr-ps .act{margin-top:6px;display:flex;flex-wrap:wrap;gap:5px}
.lr-ps.fu{margin-left:26px}
.lr-inl{margin:0 0 4px 26px;padding:8px 10px;border:1px dashed #8c80d0;border-radius:12px;background:var(--soft,#f6f4fd)}
.lr-inl textarea{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;border:1px solid var(--line2,#cfd0e6);border-radius:8px;padding:6px 8px;background:var(--panel,#fff);color:inherit}
.lr-inl .r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:12px;color:var(--mut,#6b6d88)}
.lr-thf{margin:0 0 12px 26px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;color:var(--mut,#6b6d88)}
.lr-cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
.lr-cmp .col{border:1px solid var(--line,#e3e2f0);border-radius:12px;padding:8px 10px;background:var(--panel,#fff);min-width:0}
.lr-cmp .col h4{margin:0 0 6px;font-size:13.5px;display:flex;gap:6px;align-items:center}
.lr-cmp details{border-top:1px solid var(--line,#e3e2f0);padding:5px 0;font-size:13px}
.lr-cmp summary{cursor:pointer;font-weight:600}
.lr-say{margin-top:10px;border:1px solid var(--line2,#cfd0e6);border-radius:12px;padding:8px;background:var(--panel,#fff)}
.lr-say .opt{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;margin-top:6px}
.lr-msg{font-size:12.5px;color:#2f7a52;min-height:1em;margin-top:4px;white-space:pre-wrap}
.lr-msg.bad{color:#b03a48}
.lr-ws .n{border:1px solid var(--line,#e3e2f0);border-radius:11px;padding:8px 10px;margin-bottom:8px;background:var(--panel,#fff);font-size:13px}
.lr-ws .n .t{font-weight:700;display:flex;gap:6px;align-items:flex-start}
.lr-ws .n .t input{margin-top:3px}
.lr-ws .n .s{font-size:11px;color:var(--mut,#6b6d88);margin:3px 0}
.lr-ws .n .b{white-space:pre-wrap;max-height:6.5em;overflow:hidden;color:var(--ink2,#3a3d5c)}
.lr-ws .n.open .b{max-height:none}
.lr-ws .n .a{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.lr-hits .r{display:block;width:100%;text-align:left;border:0;border-top:1px solid var(--line,#e3e2f0);background:none;color:inherit;padding:6px 2px;font-size:12.5px;cursor:pointer}
.lr-hits .r b{display:block;font-size:12px;color:var(--acc,#6b5fc7)}
.lr-chips{display:flex;flex-wrap:wrap;gap:4px}
#live-board-box{border:1px solid #d9773a;background:var(--soft2,#fff7f2);border-radius:10px;padding:8px 10px;margin:8px 0;font-size:13.5px;white-space:pre-wrap;display:none}
@media (max-width:1280px){.lr-grip{display:none}.lr3{grid-template-columns:250px minmax(0,1fr);gap:14px}.lr3>.lr-right{grid-column:1/-1}.lr-right .lr-sticky{position:static;max-height:none}}
@media (max-width:820px){.lr3{grid-template-columns:1fr}.lr-sticky{position:static;max-height:none}}
` }));

  /* ---------- 뼈대: 왼쪽 참고 자료 · 가운데 대화 · 오른쪽 작업 공간 ---------- */
  const X = window.STUDIO || null;           // 새 화면 틀(없으면 옛 모양으로라도 돈다)
  const card = (title, ...kids) => h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: title }), h('div', { cls: 'sx-bd' }, ...kids));
  const newTopic = h('textarea', { rows: 3, maxlength: 4000, placeholder: '회의 주제나 첫 질문 (예: 「' + (WLAST > 2 ? Math.max(1, WLAST - 2) + '화 ' : '') + '사건을 더 통쾌하게 터뜨리려면 ' + HERO + '가 먼저 무엇을 해야 하나」)' });
  const newMode = h('select', { title: '누가 답할지' },
    h('option', { value: 'q', text: 'Claude 바로 답' }),
    DEEP ? h('option', { value: 'qd', text: 'Claude 바로 + 깊이 회의(Codex 함께)' }) : null,
    DEEP ? h('option', { value: 'd', text: '깊이 회의만(저장소·Codex)' }) : null,
    h('option', { value: 'db', text: '토론 (Claude 역할 셋이 실시간으로' + (DEEP ? ' + Codex 합류)' : ')') }));
  const newQuick = { get checked() { return newMode.value === 'q' || newMode.value === 'qd'; } };
  const newDeep = { get checked() { return DEEP && newMode.value !== 'q'; } };
  const startBtn = h('button', { cls: 'sx-btn pri', text: '회의 시작', disabled: true });
  const sideList = h('div', { cls: 'lr-mlist', text: '회의 목록을 불러오는 중…' });
  const kindBar = h('div', { cls: 'lr-kinds' });
  const topMsg = h('div', { cls: 'lr-msg' });
  const findIn = h('input', { type: 'search', placeholder: (ORIGIN ? '원작·' : '') + '각색 문서·회의 기록 찾기', style: 'width:100%' });
  const findSc = h('select', { style: 'margin-top:5px;width:100%' }, (ORIGIN ? ['전체', '원작', '각색', '회의'] : ['전체', '각색', '회의']).map(x => h('option', { value: x, text: x })));
  const findOut = h('div', { cls: 'lr-hits' });
  const refBox = h('div', { text: '' });
  const epBox = h('div', { cls: 'lr-chips' });
  const main = h('div', { cls: 'lr-main' });
  /* 칸 폭 손잡이: 칸 사이 세로줄을 끌면 왼쪽 목록·오른쪽 작업 공간 폭이 바뀐다.
     두 번 누르면 처음 폭. 이 기기에 기억(lr_w). 좁은 화면(1280px 이하)에서는 칸이 아래로 내려가므로 손잡이를 숨긴다. */
  const LRW = { L: 270, R: 320 }, LRMIN = { L: 180, R: 220 };
  let lrw = {}; try { lrw = JSON.parse(localStorage.getItem('lr_w') || '{}') || {}; } catch (e) { }
  const lrApply = el => { el = el || root.querySelector('.lr3'); if (!el) return; el.style.setProperty('--lrL', (lrw.L || LRW.L) + 'px'); el.style.setProperty('--lrR', (lrw.R || LRW.R) + 'px'); };
  const lrSave = () => { try { localStorage.setItem('lr_w', JSON.stringify(lrw)); } catch (e) { } };
  function grip(side) {
    const g = h('div', { cls: 'lr-grip', title: '끌어서 칸 폭 조절 · 두 번 누르면 처음 폭', role: 'separator', 'aria-orientation': 'vertical' }, h('span'));
    g.addEventListener('pointerdown', e => {
      e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('on'); document.body.classList.add('lr-drag');
      const box = g.parentNode, x0 = e.clientX, w0 = lrw[side] || LRW[side];
      const maxW = () => Math.max(LRMIN[side], box.clientWidth - (side === 'L' ? (lrw.R || LRW.R) : (lrw.L || LRW.L)) - 380);
      const mv = ev => { const dx = ev.clientX - x0; lrw[side] = Math.round(Math.min(maxW(), Math.max(LRMIN[side], side === 'L' ? w0 + dx : w0 - dx))); lrApply(box); };
      const up = () => { g.classList.remove('on'); document.body.classList.remove('lr-drag'); g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); lrSave(); };
      g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    });
    g.addEventListener('dblclick', () => { delete lrw[side]; lrSave(); lrApply(g.parentNode); });
    return g;
  }
  const wsBox = h('div', { cls: 'lr-ws' });
  const wsTools = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px' });
  root.replaceChildren(h('div', { cls: 'lr3' },
    h('div', { cls: 'lr-col lr-left' },
      card('새 회의', newTopic, h('div', { style: 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap' }, newMode, startBtn), topMsg),
      card('회의', kindBar, sideList),
      card('자료 찾기', findIn, findSc, findOut),
      card('관련 과거 분석·작가 의견', h('div', { cls: 'sx-note', text: '넣어 둔 분석표에서 이 회의 주제와 겹치는 줄입니다. 원문 그대로, 상태는 작가가 정한 것만.' }), refBox),
      card('이 회의에 나온 화', epBox)),
    grip('L'), main, grip('R'),
    h('div', { cls: 'lr-right' }, h('div', { cls: 'lr-sticky' },
      card('작업 공간 · 회의에서 담은 것', h('div', { cls: 'sx-note', text: '답에서 고른 부분만 담깁니다. 상태를 바꾸고 고치고 합친 뒤 설계판으로 넘기세요. 고칠 때마다 이전 글이 남습니다.' }), wsTools, wsBox)))));
  lrApply();
  let findT = 0;
  const doFind = () => { clearTimeout(findT); findT = setTimeout(async () => {
    const q = findIn.value.trim(); findOut.replaceChildren();
    if (q.length < 2) return;
    findOut.append(h('div', { cls: 'sx-note', text: '찾는 중… (처음 한 번은 자료를 읽느라 몇 초 걸립니다)' }));
    const l = await buildIndex(); const hits = search(l, q, findSc.value, 12);
    findOut.replaceChildren();
    if (!hits.length) { findOut.append(h('div', { cls: 'sx-note', text: '찾지 못했습니다' })); return; }
    hits.forEach(x => findOut.append(h('button', { cls: 'r', onclick: () => showSource(x.ref) }, h('b', { text: x.ref }), x.snippet.replace(/\s+/g, ' ').slice(0, 140))));
  }, 300); };
  findIn.addEventListener('input', doFind); findSc.addEventListener('change', doFind);

  /* ---------- 연결 ---------- */
  const use = name => Promise.race([
    window.claude.use(name).catch(() => null),
    sleep(65000).then(() => null)]);
  const [db, sample, comments] = await Promise.all([use('db'), use('sample'), use('comments')]);
  if (!db) { sideList.textContent = '비공개 저장소에 연결하지 못했습니다. 페이지를 새로 고쳐 주세요.'; return; }
  let limits = null;
  if (sample) limits = await sample.limits().catch(() => null);
  const canTools = !!(limits && limits.tools);

  const S = { meetings: new Map(), cur: '', posts: new Map(), unsub: null, live: new Map(), ctl: null, reTo: '' };

  /* ---------- 자료 찾기 (원작·각색 문서·회의 기록, 이 페이지 안에서) ---------- */
  let INDEX = null, INDEXING = null;
  function chunk(ref, text, size) {
    const out = [], t = text.replace(/[ \t ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (!t) return out;
    const n = Math.max(1, Math.ceil(t.length / size));
    for (let i = 0; i < n; i++) out.push({ ref: n > 1 ? ref + ' (' + (i + 1) + '/' + n + ')' : ref, base: ref, i, n, text: t.slice(i * size, (i + 1) * size) });
    return out;
  }
  async function buildIndex() {
    if (INDEX) return INDEX;
    if (INDEXING) return INDEXING;
    INDEXING = (async () => {
      const list = [];
      // 각색 문서: 이 페이지의 탭들 (AI 회의·설계판 제외)
      document.querySelectorAll('.pane').forEach(p => {
        if (p.id === 'pane-meet' || p.id === 'pane-board') return;
        const t = (p.querySelector('h2') || {}).textContent || p.id;
        list.push(...chunk('각색 문서 「' + t.trim().slice(0, 40) + '」', p.textContent || '', 1500));
      });
      // 원작 본문: ../원작/원작.json {"1": "원작 1화 본문", ...} — 오리지널 작품이거나 파일이 없으면 건너뜀
      if (ORIGIN) {
        try {
          const r = await fetch('../원작/' + encodeURIComponent('원작.json'), { cache: 'force-cache' });
          if (r.ok) {
            const o = await r.json();
            Object.keys(o || {}).filter(k => /^\d+$/.test(k)).sort((x, y) => x - y)
              .forEach(k => list.push(...chunk('원작 ' + (+k) + '화', String(o[k] || ''), 1500)));
          }
        } catch (e) { /* 원작 자료 없음 */ }
      }
      // 회의 기록
      try {
        const r = await fetch('../meet/meetings.json', { cache: 'no-store' });
        if (r.ok) {
          const m = await r.json();
          Object.keys(m.files || {}).forEach(p => list.push(...chunk('회의 기록 ' + p, (m.files[p] || {}).text || '', 1500)));
        }
      } catch (e) { /* 없음 */ }
      // 작가가 준 매출 자료(craft/매출_자료.json)가 있으면 함께 찾는다(없으면 건너뜀)
      try {
        const r = await fetch('../craft/' + encodeURIComponent('매출_자료.json'), { cache: 'no-store' });
        if (r.ok) {
          const d = await r.json(), v = d.rev || {}, won = n => (typeof n === 'number' ? n.toLocaleString('ko-KR') + '원' : '');
          const head = ['출처: ' + (v.src || ''), '회차 창: ' + (v.rule || '')]
            .concat((v.notes || []).map(n => Array.isArray(n) ? n[0] + ': ' + n[1] + (n[2] ? ' (' + n[2] + ')' : '') : String(n)));
          list.push(...chunk('매출 자료 「읽는 법·분석」', head.join('\n'), 1500));
          const rows = Object.keys(d.rows || {}).sort((a, b) => a - b).map(k => { const x = d.rows[k];
            return k + '화 매출 회차별 공개 ' + (x.date || '') + ' · 본식날 하루 ' + won(x.revenue) + ' · 공개 사흘 ' + won(x.rev_3d) + ' · 회차 창 ' + (x.rev_days || '') + '일 합계 ' + won(x.rev_win); });
          list.push(...chunk('매출 자료 「회차별 매출」', rows.join('\n'), 1500));
          const mon = Object.keys(v.monthly || {}).sort().map(k => k + ' 월매출 ' + won(v.monthly[k]));
          if (mon.length) list.push(...chunk('매출 자료 「월별 매출」', mon.join('\n'), 1500));
          const ev = (d.events || []).map(e => (e.ep ? e.ep + '화 ' : '') + (e.date || '') + ' ' + (e.type || '') + ': ' + (e.note || ''));
          if (ev.length) list.push(...chunk('매출 자료 「사건」', ev.join('\n'), 1500));
        }
      } catch (e) { /* 없음 */ }
      try {
        const r = await fetch('../craft/' + encodeURIComponent('매출_엔딩에피소드구조.json'), { cache: 'no-store' });
        if (r.ok) {
          const d = await r.json(), rows = k => (d[k] || []).map(x => Array.isArray(x) ? x.join(' · ') : String(x)).join('\n');
          list.push(...chunk('매출 분석 「매출로 본 엔딩·에피소드 구조」(Claude 분석 · 확정 아님)', [d.note, d.rule, rows('ending_patterns'), rows('endings_up'), rows('endings_down'), rows('endings_exception'), rows('episode_patterns'), rows('episodes'), rows('limits')].join('\n'), 1500));
        }
      } catch (e) { /* 없음 */ }
      INDEX = list;
      return list;
    })();
    return INDEXING;
  }
  const JOSA = /(으로|에서|에게|까지|부터|처럼|보다|이랑|하고|은|는|이|가|을|를|의|에|로|와|과|도|만|랑)$/;
  function terms(q) {
    const out = new Set();
    String(q || '').split(/[\s,.;:!?·"'“”‘’「」『』()\[\]{}<>…~\/\\|-]+/).forEach(w => {
      if (w.length < 2) return;
      out.add(w);
      const s = w.replace(JOSA, '');
      if (s.length >= 2) out.add(s);
    });
    return [...out].slice(0, 12);
  }
  function search(list, q, scope, limit) {
    const ts = terms(q);
    if (!ts.length) return [];
    const sc = scope && scope !== '전체' ? scope : '';
    const scored = [];
    for (const c of list) {
      if (sc && !c.ref.startsWith(sc === '각색' ? '각색' : sc === '회의' ? '회의' : '원작')) continue;
      let s = 0, hit = 0;
      for (const t of ts) {
        let k = 0, i = c.text.indexOf(t);
        while (i >= 0 && k < 6) { k++; i = c.text.indexOf(t, i + t.length); }
        if (k) { hit++; s += k * Math.min(t.length, 6); }
      }
      if (s) scored.push({ c, s: s * (1 + hit / ts.length) });
    }
    scored.sort((a, b) => b.s - a.s);
    return scored.slice(0, limit || 8).map(({ c }) => {
      let at = -1;
      for (const t of ts) { const i = c.text.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
      const from = Math.max(0, at - 120);
      return { ref: c.ref, snippet: (from ? '…' : '') + c.text.slice(from, from + 380) + '…' };
    });
  }
  function readRef(list, ref) {
    const r = String(ref || '').trim();
    let i = list.findIndex(c => c.ref === r);
    if (i < 0) i = list.findIndex(c => c.base === r || c.ref.startsWith(r));
    if (i < 0) throw new Error('그런 자료 위치가 없습니다: ' + r + ' (search_sources 가 돌려준 ref 를 그대로 쓰세요)');
    const c = list[i], nx = list[i + 1];
    let t = c.ref + '\n' + c.text;
    if (nx && nx.base === c.base) t += '\n\n' + nx.ref + '\n' + nx.text;
    return t.slice(0, 6000);
  }
  // 점검용(화면 동작에는 쓰지 않음): 자료 찾기가 원작·각색·회의 기록을 읽었는지 확인
  window.__liveRoomCheck = { count: () => buildIndex().then(l => l.length), search: (q, sc) => buildIndex().then(l => search(l, q, sc || '전체', 3)) };
  const TOOLS = [
    {
      name: 'search_sources',
      description: (ORIGIN ? ORANGE + ', ' : '') + '각색 웹툰 문서(글콘티·설정·편성), 공동 작가실 회의 기록, 작가가 준 매출 자료(있으면)에서 낱말로 찾는다. 결과는 [{ref, snippet}] 최대 8개. 근거가 필요할 때 먼저 쓴다.',
      inputSchema: { type: 'object', properties: { query: { type: 'string', description: '찾을 낱말들(인물·사건·장소 이름 등, 띄어쓰기로 여러 개)' }, scope: { type: 'string', enum: ['전체', '원작', '각색', '회의'] } }, required: ['query'] },
      async execute(input) { const l = await buildIndex(); return search(l, String(input.query || ''), String(input.scope || '전체'), 8); }
    },
    {
      name: 'read_source',
      description: 'search_sources 가 돌려준 ref 위치의 본문(약 3000자)을 읽는다. ' + (ORIGIN ? '원작 화수 인용이나 ' : '') + '각색 설정 확인에 쓴다.',
      inputSchema: { type: 'object', properties: { ref: { type: 'string' } }, required: ['ref'] },
      async execute(input) { const l = await buildIndex(); return readRef(l, input.ref); }
    }
  ];

  const RULES = [
    '너는 웹툰 《' + TITLE + '》 ' + (ORIGIN ? '각색 ' : '') + '공동 작가실의 Claude다. ' + (ORIGIN ? '각색·' : '') + '콘티 작가와 실시간으로 대화하며 스토리를 함께 만든다.',
    '판단 순서: 1) 다음 화를 결제하고 싶게 만드는 재미 2) ' + HERO + '의 성장과 통쾌한 보상 3) 독자가 좋아할 캐릭터 4) 기대를 쌓고 터뜨리는 보상 5) 완결까지 끌고 갈 중심 스토리 6) 재독에서 살아나는 복선 7) 설정 정합성.',
    ORIGIN
      ? '- 판단 기준은 현재 웹툰 각색판(나온 웹툰 원고·글콘티와 작가 확정 설정)이다. 원작' + (W.originKind ? '(' + W.originKind + ')' : '') + '은 참고 자료일 뿐이라, 각색이 원작과 다르다는 이유만으로 오류·충돌로 지적하지 않는다. 원작과의 차이는 각색판 안에서 앞뒤가 어긋나거나 쓰지 않은 원작 재료가 쓸모 있을 때만 말한다.'
      : '- 이 작품은 원작이 없는 오리지널이다. 판단 기준은 나온 웹툰 원고·글콘티와 작가 확정 설정이다.',
    ORIGIN ? '- 원작 사실, 각색 확정(공개 원고·작가 승인), 너의 제안을 구별해 적는다. 무엇도 확정하지 않는다(작가가 정한다).'
      : '- 확정(공개 원고·작가 승인)과 너의 제안을 구별해 적는다. 무엇도 확정하지 않는다(작가가 정한다).',
    '- 근거가 필요하면 search_sources / read_source 로 ' + (ORIGIN ? '원작·' : '') + '각색 문서·회의 기록을 찾아 화수와 위치를 밝힌다. 찾지 못한 것은 추측이라고 밝힌다.',
    '- 구체적인 사건·인물의 선택·결과·장면으로 말한다. 작가 말을 되풀이하거나 다른 의견에 동조만 하지 않는다. 다른 의견은 독립적으로 비평하고 더 나은 대안을 낸다.',
    '- 화면에 보이는 모든 글은 한국어로만 쓴다. 자료를 찾기 전후의 혼잣말·작업 메모(예: 무엇을 읽겠다)는 쓰지 말고, 도구를 쓸 때는 말없이 쓴 뒤 답만 쓴다.',
    '- 한국어로, 군더더기 없이. 선택지가 필요하면 2~3개를 행동·결과로 비교하고 추천 하나를 밝힌다. 마크다운 표는 쓰지 말고 짧은 제목과 목록을 쓴다.'
  ].join('\n');
  // 작가 질문함의 답(확정·생각 메모·나중에)을 매 요청마다 덧붙인다
  const rulesNow = () => { try { const n = X && X.asks && X.asks.notes ? X.asks.notes() : ''; let i = ''; try { i = X && X.ideas && X.ideas.notes ? X.ideas.notes() : ''; } catch (e) { } return [RULES, n, i].filter(Boolean).join('\n\n'); } catch (e) { return RULES; } };

  // 토론 역할 글은 「Claude(편집자 역할)」처럼, 깊이 회의는 「Claude(깊이 회의)」로 구분한다
  function nameOf(p) {
    if (p.who === 'Claude' && p.role) return 'Claude(' + p.role + (p.role === '정리' ? '' : ' 역할') + ')';
    if (p.who === 'Claude' && p.via === 'deep') return 'Claude(깊이 회의)';
    return p.who || '작가';
  }
  function transcript(meeting, posts, upto) {
    const lines = [];
    for (const p of posts) {
      if (p.del || (upto && p.id === upto.id)) continue;
      if (p.st === 'working' && !p.text) continue;
      const who = nameOf(p);
      lines.push('[' + who + ' · ' + when(p.ts) + ']\n' + String(p.text || '').slice(0, 6000));
    }
    let t = lines.join('\n\n');
    if (t.length > 70000) t = '…(앞부분 생략)\n' + t.slice(-70000);
    return t;
  }
  async function buildPrompt(meeting, posts, post) {
    let refs = '';
    try {
      const l = await buildIndex();
      const hits = search(l, post.text + ' ' + (meeting.topic || ''), '전체', 6);
      if (hits.length) refs = hits.map(x => '- ' + x.ref + ': ' + x.snippet.replace(/\s+/g, ' ')).join('\n');
    } catch (e) { /* 자료 없이 */ }
    return [
      rulesNow(),
      '',
      '=== 회의 주제 ===',
      meeting.topic || '',
      '',
      '=== 지금까지 대화 (오래된 것부터) ===',
      transcript(meeting, posts, post) || '(아직 없음)',
      '',
      refs ? '=== 자동으로 찾은 관련 자료 (더 필요하면 도구로 찾아라) ===\n' + refs + '\n' : '',
      '=== 지금 답할 것 ===',
      '작가: ' + post.text,
      '',
      '위 대화를 이어서 작가에게 바로 답하라. 끝에 「작업 중 제안 · 확정 아님」을 한 줄로 붙인다.'
    ].join('\n');
  }

  /* ---------- 저장 ---------- */
  async function savePost(p) { await db.doc('talk/' + p.id).set(p); }
  async function setPart(mid, field, val) {
    const m = S.meetings.get(mid) || {};
    const v = Object.assign({}, m[field] || {}, val, { at: Date.now() });
    try { await db.doc('live/' + mid).update({ [field]: v, upd: Date.now() }); }
    catch (e) { say('진행 상태를 저장하지 못했습니다(' + (e && e.code || e) + ')', true); }
  }
  let msgTimer = null;
  function say(t, bad, box) {
    const el = box || (main.querySelector('.msg') || topMsg);
    el.textContent = t; el.className = 'lr-msg msg' + (bad ? ' bad' : '');
    clearTimeout(msgTimer);
    if (!bad) msgTimer = setTimeout(() => { if (el.textContent === t) el.textContent = ''; }, 12000);
  }

  /* ---------- Claude 바로 답 ---------- */
  const ERR = {
    not_granted: '이 화면이 Claude를 쓰도록 허락되지 않았습니다(허락 창에서 「허용」을 누르면 됩니다)',
    rate_limited: 'Claude 사용량 한도나 호출이 너무 많습니다. 조금 뒤 다시 누르세요',
    sampling_disabled: '이 계정에서 화면 안 Claude 호출을 쓸 수 없습니다',
    session_expired: 'Claude 로그인이 끝났습니다. 다시 로그인해 주세요',
    prompt_too_large: '대화가 너무 길어 한 번에 보낼 수 없습니다. 새 회의로 나눠 주세요',
    refused: 'Claude가 이 요청에 답하지 않았습니다. 표현을 바꿔 다시 물어 주세요',
    empty_completion: 'Claude가 빈 답을 냈습니다. 다시 물어 주세요',
    upstream_error: '연결이 끊겼습니다. 다시 누르면 다시 묻습니다',
    cancelled: '멈춤'
  };
  async function runQuick(mid, post) {
    const meeting = S.meetings.get(mid);
    if (!sample) { await setPart(mid, 'p_quick', { st: 'failed', err: '이 화면에서는 Claude를 바로 부를 수 없습니다(Claude 앱·claude.ai 안에서 열어 주세요)' }); return; }
    const q = { id: rid('q'), m: 'live/' + mid, who: 'Claude', via: 'quick', to: [], text: '', ts: Date.now(), re: post.id, st: 'working' };
    S.live.set(q.id, q); renderPosts();
    await setPart(mid, 'p_quick', { st: 'working', err: '', post: post.id });
    S.ctl = new AbortController();
    renderComposer();
    const posts = [...S.posts.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));
    try {
      const opts = { signal: S.ctl.signal, cache: false, modelTier: 'complex', onText: ({ text }) => { q.text = text; paintLive(q); } };
      const input = await withPics(mid, await buildPrompt(meeting, posts, post), opts);
      if (canTools) opts.tools = TOOLS;
      const r = await sample(input, opts);
      q.text = r.text + (r.truncated ? '\n\n(길이 제한으로 여기서 끊겼습니다 — 「이어서」라고 물어 주세요)' : '');
      q.st = 'done'; q.tier = r.modelTierApplied || '';
      await savePost(q);
      await setPart(mid, 'p_quick', { st: 'done', err: '' });
    } catch (e) {
      const code = (e && e.code) || 'upstream_error';
      q.text = (e && e.text) || q.text || '';
      q.st = 'error'; q.err = (ERR[code] || code) + (code !== 'cancelled' && e && e.message ? ' [' + code + ']' : '');
      try { await savePost(q); } catch (x) { /* 화면에는 남김 */ }
      await setPart(mid, 'p_quick', { st: code === 'cancelled' ? 'done' : 'failed', err: code === 'cancelled' ? '작가가 멈춤' : q.err });
    } finally {
      S.live.delete(q.id); S.ctl = null; renderComposer(); renderPosts();
    }
  }

  /* ---------- 토론 모드 ----------
     역할 셋은 모두 같은 Claude(작가 구독)다. 화면에 「Claude · 역할」로 밝힌다. 다른 AI 의견(WORK.deep 일 때)은 Codex·ChatGPT(붙여 넣기)·Claude 깊이 회의 글이다.
     시작: 1라운드 독립 의견(같은 라운드의 다른 역할 글은 보지 않음) → 2라운드 반박(이름을 지목해 반박하거나 설득된 점을 밝힘) → 정리.
     작가가 끼어들면 그 말에 한 바퀴, 다른 AI 글이 도착하면 그 글에 한 바퀴(자동 켜짐일 때, 이 화면이 열려 있을 때만). */
  const ROLES = [
    { k: 'ed', name: '상업 편집자', brief: '상업 웹툰 편집자의 눈으로 본다. 다음 화 결제 동력, ' + HERO + '의 성장과 통쾌한 보상, 기대를 쌓고 터뜨리는 타이밍, 끝 컷 후킹이 최우선이다.' },
    { k: 'canon', name: '설정·캐릭터 검수', brief: '현재 웹툰' + (ORIGIN ? ' 각색판' : '') + '(공개 원고·글콘티)과 작가 확정 설정, 인물의 말투·가치관을 지키는 눈으로 본다. ' + (ORIGIN ? '원작과 다른 것은 각색이므로 충돌로 보지 않는다. ' : '') + '근거는 도구로 찾아 화수로 밝히고, 부딪히면 「기존 설정과 충돌: 무엇, 근거」로 적는다. 재미를 깎는 반대가 아니라 설정 안에서 더 재미있는 길을 찾는다.' },
    { k: 'contra', name: '반대 의견', brief: '일부러 반대편에 선다. 가장 그럴듯한 안(작가 안 포함)에서 독자가 실제로 실망할 지점을 찾아 공격하고, 그 대신 더 재미있는 구체적 대안 하나를 낸다. 반대를 위한 반대는 하지 않는다.' }
  ];
  // 사용량을 아끼려고 자동 반박·한 바퀴 더·작가 끼어들기를 합쳐 한 회의의 토론은 3라운드까지
  const MAX_ROUNDS = 3;
  const debRounds = () => Math.max(0, ...allPosts().filter(p => p.via === 'debate').map(p => p.round || 0));
  const OTHER = p => p && p.text && !p.del && p.st !== 'error' && (p.who === 'Codex' || p.who === 'ChatGPT' || (p.who === 'Claude' && p.via === 'deep'));
  S.debating = false; S.debStop = false; S.jump = null; // jump: 토론 중 작가가 끼어든 글(지금 쓰는 역할이 끝나면 역할들이 먼저 답함)
  async function setDebate(mid, patch) {
    const m = S.meetings.get(mid) || {};
    const d = Object.assign({}, m.debate || {}, patch);
    m.debate = d;
    try { await db.doc('live/' + mid).update({ debate: d, upd: Date.now() }); } catch (e) { /* 화면에는 남김 */ }
    return d;
  }
  async function debatePrompt(meeting, posts, role, round, task, hideRound) {
    const seen = posts.filter(p => !(hideRound && p.via === 'debate' && p.round === hideRound));
    let refs = '';
    try {
      const l = await buildIndex();
      const hits = search(l, (meeting.topic || '') + ' ' + task.slice(0, 200), '전체', 5);
      if (hits.length) refs = hits.map(x => '- ' + x.ref + ': ' + x.snippet.replace(/\s+/g, ' ')).join('\n');
    } catch (e) { /* 자료 없이 */ }
    return [
      rulesNow(), '',
      '=== 이번 토론에서 너의 역할: ' + role.name + ' ===', role.brief,
      '너는 같은 Claude가 맡은 세 역할(상업 편집자 · 설정·캐릭터 검수 · 반대 의견) 중 하나다. 역할에 충실하되 사실을 지어내지 않는다.', '',
      '=== 회의 주제 ===', meeting.topic || '', '',
      '=== 지금까지 토론 (오래된 것부터) ===', transcript(meeting, seen, null) || '(아직 없음)', '',
      refs ? '=== 자동으로 찾은 관련 자료 (더 필요하면 도구로 찾아라) ===\n' + refs + '\n' : '',
      '=== 지금 할 것 (' + round + '라운드) ===', task, '',
      '마크다운 표는 쓰지 말고 짧게. 끝에 「작업 중 제안 · 확정 아님」을 붙이지 않는다(토론 글이므로).'
    ].join('\n');
  }
  async function runRole(mid, role, round, task, hideRound, re) {
    const meeting = S.meetings.get(mid);
    const q = { id: rid('b'), m: 'live/' + mid, who: 'Claude', via: 'debate', role: role.name, round, to: [], text: '', ts: Date.now(), re: re || '', st: 'working' };
    S.live.set(q.id, q); renderPosts();
    S.ctl = new AbortController(); renderComposer();
    try {
      const posts = allPosts().filter(p => p.id !== q.id && !(p.st === 'working' && !p.text));
      const opts = { signal: S.ctl.signal, cache: false, modelTier: 'complex', onText: ({ text }) => { q.text = text; paintLive(q); } };
      const input = await withPics(mid, await debatePrompt(meeting, posts, role, round, task, hideRound), opts);
      if (canTools) opts.tools = TOOLS;
      const r = await sample(input, opts);
      q.text = r.text + (r.truncated ? '\n\n(길이 제한으로 끊김)' : ''); q.st = 'done';
      await savePost(q); S.posts.set(q.id, q);
      return true;
    } catch (e) {
      const code = (e && e.code) || 'upstream_error';
      q.text = (e && e.text) || q.text || ''; q.st = 'error';
      q.err = (ERR[code] || code) + (code !== 'cancelled' && e && e.message ? ' [' + code + ']' : '');
      if (q.text || code !== 'cancelled') { try { await savePost(q); S.posts.set(q.id, q); } catch (x) { /* 화면에만 */ } }
      if (code === 'cancelled') S.debStop = true; else say(q.err, true);
      return false;
    } finally { S.live.delete(q.id); S.ctl = null; renderComposer(); renderPosts(); }
  }
  // mode: start(새 토론) · more(작가 말 또는 한 바퀴 더) · react(다른 AI 글 도착)
  async function runDebate(mid, anchor, mode) {
    if (!sample) { say('이 화면에서는 Claude를 부를 수 없어 토론을 열 수 없습니다(Claude 앱·claude.ai 안에서 열어 주세요)', true); return; }
    if (S.debating || S.ctl) { say('토론이 아직 진행 중입니다. 끝나거나 멈춘 뒤 다시 하세요', true); return; }
    let round = debRounds();
    if (round >= MAX_ROUNDS || (mode === 'start' && round + 2 > MAX_ROUNDS)) { say('토론은 회의마다 ' + MAX_ROUNDS + '라운드까지입니다(지금 ' + round + '라운드). 더 필요하면 새 회의로 여세요', true); return; }
    S.debating = true; S.debStop = false; renderHead();
    const m = S.meetings.get(mid) || {};
    const d0 = m.debate || {};
    await setDebate(mid, { on: true, ts: d0.ts || Date.now(), auto: d0.auto !== false, st: 'working', reacted: d0.reacted || {} });
    await setPart(mid, 'p_quick', { st: 'working', err: '', note: '토론 진행 중' });
    const who = anchor ? nameOf(anchor) : '';
    try {
      if (mode === 'start') {
        round += 1;
        for (const role of ROLES) {
          if (S.debStop || S.jump) break;
          await runRole(mid, role, round, '독립 의견. 이번 라운드의 다른 역할 글은 아직 보지 못했다. 너의 역할 관점에서 이 주제에 대한 안을 낸다: 핵심 주장 한 줄 → 구체적인 사건·선택·결과(장면이 그려질 만큼) → 근거(' + EPREF + ') → 이 안의 약점 하나를 스스로. 400~700자.', round, anchor && anchor.id);
        }
        if (!S.debStop && !S.jump) {
          round += 1;
          for (const role of ROLES) {
            if (S.debStop || S.jump) break;
            await runRole(mid, role, round, '반박. 앞 라운드의 다른 참여자(다른 역할의 Claude, 그리고 있다면 ' + (DEEP ? 'Codex·ChatGPT·Claude 깊이 회의·' : '') + '작가) 글을 읽었다. 반드시 한 명 이상을 이름으로 지목해 가장 약한 점을 반박하거나, 설득됐다면 무엇에 설득됐는지 밝히고 입장을 고쳐라. 동조만 하지 마라. 이미 나온 말은 되풀이하지 않는다. 끝에 「지금 내 입장:」 한 줄. 300~600자.', 0, '');
          }
        }
      } else {
        round += 1;
        const task = mode === 'react'
          ? '새로 들어온 ' + who + '의 의견에 너의 역할 관점에서 답한다: 동의하는 점 하나, 반박하는 점 하나(구체적인 사건·근거로), 그래서 네 입장이 바뀌었는지. 다른 역할과 같은 말을 되풀이하지 않는다. 250~500자.'
          : (anchor ? '작가가 방금 이렇게 말했다: 「' + String(anchor.text || '').slice(0, 800) + '」 이 말에 너의 역할 관점에서 답하면서, 앞의 다른 참여자와 갈리는 지점을 분명히 하라. 동조만 하지 마라. 끝에 「지금 내 입장:」 한 줄. 250~500자.'
            : '토론을 한 바퀴 더 한다. 앞 라운드에서 아직 풀리지 않은 쟁점 하나를 골라 너의 역할 관점에서 밀어붙이거나, 설득된 점을 밝히고 입장을 고쳐라. 끝에 「지금 내 입장:」 한 줄. 250~500자.');
        for (const role of ROLES) {
          if (S.debStop || S.jump) break;
          await runRole(mid, role, round, task, 0, anchor && anchor.id);
        }
      }
      // 토론 중에 작가가 끼어들면: 남은 차례를 접고 역할 셋이 그 말에 먼저 답한 뒤 정리
      while (S.jump && !S.debStop && round < MAX_ROUNDS) {
        const a = S.jump; S.jump = null; round += 1;
        say('작가 질문에 역할들이 먼저 답합니다');
        for (const role of ROLES) {
          if (S.debStop || S.jump) break;
          await runRole(mid, role, round, '작가가 토론 도중에 끼어들어 이렇게 말했다: 「' + String(a.text || '').slice(0, 800) + '」 하던 이야기보다 이 말에 먼저, 너의 역할 관점에서 답하라. 질문이면 답을 먼저 한 줄로, 그다음 근거(' + EPREF + ')와 구체적인 사건·선택·결과. 앞의 다른 참여자와 갈리는 지점이 있으면 밝힌다. 동조만 하지 마라. 끝에 「지금 내 입장:」 한 줄. 250~500자.', 0, a.id);
        }
      }
      if (!S.debStop) await runRole(mid, { k: 'sum', name: '정리', brief: '토론 진행자. 어느 편도 들지 않고, 대화에 있는 말만으로 정리한다.' }, round,
        '토론을 정리하라. 형식:\n## 합의된 것\n## 대립하는 것 (누가 어떤 입장인지, 근거와 함께)\n## 입장을 바꾼 참여자 (누가 무엇 때문에)\n## 작가가 정할 것 (선택지 2~3개를 행동·결과로)\n역할 셋은 모두 같은 Claude라는 점을 잊지 말고, ' + (DEEP ? 'Codex·ChatGPT·' : '') + '작가의 말은 그대로 구분해 적는다. 대화에 없는 내용을 지어내지 않는다.', 0, '');
    } finally {
      S.debating = false; S.jump = null;
      await setDebate(mid, { st: S.debStop ? 'stopped' : 'done', last: Date.now() });
      await setPart(mid, 'p_quick', { st: 'done', err: S.debStop ? '작가가 멈춤' : '', note: '토론 ' + round + '라운드까지' });
      S.debStop = false; renderHead(); renderComposer();
    }
  }
  // 다른 AI 글(WORK.deep)이 새로 오면 한 바퀴 반박(자동 켜짐 · 이 화면이 보일 때만 · 글 하나에 한 번)
  let reactT = 0;
  function maybeReact() {
    clearTimeout(reactT);
    reactT = setTimeout(async () => {
      const mid = S.cur, m = S.meetings.get(mid);
      if (!DEEP) return;
      if (!m || !m.debate || !m.debate.on || m.debate.auto === false) return;
      if (debRounds() >= MAX_ROUNDS) return;
      if (S.debating || S.ctl || document.visibilityState !== 'visible' || root.offsetParent === null) return;
      const done = m.debate.reacted || {};
      const p = allPosts().find(x => OTHER(x) && (x.ts || 0) > (m.debate.ts || 0) && !done[x.id]);
      if (!p) return;
      await setDebate(mid, { reacted: Object.assign({}, done, { [p.id]: Date.now() }) });
      say(nameOf(p) + ' 의견이 도착해 토론 역할들이 답합니다');
      runDebate(mid, p, 'react');
    }, 1500);
  }

  /* ---------- 깊이 회의 (WORK.deep === true 일 때만) ----------
     1순위: Claude Code Remote 연결로 예약 작업(WORK.deepTrigger)을 1분 안에 한 번 실행되게 건다.
     2순위: 아티팩트 댓글로 마지막에 게시한 Claude 세션을 깨운다.
     3순위: pending 으로 남겨 다음 예약 실행이 처리. */
  const DEEP_TRIGGER = DEEP && typeof W.deepTrigger === 'string' ? W.deepTrigger : '';
  const REMOTE = 'Claude Code Remote';
  const MCP_ERR = {
    server_not_connected: 'Claude Code Remote 연결이 없습니다(claude.ai 설정 → 커넥터)',
    needs_reauth: 'Claude Code Remote 연결이 만료됐습니다(claude.ai 설정 → 커넥터에서 다시 연결)',
    not_in_manifest: '이 화면에 예약 작업 실행을 허락하지 않았습니다(다시 누르고 「허용」)',
    approval_required: '예약 작업 실행 허락이 필요합니다(다시 누르고 「허용」)',
    blocked_by_policy: '이 화면에서는 예약 작업을 실행할 수 없습니다',
    held_export: '이 화면에서는 연결 도구를 쓸 수 없습니다',
    not_granted: '이 화면에서는 연결 도구를 쓸 수 없습니다',
    capability_disabled: '이 화면에서는 연결 도구를 쓸 수 없습니다',
    tool_error: '예약 작업 실행이 거절됐습니다'
  };
  async function deepViaTrigger(mid, post) {
    if (!DEEP_TRIGGER) return '예약 작업이 설정되지 않았습니다';
    const mcp = await use('mcp');
    if (!mcp) return '이 화면에서는 연결 도구(mcp)를 쓸 수 없습니다';
    const at = new Date(Math.ceil((Date.now() + 30000) / 60000) * 60000);
    try {
      await mcp.callTool(REMOTE, 'update_trigger', { trigger_id: DEEP_TRIGGER, run_once_at: at.toISOString().replace(/\.\d{3}Z$/, 'Z'), enabled: true }, { cache: false });
    } catch (e) {
      const code = (e && e.code) || 'upstream_error';
      return (MCP_ERR[code] || ('예약 작업을 걸지 못했습니다(' + code + ')')) + (code === 'tool_error' && e.message ? ': ' + String(e.message).slice(0, 160) : '');
    }
    const hhmm = at.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    await setPart(mid, 'p_deep', { st: 'asked', err: '', post: post.id, via: 'trigger', note: hhmm + '에 깊이 회의 담당 세션이 시작합니다(보통 1~2분, 원문 확인·Codex 부르기까지 수 분)', pending: 1 });
    return '';
  }
  async function runDeep(mid, post, anchorEl) {
    if (!DEEP) return false;
    const meeting = S.meetings.get(mid);
    const trigErr = await deepViaTrigger(mid, post);
    if (!trigErr) {
      if ((meeting.p_codex || {}).st !== 'done') await setPart(mid, 'p_codex', { st: 'asked', err: '', note: '깊이 회의 세션이 Codex를 부릅니다', post: post.id });
      return true;
    }
    let reason = '';
    if (!comments) reason = '이 화면에서는 Claude 세션을 부를 수 없습니다(comments 사용 불가)';
    else {
      const can = await comments.canSendToClaude().catch(() => 'off');
      if (can !== 'available') reason = ({ no_session: '지금 받을 수 있는 Claude 세션이 없습니다', writers_only: '편집 권한이 있는 사람만 부를 수 있습니다', off: '이 화면에서는 Claude 세션을 부를 수 없습니다' })[can] || ('Claude 세션 호출 불가(' + can + ')');
    }
    if (reason) {
      await setPart(mid, 'p_deep', { st: 'failed', err: trigErr + ' / ' + reason + ' — 대신 다음 예약 실행이 처리합니다', post: post.id, pending: 1 });
      return false;
    }
    try {
      const anchor = await comments.anchorFor(anchorEl || root);
      const text = ['[실시간 공동 작가실 · 깊이 회의 요청]', '작품: ' + TITLE, '회의: live/' + mid, '글: talk/' + post.id, '부를 AI: Claude, Codex',
        '', String(post.text).slice(0, 2600)].join('\n');
      const r = await comments.sendToClaude({ anchor, text });
      await setPart(mid, 'p_deep', { st: 'asked', err: '', post: post.id, via: 'comment', note: '예약 작업을 걸지 못해(' + trigErr + ') 총괄 세션에 댓글로 보냈습니다', thread: r && r.threadId || '', pending: 1 });
      if ((meeting.p_codex || {}).st !== 'done') await setPart(mid, 'p_codex', { st: 'asked', err: '', note: '깊이 회의 세션이 Codex를 부릅니다', post: post.id });
      return true;
    } catch (e) {
      const code = (e && e.code) || 'error';
      const why = ({ consent_required: '댓글 허락을 하지 않아 보내지 못했습니다(다시 누르고 「허용」)', claude_unavailable: 'Claude 세션에 보내지 못했습니다', rate_limited: '너무 자주 불렀습니다. 조금 뒤 다시', forbidden: '이 화면에서 Claude 세션을 부를 권한이 없습니다' })[code] || ('보내지 못함(' + code + ')');
      await setPart(mid, 'p_deep', { st: 'failed', err: trigErr + ' / ' + why + ' — 다음 예약 실행이 처리합니다', post: post.id, pending: 1 });
      return false;
    }
  }

  /* ---------- ChatGPT 부르기 (WORK.deep 일 때만 보임) ----------
     회의 주제와 지금까지의 대화를 통째로 담은 말을 ChatGPT 창에 채워 연다. 답은 「ChatGPT 답 붙여 넣기」로. */
  function chatgptPrompt(meeting, max) {
    max = max || 2600;
    const posts = [...S.posts.values()].filter(p => p && p.text && !p.del).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    let convo = posts.map(p => '[' + nameOf(p) + (p.via && p.via !== 'quick' && p.via !== 'debate' ? ' · ' + (VIA[p.via] || p.via) : '') + '] ' + String(p.text).replace(/\s+\n/g, '\n').trim()).join('\n\n');
    if (convo.length > max) convo = '…(앞부분 줄임)\n' + convo.slice(convo.length - max);
    return [
      '웹툰 《' + TITLE + '》 작가의 공동 작가실 회의에 ChatGPT로 참여해 줘. Claude·Codex와 독립적으로 판단해.',
      '판단 순서: 다음 화를 결제하고 싶게 만드는 재미 > ' + HERO + '의 성장·통쾌한 보상 > 캐릭터 매력 > 기대와 보상 > 중심 스토리 > 복선 > 설정 정합성.',
      '', '=== 회의 주제 ===', String(meeting.topic || '').slice(0, 900),
      '', '=== 지금까지의 대화 ===', convo || '(아직 없음)',
      '', '=== 할 일 ===',
      '1) ChatGPT의 독립 의견: 구체적인 사건·선택·결과로. 2) 위 Claude·Codex 의견 중 가장 약한 점과 더 재미있는 대안. 3) 근거가 부족한 부분은 「확인 필요」로 남겨. 확정하지 말고 한국어로.'
    ].join('\n');
  }
  function callChatgpt(m) {
    if (!DEEP) return;
    const q = chatgptPrompt(m, 2600);
    window.open('https://chatgpt.com/?q=' + encodeURIComponent(q), '_blank', 'noopener');
    setPart(m.id, 'p_chatgpt', { st: 'asked', err: '', note: 'ChatGPT 창에서 보내기 → 답을 복사해 「ChatGPT 답 붙여 넣기」' });
    say('ChatGPT 창을 열었습니다. 보내기를 누르고, 답을 복사해 「ChatGPT 답 붙여 넣기」에 넣어 주세요');
  }
  function callCodex(m) {
    if (!DEEP) return;
    if ((m.p_deep || {}).st === 'asked' || (m.p_codex || {}).st === 'asked') { say('Codex·깊이 회의가 이미 부르는 중입니다'); return; }
    send('[Codex·깊이 회의 참여 요청] 이 회의의 주제와 지금까지의 대화를 읽고, 각자 독립 의견(구체적인 사건·선택·결과)과 앞선 의견의 가장 약한 점을 내 주세요. 확정하지 마세요.', '', { quick: false, deep: true });
  }

  /* ---------- 설계판에 담기 / Claude로 조합 ---------- */
  async function boardReady() {
    if (window.SB) return true;
    if (typeof window.sbInit === 'function') { try { window.sbInit(); } catch (e) { /* 이미 */ } }
    for (let i = 0; i < 100 && !window.SB; i++) await sleep(100);
    return !!window.SB;
  }
  async function toBoard(title, text, src, kind, ref, st) {
    if (X && X.board) { await X.board.add({ title, text, src, kind, ref, lane: '회의에서 담은 것', st: st || 'dis', meet: S.cur }); renderWs(); return; }
    if (!(await boardReady())) { say('스토리 설계판을 열지 못했습니다', true); return; }
    const b = window.sbCur();
    let lane = (b.lanes || []).find(l => l.name === '회의에서 담은 것');
    if (!lane) { lane = { id: window.sbId('l'), name: '회의에서 담은 것' }; b.lanes.unshift(lane); window.sbTouchBoard(b); }
    const id = window.sbId('n');
    window.SB.notes[id] = { id, b: b.id, lane: lane.id, ord: window.sbNextOrd(b.id, lane.id), title: String(title).slice(0, 80), text, kind: kind || 'ai', src, st: st || 'dis', meet: S.cur, ts: Date.now() };
    window.sbChanged();
    say('스토리 설계판 「' + b.name + '」의 「회의에서 담은 것」 칸에 담았습니다 — 설계판 탭에서 고치고 옮기고 합칠 수 있습니다');
  }
  // 답 글을 읽기 쉽게: 「## 제목」은 굵은 제목, **굵게** 는 굵게. 글자는 모두 textContent 로 넣는다.
  function paintText(el, text) {
    el.replaceChildren();
    String(text || '').split('\n').forEach((line, i) => {
      if (i) el.append('\n');
      const hm = /^(#{1,4})\s+(.*)$/.exec(line);
      const body = hm ? hm[2] : line;
      const box = hm ? h('b', { style: 'font-size:' + (hm[1].length <= 2 ? '15.5px' : '14.5px') + ';color:#25405f' }) : el;
      body.split(/(\*\*[^*]+\*\*)/).forEach(part => {
        if (/^\*\*[^*]+\*\*$/.test(part)) box.append(h('b', { text: part.slice(2, -2) }));
        else if (part) box.append(part);
      });
      if (hm) el.append(box);
    });
  }
  function firstLine(t) { return String(t || '').split('\n').map(s => s.replace(/^[#>*\-\s]+/, '').trim()).find(Boolean) || '(제목 없음)'; }

  // 설계판 도구줄에 「Claude로 조합」「이 쪽지로 회의」
  (function boardButtons() {
    const mb = document.getElementById('sbMergeBtn');
    if (!mb || document.getElementById('sbAiMix')) return;
    const box = h('div', { id: 'live-board-box' });
    const mix = h('button', { id: 'sbAiMix', text: 'Claude로 조합', title: '고른 쪽지들을 Claude가 하나의 장면·아이디어로 다시 씁니다(새 쪽지로 저장, 원래 쪽지는 그대로)' });
    const meet = h('button', { id: 'sbAiMeet', text: '고른 쪽지로 회의', title: '고른 쪽지를 실시간 공동 작가실의 회의 주제로 옮깁니다' });
    mb.after(mix, meet);
    const bar = mb.closest('.sb-bar');
    if (bar) bar.after(box);
    const picked = () => Object.keys(window.SB_SEL || {}).filter(k => window.SB_SEL[k] && window.SB && window.SB.notes[k] && !window.SB.notes[k].del).map(k => window.SB.notes[k]);
    let busy = null;
    mix.addEventListener('click', async () => {
      if (busy) { busy.abort(); return; }
      const ns = picked();
      if (!ns.length) { box.style.display = 'block'; box.textContent = '먼저 쪽지를 하나 이상 고르세요(쪽지의 고르기 칸).'; return; }
      if (!sample) { box.style.display = 'block'; box.textContent = '이 화면에서는 Claude를 부를 수 없습니다.'; return; }
      busy = new AbortController(); mix.textContent = '멈추기';
      box.style.display = 'block'; box.textContent = 'Claude가 조합하는 중…';
      const kinds = { orig: '원작 사실', adapt: '각색 설정', ai: 'AI 제안', me: '작가', review: 'AI 검수' };
      const input = [rulesNow(), '', '=== 작가가 고른 쪽지 ===',
        ns.map((n, i) => (i + 1) + '. [' + (kinds[n.kind] || '작가') + '] ' + (n.title || '') + (n.src ? ' (' + n.src + ')' : '') + '\n' + (n.text || '')).join('\n\n'),
        '', '=== 할 일 ===',
        '이 쪽지들을 조합해 웹툰 한 장면(또는 한 아이디어)으로 다시 써라. 형식:',
        '제목: (한 줄)', '장면: 무엇이 일어나고 누가 무엇을 선택하고 결과가 무엇인지, 독자가 느낄 재미·보상이 어디서 터지는지(연출 단위로)',
        '살린 것 / 버린 것: 쪽지별로 한 줄씩', '새로 생기는 문제: 현재 웹툰' + (ORIGIN ? ' 각색판' : '') + '·작가 확정 설정과 부딪히는 곳' + (ORIGIN ? '(원작과 다른 것은 각색이므로 문제로 보지 않음)' : ''),
        '끝에 「작업 중 제안 · 확정 아님」.'].join('\n');
      try {
        const opts = { signal: busy.signal, cache: false, modelTier: 'complex', onText: ({ text }) => { box.textContent = text; } };
        if (canTools) opts.tools = TOOLS;
        const r = await sample(input, opts);
        const t = r.text;
        const first = ns[0], b = window.sbCur();
        const id = window.sbId('n');
        const title = (/^\s*제목\s*[:：]\s*(.+)$/m.exec(t) || [])[1] || ('Claude 조합: ' + ns.map(n => n.title || '').join(' + '));
        window.SB.notes[id] = { id, b: b.id, lane: first.lane, ord: window.sbNextOrd(b.id, first.lane), kind: 'ai', ts: Date.now(),
          title: String(title).slice(0, 80), text: t, src: 'Claude 조합 · 고른 쪽지: ' + ns.map(n => n.title || n.id).join(', ').slice(0, 200) };
        window.SB_SEL = {}; window.SB_OPEN = id; window.sbChanged();
        box.textContent = '새 쪽지로 저장했습니다(원래 쪽지는 그대로). 아래 쪽지를 눌러 고치세요.';
        setTimeout(() => { box.style.display = 'none'; }, 15000);
      } catch (e) {
        const code = (e && e.code) || 'upstream_error';
        box.textContent = (e && e.text ? e.text + '\n\n' : '') + '— ' + (ERR[code] || code);
      } finally { busy = null; mix.textContent = 'Claude로 조합'; }
    });
    meet.addEventListener('click', () => {
      const ns = picked();
      if (!ns.length) { box.style.display = 'block'; box.textContent = '먼저 쪽지를 하나 이상 고르세요.'; return; }
      newTopic.value = '스토리 설계판에서 고른 쪽지로 회의합니다. 이 조합을 어떻게 더 재미있게 만들까?\n\n' +
        ns.map(n => '【' + (n.title || '') + '】\n' + (n.text || '')).join('\n\n').slice(0, 3600);
      if (typeof window.showTab === 'function') window.showTab('meet');
      setTimeout(() => { root.scrollIntoView({ block: 'start' }); newTopic.focus(); }, 50);
    });
  })();


  /* ---------- 자료 보기 (왼쪽 「자료 찾기」·「나온 화」) ---------- */
  async function showSource(ref) {
    let text = '';
    try { text = readRef(await buildIndex(), ref); } catch (e) { text = String(e.message || e); }
    const body = h('div', { style: 'white-space:pre-wrap;font-size:13.5px;line-height:1.75', text });
    const quote = () => { const ta = composer && composer.querySelector('textarea'); if (!ta) { say('먼저 회의를 열어 주세요', true); return; } ta.value = (ta.value ? ta.value + '\n\n' : '') + '> ' + ref + '\n> ' + text.split('\n').slice(1).join(' ').slice(0, 500) + '\n\n'; ta.focus(); };
    const btns = [['질문에 인용', quote], ['설계판에 담기', () => { toBoard(ref, text, ref, /^원작/.test(ref) ? 'orig' : 'adapt'); }], ['닫기', null, 1]];
    if (X) X.dlg(ref, body, btns); else alert(text);
  }
  function showWebEp(n) {
    const S1 = X && X.data && X.data.s1;
    const t = S1 && S1.sum && S1.sum[n];
    if (!t) { if (ORIGIN) showSource('원작 ' + n + '화'); else if (X) X.toast('웹툰 ' + n + '화 글콘티 요약이 아직 없어요'); return; }
    const body = h('div', null, h('div', { style: 'white-space:pre-wrap;font-size:13.5px;line-height:1.75', text: t }),
      S1.chk && S1.chk[n] ? h('div', { cls: 'sx-note', style: 'margin-top:8px', text: '확인: ' + S1.chk[n] }) : '');
    X.dlg('웹툰 ' + n + '화 글콘티 요약', body, [['설계판에서 보기', () => { X.go('plan', { ep: +n }); }], ['닫기', null, 1]]);
  }
  function mentioned(text) {
    const out = { o: new Set(), w: new Set() };
    String(text || '').replace(/원작\s*(\d{1,4})\s*화/g, (_, n) => { if (ORIGIN) out.o.add(+n); return _; })
      .replace(/(?:웹툰|글콘티)\s*(\d{1,3})\s*화/g, (_, n) => { if (+n <= EPMAX) out.w.add(+n); return _; });
    return out;
  }
  function renderSideRefs() {
    const m = S.meetings.get(S.cur);
    refBox.replaceChildren(); epBox.replaceChildren();
    if (!m) { refBox.append(h('div', { cls: 'sx-note', text: '회의를 고르면 관련 자료가 나옵니다' })); return; }
    const all = [m.topic].concat([...S.posts.values()].filter(p => p.who === '작가').map(p => p.text)).join('\n');
    if (X && X.refs) {
      const hit = X.refs.match(all.slice(0, 1500), X.refs.forUse('room')).slice(0, 5);
      if (!hit.length) refBox.append(h('div', { cls: 'sx-note', text: '겹치는 과거 분석이 없습니다' }));
      hit.forEach(r => refBox.append(X.refs.card(r, { compact: true, pickLabel: '작업 공간에 담기', pick: rr => toBoard('[과거 분석] ' + (rr.cells[0] || '').slice(0, 60), rr.cells.map((c, i) => (rr.head[i] ? rr.head[i] + ': ' : '') + c).join('\n'), '과거 분석 · ' + rr.kind + (rr.date ? ' · ' + rr.date : ''), 'review', rr.id) })));
    }
    const mt = mentioned(all + '\n' + [...S.posts.values()].map(p => p.text).join('\n'));
    [...mt.w].sort((a, b) => a - b).forEach(n => epBox.append(h('button', { cls: 'sx-chip', style: 'cursor:pointer', text: '웹툰 ' + n + '화', onclick: () => showWebEp(n) })));
    [...mt.o].sort((a, b) => a - b).forEach(n => epBox.append(h('button', { cls: 'sx-chip', style: 'cursor:pointer', text: '원작 ' + n + '화', onclick: () => showSource('원작 ' + n + '화') })));
    if (!epBox.childNodes.length) epBox.append(h('div', { cls: 'sx-note', text: (ORIGIN ? '「원작 N화」' : '') + '「웹툰 N화」처럼 쓰면 여기 모입니다' }));
  }

  /* ---------- 화면: 회의 목록 ---------- */
  const PART = DEEP ? [['p_quick', 'Claude 바로'], ['p_deep', 'Claude 깊이 회의'], ['p_codex', 'Codex'], ['p_chatgpt', 'ChatGPT']] : [['p_quick', 'Claude 바로']];
  const ST = { off: '부르지 않음', asked: '부름 · 기다리는 중', working: '쓰는 중', done: '답함', failed: '실패' };
  const KINDS = [['', '전체'], ['meet', '일반'], ['conti', '콘티 분석'], ['sales', '독자 반응·매출'], ['char', '캐릭터'], ['plan', '설계판']].concat(ORIGIN ? [['cmp', '원작·각색']] : []);
  let kindSel = '';
  function renderKinds() {
    kindBar.replaceChildren(...KINDS.map(([k, n]) => h('button', { cls: kindSel === k ? 'on' : '', text: n, onclick: () => { kindSel = k; renderKinds(); renderList(); } })));
  }
  renderKinds();
  function renderList() {
    const ms = [...S.meetings.values()].filter(m => !kindSel || (m.kind || 'meet') === kindSel).sort((a, b) => (b.upd || b.ts || 0) - (a.upd || a.ts || 0));
    sideList.replaceChildren();
    if (!ms.length) { sideList.append(h('div', { cls: 'sx-note', text: kindSel ? '이 종류의 회의가 없습니다' : '아직 회의가 없습니다. 위에 주제를 적어 시작하세요.' })); return; }
    for (const m of ms) {
      const busy = PART.some(([k]) => ['asked', 'working'].includes((m[k] || {}).st));
      const bad = PART.some(([k]) => (m[k] || {}).st === 'failed');
      const kn = (KINDS.find(k => k[0] === (m.kind || '')) || [0, ''])[1];
      sideList.append(h('button', { cls: 'it' + (m.id === S.cur ? ' cur' : ''), onclick: () => { open(m.id); } },
        firstLine(m.topic).slice(0, 46),
        h('small', { text: when(m.upd || m.ts) + (kn && m.kind ? ' · ' + kn : '') + (busy ? ' · 진행 중' : '') + (bad ? ' · 실패 있음' : '') })));
    }
  }
  function fillHome() {
    const el = document.getElementById('sx-h-meet');
    if (!el) return;
    const ms = [...S.meetings.values()].sort((a, b) => (b.upd || b.ts || 0) - (a.upd || a.ts || 0)).slice(0, 5);
    el.replaceChildren();
    if (!ms.length) { el.append(h('div', { cls: 'sx-note', text: '아직 회의가 없습니다' })); return; }
    ms.forEach(m => {
      const who = PART.filter(([k]) => (m[k] || {}).st && m[k].st !== 'off').map(([k, n]) => n + ' ' + (ST[m[k].st] || '')).join(' · ');
      el.append(h('div', { cls: 'sx-li', style: 'cursor:pointer', onclick: () => { if (X) X.go('room'); open(m.id); } },
        h('div', null, h('div', { cls: 't', text: firstLine(m.topic).slice(0, 60) }), h('div', { cls: 's', text: when(m.upd || m.ts) + (who ? ' · ' + who : '') }))));
    });
  }

  /* ---------- 화면: 회의 ---------- */
  let chatBox = null, composer = null, partsBox = null, headEl = null, tabBar = null, view = 'chat';
  const liveEls = new Map();
  function open(mid) {
    if (S.cur === mid && main.firstChild) return;
    S.cur = mid; S.reTo = '';
    if (S.unsub) { S.unsub(); S.unsub = null; }
    S.posts = new Map();
    headEl = h('div');
    partsBox = h('div');
    tabBar = h('div', { cls: 'sx-seg', style: 'margin:12px 0 10px' });
    chatBox = h('div', { cls: 'lr-chat', text: '대화를 불러오는 중…' });
    composer = h('div', { cls: 'lr-say' });
    main.replaceChildren(h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' }, headEl, partsBox)), tabBar, chatBox, composer, h('div', { cls: 'lr-msg msg' }));
    if (X) X.pickable(chatBox, () => ({ src: '공동 작가실 「' + firstLine((S.meetings.get(S.cur) || {}).topic).slice(0, 40) + '」', kind: 'ai', lane: '회의에서 담은 것' }));
    renderTabs(); renderHead(); renderComposer(); renderList(); renderSideRefs(); renderWs();
    S.unsub = db.collection('talk').where('m', '==', 'live/' + mid).onSnapshot(snap => {
      S.posts = new Map();
      snap.docs.forEach(d => { const v = d.data(); if (v && !v.del) S.posts.set(v.id || d.id, v); });
      renderPosts(); renderSideRefs(); notify('posts'); maybeReact();
    }, () => { chatBox.textContent = '대화를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.'; });
    notify('open');
  }
  function renderTabs() {
    tabBar.replaceChildren(...[['chat', '대화'], ['cmp', 'AI별 의견 비교'], ['sum', '요약']].map(([k, n]) =>
      h('button', { cls: view === k ? 'on' : '', text: n, onclick: () => { view = k; renderTabs(); renderPosts(); } })));
  }
  function renderHead() {
    const m = S.meetings.get(S.cur);
    if (!m || !headEl) return;
    const tp = h('div', { cls: 'lr-topic', text: m.topic || '' });
    const kn = (KINDS.find(k => k[0] === (m.kind || '')) || [0, ''])[1];
    headEl.replaceChildren(h('div', { cls: 'lr-head' },
      h('div', { style: 'flex:1;min-width:0' }, h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin-bottom:3px', text: '회의 · ' + when(m.ts) + (m.kind && kn ? ' · ' + kn : '') + ' · 작업 중 · 확정 아님' }), tp),
      (m.topic || '').length > 180 ? h('button', { cls: 'sx-btn sm gh', text: '주제 전체', onclick: e => { tp.classList.toggle('full'); e.target.textContent = tp.classList.contains('full') ? '접기' : '주제 전체'; } }) : null));
    const chips = h('div', { cls: 'lr-parts' });
    const det = h('details', { cls: 'lr-pdet' }, h('summary', { text: '참여 상태 자세히' }));
    const t = h('table');
    for (const [k, name] of PART) {
      const p = m[k] || {};
      const st = p.st || 'off';
      chips.append(h('span', { cls: 'lr-part ' + st, title: [p.note, p.err].filter(Boolean).join(' · ') }, h('span', { cls: 'dot' }), h('b', { text: name }), ST[st] || st, p.at ? ' · ' + ago(p.at) : ''));
      const extra = [];
      if (k === 'p_quick' && !sample) extra.push('이 화면에서 쓸 수 없음');
      if (p.note) extra.push(p.note);
      if (p.err) extra.push(p.err);
      const btns = [];
      if (k === 'p_chatgpt') {
        btns.push(h('button', { cls: 'sx-btn sm gh', text: '부를 말 복사 (긴 판)', title: '창이 잘리면 이걸 복사해 ChatGPT에 붙여 넣으세요', onclick: () => { navigator.clipboard.writeText(chatgptPrompt(m, 12000)).then(() => say('ChatGPT에 붙여 넣을 말을 복사했습니다'), () => say('복사하지 못했습니다', true)); } }));
        btns.push(h('button', { cls: 'sx-btn sm gh', text: 'ChatGPT 답 붙여 넣기', title: 'ChatGPT 창의 답을 직접 옮길 때', onclick: pasteChatgpt }));
      }
      if (p.url && /^https:\/\//.test(p.url)) btns.push(h('a', { href: p.url, target: '_blank', rel: 'noopener', text: '기록 보기' }));
      t.append(h('tr', null, h('td', { style: 'white-space:nowrap;font-weight:700', text: name }), h('td', { style: 'white-space:nowrap', text: ST[st] || st }),
        h('td', { style: 'white-space:nowrap', text: ago(p.at) }), h('td', null, extra.join(' · ')), h('td', null, btns)));
    }
    det.append(t);
    const pr = DEEP && m.pr && m.prUrl && /^https:\/\//.test(m.prUrl) ? h('div', { style: 'font-size:12px;margin-top:4px' }, '회의 기록 원본: ', h('a', { href: m.prUrl, target: '_blank', rel: 'noopener', text: '#' + m.pr })) : null;
    const codexOff = !['asked', 'done', 'working'].includes((m.p_codex || {}).st || 'off');
    const acts = DEEP ? h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px' },
      codexOff ? h('button', { cls: 'sx-btn sm', text: 'Codex 부르기', title: '깊이 회의 세션이 Codex를 부릅니다(수 분). Codex 답은 이 회의에 옮겨집니다', onclick: () => callCodex(m) }) : null,
      h('button', { cls: 'sx-btn sm', text: 'ChatGPT 부르기', title: '회의 주제와 지금까지의 대화를 채운 ChatGPT 새 창을 엽니다', onclick: () => callChatgpt(m) }),
      h('button', { cls: 'sx-btn sm gh', text: 'ChatGPT 답 붙여 넣기', onclick: pasteChatgpt })) : '';
    const dbt = m.debate || {};
    const autoBox = h('input', { type: 'checkbox', checked: dbt.auto !== false, onchange: e => setDebate(m.id, { auto: e.target.checked, on: true, ts: dbt.ts || Date.now() }) });
    const dbBar = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line,#e3e2f0)' },
      h('b', { style: 'font-size:12.5px', text: '토론' }),
      S.debating ? h('span', { cls: 'sx-tg wip', text: '진행 중 — 역할들이 차례로 씁니다' }) : (dbt.on ? h('span', { cls: 'sx-muted', style: 'font-size:12px', text: (dbt.st === 'stopped' ? '멈춤' : '쉬는 중') + (dbt.last ? ' · ' + ago(dbt.last) : '') }) : null),
      S.debating ? h('button', { cls: 'sx-btn sm', text: '토론 멈추기', onclick: () => { S.debStop = true; if (S.ctl) S.ctl.abort(); } })
        : h('button', { cls: 'sx-btn sm pri', text: dbt.on ? '토론 한 바퀴 더' : '이 주제로 토론 시작', title: 'Claude가 상업 편집자 · 설정·캐릭터 검수 · 반대 의견 역할로 나눠 차례로 의견을 내고 서로 반박한 뒤 정리합니다(작가 Claude 사용량을 여러 번 씁니다)', onclick: () => runDebate(m.id, null, allPosts().some(x => x.via === 'debate') ? 'more' : 'start') }),
      dbt.on && DEEP ? h('label', { style: 'font-size:12px;display:flex;gap:4px;align-items:center', title: 'Codex·ChatGPT·Claude 깊이 회의 글이 도착하면, 이 화면이 열려 있을 때 역할들이 자동으로 한 바퀴 답합니다' }, autoBox, '다른 AI 의견이 오면 자동으로 반박') : null,
      h('span', { cls: 'sx-muted', style: 'font-size:11.5px;flex-basis:100%', text: '토론의 세 역할은 모두 같은 Claude입니다(역할만 다름).' + (DEEP ? ' 다른 AI의 의견은 Codex · ChatGPT · Claude 깊이 회의 글입니다.' : '') }));
    partsBox.replaceChildren(chips, acts, dbBar, det, pr || '');
  }
  function pasteChatgpt() {
    if (!X || !DEEP) return;
    const ta = h('textarea', { rows: 10, style: 'width:100%', placeholder: 'ChatGPT 창의 답을 그대로 붙여 넣으세요' });
    X.dlg('ChatGPT 답 붙여 넣기', [h('p', { cls: 'sx-note', text: 'ChatGPT 창의 답을 그대로 붙여 넣으면 이 회의에 「ChatGPT · 붙여 넣음」으로 들어가고, 이후 Claude·Codex 비평과 요약에 함께 쓰입니다.' }), ta],
      [['취소'], ['회의에 넣기', () => {
        const t = ta.value.trim(); if (!t) return false;
        const p = { id: rid('g'), m: 'live/' + S.cur, who: 'ChatGPT', via: 'paste', to: [], text: t, ts: Date.now(), re: '', st: 'done' };
        savePost(p).then(() => setPart(S.cur, 'p_chatgpt', { st: 'done', err: '', note: '작가가 답을 붙여 넣음' })).catch(() => say('저장하지 못했습니다', true));
      }, 1]]);
  }
  const VIA = { quick: '바로', deep: '깊이 회의 · 저장소', pr: '회의 PR', paste: '붙여 넣음', debate: '토론' };
  function postEl(p) {
    const isAi = p.who && p.who !== '작가';
    const x = h('div', { cls: 'x' });
    if (p.text) { if (X) X.md(x, p.text); else paintText(x, p.text); } else x.textContent = p.st === 'working' ? '생각하는 중… (자료를 찾고 쓰는 데 30초~2분)' : '';
    const long = (p.text || '').length > 700 && p.st !== 'working';
    if (long) x.classList.add('fold');
    const re = p.re && (S.posts.get(p.re) || S.live.get(p.re));
    const tags = [];
    if (VIA[p.via]) tags.push(VIA[p.via] + (p.round ? ' ' + p.round + '라운드' : ''));
    if (p.role && p.role !== '정리') tags.push('같은 Claude · 역할');
    if (p.kind) tags.push(p.kind);
    const meetName = firstLine((S.meetings.get(S.cur) || {}).topic).slice(0, 40);
    const act = h('div', { cls: 'act' },
      long ? h('button', { cls: 'sx-btn sm gh', text: '전체 보기', onclick: e => { x.classList.toggle('fold'); e.target.textContent = x.classList.contains('fold') ? '전체 보기' : '접기'; } }) : null,
      h('button', { cls: 'sx-btn sm', text: '고른 부분 담기', title: '이 글에서 글자를 긁어 고른 뒤 누르세요(긁으면 대사·사건·장면 단추도 뜹니다)', onclick: () => {
        const s = window.getSelection(), t = s ? s.toString().trim() : '';
        if (!t || !s.anchorNode || !x.contains(s.anchorNode)) { say('이 글 안에서 담을 부분을 먼저 긁어 고르세요', true); return; }
        toBoard(firstLine(t), t, '공동 작가실 「' + meetName + '」 · ' + nameOf(p) + ' 글에서 고른 부분 · ' + when(p.ts), isAi ? 'ai' : 'me');
      } }),
      h('button', { cls: 'sx-btn sm gh', text: '통째로 담기', onclick: () => toBoard(firstLine(p.text), p.text || '', '공동 작가실 「' + meetName + '」 · ' + nameOf(p) + ' · ' + when(p.ts), isAi ? 'ai' : 'me') }),
      h('button', { cls: 'sx-btn sm gh', text: '여기에 이어 묻기', title: '이 글 바로 아래에 질문 칸이 열리고, 답도 여기 줄기 안에 달립니다', onclick: () => { S.reTo = p.id; renderPosts(); const ta = chatBox.querySelector('.lr-inl textarea'); if (ta) { ta.focus(); ta.scrollIntoView({ block: 'center' }); } } }),
      isAi ? h('button', { cls: 'sx-btn sm gh', text: DEEP ? '다른 AI에게 비평 요청' : '비평 요청', onclick: () => send('위 ' + nameOf(p) + ' 의견을 독자 재미·보상·인과 기준으로 독립적으로 비평해 줘. 가장 약한 점 하나와 그걸 고칠 더 나은 대안 사건을 구체적으로.', p.id, DEEP ? { quick: p.via !== 'quick', deep: true } : { quick: true, deep: false }) }) : null);
    const el = h('div', { cls: 'lr-ps w-' + (p.who || '작가') + (p.role ? ' r-' + (ROLES.find(r => r.name === p.role) || { k: 'sum' }).k : ''), 'data-pid': p.id },
      h('div', { cls: 'm' }, h('b', { text: p.role ? 'Claude · ' + p.role : (p.who || '작가') }), tags.length ? h('span', { text: '· ' + tags.join(' · ') }) : null, h('span', { text: when(p.ts) }),
        re ? h('button', { cls: 'rel', title: '그 글로 가기', text: '↳ ' + nameOf(re) + '의 「' + firstLine(re.text).slice(0, 24) + '」에', onclick: () => { const t = chatBox.querySelector('[data-pid="' + re.id + '"]'); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (X) X.flash(t); } } }) : null,
        (p.to || []).length && !isAi ? h('span', { text: '→ ' + p.to.join('·') }) : null,
        p.st === 'working' ? h('span', { cls: 'sx-tg wip', text: '쓰는 중' }) : null,
        p.st === 'error' ? h('span', { cls: 'sx-tg no', text: '실패' }) : null,
        p.src && /^https:\/\//.test(p.src) ? h('a', { href: p.src, target: '_blank', rel: 'noopener', text: '원본' }) : null),
      x, (p.imgs || []).length ? h('div', { cls: 'im' }, p.imgs.filter(im => /^\/_blob\/|^https:\/\//.test(im.url || '')).map(im => h('img', { src: im.url, alt: im.name || '첨부 그림', title: im.name || '', onclick: () => showPic(im.url, im.name) }))) : null,
      p.err ? h('div', { cls: 'err', text: p.err }) : null, p.st === 'working' ? null : act);
    el._x = x;
    return el;
  }
  function allPosts() {
    const all = new Map(S.posts);
    for (const [k, v] of S.live) if (v.m === 'live/' + S.cur) all.set(k, v);
    return [...all.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));
  }
  function renderPosts() {
    if (!chatBox) return;
    const list = allPosts();
    liveEls.clear();
    if (view === 'cmp') return renderCompare(list);
    if (view === 'sum') return renderSummary(list);
    const nearBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 160;
    const oldInl = chatBox.querySelector('.lr-inl textarea');
    if (oldInl) S.inlDraft = oldInl.value;
    chatBox.replaceChildren();
    const shown = list.filter(p => p.kind !== '요약');
    if (!shown.length) chatBox.append(h('div', { cls: 'sx-note', text: '아직 대화가 없습니다.' }));
    // 줄기: 「이어 묻기」로 이어진 글은 처음 글 아래에 모아 보인다
    for (const th of threadsOf(shown)) {
      th.posts.forEach(p => { const e = postEl(p); if (th.depth.get(p.id) >= 2) e.classList.add('fu'); liveEls.set(p.id, e); chatBox.append(e); });
      if (S.reTo && th.posts.some(p => p.id === S.reTo)) chatBox.append(inlineBox(th));
      if (th.posts.some(p => th.depth.get(p.id) >= 2) && th.posts.every(p => p.st !== 'working')) chatBox.append(threadFoot(th));
    }
    const f = S.focus && liveEls.get(S.focus);
    if (f) { S.focus = ''; f.scrollIntoView({ block: 'center' }); }
    else if (S.live.size && nearBottom && !S.reTo) composer.scrollIntoView({ block: 'end' });
  }
  function threadsOf(list) {
    const byId = new Map(list.map(p => [p.id, p]));
    const rootOf = p => { let q = p, d = 0; while (q.re && byId.has(q.re) && d < 60) { q = byId.get(q.re); d++; } return [q.id, d]; };
    const ths = new Map();
    for (const p of list) {
      const [r, d] = rootOf(p);
      if (!ths.has(r)) ths.set(r, { root: byId.get(r), posts: [], depth: new Map() });
      const t = ths.get(r); t.posts.push(p); t.depth.set(p.id, d);
    }
    return [...ths.values()];
  }
  function threadText(th, max) {
    let out = '';
    for (const p of th.posts) {
      if (!p.text) continue;
      const one = nameOf(p) + ': ' + String(p.text).slice(0, 1500) + '\n\n';
      if (out.length + one.length > (max || 7000)) { out += '(…줄기가 길어 뒤는 줄였습니다)\n'; break; }
      out += one;
    }
    return out.trim();
  }
  function inlineBox(th) {
    const tgt = th.posts.find(p => p.id === S.reTo);
    const ta = h('textarea', { rows: 3, placeholder: '「' + firstLine(tgt && tgt.text).slice(0, 30) + '」에 이어 물어보세요 (Ctrl+Enter 보내기) — 답은 이 줄기 안에 달립니다' });
    ta.value = S.inlDraft || ''; S.inlDraft = '';
    const go = () => { const t = ta.value.trim(); if (!t) return; ta.value = ''; send(t, S.reTo, { quick: true }); };
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
    return h('div', { cls: 'lr-inl' }, ta, h('div', { cls: 'r' },
      h('button', { cls: 'sx-btn pri sm', text: S.debating ? '보내기 · 토론에 끼어들기' : '보내기 · Claude 바로 답', disabled: !!S.ctl && !S.debating, onclick: go }),
      h('button', { cls: 'sx-btn sm gh', text: '닫기', onclick: () => { S.reTo = ''; S.inlDraft = ''; renderPosts(); } }),
      h('span', { text: DEEP ? '다른 AI까지 함께 부르려면 줄기 끝의 「이 줄기를 모두에게 묻기」를 쓰세요' : '줄기를 회의 전체에 다시 묻으려면 줄기 끝의 「이 줄기를 모두에게 묻기」를 쓰세요' })));
  }
  function threadFoot(th) {
    const n = th.posts.filter(p => p.who === '작가').length;
    return h('div', { cls: 'lr-thf' },
      h('span', { text: '이 줄기 · 작가 질문 ' + n + '개' }),
      h('button', { cls: 'sx-btn sm', text: '이 줄기를 모두에게 묻기', title: '아래 「모두와의 채팅」 칸에 이 줄기 내용을 붙여 둡니다. 한마디 덧붙여 보내면 ' + (DEEP ? 'Claude·Codex가 각자 의견을 냅니다(ChatGPT는 붙여 넣기 칸)' : 'Claude가 다시 의견을 냅니다'), onclick: () => askAll(th) }),
      h('button', { cls: 'sx-btn sm gh', text: '정리해서 설정 정리안으로 담기', title: 'Claude가 이 줄기를 한 장으로 정리해 오른쪽 작업 공간(설계판 「회의에서 담은 것」)에 「활용 후보」로 담습니다. 확정은 작가가 상태를 「확정 설정」으로 바꿀 때만', onclick: () => sumThread(th) }));
  }
  function askAll(th) {
    S.mode = DEEP ? 'qd' : 'q'; renderComposer();
    const ta = composer.querySelector('textarea');
    if (!ta) return;
    ta.value = '「' + firstLine(th.root && th.root.text).slice(0, 40) + '」 줄기에서 여기까지 정리됐어. 너희들 생각은 어때? 각자 독립적으로 보고 동의·반대·보완할 점을 사건·선택·결과로 더 구체화해 줘. 확정 설정과 부딪히면 「기존 설정과 충돌: 무엇, 근거」로 밝혀 줘.\n\n── 줄기 ──\n' + threadText(th, 6000);
    composer.scrollIntoView({ block: 'end' }); ta.focus(); ta.setSelectionRange(0, 0);
    say('아래 「모두와의 채팅」 칸에 줄기를 붙였습니다 — 한마디 고치거나 덧붙여 보내세요' + (DEEP ? '(Claude 바로 + 깊이 회의·Codex)' : ''));
  }
  async function sumThread(th) {
    if (!sample) { say('이 화면에서는 Claude를 바로 부를 수 없습니다(Claude 앱·claude.ai 안에서 열어 주세요)', true); return; }
    if (S.ctl || S.debating) { say('Claude가 아직 답하는 중입니다. 끝난 뒤 눌러 주세요', true); return; }
    const m = S.meetings.get(S.cur) || {};
    S.ctl = new AbortController(); renderComposer();
    say('Claude가 이 줄기를 정리하는 중… (30초~1분)');
    try {
      const input = [rulesNow(), '', '=== 회의 주제 ===', m.topic || '', '', '=== 정리할 줄기 ===', threadText(th, 12000), '',
        '=== 할 일 ===', '이 줄기를 작가가 나중에 설정 정리로 쓸 수 있게 한 장으로 정리하라. 형식:',
        '첫 줄: 제목 (30자 이내, 기호 없이)', '## 정리된 내용 (작가 말과 답에서 실제로 모인 것만)', '## 근거 (화수·원고·확정 설정 위치)', '## 기존 설정과 충돌 (없으면 「없음」, 있으면 「기존 설정과 충돌: 무엇, 근거」)', '## 아직 정하지 않은 것',
        '줄기에 없는 내용을 지어내지 않는다. 자료에서 못 찾은 설정은 「자료에서 확인 못 함」. 끝에 「정리안 · 작가 확정 전」.'].join('\n');
      const r = await sample(input, { signal: S.ctl.signal, cache: false, modelTier: 'complex' });
      const txt = String(r.text || '').trim();
      const title = txt.split('\n')[0].replace(/^[#\s*]+/, '').slice(0, 60) || firstLine(th.root && th.root.text).slice(0, 40);
      await toBoard(title, txt.split('\n').slice(1).join('\n').trim(), '공동 작가실 「' + firstLine(m.topic).slice(0, 40) + '」 · 줄기 「' + firstLine(th.root && th.root.text).slice(0, 30) + '」 정리 · ' + when(Date.now()), 'ai', th.root && th.root.id, 'can');
      say('오른쪽 작업 공간에 「활용 후보」로 담았습니다 — 맞으면 상태를 「확정 설정」으로 바꾸세요');
    } catch (e) {
      const code = (e && e.code) || 'upstream_error';
      say(code === 'cancelled' ? '정리를 멈췄습니다' : '정리하지 못했습니다: ' + (ERR[code] || code), code !== 'cancelled');
    } finally { S.ctl = null; renderComposer(); }
  }
  function paintLive(q) {
    const e = liveEls.get(q.id);
    if (e && e._x) { if (X) X.md(e._x, q.text); else e._x.textContent = q.text; }
  }
  // AI별 의견 비교: 같은 회의의 답을 AI마다 한 줄에 모아 본다(각자 독립 의견 → 서로 비평)
  function renderCompare(list) {
    const cols = [['Claude', 'quick', 'Claude · 바로', 'c'], ['Claude', 'debate', 'Claude · 토론 역할', 'c']].concat(DEEP ? [['Claude', 'deep', 'Claude · 깊이 회의', 'c'], ['Codex', '', 'Codex', 'x'], ['ChatGPT', '', 'ChatGPT', 'g']] : []);
    const grid = h('div', { cls: 'lr-cmp' });
    cols.forEach(([who, via, name, c]) => {
      const ps = list.filter(p => p.who === who && (!via || p.via === via) && p.text && p.kind !== '요약').reverse();
      const col = h('div', { cls: 'col' }, h('h4', null, h('span', { cls: 'sx-who ' + c, text: { c: 'C', x: 'Cx', g: 'G' }[c] }), name, h('span', { cls: 'sx-muted', style: 'font-weight:400;font-size:11.5px', text: ps.length + '개' })));
      if (!ps.length) col.append(h('div', { cls: 'sx-note', text: '아직 답이 없습니다' }));
      ps.forEach((p, i) => {
        const re = p.re && (S.posts.get(p.re));
        const bd = h('div'); if (X) X.md(bd, p.text); else bd.textContent = p.text;
        col.append(h('details', i === 0 ? { open: true } : null, h('summary', { text: firstLine(p.text).slice(0, 60) }),
          h('div', { cls: 'sx-muted', style: 'font-size:11px', text: when(p.ts) + (re ? ' · 「' + firstLine(re.text).slice(0, 30) + '」에 답함' : '') }), bd));
      });
      grid.append(col);
    });
    if (X) X.pickable(grid, () => ({ src: '공동 작가실 AI별 의견 비교', kind: 'ai', lane: '회의에서 담은 것' }));
    chatBox.replaceChildren(
      h('div', { cls: 'sx-note', style: 'margin-bottom:8px', text: (DEEP ? '세 AI는 같은 자료를 각자 독립적으로 분석한 뒤 서로의 의견을 비평합니다. 역할은 고정하지 않습니다. ' : '바로 답과 토론 역할의 글을 나란히 봅니다. ') + '글자를 긁어 고르면 그 부분만 작업 공간에 담을 수 있습니다.' }),
      h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px' },
        h('button', { cls: 'sx-btn pri sm', text: DEEP ? '세 AI 서로 비평 요청' : '의견 서로 비평 요청', onclick: () => send('지금까지 나온 ' + (DEEP ? 'Claude·Codex·ChatGPT ' : '') + '의견을 서로 비교해 비평해 줘. 각 의견에서 가장 강한 점과 가장 약한 점, 서로 충돌하는 지점, 그리고 그것들을 넘어서는 더 나은 수정 방향을 구체적인 사건·선택·결과로.', '', { quick: true, deep: DEEP }) }),
        h('button', { cls: 'sx-btn sm', text: DEEP ? '각자 독립 의견 다시 받기' : '독립 의견 다시 받기', onclick: () => send('이 회의 주제에 대해 앞의 다른 의견을 보지 않았다고 생각하고 독립적으로 다시 분석해 줘. 너만의 판단과 근거(화수)를 먼저, 그다음 추천 하나.', '', { quick: true, deep: DEEP }) })),
      grid);
  }
  function renderSummary(list) {
    const sums = list.filter(p => p.kind === '요약' && p.text).reverse();
    const box = h('div');
    box.append(h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px' },
      h('button', { cls: 'sx-btn pri sm', text: sums.length ? 'Claude로 다시 요약' : 'Claude로 요약', disabled: !!S.ctl, onclick: summarize })));
    if (!sums.length) box.append(h('div', { cls: 'sx-note', text: '아직 요약이 없습니다. 요약은 결론·쟁점·AI별 입장·작가가 정할 것으로 나눠 씁니다.' }));
    sums.forEach((p, i) => {
      const e = postEl(p); if (i) e.style.opacity = '.75';
      liveEls.set(p.id, e); box.append(e);
    });
    chatBox.replaceChildren(box);
  }
  async function summarize() {
    const mid = S.cur, m = S.meetings.get(mid);
    if (!sample) { say('이 화면에서는 Claude를 부를 수 없습니다', true); return; }
    const q = { id: rid('s'), m: 'live/' + mid, who: 'Claude', via: 'quick', kind: '요약', to: [], text: '', ts: Date.now(), re: '', st: 'working' };
    S.live.set(q.id, q); S.ctl = new AbortController(); renderPosts(); renderComposer();
    try {
      const input = [rulesNow(), '', '=== 회의 주제 ===', m.topic || '', '', '=== 대화 ===', transcript(m, allPosts().filter(p => p.kind !== '요약'), q) || '(없음)', '',
        '=== 할 일 ===', '이 회의를 작가가 1분 안에 읽도록 요약하라. 형식:', '## 결론에 가까운 것', '## 아직 갈리는 쟁점', DEEP ? '## AI별 입장 (Claude · Codex · ChatGPT, 서로 어디서 갈렸는지)' : '## 참여자별 입장 (서로 어디서 갈렸는지)', '## 작가가 정해야 할 것', '## 작업 공간에 담을 만한 장면·대사 후보',
        '대화에 없는 내용을 지어내지 말고, 누가 말했는지 밝힌다. 끝에 「작업 중 제안 · 확정 아님」.'].join('\n');
      const r = await sample(input, { signal: S.ctl.signal, cache: false, modelTier: 'complex', onText: ({ text }) => { q.text = text; paintLive(q); } });
      q.text = r.text; q.st = 'done'; await savePost(q);
    } catch (e) {
      const code = (e && e.code) || 'upstream_error';
      q.st = 'error'; q.err = ERR[code] || code; say(q.err, true);
    } finally { S.live.delete(q.id); S.ctl = null; renderComposer(); renderPosts(); }
  }

  /* ---------- 원고 그림 붙이기: 원고에 올린 그림을 회의 AI가 직접 보게 ----------
     「원고 보기」(kv/manu)에 올린 완성 원고·그림콘티 중 한 화의 그림 범위를 골라 이 회의에 붙인다.
     붙인 동안 Claude 바로 답·토론 역할 글마다 그 그림을 함께 보낸다(한 번에 보낼 수 있는 장수까지). 회의를 바꾸면 따로 고른다. */
  S.pics = {};                       // mid → {ep, kind, from, to}
  const picCache = new Map();
  function manuAll() { return X && X.store ? X.store.get('manu').then(M => M || {}, () => ({})) : Promise.resolve({}); }
  function manuSets(M, ep) {
    const o = [];
    const e = (M.eps || {})[ep], k = (M.sk || {})[ep];
    if (e && e.imgs && e.imgs.length) o.push({ kind: e.kind || '완성 원고', imgs: e.imgs, sk: false, ts: e.ts || 0 });
    if (k && k.imgs && k.imgs.length) o.push({ kind: k.kind || '그림콘티', imgs: k.imgs, sk: true, ts: k.ts || 0 });
    return o;
  }
  async function picBlobs(mid) {
    const P = S.pics[mid]; if (!P) return [];
    const set = manuSets(await freshManu(), P.ep).find(x => x.kind === P.kind);
    if (!set) return [];
    const key = [P.ep, P.kind, P.from, P.to, set.ts || 0].join('|');   // 같은 화를 다시 올리면 새 그림을 쓴다
    if (picCache.has(key)) return picCache.get(key);
    const bl = (await Promise.all(set.imgs.slice(P.from - 1, P.to).map(im => X.ai.blob(im.url).catch(() => null)))).filter(Boolean);
    picCache.set(key, bl);
    return bl;
  }
  function picNote(mid, n, off) {
    const P = S.pics[mid]; if (!P || !n) return '';
    return picNoteBase(mid, n, off) + (P.total && P.total > n ? '\n이 화 ' + P.kind + '는 모두 ' + P.total + '장이고 이번에는 ' + P.from + '~' + (P.from + n - 1) + '번만 함께 보냈다. 다른 장이 필요하면 「' + P.ep + '화 ' + P.kind + ' 1~12장 보여줘」처럼 장 번호를 적어 다시 물어 달라고 짧게 말하라. 받은 그림은 직접 본 것으로 말해도 된다.' : '');
  }
  function picNoteBase(mid, n, off) {
    const P = S.pics[mid]; if (!P || !n) return '';
    off = off || 0;
    return '\n\n=== 원고 그림 (함께 보낸 그림 ' + (off + 1) + '~' + (off + n) + '장째, ' + n + '장) ===\n웹툰 ' + P.ep + '화 ' + P.kind + ' 그림 ' + P.from + '~' + (P.from + n - 1) + '번(홈페이지 「원고 보기」 순서, 세로 스크롤 위→아래, ' + (off + 1) + '장째가 ' + P.from + '번).\n그림을 직접 보고 말하라. 그림 번호로 가리켜라. 그림에서 안 보이는 것은 짐작하지 말고 「그림에서 안 보임」이라고 적어라. 그림과 글콘티가 다르면 그림이 맞다.';
  }
  async function withPics(mid, input, opts) {
    const att = attImgs(mid);
    if (!S.pics[mid] && !att.length) return input + await picHint();
    const max = await X.ai.imgMax().catch(() => 0);
    if (!max) { say('이 화면에서는 그림을 함께 보낼 수 없어 글만 보냅니다', true); return input; }
    // 작가가 붙인 그림 먼저(최근 글부터), 남는 자리에 원고 그림
    const P = S.pics[mid];
    const roomA = P ? Math.min(att.length, Math.max(1, Math.floor(max / 2))) : Math.min(att.length, max);
    const useA = att.slice(0, roomA);
    const aBl = (await Promise.all(useA.map(a => X.ai.blob(a.im.url).catch(() => null))));
    const okA = useA.filter((a, i) => aBl[i]); const blA = aBl.filter(Boolean);
    const mBl = P ? (await picBlobs(mid)).slice(0, max - blA.length) : [];
    const bl = blA.concat(mBl);
    if (!bl.length) { say('붙인 그림을 불러오지 못해 글만 보냅니다', true); return input; }
    opts.images = bl;
    let note = '';
    if (okA.length) note += '\n\n=== 작가가 이 회의에 첨부한 그림 (함께 보낸 그림 1~' + okA.length + '장째) ===\n' + okA.map((a, i) => (i + 1) + '장째: 작가 글 「' + firstLine(a.p.text).slice(0, 40) + '」(' + when(a.p.ts) + ')에 붙인 ' + (a.im.name || '그림')).join('\n') + '\n작가가 직접 고른 그림이다. 무엇을 보여 주려는지 글과 함께 읽고, 그림을 직접 보고 말하라. 안 보이는 것은 짐작하지 말고 「그림에서 안 보임」이라고 적어라.';
    if (mBl.length) note += picNote(mid, mBl.length, blA.length);
    return input + note;
  }
  async function pickPics(epGuess) {
    if (!X || !X.dlg) return;
    const mid = S.cur; if (!mid) return;
    const M = await manuAll();
    const max = await X.ai.imgMax().catch(() => 0);
    const P0 = S.pics[mid] || {};
    const ep = h('input', { type: 'number', min: 1, max: EPMAX, style: 'width:70px' }); ep.value = P0.ep || epGuess || '';
    const kind = h('select');
    const from = h('input', { type: 'number', min: 1, style: 'width:64px' }), to = h('input', { type: 'number', min: 1, style: 'width:64px' });
    const info = h('div', { cls: 'sx-note' });
    const fill = keep => {
      const sets = manuSets(M, +ep.value);
      kind.replaceChildren(...sets.map(x => h('option', { value: x.kind, text: x.kind + ' ' + x.imgs.length + '장' + (x.sk ? ' (따로 보관)' : '') })));
      if (keep && P0.kind && sets.some(x => x.kind === P0.kind)) kind.value = P0.kind;
      const set = sets.find(x => x.kind === kind.value);
      if (!set) { info.textContent = ep.value ? ep.value + '화 그림이 「원고 보기」에 없습니다' : '화를 적어 주세요'; return; }
      const n = set.imgs.length;
      if (!keep || !P0.from) { const lim = max || n; from.value = Math.max(1, n - Math.min(n, lim) + 1); to.value = n; }
      info.textContent = ep.value + '화 ' + set.kind + ' ' + n + '장 · 한 번에 함께 보낼 수 있는 그림 ' + (max ? max + '장' : '없음(이 화면에서는 그림을 못 보냄)') + ' · 기본은 끝에서부터 ' + (max ? Math.min(n, max) : n) + '장(엔딩 쪽). 장면이 앞쪽이면 번호를 바꾸세요. 붙인 동안 Claude 글마다 같은 그림을 보내므로 사용량이 늘어납니다.';
    };
    ep.addEventListener('input', () => fill(false)); kind.addEventListener('change', () => fill(false));
    fill(true);
    X.dlg('회의에 원고 그림 붙이기', [
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('span', { text: '웹툰' }), ep, h('span', { text: '화' }), kind, h('span', { text: '그림' }), from, h('span', { text: '~' }), to, h('span', { text: '번' })),
      info],
      [['취소'], ['붙이기', () => {
        const set = manuSets(M, +ep.value).find(x => x.kind === kind.value);
        if (!set) { say('그 화 그림이 「원고 보기」에 없습니다', true); return; }
        const n = set.imgs.length;
        let a = Math.max(1, Math.min(n, +from.value || 1)), b = Math.max(a, Math.min(n, +to.value || n));
        if (max && b - a + 1 > max) { b = a + max - 1; say('한 번에 ' + max + '장까지라 ' + a + '~' + b + '번만 붙였습니다'); }
        S.pics[mid] = { ep: +ep.value, kind: set.kind, from: a, to: b };
        renderComposer();
      }, 1]]);
  }
  function picBar() {
    const mid = S.cur, P = mid && S.pics[mid];
    const bar = h('div', { cls: 'sx-note', style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' });
    if (P) bar.append(h('span', { cls: 'sx-tg wip', text: '그림 붙임: 웹툰 ' + P.ep + '화 ' + P.kind + ' ' + P.from + '~' + P.to + '번' }),
      h('span', { text: 'Claude 글마다 이 그림을 함께 봅니다' }),
      h('button', { cls: 'sx-btn sm gh', text: '바꾸기', onclick: () => pickPics() }),
      h('button', { cls: 'sx-btn sm gh', text: '빼기', onclick: () => { delete S.pics[mid]; renderComposer(); } }));
    else {
      bar.append(h('button', { cls: 'sx-btn sm gh', text: '원고 그림 붙이기', title: '「원고 보기」에 올린 완성 원고·그림콘티를 회의 AI가 직접 보게 합니다', onclick: () => pickPics(guessEp()) }));
      const g = guessEp();
      if (g) manuAll().then(M => { const sets = manuSets(M, g); if (sets.length && !S.pics[mid] && bar.isConnected) bar.append(h('span', { text: '이 회의에 나온 ' + g + '화는 「원고 보기」에 ' + sets.map(x => x.kind + ' ' + x.imgs.length + '장').join(' · ') + '이 있습니다 — 붙이면 AI가 그림을 직접 봅니다' })); });
    }
    return bar;
  }
  // 작가 글에 화·그림 이야기가 나오면 「원고 보기」 그림을 자동으로 붙이고, 붙인 그림이 없을 때는 어떤 그림이 홈페이지에 있는지 AI에게 알려 준다.
  // 「원고 보기」에 새로 올린 그림이 있으면 말이 없어도 붙인다. 원고 목록은 매번 새로 읽는다(다른 창·기기에서 올린 것도 바로 반영).
  const PIC_WORD = /그림|콘티|컷|장면|원고|편집|이미지|사진|파일|페이지|\d+\s*장|표정|연출|구도|말풍선|상태창|올렸|올려|넣었|넣어|업로드|확인/;
  const RECENT_MS = 6 * 3600 * 1000;
  async function freshManu() {
    try { const r = await fetch('/api/manu', { cache: 'no-store' }); if (r.ok) { const d = await r.json(); if (d && d.eps) return d; } } catch (e) { /* 아래로 */ }
    return manuAll();
  }
  function pickSet(sets, text) {
    if (/그림\s*콘티|콘티|스케치/.test(text)) { const k = sets.find(x => x.kind === '그림콘티'); if (k) return k; }
    if (/편집|완성|원고/.test(text)) { const k = sets.find(x => x.kind === '완성 원고'); if (k) return k; }
    return sets.slice().sort((x, y) => (y.ts || 0) - (x.ts || 0))[0];
  }
  async function autoPics(mid, text) {
    if (!mid) return;
    text = String(text || '');
    const P0 = S.pics[mid];
    if (P0 && !P0.auto) return;                                   // 작가가 직접 고른 그림은 그대로
    const eps = [...text.matchAll(/(\d{1,3})\s*화/g)].map(x => +x[1]).filter(n => n >= 1 && n <= EPMAX);
    const rr = /(\d{1,3})\s*(?:장|번|컷)?\s*[~\-–]\s*(\d{1,3})\s*(?:장|번|컷)/.exec(text);
    const before = rr ? [...text.slice(0, rr.index).matchAll(/(\d{1,3})\s*화/g)].map(x => +x[1]).filter(n => n >= 1 && n <= EPMAX) : [];
    const ep = before.length ? before[before.length - 1] : eps.length ? eps[eps.length - 1] : guessEp();
    if (!ep) return;
    const M = await freshManu();
    const sets = manuSets(M, ep);
    if (!sets.length) return;
    const set = pickSet(sets, text);
    const fresh = (set.ts || 0) > Date.now() - RECENT_MS && (!P0 || (set.ts || 0) > (P0.ts || 0));
    const named = eps.length > 0 || /\d\s*(장|번)/.test(text);
    if (!PIC_WORD.test(text) && !fresh) return;                  // 그림 이야기도 없고 새로 올린 것도 없으면 붙이지 않음
    if (P0 && !named && !fresh && P0.ep === ep && P0.kind === set.kind) return;
    const n = set.imgs.length, max = await X.ai.imgMax().catch(() => 0);
    if (!max) return;
    const r = /(\d{1,3})\s*(?:장|번)?\s*[~\-–]\s*(\d{1,3})\s*(?:장|번)/.exec(text);
    const one = r ? null : /(\d{1,3})\s*(?:장|번)(?!\s*[~\-–])/.exec(text.replace(/\d{1,3}\s*화/g, ''));
    let a, b;
    if (r) { a = +r[1]; b = +r[2]; } else if (one) { a = b = +one[1]; } else if (/처음|앞부분|첫/.test(text)) { a = 1; b = Math.min(n, max); } else { b = n; a = Math.max(1, n - max + 1); }
    a = Math.max(1, Math.min(n, a)); b = Math.max(a, Math.min(n, b, a + max - 1));
    S.pics[mid] = { ep, kind: set.kind, from: a, to: b, auto: true, ts: set.ts || 0, total: n };
    say(ep + '화 ' + set.kind + '(' + n + '장) 중 ' + a + '~' + b + '번을 자동으로 붙였습니다. 다른 장이 필요하면 「' + ep + '화 원고 1~12장」처럼 적거나 「바꾸기」');
    renderComposer();
  }
  async function picHint() {
    try {
      const M = await freshManu(), eps = Object.keys(M.eps || {}).concat(Object.keys(M.sk || {})).map(Number);
      if (!eps.length) return '';
      const g = guessEp(), near = [...new Set(eps)].filter(e => !g || Math.abs(e - g) <= 2).sort((x, y) => x - y);
      const list = near.map(e => e + '화 ' + manuSets(M, e).map(x => x.kind + ' ' + x.imgs.length + '장').join('·')).join(', ');
      return '\n\n=== 그림 자료 ===\n이번 글에는 그림을 함께 보내지 않았다. 홈페이지 「원고 보기」에는 이미 그림이 올라가 있다' + (list ? '(' + list + ')' : '') + '. 그림을 봐야 답할 수 있으면 작가에게 다시 올려 달라고 하지 말고, 「3화 그림콘티 19~21장 보여줘」처럼 화와 장 번호를 적어 다시 물어 달라고 하거나 회의 아래 「원고 그림 붙이기」를 눌러 달라고 짧게 안내하라.';
    } catch (e) { return ''; }
  }
  function guessEp() {
    const m = S.meetings.get(S.cur) || {};
    const t = [m.topic || ''].concat(allPosts().filter(p => p.who === '작가').slice(-3).map(p => p.text || '')).join(' ');
    const all = [...t.matchAll(/(\d{1,3})\s*화/g)].map(x => +x[1]).filter(n => n >= 1 && n <= EPMAX);
    return all.length ? all[all.length - 1] : 0;
  }
  /* ---------- 작가 이미지 첨부 ----------
     「이미지 첨부」·붙여 넣기(Ctrl+V)·끌어다 놓기. 그림은 이 비공개 홈페이지 파일 저장소(assets)에만 올리고 글(talk)에 주소만 남긴다.
     그 뒤 이 회의의 Claude 바로 답·토론 역할 글마다 최근 첨부 그림을 함께 보낸다(원고 그림 붙이기와 합쳐 한 번에 보낼 수 있는 장수까지). */
  S.att = [];                        // 보내기 전 고른 파일
  function addFiles(list) {
    const fs = [...(list || [])].filter(f => f && /^image\//.test(f.type));
    if (!fs.length) return false;
    S.att = S.att.concat(fs).slice(0, 12);
    renderComposer();
    return true;
  }
  function slicePic(file) {   // 너비 최대 1200px로 줄이고, 아주 긴 세로 그림은 잘라서
    return new Promise(res => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const Wd = Math.min(1200, img.naturalWidth), sc = Wd / img.naturalWidth, H = Math.round(img.naturalHeight * sc), step = Math.round(Wd * 2.6), out = [];
        for (let y = 0; y < H; y += step) {
          const hh = Math.min(step, H - y), c = document.createElement('canvas'); c.width = Wd; c.height = hh;
          c.getContext('2d').drawImage(img, 0, y / sc, img.naturalWidth, hh / sc, 0, 0, Wd, hh);
          out.push(new Promise(r => c.toBlob(b => r(b), 'image/jpeg', 0.88)));
        }
        URL.revokeObjectURL(url); Promise.all(out).then(bs => res(bs.filter(Boolean)));
      };
      img.onerror = () => { URL.revokeObjectURL(url); res([]); };
      img.src = url;
    });
  }
  async function uploadAtt(files) {
    const as = X && X.useCap ? await X.useCap('assets') : null;
    if (!as) throw { message: '이 화면에서는 그림을 저장할 수 없습니다(파일 저장 허락 필요)' };
    const out = [];
    for (const f of files) {
      const bs = await slicePic(f);
      for (let i = 0; i < bs.length; i++) {
        const r = await as.upload(bs[i]);
        if (X.ai && X.ai.keepBlob) X.ai.keepBlob(r.url, bs[i]);
        out.push({ id: r.id, url: r.url, name: (f.name || '붙여 넣은 그림') + (bs.length > 1 ? ' (' + (i + 1) + '/' + bs.length + ')' : '') });
      }
    }
    return out;
  }
  function attImgs(mid) {   // 이 회의에서 작가가 붙인 그림, 최근 글부터
    // 작가의 최근 글 3개 안에 붙인 그림만(오래된 그림을 계속 보내 사용량을 늘리지 않게)
    const ps = allPosts().filter(p => p.who === '작가' && p.m === 'live/' + mid).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 3).filter(p => (p.imgs || []).length);
    const out = [];
    ps.forEach(p => p.imgs.forEach((im, i) => out.push({ im, p, i })));
    return out;
  }
  function showPic(url, name) {
    if (!X || !X.dlg) { return; }
    X.dlg(name || '그림', [h('img', { src: url, style: 'max-width:100%;display:block;margin:auto' })], [['닫기']]);
  }
  function attBar() {
    const fi = h('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none' });
    fi.addEventListener('change', () => { addFiles(fi.files); fi.value = ''; });
    const bar = h('div', { cls: 'lr-att' });
    S.att.forEach((f, i) => {
      const u = URL.createObjectURL(f);
      bar.append(h('div', { cls: 'a', title: f.name || '' }, h('img', { src: u, alt: f.name || '첨부 그림', onclick: () => showPic(u, f.name) }),
        h('button', { text: '×', title: '빼기', onclick: () => { S.att.splice(i, 1); renderComposer(); } })));
    });
    return h('div', { cls: 'sx-note', style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
      fi, h('button', { cls: 'sx-btn sm gh', text: '이미지 첨부', title: '내 PC의 그림을 고릅니다. 입력 칸에 붙여 넣기(Ctrl+V)·끌어다 놓기도 됩니다', onclick: () => fi.click() }),
      S.att.length ? h('span', { text: S.att.length + '장 고름 — 보내면 Claude가 그림을 직접 봅니다(이 글 뒤 작가 글 두 개까지 계속 함께 보냄)' }) : h('span', { text: '그림은 붙여 넣기(Ctrl+V)·끌어다 놓기로도 넣을 수 있습니다' }),
      S.att.length ? bar : null);
  }
  function renderComposer() {
    if (!composer) return;
    const keep = composer.querySelector('textarea');
    const draft = keep ? keep.value : '';
    const ta = h('textarea', { rows: 3, placeholder: '이어서 질문·의견 (Ctrl+Enter 보내기) — 글자를 긁어 고르면 대사·사건·장면으로 담을 수 있습니다' });
    ta.value = draft;
    const mode = h('select', null, h('option', { value: 'q', text: 'Claude 바로 답' }),
      DEEP ? h('option', { value: 'qd', text: 'Claude 바로 + 깊이 회의(Codex 함께)' }) : null, DEEP ? h('option', { value: 'd', text: '깊이 회의만(저장소·Codex)' }) : null,
      h('option', { value: 'db', text: '토론 한 바퀴 (Claude 역할 셋)' }), h('option', { value: 'n', text: '기록만(AI 부르지 않음)' }));
    mode.value = !DEEP && (S.mode === 'qd' || S.mode === 'd') ? 'q' : (S.mode || 'q');
    mode.addEventListener('change', () => { S.mode = mode.value; });
    const sendBtn = h('button', { cls: 'sx-btn pri', text: S.debating ? '토론에 끼어들기' : '보내기', title: S.debating ? '지금 쓰는 역할의 글이 끝나면 역할 셋이 이 말에 먼저 답하고 정리합니다' : '', disabled: !!S.ctl && !S.debating });
    if (S.debating) mode.disabled = true;
    const stop = S.ctl || S.debating ? h('button', { cls: 'sx-btn', text: S.debating ? '토론 멈추기' : '멈추기', onclick: () => { S.debStop = true; if (S.ctl) S.ctl.abort(); } }) : null;
    const go = () => { let t = ta.value.trim(); if (!t && !S.att.length) return; if (!t) t = '(그림 첨부) 이 그림을 보고 의견을 줘.'; ta.value = ''; const v = mode.value; const files = S.att; S.att = []; send(t, '', { quick: v === 'q' || v === 'qd', deep: DEEP && (v === 'd' || v === 'qd'), debate: v === 'db', files }); };
    ta.addEventListener('paste', e => { const fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if (fs.length && addFiles(fs)) e.preventDefault(); });
    composer.ondragover = e => { if (e.dataTransfer && [...e.dataTransfer.items || []].some(x => x.kind === 'file')) { e.preventDefault(); composer.classList.add('lr-drop'); } };
    composer.ondragleave = () => composer.classList.remove('lr-drop');
    composer.ondrop = e => { composer.classList.remove('lr-drop'); if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } };
    sendBtn.addEventListener('click', go);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
    composer.replaceChildren(
      h('div', { cls: 'sx-note', text: '모두와의 채팅 — 회의 전체에 말합니다. 특정 답에 이어 물을 때는 그 답의 「여기에 이어 묻기」를 누르세요.' }),
      ta, attBar(), picBar(), h('div', { cls: 'opt' }, h('span', { text: '누가 답할지' }), mode, sendBtn, stop),
      ...(S.debating ? [h('div', { cls: 'sx-note', text: S.jump ? '끼어든 말을 받았습니다 — 지금 쓰는 역할이 끝나면 역할들이 먼저 답합니다' : '토론 중에도 보낼 수 있습니다. 지금 쓰는 역할의 글이 끝나면 역할 셋이 이 말에 먼저 답하고 정리합니다.' })] : []));
  }

  /* ---------- 오른쪽 작업 공간: 설계판 「회의에서 담은 것」 칸 ---------- */
  const WS_ST = [['dis', '논의 중'], ['can', '활용 후보'], ['wip', '작업 중'], ['fix', '확정 설정'], ['no', '폐기·비채택']];
  const WS = { only: true, sel: new Set(), open: new Set() };
  function wsNotes() {
    if (!window.SB) return [];
    const b = window.sbCur();
    const lane = (b.lanes || []).find(l => l.name === '회의에서 담은 것');
    if (!lane) return [];
    let ns = Object.values(window.SB.notes).filter(n => n.b === b.id && n.lane === lane.id && !n.del);
    const meet = firstLine((S.meetings.get(S.cur) || {}).topic).slice(0, 40);
    if (WS.only && S.cur) ns = ns.filter(n => String(n.src || '').indexOf(meet) >= 0 || n.meet === S.cur);
    return ns.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }
  function wsTouch(n, change) {
    n.hist = (n.hist || []).concat([Object.assign({ ts: Date.now(), who: '작가' }, change)]).slice(-30);
    n.ts2 = Date.now(); window.sbChanged(); if (X) X.emit('board');
  }
  function renderWs() {
    wsTools.replaceChildren(
      h('label', { style: 'font-size:12px;display:flex;gap:4px;align-items:center' }, h('input', { type: 'checkbox', checked: WS.only, onchange: e => { WS.only = e.target.checked; renderWs(); } }), '이 회의 것만'),
      h('button', { cls: 'sx-btn sm', text: '고른 것 합치기', title: '고른 쪽지를 Claude가 한 장면으로 다시 씁니다(원래 쪽지는 그대로)', onclick: wsMerge }),
      h('button', { cls: 'sx-btn sm gh', text: '설계판에서 보기', onclick: () => { if (X) X.go('plan', { lane: '회의에서 담은 것' }); else if (window.showTab) window.showTab('board'); } }));
    if (!window.SB) { wsBox.replaceChildren(h('div', { cls: 'sx-note', text: '설계판을 불러오는 중…' })); boardReady().then(ok => { if (ok) renderWs(); }); return; }
    const ns = wsNotes();
    wsBox.replaceChildren();
    if (!ns.length) wsBox.append(h('div', { cls: 'sx-note', text: WS.only ? '이 회의에서 담은 것이 아직 없습니다. 답에서 글자를 긁어 고르면 「＋대사·사건·장면」 단추가 뜹니다.' : '담은 것이 없습니다.' }));
    ns.slice(0, 60).forEach(n => {
      const sel = h('select', { style: 'font-size:11.5px;padding:2px 4px' }, WS_ST.map(([k, v]) => h('option', { value: k, text: v })));
      sel.value = n.st || 'dis';
      sel.addEventListener('change', () => { const from = n.st || 'dis'; n.st = sel.value; wsTouch(n, { st: [from, n.st] }); renderWs(); });
      const box = h('div', { cls: 'n' + (WS.open.has(n.id) ? ' open' : '') },
        h('div', { cls: 't' }, h('input', { type: 'checkbox', checked: WS.sel.has(n.id), onchange: e => { e.target.checked ? WS.sel.add(n.id) : WS.sel.delete(n.id); } }), h('span', { text: n.title || '(제목 없음)' })),
        h('div', { cls: 's' }, X ? X.tag(n.st || 'dis') : '', ' ', (n.src || '').slice(0, 80), n.hist && n.hist.length ? ' · 고친 기록 ' + n.hist.length + '건' : ''),
        h('div', { cls: 'b', text: n.text || '', onclick: () => { WS.open.has(n.id) ? WS.open.delete(n.id) : WS.open.add(n.id); renderWs(); } }),
        h('div', { cls: 'a' }, sel,
          h('button', { cls: 'sx-btn sm gh', text: '고치기', onclick: () => wsEdit(n) }),
          h('button', { cls: 'sx-btn sm gh', text: 'AI 다시 검토', onclick: () => wsAsk(n, 'review') }),
          h('button', { cls: 'sx-btn sm gh', text: '정전 확인', title: '현재 웹툰' + (ORIGIN ? ' 각색판' : '') + '(공개 원고)·작가 확정 설정과 부딪히는지 Claude가 확인', onclick: () => wsAsk(n, 'canon') })));
      wsBox.append(box);
    });
  }
  function wsEdit(n) {
    if (!X) return;
    const ti = h('input', { type: 'text', style: 'width:100%' }); ti.value = n.title || '';
    const tx = h('textarea', { rows: 10, style: 'width:100%;margin-top:6px' }); tx.value = n.text || '';
    const hist = h('div');
    (n.hist || []).slice().reverse().forEach(x => hist.append(h('div', { cls: 'sx-li' }, h('div', null,
      h('div', { cls: 't', text: x.st ? '상태 ' + (WS_ST.find(s => s[0] === x.st[0]) || [0, x.st[0]])[1] + ' → ' + (WS_ST.find(s => s[0] === x.st[1]) || [0, x.st[1]])[1] : '글 고침' }),
      h('div', { cls: 's', text: when(x.ts) + ' · ' + (x.who || '') + (x.prev ? ' · 이전: ' + String(x.prev.title || '') + ' / ' + String(x.prev.text || '').slice(0, 120) : '') })))));
    X.dlg('작업 공간 쪽지 고치기', [ti, tx, h('div', { cls: 'sx-sec', text: '고친 기록 (이전 글이 남습니다)' }), hist.childNodes.length ? hist : h('div', { cls: 'sx-note', text: '아직 없습니다' })],
      [['취소'], ['저장', () => {
        if (ti.value === (n.title || '') && tx.value === (n.text || '')) return;
        const prev = { title: n.title || '', text: n.text || '' };
        n.title = ti.value.slice(0, 80); n.text = tx.value; wsTouch(n, { prev }); renderWs(); say('고쳤습니다 · 이전 글은 기록에 남았습니다');
      }, 1]]);
  }
  async function wsAsk(n, how) {
    if (!S.cur) { say('먼저 회의를 열어 주세요', true); return; }
    const head = how === 'canon'
      ? '다음 작업 공간 쪽지가 현재 웹툰' + (ORIGIN ? ' 각색판' : '') + '(공개 원고·글콘티)과 작가 확정 설정에 부딪히는 곳이 있는지 확인해 줘. ' + (ORIGIN ? '원작과 다른 것은 각색이므로 충돌로 보지 마. ' : '') + '근거를 찾아 화수·위치로 밝히고, 부딪히면 재미를 살리면서 맞추는 수정안을 하나씩. 확인하지 못한 것은 「확인 못 함」으로.'
      : '다음 작업 공간 쪽지를 다시 검토해 줘. 독자 재미·' + HERO + ' 성장·보상 기준으로 가장 약한 점과 더 나은 대안(사건·선택·결과)을 구체적으로.';
    view = 'chat'; renderTabs();
    await send(head + '\n\n【' + (n.title || '') + '】\n' + String(n.text || '').slice(0, 3000), '', { quick: true, deep: false });
  }
  async function wsMerge() {
    const ns = [...WS.sel].map(id => window.SB && window.SB.notes[id]).filter(Boolean);
    if (ns.length < 2) { say('합칠 쪽지를 두 개 이상 고르세요', true); return; }
    window.SB_SEL = {}; ns.forEach(n => { window.SB_SEL[n.id] = 1; });
    const b = document.getElementById('sbAiMix');
    if (b) { b.click(); say('Claude가 고른 쪽지를 합치는 중입니다. 결과는 같은 칸에 새 쪽지로 생깁니다(원래 쪽지는 그대로)'); WS.sel.clear(); }
    else say('합치기 도구를 찾지 못했습니다(설계판을 한 번 연 뒤 다시)', true);
  }
  if (X) X.on('board', () => renderWs());
  setInterval(() => { if (root.offsetParent !== null && window.SB) renderWs(); }, 20000);


  /* ---------- 보내기 ---------- */
  async function send(text, reTo, how) {
    const mid = S.cur;
    if (!mid) return;
    how = Object.assign({}, how || {});
    if (!DEEP) how.deep = false;
    let imgs = [];
    if (how.files && how.files.length) {
      say('그림 ' + how.files.length + '장을 올리는 중…');
      try { imgs = await uploadAtt(how.files); say('그림 ' + imgs.length + '장을 올렸습니다' + (imgs.length > how.files.length ? '(긴 그림은 잘라서)' : '')); }
      catch (e) { say('그림을 올리지 못했습니다 — ' + ((e && e.message) || '다시 시도해 주세요'), true); S.att = how.files; renderComposer(); const ta = composer.querySelector('textarea'); if (ta) ta.value = text; return; }
    }
    if (S.debating) {
      // 토론 중 끼어들기: 글은 바로 저장하고, 지금 쓰는 역할이 끝나면 역할 셋이 이 말에 먼저 답한다
      try { await autoPics(mid, text); } catch (e) { /* 그림 없이 */ }
      const p = { id: rid('t'), m: 'live/' + mid, who: '작가', to: ['Claude'], text, ts: Date.now(), re: reTo || '', via: 'interject' };
      if (imgs.length) p.imgs = imgs;
      S.reTo = ''; if (reTo) S.focus = p.id;
      try { await savePost(p); } catch (e) { say('저장하지 못했습니다 — 인터넷 연결을 확인하고 다시 보내 주세요', true); renderComposer(); const ta = composer.querySelector('textarea'); if (ta) ta.value = text; return; }
      S.posts.set(p.id, p); S.jump = p; renderPosts(); renderComposer();
      say('받았습니다 — 지금 쓰는 역할의 글이 끝나면 역할들이 이 말에 먼저 답합니다');
      return;
    }
    if (S.ctl && how.quick) { say('Claude가 아직 답하는 중입니다. 끝나거나 멈춘 뒤 보내세요', true); return; }
    if ((S.ctl || S.debating) && how.debate) { say('토론이 아직 진행 중입니다. 끝나거나 멈춘 뒤 보내세요', true); return; }
    if (how.quick || how.debate) { try { await autoPics(mid, text); } catch (e) { /* 그림 없이 */ } }
    const to = [how.quick || how.deep || how.debate ? 'Claude' : null, how.deep ? 'Codex' : null].filter(Boolean);
    const p = { id: rid('t'), m: 'live/' + mid, who: '작가', to, text, ts: Date.now(), re: reTo || '' };
    if (imgs.length) p.imgs = imgs;
    S.reTo = ''; if (reTo) S.focus = p.id;
    try { await savePost(p); } catch (e) { say('저장하지 못했습니다 — 인터넷 연결을 확인하고 다시 보내 주세요', true); renderComposer(); const ta = composer.querySelector('textarea'); if (ta) ta.value = text; return; }
    S.posts.set(p.id, p); renderPosts(); renderComposer();
    await db.doc('live/' + mid).update({ upd: Date.now() }).catch(() => {});
    if (how.deep) await ensureRequest(mid).then(() => runDeep(mid, p, headEl));
    if (how.debate) await runDebate(mid, p, allPosts().some(x => x.via === 'debate') ? 'more' : 'start');
    else if (how.quick) await runQuick(mid, p);
  }
  async function ensureRequest(mid) {
    const m = S.meetings.get(mid);
    if (!m || m.req) return;
    const req = 'WORKROOM-' + mid.replace(/^L-/, '');
    const ref = db.doc('studioMeetingRequests/' + req);
    const ex = await ref.get().catch(() => null);
    if (!ex || !ex.exists) await ref.set({ schema: 'studio-meeting-request-v1', text: m.topic, at: new Date().toISOString(), live: 'live/' + mid });
    await db.doc('live/' + mid).update({ req, upd: Date.now() });
    m.req = req;
  }

  /* ---------- 회의 만들기 (작가실 · 콘티 분석 · 매출 · 캐릭터 화면이 함께 쓴다) ---------- */
  async function startMeeting(topic, how) {
    how = how || {};
    const mid = 'L-' + (crypto.randomUUID ? crypto.randomUUID() : rid(''));
    const now = Date.now();
    const off = { st: 'off' };
    const doc = { id: mid, topic, ts: now, upd: now, req: '', pr: 0, prUrl: '', p_quick: off, p_deep: off, p_codex: off, p_chatgpt: off };
    if (how.kind) doc.kind = String(how.kind).slice(0, 20);
    if (how.ctx) doc.ctx = String(how.ctx).slice(0, 200);
    await db.doc('live/' + mid).set(doc);
    S.meetings.set(mid, doc);
    if (!how.stay && X) X.go('room');
    open(mid);
    await send(topic, '', { quick: !how.debate && how.quick !== false, deep: DEEP && !!how.deep, debate: !!how.debate });
    return mid;
  }
  startBtn.addEventListener('click', async () => {
    const topic = newTopic.value.trim();
    if (!topic) { say('회의 주제를 적어 주세요', true, topMsg); return; }
    startBtn.disabled = true;
    try { newTopic.value = ''; await startMeeting(topic, { quick: newQuick.checked, deep: newDeep.checked, debate: newMode.value === 'db' }); }
    catch (e) { newTopic.value = topic; say('회의를 저장하지 못했습니다 — 다시 눌러 주세요', true, topMsg); }
    startBtn.disabled = false;
  });

  /* ---------- 다른 화면에 열어 주는 길 (window.LIVE) ---------- */
  const listeners = new Set();
  function notify(type) { listeners.forEach(f => { try { f(type); } catch (e) { console.error(e); } }); if (X) X.emit('live', type); }
  window.LIVE = {
    ready: true,
    canQuick: !!sample,
    // 새 회의를 만들고 첫 글을 보낸다. how: {quick, deep, kind:'conti'|'sales'|'char'|'plan', ctx, stay}
    start: (topic, how) => startMeeting(topic, how),
    // 작가 확정 수정을 반영해 달라고 Claude 세션을 댓글로 깨운다(WORK.deep 일 때만). 실패하면 원인 문장, 성공하면 ''
    // WORK.deep 이 아니면 undefined 로 둬서 부르는 화면이 조용히 건너뛰게 한다
    wake: !DEEP ? undefined : async (anchorEl, summary) => {
      if (!comments) return '이 화면에서는 Claude 세션을 부를 수 없습니다';
      const can = await comments.canSendToClaude().catch(() => 'off');
      if (can !== 'available') return ({ no_session: '지금 받을 수 있는 Claude 세션이 없습니다', writers_only: '편집 권한이 있는 사람만 부를 수 있습니다' })[can] || '이 화면에서는 Claude 세션을 부를 수 없습니다';
      try {
        const anchor = await comments.anchorFor(anchorEl || root);
        await comments.sendToClaude({ anchor, text: ['[작가 확정 수정 반영 요청]', '작품: ' + TITLE, '대상: kv/chars 의 st:new 항목', '', String(summary || '').slice(0, 2400)].join('\n') });
        return '';
      } catch (e) { const code = (e && e.code) || 'error'; return ({ consent_required: '댓글 허락을 하지 않아 보내지 못했습니다(다시 누르고 「허용」)', rate_limited: '너무 자주 불렀습니다. 조금 뒤 다시' })[code] || 'Claude 세션에 보내지 못했습니다(' + code + ')'; }
    },
    // 지금 열린 회의(또는 how.mid)에 글을 보낸다
    send: async (text, how) => { how = how || {}; if (how.mid && how.mid !== S.cur) open(how.mid); return send(text, how.reTo || '', { quick: !how.debate && how.quick !== false, deep: !!how.deep, debate: !!how.debate }); },
    open: mid => { if (X) X.go('room'); open(mid); },
    cur: () => S.cur,
    meetings: () => [...S.meetings.values()].sort((a, b) => (b.upd || b.ts || 0) - (a.upd || a.ts || 0)),
    posts: () => allPosts(),
    // 다른 화면이 특정 회의의 글을 따로 받아 볼 때. 돌려준 함수를 부르면 그만 받는다
    watch: (mid, cb) => db.collection('talk').where('m', '==', 'live/' + mid).onSnapshot(snap => {
      const ps = []; snap.docs.forEach(d => { const v = d.data(); if (v && !v.del) ps.push(v); });
      cb(ps.sort((a, b) => (a.ts || 0) - (b.ts || 0)));
    }, () => cb(null)),
    onChange: f => { listeners.add(f); return () => listeners.delete(f); },
    chatgptPrompt: mid => DEEP ? chatgptPrompt(S.meetings.get(mid) || {}) : '',
    deep: DEEP,
    tools: TOOLS, rules: RULES,
    // 원작(있으면)·각색 문서·회의 기록 찾기(같은 색인). scope: 전체|원작|각색|회의
    find: (q, scope, n) => buildIndex().then(l => search(l, q, scope || '전체', n || 8)),
    read: ref => buildIndex().then(l => readRef(l, ref))
  };
  if (X) X.emit('live', 'ready');

  /* ---------- 회의 목록 구독 ---------- */
  db.collection('live').orderBy('ts', 'desc').limit(80).onSnapshot(snap => {
    S.meetings = new Map();
    snap.docs.forEach(d => { const v = d.data(); if (v && !v.del) S.meetings.set(v.id || d.id, Object.assign({}, v)); });
    startBtn.disabled = false;
    renderList(); fillHome();
    if (!S.cur && S.meetings.size) open([...S.meetings.values()].sort((a, b) => (b.upd || b.ts || 0) - (a.upd || a.ts || 0))[0].id);
    else renderHead();
    notify('meetings');
  }, () => { sideList.textContent = '회의 목록을 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.'; });
  if (X) X.on('homeFill', fillHome);
  if (X) X.on('newMeeting', () => setTimeout(() => { newTopic.focus(); }, 60));
  setInterval(() => { if (root.offsetParent !== null) renderHead(); }, 30000);
})();
