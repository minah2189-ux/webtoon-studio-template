/* 캐릭터 서사 — 인물별 심층 분석 · 관계 심리 · 감정선 · 성장 설계
   자료: chars/인물분석.json (작가의 Claude가 글콘티·원작을 읽고 채우는 AI 초안 — 작가 미승인). 없거나 비어 있으면 안내만 보인다.
     {hero:'주인공 id(선택)', same:{다른id:기준id}(선택), chars:{id:{name,aliases,one_line,deep,arc,compare,rel,hero:{to_hero,from_hero,orig_eps,co_op},skills,gear,...}},
      roster:[{id,name,...}], light:[...], relmap:{rank,pairs,questions}, research}
   - 모든 항목은 근거 종류(원작 사실 · 웹툰 공개 · 작가 설정 · AI 해석 · AI 제안)를 따로 표시한다. 이 화면은 아무것도 확정하지 않는다.
   - 작가가 고른 것·고친 것·판단만 kv/chars 에 저장되고, 바꿀 때마다 이전 값이 기록으로 남는다.
     kv/chars = {pick:{id:{opt, ts}}, mine:{id:[{id,title,type,steps:[{stage,t,ep}],hist,ts}]}, cmp:{id:{i:{v,hist}}}, mark:{id:{path:{v,note,hist}}}} */
