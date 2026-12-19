"""작품 폴더(작품/)의 자료로 작가실 홈페이지를 만든다.

사용:  python3 tools/build.py          → .out/ 에 홈페이지 파일이 생긴다
       python3 tools/build.py --check  → 만들고 나서 깨진 글자·빠진 파일을 점검한다

작품/ 안의 자료(작가 것)와 app/ 안의 코드(공통)를 합친다. app/ 은 작품마다 고치지 않는다.
자세한 자료 형식은 작품/README.md.
"""
import glob, html, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, 'app')
WORK_DIR = os.environ.get('STUDIO_WORK') or os.path.join(ROOT, '작품')   # 시험용으로 다른 폴더를 줄 수 있다
OUT = os.environ.get('STUDIO_OUT') or os.path.join(ROOT, '.out')
MAIN = 'story/작가실.html'
MODULES = ['plan.js', 'chars.js', 'cmp.js', 'conti.js', 'sales.js', 'asks.js', 'ideas.js', 'overview.js', 'stc.js',
           'treat.js', 'dict.js', 'manu.js', 'settings.js', 'wonjak.js', 'help.js']
sys.path.insert(0, os.path.join(APP, 'base'))


def read(p):
    with open(p, encoding='utf-8-sig') as f:
        return f.read().replace('\r\n', '\n')


def load_json(name, default):
    p = os.path.join(WORK_DIR, name)
    if not os.path.exists(p):
        return default
    try:
        return json.loads(read(p))
    except Exception as e:
        sys.exit('작품/%s 를 읽지 못했습니다(JSON 형식 확인): %s' % (name, e))


def episodes(folder):
    """작품/<folder>/ 의 txt 파일을 회차 번호별로. 파일 이름 맨 앞 숫자가 회차(예: 001화.txt, 12화 글콘티.txt)."""
    out = {}
    for p in glob.glob(os.path.join(WORK_DIR, folder, '*.txt')):
        m = re.match(r'\s*0*(\d+)', os.path.basename(p))
        if not m:
            print('  회차 번호를 못 읽어 건너뜀:', os.path.basename(p))
            continue
        n = int(m.group(1))
        if n in out:
            sys.exit('같은 회차가 두 번 있습니다: %s 의 %d화' % (folder, n))
        out[n] = read(p)
    return out


def esc(s):
    return html.escape(str(s if s is not None else ''))


def table(title, headers, rows, anchor):
    p = ['<h2 id="%s">%s</h2><table><tr>' % (anchor, esc(title))]
    p += ['<th>%s</th>' % esc(x) for x in headers]
    p.append('</tr>')
    for r in rows:
        p.append('<tr>' + ''.join('<td>%s</td>' % esc(x) for x in r) + '</tr>')
    p.append('</table>')
    return ''.join(p)


def empty(msg):
    return '<p class="note">%s</p>' % msg


def md_simple(text):
    """아주 간단한 마크다운 → HTML (제목 #, 목록 -, 빈 줄 문단)."""
    out, para = [], []
    def flush():
        if para:
            out.append('<p>%s</p>' % '<br>'.join(esc(x) for x in para))
            para.clear()
    for line in text.split('\n'):
        s = line.rstrip()
        m = re.match(r'^(#{1,3})\s+(.*)', s)
        if m:
            flush(); lv = len(m.group(1)) + 1
            out.append('<h%d>%s</h%d>' % (lv, esc(m.group(2)), lv))
        elif re.match(r'^\s*[-*]\s+', s):
            flush(); out.append('<ul><li>%s</li></ul>' % esc(re.sub(r'^\s*[-*]\s+', '', s)))
        elif not s.strip():
            flush()
        else:
            para.append(s)
    flush()
    return ''.join(out).replace('</ul><ul>', '')


