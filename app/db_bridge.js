/* 웹툰 작가실 홈페이지 — Claude 비공개 저장소 연결
 * 화면 코드가 보내는 /api/* 요청을 이 페이지 안에서 받아
 * Claude 아티팩트 저장소(db)에 읽고 쓴다. 홈페이지 본체 코드는 고치지 않는다.
 *  - kv/<이름>        : memos·hl·dochl·edits·plan·seen·draw·note-me·board·uploads 를 JSON 글자로 보관
 *  - kv/<이름>~<번호> : 글자가 길면 나눠 담는 조각
 *  - up/<id>          : 올린 자료 본문 / hist/<이름>@<시각> : 저장할 때마다 남기는 이전 판(이름마다 최근 30개)
 *  - talk/<id>        : 「AI 회의」 탭의 글 하나 = 문서 하나 (작가 글, Claude·ChatGPT·Codex 답). 서로 덮어쓰지 않게 따로 둔다
 * 저장소에 닿지 못하면 요청을 실패시켜(네트워크 오류와 같게), 본체가 원래대로
 * "서버에 저장하지 못했습니다 … 이 컴퓨터에는 남아 있습니다"로 알리고 이 기기에 남긴다.
 */
(function () {
  if (window.__wtDbBridge) return;
  window.__wtDbBridge = true;
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  var CH = 60000;          // 조각 하나의 글자 수 (한글 3바이트 기준 180KB, 문서 상한 256KB 안)
  var KEEP = 30;           // 이름마다 남길 이전 판 수
  var NAME = '작가';
  var KV = { '/api/memos': 'memos', '/api/hl': 'hl', '/api/dochl': 'dochl', '/api/edits': 'edits',
             '/api/plan': 'plan', '/api/seen': 'seen', '/api/draw': 'draw', '/api/note': 'note-me',
             '/api/board': 'board',
             // 설계판 캔버스·회차 상태·캐릭터·비교 / 콘티 분석 / 성과 데이터 / 과거 자료 상태 / 캐릭터 작업
             '/api/studio': 'studio', '/api/conti': 'conti', '/api/perf': 'perf', '/api/refs': 'refs', '/api/chars': 'chars', '/api/cmp': 'cmp', '/api/aiops': 'aiops', '/api/asks': 'asks', '/api/stc': 'stc', '/api/craft': 'craft', '/api/manu': 'manu', '/api/replies': 'replies', '/api/setnote': 'setnote', '/api/ideas': 'ideas', '/api/epgrid': 'epgrid', '/api/vreader': 'vreader', '/api/bigsend': 'bigsend', '/api/bigsent': 'bigsent', '/api/structchk': 'structchk', '/api/knownote': 'knownote',
             // 원고 보기 「다 됐어 → GitHub」 요청 (작가의 Claude Code 세션이 처리)
             '/api/ghup': 'ghup' };
  var NO_HIST = { seen: 1, draw: 1, ghup: 1 };
  var LOCAL = { memos: 'wt_memos', hl: 'wt_novel_hl', dochl: 'wt_doc_hl', edits: 'wt_doc_edits', plan: 'wt_plan', board: 'wt_board' };
  var dbp = null;

  function getDb() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve) {
      var t0 = Date.now();
      (function wait() {
        if (window.claude && typeof window.claude.use === 'function') {
          var done = false;
          var timer = setTimeout(function () { if (!done) { done = true; resolve(null); } }, 60000);
          window.claude.use('db').then(function (db) { if (!done) { done = true; clearTimeout(timer); resolve(db); } },
                                       function () { if (!done) { done = true; clearTimeout(timer); resolve(null); } });
        } else if (Date.now() - t0 < 10000) setTimeout(wait, 100);
        else resolve(null);
      })();
    });
    dbp.then(function (db) { if (!db) dbp = null; });   // 실패하면 다음 요청 때 다시 시도
    return dbp;
  }

  // 같은 문서에는 한 번에 하나씩 쓴다
  var chains = {};
  function serial(key, fn) {
    var p = (chains[key] || Promise.resolve()).then(fn, fn);
    chains[key] = p.catch(function () {});
    return p;
  }
  function retry(fn) {
    return fn().catch(function (e) {
      if (e && e.code === 'unavailable') return new Promise(function (r) { setTimeout(r, 400 + Math.random() * 800); }).then(fn);
      throw e;
    });
  }

  function putBlob(db, path, str, extra) {
    var n = Math.max(1, Math.ceil(str.length / CH));
    var head = { n: n, len: str.length, ts: Date.now(), who: NAME };
    for (var k in (extra || {})) head[k] = extra[k];
    var chain = Promise.resolve();
    if (n === 1) { head.s = str; }
    else {
      for (var i = 0; i < n; i++) (function (i) {
        chain = chain.then(function () { return retry(function () { return db.doc(path + '~' + i).set({ s: str.slice(i * CH, (i + 1) * CH) }); }); });
      })(i);
    }
    return chain.then(function () { return retry(function () { return db.doc(path).set(head); }); });
  }
  function getBlob(db, path) {
    return retry(function () { return db.doc(path).get(); }).then(function (snap) {
      if (!snap.exists) return null;
      var d = snap.data();
      if (!d.n || d.n <= 1) return typeof d.s === 'string' ? d.s : null;
      var ps = [];
      for (var i = 0; i < d.n; i++) ps.push(retry(function (i) { return function () { return db.doc(path + '~' + i).get(); }; }(i)));
      return Promise.all(ps).then(function (snaps) {
        var out = '';
        for (var j = 0; j < snaps.length; j++) { if (!snaps[j].exists) return null; out += snaps[j].data().s || ''; }
        return out;
      });
    });
  }
  function delBlob(db, path) {
    return retry(function () { return db.doc(path).get(); }).then(function (snap) {
      var n = snap.exists ? (snap.data().n || 1) : 1, chain = Promise.resolve();
      for (var i = 0; i < n && n > 1; i++) (function (i) { chain = chain.then(function () { return db.doc(path + '~' + i).delete(); }); })(i);
      return chain.then(function () { return db.doc(path).delete(); });
    });
  }
  function keepHistory(db, name, str) {
    if (NO_HIST[name]) return Promise.resolve();
    var ts = Date.now(), idxPath = 'histidx/' + name;
    return putBlob(db, 'hist/' + name + '@' + ts, str, { name: name }).then(function () {
      return retry(function () { return db.doc(idxPath).get(); });
    }).then(function (snap) {
      var list = (snap.exists && Array.isArray(snap.data().list)) ? snap.data().list.slice() : [];
      list.push(ts);
      var drop = list.length > KEEP ? list.splice(0, list.length - KEEP) : [];
      return retry(function () { return db.doc(idxPath).set({ list: list }); }).then(function () {
        var c = Promise.resolve();
        drop.forEach(function (t) { c = c.then(function () { return delBlob(db, 'hist/' + name + '@' + t); }); });
        return c;
      });
    });
  }
  function saveKv(db, name, str) {
    return serial('kv/' + name, function () {
      return putBlob(db, 'kv/' + name, str).then(function () { return keepHistory(db, name, str); });
    });
  }
  function loadKv(db, name) { return getBlob(db, 'kv/' + name); }

  function res(obj, status) {
    return new Response(typeof obj === 'string' ? obj : JSON.stringify(obj),
      { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }
  function bodyText(body) {
    if (body == null) return Promise.resolve('');
    if (typeof body === 'string') return Promise.resolve(body);
    try { return new Response(body).text(); } catch (e) { return Promise.resolve(String(body)); }
  }
  function parseDict(s) {
    var d = JSON.parse(s || '{}');
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('dict expected');
    return d;
  }
  function storageFail(code) { var e = new TypeError('저장소 연결 실패: ' + code); e.__bridge = true; return e; }
  function ym(ms) { var d = new Date(ms + 9 * 3600000); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); }

  function handle(u, method, body) {
    var path = u.pathname;
    try { path = decodeURIComponent(path); } catch (e) {}
    if (path === '/api/ping') return Promise.resolve(res({ ok: true }));
    if (path === '/api/me') return Promise.resolve(res({ name: NAME, owner: true }));
    if (path === '/api/presence') return Promise.resolve(res(method === 'POST' ? { ok: true } : { now: Date.now(), last: {}, users: [NAME] }));
    if (path === '/api/visits') { var m = ym(Date.now()); return Promise.resolve(res({ month: m, months: [m], data: {}, users: [NAME], now: Date.now() })); }
    if (path === '/api/notes') return Promise.resolve(res({}));   // 혼자 쓰는 홈페이지: 남의 공유 메모장 없음
    return getDb().then(function (db) {
      if (!db) throw storageFail('unavailable');
      if (path === '/api/uploads') return loadKv(db, 'uploads').then(function (s) { return res(s || '{}'); });
      if (path === '/api/upload') {
        var id = u.searchParams.get('id') || '';
        return loadKv(db, 'uploads').then(function (s) {
          var idx = {}; try { idx = JSON.parse(s || '{}') || {}; } catch (e) {}
          if (method === 'GET') {
            if (!id || !idx[id]) return res({ error: 'no such file' }, 404);
            return getBlob(db, 'up/' + id).then(function (v) { return res(v || '{}'); });
          }
          if (method === 'POST') return bodyText(body).then(function (t) {
            var d; try { d = parseDict(t); } catch (e) { return res({ error: 'dict expected' }, 400); }
            var name = String(d.name || '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120), text = String(d.text || '');
            if (!name || !text) return res({ error: 'name/text' }, 400);
            if (text.length > 3000000) return res({ error: 'too big(3MB)' }, 413);
            var nid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            var rec = { name: name, who: NAME, ts: Date.now(), text: text };
            return putBlob(db, 'up/' + nid, JSON.stringify(rec)).then(function () {
              idx[nid] = { name: name, who: NAME, ts: rec.ts, size: text.length };
              return saveKv(db, 'uploads', JSON.stringify(idx));
            }).then(function () { return res({ ok: true, id: nid }); });
          });
          if (method === 'DELETE') {
            if (!id || !idx[id]) return res({ error: 'no such file' }, 404);
            return delBlob(db, 'up/' + id).then(function () {
              delete idx[id];
              return saveKv(db, 'uploads', JSON.stringify(idx));
            }).then(function () { return res({ ok: true }); });
          }
          return res({ error: 'method' }, 405);
        });
      }
      if (path === '/api/talk') {
        // GET: 글 전체 {id: 글} / POST {id, ...}: 그 글 하나만 쓴다(고치기·지운 표시 포함)
        if (method === 'GET') return retry(function () { return db.collection('talk').get(); }).then(function (q) {
          var o = {};
          (q.docs || []).forEach(function (d) { var v = d.data() || {}; var id = v.id || d.id; if (id) o[id] = v; });
          return res(o);
        });
        if (method === 'POST') return bodyText(body).then(function (t) {
          var d; try { d = parseDict(t); } catch (e) { return res({ error: 'dict expected' }, 400); }
          var id = String(d.id || '');
          if (!/^[A-Za-z0-9_-]{4,80}$/.test(id)) return res({ error: 'id' }, 400);
          if (String(d.text || '').length > 200000) return res({ error: 'too long' }, 413);
          return retry(function () { return db.doc('talk/' + id).set(d); }).then(function () { return res({ ok: true }); });
        });
        return res({ error: 'method' }, 405);
      }
      var name = KV[path] || (/^\/api\/cv-[a-z0-9]{6,40}$/.test(path) ? path.slice(5) : null);   // 콘티 판 본문(cv-<id>)은 판마다 따로
      if (!name) return res({ error: 'no such api' }, 404);
      if (method === 'GET' || method === 'HEAD') return loadKv(db, name).then(function (s) {
        // 저장소에 아직 아무것도 없으면, 예전에 이 기기에만 남겨 둔 것을 그대로 돌려준다(빈 것으로 덮어 지우지 않게).
        // 다음에 고치거나 저장하면 그 내용이 저장소로 올라간다.
        if (s == null && LOCAL[name]) { try { var l = localStorage.getItem(LOCAL[name]); if (l && l !== 'null') return res(l); } catch (e) {} }
        return res(s || '{}');
      });
      if (method === 'POST') return bodyText(body).then(function (t) {
        var d; try { d = parseDict(t); } catch (e) { return res({ error: 'dict expected' }, 400); }
        return saveKv(db, name, t || '{}').then(function () { return res({ ok: true }); });
      });
      return res({ error: 'method' }, 405);
    }).catch(function (e) {
      try { console.warn('[저장소]', e && (e.code || e.message) || e); } catch (x) {}
      if (e && e.code === 'quota_exceeded') { try { alert('저장 공간이 가득 찼습니다. 오래된 올린 자료를 지우거나 Claude에게 정리를 부탁해 주세요.'); } catch (x) {} }
      throw (e && e.__bridge) ? e : storageFail(e && e.code || 'error');
    });
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var u;
    try { u = new URL(url, location.href); } catch (e) { return realFetch(input, init); }
    if (u.origin !== location.origin || u.pathname.indexOf('/api/') !== 0) return realFetch(input, init);
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    return handle(u, method, init && init.body);
  };
})();