(function () {
  'use strict';
  var X = window.STUDIO; if (!X) return;
  var h = X.h;
  var S1 = (X.data && X.data.s1) || { sum: {}, ev: [] };
  var W = window.WORK || {}, HERO = W.hero || '주인공', ORIG = W.origin !== false, LAST = W.last || 0;
  var RANGE = LAST ? '1~' + LAST + '화' : '지금까지';
  document.head.append(h('style', { text: [
    '.ch-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}',
    '.ch-warn{border:1px dashed var(--line2);border-radius:12px;padding:8px 12px;font-size:12.5px;color:var(--ink2);background:var(--panel);margin-bottom:12px;line-height:1.6}',
    '.ch-k{display:inline-block;font-size:10.5px;font-weight:700;border-radius:6px;padding:0 6px;margin-right:5px;vertical-align:1px;white-space:nowrap}',
    '.ch-k.orig{background:var(--o-bg);color:var(--o-fg)}.ch-k.web{background:var(--w-bg);color:var(--w-fg)}.ch-k.author{background:var(--m-bg);color:var(--m-fg)}',
    '.ch-k.memo{background:transparent;color:var(--m-fg);border:1px dashed var(--m-fg)}.ch-k.ai{background:var(--a-bg);color:var(--a-fg)}.ch-k.prop{background:transparent;color:var(--acc);border:1px dashed var(--acc)}',
    '.ch-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}',
    '.ch-card{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:11px 13px;cursor:pointer;text-align:left;font-family:inherit;color:var(--ink);display:flex;flex-direction:column;gap:5px}',
    '.ch-card:hover{border-color:var(--acc)}.ch-card b{font-size:15px}.ch-card p{margin:0;font-size:12.5px;line-height:1.6;color:var(--ink2);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}',
    '.ch-lay{display:grid;grid-template-columns:170px minmax(0,1fr);gap:14px;align-items:start}',
    '.ch-side{position:sticky;top:70px;display:flex;flex-direction:column;gap:3px;max-height:calc(100vh - 90px);overflow:auto}',
    '.ch-side button{border:0;background:none;text-align:left;padding:6px 9px;border-radius:8px;font-family:inherit;font-size:13px;color:var(--ink2);cursor:pointer}',
    '.ch-side button.on{background:var(--accs);color:var(--acc);font-weight:700}',
    '.ch-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0 12px}',
    '.ch-tabs button{border:1px solid var(--line2);background:var(--panel);border-radius:999px;padding:4px 11px;font-size:12.5px;font-family:inherit;color:var(--ink2);cursor:pointer}',
    '.ch-tabs button.on{background:var(--navy2,#2a2466);color:#fff!important;border-color:transparent}',
    '.ch-f{border:1px solid var(--line);border-radius:12px;background:var(--panel);margin-bottom:9px}',
    '.ch-f>.ch-fh{padding:8px 12px;font-weight:800;font-size:13.5px;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
    '.ch-f>.ch-fh small{font-weight:400;color:var(--mut)}',
    '.ch-f>.ch-fb{padding:8px 12px;display:flex;flex-direction:column;gap:6px}',
    '.ch-e{font-size:13px;line-height:1.65}',
    '.ch-fx{border:0;background:none;color:var(--acc);font:inherit;font-size:12px;cursor:pointer;padding:0 4px;margin-left:3px;opacity:.35;vertical-align:1px}.ch-e:hover .ch-fx,.ch-fx:focus{opacity:1}',
    '.ch-fixed{background:color-mix(in srgb,#c9a23e 10%,transparent);border-radius:6px;padding:2px 6px}.ch-was{font-size:11.5px;color:var(--mut)}.ch-was summary{cursor:pointer}',
    '.ch-del{opacity:.6;font-size:12px}.ch-del summary{cursor:pointer}',
    '@media (hover:none){.ch-fx{opacity:.8}}',
    '.ch-ev{display:flex;flex-wrap:wrap;gap:3px;margin-top:2px}.ch-ev span,.ch-ev button{font-size:10.5px;color:var(--mut);border:1px solid var(--line);border-radius:6px;padding:0 5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.ch-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}',
    '.ch-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;align-items:start}',
    '.ch-opt{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:10px 12px}',
    '.ch-opt.pick{border:2px solid var(--acc)}',
    '.ch-st{border-left:3px solid var(--line2);padding:3px 0 3px 9px;margin:5px 0;font-size:12.8px;line-height:1.6}',
    '.ch-st i{font-style:normal;font-weight:700;font-size:11px;color:var(--acc);display:block}',
    '.ch-chain{display:flex;flex-wrap:wrap;gap:6px;align-items:stretch}',
    '.ch-chain>div{flex:1 1 150px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;font-size:12px;line-height:1.55;background:var(--panel)}',
    '.ch-chain>div b{display:block;font-size:11px;color:var(--acc)}',
    '.ch-svg{width:100%;height:auto;background:var(--panel);border:1px solid var(--line);border-radius:14px;touch-action:manipulation}',
    '.ch-svg text{font-family:inherit;fill:var(--ink)}',
    '.ch-svg .eg{cursor:pointer}.ch-svg .eg:hover path{stroke-width:4}',
    '.ch-svg .nd{cursor:pointer}',
    '.ch-zm{position:sticky;top:72px;z-index:3;float:right;margin:8px 8px -48px 0;display:flex;gap:2px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:3px;box-shadow:0 2px 8px rgba(30,30,80,.12)}',
    '.ch-zm button{border:0;background:none;font:inherit;font-size:13px;padding:3px 9px;border-radius:7px;cursor:pointer;color:var(--ink)}.ch-zm button:hover{background:var(--accs)}',
    '.ch-zh{font-size:11.5px;color:var(--mut);padding:0 8px 0 4px;border-left:1px solid var(--line);margin-left:4px}',
    '.ch-tl{overflow:auto}.ch-tl table{min-width:880px}',
    '.ch-tl td{font-size:12px;line-height:1.55}',
    '.ch-bar{height:9px;border-radius:5px;background:var(--acc);opacity:.75}',
    '@media (max-width:760px){.ch-lay{grid-template-columns:1fr}.ch-side{position:static;flex-direction:row;flex-wrap:wrap;max-height:none}}'
  ].join('\n') }));

  var KN = { orig: '원작 사실', web: '웹툰 공개', author: '작가 설정', ai: 'AI 해석', prop: 'AI 제안', memo: '작가 메모' };
  var DEEP = [['temperament', '기질'], ['values', '가치관'], ['surface_vs_inner', '겉과 속'], ['desire', '욕망'], ['lack', '결핍'], ['fear', '두려움'], ['inferiority', '열등감'], ['wound', '상처'],
    ['emotion_handling', '감정 처리'], ['defense', '방어기제'], ['attitude_to_others', '타인을 대하는 태도'], ['decision_rule', '판단 기준'], ['contradiction', '내적 모순'], ['speech_habits', '말투·습관'],
    ['charm', '매력'], ['change_so_far', '지금까지의 변화'], ['unresolved', '미해결 갈등'], ['growth_potential', '성장 가능성']];
  var ARCF = [['now', '지금 상태'], ['want', '원하는 것 (욕망)'], ['need', '필요한 것'], ['false_belief', '잘못된 믿음'], ['wound_effect', '상처가 행동에 미치는 영향'], ['conflicts_ahead', '앞으로 부딪힐 갈등'],
    ['trigger', '변화의 계기'], ['overcome_event', '극복 사건'], ['setback', '실패·후퇴'], ['after', '변화 뒤'], ['endpoint', '최종 도달점']];
  var ARCT = { positive: '긍정적 변화', negative: '부정적 변화', flat: '평평한 아크(본인은 그대로, 주변을 바꿈)', undecided: '미정' };
  var STAGES = ['기존 상태', '갈등 발생', '변화의 계기', '선택', '실패·후퇴', '극복', '새로운 상태'];
  var VERD = { keep: '유지할 매력', changed: '이미 달라진 부분', usable: '활용 가능' };
  var MYV = ['미정', '확인 완료 (AI 판단대로)', '유지할 매력', '이미 달라진 부분', '활용 가능', '쓰지 않음'];
  var PH = [['past', '과거'], ['s1', '지금까지'], ['s2', '다음 전개'], ['final', '최종부']];
  var TOHERO = { who_for_hero: HERO + '에게 어떤 사람인가', draws_out: HERO + '에게서 끌어내는 것', values: HERO + '의 가치관을 흔드는 점', goals: HERO + '의 목표에 주는 영향', wound: HERO + '의 상처를 건드리는 점', reaction_to_mistakes: HERO + '의 실수에 대한 반응', new_experience: HERO + '에게 처음 겪게 하는 것', growth_trigger: HERO + ' 성장의 계기', power_growth: HERO + '의 힘 성장에 주는 영향', hero_charm_only_here: '이 인물 앞에서만 보이는 ' + HERO + '의 매력', irreplaceable: '대체할 수 없는 이유' };
  var FROMHERO = { before_after: HERO + '을(를) 만나기 전과 후', feelings: HERO + '에 대한 감정', impact: HERO + '이(가) 준 영향', belief_shift: '바뀐 믿음', faces_past: HERO + ' 때문에 마주한 과거', new_choices: HERO + ' 때문에 하게 된 선택', final_change: '최종 변화' };
  var ROLES = { main_story: '중심 이야기에서', with_hero: HERO + '와(과)의 관계에서', party: '파티 안에서', conflict: '갈등 구조에서', world_info: '세계관 정보', fun: '재미 담당', unique_charm: '고유한 매력', difference: '다른 인물과의 차이', by_season: '시즌별 역할', overlap_or_underused: '겹침 · 덜 쓰인 점' };
  var COMBAT = { attack: '공격', defense: '방어', evade_move: '회피·이동', tactics: '전술', judgment: '판단', crisis: '위기 대응', signature: '대표 기술·장면', habits: '전투 습관', strength: '강점', weakness: '약점', teamwork: '연계', direction: '연출' };
  var DIR = { pose: '자세', angle: '앵글', effects: '효과', sequence: '컷 흐름' };

  var LIGHT = {}, F = null, loadP = null, D = null, root, body, mode = 'list', cid = '', ctab = 'deep', phase = 's1';
  function load() {
    if (loadP) return loadP;
    loadP = fetch('../chars/' + encodeURIComponent('인물분석.json'), { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { F = d && typeof d === 'object' ? d : {}; F.chars = F.chars || {}; F.roster = F.roster || []; norm(); return F; }, function () { F = { chars: {}, roster: [], research: null, err: 1 }; return F; });
    return loadP;
  }
  // 같은 인물이 두 id로 나온 것을 하나로 모은다 (인물분석.json 의 same: {다른id: 기준id} · 원본 파일은 고치지 않음)
  var SAME = {}, NAMES = {};
  function norm() {
    SAME = (F.same && typeof F.same === 'object') ? F.same : {};
    var fix = function (k) { return SAME[k] || k; };
    (F.roster || []).forEach(function (r) { r.id = fix(r.id); NAMES[r.id] = r.name; });
    F.light = (F.light || []).filter(function (c) { c.id = fix(c.id); (c.relations || []).forEach(function (r) { r.to = fix(r.to); }); return !F.chars[c.id]; });
    LIGHT = {}; F.light.forEach(function (c) { LIGHT[c.id] = c; NAMES[c.id] = c.name; });
    Object.keys(F.chars).forEach(function (k) { var c = F.chars[k]; NAMES[k] = c.name; (c.rel || []).forEach(function (r) { r.to = fix(r.to); if (r.to_name && !NAMES[r.to]) NAMES[r.to] = r.to_name; }); });
  }
  function C(id) { return (F && F.chars[id]) || null; }
  // 주인공 id: 인물분석.json 의 hero → WORK.hero 와 이름·별칭이 같은 인물 → 첫 인물
  function hid() {
    if (!F || !F.chars) return '';
    var all = Object.keys(F.chars); if (F.hero && F.chars[F.hero]) return F.hero;
    var hit = ''; if (W.hero) all.forEach(function (k) { var c = F.chars[k]; if (!hit && (c.name === W.hero || (c.aliases || []).indexOf(W.hero) >= 0)) hit = k; });
    return hit || all[0] || '';
  }
  // 인물 순서: 주인공 → 명단(roster) 순 → 나머지
  function ids() { var all = Object.keys(F.chars), o = [hid()].concat((F.roster || []).map(function (r) { return r.id; })).concat(all), out = []; o.forEach(function (k) { if (k && all.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); }); return out; }
  function nameOf(id) { var c = C(id); if (c) return c.name; return NAMES[id] || id; }
  function findId(name) {
    name = String(name || '').trim(); if (!name) return '';
    var hit = '';
    Object.keys(F.chars).forEach(function (k) { var c = F.chars[k]; if (!hit && (c.name === name || (c.aliases || []).indexOf(name) >= 0 || c.name.slice(1) === name || name.indexOf(c.name) >= 0)) hit = k; });
    if (!hit) (F.roster || []).forEach(function (r) { if (!hit && (r.name === name || (r.aliases || []).indexOf(name) >= 0)) hit = r.id; });
    return hit;
  }
  function kb(k) { return h('span', { cls: 'ch-k ' + (k || 'ai'), text: KN[k] || k || '구분 없음' }); }
  function evs(list) { list = (list || []).filter(Boolean); return list.length ? h('div', { cls: 'ch-ev' }, list.slice(0, 8).map(function (e) { return X.epLink(String(e)); })) : null; }
  /* ---------- 작가 수정 ----------
     kv/chars.fix = {<문장 키>: {from, to, del, k, ev, where, ts, st:'new'|'done', at, files:[], note, hist:[]}}
     - 같은 AI 문장은 홈페이지 어디에 나오든(인물 상세·관계 지도·타임라인…) 고친 글로 보인다.
     - 저장소(분석 JSON) 반영은 작가의 Claude 가 하고 st 를 done 으로 바꾼다. */
  function fk(t) { t = String(t || '').replace(/\s+/g, ' ').trim(); var x = 5381; for (var i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) >>> 0; return 'f' + x.toString(36) + t.length.toString(36); }
  function FX() { if (!D) return {}; D.fix = D.fix || {}; return D.fix; }
  function rawT(e) { return typeof e === 'string' ? e : (e && (e.t || e.q || e.name)) || ''; }
  function fixOf(e) { var t = rawT(e); return t ? FX()[fk(t)] || null : null; }
  function tx(e) { var f = fixOf(e); return f ? (f.del ? '' : f.to) : rawT(e); }
  var fxWhere = '';
  function whereNow() { return mode === 'map' ? '관계 지도 · ' + nameOf(rmCenter) + (rmSel ? ' ↔ ' + nameOf(rmSel) : '') : mode === 'one' ? '인물 상세 · ' + nameOf(cid) + ' · ' + ctab : '캐릭터 서사 · ' + mode; }
  function setFix(e, to, del, note) {
    var t = rawT(e), key = fk(t), M = FX(), old = M[key];
    if (!del && String(to).trim() === t.trim()) { if (old) { M[key] = Object.assign({}, old, { to: t, del: false, undo: 1, st: 'new', ts: Date.now(), hist: (old.hist || []).concat([{ to: old.to, del: old.del, ts: old.ts }]).slice(-30) }); save(); } return; }
    M[key] = { from: t, to: del ? '' : String(to).trim(), del: !!del, k: (e && e.k) || 'ai', ev: (e && e.ev) || [], where: fxWhere || whereNow(), note: note || '', ts: Date.now(), st: 'new',
      hist: old ? (old.hist || []).concat([{ to: old.to, del: old.del, ts: old.ts }]).slice(-30) : [] };
    save();
  }
  /* 작가 수정 창
     - 맨 위 「어디가 왜 틀렸나요?」 — 평소 말로 적으면 그 이유가 Claude 에게 그대로 간다.
     - 「틀렸다고 알리기」: Claude 가 원문 대조 → 맞으면 모든 곳을 고치고 원인을 기록한다.
     - 「저장 (작가 확정)」: 고친 문장을 바로 확정한다.
     - 두 경우 모두 몇 초 뒤 Claude 세션을 부른다(연결돼 있을 때만). */
  function fixDlg(e) {
    var t = rawT(e), f = fixOf(e), lab = function (x, m) { return h('div', { style: 'font-size:12px;font-weight:800;color:var(--mut);margin:' + (m || '0') + ' 0 4px', text: x }); };
    var why = h('textarea', { cls: 'sx-in', style: 'width:100%;box-sizing:border-box;min-height:64px;font:inherit;font-size:13.5px', placeholder: '평소 말로 적으면 됩니다. 예: 이 대사는 이 인물이 한 말이 아님 / 12화에서 둘이 이미 화해했잖아' });
    why.value = (f && (f.claim || f.note)) || '';
    var ta = h('textarea', { cls: 'sx-in', style: 'width:100%;box-sizing:border-box;min-height:80px;font:inherit;font-size:13.5px' }); ta.value = f && !f.del && f.to ? f.to : t;
    var box = h('div');
    var bd = h('div', null,
      lab('지금 적힌 내용'),
      h('div', { cls: 'ch-e', style: 'background:var(--soft);border-radius:8px;padding:8px 10px;margin-bottom:10px' }, kb((e && e.k) || 'ai'), t, evs(e && e.ev)),
      box,
      lab('어디가 왜 틀렸나요?  (Claude가 그대로 읽습니다)', '6px'), why,
      lab('고친 문장  (알면 고쳐 적기 · 몰라도 됨)', '10px'), ta,
      h('p', { cls: 'sx-note', text: '「틀렸다고 알리기」 — 이유만 적어도 됩니다. Claude가 ' + (ORIG ? '원작·' : '') + '글콘티를 다시 대조해, 작가님 말이 맞으면 이 내용이 나오는 모든 곳(홈페이지·인물 분석 파일)을 고치고, 왜 틀렸는지 원인을 기록해 다음 분석부터 같은 실수를 막습니다. 원문이 분석 쪽이면 근거 줄을 이 문장 아래에 답합니다. 「저장 (작가 확정)」 — 고친 문장이 바로 확정됩니다.' }));
    findLines(e).then(function (r) {
      if (!r.qs.length || !r.found.length) return;
      box.append(lab('이 문장의 인용을 글콘티에서 찾은 줄 (줄 앞 이름 = 말한 사람)'));
      r.found.slice(0, 4).forEach(function (x) { box.append(h('div', { style: 'border-left:3px solid var(--acc);padding:3px 9px;margin:4px 0;font-size:12.6px;line-height:1.6;color:var(--ink)' },
        h('div', null, X.epLink('웹툰 ' + x.ep + '화'), h('span', { cls: 'sx-muted', text: ' 글콘티 ' + x.line + '줄' })), x.before && x.before.length < 120 ? h('div', { cls: 'sx-muted', text: x.before }) : null, h('b', { text: x.text }))); });
    });
    var changed = function () { return ta.value.trim() && ta.value.trim() !== t.trim(); };
    X.dlg('작가 수정', bd, [
      ['틀렸다고 알리기 → Claude', function () {
        if (!why.value.trim()) { X.toast('무엇이 왜 틀렸는지 한 줄 적어 주세요', true); why.focus(); return false; }
        var key = fk(t), M = FX(), old = M[key];
        M[key] = { from: t, to: old && !old.del && old.to ? old.to : t, sug: changed() ? ta.value.trim() : '', del: false, k: (e && e.k) || 'ai', ev: (e && e.ev) || [], where: fxWhere || whereNow(), claim: why.value.trim(), st: 'check', ts: Date.now(), hist: old ? (old.hist || []).concat([{ to: old.to, del: old.del, st: old.st, ts: old.ts }]).slice(-30) : [] };
        save(); X.toast('보냈습니다 · Claude가 원문을 대조해 고치고 원인을 기록합니다'); afterFix(); autoWake();
      }, 1],
      ['저장 (작가 확정)', function () {
        if (!changed()) { X.toast('고친 문장이 그대로입니다. 문장을 고치거나 「틀렸다고 알리기」를 누르세요', true); return false; }
        setFix(e, ta.value, false, why.value.trim()); X.toast('고쳤습니다 · 저장소 문서는 Claude가 이어서 고칩니다'); afterFix(); autoWake();
      }],
      ['고민됨 · 회의하기', function () { meetDraft(C(cid) || C(rmCenter), '이 분석 문장을 고칠지 회의 (' + whereNow() + ') 「' + (t.length > 36 ? t.slice(0, 36) + '…' : t) + '」', t, (changed() ? ta.value : '') + (why.value.trim() ? '\n작가 생각: ' + why.value.trim() : '')); }],
      ['이 문장 지우기', function () { var w = why.value.trim(); X.ok('이 문장을 틀린 내용으로 지울까요? (원래 문장은 기록에 남습니다)', function () { setFix(e, '', true, w); X.toast('지웠습니다 · 저장소 문서는 Claude가 이어서 고칩니다'); afterFix(); autoWake(); }, '지우기'); }],
      f ? ['AI 원래 문장으로 되돌리기', function () { setFix(e, t, false); X.toast('되돌렸습니다'); afterFix(); }] : null, ['취소']].filter(Boolean));
    setTimeout(function () { why.focus(); }, 30);
  }
  // 작가가 고치거나 지적하면 몇 초 모았다가 Claude 세션을 부른다(여러 개 고쳐도 한 번)
  var wakeT = null;
  function wakeSummary() {
    return Object.keys(D.fix || {}).filter(function (k) { return D.fix[k].st === 'new' || D.fix[k].st === 'check'; }).slice(0, 12).map(function (k) { var x = D.fix[k];
      return ('· [' + (x.where || '') + '] ' + (x.st === 'check' ? '틀렸다고 알림: 「' + x.from + '」 / 작가: ' + x.claim + (x.sug ? ' / 작가 안: ' + x.sug : '') : x.del ? '지움: 「' + x.from + '」' + (x.note ? ' / 이유: ' + x.note : '') : '「' + x.from + '」 → 「' + x.to + '」' + (x.note ? ' / 이유: ' + x.note : ''))).slice(0, 400); }).join('\n');
  }
  function autoWake() {
    if (!window.LIVE || !window.LIVE.wake) return;
    clearTimeout(wakeT);
    wakeT = setTimeout(function () { window.LIVE.wake(root, wakeSummary()).then(function (err) { X.toast(err ? 'Claude를 바로 부르지 못했습니다: ' + err + ' — 위쪽 막대에서 다시 부르거나 예약 실행이 처리합니다' : 'Claude에게 보냈습니다 · 몇 분 안에 고치기 시작합니다', !!err); }); }, 3500);
  }
  var afterFix = function () { draw(); };
  // 뒤로 가기 기록: 인물·탭·보기·관계 지도 중심/선택이 바뀔 때마다
  function navMark() { if (!X.navMark) return; X.navMark(mode === 'one' ? { mode: 'one', id: cid, tab: ctab } : mode === 'map' ? { mode: 'map', center: rmCenter, sel: rmSel || '' } : { mode: mode }); }
  /* 반박
     - 문장 속 인용(「…」)을 웹툰 글콘티에서 바로 찾아 누가 말했는지 보여 준다(화면 안에서 즉시).
     - 작가가 이유를 적어 「AI에게 확인 맡기기」 하면 st:'check' 로 남고, Claude 가 원문(원작·글콘티)을 대조해
       작가 말이 맞으면 모든 곳을 고치고(done), 원문이 분석을 뒷받침하면 근거와 함께 답한다(answered). */
  var CONTI = null;
  function conti() { if (!CONTI) CONTI = fetch('../conti/' + encodeURIComponent('글콘티.json'), { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); return CONTI; }
  function findLines(e) {
    var t = rawT(e), qs = [], m, re = /[「『"“]([^」』"”]{4,})[」』"”]/g;
    while ((m = re.exec(t))) m[1].split(/…|\.\.\.|\?|!|\./).forEach(function (x) { x = x.trim(); if (x.length >= 5) qs.push(x); });
    var eps = []; [].concat((e && e.ev) || [], e && e.ep ? [e.ep] : []).forEach(function (x) { var r = /웹툰\s*(\d+)/.exec(String(x)); if (r && eps.indexOf(r[1]) < 0) eps.push(r[1]); });
    return conti().then(function (C0) {
      var out = [], seen = {}, keys = eps.concat(Object.keys(C0).filter(function (k) { return eps.indexOf(k) < 0; }));
      qs.forEach(function (q) { var hit = 0; keys.forEach(function (k) { if (hit >= 2) return; var L = String(C0[k] || '').split('\n'); L.forEach(function (ln, i) { if (hit >= 2 || ln.indexOf(q) < 0) return; var id = k + ':' + i; if (seen[id]) return; seen[id] = 1; hit++; out.push({ ep: k, line: i + 1, text: ln.trim(), before: (L[i - 1] || '').trim() }); }); }); });
      return { qs: qs, found: out };
    });
  }
  // 작가 확정 수정이 저장소 문서에 반영됐는지 (st:'new' = 대기, 'done' = Claude 가 반영, 'conflict' = 원작·공개 원고와 어긋나 작가 확인 필요)
  function pending() {
    var n = 0, done = 0, cf = 0, ans = 0; if (!D) return { n: 0, done: 0, cf: 0, ans: 0 };
    var cnt = function (x) { if (!x) return; if (x.st === 'new' || x.st === 'check') n++; else if (x.st === 'done') done++; else if (x.st === 'conflict') cf++; else if (x.st === 'answered') ans++; };
    Object.keys(D.fix || {}).forEach(function (k) { cnt(D.fix[k]); });
    var R0 = D.rmap || {}; Object.keys(R0.types || {}).forEach(function (k) { cnt(R0.types[k]); });
    Object.keys(R0.notes || {}).forEach(function (k) { Object.keys(R0.notes[k] || {}).forEach(function (j) { var x = R0.notes[k][j]; if (x && x.t) cnt(x); }); });
    return { n: n, done: done, cf: cf, ans: ans };
  }
  function fixBar() {
    var p = pending(); if (!p.n && !p.done && !p.cf && !p.ans) return;
    var msg = h('span'), bar = h('div', { cls: 'ch-warn', style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-style:solid;border-color:#c9a23e' },
      h('b', { text: '작가 수정·지적' }), p.n ? 'Claude 처리 대기 ' + p.n + '건' : '', p.ans ? ' · 지적에 Claude 답 ' + p.ans + '건(해당 문장 아래)' : '', p.done ? ' · 반영됨 ' + p.done + '건' : '', p.cf ? h('span', { style: 'color:#b03a48', text: ' · 원작·공개 원고와 어긋나 확인 필요 ' + p.cf + '건 (작가 질문함)' }) : '',
      p.n && window.LIVE && window.LIVE.wake ? h('button', { cls: 'sx-btn sm', text: '지금 Claude에게 반영 요청', onclick: function (e) { e.target.disabled = true; msg.textContent = '요청하는 중…'; var sm = wakeSummary(); window.LIVE.wake(bar, sm).then(function (err) { msg.textContent = err ? err + ' — 예약 실행이 있으면 그때 처리합니다' : 'Claude에게 보냈습니다. 몇 분 안에 저장소 문서를 고치기 시작합니다'; e.target.disabled = false; }); } }) : h('span', { cls: 'sx-muted', text: p.n ? '예약 실행이 있으면 그때 반영합니다' : '' }), msg);
    body.append(bar);
  }
  function ent(e) {
    if (e == null) return null;
    var f = fixOf(e), t = rawT(e), k = typeof e === 'string' ? 'ai' : e.k;
    var pen = h('button', { cls: 'ch-fx', title: '틀린 곳 고치기 (같은 문장이 나오는 모든 곳에 반영)', text: '✎', onclick: function (ev) { ev.stopPropagation(); fixDlg(e); } });
    var tail = typeof e === 'string' ? [] : [e.ep ? h('span', { cls: 'sx-muted' }, ' · ', X.epRef(e.ep) ? X.epLink(String(e.ep)) : e.ep) : null, evs(e.ev)];
    if (f && (f.st === 'check' || f.st === 'answered')) return h('div', { cls: 'ch-e' }, kb(k), t, pen, tail,
      h('div', { cls: 'rm-note', style: 'margin-top:4px' }, h('b', { style: 'display:block;font-size:11px;color:#9a7720', text: f.st === 'check' ? '작가가 틀렸다고 알림 · Claude가 원문 확인 중' : '작가 지적에 대한 Claude 확인' }), '작가: ' + (f.claim || ''), f.sug ? h('div', { cls: 'sx-muted', text: '작가 안: ' + f.sug }) : null,
        f.st === 'answered' ? h('div', { style: 'margin-top:4px' }, h('b', { text: 'Claude: ' }), f.answer || '', evs(f.answer_ev),
          h('div', { style: 'display:flex;gap:6px;margin-top:5px;flex-wrap:wrap' },
            h('button', { cls: 'sx-btn sm gh', text: '알겠어요', onclick: function () { f.st = 'closed'; f.ts = Date.now(); save(); afterFix(); } }),
            h('button', { cls: 'sx-btn sm', text: '그래도 고치기 (작가 확정)', onclick: function () { fixDlg(e); } }))) : null));
    if (f && f.st === 'closed' && !f.del && f.to === t) return h('div', { cls: 'ch-e' }, kb(k), t, pen, tail);
    if (f && f.del) return h('details', { cls: 'ch-e ch-del' }, h('summary', null, h('span', { cls: 'ch-k author', text: '작가가 지움' }), h('s', { text: t.length > 40 ? t.slice(0, 40) + '…' : t })), h('div', { cls: 'sx-muted', style: 'font-size:12px' }, '원래 문장: ' + t, pen));
    if (f) return h('div', { cls: 'ch-e ch-fixed' }, h('span', { cls: 'ch-k author', text: '작가 확정' }), f.to, pen, tail, h('details', { cls: 'ch-was' }, h('summary', { text: '원래 AI 문장' }), h('div', null, kb(k), t)));
    return h('div', { cls: 'ch-e' }, kb(k), t, pen, tail);
  }
  function ents(list) { list = Array.isArray(list) ? list : list ? [list] : []; return list.length ? list.map(ent) : [h('div', { cls: 'sx-note', text: '(분석에 없음 — 근거가 부족하면 비워 둡니다)' })]; }
  function field(title, list, sub) { return h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh' }, title, sub ? h('small', { text: sub }) : null), h('div', { cls: 'ch-fb' }, ents(list))); }
  function pick(el, id, what) { X.pickable(el, { src: '캐릭터 서사 · ' + nameOf(id) + ' · ' + what + ' (AI 초안)', kind: 'ai', lane: '회의에서 담은 것' }); return el; }
  function save() { X.store.save('chars'); }
  function sub(o, k, d) { o[k] = o[k] || d; return o[k]; }

  /* ---------- 틀 ---------- */
  var MODES = [['list', '인물 목록'], ['one', '인물 상세'], ['map', '관계 심리 지도'], ['tl', '감정 변화 타임라인'], ['web', HERO + ' 상호 영향 · 역할'], ['skill', '스킬 한눈에 · 아이디어'], ['craft', '작법 이론 · 흥행 캐릭터']];
  var segEl;
  function build(el) {
    root = el;
    segEl = h('div', { cls: 'sx-seg' });
    body = h('div');
    el.append(h('div', { cls: 'sx-ph' }, h('h1', { text: '캐릭터 서사' }), h('span', { cls: 'sx-sub', text: '인물별 심층 분석 · 관계 심리 · 감정선 · 성장 설계' + (ORIG ? ' · 원작·각색 비교' : '') })),
      h('div', { cls: 'ch-warn' }, h('b', { text: 'AI 초안 · 작가 미승인. ' }), '항목마다 근거 종류를 따로 붙였습니다: ', kb('orig'), kb('web'), kb('author'), kb('ai'), kb('prop'),
        ' 근거가 부족한 심리·과거는 만들지 않고 비워 두었고, 모든 인물에게 성장 서사를 만들지 않았습니다(평평한 아크·미정 포함). 작가가 고른 것과 고친 것만 저장되며 바꿀 때마다 기록이 남습니다.'),
      h('div', { cls: 'ch-top' }, segEl, h('button', { cls: 'sx-btn sm gh', text: '기존 인물 자료 (자료실)', onclick: function () { X.go('lib', { sub: 'looks' }); } })), body);
  }
  function drawSeg() {
    segEl.replaceChildren();
    MODES.forEach(function (m) { segEl.append(h('button', { cls: mode === m[0] ? 'on' : '', text: m[1], onclick: function () { if (m[0] === 'one' && !cid) cid = hid(); mode = m[0]; draw(); } })); });
  }
  function draw() {
    drawSeg(); body.replaceChildren();
    if (!F) { body.append(h('div', { cls: 'sx-note', text: '인물 분석을 읽는 중…' })); return; }
    if (F.err || (!Object.keys(F.chars).length && !(F.roster || []).length && !(F.light || []).length && !(mode === 'craft' && F.research))) { body.append(emptyState()); return; }
    navMark(); fixBar(); ({ list: vList, one: vOne, map: vMap, tl: vTl, web: vWeb, skill: vSkillAll, craft: vCraft })[mode]();
  }

  // 자료가 없을 때: 작가의 Claude가 글콘티를 읽고 chars/인물분석.json 을 채운다는 안내
  function emptyState() {
    var A0 = W.author || '작가';
    return h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd', style: 'line-height:1.75' },
      h('h3', { style: 'margin:0 0 6px', text: '아직 인물 분석 자료가 없어요' }),
      h('p', { style: 'margin:0 0 8px;font-size:13.5px', text: '이 화면은 chars/인물분석.json 을 읽어 인물별 심층 분석 · 관계 심리 지도 · 감정선 · 성장 설계를 보여 줍니다. 이 파일은 ' + A0 + '님이 직접 만들 필요가 없어요. ' + A0 + '님의 Claude가 글콘티' + (ORIG ? '와 원작을' : '를') + ' 읽고 채웁니다.' }),
      h('b', { style: 'font-size:13px', text: '어떻게 넣나요' }),
      h('ol', { style: 'margin:4px 0 8px;padding-left:20px;font-size:13px' },
        h('li', { text: '글콘티가 conti/글콘티.json 에 들어 있는지 확인합니다' + (ORIG ? ' (원작은 원작/원작.json).' : '.') }),
        h('li', { text: 'Claude에게 평소 말로 「글콘티 읽고 인물 분석 만들어 줘」라고 말합니다.' }),
        h('li', { text: 'Claude가 chars/인물분석.json 을 채우고 올리면, 이 화면을 새로 고칩니다. 인물 목록이 보이면 끝입니다.' })),
      h('p', { cls: 'sx-note', style: 'margin:0', text: 'AI 분석은 모두 초안(작가 미승인)입니다. ' + A0 + '님이 고르거나 고친 것만 따로 저장되고, 바꿀 때마다 기록이 남습니다.' + (F && F.err ? ' (지금은 chars/인물분석.json 파일을 찾지 못했습니다.)' : '') })));
  }

  /* ---------- 스킬 한눈에 · 아이디어
     - 지금 스킬: 인물 분석 초안의 skills(상태 「공개」인 것만 공개 스킬로 셈). 작가 설계: kv/chars.design.
     - 아이디어: craft/스킬_아이디어.json (AI 제안 · 작가 미승인). 「내 설계로 가져오기」를 눌러야 그 인물의 작가 설계(생각 메모)로 들어간다. */
  var SKI = null, skOnly = true;
  function skIdeas() { return SKI ? Promise.resolve(SKI) : fetch('../craft/' + encodeURIComponent('스킬_아이디어.json'), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { SKI = d; return d; }, function () { SKI = { chars: [] }; return SKI; }); }
  function skDefined(k) { var st = String(k.status || ''), nm = String(k.name || ''); return /^공개/.test(st) && !/이름 미공개|명칭 미공개|미공개\)|이름·/.test(st + nm) && !/^없음/.test(nm); }
  function vSkillAll() {
    var box = h('div'); body.append(box);
    box.append(h('div', { cls: 'sx-note', text: '불러오는 중…' }));
    skIdeas().then(function (I) {
      var byId = {}; (I.chars || []).forEach(function (x) { byId[x.id] = x; });
      var only = h('label', { style: 'font-size:13px;display:flex;gap:5px;align-items:center' }, h('input', { type: 'checkbox', checked: skOnly, onchange: function (e) { skOnly = e.target.checked; draw(); } }), '아직 스킬이 정해지지 않은 인물만');
      var tb = h('tbody'), n = 0;
      ids().forEach(function (k) {
        var c = C(k); if (!c) return;
        var sk = c.skills || [], def = sk.filter(skDefined), und = sk.filter(function (x) { return !skDefined(x); });
        var des = ((D.design || {})[k] || []).filter(function (x) { return x.type === 'skill' && !x.del; });
        var idea = byId[k];
        var none = !def.length;
        if (skOnly && ((!none && !idea) || (idea && idea.excluded))) return;
        n++;
        tb.append(h('tr', null,
          h('td', null, h('button', { cls: 'sx-btn sm gh', text: c.name, title: '이 인물의 「스킬·장비」 탭 열기', onclick: function () { cid = k; mode = 'one'; ctab = 'skill'; draw(); } }), none ? h('div', { style: 'margin-top:3px' }, X.tag('dis', '스킬 미정')) : null),
          h('td', null, def.length ? def.map(function (x) { return h('div', { text: '· ' + (x.name || '') }); }) : h('span', { cls: 'sx-muted', text: '없음' })),
          h('td', null, und.length ? und.map(function (x) { return h('div', { cls: 'sx-muted', text: '· ' + (x.name || '') + ' (' + String(x.status || '').slice(0, 14) + ')' }); }) : '-'),
          h('td', null, des.length ? des.map(function (x) { return h('div', null, X.tag(x.st === 'fix' ? 'fix' : x.st === 'can' ? 'can' : 'dis', x.st === 'fix' ? '확정' : x.st === 'can' ? '후보' : '메모'), ' ', x.name || '(이름 없음)'); }) : '-'),
          h('td', null, idea && idea.excluded ? h('span', { cls: 'sx-muted', text: '각색에서 뺌 (작가)' }) : idea ? h('button', { cls: 'sx-btn sm', text: '아이디어 ' + (idea.ideas || []).length + '개 보기', onclick: function () { var t = document.getElementById('sk-i-' + k); if (t) { t.open = true; t.scrollIntoView({ block: 'start' }); } } }) : h('span', { cls: 'sx-muted', text: '-' }))));
      });
      var cards = h('div', { style: 'margin-top:16px' });
      (I.chars || []).forEach(function (x) {
        var c = C(x.id);
        var d = h('details', { id: 'sk-i-' + x.id, cls: 'ch-f', style: 'scroll-margin-top:80px' },
          h('summary', { style: 'cursor:pointer;font-weight:800;font-size:14.5px' + (x.excluded ? ';opacity:.6' : ''), text: (x.name || x.id) + ' — 스킬 아이디어 ' + (x.ideas || []).length + '개' + (x.excluded ? ' · 각색에서 뺌 (작가)' : '') }),
          x.excluded ? h('div', { cls: 'ch-e', style: 'color:#b03a48;font-weight:700', text: x.excluded }) : null,
          h('div', { cls: 'ch-fb' },
            x.now ? h('div', { cls: 'ch-e' }, h('b', { text: '지금: ' }), x.now) : null,
            x.basis ? h('div', { cls: 'ch-e' }, h('b', { text: '바탕으로 쓴 인물 설정: ' }), x.basis) : null,
            (x.ideas || []).map(function (it) {
              var rows = [['effect', '효과'], ['cond', '조건'], ['cost', '대가·한계'], ['trial', '얻는 과정'], ['ep', '얻는·쓰는 화'], ['orig', '연결할 원작'], ['why', '서사에서의 의미'], ['hero', HERO + '와(과)의 관계·콤보'], ['scene', '연출 포인트'], ['risk', '위험'], ['conflict', '기존 설정과 충돌']].filter(function (f) { return ORIG || f[0] !== 'orig'; });
              return h('div', { style: 'border:1px solid var(--line);border-radius:12px;padding:9px 12px;margin:8px 0;background:var(--panel)' },
                h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' + (it.dropped ? ';opacity:.6' : '') }, h('b', { style: 'font-size:14px', text: it.name || '(이름 없음)' }), it.dropped ? X.tag('no', '뺌 (작가)') : X.tag('dis', 'AI 제안')),
                it.dropped ? h('div', { cls: 'ch-e', style: 'color:#b03a48;font-weight:700', text: it.dropped }) : null,
                rows.map(function (f) { return it[f[0]] ? h('div', { cls: 'ch-e', style: f[0] === 'conflict' && !/^없음/.test(it[f[0]]) ? 'color:#b03a48' : '' }, h('b', { text: f[1] + ': ' }), it[f[0]]) : null; }),
                c && !it.dropped && !x.excluded ? h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px' },
                  h('button', { cls: 'sx-btn sm pri', text: '내 설계로 가져오기', title: '이 인물의 「스킬·장비」 탭 작가 설계에 「생각 메모」로 들어갑니다', onclick: function (e) {
                    D.design = D.design || {}; D.design[x.id] = D.design[x.id] || [];
                    var d2 = { id: X.rid('d'), type: 'skill', st: 'memo', ts: Date.now(), from: '스킬 아이디어(AI 제안 ' + (I.date || '') + ')에서 가져옴 · ' + X.when(Date.now()), hist: [] };
                    DF.forEach(function (f) { d2[f[0]] = it[f[0]] || ''; });
                    D.design[x.id].push(d2);
                    D.hist = (D.hist || []).concat([{ ts: Date.now(), id: x.id, what: '스킬 설계: ' + (it.name || '') + ' 가져옴(스킬 아이디어)' }]).slice(-500); save();
                    e.target.disabled = true; e.target.textContent = '가져왔습니다';
                  } }),
                  h('button', { cls: 'sx-btn sm gh', text: '이 아이디어로 회의', onclick: function () {
                    if (!window.LIVE || !window.LIVE.start) { X.toast('공동 작가실이 아직 준비되지 않았습니다', true); return; }
                    window.LIVE.start('[스킬 아이디어] ' + (x.name || '') + ' · ' + (it.name || '') + '\n' + rows.map(function (f) { return it[f[0]] ? f[1] + ': ' + it[f[0]] : ''; }).filter(Boolean).join('\n') + '\n\n이 스킬이 ' + (x.name || '') + '의 확정 설정·성격·전투 방식과 맞는지, ' + HERO + '의 성장·사이다를 빼앗지 않는지, 독자 재미를 더 키울 대안이 있는지 각자 독립적으로 봐 줘.', { kind: 'char', ctx: x.id, quick: true });
                  } }),
                  h('button', { cls: 'sx-btn sm gh', text: '스킬 탭 열기', onclick: function () { cid = x.id; mode = 'one'; ctab = 'skill'; draw(); } })) : null);
            })));
        cards.append(d);
      });
      box.replaceChildren(
        h('div', { cls: 'sx-note', text: '인물별 지금 스킬(분석 초안 기준, 「공개」만 공개 스킬로 셈)과 작가 설계, 아직 스킬이 없는 인물에게 어울릴 아이디어(AI 제안 · 작가 미승인)를 모았습니다. 아이디어는 「내 설계로 가져오기」를 눌러야 그 인물의 작가 설계(생각 메모)에 들어가고, 확정은 그 인물 「스킬·장비」 탭에서 작가가 바꿉니다.' }),
        h('div', { style: 'display:flex;gap:10px;align-items:center;margin:8px 0' }, only, h('span', { cls: 'sx-muted', style: 'font-size:12px', text: n + '명' })),
        h('div', { style: 'overflow:auto' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, ['인물', '공개된 스킬', '미공개·미정', '작가 설계', '아이디어'].map(function (t) { return h('th', { text: t }); }))), tb)),
        (I.chars || []).length ? h('h3', { style: 'margin:18px 0 4px', text: '스킬 아이디어 (AI 제안 · ' + (I.date || '') + ')' }) : h('div', { cls: 'sx-note', style: 'margin-top:12px', text: '아직 아이디어 자료가 없습니다.' }),
        I.by ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: I.by }) : null,
        cards);
    });
  }

  /* ---------- 인물 목록 ---------- */
  function vList() {
    var g = h('div', { cls: 'ch-grid' });
    ids().forEach(function (k) {
      var c = C(k), p = (D.pick || {})[k], mine = ((D.mine || {})[k] || []).length;
      g.append(h('button', { cls: 'ch-card', onclick: function () { cid = k; mode = 'one'; ctab = 'deep'; draw(); } },
        h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, h('b', { text: c.name }), h('span', { cls: 'sx-chip', text: ARCT[(c.arc || {}).type] || '아크 미정' })),
        h('p', { text: c.one_line || '' }),
        h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap' }, X.tag('dis', 'AI 초안'), p ? X.tag('can', '작가가 고른 안 있음') : null, mine ? X.tag('wip', '내 안 ' + mine) : null)));
    });
    var q = h('input', { cls: 'sx-input', type: 'search', placeholder: '명단에서 찾기 (이름·소속·회차)', style: 'max-width:320px' });
    var tb = h('tbody');
    function fillR() {
      var t = q.value.trim(); tb.replaceChildren();
      (F.roster || []).filter(function (r) { return !t || JSON.stringify(r).indexOf(t) >= 0; }).forEach(function (r) {
        var has = !!C(r.id), lt = LIGHT[r.id];
        tb.append(h('tr', null, h('td', null, h('b', { text: r.name }), (r.aliases || []).length ? h('div', { cls: 'sx-muted', text: r.aliases.join(', ') }) : null),
          h('td', { text: [ORIG ? r.orig_first : '', r.web_first].filter(Boolean).join(' / ') || '-' }), h('td', { text: r.affiliation || '' }), h('td', { text: r.grade || '' }),
          h('td', null, kb(r.k), r.one_line || ''),
          h('td', null, has ? h('button', { cls: 'sx-btn sm', text: '심층 분석', onclick: function () { cid = r.id; mode = 'one'; ctab = 'deep'; draw(); } })
            : lt ? h('span', { style: 'display:inline-flex;gap:4px' }, h('button', { cls: 'sx-btn sm', text: '간단 분석', onclick: function () { lightDlg(lt); } }), h('button', { cls: 'sx-btn sm gh', text: '심층 요청', onclick: function () { askAnalysis(r); } }))
            : h('button', { cls: 'sx-btn sm gh', text: '분석 요청', title: '공동 작가실에 이 인물 분석 회의를 엽니다', onclick: function () { askAnalysis(r); } }))));
      });
    }
    q.addEventListener('input', fillR); fillR();
    var IMP = { '높음': 0, '중간': 1, '낮음': 2 };
    var lg = h('div', { cls: 'ch-grid' });
    (F.light || []).slice().sort(function (a, b) { return (b.promote ? 1 : 0) - (a.promote ? 1 : 0) || (IMP[a.importance] || 3) - (IMP[b.importance] || 3); }).forEach(function (c) {
      lg.append(h('button', { cls: 'ch-card', onclick: function () { lightDlg(c); } },
        h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, h('b', { text: c.name }), h('span', { cls: 'sx-chip', text: '중요도 ' + (c.importance || '?') }), c.promote ? X.tag('can', '심층 분석 추천') : null),
        h('p', { text: c.why || '' }),
        h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap' }, X.tag('dis', 'AI 간단 분석'), (c.conflicts || []).length ? X.tag('wip', '자료 충돌 ' + c.conflicts.length) : null, (c.open_questions || []).length ? h('span', { cls: 'sx-chip', text: '질문 ' + c.open_questions.length }) : null)));
    });
    body.append(g, (F.light || []).length ? h('div', { style: 'margin-top:16px' }, h('h3', { style: 'margin:0 0 4px', text: '간단 분석 ' + F.light.length + '명' }), h('p', { cls: 'sx-note', text: '중요도와 활용 가능성에 따라 범위를 넓혔습니다. 심층 분석 추천(promote)은 앞으로의 전개에서 활용 여지가 큰 인물입니다. 자료 충돌은 지우지 않고 각 인물에 보존하며 작가 질문함에도 올라갑니다.' }), lg) : '', h('div', { cls: 'sx-card', style: 'margin-top:14px' }, h('div', { cls: 'sx-hd' }, h('span', { text: '전체 인물 명단 ' + (F.roster || []).length + '명 · 첫 등장 근거' }), q),
      h('div', { cls: 'sx-bd', style: 'overflow:auto;max-height:520px' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, ['이름', ORIG ? '첫 등장 (원작 / 웹툰)' : '첫 등장 (웹툰)', '소속', '등급', '한 줄 (근거 종류)', ''].map(function (t) { return h('th', { text: t }); }))), tb))));
  }
  function lightDlg(c) {
    var b = h('div');
    var sec = function (t, arr, fn) { if (!(arr || []).length) return; b.append(h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh', text: t + ' ' + arr.length }), h('div', { cls: 'ch-fb' }, arr.map(fn)))); };
    b.append(h('div', { cls: 'ch-warn' }, h('b', { text: 'AI 간단 분석 · 작가 미승인 · ' + (c.date || '') }), ' 중요도 ' + (c.importance || '?') + (c.promote ? ' · 심층 분석 추천' : '')), h('p', { text: c.why || '' }));
    sec('확인된 사실', c.facts, function (e) { return ent(e); });
    sec('활용 방향 (제안)', c.use, function (e) { return ent(e); });
    sec(ORIG ? '원작 에피소드 후보' : '에피소드 후보', c.ep_candidates, function (e) { return h('div', { cls: 'ch-e' }, X.srcChip(e.ep || ''), ' ' + (e.what || e.t || '') + (e.why ? ' — ' + e.why : ''), ORIG && /원작/.test(e.ep || '') ? h('button', { cls: 'sx-btn sm gh', style: 'margin-left:6px', text: '원문 보기', onclick: function () { origView(e.ep); } }) : null); });
    sec('관계', c.relations, function (r) { return h('div', { cls: 'ch-e' }, h('b', { text: nameOf(r.to) + ': ' }), r.t || '', ' ', kb(r.k)); });
    sec('스킬', c.skills, function (k) { return h('div', { cls: 'ch-e' }, h('b', { text: (k.name || '') + ' ' }), (k.effect || '') + (k.status ? ' · ' + k.status : ''), ' ', kb(k.src)); });
    sec('자료 충돌 · 보존 (원문 대조)', c.conflicts, function (x) { return h('div', { cls: 'ch-e' }, x.t || String(x), (x.ev || []).length ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: '근거: ' + x.ev.join(' · ') }) : null); });
    sec('작가 확인이 필요한 질문', c.open_questions, function (t) { return h('div', { cls: 'ch-e', text: '· ' + (t.t || t) }); });
    pick(b, c.id, '간단 분석');
    X.dlg(c.name + ' · 간단 분석', b, [['작가 질문함', function () { X.go('ask', { cat: '전체' }); }], ['심층 분석 요청', function () { askAnalysis({ id: c.id, name: c.name }); }], ['닫기']]);
  }
  /* 원작 원문 보기: 공동 작가실의 자료 색인에서 그 화를 읽는다 (원작이 없는 작품이면 쓰지 않음) */
  function origView(ep) {
    if (!ORIG) return;
    if (X.openEp && X.openEp(String(ep || ''))) return;
    var m = /(\d+)/.exec(String(ep || '')); if (!m || !/원작/.test(ep)) { X.toast('원작 회차 표기가 아닙니다: ' + ep, true); return; }
    if (!window.LIVE || !window.LIVE.read) { X.toast('원문 색인이 아직 준비되지 않았습니다. 잠시 뒤 다시 눌러 주세요', true); return; }
    var n = m[1], box = h('div', { cls: 'ct-text', style: 'white-space:pre-wrap;max-height:65vh;overflow:auto;font-size:13.5px;line-height:1.8', text: '원작 ' + n + '화를 읽는 중…' });
    X.dlg('원작 ' + n + '화 원문', box, [['원작·각색 비교에서 보기', function () { X.go('cmp', { q: '원작 ' + n + '화' }); }], ['닫기']]);
    var tries = ['원작 ' + n + '화', '원작 제' + n + '화', '원작 ' + n];
    (function next(i) { if (i >= tries.length) { box.textContent = '원작 ' + n + '화를 색인에서 찾지 못했습니다.'; return; } window.LIVE.read(tries[i]).then(function (t) { box.textContent = t + '\n\n(앞부분만 보여 줍니다. 전체는 「원작·각색 비교」나 자료실에서)'; }, function () { next(i + 1); }); })(0);
  }
  /* 작가 설계: 스킬·특별 아이템 (kv/chars.design[인물]). AI 제안은 「제안」으로만 들어오고 작가가 가져와야 내 설계가 된다 */
  var skRefresh = null;
  X.on('asks', function () { if (skRefresh) skRefresh(); });
  var DF = [['name', '이름'], ['effect', '효과'], ['cond', '조건'], ['cost', '대가·한계'], ['trial', '시험·얻는 과정'], ['ep', '얻는·쓰는 화'], ['orig', '연결할 원작 에피소드'], ['why', '서사에서의 의미']].filter(function (f) { return ORIG || f[0] !== 'orig'; });
  function designBox(c, type) {
    var lab = type === 'item' ? '특별 아이템' : '스킬', box = h('div', { cls: 'sx-card', style: 'margin-top:14px' });
    function list() { D.design = D.design || {}; D.design[c.id] = D.design[c.id] || []; return D.design[c.id]; }
    function rec(why) { D.hist = (D.hist || []).concat([{ ts: Date.now(), id: c.id, what: lab + ' 설계: ' + why }]).slice(-500); save(); if (type === 'skill' && skRefresh) skRefresh(); }
    function draw2() {
      var mine = list().filter(function (x) { return x.type === type && !x.del; });
      var bd = h('div', { cls: 'sx-bd' });
      if (!mine.length) bd.append(h('p', { cls: 'sx-note', text: '아직 작가 설계가 없습니다. 직접 쓰거나 Claude 제안을 받아 골라 가져오세요. 빈칸은 비워 두셔도 됩니다.' }));
      mine.forEach(function (x) { bd.append(row(x)); });
      var out = h('div');
      bd.append(h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px' },
        h('button', { cls: 'sx-btn sm', text: '새 ' + lab + ' 직접 쓰기', onclick: function () { list().push({ id: X.rid('d'), type: type, st: 'memo', ts: Date.now(), hist: [] }); rec('새로 씀'); draw2(); } }),
        h('button', { cls: 'sx-btn sm pri', text: 'Claude에게 ' + lab + ' 제안 받기', onclick: function () { propose(out); } })), out);
      box.replaceChildren(h('div', { cls: 'sx-hd' }, h('span', { text: '작가 설계 · ' + lab }), h('span', { cls: 'sx-muted', style: 'font-size:12px', text: '확정 아님 · 바꿀 때마다 기록' })), bd);
    }
    function row(x) {
      var g = h('div', { cls: 'ch-f' });
      var head = h('div', { cls: 'ch-fh', style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, h('b', { text: x.name || '(이름 없음)' }), X.tag(x.st === 'fix' ? 'fix' : x.st === 'can' ? 'can' : 'dis', x.st === 'fix' ? '확정 (작가)' : x.st === 'can' ? '활용 후보' : '생각 메모'), x.from ? h('span', { cls: 'sx-muted', style: 'font-size:11.5px', text: x.from }) : null);
      var fb = h('div', { cls: 'ch-fb', style: 'display:grid;grid-template-columns:120px 1fr;gap:4px 8px;align-items:start' });
      DF.forEach(function (f) {
        var i = h('textarea', { rows: 1, style: 'width:100%;font:inherit;font-size:13px;border:1px solid var(--line2);border-radius:8px;padding:4px 7px;background:var(--panel);color:var(--ink);resize:vertical' }); i.value = x[f[0]] || '';
        i.addEventListener('change', function () { var old = x[f[0]] || ''; x[f[0]] = i.value; x.ts = Date.now(); x.hist = (x.hist || []).concat([{ ts: x.ts, k: f[1], from: old.slice(0, 200), to: i.value.slice(0, 200) }]).slice(-50); rec((x.name || '') + ' ' + f[1]); if (f[0] === 'name') head.firstChild.textContent = i.value || '(이름 없음)'; });
        fb.append(h('span', { style: 'font-size:12px;color:var(--mut);padding-top:5px', text: f[1] }), i);
      });
      var st = h('select', { cls: 'sx-sel' }, [['memo', '생각 메모'], ['can', '활용 후보'], ['fix', '확정 (작가)']].map(function (o) { return h('option', { value: o[0], text: o[1] }); })); st.value = x.st || 'memo';
      st.addEventListener('change', function () { var v = st.value, go = function () { st.value = v; x.hist = (x.hist || []).concat([{ ts: Date.now(), k: '상태', from: x.st, to: v }]); x.st = v; rec((x.name || '') + ' 상태 ' + v); draw2(); }; if (v === 'fix') { st.value = x.st; X.ok('이 설계를 확정으로 기록할까요? 원고·설정 문서는 바뀌지 않습니다.', go, '확정'); return; } go(); });
      g.append(head, fb, h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center' }, st,
        h('button', { cls: 'sx-btn sm gh', text: '설계판에', onclick: function () { X.board.add({ title: '[' + lab + '] ' + c.name + ' · ' + (x.name || ''), text: DF.map(function (f) { return f[1] + ': ' + (x[f[0]] || ''); }).join('\n'), src: '캐릭터 서사 · ' + c.name + ' ' + lab + ' 설계 (작가)', kind: 'me', lane: '스킬·아이템 설계', st: x.st === 'fix' ? 'wip' : 'dis' }); } }),
        ORIG && x.orig && /원작/.test(x.orig) ? h('button', { cls: 'sx-btn sm gh', text: '원작 원문 보기', onclick: function () { origView(x.orig); } }) : null,
        h('button', { cls: 'sx-btn sm gh', text: '보관함으로', title: '지우지 않고 숨깁니다', onclick: function () { x.del = Date.now(); rec((x.name || '') + ' 보관'); draw2(); } }),
        (x.hist || []).length ? h('span', { cls: 'sx-muted', style: 'font-size:11.5px', text: '바뀐 기록 ' + x.hist.length }) : null));
      return g;
    }
    function propose(out) {
      out.replaceChildren(h('div', { cls: 'sx-note', text: 'Claude가 ' + c.name + '의 분석' + (ORIG ? '과 원작 에피소드' : '') + '를 보고 ' + lab + '을 설계하는 중…' }));
      var src = { name: c.name, one_line: c.one_line, deep: c.deep, arc: c.arc, skills: c.skills, gear: c.gear, skill_links: c.skill_links, combat: c.combat, ep_candidates: c.ep_candidates, hidden_item: c.hidden_item, risks: c.risks, open_questions: c.open_questions };
      var mine = list().filter(function (x) { return !x.del; }).map(function (x) { return (x.type === 'item' ? '아이템' : '스킬') + ': ' + (x.name || '') + ' / ' + (x.effect || ''); });
      var input = X.ai.RULES + '\n\n=== ' + c.name + ' 분석 초안 (AI · 작가 미승인. k=orig 원작, web 웹툰, author 작가 자료, ai 해석, prop 제안) ===\n' + JSON.stringify(src).slice(0, 60000) +
        (mine.length ? '\n\n=== 작가가 이미 적어 둔 설계 (겹치지 말 것) ===\n' + mine.join('\n') : '') +
        '\n\n=== 할 일 ===\n작품: ' + (W.title || '') + ' (주인공 ' + HERO + ')\n' + c.name + '의 ' + (type === 'item' ? '특별 아이템' : '새 스킬·스킬 진화') + ' 설계안을 2~3개 제안하라. ' + (ORIG ? '원작에 이미 있는 에피소드·능력을 먼저 찾아 연결하고, 없을 때만 새로 만든다. ' : '이미 쓴 글콘티의 사건·능력을 먼저 찾아 잇고, 없을 때만 새로 만든다. ') + '각 안은 ' + HERO + '의 성장·사이다를 빼앗지 않아야 하고, 조건·대가·시험이 있어야 하며, 심리 문제를 아이템이 대신 풀지 않게 한다. 이미 쓴 글콘티(' + RANGE + ')와 충돌하면 안 된다. 근거 없는 설정은 「제안」으로 표시. JSON만:\n{"items":[{"name":"이름","effect":"효과","cond":"조건","cost":"대가·한계","trial":"시험·얻는 과정","ep":"얻는·쓰는 화(앞으로의 회차 제안 또는 미정)",' + (ORIG ? '"orig":"연결할 원작 에피소드(예: 원작 n화)",' : '') + '"why":"서사에서의 의미와 재미","risk":"위험"}]}';
      X.ai.json(input).then(function (j) {
        var its = (j && j.items) || [];
        out.replaceChildren(h('p', { cls: 'sx-note', text: 'Claude 제안 ' + its.length + '개 · AI 의견 · 가져오기 전에는 저장되지 않습니다' }));
        its.forEach(function (it) {
          out.append(h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh', text: (it.name || '') + ' (Claude 제안)' }), h('div', { cls: 'ch-fb' }, DF.concat([['risk', '위험']]).map(function (f) { return it[f[0]] ? h('div', { cls: 'ch-e' }, h('b', { text: f[1] + ': ' }), it[f[0]]) : null; }),
            h('div', { style: 'display:flex;gap:6px;margin-top:6px' }, h('button', { cls: 'sx-btn sm pri', text: '내 설계로 가져오기', onclick: function (e) { var x = { id: X.rid('d'), type: type, st: 'memo', ts: Date.now(), from: 'Claude 제안에서 가져옴 · ' + X.when(Date.now()), hist: [] }; DF.forEach(function (f) { x[f[0]] = it[f[0]] || ''; }); list().push(x); rec((x.name || '') + ' 가져옴'); e.target.disabled = true; e.target.textContent = '가져왔습니다'; draw2(); } }),
              ORIG && it.orig ? h('button', { cls: 'sx-btn sm gh', text: '원작 원문 보기', onclick: function () { origView(it.orig); } }) : null))));
        });
        D.aiDesign = D.aiDesign || []; D.aiDesign.push({ ts: Date.now(), id: c.id, type: type, items: its }); D.aiDesign = D.aiDesign.slice(-100); save();
      }, function (e) { out.replaceChildren(h('div', { cls: 'sx-note', style: 'color:#b03a48', text: X.ai.errText(e) })); });
    }
    draw2();
    return box;
  }
  function askAnalysis(r) {
    if (!window.LIVE || !window.LIVE.start) { X.toast('공동 작가실이 아직 준비되지 않았습니다', true); return; }
    window.LIVE.start('[캐릭터 분석] ' + r.name + ' — chars/인물분석.json 의 다른 인물과 같은 형식으로 심층 분석. ' + (ORIG ? '원작·' : '') + '글콘티 근거를 직접 읽고, 근거 없는 심리·과거는 만들지 말 것. 각자 독립 분석 후 서로 비평.', { kind: 'char', ctx: r.id, quick: true, deep: true });
  }

  /* ---------- 인물 상세 ---------- */
  var TABS = [['deep', '심층'], ['arc', '장기 변화 · 성장 설계판'], ['cmp', '원작·각색 비교'], ['rel', '관계'], ['hero', HERO + '와(과) 주고받는 영향'], ['skill', '스킬·장비'], ['combat', '전투·연출'], ['role', '작품 속 역할'],
    ['eps', (ORIG ? '원작 ' : '') + '에피소드 후보 · 신규 사건'], ['item', '특별 아이템'], ['lines', '대사·행동'], ['check', '콘티 점검 기준'], ['refs', '과거 분석'], ['q', '질문·위험'], ['ai', 'AI별 의견']].filter(function (t) { return ORIG || t[0] !== 'cmp'; });
  function vOne() {
    var c = C(cid); if (!c) { mode = 'list'; return draw(); }
    var side = h('div', { cls: 'ch-side' }, ids().map(function (k) { return h('button', { cls: k === cid ? 'on' : '', text: C(k).name, onclick: function () { cid = k; draw(); } }); }));
    var tabs = h('div', { cls: 'ch-tabs' }, TABS.map(function (t) { return h('button', { cls: ctab === t[0] ? 'on' : '', text: t[1], onclick: function () { ctab = t[0]; draw(); } }); }));
    var main = h('div');
    var head = h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-bd' },
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('b', { style: 'font-size:19px', text: c.name }), (c.aliases || []).length ? h('span', { cls: 'sx-muted', text: c.aliases.join(' · ') }) : null,
        h('span', { cls: 'sx-chip', text: ARCT[(c.arc || {}).type] || '아크 미정' }), X.tag('dis', 'AI 초안 · ' + (c.date || '') + ' · ' + (c.by || '')),
        c.first ? h('span', { cls: 'sx-muted', text: '첫 등장 ' + [c.first.orig, c.first.web].filter(Boolean).join(' / ') }) : null),
      h('p', { style: 'margin:6px 0 0;font-size:13.5px;line-height:1.7', text: c.one_line || '' }),
      (c.read || []).length ? h('details', { style: 'margin-top:4px;font-size:12px' }, h('summary', { text: '이 분석이 실제로 읽은 자료 ' + c.read.length + '개' }), h('div', { cls: 'sx-muted', style: 'line-height:1.7', text: c.read.join(' · ') })) : null));
    // 작가 질문함에 적은 답이 이 인물에 몇 개 있는지 · 누르면 「질문·위험」 탭
    var qb = h('div', { cls: 'ch-askbar' });
    head.firstChild.append(qb);
    if (X.asks && X.asks.counts) X.asks.counts(c.id).then(function (n) {
      if (!(n.fix + n.memo + n.open + n.later)) return;
      qb.append(h('button', { cls: 'sx-btn sm gh', onclick: function () { ctab = 'q'; draw(); } }, '작가 질문함: 확정 ' + n.fix + ' · 생각 메모 ' + n.memo + ' · 미해결 ' + n.open + (n.later ? ' · 나중에 ' + n.later : '')),
        h('span', { cls: 'sx-muted', style: 'font-size:12px', text: ' 적어 두신 답은 이 인물의 AI 분석·회의 요청에 함께 전달됩니다 (분석 원문 파일은 그대로)' }));
    });
    main.append(head, tabs);
    var box = h('div'); main.append(box);
    var TF = { deep: tDeep, arc: tArc, cmp: tCmp, rel: tRel, hero: tHero, skill: tSkill, combat: tCombat, role: tRole, eps: tEps, item: tItem, lines: tLines, check: tCheck, refs: tRefs, q: tQ, ai: tAi };
    if (!ORIG && ctab === 'cmp') ctab = 'deep';
    (TF[ctab] || tDeep)(box, c);
    body.append(h('div', { cls: 'ch-lay' }, side, main));
  }
  function tDeep(box, c) {
    var g = h('div', { cls: 'ch-2' });
    DEEP.forEach(function (f) { g.append(field(f[1], (c.deep || {})[f[0]])); });
    box.append(pick(g, c.id, '심층'));
  }
  function chain(c) {
    var a = c.arc || {}, d = c.deep || {}, hi = c.hidden_item || {}, r = c.roles || {};
    var first = function (l) { l = Array.isArray(l) ? l : l ? [l] : []; return l.length ? (tx(l[0]) || '—') : '—'; };
    var item = hi.needed === 'no' ? '필요 없음 — ' + String(hi.why || '').slice(0, 80) : (hi.options || []).map(function (o) { return o.name; }).join(' / ') || '미정';
    return h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh' }, '분석 → 아이템 → 메인 플롯 연결', h('small', { text: '각 칸의 첫 항목 · 근거 종류는 아래 상세에' })),
      h('div', { cls: 'ch-fb' }, h('div', { cls: 'ch-chain' }, [['결핍·상처', first(d.lack) + ' / ' + first(d.wound)], ['잘못된 믿음', first(a.false_belief)], ['변화의 계기', first(a.trigger)], ['특별 아이템', item], ['극복 사건', first(a.overcome_event)], ['메인 플롯에서', first(r.main_story)]]
        .map(function (x, i) { return h('div', null, h('b', { text: (i ? '→ ' : '') + x[0] }), x[1]); }))));
  }
  function tArc(box, c) {
    var a = c.arc || {}, P = sub(D, 'pick', {}), M = sub(D, 'mine', {});
    box.append(chain(c));
    var g = h('div', { cls: 'ch-2' });
    ARCF.forEach(function (f) { g.append(field(f[1], a[f[0]])); });
    box.append(h('details', { cls: 'ch-f', open: false }, h('summary', { cls: 'ch-fh', style: 'cursor:pointer', text: '장기 변화 항목 전체 (' + (ARCT[a.type] || '미정') + ')' }), h('div', { cls: 'ch-fb' }, pick(g, c.id, '장기 변화'))));
    box.append(h('h3', { style: 'margin:14px 0 6px', text: '성장 설계판 — 아이디어 나란히 비교 · 고르기 · 고쳐 쓰기' }),
      h('p', { cls: 'sx-note', text: '기존 상태 → 갈등 → 계기 → 선택 → 실패/극복 → 새 상태. AI 안은 원문 그대로 두고, 고르거나 고쳐 쓴 것은 「내 안」으로 따로 저장됩니다.' }));
    var og = h('div', { cls: 'ch-opts' });
    (a.options || []).forEach(function (o, i) {
      var picked = P[c.id] && P[c.id].opt === i;
      var el = h('div', { cls: 'ch-opt' + (picked ? ' pick' : '') },
        h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, h('b', { text: o.title || ('안 ' + (i + 1)) }), h('span', { cls: 'sx-chip', text: ARCT[o.type] || o.type || '' }), picked ? X.tag('can', '작가가 고름') : X.tag('dis', 'AI 제안')),
        (o.steps || []).map(function (s) { return h('div', { cls: 'ch-st' }, h('i', { text: s.stage + (s.ep ? ' · ' + s.ep : '') }), kb(s.k), s.t); }),
        o.why ? h('div', { cls: 'ch-e' }, h('b', { text: '왜: ' }), o.why) : null, o.risk ? h('div', { cls: 'ch-e' }, h('b', { text: '위험: ' }), o.risk) : null,
        h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-top:6px' },
          h('button', { cls: 'sx-btn sm' + (picked ? '' : ' pri'), text: picked ? '고름 취소' : '이 안 고르기', onclick: function () {
            var prev = P[c.id]; P[c.id] = picked ? null : { opt: i, ts: Date.now() };
            sub(D, 'hist', []).push({ id: c.id, what: 'pick', from: prev ? prev.opt : null, to: picked ? null : i, ts: Date.now() }); save(); draw();
          } }),
          h('button', { cls: 'sx-btn sm gh', text: '고쳐 쓰기 (내 안으로)', onclick: function () { sub(M, c.id, []).push({ id: X.rid('a'), title: '내 안 · ' + (o.title || ''), type: o.type, from: i, steps: (o.steps || []).map(function (s) { return { stage: s.stage, t: s.t, ep: s.ep || '' }; }), hist: [], ts: Date.now() }); save(); draw(); } }),
          h('button', { cls: 'sx-btn sm gh', text: '설계판에', onclick: function () { X.board.add({ title: '[성장 설계] ' + c.name + ' — ' + (o.title || ''), text: (o.steps || []).map(function (s) { return '· ' + s.stage + (s.ep ? ' (' + s.ep + ')' : '') + ': ' + s.t; }).join('\n') + (o.why ? '\n\n왜: ' + o.why : '') + (o.risk ? '\n위험: ' + o.risk : ''), src: '캐릭터 서사 · ' + c.name + ' 성장 설계 (AI 제안)', kind: 'ai', lane: '인물 변화', st: 'dis' }); } }),
          h('button', { cls: 'sx-btn sm gh', text: '이 안으로 회의', onclick: function () { meet(c, '성장 설계안 「' + (o.title || '') + '」 검토 — 재미·사이다·인물 매력·기존 설정 충돌을 각자 독립 판단하고 서로 비평'); } })));
      og.append(pick(el, c.id, '성장 설계 ' + (o.title || '')));
    });
    box.append(og);
    var mine = (M[c.id] || []);
    if (mine.length) box.append(h('h3', { style: 'margin:14px 0 6px', text: '내 안 ' + mine.length + '개 (작업 중 · 확정 아님)' }));
    var mg = h('div', { cls: 'ch-opts' });
    mine.forEach(function (m, mi) {
      var ti = h('input', { cls: 'sx-input', value: m.title, style: 'width:100%;font-weight:700' });
      var rows = m.steps.map(function (s) {
        var sel = h('select', { cls: 'sx-sel' }, STAGES.map(function (st) { return h('option', { value: st, text: st }); })); sel.value = s.stage;
        var ta = h('textarea', { cls: 'sx-input', rows: 3, style: 'width:100%;font-size:12.8px' }); ta.value = s.t;
        var ep = h('input', { cls: 'sx-input', placeholder: '회차', style: 'width:100%;font-size:12px' }); ep.value = s.ep || '';
        return { sel: sel, ta: ta, ep: ep, el: h('div', { cls: 'ch-st' }, sel, ta, ep) };
      });
      var list = h('div', null, rows.map(function (r) { return r.el; }));
      mg.append(h('div', { cls: 'ch-opt pick' }, X.tag('wip', '내 안 · 작업 중'), ti, list,
        h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-top:6px' },
          h('button', { cls: 'sx-btn sm pri', text: '저장', onclick: function () {
            m.hist = (m.hist || []).concat([{ ts: Date.now(), title: m.title, steps: JSON.parse(JSON.stringify(m.steps)) }]).slice(-20);
            m.title = ti.value; m.steps = rows.map(function (r) { return { stage: r.sel.value, t: r.ta.value, ep: r.ep.value }; }).filter(function (s) { return s.t.trim(); }); m.ts = Date.now(); save(); X.toast('저장 · 이전 판은 기록에 (' + m.hist.length + '건)'); draw();
          } }),
          h('button', { cls: 'sx-btn sm gh', text: '＋단계', onclick: function () { m.steps.push({ stage: '선택', t: ' ', ep: '' }); save(); draw(); } }),
          h('button', { cls: 'sx-btn sm gh', text: '설계판에', onclick: function () { X.board.add({ title: '[성장 설계 · 내 안] ' + c.name + ' — ' + m.title, text: m.steps.map(function (s) { return '· ' + s.stage + (s.ep ? ' (' + s.ep + ')' : '') + ': ' + s.t; }).join('\n'), src: '캐릭터 서사 · ' + c.name + ' 내 안', kind: 'me', lane: '인물 변화', st: 'wip' }); } }),
          (m.hist || []).length ? h('button', { cls: 'sx-btn sm gh', text: '고친 기록 ' + m.hist.length, onclick: function () { X.dlg(m.title + ' · 고친 기록', h('div', null, m.hist.slice().reverse().map(function (x) { return h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh', text: X.when(x.ts) + ' · ' + x.title }), h('div', { cls: 'ch-fb', style: 'white-space:pre-wrap;font-size:12.5px', text: x.steps.map(function (s) { return s.stage + ': ' + s.t; }).join('\n') })); }))); } }) : null,
          h('button', { cls: 'sx-btn sm gh', text: '빼기', onclick: function () { X.ok('이 안을 뺄까요? (기록에는 남습니다)', function () { D.out = (D.out || []).concat([Object.assign({ who: c.id, outTs: Date.now() }, m)]).slice(-100); mine.splice(mi, 1); save(); draw(); }, '빼기'); } }))));
    });
    box.append(mg);
  }
  function tCmp(box, c) {
    var CM = sub(sub(D, 'cmp', {}), c.id, {});
    var tb = h('tbody');
    (c.compare || []).forEach(function (r, i) {
      var my = CM[i] || { v: '미정', hist: [] };
      var sel = h('select', { cls: 'sx-sel' }, MYV.map(function (v) { return h('option', { value: v, text: v }); })); sel.value = my.v;
      sel.addEventListener('change', function () { var o = CM[i] || { v: '미정', hist: [] }; o.hist = (o.hist || []).concat([{ from: o.v, to: sel.value, ts: Date.now() }]); o.v = sel.value; CM[i] = o; save(); X.toast('작가 판단 「' + sel.value + '」 · 기록에 남았습니다'); });
      tb.append(h('tr', null, h('td', null, h('b', { text: r.aspect })), h('td', { text: r.orig || '' }), h('td', { text: r.web || '' }),
        h('td', null, h('span', { cls: 'sx-chip', text: VERD[r.verdict] || r.verdict || '' }), r.note ? ent({ t: r.note, k: 'ai', ev: r.ev }) : evs(r.ev)),
        h('td', null, sel, (my.hist || []).length ? h('div', { cls: 'sx-muted', text: '기록 ' + my.hist.length + '건' }) : null)));
    });
    var undec = (c.compare || []).filter(function (r, i) { return !CM[i] || CM[i].v === '미정'; }).length;
    box.append(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px' },
      h('p', { cls: 'sx-note', style: 'margin:0', text: '「AI 판단」은 초안의 의견입니다. AI 판단이 맞으면 「확인 완료」, 다르면 다른 판단을 고르거나 AI 판단 문장 옆 ✎로 고치세요(작가 확정). 바꿀 때마다 기록이 남습니다.' }),
      undec ? h('button', { cls: 'sx-btn sm', text: '미정 ' + undec + '칸 모두 확인 완료', title: '아직 고르지 않은 칸을 모두 「확인 완료 (AI 판단대로)」로 바꿉니다', onclick: function () {
        X.ok('아직 미정인 ' + undec + '칸을 모두 「확인 완료 (AI 판단대로)」로 할까요? (기록이 남고, 칸마다 다시 바꿀 수 있습니다)', function () {
        (c.compare || []).forEach(function (r, i) { var o = CM[i] || { v: '미정', hist: [] }; if (o.v !== '미정') return; o.hist = (o.hist || []).concat([{ from: o.v, to: MYV[1], ts: Date.now() }]); o.v = MYV[1]; CM[i] = o; });
        save(); X.toast(undec + '칸을 확인 완료로 바꿨습니다'); box.replaceChildren(); tCmp(box, c); }, '모두 확인 완료'); } }) : null),
      pick(h('div', { style: 'overflow:auto' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, ['측면', '원작', '웹툰 (' + RANGE + ')', 'AI 판단', '작가 판단'].map(function (t) { return h('th', { text: t }); }))), tb)), c.id, '원작·각색 비교'),
      h('div', { style: 'margin-top:8px' }, h('button', { cls: 'sx-btn sm', text: '원작·각색 비교 화면에서 「' + c.name + '」 나란히 보기', onclick: function () { X.go('cmp', { q: (c.aliases || [])[0] || c.name }); } })));
  }
  function phaseSeg(onch) {
    return h('div', { cls: 'sx-seg' }, PH.map(function (p) { return h('button', { cls: phase === p[0] ? 'on' : '', text: p[1], onclick: function () { phase = p[0]; onch(); } }); }));
  }
  function relDetail(a, r) {
    var back = null; var B = C(r.to); if (B) back = (B.rel || []).filter(function (x) { return x.to === a.id; })[0];
    var one = function (x, from, to) {
      if (!x) return h('div', { cls: 'sx-note', text: nameOf(from) + ' → ' + nameOf(to) + ' 쪽 분석은 아직 없습니다' + (C(from) ? '' : ' (이 인물은 심층 분석 전)') });
      return h('div', null, h('h4', { style: 'margin:4px 0', text: nameOf(from) + ' → ' + nameOf(to) }),
        (x.emotions || []).length ? h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px' }, x.emotions.map(function (e) { return h('span', { cls: 'sx-chip', text: e }); })) : null,
        field('어떻게 보는가', x.view), field('겉으로 보이는 태도', x.shown), field('숨긴 마음', x.hidden), field('서로 닮은·맞물리는 자리', x.match),
        field(PH.filter(function (p) { return p[0] === phase; })[0][1] + ' 시점', (x.phases || {})[phase]),
        field('전환점', x.turning_points), field('미해결 갈등', x.unresolved),
        (x.events || []).length ? h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh', text: '함께 겪은 사건' }), h('div', { cls: 'ch-fb' }, x.events.map(function (e) { return h('div', { cls: 'ch-e' }, X.epRef(e.ep) ? X.epLink(String(e.ep)) : h('b', { text: e.ep || '' }), ' ', e.t || ''); }))) : null);
    };
    return h('div', { cls: 'ch-2' }, one(r, a.id, r.to), one(back, r.to, a.id));
  }
  function tRel(box, c) {
    var redo = function () { box.replaceChildren(); tRel(box, c); };
    box.append(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px' }, h('b', { text: '시점' }), phaseSeg(redo), h('span', { cls: 'sx-note', text: '왼쪽은 ' + c.name + '이 보는 쪽, 오른쪽은 상대가 보는 쪽(상대 분석에 있을 때)입니다.' })));
    (c.rel || []).forEach(function (r) {
      box.append(h('details', { cls: 'ch-f', 'data-rk': r.to, open: (c.rel || []).length <= 2 }, h('summary', { cls: 'ch-fh', style: 'cursor:pointer' }, c.name + ' ↔ ' + (r.to_name || nameOf(r.to)), h('small', { text: (r.emotions || []).join(' · ') })), h('div', { cls: 'ch-fb' }, pick(relDetail(c, r), c.id, '관계 ' + (r.to_name || r.to)))));
    });
    var others = ids().filter(function (k) { return k !== c.id && (C(k).rel || []).some(function (x) { return x.to === c.id; }) && !(c.rel || []).some(function (x) { return x.to === k; }); });
    if (others.length) box.append.apply(box, [h('h4', { text: '다른 인물 분석에서 ' + c.name + '을 향한 관계' })].concat(others.map(function (k) { var r = C(k).rel.filter(function (x) { return x.to === c.id; })[0]; return h('details', { cls: 'ch-f', 'data-rk': k }, h('summary', { cls: 'ch-fh', style: 'cursor:pointer', text: C(k).name + ' → ' + c.name }), h('div', { cls: 'ch-fb' }, relDetail(C(k), r))); })));
    box.append(egoMap(c, box), h('div', { style: 'margin-top:8px' }, h('button', { cls: 'sx-btn sm', text: '관계 심리 지도에서 보기', onclick: function () { rmCenter = c.id; rmSel = null; rmMode = 'focus'; mode = 'map'; draw(); } })));
  }
  /* 관계 그림
     가운데 이 인물, 둘레에 관계 인물. 보라 화살표 = 이 인물 → 상대, 금색 = 상대 → 이 인물(상대 분석에 있을 때). 인물을 누르면 위 글이 열린다 */
  function egoMap(c, box) {
    var ps = [], seen = {};
    (c.rel || []).forEach(function (r) { if (!seen[r.to]) { seen[r.to] = 1; ps.push(r.to); } });
    ids().forEach(function (k) { if (k !== c.id && !seen[k] && (C(k).rel || []).some(function (x) { return x.to === c.id; })) { seen[k] = 1; ps.push(k); } });
    if (!ps.length) return h('div');
    var out = function (k) { return (c.rel || []).filter(function (x) { return x.to === k; })[0]; };
    var inn = function (k) { var B = C(k); return B ? (B.rel || []).filter(function (x) { return x.to === c.id; })[0] : null; };
    var n = ps.length, W = 920, H = n <= 4 ? 460 : n <= 8 ? 580 : 660, cx = W / 2, cy = H / 2, RX = W / 2 - 120, RY = H / 2 - 60;
    var esc = X.esc, lab = function (x) { var e = (x && x.emotions) || []; var t = e.slice(0, 3).join(' · '); return t.length > 18 ? t.slice(0, 18) + '…' : t; };
    var halo = 'paint-order:stroke;stroke:var(--panel);stroke-width:5px;stroke-linejoin:round';
    var o = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="' + esc(c.name) + ' 관계 그림"><defs>' +
      '<marker id="egA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8f6fd6"/></marker>' +
      '<marker id="egB" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c9a75e"/></marker></defs>';
    var nodes = '';
    ps.forEach(function (k, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n, px = cx + Math.cos(a) * RX, py = cy + Math.sin(a) * RY;
      var dx = px - cx, dy = py - cy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, g = 9;
      var r0 = 46, r1 = 38, A = out(k), B = inn(k);
      var line = function (x1, y1, x2, y2, col, mk, has) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (has ? 2.6 : 1.4) + '"' + (has ? '' : ' stroke-dasharray="4 5" opacity=".5"') + ' marker-end="url(#' + mk + ')"/>'; };
      // 이 인물 → 상대 (보라), 상대 → 이 인물 (금색): 나란히 두 줄
      o += line(cx + ux * r0 + nx * g, cy + uy * r0 + ny * g, px - ux * r1 + nx * g, py - uy * r1 + ny * g, '#8f6fd6', 'egA', !!A);
      o += line(px - ux * r1 - nx * g, py - uy * r1 - ny * g, cx + ux * r0 - nx * g, cy + uy * r0 - ny * g, '#c9a75e', 'egB', !!B);
      var t1 = lab(A), t2 = lab(B), lx = cx + dx * .52, ly = cy + dy * .52;
      var vert = Math.abs(uy) > 0.6, an1 = vert ? (nx > 0 ? 'start' : 'end') : 'middle', an2 = vert ? (nx > 0 ? 'end' : 'start') : 'middle', off = vert ? 16 : 22;
      if (t1) o += '<text x="' + (lx + nx * off) + '" y="' + (ly + ny * off + 4) + '" text-anchor="' + an1 + '" font-size="13" font-weight="700" style="fill:#7a5cc8;' + halo + '">' + esc(t1) + '</text>';
      if (t2) o += '<text x="' + (lx - nx * off) + '" y="' + (ly - ny * off + 4) + '" text-anchor="' + an2 + '" font-size="13" font-weight="700" style="fill:#a8822e;' + halo + '">' + esc(t2) + '</text>';
      var deep = !!C(k);
      nodes += '<g class="eg-n" data-k="' + esc(k) + '" style="cursor:pointer"><circle cx="' + px + '" cy="' + py + '" r="36" style="fill:' + (deep ? 'var(--accs)' : 'var(--panel)') + ';stroke:#8f6fd6;stroke-width:2' + (deep ? '' : ';stroke-dasharray:4 4') + '"/>' +
        '<text x="' + px + '" y="' + (py + 5) + '" text-anchor="middle" font-size="14" font-weight="800" style="fill:var(--ink)">' + esc(nameOf(k)) + '</text></g>';
    });
    o += nodes + '<circle cx="' + cx + '" cy="' + cy + '" r="44" fill="#2a2466" stroke="#c9a75e" stroke-width="3"/><text x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">' + esc(c.name) + '</text></svg>';
    var wrap = h('div', { cls: 'sx-card', style: 'margin-top:14px' }, h('div', { cls: 'sx-hd' }, h('span', { text: c.name + ' 관계 그림' }), h('span', { cls: 'sx-muted', style: 'font-size:12px;font-weight:400', text: '인물을 누르면 위 글이 열립니다' })));
    var pic = h('div', { cls: 'sx-bd' }); pic.innerHTML = o; zoomable(pic, 'ego:' + c.id);
    pic.append(h('div', { cls: 'sx-note', style: 'display:flex;gap:16px;flex-wrap:wrap;margin-top:6px' },
      h('span', { html: '<b style="color:#8f6fd6">━▶</b> ' + X.esc(c.name) + '이 상대를 보는 마음' }), h('span', { html: '<b style="color:#c9a75e">━▶</b> 상대가 ' + X.esc(c.name) + '을 보는 마음' }),
      h('span', { text: '점선 = 그쪽 분석이 아직 없음 · 점선 원 = 심층 분석 전 인물 · 감정 낱말은 AI 분석 초안(작가 미승인)' })));
    pic.addEventListener('click', function (ev) {
      var g = ev.target.closest('.eg-n'); if (!g) return;
      var k = g.getAttribute('data-k'), name = nameOf(k), hit = null;
      box.querySelectorAll('details').forEach(function (d) { var s = d.querySelector('summary'); if (!hit && (d.getAttribute('data-rk') === k || (s && s.textContent.indexOf('↔ ' + name) >= 0))) hit = d; });
      if (hit) { hit.open = true; hit.scrollIntoView({ block: 'start', behavior: 'smooth' }); X.flash && X.flash(hit); }
      else if (C(k)) { cid = k; ctab = 'rel'; draw(); }
    });
    wrap.append(pic);
    return wrap;
  }
  function tHero(box, c) {
    var o = c.hero || {};
    if (c.id === hid()) box.append(h('p', { cls: 'sx-note', text: HERO + ' 본인입니다. 다른 인물과 주고받는 영향은 「' + HERO + ' 상호 영향 · 역할」 화면에 모아 보입니다.' }));
    box.append(h('div', { cls: 'ch-2' },
      h('div', null, h('h4', { text: c.name + ' → ' + HERO }), Object.keys(TOHERO).filter(function (k) { return ((o.to_hero || {})[k] || []).length; }).map(function (k) { return field(TOHERO[k], o.to_hero[k]); })),
      h('div', null, h('h4', { text: HERO + ' → ' + c.name }), Object.keys(FROMHERO).filter(function (k) { return ((o.from_hero || {})[k] || []).length; }).map(function (k) { return field(FROMHERO[k], o.from_hero[k]); }))));
    if ((o.orig_eps || []).length) box.append(field(ORIG ? '둘이 함께 빛나는 원작 대목' : '둘이 함께 빛나는 대목', o.orig_eps.map(function (e) { return { t: e.why, ep: e.ep, k: e.k }; })));
    if ((o.co_op || []).length) box.append(field('함께 만드는 장면 · 총평', o.co_op));
    box.append(h('p', { cls: 'sx-note', text: '이 인물을 ' + HERO + '의 성장 도구로만 보지 않도록, 인물 자신의 목적·변화는 「심층」「장기 변화」 탭에 따로 있습니다.' }));
    pick(box, c.id, HERO + '와(과) 주고받는 영향');
  }
  function tSkill(box, c) {
    var tbl = function (rows, cols) { return h('div', { style: 'overflow:auto' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, cols.map(function (x) { return h('th', { text: x[1] }); }))), h('tbody', null, rows.map(function (r) {
      return h('tr', null, cols.map(function (x) { var v = r[x[0]]; if (x[0] === 'status') return h('td', null, /^공개/.test(v || '') ? X.tag('pub', v) : X.tag(/미정|제안/.test(v || '') ? 'dis' : 'wip', v || '?')); if (x[0] === 'src') return h('td', null, kb(v)); if (x[0] === 'ev') return h('td', null, evs(v)); if (x[0] === 'got' && X.epRef(v)) return h('td', null, X.epLink(String(v))); if (x[0] === 'limit_cost' && r._fix) return h('td', null, X.tag('fix', '작가 확정 · ' + X.when(r._fix.ts)), h('div', { style: 'margin-top:3px;white-space:pre-wrap', text: r._fix.txt }), r._fix.old ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px;margin-top:4px', text: '원고에서 정리한 내용(분석 초안): ' + r._fix.old }) : null, h('button', { cls: 'sx-btn sm gh', style: 'margin-top:4px', text: '작가 질문함에서 보기', onclick: function () { X.go('ask', { id: r._fix.id }); } })); return h('td', { text: Array.isArray(v) ? v.join(', ') : (v || '') }); }));
    })))); };
    /* 스킬표 = 분석 초안 skills + 작가가 정한 것
       1) 작가 질문함에서 「확정」한 스킬 쟁점(link에 skill): 이름이 맞는 줄의 「한계·대가」를 작가 확정 내용으로 바꿔 보이고, 맞는 줄이 없으면 새 줄로 넣는다
       2) 「작가 설계 · 스킬」 칸에 적은 것: 같은 이름이 없으면 「작가 설계」 줄로 넣는다
       질문함 확정·풀기나 작가 설계를 고치면 이 표를 바로 다시 그린다. 분석 초안 파일 자체는 바꾸지 않는다 */
    var norm = function (t) { return String(t || '').replace(/\s|\(.*?\)/g, ''); };
    var skHold = h('div'), skFixes = [];
    function skDraw() {
      var rows = (c.skills || []).map(function (r) { return Object.assign({}, r); });
      skFixes.forEach(function (f) {
        var toks = String(f.cover + ' ' + f.t).split(/[\s·,]+/).filter(function (w) { return w.length >= 2 && w !== c.name && !/^(스킬|지속|시간|설정|능력|기술)$/.test(w); });
        var hit = rows.filter(function (r) { var n = norm(r.name); return toks.some(function (w) { return n.indexOf(w) >= 0; }); })[0];
        var txt = (f.pick ? f.pick + ' — ' : '') + (f.fixed || '');
        if (hit) { hit._fix = { txt: txt, ts: f.ts, id: f.id, old: hit.limit_cost }; hit.limit_cost = txt; }
        else rows.push({ name: f.cover || f.t, grade: '-', effect: '', cond: '', limit_cost: txt, got: '', status: '작가 확정', src: 'author', ev: [], _fix: { txt: txt, ts: f.ts, id: f.id } });
      });
      var names = {}; rows.forEach(function (x) { names[norm(x.name)] = 1; });
      (((D.design || {})[c.id]) || []).forEach(function (x) {
        if (x.type !== 'skill' || x.del || !(x.name || x.effect) || names[norm(x.name)]) return;
        rows.push({ name: x.name || '(이름 없음)', grade: '-', effect: x.effect || '', cond: x.cond || '', limit_cost: x.cost || '', got: x.ep || '', status: '작가 설계 · ' + (x.st === 'fix' ? '확정' : x.st === 'can' ? '활용 후보' : '생각 메모'), src: x.st === 'fix' ? 'author' : 'memo', ev: [] });
      });
      skHold.replaceChildren(h('h4', { text: '스킬·능력 ' + rows.length }), tbl(rows, [['name', '이름'], ['grade', '등급'], ['effect', '효과'], ['cond', '조건'], ['limit_cost', '한계·대가'], ['got', '얻은 때'], ['status', '상태'], ['src', '근거'], ['ev', '근거 회차']]));
    }
    skRefresh = function () { (X.asks && X.asks.skillFixes ? X.asks.skillFixes(c.id) : Promise.resolve([])).then(function (fx) { skFixes = fx || []; skDraw(); }, function () { skDraw(); }); };
    skDraw();
    box.append(h('p', { cls: 'sx-note', text: '「공개」가 아닌 것(미정·미공개·웹툰 미사용·제안)은 확정 능력이 아닙니다. 작가 질문함에서 「확정」한 스킬 답과 아래 「작가 설계 · 스킬」에 적은 것은 이 표에 바로 반영됩니다(작가 확정은 보라색 꼬리표).' }),
      skHold,
      h('h4', { text: '장비 ' + (c.gear || []).length }), tbl(c.gear || [], [['name', '이름'], ['kind', '종류'], ['effect', '효과'], ['got', '얻은 때'], ['status', '상태'], ['src', '근거'], ['ev', '근거 회차']]),
      field('스킬끼리·서사와의 연결', c.skill_links));
    pick(box, c.id, '스킬·장비');
    box.append(designBox(c, 'skill'));
    skRefresh();
    var ib = h('div', { style: 'margin-top:8px' }); box.append(ib);
    skIdeas().then(function (I) { var x = (I.chars || []).filter(function (y) { return y.id === c.id; })[0]; if (x) ib.append(h('button', { cls: 'sx-btn sm', text: '어울릴 스킬 아이디어 ' + (x.ideas || []).length + '개 보기 (AI 제안)', onclick: function () { mode = 'skill'; skOnly = false; draw(); setTimeout(function () { var t = document.getElementById('sk-i-' + c.id); if (t) { t.open = true; t.scrollIntoView({ block: 'start' }); } }, 300); } })); });
  }
  function tCombat(box, c) {
    var cb = c.combat || {}, g = h('div', { cls: 'ch-2' });
    Object.keys(COMBAT).forEach(function (k) { if (k !== 'direction') g.append(field(COMBAT[k], cb[k])); });
    var d = cb.direction || {}, dg = h('div', { cls: 'ch-2' });
    Object.keys(DIR).forEach(function (k) { dg.append(field(DIR[k], d[k])); });
    box.append(pick(g, c.id, '전투 스타일'), h('h4', { text: '연출 제안 (그림콘티용)' }), pick(dg, c.id, '전투 연출'));
  }
  function tRole(box, c) {
    var g = h('div', { cls: 'ch-2' });
    Object.keys(ROLES).forEach(function (k) { g.append(field(ROLES[k], (c.roles || {})[k])); });
    box.append(pick(g, c.id, '작품 속 역할'), h('button', { cls: 'sx-btn sm', text: '전체 인물 역할 겹침 보기', onclick: function () { mode = 'web'; draw(); } }));
  }
  function tEps(box, c) {
    var tb = h('tbody');
    (c.ep_candidates || []).forEach(function (e) {
      tb.append(h('tr', null, h('td', null, X.srcChip(e.ep || '')), h('td', { text: e.what || '' }), h('td', { text: e.why || '' }), h('td', { text: e.add || '' }), h('td', { text: e.after || '' }), h('td', null, kb(e.k)),
        h('td', null, ORIG && /원작/.test(e.ep || '') ? h('button', { cls: 'sx-btn sm gh', text: '원문 보기', onclick: function () { origView(e.ep); } }) : null, h('button', { cls: 'sx-btn sm gh', text: '설계판에', onclick: function () { X.board.add({ title: '[에피소드 후보] ' + c.name + ' · ' + e.ep, text: '무엇: ' + e.what + '\n왜: ' + e.why + '\n각색에서 더할 것: ' + (e.add || '') + '\n이후 바뀌는 것: ' + (e.after || ''), src: '캐릭터 서사 · ' + c.name + ' 에피소드 후보 (AI 제안)', kind: 'ai', lane: '인물 변화', st: 'dis' }); } }))));
    });
    box.append(h('p', { cls: 'sx-note', text: (ORIG ? '원작에 이미 있는 에피소드를' : '이미 쓴 글콘티의 사건을') + ' 먼저 찾고, 신규 사건은 꼭 필요할 때만 제안합니다.' }),
      pick(h('div', { style: 'overflow:auto' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, [ORIG ? '원작 회차' : '회차', '무엇', '이 인물에게 맞는 이유', '각색에서 더할 것', '이후 바뀌는 것', '구분', ''].map(function (t) { return h('th', { text: t }); }))), tb)), c.id, '에피소드 후보'),
      h('h4', { text: '신규 사건 ' + (c.new_events || []).length }), (c.new_events || []).length ? pick(h('div', null, (c.new_events || []).map(function (e) { return h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fb' }, ent(e), e.why ? h('div', { cls: 'ch-e', text: '왜 원작으로 안 되나: ' + e.why }) : null)); })), c.id, '신규 사건') : h('div', { cls: 'sx-note', text: '신규 사건 없음 — 원작 에피소드로 충분하다는 판단입니다.' }));
  }
  function tItem(box, c) {
    var hi = c.hidden_item || {};
    box.append(h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh' }, '특별 아이템이 필요한가: ', h('span', { cls: 'sx-chip', text: { no: '필요 없음', maybe: '검토 가능', yes: '필요' }[hi.needed] || hi.needed || '?' })), h('div', { cls: 'ch-fb' }, h('div', { cls: 'ch-e', text: hi.why || '' }))),
      h('p', { cls: 'sx-note', text: '아이템은 심리 문제를 대신 풀지 않습니다. 아래는 조건·대가·시험이 있는 후보이며 확정이 아닙니다.' }));
    (hi.options || []).forEach(function (o) {
      box.append(pick(h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh', text: o.name || '' }), h('div', { cls: 'ch-fb' }, Object.keys(o).filter(function (k) { return k !== 'name'; }).map(function (k) {
        var L = { purpose: '목적', world: '출처', legacy_goal: '남겨진 목적', trial: '시험', condition: '조건', bond: '관계·소유', cost: '대가', limit: '한계', when: '등장 시점', payoff: '보상', risk: '위험', k: '구분', ev: '근거' };
        var v = o[k]; return h('div', { cls: 'ch-e' }, h('b', { text: (L[k] || k) + ': ' }), Array.isArray(v) ? v.join(' · ') : typeof v === 'object' ? JSON.stringify(v) : String(v));
      }))), c.id, '특별 아이템'));
    });
    box.append(designBox(c, 'item'));
  }
  function tLines(box, c) {
    box.append(h('div', { cls: 'ch-2' },
      h('div', null, h('h4', { text: '대사 ' + (c.lines || []).length }), (c.lines || []).map(function (l) { return h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fb' }, h('div', { cls: 'ch-e' }, X.srcChip(l.ep || ''), ' 「' + (l.q || '') + '」'), l.note ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: l.note }) : null)); })),
      h('div', null, h('h4', { text: '행동 ' + (c.acts || []).length }), (c.acts || []).map(function (l) { return h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fb' }, h('div', { cls: 'ch-e' }, X.srcChip(l.ep || ''), ' ' + (l.t || '')), l.note ? h('div', { cls: 'sx-muted', style: 'font-size:12px', text: l.note }) : null)); }))));
    pick(box, c.id, '대사·행동');
  }
  function tCheck(box, c) {
    box.append(h('p', { cls: 'sx-note', text: '콘티 분석 화면의 「점검」과 「과거 지적 사항 검수」가 이 기준을 함께 씁니다(콘티에 이름이 나오는 인물만).' }), field(c.name + ' 콘티 점검 기준', c.conti_checks),
      h('button', { cls: 'sx-btn sm', text: '콘티 분석으로', onclick: function () { X.go('conti'); } }));
  }
  function tRefs(box, c) {
    var q = [c.name].concat(c.aliases || []);
    var rs = []; q.forEach(function (n) { X.refs.match(n, X.refs.forUse('char')).forEach(function (r) { if (rs.indexOf(r) < 0) rs.push(r); }); });
    box.append(h('p', { cls: 'sx-note', text: '기존 홈페이지의 인물별 보완 사항·서사 공백 분석 원문입니다. 상태(과거 제안·방향 변경·폐기·확정)는 작가만 바꿉니다.' }));
    if (!rs.length) box.append(h('div', { cls: 'sx-note', text: '이 인물 이름이 나오는 과거 분석이 없습니다.' }));
    rs.slice(0, 40).forEach(function (r) { box.append(X.refs.card(r, { compact: true })); });
  }
  function tQ(box, c) {
    var akBox = h('div', null, h('div', { cls: 'sx-note', text: '작가 질문함에서 이 인물의 쟁점을 불러오는 중…' }));
    if (X.asks) X.asks.forChar(c.id).then(function (els) {
      akBox.replaceChildren(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px' }, h('b', { text: '작가 질문함 · 이 인물의 쟁점 ' + els.length }), h('span', { cls: 'sx-muted', style: 'font-size:12.5px', text: '여기서 적어도 질문함과 같은 기록에 저장됩니다. 확정하지 않고 생각만 적어 두셔도 됩니다.' }), h('button', { cls: 'sx-btn sm gh', text: '질문함 열기', onclick: function () { X.go('ask'); } })));
      els.forEach(function (e) { akBox.append(e); });
    });
    box.append(akBox, h('h4', { text: '분석 초안의 원래 질문 목록과 위험 (보존)' }),h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh', text: '작가 확인이 필요한 질문' }), h('div', { cls: 'ch-fb' }, (c.open_questions || []).map(function (q) { return h('div', { cls: 'ch-e' }, '· ' + (q.t || q)); }))),
      field('이 분석의 위험', c.risks));
    pick(box, c.id, '질문·위험');
  }
  function digest(c) {
    var out = ['# ' + c.name + ' (AI 초안 · 작가 미승인)', c.one_line || ''];
    var L = function (t, l) { l = Array.isArray(l) ? l : l ? [l] : []; if (l.length) out.push('## ' + t + '\n' + l.map(function (e) { return '- [' + (KN[e.k] || '') + '] ' + (e.t || e.q || '') + (e.ep ? ' (' + e.ep + ')' : '') + ((e.ev || []).length ? ' 근거: ' + e.ev.slice(0, 3).join(', ') : ''); }).join('\n')); };
    DEEP.forEach(function (f) { L(f[1], (c.deep || {})[f[0]]); });
    ARCF.forEach(function (f) { L(f[1], (c.arc || {})[f[0]]); });
    ((c.arc || {}).options || []).forEach(function (o) { out.push('## 성장 설계 안: ' + o.title + '\n' + (o.steps || []).map(function (s) { return '- ' + s.stage + ': ' + s.t + (s.ep ? ' (' + s.ep + ')' : ''); }).join('\n')); });
    out.push('## 원작·각색 비교\n' + (c.compare || []).map(function (r) { return '- ' + r.aspect + ' | 원작: ' + r.orig + ' | 웹툰: ' + r.web + ' | AI: ' + (VERD[r.verdict] || r.verdict); }).join('\n'));
    out.push('## 관계\n' + (c.rel || []).map(function (r) { return '- → ' + r.to_name + ': ' + (r.emotions || []).join(', ') + ' / 미해결: ' + (r.unresolved || []).map(function (e) { return e.t; }).join('; '); }).join('\n'));
    var my = (D.mine || {})[c.id] || []; if (my.length) out.push('## 작가의 내 안 (작업 중)\n' + my.map(function (m) { return '- ' + m.title + '\n' + m.steps.map(function (s) { return '  · ' + s.stage + ': ' + s.t; }).join('\n'); }).join('\n'));
    out.push('## 작가 확인이 필요한 질문\n' + (c.open_questions || []).map(function (q) { return '- ' + (q.t || q); }).join('\n'));
    return out.join('\n\n');
  }
  function tAi(box, c) {
    box.append(X.aiPanel({
      key: 'char:' + c.id, kind: 'char', title: '캐릭터 서사 · ' + c.name, src: '캐릭터 서사 · ' + c.name, lane: '인물 변화',
      task: c.name + '을(를) 각자 독립적으로 분석하라. 1) 이 초안에서 근거가 약하거나 ' + (ORIG ? '원작·' : '') + '글콘티와 어긋난 곳 2) 독자가 이 인물을 좋아하고 다시 보고 싶게 만드는 매력과 그것을 앞으로의 연재에서 살릴 구체적 장면 3) 성장 설계 안들의 비교(재미·사이다·보상·인과) 4) ' + HERO + '의 도구로만 쓰이는 위험이 있는 곳 5) 작가가 결정해야 할 것. 원작 사실·웹툰·작가 설정·해석·제안을 구분하고, 근거 없는 과거·심리를 만들지 마라. 확정하지 마라.',
      material: function () { return digest(c); }
    }));
  }
  // 작가가 고민될 때: 지금 AI 안과 작가가 쓰던 안을 그대로 회의 주제로 넘긴다
  function meetDraft(c, title, ai, draft) {
    var t = title + '\n\n지금 AI 분석: ' + String(ai || '(없음)').slice(0, 600) + (draft ? '\n작가가 고민 중인 안: ' + String(draft).slice(0, 600) : '') +
      '\n\n각자 독립적으로 판단하라: ' + (ORIG ? '원작·' : '') + '글콘티 근거와 어긋나는 점, 독자 재미·' + HERO + ' 성장·인물 매력에 어느 쪽이 나은지, 고른다면 무엇을 바꿔야 하는지. 확정하지 마라.';
    if (!window.LIVE || !window.LIVE.start) { X.toast('공동 작가실이 아직 준비되지 않았습니다', true); return; }
    window.LIVE.start('[캐릭터 · ' + (c ? c.name : '관계') + '] ' + t, { kind: 'char', ctx: c ? c.id : '', quick: true, deep: true });
  }
  function meet(c, what) {
    if (!window.LIVE || !window.LIVE.start) { X.toast('공동 작가실이 아직 준비되지 않았습니다', true); return; }
    window.LIVE.start('[캐릭터 · ' + c.name + '] ' + what, { kind: 'char', ctx: c.id, quick: true, deep: true });
  }

  /* 그림 확대·이동
     Ctrl(맥은 ⌘)+휠 = 커서 자리에서 확대·축소, 끌기 = 이동, 오른쪽 위 − + 맞춤. 다시 그려도 보던 자리 유지 */
  var ZV = {};
  function zoomable(wrap, key, bar) {
    var sv = wrap.querySelector('svg'); if (!sv) return wrap;
    var b = (sv.getAttribute('viewBox') || '0 0 1000 700').split(/\s+/).map(Number), W = b[2], H = b[3];
    var v = ZV[key], fresh = function () { return { x: b[0], y: b[1], w: W, h: H, b0: b.join(' ') }; };
    // 그림 틀이 바뀌었는데(인물 추가·이동) 작가가 확대·이동하지 않은 상태였다면 새 틀에 맞춘다
    if (!v || (v.b0 !== b.join(' ') && !v.t)) v = ZV[key] = fresh();
    var lbl = h('span', { style: 'min-width:44px;text-align:center;font-size:12px' });
    var set = function () { v.w = Math.max(W / 8, Math.min(W * 1.5, v.w)); v.h = v.w * H / W; sv.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h); lbl.textContent = Math.round(W / v.w * 100) + '%'; };
    var zoomAt = function (f, px, py) { var r = sv.getBoundingClientRect(); var fx = px == null ? .5 : (px - r.left) / r.width, fy = py == null ? .5 : (py - r.top) / r.height; var mx = v.x + v.w * fx, my = v.y + v.h * fy; v.t = 1; v.w /= f; v.h = v.w * H / W; v.w = Math.max(W / 8, Math.min(W * 1.5, v.w)); v.h = v.w * H / W; v.x = mx - v.w * fx; v.y = my - v.h * fy; set(); };
    sv.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
    var drag = null, moved = false;
    sv.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y }; moved = false; });
    sv.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!moved) { moved = true; try { sv.setPointerCapture(e.pointerId); } catch (x) { } sv.style.cursor = 'grabbing'; }
      var k = v.w / sv.getBoundingClientRect().width; v.t = 1; v.x = drag.vx - dx * k; v.y = drag.vy - dy * k; set();
    });
    var end = function () { drag = null; sv.style.cursor = ''; };
    sv.addEventListener('pointerup', end); sv.addEventListener('pointercancel', end);
    sv.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    sv.style.cursor = 'grab'; sv.style.touchAction = 'none'; sv.style.maxHeight = 'calc(100vh - 150px)'; sv.style.display = 'block'; sv.style.margin = '0 auto';
    var ctl = [h('button', { text: '−', title: '축소', onclick: function () { zoomAt(1 / 1.3); } }), lbl, h('button', { text: '+', title: '확대 (Ctrl+휠)', onclick: function () { zoomAt(1.3); } }),
      h('button', { text: '맞춤', title: '처음 크기로', onclick: function () { v.x = b[0]; v.y = b[1]; v.w = W; v.h = H; v.t = 0; v.b0 = b.join(' '); set(); } })];
    if (bar) bar.replaceChildren.apply(bar, ctl);
    else { wrap.style.position = 'relative'; wrap.prepend(h('div', { cls: 'ch-zm' }, ctl, h('span', { cls: 'ch-zh', text: 'Ctrl+휠 확대 · 끌어서 이동' }))); }
    set();
    return wrap;
  }
  /* ---------- 캐릭터 관계·심리 지도 ----------
     - 주요 인물 분류·관계 유형(사회적·심리적·서사적, 겹침 허용)은 chars/인물분석.json 의 relmap: Claude 의 AI 초기 판단이지 설정 확정이 아니다.
     - 작가가 바꾼 것만 kv/chars.rmap 에 저장한다(바꿀 때마다 이전 값이 기록으로 남음):
       {pin:[id], hide:[id], add:[id], pos:{중심id:{id:[x,y]}}, types:{"a|b":{label,social,ab,ba,narr,ts,hist}}, notes:{"a|b":{"X>Y:i":{t,ts,hist}}}}
     - 선 굵기는 모두 같다(분석 항목 수를 관계의 강도처럼 보이지 않게). 보라 = 선택 인물 → 중심 인물, 금색 = 중심 인물 → 선택 인물. */
  var rmMode = 'focus', rmCenter = '', rmSel = null, rmQ = '', NB = null, lastTap = {};
  var SOC = ['가족', '연인·호감', '친구', '동료', '상하 관계', '경쟁자', '거래·계약', '적', '스승·제자', '전생 인연', '미정'];
  var PSY = ['신뢰', '의존', '애정', '존경', '경계', '두려움', '죄책감', '원망', '적대', '질투', '연민', '집착', '책임감', '무관심', '미정'];
  var NAR = ['조력', '대립', '성장 자극', '가치관 변화', '보호', '시련', '정보 제공', '배신', '구원', '미정'];
  var PHL = { past: '과거', s1: '지금까지', s2: '다음 전개 구상', final: '최종부' };
  var CRIT = ['메인 스토리', HERO + ' 성장', '각색 방향', '이후 전개', '미해결', '등장 비중'];
  var PUR = '#7c5cd6', GOLD = '#c9a23e';
  document.head.append(h('style', { text: [
    '.rm{--rm-bg:#f8f7fe;--rm-dot:#d9d4f1;--rm-node:#ece8fb;--rm-nodeS:#c9bff0;--rm-nodeT:#262a63;--rm-edge:#bdb7da;--rm-pill:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--panel)}',
    ':root[data-theme=dark] .rm{--rm-bg:#12152f;--rm-dot:#2a3063;--rm-node:#2b2860;--rm-nodeS:#5d52ad;--rm-nodeT:#efedff;--rm-edge:#4c5186;--rm-pill:#1c2142}',
    '.rm-hd{background:#232457;color:#fff;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;padding:10px 14px}',
    '.rm-hd h3{margin:0;font-size:16px;color:#fff!important;background:none!important;padding:0!important;white-space:nowrap}',
    '.rm-seg{display:flex;background:rgba(255,255,255,.1);border-radius:10px;padding:3px;gap:2px}',
    '.rm-seg button{border:0;background:none;color:#d9d6ff;font:inherit;font-size:13px;padding:5px 12px;border-radius:8px;cursor:pointer;white-space:nowrap}.rm-seg button.on{background:#fff!important;color:#232457!important;font-weight:800}',
    '.rm-hd input,.rm-hd select{font:inherit;font-size:13px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;border-radius:9px;padding:5px 10px}',
    '.rm-hd input::placeholder{color:#bdb9ea}.rm-hd select option{color:#1c1e35;background:#fff}',
    '.rm-zm{display:flex;align-items:center;gap:2px;margin-left:auto}.rm-zm button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:13px;min-width:30px;padding:4px 8px;border-radius:8px;cursor:pointer}',
    '.rm-zm span{min-width:48px;text-align:center;font-size:12.5px}',
    '.rm-body{display:grid;grid-template-columns:210px minmax(0,1fr) 350px;height:660px}',
    '.rm-left{border-right:1px solid var(--line);overflow:auto;padding:10px}',
    '.rm-left input{width:100%;box-sizing:border-box;font:inherit;font-size:13px;border:1px solid var(--line2);border-radius:9px;padding:6px 10px;background:var(--panel);color:var(--ink);margin-bottom:8px}',
    '.rm-gh{font-size:11.5px;font-weight:800;color:var(--mut);margin:8px 2px 4px;display:flex;justify-content:space-between;align-items:center}',
    '.rm-it{display:flex;align-items:center;gap:6px;width:100%;border:0;background:none;font:inherit;color:var(--ink);padding:6px 8px;border-radius:9px;cursor:pointer;text-align:left}',
    '.rm-it:hover{background:var(--soft)}.rm-it.on{background:var(--accs);box-shadow:inset 3px 0 0 ' + PUR + '}.rm-it.ctr{font-weight:800}',
    '.rm-it b{font-size:13.5px;white-space:nowrap}.rm-it small{flex:1;min-width:0;font-size:11px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rm-it i{font-style:normal;color:var(--mut)}',
    '.rm-left details summary{cursor:pointer;font-size:12.5px;font-weight:700;color:var(--acc);padding:7px 4px;list-style:none}.rm-left details summary::-webkit-details-marker{display:none}',
    '.rm-add{font:inherit;font-size:11px;border:1px solid var(--line2);background:var(--panel);color:var(--acc);border-radius:7px;padding:1px 6px;cursor:pointer;white-space:nowrap}',
    '.rm-mid{position:relative;min-width:0;background-color:var(--rm-bg);background-image:radial-gradient(var(--rm-dot) 1.1px,transparent 1.3px);background-size:18px 18px;overflow:hidden}',
    '.rm-mid svg{display:block;width:100%;height:100%;touch-action:none;user-select:none}',
    '.rm-mid svg text{font-family:inherit}.rm-mid .nd{cursor:pointer}.rm-mid .nd:hover rect{filter:brightness(1.04)}',
    '.rm-lg{position:absolute;left:12px;bottom:12px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:7px 10px;font-size:11.5px;line-height:1.75;color:var(--ink2);box-shadow:0 2px 8px rgba(30,30,80,.08);max-width:calc(100% - 24px)}',
    '.rm-lg b{display:inline-block;width:22px;height:3px;border-radius:2px;vertical-align:middle;margin-right:6px}',
    '.rm-tip{position:absolute;right:12px;top:10px;font-size:11.5px;color:var(--mut);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:3px 8px}',
    '.rm-right{border-left:1px solid var(--line);overflow:auto;padding:12px 14px}',
    '.rm-right h4{margin:0;font-size:15.5px;color:var(--ink)!important;background:none!important;padding:0!important}.rm-sec{border:1px solid var(--line);border-radius:12px;margin:10px 0;overflow:hidden}',
    '.rm-sec>.hd{padding:8px 11px;font-size:13px;font-weight:800;display:flex;align-items:center;gap:7px;background:var(--soft)}.rm-sec>.hd b{width:14px;height:4px;border-radius:2px;display:inline-block}',
    '.rm-row{padding:8px 11px;border-top:1px solid var(--line)}.rm-row .lb{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:800;color:var(--ink2);margin-bottom:4px}',
    '.rm-row .ed{font:inherit;font-size:11.5px;border:0;background:none;color:var(--acc);cursor:pointer;padding:0 2px}',
    '.rm-row .ch-e{font-size:12.6px;line-height:1.6}.rm-more{font:inherit;font-size:11.5px;border:0;background:none;color:var(--acc);cursor:pointer;padding:2px 0}',
    '.rm-note{background:color-mix(in srgb,#c9a23e 13%,var(--panel));border-left:3px solid #c9a23e;border-radius:6px;padding:5px 8px;font-size:12.6px;line-height:1.6;margin-bottom:5px;white-space:pre-wrap}',
    '.rm-row textarea{width:100%;box-sizing:border-box;min-height:70px;font:inherit;font-size:12.8px;border:1px solid var(--line2);border-radius:8px;padding:6px 8px;background:var(--panel);color:var(--ink)}',
    '.rm-ty{display:grid;grid-template-columns:62px 1fr;gap:5px 8px;align-items:start;font-size:12px;margin:8px 0}.rm-ty>span{color:var(--mut);font-weight:700;padding-top:2px}',
    '.rm-c{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 8px;margin:0 4px 3px 0;background:var(--accs);color:var(--acc);border:1px solid transparent;white-space:nowrap}',
    '.rm-c.u{background:none;border:1px dashed var(--line2);color:var(--mut)}.rm-c.q{background:none;border:1px dashed var(--acc)}.rm-c.me{background:color-mix(in srgb,#c9a23e 18%,var(--panel));color:var(--ink)}',
    '.rm-c.s{background:#e6f1fb;color:#285d8f}:root[data-theme=dark] .rm-c.s{background:#1d3550;color:#a9cdf0}',
    '.rm-c.n{background:#fbf1de;color:#8a5a12}:root[data-theme=dark] .rm-c.n{background:#3d2f14;color:#f0d29a}',
    '.rm-st{font-size:11.5px;color:var(--mut);margin-top:10px;display:flex;align-items:center;gap:6px}.rm-st i{width:8px;height:8px;border-radius:50%;display:inline-block}',
    '.rm-right details{border:1px solid var(--line);border-radius:12px;margin:8px 0}.rm-right details>summary{cursor:pointer;padding:8px 11px;font-size:13px;font-weight:800}.rm-right details>div{padding:0 11px 9px;font-size:12.6px;line-height:1.6}',
    '.rm-acts{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}',
    '.rm-tl{border-top:1px solid var(--line);padding:10px 18px 12px}.rm-tl .hd{font-size:12.5px;font-weight:800;margin-bottom:6px;display:flex;gap:8px;align-items:center}',
    '.rm-tlr{display:grid;grid-template-columns:repeat(4,1fr);position:relative}.rm-tlr:before{content:"";position:absolute;left:12%;right:12%;top:9px;height:2px;background:var(--line2)}',
    '.rm-tp{position:relative;border:0;background:none;font:inherit;color:var(--ink);text-align:center;cursor:pointer;padding:0 6px}',
    '.rm-tp i{display:block;width:14px;height:14px;border-radius:50%;margin:2px auto 5px;background:var(--panel);border:2px solid var(--line2)}.rm-tp.on i{background:' + PUR + ';border-color:' + PUR + ';box-shadow:0 0 0 4px color-mix(in srgb,' + PUR + ' 22%,transparent)}',
    '.rm-tp b{display:block;font-size:12.5px}.rm-tp span{display:block;font-size:11.5px;color:var(--ink2);line-height:1.5;margin-top:2px;max-height:52px;overflow:hidden}.rm-tp.on b{color:' + PUR + '}',
    '.rm-chg{position:absolute;inset:0;overflow:auto;padding:14px;background:var(--panel)}.rm-chg table{min-width:640px}.rm-chg td{font-size:12.3px;line-height:1.55;vertical-align:top}',
    '.rm-foot{font-size:11.5px;color:var(--mut);padding:6px 14px;border-top:1px solid var(--line);display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between}',
    '@media (max-width:1100px){.rm-body{grid-template-columns:180px minmax(0,1fr);height:auto}.rm-mid{height:560px}.rm-right{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}.rm-left{max-height:560px}}',
    '@media (max-width:700px){.rm-tip{display:none}.rm-lg{font-size:10.5px;line-height:1.55;padding:5px 8px;left:6px;bottom:6px}.rm-body{grid-template-columns:1fr}.rm-left{max-height:190px;border-right:0;border-bottom:1px solid var(--line)}.rm-mid{height:440px}.rm-zm{margin-left:0}.rm-tlr{grid-template-columns:repeat(2,1fr);row-gap:10px}.rm-tlr:before{display:none}}'
  ].join('\n') }));
  function RM() { return (F && F.relmap) || {}; }
  function put(el) { el.replaceChildren.apply(el, [].slice.call(arguments, 1).filter(function (x) { return x != null && x !== false; })); }
  function RD() { D.rmap = D.rmap || {}; var r = D.rmap; ['pin', 'hide', 'add'].forEach(function (k) { r[k] = r[k] || []; }); r.pos = r.pos || {}; r.types = r.types || {}; r.notes = r.notes || {}; return r; }
  function pk(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function rankOf(id) { var r = RM().rank || []; for (var i = 0; i < r.length; i++) if (r[i].id === id) return r[i]; return null; }
  function relOf(a, b) { var A = C(a); return A ? (A.rel || []).filter(function (x) { return x.to === b; })[0] || null : null; }
  function lightRel(a, b) { var L = LIGHT[a]; return L ? (L.relations || []).filter(function (x) { return x.to === b; })[0] || null : null; }
  function heroOf(x) { var c = C(x); if (!c || !c.hero) return null; var o = c.hero, n = 0; ['to_hero', 'from_hero'].forEach(function (s) { Object.keys(o[s] || {}).forEach(function (k) { n += ((o[s][k] || []).length || 0); }); }); return n ? o : null; }
  function mainIds() {
    var r = RM().rank || [];
    var m = r.length ? r.filter(function (x) { return x.tier === 1 && C(x.id); }).map(function (x) { return x.id; }) : ids().slice(0, 10);
    return m.length ? m : ids().slice(0, 10);
  }
  function people() { // 심층 분석(AI 중요도 순) → 간단 분석 → 관계에만 나오는 이름
    var rk = (RM().rank || []).map(function (x) { return x.id; }), o = ids().slice();
    o.sort(function (a, b) { var ia = rk.indexOf(a), ib = rk.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
    (F.light || []).forEach(function (c) { if (o.indexOf(c.id) < 0) o.push(c.id); });
    var more = []; o.forEach(function (k) { ((C(k) || {}).rel || []).concat((LIGHT[k] || {}).relations || []).forEach(function (r) { if (r.to && o.indexOf(r.to) < 0 && more.indexOf(r.to) < 0 && NAMES[r.to]) more.push(r.to); }); });
    return o.concat(more);
  }
  function nbs() { // 이웃(관계 근거가 하나라도 있는 쌍) — 한 번만 계산
    if (NB) return NB; NB = {};
    var add = function (a, b) { if (!a || !b || a === b) return; (NB[a] = NB[a] || {})[b] = 1; (NB[b] = NB[b] || {})[a] = 1; };
    people().forEach(function (k) { ((C(k) || {}).rel || []).forEach(function (r) { add(k, r.to); }); ((LIGHT[k] || {}).relations || []).forEach(function (r) { add(k, r.to); }); var H0 = hid(); if (H0 && k !== H0 && heroOf(k)) add(k, H0); });
    Object.keys(RM().pairs || {}).forEach(function (p) { var s = p.split('|'); add(s[0], s[1]); });
    return NB;
  }
  function linked(a, b) { return !!(nbs()[a] || {})[b]; }
  function visIds() {
    var R = RD(), v = [];
    mainIds().concat(R.pin, R.add).forEach(function (k) { if (v.indexOf(k) < 0 && R.hide.indexOf(k) < 0 && NAMES[k]) v.push(k); });
    [rmCenter, rmSel].forEach(function (k) { if (k && v.indexOf(k) < 0) v.push(k); });
    return v;
  }
  // 관계 분류: 작가가 고친 것 > AI 초기 분류(relmap) > 분석 초안에서 끌어낸 임시값(전부 「미정」에 가깝게)
  function typesOf(a, b) {
    var key = pk(a, b), me = RD().types[key], ai = (RM().pairs || {})[key];
    if (me) return Object.assign({ by: 'me' }, me);
    if (ai) return Object.assign({ by: 'ai' }, ai);
    var s = key.split('|'), em = function (x, y) { var r = relOf(x, y); return r ? (r.emotions || []).filter(function (e) { return PSY.indexOf(e) >= 0; }).map(function (e) { return { t: e + ' ?' }; }) : []; };
    var lab = ''; var r1 = relOf(a, b) || relOf(b, a); if (r1) lab = (r1.emotions || []).slice(0, 2).join('·'); else { var l1 = lightRel(a, b) || lightRel(b, a); if (l1) lab = String(l1.t || '').slice(0, 18); }
    var ab = em(s[0], s[1]), ba = em(s[1], s[0]);
    return { by: 'raw', a: s[0], b: s[1], label: lab, social: [{ t: '미정' }], ab: ab.length ? ab : [{ t: '미정' }], ba: ba.length ? ba : [{ t: '미정' }], narr: [{ t: '미정' }], ph: {} };
  }
  function shortLab(a, b) { var t = typesOf(a, b).label || ''; return t.length > 14 ? t.slice(0, 13) + '…' : t; }
  // 한 방향 영향(X 가 Y 에게): [심리적 영향, 관계 속 역할, 행동과 가치관의 변화]
  function infl(Xi, Yi) {
    var rows = [[], [], []], cat = function (i, l) { rows[i] = rows[i].concat((Array.isArray(l) ? l : l ? [l] : []).filter(Boolean)); };
    var H0 = hid(), tc = Yi === H0 ? heroOf(Xi) : null, fc = Xi === H0 ? heroOf(Yi) : null;
    if (tc) { var t = tc.to_hero || {}; cat(0, t.draws_out); cat(0, t.wound); cat(1, t.who_for_hero); cat(1, t.irreplaceable); cat(2, t.values); cat(2, t.growth_trigger); }
    if (fc) { var f = fc.from_hero || {}; cat(0, f.feelings); cat(0, f.before_after); cat(1, f.impact); cat(2, f.belief_shift); cat(2, f.new_choices); }
    var y = relOf(Yi, Xi), x = relOf(Xi, Yi);
    if (y) { cat(0, y.hidden); cat(1, y.view); cat(2, (y.phases || {})[phase]); }
    else if (x && !tc && !fc) { cat(1, x.match); }
    var ly = lightRel(Yi, Xi) || lightRel(Xi, Yi); if (ly && !rows[1].length) cat(1, { t: ly.t, k: ly.k });
    return rows;
  }
  function stanceOf(T, from) { return T.a === from ? T.ab : T.ba; }
  function chips(list, cls) {
    list = list || []; if (!list.length) list = [{ t: '미정' }];
    return list.map(function (x) { var t = typeof x === 'string' ? x : x.t, und = /^미정/.test(t), q = / \?$/.test(t);
      return h('span', { cls: 'rm-c ' + (und ? 'u' : q ? 'q ' + (cls || '') : (cls || '')), title: (und ? '근거가 부족해 미정으로 둠' : q ? 'AI 해석·제안에만 근거 (원작·웹툰 직접 근거 없음)' : '') + ((x.ev || []).length ? ' 근거: ' + x.ev.join(', ') : ''), text: t.replace(/ \?$/, '') + (q ? '?' : '') + (x.dir ? (x.dir === 'both' ? ' ⇄' : ' ' + (x.dir === 'ab' ? '→' : '←')) : '') }); });
  }

  function vMap() {
    var R = RD();
    if (!rmCenter || !NAMES[rmCenter]) rmCenter = hid() || people()[0] || '';
    if (!rmCenter) { body.append(h('div', { cls: 'sx-note', text: '관계 지도에 올릴 인물 분석이 아직 없습니다.' })); return; }
    var W = 1100, H = 760;
    var segM = h('div', { cls: 'rm-seg' }), zmB = h('div', { cls: 'rm-zm' });
    var srch = h('input', { type: 'search', placeholder: '인물 검색', list: 'rm-dl', style: 'width:130px' });
    var dl = h('datalist', { id: 'rm-dl' }, people().map(function (k) { return h('option', { value: nameOf(k) }); }));
    var phS = h('select', { title: '어느 시점의 관계를 볼지' }, PH.map(function (p) { var o = h('option', { value: p[0], text: PHL[p[0]] }); if (p[0] === phase) o.selected = true; return o; }));
    var left = h('div', { cls: 'rm-left' }), mid = h('div', { cls: 'rm-mid' }), right = h('div', { cls: 'rm-right' }), tl = h('div', { cls: 'rm-tl' });
    var root2 = h('div', { cls: 'rm' },
      h('div', { cls: 'rm-hd' }, h('h3', { text: '캐릭터 관계·심리 지도' }), segM, srch, dl, phS, zmB),
      h('div', { cls: 'rm-body' }, left, mid, right), tl,
      h('div', { cls: 'rm-foot' }, h('span', { text: '인물 분류·관계 유형은 기존 분석 자료로 만든 AI 초기 판단입니다(작가가 고친 것만 확정) · 근거가 부족한 것은 「미정」' }),
        h('span', { text: '작가가 고친 분류·문장은 작가 확정으로 저장되고 저장소 문서에도 반영됩니다 · 고정·숨김·배치는 화면 설정' })));
    var find = function (name) { name = String(name || '').trim(); if (!name) return null; var hit = null; people().forEach(function (k) { if (!hit && nameOf(k) === name) hit = k; }); if (!hit) people().forEach(function (k) { if (!hit && nameOf(k).indexOf(name) >= 0) hit = k; }); return hit; };
    var choose = function (k) {
      if (!k) return;
      if (R.hide.indexOf(k) >= 0) { R.hide.splice(R.hide.indexOf(k), 1); save(); }
      if (visIds().indexOf(k) < 0 && R.add.indexOf(k) < 0) { R.add.push(k); save(); }
      if (k === rmCenter) rmSel = null; else rmSel = k;
      redraw();
    };
    srch.addEventListener('change', function () { var k = find(srch.value); if (k) { choose(k); srch.value = ''; } else if (srch.value) X.toast('「' + srch.value + '」을(를) 찾지 못했습니다'); });
    phS.addEventListener('change', function () { phase = phS.value; redraw(); });
    function drawSegM() {
      segM.replaceChildren.apply(segM, [['all', '전체 관계도'], ['focus', '집중 관계도'], ['chg', '관계 변화']].map(function (m) { return h('button', { cls: rmMode === m[0] ? 'on' : '', text: m[1], onclick: function () { rmMode = m[0]; redraw(); } }); }));
    }
    function setCenter(k) { rmCenter = k; rmSel = null; redraw(); }
    function toggle(list, k, on) { var i = R[list].indexOf(k); if (on && i < 0) R[list].push(k); if (!on && i >= 0) R[list].splice(i, 1); save(); }
    function hide(k) { if (k === rmCenter) { X.toast('중심 인물은 숨길 수 없습니다. 다른 인물을 중심으로 바꾼 뒤 숨기세요'); return; } toggle('hide', k, true); toggle('pin', k, false); toggle('add', k, false); if (rmSel === k) rmSel = null; X.toast(nameOf(k) + ' 숨김 · 왼쪽 「숨긴 인물」에서 다시 보이기'); redraw(); }

    /* ---- 왼쪽: 인물 목록 ---- */
    var lq = h('input', { type: 'search', placeholder: '이름으로 찾기', value: rmQ });
    lq.addEventListener('input', function () { rmQ = lq.value; drawList(true); });
    function drawList(keepFocus) {
      var q = rmQ.trim(), ok = function (k) { return !q || nameOf(k).indexOf(q) >= 0; }, vis = visIds();
      var item = function (k) {
        var ctr = k === rmCenter, sub = ctr ? '중심 인물' : linked(k, rmCenter) ? shortLab(k, rmCenter) : '중심 인물과 직접 관계 기록 없음';
        return h('button', { cls: 'rm-it' + (k === rmSel ? ' on' : '') + (ctr ? ' ctr' : ''), title: ctr ? '지금 중심 인물' : '누르면 ' + nameOf(rmCenter) + '와(과)의 관계를 오른쪽에 보여 줍니다', onclick: function () { choose(k); } },
          h('b', { text: (R.pin.indexOf(k) >= 0 ? '📌 ' : '') + nameOf(k) }), h('small', { text: sub }), h('i', { text: '›' }));
      };
      var main = vis.filter(ok), others = people().filter(function (k) { return vis.indexOf(k) < 0 && R.hide.indexOf(k) < 0 && ok(k); }), hid = R.hide.filter(ok);
      var oth = h('details', { open: !!q || undefined }, h('summary', { text: '다른 인물 보기 (' + others.length + '명) ▾' }),
        others.map(function (k) { var rk = rankOf(k), lt = LIGHT[k]; return h('div', { style: 'display:flex;align-items:center;gap:4px' }, h('button', { cls: 'rm-it', style: 'flex:1;min-width:0', onclick: function () { choose(k); } }, h('b', { text: nameOf(k) }), h('small', { text: rk ? (rk.tier === 2 ? '조연 (AI 분류)' : '단역 (AI 분류)') : lt ? '간단 분석 · 중요도 ' + (lt.importance || '?') : '분석 전' })), h('button', { cls: 'rm-add', text: '+ 추가', title: '지도에 추가', onclick: function () { choose(k); } })); }));
      put(left, lq,
        h('div', { cls: 'rm-gh' }, h('span', { text: '주요 인물 (' + main.length + ')' }), h('span', { style: 'font-weight:400', title: '메인 스토리·' + HERO + ' 성장·각색 방향·이후 전개·미해결 갈등·등장 비중을 종합한 AI 초기 판단', text: 'AI 분류 ⓘ' })),
        h('div', null, main.map(item)), oth,
        hid.length ? h('details', null, h('summary', { text: '숨긴 인물 (' + hid.length + ') ▾' }), hid.map(function (k) { return h('div', { style: 'display:flex;align-items:center;gap:4px;padding:3px 8px;font-size:13px' }, h('span', { style: 'flex:1', text: nameOf(k) }), h('button', { cls: 'rm-add', text: '다시 보이기', onclick: function () { toggle('hide', k, false); redraw(); } })); })) : null,
        h('div', { style: 'margin-top:10px;display:flex;flex-direction:column;gap:5px' },
          h('button', { cls: 'sx-btn sm gh', text: '배치 처음으로', title: nameOf(rmCenter) + ' 중심 배치에서 옮긴 자리를 지웁니다', onclick: function () { X.ok(nameOf(rmCenter) + ' 중심 배치에서 옮긴 자리를 처음으로 되돌릴까요?', function () { delete R.pos[rmCenter]; save(); drawGraph(); }, '되돌리기'); } }),
          (R.add.length || R.pin.length) ? h('button', { cls: 'sx-btn sm gh', text: '추가·고정 모두 풀기', onclick: function () { X.ok('직접 추가하거나 고정한 인물을 모두 풀까요? (AI가 고른 주요 인물만 남습니다)', function () { R.add = []; R.pin = []; save(); redraw(); }, '모두 풀기'); } }) : null));
      if (keepFocus) { lq.focus(); try { lq.setSelectionRange(lq.value.length, lq.value.length); } catch (e) { } }
    }

    /* ---- 가운데: 그림 ---- */
    var GEO = {};
    function nodeBox(k, x, y) { var n = nameOf(k), big = k === rmCenter, fs = big ? 18 : 15, w = Math.max(big ? 100 : 68, n.length * (fs + 1) + (big ? 36 : 28)), hh = big ? 48 : 36; return { x: x, y: y, w: w, h: hh, fs: fs }; }
    function clip(b, tx, ty, pad) { var dx = tx - b.x, dy = ty - b.y; if (!dx && !dy) return [b.x, b.y]; var t = Math.min(dx ? (b.w / 2 + pad) / Math.abs(dx) : 1e9, dy ? (b.h / 2 + pad) / Math.abs(dy) : 1e9); return [b.x + dx * t, b.y + dy * t]; }
    function layout(vis) {
      var cx = W / 2, cy = H / 2, P = {}, saved = R.pos[rmCenter] || {};
      var rk = function (k) { var r = rankOf(k); return r ? (RM().rank || []).indexOf(r) : 999 + people().indexOf(k); };
      var near = vis.filter(function (k) { return k !== rmCenter && linked(k, rmCenter); }).sort(function (a, b) { return rk(a) - rk(b); });
      var far = vis.filter(function (k) { return k !== rmCenter && !linked(k, rmCenter); }).sort(function (a, b) { return rk(a) - rk(b); });
      P[rmCenter] = [cx, cy];
      // 중요한 인물이 위쪽부터 시계 방향으로. 이름 상자가 겹치지 않도록 반지름을 인물 수에 맞춰 키운다
      var r1x = Math.min(420, 250 + near.length * 9), r1y = Math.min(290, 190 + near.length * 6);
      near.forEach(function (k, i) { var a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / Math.max(near.length, 1); P[k] = [cx + Math.cos(a) * r1x, cy + Math.sin(a) * r1y]; });
      far.forEach(function (k, i) { var a = -Math.PI / 2 + (i + .25) * 2 * Math.PI / Math.max(far.length, 1) + .18; P[k] = [cx + Math.cos(a) * (r1x + 105), cy + Math.sin(a) * (r1y + 70)]; });
      Object.keys(saved).forEach(function (k) { if (P[k] && saved[k]) P[k] = saved[k]; });
      return P;
    }
    function drawGraph() {
      if (rmMode === 'chg') { drawChange(); return; }
      var vis = visIds(), P = layout(vis), esc = X.esc, o = '', S = rmSel && rmSel !== rmCenter ? rmSel : null;
      GEO = {}; vis.forEach(function (k) { GEO[k] = nodeBox(k, P[k][0], P[k][1]); });
      var hub = rmMode === 'all' ? (S || rmCenter) : rmCenter;
      var on = function (k) { return k === rmCenter || k === S || k === hub || linked(k, hub); };
      o += '<defs>' + [['rmP', PUR], ['rmG', GOLD], ['rmH', '#8a7fc4']].map(function (m) { return '<marker id="' + m[0] + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + m[1] + '"/></marker>'; }).join('') + '</defs>';
      o += '<rect x="-3000" y="-3000" width="' + (W + 6000) + '" height="' + (H + 6000) + '" fill="transparent"/>';
      var line = function (a, b, st, op) { var A = GEO[a], B = GEO[b], p1 = clip(A, B.x, B.y, 5), p2 = clip(B, A.x, A.y, 5); return '<g opacity="' + op + '"><line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" style="stroke:' + st + '" stroke-width="1.6"/>' +
        '<circle cx="' + p1[0].toFixed(1) + '" cy="' + p1[1].toFixed(1) + '" r="2.6" style="fill:' + st + '"/><circle cx="' + p2[0].toFixed(1) + '" cy="' + p2[1].toFixed(1) + '" r="2.6" style="fill:' + st + '"/></g>'; };
      var taken = vis.map(function (k) { var g = GEO[k]; return [g.x - g.w / 2 - 4, g.y - g.h / 2 - 4, g.x + g.w / 2 + 4, g.y + g.h / 2 + 4]; });
      var hit = function (r) { return taken.some(function (q) { return r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]; }); };
      var pill = function (x, y, t, col, big) { if (!t) return ''; var w = t.length * (big ? 12.5 : 11) + 14;
        // 이름 상자나 다른 문구와 겹치면 위아래로 비켜 놓는다(겹치지 않는 자리를 못 찾으면 그 문구는 생략)
        var hh = big ? 22 : 20, tries = [0, 24, -24, 48, -48, 72, -72], ok = false;
        for (var ti = 0; ti < tries.length; ti++) { var r = [x - w / 2, y + tries[ti] - hh / 2, x + w / 2, y + tries[ti] + hh / 2]; if (!hit(r)) { y += tries[ti]; taken.push(r); ok = true; break; } }
        if (!ok && !big) return ''; return '<g pointer-events="none"><rect x="' + (x - w / 2).toFixed(1) + '" y="' + (y - (big ? 11 : 10)).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (big ? 22 : 20) + '" rx="10" style="fill:var(--rm-pill);stroke:' + col + '" stroke-width="1"/><text x="' + x.toFixed(1) + '" y="' + (y + (big ? 4.5 : 4)).toFixed(1) + '" text-anchor="middle" style="fill:' + col + ';font-size:' + (big ? 12.5 : 11) + 'px;font-weight:' + (big ? 800 : 600) + '">' + esc(t) + '</text></g>'; };
      var labels = '';
      // 1) 연결선: 전체 = 보이는 인물끼리 모두(흐리게) + 고른 인물의 선 강조 / 집중 = 중심 인물의 선만
      var done = {};
      vis.forEach(function (a) { vis.forEach(function (b) {
        if (a >= b || !linked(a, b)) return; var key = pk(a, b); if (done[key]) return; done[key] = 1;
        if (S && key === pk(S, rmCenter)) return; // 고른 쌍은 아래에서 방향 화살표로
        var hot = a === hub || b === hub;
        if (rmMode === 'focus' && !(a === rmCenter || b === rmCenter)) return;
        o += line(a, b, hot ? (rmMode === 'all' ? '#8a7fc4' : 'var(--rm-edge)') : 'var(--rm-edge)', hot ? 1 : (rmMode === 'all' ? .28 : .9));
        if (hot) { var oth = a === hub ? b : a, A = GEO[hub], B = GEO[oth], t = .62; labels += pill(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, shortLab(a, b), rmMode === 'all' ? '#6b5fb0' : '#8c88ad', false); }
      }); });
      // 2) 고른 쌍: 보라(고른 인물 → 중심) · 금색(중심 → 고른 인물) — 두 개의 휜 화살표
      if (S && GEO[S]) {
        var A = GEO[S], B = GEO[rmCenter], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, off = 30;
        var T = typesOf(S, rmCenter), sa = stanceOf(T, S), sb = stanceOf(T, rmCenter);
        var und = function (l) { return !(l || []).some(function (x) { return !/^미정/.test(x.t); }); };
        var arc = function (from, to, sgn, col, mk, dashed) {
          var mx = (from.x + to.x) / 2 + nx * off * sgn, my = (from.y + to.y) / 2 + ny * off * sgn, p1 = clip(from, mx, my, 6), p2 = clip(to, mx, my, 9);
          return '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round"' + (dashed ? ' stroke-dasharray="6 5"' : '') + ' marker-end="url(#' + mk + ')"/>';
        };
        o += arc(A, B, 1, PUR, 'rmP', und(sa)) + arc(B, A, -1, GOLD, 'rmG', und(sb));
        labels += pill((A.x + B.x) / 2 + nx * 30, (A.y + B.y) / 2 + ny * 30, chipTxt(sa), PUR, true) + pill((A.x + B.x) / 2 - nx * 30, (A.y + B.y) / 2 - ny * 30, chipTxt(sb), '#9a7720', true);
      }
      // 3) 인물 상자 (선 위에 그려서 이름이 선에 가리지 않게)
      vis.forEach(function (k) {
        var g = GEO[k], ctr = k === rmCenter, sel = k === S, dim = !on(k), pin = R.pin.indexOf(k) >= 0;
        var fill = ctr ? '#262a63' : sel ? 'var(--rm-pill)' : 'var(--rm-node)', st = ctr ? '#c9a75e' : sel ? PUR : 'var(--rm-nodeS)', tc = ctr ? '#fff' : 'var(--rm-nodeT)';
        o += '<g class="nd" data-k="' + esc(k) + '" opacity="' + (dim ? .32 : 1) + '">' + (sel ? '<rect x="' + (g.x - g.w / 2 - 5) + '" y="' + (g.y - g.h / 2 - 5) + '" width="' + (g.w + 10) + '" height="' + (g.h + 10) + '" rx="14" fill="' + PUR + '" opacity=".16"/>' : '') +
          '<rect x="' + (g.x - g.w / 2) + '" y="' + (g.y - g.h / 2) + '" width="' + g.w + '" height="' + g.h + '" rx="10" style="fill:' + fill + ';stroke:' + st + '" stroke-width="' + (ctr || sel ? 2.4 : 1.3) + '"' + (C(k) || LIGHT[k] ? '' : ' stroke-dasharray="4 3"') + '/>' +
          '<text x="' + g.x + '" y="' + (g.y + g.fs * .36) + '" text-anchor="middle" style="fill:' + tc + ';font-size:' + g.fs + 'px;font-weight:' + (ctr || sel ? 800 : 700) + '">' + esc(nameOf(k)) + '</text>' +
          (pin ? '<circle cx="' + (g.x + g.w / 2 - 2) + '" cy="' + (g.y - g.h / 2 + 2) + '" r="4.5" fill="' + GOLD + '"/>' : '') + '</g>';
      });
      o += labels;
      var bx = [1e9, 1e9, -1e9, -1e9]; vis.forEach(function (k) { var g = GEO[k]; bx[0] = Math.min(bx[0], g.x - g.w / 2); bx[1] = Math.min(bx[1], g.y - g.h / 2); bx[2] = Math.max(bx[2], g.x + g.w / 2); bx[3] = Math.max(bx[3], g.y + g.h / 2); });
      var mg = 46, vw = bx[2] - bx[0] + mg * 2, vh = bx[3] - bx[1] + mg * 2 + 60, ar = Math.max(mid.clientWidth || 760, 300) / Math.max(mid.clientHeight || 600, 300);
      if (vw / vh < ar) vw = vh * ar; else vh = vw / ar;
      var vx = (bx[0] + bx[2]) / 2 - vw / 2, vy = (bx[1] + bx[3]) / 2 - vh / 2 + 20;
      var vbKey = 'rm:' + rmCenter; // 확대·이동한 상태는 유지, 손대지 않았으면 새 틀에 맞춤
      var svg = '<svg viewBox="' + vx.toFixed(0) + ' ' + vy.toFixed(0) + ' ' + vw.toFixed(0) + ' ' + vh.toFixed(0) + '" role="img" aria-label="' + esc(nameOf(rmCenter)) + ' 중심 관계도">' + o + '</svg>';
      var box = h('div', { style: 'position:absolute;inset:0' }); box.innerHTML = svg;
      var Sn = S ? nameOf(S) : 'A', Cn = nameOf(rmCenter);
      mid.replaceChildren(box,
        h('div', { cls: 'rm-lg' }, h('div', null, h('b', { style: 'background:' + PUR }), S ? Sn + ' → ' + Cn + ' 영향' : 'A가 B에게 미치는 영향'), h('div', null, h('b', { style: 'background:' + GOLD }), S ? Cn + ' → ' + Sn + ' 영향' : 'B가 A에게 미치는 영향'),
          h('div', null, h('b', { style: 'background:var(--rm-edge)' }), rmMode === 'all' ? '보이는 인물끼리의 관계 (고른 인물 것만 진하게)' : '중심 인물과의 기본 연결'), h('div', { style: 'color:var(--mut)' }, '점선 화살표 = 그 방향은 근거 부족(미정) · 금색 점 = 고정')),
        h('div', { cls: 'rm-tip', text: '인물 누르기 = 관계 보기 · 두 번 누르기 = 중심으로 · 끌기 = 자리 옮김(저장)' }));
      var sv = box.querySelector('svg');
      zoomable(box, vbKey, zmB); sv.style.maxHeight = 'none'; sv.style.height = '100%'; sv.style.width = '100%'; sv.style.margin = '0';
      sv.querySelectorAll('.nd').forEach(function (n) {
        var k = n.getAttribute('data-k'), st = null;
        n.addEventListener('pointerdown', function (e) {
          if (e.button !== 0) return; e.stopPropagation();
          var pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = sv.getScreenCTM().inverse(), p = pt.matrixTransform(m);
          st = { x: e.clientX, y: e.clientY, px: p.x, py: p.y, moved: false, m: m }; try { n.setPointerCapture(e.pointerId); } catch (x) { }
        });
        n.addEventListener('pointermove', function (e) {
          if (!st) return; if (!st.moved && Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) < 5) return; st.moved = true;
          var pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var p = pt.matrixTransform(st.m);
          n.setAttribute('transform', 'translate(' + (p.x - st.px).toFixed(1) + ' ' + (p.y - st.py).toFixed(1) + ')'); st.dx = p.x - st.px; st.dy = p.y - st.py;
        });
        var up = function () {
          if (!st) return; var s0 = st; st = null;
          if (s0.moved) { var g = GEO[k]; R.pos[rmCenter] = R.pos[rmCenter] || {}; R.pos[rmCenter][k] = [Math.round(g.x + (s0.dx || 0)), Math.round(g.y + (s0.dy || 0))]; save(); drawGraph(); return; }
          var now = Date.now(), dbl = lastTap.k === k && now - lastTap.t < 450; lastTap = { k: k, t: now };
          if (dbl) { if (k !== rmCenter) setCenter(k); return; }
          if (k === rmCenter) { rmSel = null; redraw(); return; }
          rmSel = k; redraw();
        };
        n.addEventListener('pointerup', up); n.addEventListener('pointercancel', function () { st = null; drawGraph(); });
      });
    }
    function chipTxt(l) { var t = (l || []).filter(function (x) { return !/^미정/.test(x.t); }).slice(0, 2).map(function (x) { return x.t.replace(/ \?$/, '?'); }).join('·'); return t || '미정'; }

    /* ---- 관계 변화: 네 시점 나란히 ---- */
    function phaseCell(list) { list = (list || []).slice(0, 2); return h('td', null, list.length ? list.map(function (e) { return ent(e); }) : h('span', { cls: 'sx-muted', text: '—' })); }
    function drawChange() {
      zmB.replaceChildren();
      var S = rmSel && rmSel !== rmCenter ? rmSel : null, wrap = h('div', { cls: 'rm-chg' }), head = h('thead', null, h('tr', null, [h('th', { text: '' })].concat(PH.map(function (p) { return h('th', { style: p[0] === phase ? 'color:' + PUR : '', text: PHL[p[0]] }); }))));
      if (S) {
        var T = typesOf(S, rmCenter), ph = T.ph || {};
        var a = relOf(S, rmCenter), b = relOf(rmCenter, S);
        wrap.append(h('h4', { style: 'margin:0 0 8px', text: nameOf(S) + ' ↔ ' + nameOf(rmCenter) + ' · 관계가 시점마다 어떻게 바뀌나' }),
          h('table', { cls: 'sx-tbl' }, head, h('tbody', null,
            h('tr', { style: 'background:var(--panel3)' }, h('th', { text: 'AI 요약' }), PH.map(function (p) { return h('td', { style: 'font-weight:600', text: ph[p[0]] || '—' }); })),
            h('tr', null, h('th', null, h('span', { style: 'color:' + PUR, text: nameOf(S) + ' → ' + nameOf(rmCenter) })), PH.map(function (p) { return phaseCell(a && (a.phases || {})[p[0]]); })),
            h('tr', null, h('th', null, h('span', { style: 'color:#9a7720', text: nameOf(rmCenter) + ' → ' + nameOf(S) })), PH.map(function (p) { return phaseCell(b && (b.phases || {})[p[0]]); })))),
          h('p', { cls: 'sx-note', text: '다음 전개·최종부는 원고가 아직 없어서 대부분 AI 제안(점선 표시)입니다. 스토리 설계판에서 정한 내용은 자동으로 채워지지 않으니, 정해지면 오른쪽 「내용 입력/수정」으로 적어 두세요.' }));
      } else {
        var ns = visIds().filter(function (k) { return k !== rmCenter && linked(k, rmCenter); }).concat(people().filter(function (k) { return visIds().indexOf(k) < 0 && linked(k, rmCenter); }).slice(0, 6));
        var tb = h('tbody');
        ns.forEach(function (k) {
          var T = typesOf(k, rmCenter), ph = T.ph || {}, a = relOf(k, rmCenter) || relOf(rmCenter, k);
          tb.append(h('tr', null, h('th', null, h('button', { cls: 'sx-btn sm gh', text: nameOf(k), onclick: function () { choose(k); } }), h('div', { cls: 'sx-muted', style: 'font-size:11px', text: T.label || '' })),
            PH.map(function (p) { var t = ph[p[0]] || (a && ((a.phases || {})[p[0]] || [])[0] || {}).t || ''; return h('td', { text: t ? (t.length > 80 ? t.slice(0, 80) + '…' : t) : '—' }); })));
        });
        wrap.append(h('h4', { style: 'margin:0 0 8px', text: nameOf(rmCenter) + '의 관계 변화 · 인물을 누르면 두 사람만 자세히' }), h('table', { cls: 'sx-tbl' }, head, tb));
      }
      mid.replaceChildren(wrap);
    }

    /* ---- 오른쪽: 양방향 영향 ---- */
    function noteRow(key, nk, label, entries) {
      var N = (R.notes[key] = R.notes[key] || {}), my = N[nk], box = h('div', { cls: 'rm-row' }), body2 = h('div');
      var es = entries.filter(function (e) { return e && rawT(e); });
      var show = function () {
        body2.replaceChildren();
        if (my && my.t) body2.append(h('div', { cls: 'rm-note' }, h('b', { style: 'font-size:11px;display:block;color:#9a7720', text: '작가가 쓴 내용 · ' + X.when(my.ts) }), my.t));
        if (!es.length && !(my && my.t)) body2.append(h('div', { cls: 'sx-muted', style: 'font-size:12px', text: '미정 — 분석 자료에 근거가 없습니다' }));
        es.slice(0, 2).forEach(function (e) { body2.append(ent(e)); });
        if (es.length > 2) { var more = h('div', { style: 'display:none' }, es.slice(2).map(ent)); body2.append(more, h('button', { cls: 'rm-more', text: '더 보기 (' + (es.length - 2) + ')', onclick: function (ev) { more.style.display = ''; ev.target.remove(); } })); }
      };
      /* 고치기:
         지금 적힌 문장을 하나씩 그대로 고칠 수 있게 펼치고, 원래 문장도 옆에 남긴다. 고친 문장은 홈페이지 전체와 저장소 문서에 반영 */
      var edit = function () {
        var rows = es.map(function (e) {
          var f = fixOf(e), ta = h('textarea'), del = h('input', { type: 'checkbox' }); ta.value = f && !f.del ? f.to : rawT(e); del.checked = !!(f && f.del);
          return { e: e, ta: ta, del: del, el: h('div', { style: 'margin-bottom:9px' },
            h('div', { style: 'font-size:11.5px;color:var(--mut);margin-bottom:3px' }, kb(typeof e === 'string' ? 'ai' : e.k), '지금 적힌 문장: ', rawT(e), evs(e.ev)), ta,
            h('label', { style: 'font-size:11.5px;color:var(--mut);display:flex;gap:4px;align-items:center' }, del, '이 문장은 틀림 · 지우기')) };
        });
        var add = h('textarea', { placeholder: '덧붙일 내용 (없으면 비워 두세요)' }); add.value = (my && my.t) || '';
        body2.replaceChildren.apply(body2, rows.map(function (r) { return r.el; }).concat([
          h('div', { style: 'font-size:11.5px;font-weight:800;color:var(--mut);margin:4px 0 3px', text: '덧붙일 내용' }), add,
          h('div', { cls: 'sx-note', style: 'font-size:11.5px;margin-top:4px', text: '저장하면 작가 확정입니다. 같은 문장이 나오는 홈페이지의 모든 곳이 바로 바뀌고, Claude가 작품 저장소의 같은 내용(분석 파일·md 문서)도 고칩니다.' }),
          h('div', { style: 'display:flex;gap:6px;margin-top:5px' },
            h('button', { cls: 'sx-btn sm pri', text: '저장 (작가 확정)', onclick: function () {
              fxWhere = whereNow() + ' · ' + label; var n = 0;
              rows.forEach(function (r) { var f = fixOf(r.e), cur = f ? (f.del ? '' : f.to) : rawT(r.e), wasDel = !!(f && f.del);
                if (r.del.checked !== wasDel || (!r.del.checked && r.ta.value.trim() !== cur.trim())) { setFix(r.e, r.ta.value, r.del.checked); n++; } });
              var v = add.value.trim(), old = (my && my.t) || '';
              if (v !== old) { my = N[nk] = { t: v, ts: Date.now(), st: 'new', where: fxWhere, hist: ((my && my.hist) || []).concat(old ? [{ t: old, ts: (my && my.ts) || 0 }] : []).slice(-30) }; save(); n++; }
              fxWhere = '';
              X.toast(n ? '저장했습니다 · 저장소 문서는 Claude가 이어서 고칩니다' : '바뀐 것이 없습니다');
              if (n) redraw(); else show();
            } }),
            h('button', { cls: 'sx-btn sm gh', text: '고민됨 · 회의하기', title: '저장하지 않고, 지금 쓰던 안으로 공동 작가실 회의를 엽니다', onclick: function () {
              var draft = rows.map(function (r) { return r.del.checked ? '(지움) ' + rawT(r.e) : r.ta.value.trim() !== rawT(r.e).trim() ? r.ta.value : ''; }).filter(Boolean).concat(add.value.trim() ? ['덧붙임: ' + add.value.trim()] : []).join('\n');
              meetDraft(C(rmSel) || C(rmCenter), whereNow() + ' · ' + label + ' 회의', es.map(rawT).join('\n'), draft); } }),
            h('button', { cls: 'sx-btn sm gh', text: '취소', onclick: show }))]));
        (rows[0] ? rows[0].ta : add).focus();
      };
      box.append(h('div', { cls: 'lb' }, h('span', { text: label }), h('button', { cls: 'ed', text: '✎ 내용 수정', onclick: edit })), body2); show();
      return box;
    }
    function typeEdit(a, b) {
      var T = typesOf(a, b), key = pk(a, b), sel = {};
      var grp = function (name, voc, cur, cls) {
        sel[name] = (cur || []).map(function (x) { return x.t.replace(/ \?$/, ''); });
        return h('div', { style: 'margin:8px 0' }, h('div', { style: 'font-size:12.5px;font-weight:800;margin-bottom:4px', text: name === 'social' ? '사회적 관계' : name === 'narr' ? '서사적 관계' : name === 'ab' ? '심리: ' + nameOf(T.a) + ' → ' + nameOf(T.b) : '심리: ' + nameOf(T.b) + ' → ' + nameOf(T.a) }),
          h('div', null, voc.map(function (v) { var b2 = h('button', { cls: 'rm-c ' + (sel[name].indexOf(v) >= 0 ? cls : 'u'), style: 'cursor:pointer;font:inherit;font-size:12px', text: v, onclick: function () { var i = sel[name].indexOf(v); if (i >= 0) sel[name].splice(i, 1); else { sel[name].push(v); if (v !== '미정') { var j = sel[name].indexOf('미정'); if (j >= 0) sel[name].splice(j, 1); } } b2.className = 'rm-c ' + (sel[name].indexOf(v) >= 0 ? cls : 'u'); } }); return b2; })));
      };
      var lab = h('input', { cls: 'sx-in', style: 'width:100%;box-sizing:border-box', value: T.label || '' });
      var bd = h('div', null, h('p', { cls: 'sx-note', text: '여러 개를 함께 고를 수 있습니다. 저장하면 작가 확정으로 기록되고(AI 분류는 기록에 남음), Claude가 저장소의 관계 분류 파일과 관련 문서에도 반영합니다. 고민되면 「고민됨 · 회의하기」로 지금 고른 안을 회의에 올리세요.' }),
        h('div', { style: 'font-size:12.5px;font-weight:800', text: '짧은 관계 문구' }), lab,
        grp('social', SOC, T.social, 's'), grp('ab', PSY, T.ab, ''), grp('ba', PSY, T.ba, ''), grp('narr', NAR, T.narr, 'n'));
      X.dlg('관계 유형·감정선 고치기 · ' + nameOf(T.a) + ' ↔ ' + nameOf(T.b), bd, [
        ['고민됨 · 회의하기', function () {
          var pr = function (l) { return (l || []).map(function (x) { return x.t; }).join(', ') || '미정'; };
          var ai = '문구 ' + (T.label || '-') + ' / 사회적 ' + pr(T.social) + ' / 심리 ' + nameOf(T.a) + '→' + nameOf(T.b) + ' ' + pr(T.ab) + ' / ' + nameOf(T.b) + '→' + nameOf(T.a) + ' ' + pr(T.ba) + ' / 서사적 ' + pr(T.narr);
          var dr = '문구 ' + lab.value + ' / 사회적 ' + (sel.social.join(', ') || '미정') + ' / 심리 ' + nameOf(T.a) + '→' + nameOf(T.b) + ' ' + (sel.ab.join(', ') || '미정') + ' / ' + nameOf(T.b) + '→' + nameOf(T.a) + ' ' + (sel.ba.join(', ') || '미정') + ' / 서사적 ' + (sel.narr.join(', ') || '미정');
          meetDraft(C(a) || C(b), nameOf(T.a) + '↔' + nameOf(T.b) + ' 관계 유형·감정선 회의', ai, dr !== ai ? dr : '');
        }],
        ['저장 (작가 확정)', function () {
          var mk = function (n) { return (sel[n].length ? sel[n] : ['미정']).map(function (t) { var o0 = (T[n] || []).filter(function (x) { return x.t.replace(/ \?$/, '') === t; })[0]; return { t: t, ev: (o0 && o0.ev) || [], dir: o0 && o0.dir }; }); };
          var old = R.types[key];
          R.types[key] = { st: 'new', a: T.a, b: T.b, label: lab.value.trim(), social: mk('social'), ab: mk('ab'), ba: mk('ba'), narr: mk('narr'), ph: T.ph || {}, ts: Date.now(), hist: ((old && old.hist) || []).concat([{ ts: Date.now(), from: old ? { label: old.label, social: old.social, ab: old.ab, ba: old.ba, narr: old.narr } : 'AI 분류' }]).slice(-30) };
          save(); X.toast('작가 확정으로 저장했습니다 · 저장소 문서는 Claude가 이어서 고칩니다'); redraw();
        }, 1],
        R.types[key] ? ['AI 분류로 되돌리기', function () { setTimeout(function () { X.ok('작가 수정을 지우고 AI 분류로 되돌릴까요?', function () { delete R.types[key]; save(); redraw(); }, '되돌리기'); }, 0); }] : null,
        ['취소']].filter(Boolean));
    }
    function epsBox(S, Cc) {
      var out = h('div'), seen = {};
      var add = function (title, list) { list = list.filter(Boolean); if (!list.length) return; out.append(h('div', { style: 'font-weight:800;font-size:12px;margin:8px 0 3px;color:var(--ink2)', text: title }), list); };
      var evRow = function (e) { var k2 = (e.ep || '') + e.t; if (seen[k2]) return null; seen[k2] = 1; return h('div', { cls: 'ch-e' }, X.epRef(e.ep) ? X.epLink(String(e.ep)) : h('b', { text: e.ep || '' }), ' ', e.t || ''); };
      var a = relOf(S, Cc), b = relOf(Cc, S);
      add('함께 겪은 사건', ((a || {}).events || []).concat((b || {}).events || []).map(evRow));
      add('전환점', ((a || {}).turning_points || []).concat((b || {}).turning_points || []).map(ent));
      var ln = function (who, other) { var c = C(who); if (!c) return []; var on = nameOf(other), nm = [on, on.slice(1)].concat((C(other) || {}).aliases || []).filter(function (x) { return x && x.length >= 2; }); return (c.lines || []).filter(function (l) { var t = (l.q || '') + ' ' + (l.note || ''); return nm.some(function (n) { return t.indexOf(n) >= 0; }); }).slice(0, 4).map(function (l) { return h('div', { cls: 'ch-e' }, h('b', { text: nameOf(who) + ' ' }), '「' + (l.q || '') + '」 ', X.epRef(l.ep) ? X.epLink(String(l.ep)) : (l.ep || ''), l.note ? h('div', { cls: 'sx-muted', style: 'font-size:11.5px', text: l.note }) : null); }); };
      add('대사', ln(S, Cc).concat(ln(Cc, S)));
      add('성장 방향 (다음 전개 · 최종부)', ['s2', 'final'].reduce(function (s, p) { return s.concat(((a || {}).phases || {})[p] || [], ((b || {}).phases || {})[p] || []); }, []).map(ent));
      var oc = Cc === hid() ? heroOf(S) : S === hid() ? heroOf(Cc) : null;
      var cands = ((oc || {}).orig_eps || []).map(function (e) { return { t: e.why, ev: [e.ep], k: e.k }; });
      [S, Cc].forEach(function (w) { var L = LIGHT[w], other = nameOf(w === S ? Cc : S); if (L) (L.ep_candidates || []).forEach(function (e) { var t = (e.what || e.t || '') + (e.why ? ' — ' + e.why : ''); if (t.indexOf(other) >= 0 || t.indexOf(other.slice(1)) >= 0) cands.push({ t: t, ev: [e.ep], k: 'prop' }); }); });
      add('에피소드 후보', cands.slice(0, 6).map(ent));
      if (!out.childNodes.length) out.append(h('div', { cls: 'sx-muted', text: '연결된 회차·대사 기록이 아직 없습니다.' }));
      return out;
    }
    function drawPanel() {
      var S = rmSel && rmSel !== rmCenter ? rmSel : null, Cc = rmCenter;
      if (!S) {
        var c = C(Cc), L = LIGHT[Cc], rk = rankOf(Cc), ns = people().filter(function (k) { return k !== Cc && linked(k, Cc); });
        put(right, h('h4', { text: nameOf(Cc) + (rk ? (rk.tier === 1 ? ' · 주요 인물' : rk.tier === 2 ? ' · 조연' : ' · 단역') : '') }),
          h('div', { cls: 'sx-note', style: 'margin:4px 0 8px', text: (c && c.one_line) || (L && L.why) || '아직 분석 전인 인물입니다.' }),
          rk ? h('div', { cls: 'rm-sec' }, h('div', { cls: 'hd', text: '주요 인물로 본 이유 (AI 초기 판단)' }), h('div', { cls: 'rm-row' }, h('div', { cls: 'ch-e', text: rk.why || '' }), evs(rk.ev),
            h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;margin-top:6px' }, CRIT.map(function (n, i) { var v = (rk.s || [])[i] || 0; return h('span', { cls: 'rm-c u', title: '0~3 · 등장 횟수만으로 정하지 않음', text: n + ' ' + '●●●'.slice(0, v) + '○○○'.slice(0, 3 - v) }); })))) : null,
          h('div', { cls: 'rm-sec' }, h('div', { cls: 'hd', text: '관계 ' + ns.length + ' · 누르면 두 사람의 양방향 영향' }), h('div', { style: 'max-height:300px;overflow:auto' }, ns.map(function (k) { return h('button', { cls: 'rm-it', onclick: function () { choose(k); } }, h('b', { text: nameOf(k) }), h('small', { text: shortLab(k, Cc) }), h('i', { text: '›' })); }))),
          h('div', { cls: 'rm-acts' }, C(Cc) ? h('button', { cls: 'sx-btn sm', text: '인물 상세 보기', onclick: function () { cid = Cc; mode = 'one'; ctab = 'rel'; draw(); } }) : LIGHT[Cc] ? h('button', { cls: 'sx-btn sm', text: '간단 분석 보기', onclick: function () { lightDlg(LIGHT[Cc]); } }) : null,
            hid() && Cc !== hid() ? h('button', { cls: 'sx-btn sm gh', text: HERO + ' 중심으로 돌아가기', onclick: function () { setCenter(hid()); } }) : null),
          h('div', { cls: 'rm-st' }, h('i', { style: 'background:' + (c ? '#3d9a6a' : L ? '#c9a23e' : '#aaa') }), c ? '기존 분석 데이터 연결 · 연결됨' : L ? '간단 분석만 연결' : '분석 자료 없음'));
        return;
      }
      var T = typesOf(S, Cc), key = pk(S, Cc), sa = stanceOf(T, S), sb = stanceOf(T, Cc), fwd = infl(S, Cc), back = infl(Cc, S);
      var RL = ['심리적 영향', '관계 속 역할', '행동과 가치관의 변화'];
      var sec = function (from, to, rows, col) {
        return h('div', { cls: 'rm-sec' }, h('div', { cls: 'hd' }, h('b', { style: 'background:' + col }), nameOf(from) + '이(가) ' + nameOf(to) + '에게 미치는 영향'),
          RL.map(function (lb, i) { return noteRow(key, from + '>' + to + ':' + i, lb + (i === 2 ? ' · ' + PHL[phase] : ''), rows[i]); }));
      };
      var a1 = relOf(S, Cc), b1 = relOf(Cc, S), unres = ((a1 || {}).unresolved || []).concat((b1 || {}).unresolved || []);
      var oc = Cc === hid() ? heroOf(S) : S === hid() ? heroOf(Cc) : null; if (oc) unres = unres.concat((oc.from_hero || {}).final_change || []);
      var dataOk = a1 || b1 || oc, lightOk = lightRel(S, Cc) || lightRel(Cc, S);
      put(right,
        h('div', { style: 'display:flex;align-items:center;gap:6px;justify-content:space-between' }, h('h4', { text: nameOf(Cc) + ' ↔ ' + nameOf(S) }), h('button', { cls: 'sx-btn sm gh', title: '선택 해제', text: '✕', onclick: function () { rmSel = null; redraw(); } })),
        h('div', { style: 'margin:5px 0 2px;font-size:13px;font-weight:700;color:var(--acc)', text: T.label || '관계 문구 미정' }),
        h('div', { cls: 'rm-ty', style: 'cursor:pointer', title: '누르면 관계 유형·감정선을 고칩니다', onclick: function () { typeEdit(S, Cc); } },
          h('span', { text: '사회적' }), h('div', null, chips(T.social, 's')),
          h('span', { text: '심리 →' }), h('div', null, h('small', { cls: 'sx-muted', text: nameOf(S) + '→' + nameOf(Cc) + ' ' }), chips(sa)),
          h('span', { text: '심리 ←' }), h('div', null, h('small', { cls: 'sx-muted', text: nameOf(Cc) + '→' + nameOf(S) + ' ' }), chips(sb)),
          h('span', { text: '서사적' }), h('div', null, chips((T.narr || []).map(function (x) { var d = x.dir; if (d && T.a !== S) d = d === 'ab' ? 'ba' : d === 'ba' ? 'ab' : d; return Object.assign({}, x, { dir: d }); }), 'n'))),
        h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11.5px;color:var(--mut)' }, T.by === 'me' ? h('span', { cls: 'rm-c me', text: '작가 확정 · ' + X.when(T.ts) }) : T.by === 'ai' ? h('span', { text: 'AI 초기 분류 · 점선 = 근거 부족 또는 AI 해석만' }) : h('span', { text: 'AI 분류 전 · 분석 초안의 감정 낱말만 옮김' }),
          h('button', { cls: 'sx-btn sm', text: '✎ 관계 유형·감정선 고치기', onclick: function () { typeEdit(S, Cc); } }),
          h('button', { cls: 'sx-btn sm gh', text: '고민됨 · 회의하기', onclick: function () { var pr = function (l) { return (l || []).map(function (x) { return x.t; }).join(', ') || '미정'; }; meetDraft(C(S) || C(Cc), nameOf(S) + '↔' + nameOf(Cc) + ' 관계 유형·감정선 회의', '문구 ' + (T.label || '-') + ' / 사회적 ' + pr(T.social) + ' / 심리 ' + nameOf(S) + '→' + nameOf(Cc) + ' ' + pr(sa) + ' / ' + nameOf(Cc) + '→' + nameOf(S) + ' ' + pr(sb) + ' / 서사적 ' + pr(T.narr), ''); } })),
        sec(S, Cc, fwd, PUR), sec(Cc, S, back, GOLD),
        h('details', null, h('summary', { text: '관련 회차·대사 보기 ›' }), h('div', null, epsBox(S, Cc))),
        h('details', null, h('summary', { text: '미해결 갈등 / 향후 변화' }), h('div', null, unres.length ? unres.map(ent) : h('div', { cls: 'sx-muted', text: '기록 없음 (미정)' }))),
        h('div', { cls: 'rm-acts' },
          h('button', { cls: 'sx-btn sm', text: nameOf(S) + ' 중심으로 보기', onclick: function () { setCenter(S); } }),
          h('button', { cls: 'sx-btn sm gh', text: R.pin.indexOf(S) >= 0 ? '고정 풀기' : '📌 고정', title: '고정하면 AI 분류와 관계없이 늘 지도에 보입니다', onclick: function () { toggle('pin', S, R.pin.indexOf(S) < 0); redraw(); } }),
          h('button', { cls: 'sx-btn sm gh', text: '숨기기', onclick: function () { hide(S); } }),
          C(S) ? h('button', { cls: 'sx-btn sm gh', text: '인물 상세', onclick: function () { cid = S; mode = 'one'; ctab = 'rel'; draw(); } }) : null,
          C(S) || C(Cc) ? h('button', { cls: 'sx-btn sm gh', text: '이 관계로 회의', onclick: function () { meet(C(S) || C(Cc), nameOf(S) + '↔' + nameOf(Cc) + ' 관계의 앞으로의 변화 검토'); } }) : null),
        h('div', { cls: 'rm-st' }, h('i', { style: 'background:' + (dataOk ? '#3d9a6a' : lightOk ? '#c9a23e' : '#aaa') }), dataOk ? '기존 분석 데이터 연결 · 연결됨' : lightOk ? '간단 분석만 연결 · 심층 분석 전' : 'AI 분류만 있음 · 분석 자료 연결 없음'));
      pick(right, S, '관계 ' + nameOf(Cc));
    }

    /* ---- 아래: 관계 변화 타임라인 ---- */
    function drawTl() {
      var S = rmSel && rmSel !== rmCenter ? rmSel : null, txt = {};
      if (S) {
        var T = typesOf(S, rmCenter), a = relOf(S, rmCenter), b = relOf(rmCenter, S);
        PH.forEach(function (p) { var e = ((a || {}).phases || {})[p[0]] || ((b || {}).phases || {})[p[0]] || []; txt[p[0]] = (T.ph || {})[p[0]] || (e[0] ? tx(e[0]) : ''); });
      } else {
        var c = C(rmCenter) || {}, d = c.deep || {}, ar = c.arc || {}, f1 = function (l) { l = Array.isArray(l) ? l : l ? [l] : []; return l[0] ? tx(l[0]) : ''; };
        txt = { past: f1(d.wound), s1: f1(d.change_so_far), s2: f1(ar.conflicts_ahead), final: f1(ar.endpoint) };
      }
      tl.replaceChildren(h('div', { cls: 'hd' }, h('span', { text: '관계 변화 타임라인' }), h('small', { cls: 'sx-muted', style: 'font-weight:400', text: S ? nameOf(S) + ' ↔ ' + nameOf(rmCenter) + ' · 시점을 누르면 오른쪽 「행동과 가치관의 변화」가 그 시점으로 바뀝니다' : nameOf(rmCenter) + '의 흐름 (상처 → 지금까지의 변화 → 앞으로의 갈등 → 도달점)' })),
        h('div', { cls: 'rm-tlr' }, PH.map(function (p) { var t = txt[p[0]] || '—'; return h('button', { cls: 'rm-tp' + (p[0] === phase ? ' on' : ''), title: t, onclick: function () { phase = p[0]; phS.value = phase; redraw(); } }, h('i'), h('b', { text: PHL[p[0]] }), h('span', { text: t.length > 60 ? t.slice(0, 60) + '…' : t })); })));
    }
    function redraw() { navMark(); drawSegM(); drawList(); drawGraph(); drawPanel(); drawTl(); }
    body.append(root2); redraw();
  }

  /* ---------- 감정 변화 타임라인 (메인 줄거리와 나란히) ---------- */
  function vTl() {
    var lanes = [];
    try { var B = window.SB && window.SB.boards && window.SB.boards[window.SB.cur]; if (B && B.lanes) lanes = B.lanes.map(function (l) { return l.name || l; }); } catch (e) { }
    var main = { past: '이야기 시작 전', s1: (S1.ev || []).map(function (e) { return e[0] + ' ' + e[1]; }).join(' → ') || '—', s2: lanes.length ? '스토리 설계판: ' + lanes.join(' → ') : '스토리 설계판에서 짜는 중', final: '결말 미정' };
    var first = function (l) { l = Array.isArray(l) ? l : l ? [l] : []; return l.slice(0, 2); };
    var cell = function (list) { return h('td', null, list.length ? list.map(ent) : h('span', { cls: 'sx-muted', text: '—' })); };
    var tb = h('tbody');
    tb.append(h('tr', { style: 'background:var(--panel3)' }, h('th', { text: '메인 줄거리' }), PH.map(function (p) { return h('td', { style: 'font-weight:600', text: main[p[0]] }); })));
    ids().forEach(function (k) {
      var c = C(k), d = c.deep || {}, a = c.arc || {};
      var em = function (ph) { var s = []; (c.rel || []).forEach(function (r) { if (((r.phases || {})[ph] || []).length) (r.emotions || []).forEach(function (e) { if (s.indexOf(e) < 0) s.push(e); }); }); return s.slice(0, 5); };
      var row = { past: first(d.wound), s1: first(d.change_so_far), s2: first(a.conflicts_ahead).concat(first(a.trigger).slice(0, 1)), final: first(a.endpoint) };
      tb.append(h('tr', null, h('th', null, h('button', { cls: 'sx-btn sm gh', text: c.name, onclick: function () { cid = k; mode = 'one'; ctab = 'arc'; draw(); } }), h('div', { cls: 'sx-muted', style: 'font-size:11px', text: ARCT[a.type] || '' }), h('div', { style: 'display:flex;gap:3px;flex-wrap:wrap;margin-top:4px', title: '관계 분석에 나온 감정 낱말' }, em('s1').concat(em('s2')).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6).map(function (x) { return h('span', { cls: 'sx-chip', style: 'font-size:10.5px', text: x }); }))),
        PH.map(function (p) { return cell(row[p[0]]); })));
    });
    body.append(h('p', { cls: 'sx-note', text: '과거 = 상처 · 지금까지 = 지금까지의 변화(' + RANGE + ') · 다음 전개 = 앞으로 부딪힐 갈등과 계기 · 최종부 = 도달점. 이름 아래 칩은 관계 분석에 나온 감정 낱말입니다. 다음 전개·최종부는 대부분 AI 제안입니다.' }),
      pick(h('div', { cls: 'ch-tl' }, h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, [h('th', { text: '' })].concat(PH.map(function (p) { return h('th', { text: p[1] }); })))), tb)), hid(), '감정 변화 타임라인'));
  }

  /* ---------- 주인공 상호 영향 · 역할 겹침 ---------- */
  function vWeb() {
    var H0 = hid();
    if (!H0) { body.append(h('div', { cls: 'sx-note', text: '주인공(' + HERO + ') 분석이 아직 없습니다.' })); return; }
    var ks = ids().filter(function (k) { return k !== H0; });
    /* 상호 영향: 분석 항목 수를 막대로 보이지 않는다(관계의 강도처럼 읽히므로).
       AI 중요도 순 인물 카드 · 주인공과의 관계 문구 · 누르면 양방향 영향. 그림으로는 「관계 심리 지도」에서 */
    var rk = (RM().rank || []).map(function (x) { return x.id; });
    ks.sort(function (a, b) { var ia = rk.indexOf(a), ib = rk.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
    var info = h('div', { style: 'margin-top:10px' });
    var grid = h('div', { cls: 'ch-grid', style: 'grid-template-columns:repeat(auto-fill,minmax(190px,1fr))' });
    ks.forEach(function (k) {
      var T = typesOf(k, H0), r = rankOf(k);
      var card = h('button', { cls: 'ch-card', onclick: function () {
        grid.querySelectorAll('.ch-card').forEach(function (b) { b.style.borderColor = ''; }); card.style.borderColor = 'var(--acc)';
        var c = C(k); info.replaceChildren(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('h3', { style: 'margin:0', text: c.name + ' ↔ ' + HERO }), h('button', { cls: 'sx-btn sm', text: '관계 심리 지도에서 보기', onclick: function () { rmCenter = H0; rmSel = k; rmMode = 'focus'; mode = 'map'; draw(); } })));
        tHero(info, c); info.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } },
        h('b', { text: C(k).name }), h('span', { cls: 'sx-muted', style: 'font-size:11px', text: r ? (r.tier === 1 ? '주요 인물' : r.tier === 2 ? '조연' : '단역') + ' (AI 분류)' : '' }),
        h('p', { style: '-webkit-line-clamp:2', text: T.label || '관계 문구 미정' }));
      grid.append(card);
    });
    var wrap = h('div', null, h('p', { cls: 'sx-note', text: HERO + '와(과) 각 인물이 서로에게 미치는 영향입니다. 순서는 AI의 주요 인물 판단 순(등장 횟수 순 아님), 문구는 AI 초기 분류입니다(확정 아님). 인물을 누르면 양방향 영향이 아래에 나옵니다.' }), grid);
    // 역할 겹침 · 등장 빈도(글콘티 요약에서 이름이 나온 화수 — 실제 데이터)
    var sum = S1.sum || {}, eps = Object.keys(sum);
    var freq = ids().map(function (k) { var c = C(k), ns = [c.name].concat(c.aliases || []).filter(function (n) { return n && n.length >= 2; }); return [k, eps.filter(function (n) { return ns.some(function (x) { return sum[n].indexOf(x) >= 0; }); }).length]; }).sort(function (a, b) { return b[1] - a[1]; });
    var mx = Math.max.apply(null, freq.map(function (f) { return f[1]; }).concat([1]));
    var fb = h('div', { style: 'display:grid;grid-template-columns:90px 1fr 40px;gap:4px 8px;align-items:center;font-size:12.5px' });
    freq.forEach(function (f) { fb.append(h('span', { text: nameOf(f[0]) }), h('div', null, h('div', { cls: 'ch-bar', style: 'width:' + (f[1] / mx * 100).toFixed(1) + '%' })), h('span', { cls: 'sx-muted', text: f[1] + '화' })); });
    var tb = h('tbody');
    ids().forEach(function (k) { var r = C(k).roles || {}; tb.append(h('tr', null, h('th', { text: C(k).name }), ['party', 'conflict', 'fun', 'unique_charm', 'overlap_or_underused'].map(function (x) { return h('td', null, (r[x] || []).slice(0, 2).map(function (e) { return h('div', { style: 'margin-bottom:3px' }, kb(e.k), e.t || ''); })); }))); });
    body.append(wrap, info,
      h('div', { cls: 'sx-grid2', style: 'margin-top:14px;gap:12px' },
        h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '웹툰 ' + RANGE + ' 등장 화수 (글콘티 요약에 이름이 나온 화 · 실제 집계)' }), h('div', { cls: 'sx-bd' }, fb)),
        h('div', { cls: 'sx-card' }, h('div', { cls: 'sx-hd', text: '덜 쓰인 인물 찾기' }), h('div', { cls: 'sx-bd sx-note', text: '등장 화수가 적은데 「고유한 매력」이 뚜렷한 인물이 앞으로 더 쓸 여지가 있는 인물입니다. 아래 표의 「겹침 · 덜 쓰인 점」과 함께 보세요. 요약에 이름이 안 나온 등장은 세지 않으므로 실제보다 적을 수 있습니다.' }))),
      h('div', { cls: 'sx-card', style: 'margin-top:12px' }, h('div', { cls: 'sx-hd', text: '역할 겹침 표' }), h('div', { cls: 'sx-bd', style: 'overflow:auto' }, pick(h('table', { cls: 'sx-tbl' }, h('thead', null, h('tr', null, ['', '파티 안에서', '갈등 구조에서', '재미 담당', '고유한 매력', '겹침 · 덜 쓰인 점'].map(function (t) { return h('th', { text: t }); }))), tb), H0, '역할 겹침'))));
  }

  /* ---------- 작법 이론 · 흥행 캐릭터 ---------- */
  function vCraft() {
    var R = F.research;
    if (!R) { body.append(h('div', { cls: 'sx-note', text: '작법 이론·흥행 캐릭터 조사 자료가 아직 없습니다. Claude에게 「인물 작법 조사해서 인물분석.json 의 research 에 넣어 줘」라고 하면 채워집니다.' })); return; }
    var v = R.verification || {};
    body.append(h('div', { cls: 'ch-warn' }, h('b', { text: '출처 확인 수준: ' }), v.method || '', ' ', v.rule || '', ' ', v.interpretation_mark || ''));
    var sec = function (t, n) { return h('h3', { style: 'margin:16px 0 8px', text: t + ' ' + n }); };
    body.append(sec('작법 이론', (R.theories || []).length));
    (R.theories || []).forEach(function (t) {
      body.append(h('details', { cls: 'ch-f' }, h('summary', { cls: 'ch-fh', style: 'cursor:pointer' }, t.name, h('small', { text: String(t.source || '').slice(0, 90) })),
        h('div', { cls: 'ch-fb' }, (t.stages || []).map(function (s) { return h('div', { cls: 'ch-st' }, h('i', { text: s.name }), s.def || '', s.asks ? h('div', { cls: 'sx-muted', text: '물어볼 것: ' + s.asks }) : null); }),
          t.use_for_us ? h('div', { cls: 'ch-e' }, h('b', { text: '우리 작품에: ' }), t.use_for_us) : null, t.sources ? evs([].concat(t.sources)) : null)));
    });
    body.append(sec('흥행 캐릭터 비교', (R.characters || []).length));
    var g = h('div', { cls: 'ch-opts' });
    (R.characters || []).forEach(function (c) {
      var row = function (k, l) { var v = c[k]; if (!v || (Array.isArray(v) && !v.length)) return null; return h('div', { cls: 'ch-e' }, h('b', { text: l + ': ' }), Array.isArray(v) ? v.map(function (x) { return typeof x === 'object' ? Object.keys(x).map(function (y) { return x[y]; }).join(' — ') : x; }).join(' / ') : typeof v === 'object' ? Object.keys(v).map(function (y) { return v[y]; }).join(' — ') : v); };
      g.append(h('div', { cls: 'ch-opt' }, h('b', { text: c.name }), h('div', { cls: 'sx-muted', text: c.work || '' }), row('popularity_evidence', '인기 근거'), row('contrast', '대비'), row('charm', '매력'), row('growth', '성장'), row('payoffs', '보상 장면'), row('ability_personality', '능력과 성격'),
        row('principle_for_us', '우리 작품에'), row('unverified', '미확인'), c.sources ? evs([].concat(c.sources)) : null));
    });
    body.append(pick(g, hid(), '흥행 캐릭터 비교'));
    body.append(sec('관계 설계 사례 (캐릭터 웹)', (R.webs || []).length));
    (R.webs || []).forEach(function (w) { body.append(h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh' }, w.work, h('small', { text: w.relation || '' })), h('div', { cls: 'ch-fb' }, h('div', { cls: 'ch-e', text: w.how_it_works || '' }), h('div', { cls: 'ch-e' }, h('b', { text: '우리 작품에: ' }), w.principle_for_us || ''), evs([].concat(w.sources || []))))); });
    body.append(sec('각성·보상 장면 사례', (R.awakenings || []).length));
    (R.awakenings || []).forEach(function (w) { body.append(h('div', { cls: 'ch-f' }, h('div', { cls: 'ch-fh' }, w.work + ' · ' + (w.character || ''), h('small', { text: w.ep || '' })), h('div', { cls: 'ch-fb' }, h('div', { cls: 'ch-e', text: '쌓기: ' + (w.setup || '') }), h('div', { cls: 'ch-e', text: '터뜨리기: ' + (w.payoff || '') }), h('div', { cls: 'ch-e' }, h('b', { text: '우리 작품에: ' }), w.principle_for_us || ''), evs([].concat(w.sources || []))))); });
  }

  X.register('char', {
    mount: function (el) { build(el); },
    show: function (o) {
      o = o || {};
      Promise.all([load(), X.store.get('chars')]).then(function (r) {
        D = r[1];
        if (o.name) { var k = findId(o.name); if (k && C(k)) { cid = k; mode = 'one'; ctab = o.tab || 'deep'; } }
        if (o.id && C(o.id)) { cid = o.id; mode = 'one'; ctab = o.tab || 'deep'; }
        if (o.mode && !o.id) { mode = o.mode; if (o.mode === 'map') { rmCenter = o.center || rmCenter; rmSel = o.sel || null; } }
        draw();
      });
      if (!F) draw();
    }
  });
})();
