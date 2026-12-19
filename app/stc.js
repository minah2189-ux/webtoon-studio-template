/* 세이브 더 캣 「보드」 따라 하기
   - Blake Snyder, Save the Cat!(2005)의 The Board: 4줄(1막 / 2막 전반 / 2막 후반 / 3막), 장면 카드 약 40장(줄마다 10장 안팎),
     카드마다 감정 변화(+/−)와 갈등(><). 15비트를 40장으로 넓힌 것.
     확인: https://savethecat.com/how-to-write-a-screenplay , https://www.supersummary.com/save-the-cat/chapters-3-5-summary
   - 웹툰 연재에 맞춰: 보드 하나 = 한 시즌·한 아크·한 회차 중 하나. 카드 하나 = (시즌이면) 회차 1~2개, (아크면) 회차, (회차면) 장면.
   - 저장: kv/stc {cur, boards:{id:{name, scope, ts, cards:[{id,row,beat,t,ep,emo,cf,line,note}]}}}. 작가 작업물 — 원고·설정 문서와 무관.
   - window.STC.mount(el) 로 작법 사전 「보드 따라 하기」 탭에 붙는다.
   - 스토리 설계판 카드와 연결(nid): 원본은 설계판 쪽지. 보드는 배치와 +/−·>< 같은 렌즈 메모만 가진다. 연결된 카드의 「무슨 일」을 고치면 설계판 쪽지 제목이 고쳐진다.
   - 소재 보관함(row -1): 아직 꽂지 않은 후보. 점검에서 빠진다.
   - 복사·둘로 나누기·여러 장 합치기, 줄 더하기(이름 바꾸기·빈 줄 빼기), 안쪽 보드(시즌 카드 → 아크 보드 → 회차 보드), 15비트 시트.
   - 카드 항목: 보드 위에는 책 항목만, 카드를 열면 「책 항목」과 「웹툰 실무 항목」(비워 둬도 경고 없음).
   - 예시 보드: craft/stc_예시_목록.json([{file,label,kind:'ours'|'other'}]) 이나 craft/stc_예시.json 이 있을 때만 단추가 보인다. */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var WK = window.WORK || {};
  var HERO = WK.hero || '주인공';
  document.head.append(h('style', { text: [
    '.st-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:12px}',
    '.st-step{border:1px solid var(--line);border-radius:12px;padding:9px 11px;background:var(--card);font-size:12.6px;line-height:1.6}',
    '.st-step b{display:block;font-size:13px;margin-bottom:2px}.st-step .n{display:inline-block;width:20px;height:20px;border-radius:50%;background:var(--acc);color:#fff;text-align:center;font-size:12px;line-height:20px;margin-right:5px}',
    '.st-step.done{border-color:#3d9a6a}.st-step.done .n{background:#3d9a6a}',
    '.st-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
    '.st-row{border:1px solid var(--line);border-radius:14px;background:var(--card);margin-bottom:10px;padding:8px 10px 10px}',
    '.st-rh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;margin-bottom:6px}.st-rh b{font-size:14px}.st-rh small{color:var(--mut);font-size:12px}',
    '.st-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:7px;padding:4px 2px 6px;min-height:90px;align-items:stretch}',
    '.st-cards.over{background:var(--accs);border-radius:10px}',
    '.st-c{border:1px solid var(--line);border-left:4px solid var(--line2);border-radius:10px;background:var(--bg,#fff);padding:6px 8px;font-size:12.3px;line-height:1.5;cursor:grab;position:relative;color:var(--ink)}',
    '[data-theme=dark] .st-c{background:#1d1b33}',
    '.st-c.la{border-left-color:#7c5cd6}.st-c.lb{border-left-color:#c9a23e}.st-c.lc{border-left-color:#b03a48}.st-c.ld{border-left-color:#3d9a6a}',
    '.st-c .ep{font-size:11px;color:var(--mut)}.st-c .bt{display:inline-block;font-size:10.5px;font-weight:800;color:#8a6a24;background:color-mix(in srgb,#c9a23e 20%,transparent);border-radius:6px;padding:0 5px;margin-bottom:2px}',
    '.st-c .mk{display:flex;gap:4px;margin-top:4px;flex-wrap:wrap}.st-c .mk span{font-size:11px;font-weight:800;border-radius:6px;padding:0 5px}',
    '.st-c .em{background:color-mix(in srgb,#3d9a6a 16%,transparent);color:#2c7a52}.st-c .em.dn{background:color-mix(in srgb,#b03a48 14%,transparent);color:#b03a48}',
    '.st-c .cf{background:var(--soft);color:var(--ink2)}.st-c .miss{background:color-mix(in srgb,#b03a48 10%,transparent);color:#b03a48}',
    '.st-c.warn{box-shadow:0 0 0 2px color-mix(in srgb,#b03a48 40%,transparent)}',
    '.st-c.ai{border-style:dashed}',
    '.st-add{min-height:70px;border:1px dashed var(--line2);border-radius:10px;background:none;color:var(--mut);font:inherit;font-size:20px;cursor:pointer}',
    '.st-beats{display:flex;gap:4px;flex-wrap:wrap}.st-beats span{font-size:11px;border-radius:6px;padding:1px 6px;background:color-mix(in srgb,#c9a23e 14%,transparent);color:#8a6a24}',
    '.st-beats span.on{background:#c9a23e;color:#fff}',
    '.st-chk{font-size:13px;line-height:1.7;margin:0;padding-left:18px}',
    '.st-f{display:grid;grid-template-columns:110px minmax(0,1fr);gap:8px 10px;align-items:center;font-size:13px}',
    '.st-f input,.st-f select,.st-f textarea{font:inherit;font-size:13.5px;width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}',
    '.st-tray{border:1.5px dashed #c9a23e;border-radius:14px;background:color-mix(in srgb,#c9a23e 6%,transparent);margin-bottom:10px;padding:8px 10px 10px}',
    '.st-c.sel{outline:3px solid var(--acc);outline-offset:1px}',
    '.st-c .nk{font-size:10.5px;font-weight:800;color:#2f6fb0;background:color-mix(in srgb,#2f6fb0 12%,transparent);border-radius:6px;padding:0 5px;margin-left:3px}',
    '.st-c .sb{font-size:10.5px;font-weight:800;color:var(--acc);background:var(--accs);border-radius:6px;padding:0 5px;margin-left:3px}',
    '.st-crumb{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px;margin-bottom:8px}',
    '.st-act{display:flex;gap:6px;flex-wrap:wrap;grid-column:1/-1;padding-top:6px;border-top:1px solid var(--line);margin-top:4px}',
    '.st-f h4{grid-column:1/-1;margin:6px 0 0;font-size:13px;color:var(--acc)}',
    '.st-f details{grid-column:1/-1}.st-f details summary{cursor:pointer;font-weight:700;font-size:13px;color:var(--acc);margin:6px 0}',
    '.st-f details .st-f{margin-top:6px}',
    '.st-sheet{width:100%;border-collapse:collapse;font-size:13px;line-height:1.6}',
    '.st-sheet td,.st-sheet th{border-bottom:1px solid var(--line);padding:7px 8px;vertical-align:top;text-align:left}',
    '.st-sheet th{font-size:12px;color:var(--mut);white-space:nowrap}',
    '.st-sheet textarea{font:inherit;font-size:13px;width:100%;box-sizing:border-box;min-height:44px;padding:5px 7px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}',
    '.st-sheet .chip{display:inline-block;font:inherit;font-size:12px;border:1px solid var(--line);border-radius:8px;background:var(--card);padding:1px 7px;margin:0 4px 4px 0;cursor:pointer;color:var(--ink)}',
    '.st-pick{max-height:52vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:4px 8px}',
    '.st-pick label{display:flex;gap:8px;align-items:flex-start;padding:5px 2px;border-bottom:1px solid var(--line);font-size:13px;line-height:1.5}',
    '.st-pick label small{color:var(--mut)}',
    '@media (max-width:860px){.st-steps{grid-template-columns:1fr 1fr}.st-f{grid-template-columns:1fr}}'
  ].join('\n') }));

  // 15비트와 줄(Board 의 4줄 중 어디에 오는지). 한국어 이름 옆에 원어.
  var BEATS = [
    [0, 'opening', '오프닝 이미지', 'Opening Image', '시작 전 주인공의 모습 한 장면. 마지막 이미지와 짝.'],
    [0, 'theme', '주제 제시', 'Theme Stated', '누군가 이 이야기의 주제를 넌지시 말한다.'],
    [0, 'setup', '설정', 'Set-Up', '주인공의 일상·결핍·주변 인물. 바뀌어야 할 것들.'],
    [0, 'catalyst', '촉매', 'Catalyst', '일상을 깨는 사건. 되돌릴 수 없다.'],
    [0, 'debate', '토론', 'Debate', '갈까 말까. 주인공이 망설인다.'],
    [1, 'b2', '2막 진입', 'Break into Two', '주인공이 스스로 선택해 새 세계로 들어간다.'],
    [1, 'bstory', 'B 스토리', 'B Story', '주제를 품은 관계(사랑·우정·스승).'],
    [1, 'fun', '재미와 놀이', 'Fun and Games', '이 작품을 고른 이유 — 약속한 재미를 보여 준다.'],
    [1, 'mid', '미드포인트', 'Midpoint', '가짜 승리 또는 가짜 패배. 판이 커진다.'],
    [2, 'bad', '악당이 다가온다', 'Bad Guys Close In', '안팎의 적이 조여 온다. 팀이 흔들린다.'],
    [2, 'lost', '절망의 순간', 'All Is Lost', '가장 낮은 곳. 무언가(누군가)를 잃는다.'],
    [2, 'dark', '영혼의 어두운 밤', 'Dark Night of the Soul', '주인공이 바닥에서 진실을 깨닫기 직전.'],
    [3, 'b3', '3막 진입', 'Break into Three', 'A·B 스토리가 만나 해답이 나온다.'],
    [3, 'finale', '피날레', 'Finale', '배운 것으로 이긴다. 옛 세계를 뒤집는다.'],
    [3, 'final', '마지막 이미지', 'Final Image', '오프닝 이미지와 반대 — 변화의 증거.']
  ];
  var ROWS = [['1막', '설정·촉매·망설임 — 웹툰이면 「왜 이 작품을 봐야 하나」를 빨리'], ['2막 전반', '새 세계에서 약속한 재미 → 미드포인트에서 판이 커짐'], ['2막 후반', '조여 오는 적 → 절망 → 바닥'], ['3막', '배운 것으로 역전 → 마지막 이미지']];
  var LINES = [['a', 'A 스토리 (' + HERO + ' 성장·사건)'], ['b', 'B 스토리 (관계·주제)'], ['c', '빌런·적'], ['d', '기타']];
  var SCOPE = { season: ['한 시즌', '카드 1장 = 회차 1~2개'], arc: ['한 아크(10~20화)', '카드 1장 = 회차 1개'], ep: ['한 회차', '카드 1장 = 장면(컷 묶음)'] };

  // 15비트의 책 위치 (스나이더 BS2, 110쪽 대본 기준 쪽수). 연재 회차로 옮긴 값은 참고용 환산일 뿐이다.
  var PAGE = { opening: [1, 1], theme: [5, 5], setup: [1, 10], catalyst: [12, 12], debate: [12, 25], b2: [25, 25], bstory: [30, 30], fun: [30, 55], mid: [55, 55], bad: [55, 75], lost: [75, 75], dark: [75, 85], b3: [85, 85], finale: [85, 110], final: [110, 110] };
  var NEXT_SCOPE = { season: 'arc', arc: 'ep', ep: 'ep' };
  var WT = [['who', '등장인물', '예: ' + HERO + ', 친구'], ['where', '장소·시점', '예: 학교 옥상, 12화 직후'], ['goal', '목표', '이 카드에서 중심 인물이 얻으려는 것'], ['res', '결과', '얻었나, 잃었나, 대신 무엇이 생겼나'], ['orig', '원작 회차', '예: 원작 52~54화'], ['link', '앞뒤 연결', '앞 카드의 결과 → 이 카드 / 이 카드 → 다음'], ['fun', '독자 재미·기대', '이 카드에서 독자가 얻는 재미, 다음 화를 보게 하는 것'], ['todo', '미정', '아직 정하지 못한 것']];
  if (WK.origin === false) WT = WT.filter(function (w) { return w[0] !== 'orig'; });

  var S = null, root, body, W = {}, selMode = false, SEL = {};
  function save() { S.ts = Date.now(); X.store.save('stc'); }
  function B() { return S.boards[S.cur]; }
  function newBoard(name, scope, parent) { var id = X.rid('b'); S.boards[id] = { name: name, scope: scope, cards: [], ts: Date.now() }; if (parent) S.boards[id].parent = parent; S.cur = id; save(); return id; }
  function beatOf(k) { return BEATS.filter(function (b) { return b[1] === k; })[0]; }
  function rowsOf(b) { return b.rows || ROWS; }
  function SBn(id) { return id && window.SB && window.SB.notes ? window.SB.notes[id] : null; }
  // 연결된 카드는 설계판 쪽지 제목을 보여 준다(원본). 쪽지가 지워졌으면 보드에 남은 글을 보여 준다.
  function txt(c) { var n = SBn(c.nid); return n ? (n.title || '') : (c.t || ''); }
  function linked(c) { return !!SBn(c.nid); }

  function mount(el) {
    root = el; body = h('div', { cls: 'sx-note', text: '불러오는 중…' }); el.replaceChildren(body);
    X.store.get('stc').then(function (d) {
      S = d; S.boards = S.boards || {};
      if (!S.cur || !S.boards[S.cur]) { var ks = Object.keys(S.boards); S.cur = ks[0] || ''; }
      draw();
      // 설계판 자료가 늦게 오면(연결 카드 제목) 다시 그린다
      if (X.board && X.board.ready) X.board.ready().then(function (ok) { if (ok) draw(); });
    });
    if (X.on) X.on('board', function () { if (S && root && root.isConnected) draw(); });
  }
  function draw() {
    var wrap = h('div');
    wrap.append(h('div', { cls: 'ch-warn', style: 'margin-bottom:10px' }, h('b', { text: '세이브 더 캣 「보드」 · ' }),
      'Blake Snyder 『Save the Cat!』(2005)의 카드 보드를 웹툰 연재용으로 옮긴 작업판입니다. 코르크판에 4줄, 장면 카드 약 40장, 카드마다 감정 변화(+/−)와 갈등(><). 스토리 설계판 카드를 가져오면 원본은 설계판에 있고, 이 보드는 배치와 표시만 가집니다. 원고·설정 문서는 바뀌지 않습니다.'));
    if (!S.cur) { wrap.append(startCard()); body.replaceWith(wrap); body = wrap; return; }
    var b = B();
    wrap.append(bar(b));
    if (b.parent && S.boards[b.parent.b]) {
      var pb = S.boards[b.parent.b], pc = pb.cards.filter(function (x) { return x.id === b.parent.c; })[0];
      wrap.append(h('div', { cls: 'st-crumb' }, h('button', { cls: 'sx-btn sm gh', text: '↑ 바깥 보드 「' + pb.name + '」로', onclick: function () { S.cur = b.parent.b; save(); draw(); } }),
        h('span', { cls: 'sx-muted', text: pc ? '이 보드는 바깥 카드 「' + txt(pc).slice(0, 40) + '」(' + (pc.ep || '') + ')를 펼친 것입니다.' : '바깥 카드가 지워졌습니다.' })));
    }
    if (b.ex && b.ex.other) wrap.append(h('div', { cls: 'sx-card', style: 'margin-bottom:10px;border-color:#c9a23e' }, h('div', { cls: 'sx-bd', style: 'font-size:13px;line-height:1.75' },
      h('b', { text: '다른 작품 예시 — ' + (b.ex.work || b.name) }), h('div', { cls: 'sx-muted', style: 'font-size:12px', text: (b.ex.by || '') + (b.ex.note ? ' · ' + b.ex.note : '') }),
      b.ex.lesson && b.ex.lesson.length ? h('div', { style: 'margin-top:6px' }, h('b', { text: '내 작품에 가져올 점' }), h('ol', { style: 'margin:4px 0 0;padding-left:20px' }, b.ex.lesson.map(function (t) { return h('li', { text: t }); }))) : null,
      h('div', { cls: 'sx-muted', style: 'font-size:12px;margin-top:6px', text: '읽는 법은 내 작품 예시 보드와 같습니다: 노란 꼬리표 = 기둥 비트, 초록 「− → +」 / 빨강 「+ → −」 = 처지 변화, 「><」 = 갈등. 위 보드 목록에서 내 보드로 바꿔 나란히 비교해 보세요.' }),
      b.ex.src && b.ex.src.length ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px' }, '출처 ', b.ex.src.map(function (u) { var hs = ''; try { hs = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { hs = '링크'; } return h('a', { href: u, target: '_blank', rel: 'noopener', style: 'margin-right:8px', text: hs + ' ↗' }); })) : null)));
    else if (b.ex) wrap.append(h('div', { cls: 'sx-card', style: 'margin-bottom:10px;border-color:#c9a23e' }, h('div', { cls: 'sx-bd', style: 'font-size:13px;line-height:1.75' },
      h('b', { text: '예시 보드 읽는 법' }), h('div', { cls: 'sx-muted', style: 'font-size:12px', text: (b.ex.by || '') + (b.ex.note ? ' · ' + b.ex.note : '') }),
      h('ol', { style: 'margin:6px 0 0;padding-left:20px' },
        h('li', { text: '노란 꼬리표 카드가 기둥 비트입니다. 먼저 이것만 위에서 아래로 읽으면 시즌 전체 뼈대가 보입니다 (촉매 → 2막 진입 → 미드포인트 → 절망 → 3막 진입).' }),
        h('li', { text: '카드 아래 초록 「− → +」는 처지가 좋아진 카드, 빨강 「+ → −」는 나빠진 카드. 한 줄을 훑으면 고구마·사이다가 어떻게 번갈아 오는지 보입니다.' }),
        h('li', { text: '「><」는 그 카드의 갈등. 왼쪽 색 띠는 이야기 줄 (보라 = ' + HERO + ' 성장·사건, 노랑 = 관계, 빨강 = 빌런·적).' }),
        h('li', { text: '아래 「점검」이 같은 방향 연속 등을 짚습니다. 예시에서 걸린 자리를 보고, 실제 원고에서도 그런지 판단해 보세요.' }),
        h('li', { text: '카드를 열고 「안쪽 보드」를 누르면 그 카드(예: 회차 여러 개)를 회차 카드로 펼쳐 볼 수 있습니다. 「15비트 시트」는 위 단추로 바꿉니다.' }),
        h('li', { text: '익숙해지면 「＋ 새 보드」로 다음 아크를 직접 깔아 보세요. 이 예시는 지우거나 고쳐도 원고·설정은 바뀌지 않습니다.' })))));
    if (b.view === 'sheet') { wrap.append(sheet(b)); body.replaceWith(wrap); body = wrap; terms(wrap); return; }
    wrap.append(steps(b));
    var ck = checks(b);
    wrap.append(tray(b));
    for (var r = 0; r < rowsOf(b).length; r++) wrap.append(row(b, r));
    wrap.append(h('div', { style: 'margin:-2px 0 10px' }, h('button', { cls: 'sx-btn sm gh', text: '＋ 줄 더하기', onclick: function () { addRow(b); } })));
    wrap.append(ck);
    body.replaceWith(wrap); body = wrap; terms(wrap);
  }
  // 작법 용어에 점선 밑줄 → 마우스를 올리면 사전 정의 (작법 사전 모듈 X.terms)
  function terms(w) { if (!X.terms) return; [w.querySelector('.ch-warn'), w.querySelector('.st-steps'), w.querySelector('.st-sheet'), w.querySelector('.sx-card .sx-note')].forEach(function (e) { if (e) X.terms.wrap(e); }); }
  function startCard() {
    var name = h('input', { cls: 'sx-input', placeholder: '보드 이름 (예: 첫 아크)', style: 'width:100%;box-sizing:border-box' });
    var sc = h('select', { cls: 'sx-sel' }, Object.keys(SCOPE).map(function (k) { return h('option', { value: k, text: SCOPE[k][0] + ' — ' + SCOPE[k][1] }); }));
    var back = Object.keys(S.boards).length ? h('button', { cls: 'sx-btn gh', text: '← 보드로 돌아가기', onclick: function () { S.cur = Object.keys(S.boards)[0]; draw(); } }) : null;
    var exBox = h('div');
    // 예시 파일이 실제로 있을 때만 단추를 보여 준다
    examples().then(function (list) {
      if (!list.length) return;
      var ours = list.filter(function (e) { return e.kind !== 'other'; }), other = list.filter(function (e) { return e.kind === 'other'; });
      exBox.replaceChildren.apply(exBox, [
        ours.length ? h('p', { cls: 'sx-note', text: '처음이면 예시 보드를 먼저 열어 보세요. 어떻게 쓰는지 한눈에 보입니다.' }) : null,
        ours.length ? h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0' }, ours.map(function (e, i) { return h('button', { cls: 'sx-btn' + (i ? '' : ' pri'), text: e.label + ' 열기', onclick: function () { example(e); } }); })) : null,
        other.length ? h('div', { style: 'margin:6px 0 4px' }, h('b', { text: '다른 작품 예시 — 비트를 이렇게 깝니다' })) : null,
        other.length ? h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px' }, other.map(function (e) { return h('button', { cls: 'sx-btn', text: e.label, onclick: function () { example(e); } }); })) : null,
        h('div', { cls: 'sx-muted', style: 'font-size:12px', text: '같은 판에 깔아 두면 내 보드와 나란히 비교할 수 있습니다(위 보드 고르기 목록에서 오가기).' })].filter(Boolean));
    });
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' },
      h('h2', { style: 'margin:0 0 6px;font-size:18px', text: '보드 시작하기' }),
      exBox, back ? h('div', { style: 'margin:8px 0' }, back) : null,
      h('div', { style: 'border-top:1px solid var(--line);margin-top:10px;padding-top:10px;display:grid;gap:8px;max-width:560px' }, h('b', { text: '내 보드 새로 만들기' }), name, sc,
        h('div', { cls: 'sx-muted', style: 'font-size:12px', text: '만든 뒤 「설계판에서 가져오기」로 스토리 설계판의 사건 카드를 소재 보관함에 불러올 수 있습니다.' }),
        h('button', { cls: 'sx-btn', text: '빈 보드 만들기', onclick: function () { newBoard(name.value.trim() || '새 보드', sc.value); draw(); } }))));
  }
  function stepState(b) {
    var cs = placed(b), beats = {}; cs.forEach(function (c) { if (c.beat) beats[c.beat] = 1; });
    var key = ['catalyst', 'b2', 'mid', 'lost', 'b3'].filter(function (k) { return beats[k]; }).length;
    return [true, key >= 5, cs.length >= 20, cs.length && cs.every(function (c) { return c.emo && c.cf; }), b.checked];
  }
  function steps(b) {
    var st = stepState(b);
    var T = [['무엇을 올릴지', '이 보드는 「' + (SCOPE[b.scope] || SCOPE.season)[0] + '」. ' + (SCOPE[b.scope] || SCOPE.season)[1] + '. 설계판 카드는 「설계판에서 가져오기」.'],
      ['기둥 비트 5개 먼저', '촉매 · 2막 진입 · 미드포인트 · 절망의 순간 · 3막 진입 카드를 먼저 꽂으세요(카드 열고 「비트」 고르기).'],
      ['줄마다 10장 안팎', '기둥 사이를 채웁니다. 한 줄에 한 문장 — 「누가 무엇을 해서 무엇이 바뀐다」.'],
      ['+/− 와 >< 적기', '카드마다 감정 변화(좋아짐 +, 나빠짐 −)와 갈등(누가 >< 누구, 무엇을 두고). 못 적는 카드는 빼거나 합칠 후보.'],
      ['점검', '아래 「점검」에서 빈칸·같은 방향 연속·갈등 없는 카드를 보고, 「AI 점검」을 받습니다.']];
    return h('div', { cls: 'st-steps' }, T.map(function (t, i) { return h('div', { cls: 'st-step' + (st[i] ? ' done' : '') }, h('b', null, h('span', { cls: 'n', text: st[i] ? '✓' : String(i + 1) }), t[0]), t[1]); }));
  }
  function bar(b) {
    var sel = h('select', { cls: 'sx-sel', onchange: function () { S.cur = sel.value; selMode = false; SEL = {}; save(); draw(); } }, Object.keys(S.boards).map(function (k) { var x = S.boards[k]; return h('option', { value: k, text: (x.parent ? '　└ ' : '') + x.name + ' (' + placed(x).length + '장)' }); }));
    sel.value = S.cur;
    var nSel = Object.keys(SEL).length;
    return h('div', { cls: 'st-bar' }, sel,
      h('button', { cls: 'sx-btn sm', text: '＋ 새 보드', title: '빈 보드 만들기 (예시 보드가 있으면 함께 보입니다)', onclick: function () { S.cur = ''; draw(); } }),
      h('button', { cls: 'sx-btn sm gh', text: '이름·범위 바꾸기', onclick: function () { boardDlg(b); } }),
      h('span', { style: 'width:8px' }),
      h('button', { cls: 'sx-btn sm' + (b.view !== 'sheet' ? ' pri' : ''), text: '카드 보드', onclick: function () { b.view = ''; save(); draw(); } }),
      h('button', { cls: 'sx-btn sm' + (b.view === 'sheet' ? ' pri' : ''), text: '15비트 시트', onclick: function () { b.view = 'sheet'; save(); draw(); } }),
      h('span', { style: 'width:8px' }),
      b.view === 'sheet' ? null : h('button', { cls: 'sx-btn sm', text: '설계판에서 가져오기', onclick: function () { pick(b); } }),
      b.view === 'sheet' ? null : h('button', { cls: 'sx-btn sm' + (selMode ? ' pri' : ' gh'), text: selMode ? '고르기 끝' : '여러 장 고르기', onclick: function () { selMode = !selMode; SEL = {}; draw(); } }),
      selMode ? h('button', { cls: 'sx-btn sm', disabled: nSel < 2, text: '고른 ' + nSel + '장 합치기', onclick: function () { merge(b); } }) : null,
      selMode ? h('button', { cls: 'sx-btn sm gh', disabled: !nSel, text: '보관함으로', onclick: function () { b.cards.forEach(function (c) { if (SEL[c.id]) c.row = -1; }); SEL = {}; save(); draw(); } }) : null,
      h('span', { style: 'flex:1' }),
      h('span', { cls: 'sx-muted', style: 'font-size:12px', text: selMode ? '카드를 눌러 고르세요' : '카드는 끌어서 옮기거나, 눌러서 고칩니다 · ' + placed(b).length + '장 (목표 약 40장)' }));
  }
  function boardDlg(b) {
    var name = h('input', { value: b.name }), sc = h('select', null, Object.keys(SCOPE).map(function (k) { return h('option', { value: k, text: SCOPE[k][0] }); })); sc.value = b.scope || 'season';
    var kids = Object.keys(S.boards).filter(function (k) { return S.boards[k].parent && S.boards[k].parent.b === S.cur; }).length;
    X.dlg('보드', h('div', { cls: 'st-f' }, '이름', name, '범위', sc, kids ? h('div', { cls: 'sx-muted', style: 'grid-column:1/-1;font-size:12px', text: '이 보드의 카드를 펼친 안쪽 보드가 ' + kids + '개 있습니다. 이 보드를 지워도 안쪽 보드는 남습니다.' }) : null),
      [['보드 지우기', function () { X.ok('「' + b.name + '」 보드를 지울까요? 되돌릴 수 없습니다. (설계판 카드는 그대로 남습니다)', function () { delete S.boards[S.cur]; S.cur = Object.keys(S.boards)[0] || ''; save(); draw(); }, '지우기'); }], ['취소'], ['저장', function () { b.name = name.value.trim() || b.name; b.scope = sc.value; save(); draw(); }, 1]]);
  }
  function placed(b) { return b.cards.filter(function (c) { return c.row >= 0; }); }
  function rowCards(b, r) { return b.cards.filter(function (c) { return c.row === r; }); }
  function addRow(b) {
    var name = h('input', { placeholder: '예: 4막(에필로그), 다음 시즌 떡밥' });
    X.dlg('줄 더하기', h('div', { cls: 'st-f' }, '줄 이름', name, h('div', { cls: 'sx-muted', style: 'grid-column:1/-1;font-size:12px', text: '책의 보드는 4줄이지만 연재 구조에 맞게 줄을 더해도 됩니다. 더한 줄에는 15비트 자리가 없습니다.' })),
      [['취소'], ['더하기', function () { b.rows = rowsOf(b).map(function (r) { return r.slice(); }); b.rows.push([name.value.trim() || ('줄 ' + (b.rows.length + 1)), '작가가 더한 줄']); save(); draw(); }, 1]]);
  }
  function rowDlg(b, r) {
    var rs = rowsOf(b), name = h('input', { value: rs[r][0] }), desc = h('input', { value: rs[r][1] || '' });
    var empty = !rowCards(b, r).length;
    X.dlg('줄 「' + rs[r][0] + '」', h('div', { cls: 'st-f' }, '이름', name, '설명', desc),
      [r >= 4 ? ['이 줄 빼기', function () { if (!empty) { X.toast('카드가 있는 줄은 뺄 수 없습니다 — 카드를 먼저 옮기세요', true); return false; } b.rows = rs.slice(); b.rows.splice(r, 1); b.cards.forEach(function (c) { if (c.row > r) c.row--; }); save(); draw(); }] : null,
        ['취소'], ['저장', function () { b.rows = rs.map(function (x) { return x.slice(); }); b.rows[r] = [name.value.trim() || rs[r][0], desc.value.trim()]; save(); draw(); }, 1]].filter(Boolean));
  }
  var dragId = '';
  function dropZone(b, box, r) {
    box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('over'); });
    box.addEventListener('dragleave', function () { box.classList.remove('over'); });
    box.addEventListener('drop', function (e) {
      e.preventDefault(); box.classList.remove('over'); var c = b.cards.filter(function (x) { return x.id === dragId; })[0]; if (!c) return;
      var els = [].slice.call(box.querySelectorAll('.st-c')).filter(function (x) { return x.getAttribute('data-id') !== c.id; });
      var before = els.filter(function (x) { var rc = x.getBoundingClientRect(); return e.clientY < rc.top || (e.clientY <= rc.bottom && e.clientX < rc.left + rc.width / 2); })[0];
      b.cards.splice(b.cards.indexOf(c), 1); c.row = r;
      if (before) { var bc = b.cards.filter(function (x) { return x.id === before.getAttribute('data-id'); })[0]; b.cards.splice(b.cards.indexOf(bc), 0, c); }
      else { var last = rowCards(b, r).pop(); b.cards.splice(last ? b.cards.indexOf(last) + 1 : b.cards.length, 0, c); }
      save(); draw();
    });
  }
  function tray(b) {
    var cs = rowCards(b, -1);
    var box = h('div', { cls: 'st-cards', style: 'min-height:' + (cs.length ? '70px' : '44px') });
    cs.forEach(function (c) { box.append(card(b, c)); });
    box.append(h('button', { cls: 'st-add', style: 'min-height:44px', title: '보관함에 후보 카드 더하기', text: '＋', onclick: function () { edit(b, blank(-1), true); } }));
    dropZone(b, box, -1);
    return h('div', { cls: 'st-tray' }, h('div', { cls: 'st-rh' }, h('b', { text: '소재 보관함' }), h('small', { text: '아직 보드에 꽂지 않은 후보 · ' + cs.length + '장 · 점검에서 빠집니다. 끌어서 아래 줄에 꽂으세요.' })), box);
  }
  function blank(r) { return { id: X.rid('c'), row: r, t: '', beat: '', emo: '', cf: '', line: 'a', ep: '', note: '' }; }
  function row(b, r) {
    var cs = rowCards(b, r), rr = rowsOf(b)[r], beats = r < 4 ? BEATS.filter(function (x) { return x[0] === r; }) : [], used = {}; cs.forEach(function (c) { if (c.beat) used[c.beat] = 1; });
    var box = h('div', { cls: 'st-cards' });
    cs.forEach(function (c) { box.append(card(b, c)); });
    box.append(h('button', { cls: 'st-add', title: '이 줄에 카드 더하기', text: '＋', onclick: function () { edit(b, blank(r), true); } }));
    dropZone(b, box, r);
    return h('div', { cls: 'st-row' }, h('div', { cls: 'st-rh' }, h('b', { text: rr[0], style: 'cursor:pointer', title: '눌러서 줄 이름 바꾸기', onclick: function () { rowDlg(b, r); } }), h('small', { text: (rr[1] || '') + ' · ' + cs.length + '장' }),
      h('div', { cls: 'st-beats' }, beats.map(function (x) { return h('span', { cls: used[x[1]] ? 'on' : '', title: x[3] + ' — ' + x[4], text: x[2] }); }))), box);
  }
  function card(b, c) {
    var bt = c.beat && beatOf(c.beat);
    var el = h('div', { cls: 'st-c l' + (c.line || 'd') + (c.ai ? ' ai' : '') + (W[c.id] ? ' warn' : '') + (SEL[c.id] ? ' sel' : ''), draggable: selMode ? 'false' : 'true', 'data-id': c.id, title: c.note || '', onclick: function () { if (selMode) { if (SEL[c.id]) delete SEL[c.id]; else SEL[c.id] = 1; draw(); return; } edit(b, c); } },
      bt ? h('div', { cls: 'bt', text: bt[2] }) : null,
      c.ep || linked(c) || c.sub ? h('div', { cls: 'ep' }, c.ep || '', linked(c) ? h('span', { cls: 'nk', title: '스토리 설계판 카드와 연결 — 글을 고치면 설계판도 고쳐집니다', text: '설계판' }) : null, c.sub && S.boards[c.sub] ? h('span', { cls: 'sb', title: '안쪽 보드가 있습니다', text: '안쪽 ' + placed(S.boards[c.sub]).length }) : null) : null,
      h('div', { text: txt(c) || '(비어 있음)' }),
      c.row < 0 ? null : h('div', { cls: 'mk' }, c.emo ? h('span', { cls: 'em' + (c.emo === '+-' ? ' dn' : ''), text: c.emo === '+-' ? '+ → −' : '− → +' }) : h('span', { cls: 'miss', text: '+/− ?' }),
        c.cf ? h('span', { cls: 'cf', text: '>< ' + c.cf }) : h('span', { cls: 'miss', text: '>< ?' })));
    el.addEventListener('dragstart', function (e) { dragId = c.id; try { e.dataTransfer.setData('text/plain', c.id); } catch (er) { } });
    return el;
  }
  function edit(b, c, isNew) {
    var t = h('textarea', { rows: 2 }); t.value = txt(c);
    var ep = h('input', { value: c.ep || '', placeholder: '예: 81화, 81~82화, 장면 3' });
    var rs = rowsOf(b);
    var rw = h('select', null, [h('option', { value: -1, text: '소재 보관함 (아직 안 꽂음)' })].concat(rs.map(function (r, i) { return h('option', { value: i, text: r[0] }); }))); rw.value = c.row;
    var bt = h('select', null, [h('option', { value: '', text: '(비트 없음)' })].concat(BEATS.map(function (x) { return h('option', { value: x[1], text: ROWS[x[0]][0] + ' · ' + x[2] + ' (' + x[3] + ')' }); }))); bt.value = c.beat || '';
    var em = h('select', null, [['', '(아직)'], ['-+', '− → + (좋아짐)'], ['+-', '+ → − (나빠짐)']].map(function (o) { return h('option', { value: o[0], text: o[1] }); })); em.value = c.emo || '';
    var cf = h('input', { value: c.cf || '', placeholder: '예: ' + HERO + ' >< 라이벌 — 약속 조건' });
    var ln = h('select', null, LINES.map(function (l) { return h('option', { value: l[0], text: l[1] }); })); ln.value = c.line || 'a';
    var nt = h('textarea', { rows: 2 }); nt.value = c.note || '';
    var wf = {}; WT.forEach(function (w) { wf[w[0]] = h('input', { value: c[w[0]] || '', placeholder: w[2] }); });
    var hint = h('div', { cls: 'sx-muted', style: 'font-size:12px;grid-column:1/-1' });
    var upd = function () { var x = beatOf(bt.value); hint.textContent = x ? x[2] + ' (' + x[3] + '): ' + x[4] : '비트는 기둥 카드에만 고르면 됩니다. 나머지 카드는 비워 두세요.'; };
    bt.onchange = function () { var x = beatOf(bt.value); if (x && +rw.value >= 0) rw.value = x[0]; upd(); }; upd();
    var dl = null;
    // 대화창의 값을 카드에 넣는다. 연결된 카드면 「무슨 일」은 설계판 쪽지 제목으로 간다.
    function collect() {
      var n = SBn(c.nid), nt0 = t.value.trim();
      if (n) { if (nt0 && nt0 !== n.title) { n.title = nt0.slice(0, 80); try { window.sbChanged(); } catch (e) { } } c.t = nt0; } else c.t = nt0;
      c.ep = ep.value.trim(); c.row = +rw.value; c.beat = bt.value; c.emo = em.value; c.cf = cf.value.trim(); c.line = ln.value; c.note = nt.value.trim();
      WT.forEach(function (w) { var v = wf[w[0]].value.trim(); if (v) c[w[0]] = v; else delete c[w[0]]; });
      delete c.ai;
      if (isNew) { b.cards.push(c); isNew = false; }
    }
    function after(fn) { return function () { collect(); var r = fn(); save(); if (r !== 'keep') { if (dl) dl.close(); draw(); } }; }
    var acts = h('div', { cls: 'st-act' },
      h('button', { cls: 'sx-btn sm gh', text: '복사', title: '같은 내용의 카드를 바로 뒤에 하나 더 (설계판 연결은 복사하지 않음)', onclick: after(function () { var d = JSON.parse(JSON.stringify(c)); d.id = X.rid('c'); d.t = txt(c); delete d.nid; delete d.sub; b.cards.splice(b.cards.indexOf(c) + 1, 0, d); X.toast('카드를 복사했습니다'); }) }),
      h('button', { cls: 'sx-btn sm gh', text: '둘로 나누기', title: '이 카드 바로 뒤에 같은 줄·회차의 빈 카드를 만들고 엽니다', onclick: function () { collect(); var d = { id: X.rid('c'), row: c.row, t: '', ep: c.ep, line: c.line, beat: '', emo: '', cf: '', note: '「' + txt(c).slice(0, 30) + '」에서 나눔' }; b.cards.splice(b.cards.indexOf(c) + 1, 0, d); save(); if (dl) dl.close(); draw(); edit(b, d); } }),
      c.row >= 0 ? h('button', { cls: 'sx-btn sm gh', text: '보관함으로', onclick: after(function () { c.row = -1; }) }) : null,
      h('button', { cls: 'sx-btn sm', text: c.sub && S.boards[c.sub] ? '안쪽 보드 열기 (' + placed(S.boards[c.sub]).length + '장)' : '안쪽 보드 만들기', title: '이 카드를 더 작은 카드로 펼칩니다 (시즌 → 아크 → 회차)', onclick: after(function () { inner(b, c); }) }),
      linked(c) ? h('button', { cls: 'sx-btn sm gh', text: '설계판에서 보기', onclick: after(function () { X.go('plan', { note: c.nid }); }) })
        : h('button', { cls: 'sx-btn sm gh', text: '설계판으로 보내기', title: '스토리 설계판 「세이브 더 캣 보드에서」 칸에 이 카드를 쪽지로 만들고 연결합니다', onclick: function () { collect(); sendToPlan(b, c).then(function () { save(); if (dl) dl.close(); draw(); }); } }));
    var mv = function (d) { return function () { var rc = rowCards(b, c.row), i = rc.indexOf(c), o = rc[i + d]; if (!o) { X.toast(d < 0 ? '이 줄 맨 앞입니다' : '이 줄 맨 뒤입니다'); return false; } var a = b.cards.indexOf(c), z = b.cards.indexOf(o); b.cards[a] = o; b.cards[z] = c; save(); draw(); X.toast(d < 0 ? '한 칸 앞으로' : '한 칸 뒤로'); return false; }; };
    var del = isNew ? null : ['카드 빼기', function () { X.ok('이 카드를 보드에서 뺄까요?' + (linked(c) ? ' (설계판 쪽지는 그대로 남습니다)' : ''), function () { b.cards.splice(b.cards.indexOf(c), 1); save(); draw(); }, '빼기'); }];
    var wtBox = h('div', { cls: 'st-f' }); WT.forEach(function (w) { wtBox.append(w[1], wf[w[0]]); }); wtBox.append('메모', nt);
    var filled = WT.some(function (w) { return c[w[0]]; }) || c.note;
    dl = X.dlg(isNew ? '카드 더하기' : '카드', h('div', { cls: 'st-f' },
      h('h4', { text: '책 항목 (스나이더 보드)' }),
      '무슨 일', t, linked(c) ? h('div', { cls: 'sx-muted', style: 'grid-column:1/-1;font-size:12px;margin-top:-4px', text: '스토리 설계판 카드와 연결돼 있습니다. 「무슨 일」을 고치면 설계판 쪽지 제목도 고쳐집니다. 나머지 항목은 이 보드에만 저장됩니다.' }) : null,
      '회차·장면', ep, '줄', rw, '비트', bt, hint, '감정 변화', em, '갈등 ><', cf, '이야기 줄', ln,
      h('div', { cls: 'sx-muted', style: 'grid-column:1/-1;font-size:12px', text: '감정 변화: 이 카드가 시작할 때와 끝날 때 주인공(또는 장면의 중심 인물) 처지가 좋아졌나(− → +) 나빠졌나(+ → −). 둘 다 아니면 이 카드는 아직 장면이 아닙니다.' }),
      h('details', filled ? { open: '' } : null, h('summary', { text: '웹툰 실무 항목 — 비워 둬도 됩니다' }), wtBox),
      isNew ? null : acts),
      [del, isNew ? null : ['◀ 앞으로', mv(-1)], isNew ? null : ['뒤로 ▶', mv(1)], ['취소'], ['저장', function () {
        var wasRow = c.row; collect();
        if (!isNew && wasRow !== c.row) { var i = b.cards.indexOf(c); b.cards.splice(i, 1); var last = rowCards(b, c.row).pop(); b.cards.splice(last && b.cards.indexOf(last) >= 0 ? b.cards.indexOf(last) + 1 : b.cards.length, 0, c); }
        save(); draw();
      }, 1]].filter(Boolean));
    setTimeout(function () { t.focus(); }, 30);
  }
  function inner(b, c) {
    if (c.sub && S.boards[c.sub]) { S.cur = c.sub; return; }
    var id = newBoard(txt(c).slice(0, 40) || '안쪽 보드', NEXT_SCOPE[b.scope] || 'ep', { b: S.cur, c: c.id });
    c.sub = id; S.cur = id;
    X.toast('안쪽 보드를 만들었습니다 · 위 「↑ 바깥 보드」로 돌아갑니다');
  }
  function sendToPlan(b, c) {
    if (!X.board) { X.toast('스토리 설계판을 찾지 못했습니다', true); return Promise.resolve(); }
    return X.board.add({ title: txt(c) || '(비어 있음)', text: [txt(c), c.ep ? '회차: ' + c.ep : '', c.cf ? '갈등: ' + c.cf : '', c.note || ''].filter(Boolean).join('\n'), src: '세이브 더 캣 보드 · ' + b.name, kind: 'me', lane: '세이브 더 캣 보드에서', st: 'dis' }).then(function (id) { if (id) c.nid = id; });
  }
  // 설계판 쪽지 고르기 → 소재 보관함(또는 고른 줄)에 연결 카드로
  function pick(b) {
    X.board.ready().then(function (ok) {
      if (!ok || !window.SB) { X.toast('스토리 설계판을 불러오지 못했습니다', true); return; }
      var SBd = window.SB, have = {}; b.cards.forEach(function (c) { if (c.nid) have[c.nid] = 1; });
      var q = h('input', { cls: 'sx-input', placeholder: '찾기 (제목·내용)', style: 'width:100%;box-sizing:border-box' });
      var bs = h('select', { cls: 'sx-sel' }, [h('option', { value: '', text: '모든 판' })].concat(Object.keys(SBd.boards || {}).map(function (k) { return h('option', { value: k, text: SBd.boards[k].name || k }); })));
      var to = h('select', { cls: 'sx-sel' }, [h('option', { value: -1, text: '소재 보관함에 (권장)' })].concat(rowsOf(b).map(function (r, i) { return h('option', { value: i, text: r[0] + ' 줄 끝에' }); })));
      var list = h('div', { cls: 'st-pick' }), chosen = {};
      function laneName(n) { var bd = SBd.boards[n.b]; var l = bd && (bd.lanes || []).filter(function (x) { return x.id === n.lane; })[0]; return (bd ? (bd.name || '') : '') + (l ? ' › ' + l.name : ''); }
      function paint() {
        list.replaceChildren();
        var ql = q.value.trim().toLowerCase();
        var ns = Object.keys(SBd.notes || {}).map(function (k) { return SBd.notes[k]; }).filter(function (n) { return n && !n.del && (!bs.value || n.b === bs.value) && (!ql || ((n.title || '') + ' ' + (n.text || '')).toLowerCase().indexOf(ql) >= 0); });
        ns.sort(function (a, z) { return (a.b + a.lane + (a.ord || 0)) < (z.b + z.lane + (z.ord || 0)) ? -1 : 1; });
        if (!ns.length) list.append(h('div', { cls: 'sx-note', style: 'padding:8px', text: '맞는 설계판 카드가 없습니다.' }));
        ns.slice(0, 300).forEach(function (n) {
          var cb = h('input', { type: 'checkbox', disabled: !!have[n.id] }); cb.checked = !!chosen[n.id];
          cb.onchange = function () { if (cb.checked) chosen[n.id] = 1; else delete chosen[n.id]; };
          list.append(h('label', null, cb, h('span', null, h('b', { text: n.title || '(제목 없음)' }), h('br'), h('small', { text: laneName(n) + (have[n.id] ? ' · 이미 이 보드에 있음' : '') + (n.ep ? ' · ' + n.ep : '') }))));
        });
        if (ns.length > 300) list.append(h('div', { cls: 'sx-note', text: '앞 300장만 보입니다. 찾기로 좁혀 주세요.' }));
      }
      q.oninput = paint; bs.onchange = paint; paint();
      X.dlg('설계판에서 가져오기', h('div', { style: 'display:grid;gap:8px' },
        h('div', { cls: 'sx-muted', style: 'font-size:12.5px;line-height:1.6', text: '스토리 설계판의 쪽지를 이 보드의 카드로 가져옵니다. 원본은 설계판에 그대로 있고, 카드는 그 쪽지를 가리킵니다. 보드에서 +/−·>< 와 자리를 정해 주세요.' }),
        h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, bs, to), q, list),
        [['취소'], ['가져오기', function () {
          var ids = Object.keys(chosen); if (!ids.length) { X.toast('고른 카드가 없습니다', true); return false; }
          var r = +to.value;
          ids.forEach(function (id) { var n = SBd.notes[id]; b.cards.push({ id: X.rid('c'), row: r, nid: id, t: n.title || '', ep: n.ep ? String(n.ep) : '', beat: '', emo: '', cf: '', line: 'a', note: '' }); });
          save(); draw(); X.toast(ids.length + '장을 ' + (r < 0 ? '소재 보관함' : rowsOf(b)[r][0] + ' 줄') + '에 가져왔습니다');
        }, 1]]);
    });
  }
  function merge(b) {
    var cs = b.cards.filter(function (c) { return SEL[c.id]; }); if (cs.length < 2) return;
    var keep = cs[0];
    X.ok(cs.length + '장을 첫 카드(「' + txt(keep).slice(0, 24) + '」)로 합칠까요? 나머지 카드는 보드에서 빠지고, 글은 「/」로 이어 붙습니다.' + (cs.some(linked) ? ' 설계판 쪽지는 지우지 않습니다.' : ''), function () {
      var eps = cs.map(function (c) { return c.ep; }).filter(Boolean);
      var tx = cs.map(txt).filter(Boolean).join(' / ');
      if (linked(keep)) { keep.note = [keep.note, '합친 카드: ' + cs.slice(1).map(txt).join(' / ')].filter(Boolean).join('\n'); } else keep.t = tx;
      if (eps.length > 1) keep.ep = eps[0] + ' ~ ' + eps[eps.length - 1];
      keep.cf = keep.cf || (cs.filter(function (c) { return c.cf; })[0] || {}).cf || '';
      keep.note = [keep.note].concat(cs.slice(1).map(function (c) { return c.note; })).filter(Boolean).join('\n');
      cs.slice(1).forEach(function (c) { b.cards.splice(b.cards.indexOf(c), 1); });
      SEL = {}; selMode = false; save(); draw(); X.toast('합쳤습니다 · 감정 변화(+/−)를 다시 확인해 주세요');
    }, '합치기');
  }
  // 15비트 시트: 비트마다 책 자리, 이 보드 환산, 꽂힌 카드, 내 한 줄
  function sheet(b) {
    b.sheet = b.sheet || {};
    var eps = h('input', { type: 'number', min: 1, value: b.eps || '', placeholder: b.scope === 'season' ? '예: ' + (WK.last || 40) : '예: 12', style: 'width:90px', onchange: function () { b.eps = +eps.value || 0; save(); draw(); } });
    var tb = h('tbody');
    BEATS.forEach(function (x) {
      var pg = PAGE[x[1]], pct = function (p) { return Math.round(p / 110 * 100); };
      var at = b.eps ? (pg[0] === pg[1] ? '약 ' + Math.max(1, Math.round(pg[0] / 110 * b.eps)) + '번째' : '약 ' + Math.max(1, Math.round(pg[0] / 110 * b.eps)) + '~' + Math.round(pg[1] / 110 * b.eps) + '번째') : '';
      var cs = placed(b).filter(function (c) { return c.beat === x[1]; });
      var ta = h('textarea', { placeholder: x[4] }); ta.value = b.sheet[x[1]] || '';
      ta.onchange = function () { var v = ta.value.trim(); if (v) b.sheet[x[1]] = v; else delete b.sheet[x[1]]; save(); };
      tb.append(h('tr', null,
        h('td', { style: 'min-width:130px' }, h('b', { text: x[2] }), h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: x[3] + ' · ' + ROWS[x[0]][0] })),
        h('td', { style: 'white-space:nowrap;font-size:12px' }, pg[0] === pg[1] ? pg[0] + '쪽 (' + pct(pg[0]) + '%)' : pg[0] + '~' + pg[1] + '쪽', at ? h('div', { cls: 'sx-muted', text: at }) : null),
        h('td', { style: 'min-width:150px' }, cs.length ? cs.map(function (c) { return h('button', { cls: 'chip', text: (c.ep ? c.ep + ' ' : '') + txt(c).slice(0, 26), onclick: function () { edit(b, c); } }); }) : h('span', { cls: 'sx-muted', style: 'font-size:12px', text: '보드에 이 비트 카드 없음' })),
        h('td', { style: 'width:42%' }, ta)));
    });
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' },
      h('h3', { style: 'margin:0 0 4px;font-size:15px', text: '15비트 시트 (Blake Snyder Beat Sheet)' }),
      h('p', { cls: 'sx-note', style: 'margin:0 0 8px', text: '보드를 깔기 전이나 후에 비트마다 한 줄씩 적어 보는 표입니다. 「책 자리」는 110쪽 영화 대본 기준 쪽수이고, 「이 보드 환산」은 그 비율을 회차·카드 수로 옮긴 참고값일 뿐입니다 — 연재 웹툰은 이 비율을 따를 필요가 없습니다. 「꽂힌 카드」는 카드 보드에서 그 비트로 고른 카드입니다.' }),
      h('label', { style: 'font-size:12.5px;display:flex;gap:6px;align-items:center;margin-bottom:8px' }, '이 보드가 다루는 회차(또는 장면) 수', eps),
      h('div', { style: 'overflow-x:auto' }, h('table', { cls: 'st-sheet' }, h('thead', null, h('tr', null, ['비트', '책 자리', '꽂힌 카드', '내 한 줄'].map(function (t) { return h('th', { text: t }); }))), tb))));
  }
  function checks(b) {
    var cs = placed(b), out = [], rs = rowsOf(b);
    W = {};
    var flag = function (c) { W[c.id] = 1; };
    var noEmo = cs.filter(function (c) { return !c.emo; }), noCf = cs.filter(function (c) { return !c.cf; });
    if (noEmo.length) { out.push('감정 변화(+/−)가 없는 카드 ' + noEmo.length + '장 — 처지가 안 바뀌면 장면이 아닙니다. 빼거나 앞뒤 카드와 합칠 후보.'); noEmo.forEach(flag); }
    if (noCf.length) { out.push('갈등(><)이 없는 카드 ' + noCf.length + '장 — 누가 무엇을 두고 부딪치는지 적어 보세요.'); noCf.forEach(flag); }
    for (var r = 0; r < rs.length; r++) {
      var rc = rowCards(b, r), i = 0;
      while (i < rc.length) {
        var j = i; while (j + 1 < rc.length && rc[j + 1].emo && rc[j + 1].emo === rc[i].emo) j++;
        var n = j - i + 1;
        if (rc[i].emo === '+-' && n >= 3) { out.push(rs[r][0] + ': 나빠지는 카드가 ' + n + '장 연속 (' + (rc[i].ep || '') + ' ~ ' + (rc[j].ep || '') + ') — 연재에서는 고구마가 이만큼 이어지면 이탈이 생기기 쉽습니다. 중간에 작은 사이다(' + HERO + '의 한 방)를 끼울 수 있는지 보세요.'); for (var k = i; k <= j; k++) flag(rc[k]); }
        else if (rc[i].emo === '-+' && n >= 4 && r < 3) out.push(rs[r][0] + ': 좋아지는 카드가 ' + n + '장 연속 (' + (rc[i].ep || '') + ' ~ ' + (rc[j].ep || '') + ') — 사이다는 좋지만 긴장이 풀릴 수 있습니다. 다음 위협이 그 사이에 보이는지 확인. (3막 피날레의 연속 상승은 정상)');
        i = j + 1;
      }
    }
    if (cs.length >= 8 || !b.parent) ['catalyst', 'b2', 'mid', 'lost', 'b3'].forEach(function (k) { if (!cs.some(function (c) { return c.beat === k; })) out.push('기둥 비트 「' + beatOf(k)[2] + '」 카드가 아직 없습니다.'); });
    rs.slice(0, 4).forEach(function (r, i) { var n = rowCards(b, i).length; if (cs.length >= 20 && (n < 6 || n > 15)) out.push(r[0] + ' 카드가 ' + n + '장 — 다른 줄과 균형이 많이 다릅니다(책 기준 줄마다 10장 안팎).'); });
    // 안쪽 보드: 바깥 카드의 +/− 와 안쪽 처음·끝이 맞는지
    if (b.parent && S.boards[b.parent.b]) {
      var pc = S.boards[b.parent.b].cards.filter(function (x) { return x.id === b.parent.c; })[0], last = cs.filter(function (c) { return c.emo; }).pop();
      if (pc && pc.emo && last && last.emo !== pc.emo) out.push('바깥 카드는 「' + (pc.emo === '+-' ? '+ → −(나빠짐)' : '− → +(좋아짐)') + '」인데 이 안쪽 보드의 마지막 카드는 「' + (last.emo === '+-' ? '나빠짐' : '좋아짐') + '」으로 끝납니다. 어느 쪽이 맞는지 보세요.');
    }
    var res = h('div');
    if (b.review) res.append(h('div', { cls: 'sx-card', style: 'margin-top:8px' }, h('div', { cls: 'sx-bd' }, h('b', { text: 'AI 점검 (' + X.when(b.review.ts) + ') · 참고용' }), X.md ? (function () { var d = h('div'); X.md(d, b.review.t); return d; })() : h('div', { text: b.review.t }))));
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' }, h('h3', { style: 'margin:0 0 6px;font-size:15px', text: '점검' }),
      out.length ? h('ul', { cls: 'st-chk' }, out.map(function (t) { return h('li', { text: t }); })) : h('div', { cls: 'sx-note', text: cs.length ? '기계 점검에서 걸린 것이 없습니다.' : '카드를 더하면 여기서 바로 점검합니다.' }),
      h('div', { style: 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap' }, cs.length ? h('button', { cls: 'sx-btn sm', text: 'AI 점검 받기 (Claude)', onclick: function (e) { review(b, e.target); } }) : null),
      res));
  }
  function boardText(b) {
    return rowsOf(b).map(function (r, i) { return '## ' + r[0] + '\n' + rowCards(b, i).map(function (c, j) { var bt = c.beat && beatOf(c.beat); return (j + 1) + '. ' + (bt ? '[' + bt[2] + '] ' : '') + (c.ep ? '(' + c.ep + ') ' : '') + txt(c) + ' | 감정 ' + (c.emo === '+-' ? '+→−' : c.emo === '-+' ? '−→+' : '?') + ' | 갈등 ' + (c.cf || '?') + ' | 줄 ' + (c.line || '').toUpperCase() + WT.filter(function (w) { return c[w[0]]; }).map(function (w) { return ' | ' + w[1] + ' ' + c[w[0]]; }).join(''); }).join('\n'); }).join('\n\n');
  }
  function review(b, btn) {
    btn.disabled = true; btn.textContent = 'Claude가 보는 중…';
    var input = X.ai.RULES + (WK.title ? '\n\n=== 작품: ' + WK.title + ' (주인공 ' + HERO + ') ===' : '') + '\n\n=== 세이브 더 캣 보드 「' + b.name + '」 (' + (SCOPE[b.scope] || SCOPE.season)[0] + ') ===\n' + boardText(b) +
      '\n\n=== 할 일 ===\nBlake Snyder의 보드 원칙(4줄, 약 40장, 카드마다 감정 변화 +/− 와 갈등 ><, 15비트의 자리)과 상업 웹툰 연재(회차 끝 훅, ' + HERO + '의 성장·사이다, 고구마가 길게 이어지지 않게)로 점검하라. ' +
      '1) 가장 약한 카드 3장과 이유 2) 빠진 비트·자리가 어긋난 비트 3) 빼거나 합칠 카드 4) 더 재미있게 바꿀 카드 하나를 구체적 사건으로. 짧게. 보드를 고치지 말고 제안만. 결정은 작가가 한다.';
    X.ai.claude(input).then(function (t) { b.review = { t: t, ts: Date.now() }; b.checked = true; save(); draw(); }, function (e) { btn.disabled = false; btn.textContent = 'AI 점검 받기 (Claude)'; X.toast(X.ai.errText(e), true); });
  }
  // 예시 보드: 사용법을 보여 주는 해석이지 작품 분석 확정이 아님. 파일이 있는 것만 목록에 오른다.
  var exList = null;
  function getJson(file) { return fetch('../craft/' + encodeURIComponent(file), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function examples() {
    if (exList) return Promise.resolve(exList);
    var listed = getJson('stc_예시_목록.json').then(function (a) {
      return (Array.isArray(a) ? a : []).filter(function (e) { return e && e.file; }).map(function (e) { return { file: String(e.file), label: e.label || e.file, kind: e.kind === 'other' ? 'other' : 'ours' }; });
    }, function () { return []; });
    var mine = getJson('stc_예시.json').then(function (d) { return d && d.cards ? [{ file: 'stc_예시.json', label: '내 작품 예시 보드', kind: 'ours', data: d }] : []; }, function () { return []; });
    return Promise.all([mine, listed]).then(function (a) {
      var all = a[0].concat(a[1].filter(function (e) { return e.file !== 'stc_예시.json'; }));
      // 목록에 있어도 실제로 불러와지는 파일만 남긴다
      return Promise.all(all.map(function (e) { return e.data ? e : getJson(e.file).then(function (d) { e.data = d; return d && d.cards ? e : null; }, function () { return null; }); }))
        .then(function (xs) { exList = xs.filter(Boolean); return exList; });
    });
  }
  function example(e) {
    if (!e || !e.data) { X.toast('예시를 불러오지 못했습니다', true); return; }
    var d = e.data, other = e.kind === 'other';
    var id = X.rid('b');
    S.boards[id] = { name: d.name || e.label, scope: d.scope || 'season', eps: other ? 0 : (WK.last || 0), ts: Date.now(), ex: { by: d.by, note: d.note, work: d.work || '', lesson: d.lesson || [], src: d.src || [], other: other }, cards: (d.cards || []).map(function (c) {
      return { id: X.rid('c'), row: +c.row || 0, ep: c.ep || '', t: c.t || '', beat: c.beat || '', emo: c.emo || '', cf: c.cf || '', line: c.line || 'a', note: other ? '다른 작품 예시 — ' + (d.work || '') + ', 작가 미확인' : '예시 — 회차 요약 기준, 작가 미확인', ai: true };
    }) };
    S.cur = id; save(); draw();
    X.toast('예시 보드를 열었습니다 · 점선 카드 = 예시로 채운 카드');
  }
  window.STC = { mount: mount, open: function (id) { if (S && S.boards[id]) { S.cur = id; draw(); } } };
})();