/* 알림·확인·입력 창
 * Claude 비공개 페이지 안에서는 브라우저의 alert·confirm·prompt 창이 막혀 아무 일도 일어나지 않는다
 * (지우기 확인이 늘 「아니오」가 되어 지워지지 않는 등). 같은 이름의 함수를 페이지 안 작은 창으로 바꾼다.
 * confirm·prompt 는 답을 그 자리에서 돌려줘야 하므로: 처음에는 창만 띄우고 「아니오」로 돌려준 뒤,
 * 작가가 답하면 방금 누른 단추(또는 바꾼 칸·누른 키)를 한 번 더 눌러 그때 그 답을 돌려준다.
 * 막히지 않은 곳(파일을 직접 연 경우)에서는 원래 창을 그대로 쓴다. */
(function () {
  if (window.__wtDlg) return;
  window.__wtDlg = true;
  var realAlert = window.alert, realConfirm = window.confirm, realPrompt = window.prompt;
  var blocked = null;     // 원래 창이 막혔는지: 처음 쓸 때 한 번 알아본다
  function isBlocked() {
    if (blocked !== null) return blocked;
    try { blocked = window.self !== window.top; } catch (e) { blocked = true; }
    return blocked;
  }
  var last = null;        // 작가가 마지막으로 한 조작 {kind, el, onclick, key...}
  var answers = {};       // 다시 누를 때 돌려줄 답: '문구' → 값
  var replaying = false, asked = false;
  function inBox(t) { return t && t.closest && t.closest('#wtDlg'); }
  function remember(e) {
    if (!e.isTrusted || replaying || inBox(e.target)) return;
    var el = e.target;
    if (e.type === 'click') { var b = el.closest ? el.closest('[onclick],button,a,label,input,summary') : null; if (b) el = b; }
    last = { type: e.type, el: el, onclick: el.getAttribute && el.getAttribute('onclick'), id: el.id,
             key: e.key, code: e.code, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey };
    answers = {};
  }
  ['click', 'change', 'keydown'].forEach(function (t) { document.addEventListener(t, remember, true); });
  function findAgain(l) {
    if (l.el && l.el.isConnected) return l.el;
    if (l.id) { var a = document.getElementById(l.id); if (a) return a; }
    if (l.onclick) { var all = document.querySelectorAll('[onclick]'); for (var i = 0; i < all.length; i++) if (all[i].getAttribute('onclick') === l.onclick) return all[i]; }
    return null;
  }
  function replay() {
    var l = last; if (!l) return;
    var el = findAgain(l); if (!el) return;
    replaying = true; asked = false;
    try {
      if (l.type === 'click') el.click();
      else if (l.type === 'change') el.dispatchEvent(new Event('change', { bubbles: true }));
      else el.dispatchEvent(new KeyboardEvent('keydown', { key: l.key, code: l.code, ctrlKey: l.ctrlKey, metaKey: l.metaKey, shiftKey: l.shiftKey, altKey: l.altKey, bubbles: true, cancelable: true }));
    } catch (e) { console.error(e); }
    replaying = false;
    if (!asked) answers = {};   // 더 묻는 것이 없으면 답을 비운다
  }
  var CSS = '#wtDlg{position:fixed;inset:0;background:rgba(20,30,40,.35);z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;font-family:inherit}'
    + '#wtDlg .bx{background:#fff;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.3);max-width:min(520px,92vw);width:100%;padding:16px 18px;box-sizing:border-box}'
    + '#wtDlg .ms{white-space:pre-wrap;word-break:break-word;font-size:15px;line-height:1.6;max-height:50vh;overflow:auto}'
    + '#wtDlg input{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:6px 8px;margin-top:10px}'
    + '#wtDlg .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}'
    + '#wtDlg button{font:inherit;font-size:15px;padding:6px 16px;border-radius:6px;border:1px solid #9aa7b5;background:#f7f9fb;cursor:pointer}'
    + '#wtDlg button.ok{background:#25405f;color:#fff;border-color:#25405f}';
  function box(msg, mode, def, done) {
    var old = document.getElementById('wtDlg'); if (old) old.remove();
    if (!document.getElementById('wtDlgCss')) { var s = document.createElement('style'); s.id = 'wtDlgCss'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
    var d = document.createElement('div'); d.id = 'wtDlg';
    d.innerHTML = '<div class="bx" role="dialog" aria-modal="true"><div class="ms"></div>' + (mode === 'prompt' ? '<input type="text">' : '')
      + '<div class="bt">' + (mode === 'alert' ? '' : '<button class="no">취소</button>') + '<button class="ok">확인</button></div></div>';
    d.querySelector('.ms').textContent = String(msg == null ? '' : msg);
    var inp = d.querySelector('input'); if (inp) inp.value = def == null ? '' : String(def);
    function close(v) { d.remove(); document.removeEventListener('keydown', key, true); done && done(v); }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(null); }
      else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); close(inp ? inp.value : true); }
    }
    d.querySelector('.ok').onclick = function () { close(inp ? inp.value : true); };
    var no = d.querySelector('.no'); if (no) no.onclick = function () { close(null); };
    d.addEventListener('click', function (e) { if (e.target === d && mode !== 'alert') close(null); });
    document.addEventListener('keydown', key, true);
    (document.body || document.documentElement).appendChild(d);
    setTimeout(function () { (inp || d.querySelector('.ok')).focus(); if (inp) inp.select(); }, 0);
  }
  function ask(mode, msg, def) {
    var k = mode + '\u0001' + msg;
    if (Object.prototype.hasOwnProperty.call(answers, k)) return answers[k];
    asked = true;
    var snap = last;
    box(msg, mode, def, function (v) {
      if (v === null) { answers = {}; return; }
      if (!snap) return;
      answers[k] = mode === 'confirm' ? true : String(v);
      last = snap; replay();
    });
    return mode === 'confirm' ? false : null;
  }
  window.alert = function (msg) { if (!isBlocked()) return realAlert.call(window, msg); box(msg, 'alert'); };
  window.confirm = function (msg) { if (!isBlocked()) return realConfirm.call(window, msg); return ask('confirm', String(msg == null ? '' : msg)); };
  window.prompt = function (msg, def) { if (!isBlocked()) return realPrompt.call(window, msg, def); return ask('prompt', String(msg == null ? '' : msg), def); };
})();