def archive(conti, S):
    if not conti:
        return empty('아직 글콘티가 없습니다. 작품/글콘티/ 폴더에 회차별 txt 파일을 넣고 다시 만들면 여기에 1화부터 차례로 보입니다. (화면의 「글콘티 올리기」로 올린 것도 여기에 붙습니다.)')
    nums = sorted(conti)
    p = ['<p class="note">회차를 펼치면 사건 요약과 글콘티 전문을 볼 수 있습니다. 요약이 없는 화는 글콘티 첫 부분이 보입니다. 원문만으로 정할 수 없는 점은 「작가 확인 필요」로 표시됩니다.</p>',
         '<style>.script-source{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;line-height:1.75;padding:14px;background:#fafafa;border:1px solid #ddd}.episode-index{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.episode-index a{padding:5px 9px;border:1px solid #bbc8d8;border-radius:4px}</style>',
         '<div class="episode-index">']
    p += ['<a href="#sf%d" onclick="document.getElementById(\'sf%d\').open=true">%d화</a>' % (n, n, n) for n in nums]
    p.append('</div>')
    for n in nums:
        summ = S['sum'].get(str(n)) or ''
        head = summ or re.sub(r'\s+', ' ', conti[n]).strip()[:90] + '…'
        chk = S['chk'].get(str(n))
        p.append('<details class="sf" id="sf%d"><summary><b>웹툰 %d화</b> %s</summary>%s%s<pre class="script-source">%s</pre></details>' % (
            n, n, esc(head), '<p>%s</p>' % esc(summ) if summ else '',
            '<p class="note"><b>작가 확인 필요</b> %s</p>' % esc(chk) if chk else '', esc(conti[n])))
    return ''.join(p)


def origin_map(W, onovel):
    if not onovel:
        return empty('원작 본문이 아직 없습니다. 작품/원작/ 폴더에 회차별 txt 파일을 넣으면 여기서 한 칸에 한 회차씩 열립니다.')
    nums = sorted(onovel)
    p = ['<p class="note">칸을 누르면 원작 해당 회차가 새 창으로 열립니다. 원작 본문에 형광펜 메모를 단 회차는 ★ 로 표시됩니다.</p><div id="mapMemoBar"></div>',
         '<style>.omap{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0 24px}.omap a{display:block;width:44px;text-align:center;padding:4px 0;font-size:12.5px;border:1px solid #d4d8dd;border-radius:3px;background:#fff;text-decoration:none;color:#2b4a6f}.omap a:hover{background:#eef4fb}</style><div class="omap">']
    for n in nums:
        a = 1 + (n - 1) // 50 * 50
        b = min(a + 49, nums[-1])
        f = '원작_%03d-%03d.html' % (a, b)
        p.append('<a class="mapc" data-c="%d" data-t="원작 %d화" href="../원작/%s?r=%d#c%d" target="_blank">%d</a>' % (n, n, f, n, n, n))
    p.append('</div>')
    return ''.join(p)


