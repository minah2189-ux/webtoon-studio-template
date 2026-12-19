/* 트리트먼트 판
   - 판 하나 = 시즌·에피소드 하나. 표 하나(줄 = 화나 장면)에 꼬리표(3막 · 영웅서사 12단계 · 인물 아크)를 붙이면
     같은 내용을 「3막으로 / 12단계로 / 인물 아크로」 다시 묶어 보여 주고, 빈 단계를 표시한다. 표를 여러 개 다시 적지 않는다.
   - Claude 는 채팅에서 작가가 「넣어」라고 한 것만 이 판에 직접 넣는다(by: 'Claude', 연보라 칸).
     작가가 고친 칸은 by: '작가' 가 되고, Claude 는 그 칸을 덮어쓰지 않는다.
   - 보류 카드: 확정 안 된 장면 아이디어. 「표에 넣기」를 눌러야 표에 들어간다.
   - 저장: 목록 kv/cv-trindex, 판마다 kv/cv-tr<id>. 저장할 때마다 이전 상태가 최근 30개까지 기록에 남는다(db_bridge).
     열어 둔 동안 15초마다 새 내용을 확인해, Claude 가 넣은 것이 저절로 나타난다(작가가 쓰는 중이면 기다림).
   - 작가 작업물이다. 확정 설정·원고와 무관하며, 여기 적힌 것을 확정 설정으로 옮기지 않는다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var ACT = ['1막 — 설정(Setup)', '플롯 포인트 1', '2막 전반', '핀치 1', '미드포인트', '2막 후반', '핀치 2', '플롯 포인트 2', '3막 — 해결'];
  var ACT_EASY = ['주인공과 세계, 문제를 보여 주는 시작', '돌아갈 수 없는 결심·사건 — 진짜 이야기 시작', '새 상황에 부딪히며 배우는 구간', '적의 힘을 한 번 실감시키는 장면', '한가운데서 판이 뒤집힘 — 가짜 승리나 가짜 패배', '압박이 커지고 일이 꼬임', '적의 힘을 다시, 더 세게 실감', '가장 낮은 곳 — 마지막 싸움으로 가는 결심', '마지막 대결과 결과, 바뀐 세계'];
  var HERO = ['일상 세계', '모험의 소명', '소명의 거부', '조력자와의 만남', '첫 관문 통과', '시험·동료·적', '가장 깊은 동굴로 접근', '최대 시련', '보상', '귀환의 길', '부활', '영약을 가지고 귀환'];
  var HERO_EASY = ['떠나기 전 평소 모습', '일이 터져 부름을 받음', '망설이거나 피함', '도와줄 사람·물건을 만남', '이제 못 돌아가는 문턱을 넘음', '부딪히며 편을 가르고 배움', '가장 위험한 곳 앞까지 감', '죽을 뻔한 가장 큰 고비', '고비를 넘고 얻는 것', '돌아가는 길의 새 위험', '마지막 시험 — 다시 태어나듯 바뀜', '얻은 것을 가지고 돌아와 세상을 바꿈'];
  var COLS = [
    ['ev', '핵심 사건', '이 화에서 실제로 일어나는 일. 「누가 → 무엇을 하고 → 그래서 어떻게 된다」로.'],
    ['fn', '장면 기능', '이 사건이 이야기에서 하는 일. 예: 위기 시작, 사이다, 관계 변화, 비밀 공개, 다음 화 미끼.'],
    ['emo', '감정선', '독자·인물이 느끼는 감정의 흐름. 예: 답답함 → 통쾌함, 불안 → 안도.'],
    ['fs', '복선·회수', '여기서 심는 것, 또는 앞에서 심은 걸 거두는 것. 몇 화에서 심었는지 같이.'],
    ['note', '비고', '보류할 점, 작가 메모, 확인할 설정.']
  ];
  document.head.append(h('style', { text: [
    '.tr-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
    '.tr-grid{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:12px;align-items:start}',
    '@media(max-width:1100px){.tr-grid{grid-template-columns:1fr}}',
    '.tr-tw{overflow-x:auto;border:1px solid var(--line2);border-radius:12px;background:var(--panel)}',
    '.tr-t{border-collapse:collapse;width:100%;min-width:980px;font-size:13px}',
    '.tr-t th{position:sticky;top:0;background:var(--accs,#ece8fb);text-align:left;padding:7px 8px;font-size:12.5px;border-bottom:1px solid var(--line2);white-space:nowrap}',
    '.tr-t th .q{cursor:help;color:var(--acc);margin-left:3px}',
    '.tr-t td{border-bottom:1px solid var(--line);vertical-align:top;padding:4px}',
    '.tr-t td.ep input{width:58px}',
    '.tr-t textarea,.tr-t input,.tr-t select{width:100%;box-sizing:border-box;border:1px solid transparent;border-radius:6px;background:transparent;font-family:inherit;font-size:13px;line-height:1.55;padding:4px 5px;color:var(--ink);resize:none;overflow:hidden}',
    '.tr-t textarea:hover,.tr-t input:hover,.tr-t select:hover{border-color:var(--line2)}',
    '.tr-t textarea:focus,.tr-t input:focus{border-color:var(--acc);background:var(--panel);outline:none}',
    '.tr-t td.cl{background:#f3effe}.tr-t td.cl::before{content:"Claude가 넣음";display:block;font-size:10.5px;color:#6a5acd;padding:0 5px}',
    '.tr-t td.tg{min-width:118px;max-width:150px}.tr-t td.tg select{font-size:12px}',
    '.tr-t td.op{white-space:nowrap}.tr-t td.op button{border:0;background:transparent;cursor:pointer;font-size:12px;color:var(--ink2);padding:2px 4px}',
    '.tr-side{border:1px solid var(--line2);border-radius:12px;background:#faf9fe;padding:10px}',
    '.tr-card{background:#fff4c2;border-radius:10px;padding:6px 8px;margin-top:8px;box-shadow:0 1px 2px rgba(30,20,80,.12)}',
    '.tr-card.cl{background:#ece8fb}',
    '.tr-card textarea{width:100%;box-sizing:border-box;border:0;background:transparent;resize:none;font-family:inherit;font-size:13px;line-height:1.55;outline:none;overflow:hidden;color:#1c1e35}',
    '.tr-card .tl{display:flex;gap:6px;justify-content:flex-end;font-size:11.5px}.tr-card .tl button{border:0;background:transparent;cursor:pointer;color:#4b3fa0;font-size:12px}',
    '.tr-grp{border:1px solid var(--line2);border-radius:12px;background:var(--panel);margin-bottom:8px;padding:8px 12px}',
    '.tr-grp.empty{border-style:dashed;background:#fff7f7}',
    '.tr-grp h4{margin:0 0 4px;font-size:14px}.tr-grp .ez{font-size:12px;color:var(--ink2);font-weight:400;margin-left:6px}',
    '.tr-grp .r{font-size:13px;padding:3px 0;border-top:1px dashed var(--line)}.tr-grp .r b{margin-right:6px}',
    '.tr-list button.bd{display:block;width:100%;text-align:left;padding:10px 12px;border:1px solid var(--line2);border-radius:10px;background:var(--panel);cursor:pointer;font-size:14px;margin-bottom:8px}'
  ].join('\n') }));

  var root = null, IDX = null, B = null, bid = '', view = 'table', lastEdit = 0, poll = null, stat = null, pending = false;
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function key(id) { return 'cv-tr' + id; }
  function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
  function touch() {
    lastEdit = Date.now(); B.ts = Date.now(); X.store.save(key(bid));
    var it = IDX.boards.filter(function (x) { return x.id === bid; })[0];
    if (it) { it.name = B.name; it.ts = B.ts; it.rows = (B.rows || []).length; X.store.save('cv-trindex'); }
    if (stat) stat.textContent = '저장 중…';
  }
  X.on('saved', function (n) { if (stat && n === key(bid)) stat.textContent = '저장됨 · ' + X.when(Date.now()); });

  function mount(el) { root = el; }
  function show() {
    X.store.get('cv-trindex').then(function (d) { IDX = d; IDX.boards = IDX.boards || []; if (bid) open(bid); else list(); });
  }
  function stopPoll() { clearInterval(poll); poll = null; }
  function list() {
    stopPoll(); B = null; bid = '';
    var bs = IDX.boards.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    root.replaceChildren(h('div', { cls: 'sx-ph' }, h('h1', { text: '트리트먼트 판' }), h('span', { cls: 'sx-sub', text: '시즌·에피소드 줄거리를 표 하나로 — 3막·영웅서사 12단계·인물 아크로 다시 묶어 보기' })),
      h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' },
        h('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, h('b', { style: 'font-size:15px', text: '판 목록' }), h('span', { style: 'flex:1' }), h('button', { cls: 'sx-btn pri', text: '+ 새 판', onclick: newBoard })),
        h('ul', { cls: 'sx-muted', style: 'font-size:12.5px;margin:6px 0 12px;padding-left:18px' },
          h('li', { text: 'Claude 채팅에서 이야기하다가 「이거 넣어」 「3화 감정선 이걸로」 「보류에 넣어」라고 하면 Claude가 이 판에 직접 넣습니다. 복사·붙여넣기는 필요 없습니다.' }),
          h('li', { text: '판을 열어 두면 Claude가 넣은 내용이 15초 안에 저절로 나타납니다. 연보라 칸 = Claude가 넣은 칸. 작가님이 고치면 그 칸은 작가님 것이 되고, Claude는 덮어쓰지 않습니다.' }),
          h('li', { text: '작가 작업물입니다. 여기 적은 것은 확정 설정이 아니며, 확정하려면 따로 말씀해 주세요.' })),
        bs.length ? h('div', { cls: 'tr-list' }, bs.map(function (x) { return h('button', { cls: 'bd', onclick: function () { open(x.id); } }, h('b', { text: x.name || '(이름 없음)' }), h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: '  · 줄 ' + (x.rows || 0) + '개 · ' + X.when(x.ts) })); }))
          : h('div', { cls: 'sx-empty', text: '아직 판이 없습니다. 「+ 새 판」을 누르거나, Claude에게 「트리트먼트 판 만들어」라고 하세요.' }))));
  }
  function newBoard() {
    var nm = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '예: 시즌 1 전체 / 첫 번째 큰 사건 (1~10화)' });
    var arc = h('input', { cls: 'sx-input', style: 'width:100%', placeholder: '예: ' + ((window.WORK && window.WORK.hero) || '주인공') + ' (비워 둬도 됩니다)' });
    var steps = h('textarea', { cls: 'sx-input', rows: 4, style: 'width:100%', placeholder: '인물 아크 단계를 한 줄에 하나씩 (비워 둬도 됩니다)\n예: 목표를 정함\n첫 실패\n…' });
    X.dlg('+ 새 판', h('div', { style: 'display:grid;gap:8px;font-size:13.5px' }, h('b', { text: '판 이름' }), nm, h('b', { text: '인물 아크 (선택)' }), arc, steps),
      [['취소'], ['만들기', function () {
        var id = rid(), name = nm.value.trim() || '새 판';
        IDX.boards.push({ id: id, name: name, ts: Date.now(), rows: 0 }); X.store.save('cv-trindex');
        X.store.get(key(id)).then(function (b) {
          b.name = name; b.arcName = arc.value.trim(); b.arcSteps = steps.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          b.rows = []; b.hold = []; b.ts = Date.now(); X.store.save(key(id)); open(id);
        });
      }, 1]]);
  }
  function open(id) {
    bid = id;
    X.store.get(key(id)).then(function (b) {
      B = b; B.rows = B.rows || []; B.hold = B.hold || []; B.arcSteps = B.arcSteps || [];
      draw(); stopPoll(); poll = setInterval(refresh, 15000);
    });
  }
  // Claude 가 넣은 것 받아 오기: 쓰는 중(4초 안에 고침·글칸에 커서)이면 기다린다
  function refresh() {
    if (!B || document.hidden || !root.isConnected) return;
    if (Date.now() - lastEdit < 4000) return;
    fetch('/api/' + key(bid), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.ts || d.ts <= (B.ts || 0) || Date.now() - lastEdit < 4000) return;
      Object.keys(B).forEach(function (k) { delete B[k]; }); Object.assign(B, d);
      B.rows = B.rows || []; B.hold = B.hold || []; B.arcSteps = B.arcSteps || [];
      var a = document.activeElement;
      if (a && root.contains(a) && /TEXTAREA|INPUT/.test(a.tagName)) { pending = true; a.addEventListener('blur', function f() { a.removeEventListener('blur', f); if (pending) { pending = false; draw(); } }); }
      else draw();
      X.toast('Claude가 판에 넣은 내용을 불러왔습니다');
    }).catch(function () { });
  }
  function draw() {
    var nm = h('input', { cls: 'sx-input', style: 'font-weight:700;font-size:15px;min-width:240px', value: B.name || '' });
    nm.oninput = function () { B.name = nm.value; touch(); };
    stat = h('span', { cls: 'sx-muted', style: 'font-size:12px', text: B.ts ? '저장됨 · ' + X.when(B.ts) : '' });
    var seg = h('div', { cls: 'sx-seg' });
    [['table', '표'], ['act', '3막으로 보기'], ['hero', '영웅서사 12단계로 보기'], ['arc', (B.arcName ? B.arcName + ' ' : '인물 ') + '아크로 보기']].forEach(function (t) {
      seg.append(h('button', { cls: view === t[0] ? 'on' : '', text: t[1], onclick: function () { view = t[0]; draw(); } }));
    });
    var body = view === 'table' ? table() : group(view);
    root.replaceChildren(h('div', { cls: 'sx-ph' }, h('h1', { text: '트리트먼트 판' })),
      h('div', { cls: 'tr-top' }, h('button', { cls: 'sx-btn sm', text: '◀ 판 목록', onclick: list }), nm, seg, h('span', { style: 'flex:1' }), stat,
        h('button', { cls: 'sx-btn sm', text: '표를 글로 복사', title: '엑셀·피그마 등에 붙여 넣을 수 있게 칸을 탭으로 나눈 글로 복사합니다', onclick: copyTsv }),
        h('button', { cls: 'sx-btn sm', text: '판 설정', onclick: settings })),
      h('div', { cls: 'tr-grid' }, body, side()));
    root.querySelectorAll('.tr-t textarea, .tr-card textarea').forEach(grow);
  }
  function cellTa(r, k) {
    var td = h('td', { cls: (r.by && r.by[k] === 'Claude') ? 'cl' : '' });
    var ta = h('textarea', { rows: 1, spellcheck: false }); ta.value = (r.c && r.c[k]) || '';
    ta.oninput = function () { r.c = r.c || {}; r.by = r.by || {}; r.c[k] = ta.value; r.by[k] = '작가'; td.className = ''; grow(ta); touch(); };
    td.append(ta); return td;
  }
  function tagSel(r, k, opts) {
    var s = h('select', null, h('option', { value: '', text: '—' }), opts.map(function (o) { return h('option', { value: o, text: o }); }));
    r.t = r.t || {}; s.value = r.t[k] || '';
    if (r.t[k] && opts.indexOf(r.t[k]) < 0) s.append(h('option', { value: r.t[k], text: r.t[k] })), s.value = r.t[k];
    s.onchange = function () { r.t[k] = s.value; r.tby = r.tby || {}; r.tby[k] = '작가'; touch(); };
    var td = h('td', { cls: 'tg' + (r.tby && r.tby[k] === 'Claude' ? ' cl' : '') }, s);
    return td;
  }
  function table() {
    var head = h('tr', null, h('th', { text: '화' }), COLS.map(function (c) { return h('th', { style: 'min-width:' + ({ ev: 260, fn: 170, emo: 150, fs: 170, note: 140 })[c[0]] + 'px' }, c[1], h('span', { cls: 'q', text: '?', title: '이 칸엔 뭘 적나: ' + c[2] })); }),
      h('th', null, '3막', h('span', { cls: 'q', text: '?', title: '이 줄이 3막 구조에서 어디인지. 고르면 「3막으로 보기」에 모입니다.' })),
      h('th', null, '영웅서사', h('span', { cls: 'q', text: '?', title: '영웅서사 12단계 중 어디인지. 고르면 「12단계로 보기」에 모입니다.' })),
      h('th', null, (B.arcName || '인물') + ' 아크', h('span', { cls: 'q', text: '?', title: '판 설정에서 정한 인물 아크 단계 중 어디인지.' })), h('th', { text: '' }));
    var tb = h('tbody');
    B.rows.forEach(function (r, i) {
      var ep = h('input', { value: r.ep || '', placeholder: '화' }); ep.oninput = function () { r.ep = ep.value; touch(); };
      tb.append(h('tr', null, h('td', { cls: 'ep' }, ep), COLS.map(function (c) { return cellTa(r, c[0]); }),
        tagSel(r, 'act', ACT), tagSel(r, 'hero', HERO), tagSel(r, 'arc', B.arcSteps),
        h('td', { cls: 'op' },
          h('button', { text: '↑', title: '위로', onclick: function () { if (i) { B.rows.splice(i - 1, 0, B.rows.splice(i, 1)[0]); touch(); draw(); } } }),
          h('button', { text: '↓', title: '아래로', onclick: function () { if (i < B.rows.length - 1) { B.rows.splice(i + 1, 0, B.rows.splice(i, 1)[0]); touch(); draw(); } } }),
          h('button', { text: '+', title: '아래에 줄 넣기', onclick: function () { B.rows.splice(i + 1, 0, { id: rid(), c: {}, by: {}, t: {} }); touch(); draw(); } }),
          h('button', { text: '보류로', title: '이 줄을 보류 카드로 뺍니다', onclick: function () { var t = [r.ep ? r.ep + '화' : '', (r.c || {}).ev || ''].filter(Boolean).join(' · '); B.hold.unshift({ id: rid(), text: t, by: '작가', ts: Date.now(), from: r }); B.rows.splice(i, 1); touch(); draw(); } }),
          h('button', { text: '✕', title: '줄 지우기', onclick: function () { X.ok('이 줄을 지울까요? (판 기록에는 남습니다)', function () { B.rows.splice(i, 1); touch(); draw(); }, '지우기'); } }))));
    });
    return h('div', null, h('div', { cls: 'tr-tw' }, h('table', { cls: 'tr-t' }, h('thead', null, head), tb)),
      h('div', { style: 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center' },
        h('button', { cls: 'sx-btn pri sm', text: '+ 줄', onclick: function () { B.rows.push({ id: rid(), c: {}, by: {}, t: {} }); touch(); draw(); } }),
        B.rows.length ? '' : h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: '줄이 없습니다. 「+ 줄」로 직접 쓰거나, Claude 채팅에서 이야기한 뒤 「넣어」라고 하세요.' })));
  }
  function group(k) {
    var steps = k === 'act' ? ACT : k === 'hero' ? HERO : B.arcSteps, easy = k === 'act' ? ACT_EASY : k === 'hero' ? HERO_EASY : [];
    if (!steps.length) return h('div', { cls: 'sx-empty', text: '인물 아크 단계가 없습니다. 위 「판 설정」에서 단계를 한 줄에 하나씩 적어 주세요.' });
    var none = B.rows.filter(function (r) { return !(r.t && r.t[k]); });
    var empty = 0, out = h('div');
    steps.forEach(function (s, i) {
      var rs = B.rows.filter(function (r) { return r.t && r.t[k] === s; });
      if (!rs.length) empty++;
      out.append(h('div', { cls: 'tr-grp' + (rs.length ? '' : ' empty') }, h('h4', null, (i + 1) + '. ' + s, easy[i] ? h('span', { cls: 'ez', text: '쉽게 말하면: ' + easy[i] }) : ''),
        rs.length ? rs.map(function (r) { return h('div', { cls: 'r' }, h('b', { text: r.ep ? r.ep + '화' : '(화 없음)' }), (r.c || {}).ev || '(핵심 사건 비어 있음)', (r.c || {}).fn ? h('span', { cls: 'sx-muted', text: ' — ' + r.c.fn }) : ''); })
          : h('div', { style: 'font-size:12.5px;color:#b0413e', text: '비어 있음 — 이 단계에 해당하는 줄이 없습니다.' })));
    });
    var extra = steps.length ? null : null;
    return h('div', null,
      h('div', { cls: 'sx-muted', style: 'font-size:12.5px;margin-bottom:8px', text: '표의 꼬리표대로 다시 묶은 것입니다. 고치려면 「표」에서 고치세요. 빈 단계 ' + empty + '개 · 꼬리표 없는 줄 ' + none.length + '개.' }),
      out, extra,
      none.length ? h('div', { cls: 'tr-grp' }, h('h4', { text: '꼬리표 없는 줄' }), none.map(function (r) { return h('div', { cls: 'r' }, h('b', { text: r.ep ? r.ep + '화' : '' }), (r.c || {}).ev || ''); })) : '');
  }
  function side() {
    var box = h('div', { cls: 'tr-side' }, h('div', { style: 'display:flex;align-items:center;gap:6px' }, h('b', { text: '보류 카드' }), h('span', { cls: 'sx-muted', style: 'font-size:12px', text: B.hold.length + '장' }), h('span', { style: 'flex:1' }),
      h('button', { cls: 'sx-btn pri sm', text: '+ 카드', onclick: function () { B.hold.unshift({ id: rid(), text: '', by: '작가', ts: Date.now() }); touch(); draw(); var t = root.querySelector('.tr-card textarea'); if (t) t.focus(); } })),
      h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:4px', text: '확정 안 된 장면 아이디어. 「표에 넣기」를 눌러야 표에 들어갑니다.' }));
    B.hold.forEach(function (c, i) {
      var ta = h('textarea', { rows: 2, spellcheck: false }); ta.value = c.text || '';
      var card = h('div', { cls: 'tr-card' + (c.by === 'Claude' ? ' cl' : '') });
      ta.oninput = function () { c.text = ta.value; c.by = '작가'; card.className = 'tr-card'; grow(ta); touch(); };
      card.append(ta, h('div', { cls: 'tl' }, c.by === 'Claude' ? h('span', { style: 'color:#6a5acd;margin-right:auto', text: 'Claude가 넣음' }) : '',
        h('button', { text: '표에 넣기', onclick: function () { var r = c.from || { id: rid(), c: { ev: c.text || '' }, by: { ev: c.by || '작가' }, t: {} }; B.rows.push(r); B.hold.splice(i, 1); touch(); view = 'table'; draw(); } }),
        h('button', { text: '지우기', onclick: function () { X.ok('이 보류 카드를 지울까요?', function () { B.hold.splice(i, 1); touch(); draw(); }, '지우기'); } })));
      box.append(card);
    });
    return box;
  }
  function settings() {
    var arc = h('input', { cls: 'sx-input', style: 'width:100%', value: B.arcName || '' });
    var steps = h('textarea', { cls: 'sx-input', rows: 8, style: 'width:100%' }); steps.value = (B.arcSteps || []).join('\n');
    X.dlg('판 설정', h('div', { style: 'display:grid;gap:8px;font-size:13.5px' }, h('b', { text: '인물 아크 이름' }), arc, h('b', { text: '인물 아크 단계 (한 줄에 하나)' }), steps,
      h('button', { cls: 'sx-btn sm', style: 'justify-self:start', text: '이 판 지우기', onclick: function () { X.ok('「' + (B.name || '') + '」 판을 지울까요? 목록에서 사라집니다(판 기록에는 남습니다).', function () { IDX.boards = IDX.boards.filter(function (x) { return x.id !== bid; }); X.store.save('cv-trindex'); B.deleted = Date.now(); touch(); list(); }, '지우기'); } })),
      [['취소'], ['저장', function () { B.arcName = arc.value.trim(); B.arcSteps = steps.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); touch(); draw(); }, 1]]);
  }
  function copyTsv() {
    var q = function (s) { s = String(s || ''); return /[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var lines = [['화'].concat(COLS.map(function (c) { return c[1]; }), ['3막', '영웅서사', (B.arcName || '인물') + ' 아크']).join('\t')];
    B.rows.forEach(function (r) { lines.push([q(r.ep)].concat(COLS.map(function (c) { return q((r.c || {})[c[0]]); }), [q((r.t || {}).act), q((r.t || {}).hero), q((r.t || {}).arc)]).join('\t')); });
    var t = lines.join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { X.toast('표를 복사했습니다. 엑셀이나 피그마 표에 붙여 넣으세요'); }, function () {
      var ta = h('textarea', { style: 'width:100%;height:50vh' }); ta.value = t; X.dlg('표 글', ta, [['닫기']]); setTimeout(function () { ta.select(); }, 50);
    });
  }
  X.register('treat', { mount: mount, show: function () { show(); } });
  window.TREAT = { reload: refresh };
})();
