/* 회의 요청 화면 — <section id="studio-meeting">에 연결한다.
   외부 AI 회의 연동(깊은 회의)을 쓰는 경우에만 켠다: window.WORK.deep === true */
(async function mountMeeting() {
  const W = window.WORK || {};
  if (W.deep !== true) return;
  const root = document.querySelector('#studio-meeting');
  if (!root) return;

  function add(parent, tag, label) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    parent.append(node);
    return node;
  }

  add(root, 'h2', '공동 작가실');
  const form = add(root, 'form');
  const field = add(form, 'label', '회의 주제');
  const topic = add(field, 'textarea');
  topic.rows = 4;
  topic.maxLength = 4000;
  topic.required = true;
  topic.style.cssText = 'display:block;width:100%;box-sizing:border-box;font:inherit;margin:6px 0 12px';
  const send = add(form, 'button', '회의 요청');
  send.disabled = true;
  const status = add(root, 'p', '비공개 회의 연결 중');
  status.setAttribute('role', 'status');
  const list = add(root, 'div');
  let db;

  try {
    db = await window.claude?.use?.('db');
    if (!db) throw new Error('db');
  } catch {
    status.textContent = 'Claude 비공개 저장소에 연결할 수 없습니다.';
    return;
  }

  const requests = db.collection('studioMeetingRequests');
  const meetings = new Map();
  const providers = ['ChatGPT', 'Claude', 'Codex'];
  let connected = false;
  let saving = false;

  function showEntries(card) {
    card.unsubscribe = db.collection('studioMeetingRequests/' + card.id + '/results')
      .orderBy('postedAt', 'asc').onSnapshot(snapshot => {
        const entries = snapshot.docs.map(doc => doc.data());
        card.participants.textContent = providers.map(provider => {
          const replies = entries.filter(entry => entry.provider === provider && entry.kind !== 'blocked');
          const blocked = entries.some(entry => entry.provider === provider && entry.kind === 'blocked');
          return provider + ' ' + (replies.length ? '답변 기록 ' + replies.length + '건' : blocked ? '진행 불가' : '응답 대기');
        }).join(' · ');
        card.entries.replaceChildren();
        for (const entry of entries) {
          const details = add(card.entries, 'details');
          const kinds = { draft: '초안', evidence: '근거', critique: '비평', revision: '개정', blocked: '진행 불가' };
          const label = entry.provider || entry.author || '작성자 미확인';
          const source = entry.attribution === 'self-reported' ? ' · 서비스 표기' : '';
          add(details, 'summary', label + (kinds[entry.kind] ? ' · ' + kinds[entry.kind] : '') + source);
          const text = add(details, 'p');
          text.style.whiteSpace = 'pre-wrap';
          details.addEventListener('toggle', async () => {
            if (!details.open || text.dataset.pending || text.dataset.loaded) return;
            text.dataset.pending = 'true';
            text.textContent = '답변 불러오는 중';
            try {
              const path = 'studioMeetingRequests/' + card.id + '/results/' + entry.id + '/parts/' + entry.bodyVersion + '-';
              const parts = await Promise.all(Array.from({ length: entry.partCount }, (_, index) => db.doc(path + index).get()));
              if (parts.some(part => !part.exists)) throw new Error('missing part');
              text.textContent = parts.map(part => part.data().body).join('');
              text.dataset.loaded = 'true';
            } catch {
              text.textContent = '답변 본문을 아직 불러올 수 없습니다. 접었다가 다시 열 수 있습니다.';
            } finally {
              delete text.dataset.pending;
            }
          });
        }
      }, () => { card.participants.textContent = '답변 연결을 확인할 수 없습니다.'; });
  }

  requests.orderBy('at', 'desc').limit(40).onSnapshot(snapshot => {
    const seen = new Set(snapshot.docs.map(doc => doc.id));
    for (const [id, card] of meetings) {
      if (!seen.has(id)) {
        card.unsubscribe?.();
        card.node.remove();
        meetings.delete(id);
      }
    }
    for (const doc of snapshot.docs) {
      const meeting = doc.data();
      if (meeting.schema !== 'studio-meeting-request-v1') continue;
      if (!meetings.has(doc.id)) {
        const node = add(list, 'details');
        const card = {
          id: doc.id, node, title: add(node, 'summary'), progress: add(node, 'p'),
          participants: add(node, 'p', '답변 불러오는 중'), entries: add(node, 'div')
        };
        meetings.set(doc.id, card);
        node.addEventListener('toggle', () => {
          if (node.open && !card.unsubscribe) showEntries(card);
        });
      }
      const card = meetings.get(doc.id);
      card.title.textContent = meeting.text;
      card.progress.textContent = meeting.syncedAt ? '회의 기록을 불러왔습니다.' : '요청 저장됨 · 회의 연결 대기';
      list.append(card.node);
    }
    const wasConnected = connected;
    connected = snapshot.metadata?.fromCache !== true;
    send.disabled = !connected || saving;
    if (!wasConnected && connected && !saving) status.textContent = '';
  }, () => {
    connected = false;
    send.disabled = true;
    status.textContent = '비공개 회의 목록을 불러올 수 없습니다.';
  });

  let draftId;
  let draftText;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (send.disabled || !topic.value.trim()) return;
    const text = topic.value.trim();
    if (text !== draftText) {
      draftText = text;
      draftId = 'WORKROOM-' + crypto.randomUUID();
    }
    saving = true;
    send.disabled = true;
    topic.readOnly = true;
    const ref = db.doc('studioMeetingRequests/' + draftId);
    try {
      const existing = await ref.get();
      if (!existing.exists) await ref.set({ schema: 'studio-meeting-request-v1', text, at: new Date().toISOString() });
      status.textContent = '회의 요청을 저장했습니다.';
      topic.value = '';
      draftText = undefined;
    } catch {
      status.textContent = '저장을 확인하지 못했습니다. 같은 내용으로 다시 누르면 기존 요청부터 확인합니다.';
    } finally {
      saving = false;
      send.disabled = !connected;
      topic.readOnly = false;
    }
  });
})();