def base_page(W, conti, onovel, S):
    import story_board as SBD
    import meeting_room as MTR
    css = read(os.path.join(APP, 'base', 'base.css'))
    js = read(os.path.join(APP, 'base', 'base.js'))
    tabs = [('howto', '보는 법'), ('sofar', '웹툰 지금까지'), ('timeline', '타임라인'), ('plan', '편성표'), SBD.BOARD_TAB, MTR.MEET_TAB,
            ('links', '앞뒤 연결'), ('looks', '인물')]
    if W['origin']:
        tabs.append(('map', '원작 지도'))
    tabs += [('trash', '휴지통'), ('visit', '접속 기록')]
    P = ['<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>%s — 작가실</title><style>%s</style></head><body>' % (esc(W['title']), css + SBD.BOARD_CSS + MTR.MEET_CSS)]
    P.append('<div class="top"><div class="in">')
    for tid, tl in tabs:
        P.append('<button class="tab" id="tab-%s" onclick="showTab(\'%s\')">%s</button>' % (tid, tid, tl))
    P.append('<span class="sp"></span>')
    P.append('<span class="memo-bar"><span id="mWho">메모 쓰는 사람: </span><input type="text" id="mName" placeholder="이름"> <input type="color" id="mColor" value="#f2c94c" title="내 메모 색"> '
             '<span id="mSync" style="font-size:12px;margin:0 6px"></span><span id="dhSync" style="font-size:11.5px;margin:0 4px;color:#ffb3b3"></span> '
             '<button id="notifBtn" onclick="notifOpen()">알림</button> <button onclick="memoList()">메모 모아 보기</button> <button onclick="dhToggle()">형광펜 메모</button> '
             '<button onclick="mnToggle()">내 메모장 (F2)</button> <button id="whoBtn" onclick="whoOpen()">접속멤버</button></span>')
    P.append('</div></div><div class="wrap">')
    P.append('<h1>『%s』 작가실</h1>' % esc(W['title']))
    # 보는 법 + 올린 자료
    P.append('<div class="pane" id="pane-howto">')
    guide = os.path.join(WORK_DIR, '보는법.md')
    P.append(md_simple(read(guide)) if os.path.exists(guide) else empty('작품 소개·결말안·작가 방향을 작품/보는법.md 에 적으면 여기에 보입니다.'))
    if S['rules']:
        P.append(table('확인한 설정 · 최신 글콘티 기준', ('확인 항목', '현재 기준'), S['rules'], 'current-rules'))
    P.append('<h2>올린 자료</h2><div id="upBox"></div></div>')
    P.append('<div class="pane" id="pane-sofar"><h2>웹툰 지금까지 — 글콘티%s</h2>%s</div>' % (' 1~%d화' % W['last'] if W['last'] else '', archive(conti, S)))
    P.append('<div class="pane" id="pane-timeline">%s</div>' % (table('사건 순서', ('웹툰 회차', '구간', '이어지는 사건'), S['ev'], 'current-timeline') if S['ev'] else empty('회차 구간별 사건 순서를 작품/회차정리.json 의 "ev" 에 넣으면 여기에 표로 보입니다.')))
    P.append('<div class="pane" id="pane-plan"><h2>편성표 — 다음 이야기를 어느 순서로</h2><p class="note">이야기를 직접 적어 넣고 순서·화수를 정합니다. 「휴지통에」를 누른 이야기는 휴지통으로 갑니다.</p><div id="planBox"></div></div>')
    P.append('<div class="pane" id="pane-links">%s</div>' % (table('앞뒤 연결', ('앞에서 제시한 것', '뒤의 회차', '이어지는 내용', '판정'), S['cn'], 'current-connections') if S['cn'] else empty('앞에서 심은 것과 뒤에서 거둔 것을 작품/회차정리.json 의 "cn" 에 넣으면 여기에 보입니다.')))
    P.append('<div class="pane" id="pane-looks"><div id="lk-looks"></div>%s</div>' % (table('인물의 현재 상태', ('인물', '확인된 과정', '현재와 주의점'), S['chars'], 'current-characters') if S['chars'] else empty('인물별 진행 상황을 작품/회차정리.json 의 "chars" 에 넣으면 여기에 보입니다. 자세한 인물 분석은 「캐릭터 서사」에 있습니다.')))
    if W['origin']:
        P.append('<div class="pane" id="pane-map"><h2>원작 지도 — 한 칸이 한 회차</h2>%s</div>' % origin_map(W, onovel))
    P.append(SBD.BOARD_PANE)
    P.append(MTR.MEET_PANE)
    P.append('<div class="pane" id="pane-trash"><h2>🗑 휴지통 — 지운 것은 여기 남습니다</h2><p class="note">되살리기는 누구나, 완전히 지우기·비우기는 작가만 할 수 있습니다.</p><div id="trashBox"></div></div>')
    P.append('<div class="pane" id="pane-visit"><div id="visBox"></div></div>')
    dh_tabs = json.dumps({t: l for t, l in tabs}, ensure_ascii=False)
    js = (js.replace('__DH_TABS__', dh_tabs).replace('__PLAN_DATA__', '{"items":[],"default":[]}')
          .replace('__PLAN_START__', str(W['last'] + 1)).replace('__PLAN_A__', str(W.get('planA', 20))).replace('__PLAN_B__', str(W.get('planB', 20)))
          .replace('__SEASON_A__', W.get('seasonA', '다음 구간')).replace('__SEASON_B__', W.get('seasonB', '그다음 구간'))
          .replace('__LAST__', str(W['originLast'] or 1)))
    js += SBD.BOARD_JS + MTR.MEET_JS
    P.append('</div><script>%s</script></body></html>' % js.replace('</script', '<\\/script'))
    return '\n'.join(P)


def chars_data():
    chars, roster, research, light, relmap = {}, [], None, [], {}
    for f in sorted(glob.glob(os.path.join(WORK_DIR, '인물', '*.json'))):
        try:
            d = json.loads(read(f))
        except Exception as e:
            print('  인물 파일 읽기 실패(건너뜀):', os.path.basename(f), e)
            continue
        base = os.path.basename(f)[:-5]
        if base == 'roster':
            roster = d
        elif base == 'light':
            light = d
        elif base == 'relmap':
            relmap = d
        elif base == 'research':
            research = d
        elif isinstance(d, dict) and 'name' in d:
            chars[base] = d
        else:
            print('  인물 파일 형식이 아님(건너뜀, "name" 필요):', os.path.basename(f))
    full = {'chars': chars, 'roster': roster, 'research': research, 'light': light, 'relmap': relmap}
    idx = {k: {'name': v.get('name', k), 'aliases': v.get('aliases') or [], 'one_line': v.get('one_line', ''), 'conti_checks': v.get('conti_checks') or [],
               'arc': (v.get('arc') or {}).get('type', ''), 'draft': v.get('draft', ''), 'date': v.get('date', '')} for k, v in chars.items()}
    return full, idx, [{'id': r.get('id'), 'name': r.get('name'), 'aliases': r.get('aliases') or []} for r in roster]


def wrap_wait(js):
    return ('<script>\n(function wait(n){ if((window.claude&&typeof window.claude.use===\'function\')||n>100){\n'
            + js.replace('</script', '<\\/script') + '\n} else setTimeout(function(){ wait(n+1); },100); })(0);\n</script>')


def main():
    info = load_json('작품정보.json', None)
    if not info:
        sys.exit('작품/작품정보.json 이 없습니다. 작품/README.md 를 보고 만드세요.')
    conti = episodes('글콘티')
    origin = bool(info.get('origin'))
    onovel = episodes('원작') if origin else {}
    W = {
        'title': info.get('title') or '작품', 'short': info.get('short') or info.get('title') or '작품',
        'hero': info.get('hero') or '주인공', 'author': info.get('author') or '작가',
        'origin': origin, 'originTitle': info.get('originTitle', '') if origin else '', 'originKind': info.get('originKind', '') if origin else '',
        'originLast': max(onovel) if onovel else (int(info.get('originLast') or 0) if origin else 0),
        'last': max(conti) if conti else 0, 'cutCap': int(info.get('cutCap') or 0),
        'deep': bool(info.get('deep')), 'deepTrigger': info.get('deepTrigger', ''), 'bigBoard': info.get('bigBoard', ''), 'bigBoardUrl': info.get('bigBoard', ''), 'now': info.get('now', ''),
        'priority': info.get('priority') or [], 'rules': info.get('rules') or [], 'manu': info.get('manu') or {},
    }
    S0 = load_json('회차정리.json', {})
    S = {'upd': S0.get('upd', ''), 'sum': {str(k): v for k, v in (S0.get('sum') or {}).items()}, 'chk': {str(k): v for k, v in (S0.get('chk') or {}).items()},
         'ev': S0.get('ev') or [], 'cn': S0.get('cn') or [], 'chars': S0.get('chars') or [], 'rules': S0.get('rules') or []}
    refs = load_json('과거자료.json', [])
    full, idx, roster = chars_data()
    if info.get('heroId'):
        full['hero'] = info['heroId']          # 주인공 인물 파일 id (없으면 이름으로 찾음)
    if info.get('same'):
        full['same'] = info['same']            # 같은 인물의 다른 id 합치기 {옛id: id}

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, 'story'))
    page = base_page(W, conti, onovel, S)
    bridge = read(os.path.join(APP, 'db_bridge.js')).replace('</script', '<\\/script')
    work_tag = '<script>window.WORK=' + json.dumps(W, ensure_ascii=False).replace('<', '\\u003c') + ';</script>'
    page = page.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + work_tag + '<script>\n' + bridge + '\n</script>', 1)
    # 회의 화면 두 개(저장소가 준비되면 실행)
    page = page.replace('</body>', wrap_wait(read(os.path.join(APP, 'homepage-meeting.js'))) + wrap_wait(read(os.path.join(APP, 'live_meeting.js'))) + '</body>', 1)
    # 새 화면 틀 + 작업 공간
    data = json.dumps({'work': W, 's1': S, 'refs': refs, 'inv': [], 'chars': idx, 'roster': roster}, ensure_ascii=False).replace('<', '\\u003c')
    page = page.replace('</head>', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#1e2150">'
                        '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">'
                        '<style>' + read(os.path.join(APP, 'shell.css')) + '</style></head>', 1)
    parts = ['<script>window.STUDIO_DATA=' + data + ';</script>']
    for f in ['shell.js'] + MODULES:
        parts.append('<script>\n' + read(os.path.join(APP, f)).replace('</script', '<\\/script') + '\n</script>')
    i = page.find('<script>\n(function wait(n)')
    page = page[:i] + ''.join(parts) + page[i:]
    open(os.path.join(OUT, MAIN), 'w', encoding='utf-8').write(page)
    print('완료:', MAIN, '%.0f KB' % (len(page.encode()) / 1024))

    if conti:
        os.makedirs(os.path.join(OUT, 'conti'))
        json.dump({str(k): conti[k] for k in sorted(conti)}, open(os.path.join(OUT, 'conti', '글콘티.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        print('완료: 글콘티 %d화 (1~%d)' % (len(conti), W['last']))
    if onovel:
        import novel_pages
        n = novel_pages.build_pages(onovel, os.path.join(OUT, '원작'), W['originTitle'] or W['title'])
        json.dump({str(k): onovel[k] for k in sorted(onovel)}, open(os.path.join(OUT, '원작', '원작.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        print('완료: 원작 %d화 열람 페이지' % n)
    os.makedirs(os.path.join(OUT, 'chars'))
    json.dump(full, open(os.path.join(OUT, 'chars', '인물분석.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('완료: 인물 %d명' % len(full['chars']))
    # 공통 작법 자료(app/craft) 먼저, 작품 자료(작품/craft)가 같은 이름이면 작품 쪽이 이긴다
    n = 0
    for craft in (os.path.join(ROOT, 'app', 'craft'), os.path.join(WORK_DIR, 'craft')):
        if os.path.isdir(craft) and os.listdir(craft):
            shutil.copytree(craft, os.path.join(OUT, 'craft'), dirs_exist_ok=True)
            n += len(os.listdir(craft))
    if n:
        print('완료: craft 자료', len(os.listdir(os.path.join(OUT, 'craft'))), '개')
    landing = ('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s — 작가실</title>'
               '<style>body{font-family:sans-serif;max-width:640px;margin:60px auto;line-height:1.7;padding:0 20px;color:#1c1e35}a{display:block;font-size:20px;margin:14px 0;padding:14px 18px;border:2px solid #5b4db0;border-radius:10px;text-decoration:none;color:#5b4db0}</style></head>'
               '<body><h1>『%s』 작가실</h1><p>작가 계정으로만 열리는 비공개 홈페이지입니다. 메모·형광펜·설계판·회의는 Claude 비공개 저장소에 저장됩니다.</p>'
               '<a href="%s">▶ 작가실 열기</a>%s</body></html>') % (esc(W['title']), esc(W['title']), MAIN,
               '<a href="원작/원작_INDEX.html">▶ 원작 열람</a>' if onovel else '')
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(landing)
    if '--check' in sys.argv:
        bad = 0
        for p in glob.glob(os.path.join(OUT, '**', '*'), recursive=True):
            if os.path.isfile(p) and p.endswith(('.html', '.json')):
                t = open(p, encoding='utf-8').read()
                if '\ufffd' in t:
                    bad += 1
                    print('깨진 글자:', os.path.relpath(p, OUT))
        print('점검:', '이상 없음' if not bad else '%d개 파일에 깨진 글자' % bad)
    print('홈페이지 파일:', OUT)


if __name__ == '__main__':
    main()
