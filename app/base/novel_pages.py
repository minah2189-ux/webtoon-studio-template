# -*- coding: utf-8 -*-
"""원작 본문 열람 페이지(50화씩 묶음) 만들기. tools/build.py 가 build_pages() 를 부른다.
읽기/원문 모드, 글자 크기, 형광펜 메모가 들어 있다. 원본 글자는 바꾸지 않는다."""


import os
import re
import sys
import html

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

SRC_DIR = ""
OUT_DIR = ""

FIRST, LAST, STEP = 1, 50, 50
TITLE = "원작"

# (파일명, 회차 표기 방식)
# 일부 원문 파일은 PDF가 글자와 부호를 따로 그려서, 보통 방법으로 뽑은 *_col.txt 는 부호가 밀리거나 따로 한 줄이 된다.
#   reextract_novel.py 가 자리(좌표) 모드로 다시 뽑은 *_words.txt 가 있으면 그것을 먼저 쓴다.
#   (회차 표기가 「화301」「화\n301」「301화」 중 무엇이든 읽도록 "auto")


def _pick(*cands):
    """(파일, 방식) 후보를 앞에서부터 보고, 있는 첫 파일을 고른다."""
    for fn, style in cands:
        if os.path.isfile(os.path.join(SRC_DIR, fn)):
            return (fn, style)
    return cands[-1]


SOURCES = []

PAGE_RE = re.compile(r"^=+\s*(PAGE|BOOK)\b.*$")
SUFFIX_RE = re.compile(r"^(\d{1,3})화[.\s]*$")            # "12화", "3화." (3화는 마침표가 붙어 있음)
INLINE_SUFFIX_RE = re.compile(r"^(.+?)\s+(\d{1,3})화[.\s]*$")  # "…부러워했거든요!] 264화" (앞 회차 마지막 줄 뒤에 붙음)
PREFIX_RE = re.compile(r"^화(\d{1,3})$")
NUM_RE = re.compile(r"^\d{1,4}$")

PUNCT_ONLY_RE = re.compile(
    r"^[\s.,!?;:~\-–—…·‥"
    r"'\"“”‘’"
    r"\[\]\(\)\{\}<>〈〉《》「」『』"
    r"]*$"
)
TERMINAL = set(".!?…~]})>»\"'’”』」〉》:;,")


def is_punct_only(s):
    return s.strip() != "" and PUNCT_ONLY_RE.match(s) is not None


def file_index(ch):
    return (ch - FIRST) // STEP


def file_range(i):
    a = FIRST + i * STEP
    return a, min(a + STEP - 1, LAST)


def file_name(i):
    a, b = file_range(i)
    return "원작_%03d-%03d.html" % (a, b)


# ---------------------------------------------------------------- 파싱

def parse(path, style):
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        raw = f.read()
    raw = raw.replace("\r\n", "\n").replace("\r", "\n")
    if raw.startswith("\ufeff"):
        raw = raw[1:]
    lines = raw.split("\n")

    out, cur_no, cur = [], None, []
    i, n = 0, len(lines)

    while i < n:
        s = lines[i].strip()

        if PAGE_RE.match(s):
            i += 1
            continue

        no = None
        skip = 1

        if style == "suffix":
            m = SUFFIX_RE.match(s)
            if m:
                no = int(m.group(1))
            else:
                # 회차 표시가 앞 회차의 마지막 줄 끝에 붙어 있는 경우(264화).
                # 오해를 막기 위해 '바로 다음 회차 번호'일 때만 인정하고, 앞부분은 현재 회차에 남긴다.
                m2 = INLINE_SUFFIX_RE.match(s)
                if m2 and cur_no is not None and int(m2.group(2)) == cur_no + 1:
                    cur.append(m2.group(1))
                    no = int(m2.group(2))
        elif style == "prefix":
            m = PREFIX_RE.match(s)
            if m:
                no = int(m.group(1))
        elif style == "twoline":
            if s == "화" and i + 1 < n and NUM_RE.match(lines[i + 1].strip()):
                no = int(lines[i + 1].strip())
                skip = 2
        elif style == "auto":
            # 「화301」 / 「화」+다음 줄 「301」 / 「301화」 — 셋 다 받는다. 뒤 두 가지는 바로 다음 회차 번호일 때만
            m = PREFIX_RE.match(s)
            if m:
                no = int(m.group(1))
            elif s == "화" and i + 1 < n and NUM_RE.match(lines[i + 1].strip()):
                cand = int(lines[i + 1].strip())
                if cur_no is None or cand == cur_no + 1:
                    no, skip = cand, 2
            else:
                m = SUFFIX_RE.match(s)
                if m and (cur_no is None or int(m.group(1)) == cur_no + 1):
                    no = int(m.group(1))
                else:
                    # 「…로비로 갔다. 539화」 — 회차 표시가 앞 회차 마지막 줄 끝에 붙은 경우(두 단 쪽에서 생김)
                    m2 = INLINE_SUFFIX_RE.match(s)
                    if m2 and cur_no is not None and int(m2.group(2)) == cur_no + 1:
                        cur.append(m2.group(1))
                        no = int(m2.group(2))

        if no is not None and FIRST <= no <= LAST:
            if cur_no is not None:
                out.append((cur_no, cur))
            cur_no, cur = no, []
            i += skip
            continue

        if cur_no is not None:
            cur.append(lines[i])
        i += 1

    if cur_no is not None:
        out.append((cur_no, cur))
    return out


# ---------------------------------------------------------------- 문단 다시 묶기
#
# 원본 txt는 PDF에서 열(column) 단위로 뽑은 것이라 한 줄이 15자 안팎으로 잘려 있고,
# 빈 줄은 '쪽(page)이 바뀌는 자리'일 뿐 문단 경계가 아니다.
# 그래서 예전 방식(빈 줄 = 문단)은 한 쪽이 통째로 한 문단이 되어 대사와 서술이 뒤섞였다.
#
# 새 규칙 — 글자는 하나도 바꾸지 않고 '어디서 줄을 끊어 문단으로 삼을지'만 정한다:
#   1) 줄 끝에 공백이 남아 있으면  → 단어 경계. 다음 줄과 띄어서 잇는다. 문단은 계속.
#      (원본이 이 신호를 아주 잘 지킨다. "…했다. " 처럼 문장이 끝났어도 공백이 있으면 같은 문단)
#   2) 줄 끝에 공백이 없고 마침 부호(. ! ? … ] ” ’ 등)로 끝나면 → 문단 끝.
#   3) 줄 끝에 공백이 없고 부호도 없는데 줄이 눈에 띄게 짧으면 → 문단 끝. (제목·"프롤로그" 같은 줄)
#      '짧다'의 기준은 파일마다 꽉 찬 줄의 너비를 재서 그 62%로 잡는다.
#   4) 그 외(꽉 찬 줄이 단어 중간에서 잘린 것) → 다음 줄과 붙여서 잇는다.
#   5) 부호만 있는 줄("…….”" 등)은 숨기지 않고 앞 줄에 붙인다. (예전엔 숨겨서 닫는 따옴표가 사라졌었다)
#   6) "***" 는 장면 구분선.

BREAK_END = set(".!?…~]”’」』》〉)\"'")
SPACE_END = set(",:;")
SEP_RE = re.compile(r"^[*＊]{2,}$")


def vwidth(s):
    """눈에 보이는 너비. 한글·한자 등 전각은 2, 나머지는 1."""
    w = 0
    for c in s:
        w += 2 if ord(c) >= 0x2E80 else 1
    return w


def full_width_of(chapters):
    """단어 중간에서 잘린 줄(끝에 공백 없고 부호도 없는 줄)의 너비 중앙값 = 꽉 찬 줄 너비."""
    ws = []
    for _, body in chapters:
        for raw in body:
            s = raw.strip()
            if not s or raw != raw.rstrip():
                continue
            if s[-1] in BREAK_END or s[-1] in SPACE_END or is_punct_only(s):
                continue
            ws.append(vwidth(s))
    if not ws:
        return 32
    ws.sort()
    return ws[len(ws) // 2]


def build_paragraphs(body, short_w):
    """body(원본 줄 목록) -> [("sep", [줄]) | ("p", [(줄, 앞에_띄어쓰기)])]"""
    paras, cur = [], []
    prev_trailing, prev_end = False, ""

    def flush():
        if cur:
            paras.append(("p", list(cur)))
            del cur[:]

    for raw in body:
        s = raw.strip()
        if not s:
            continue                      # 빈 줄 = 쪽 경계. 무시.
        if SEP_RE.match(s):
            flush()
            paras.append(("sep", [s]))
            prev_trailing, prev_end = False, ""
            continue

        trailing = raw != raw.rstrip()    # 줄 끝 공백 = 단어 경계 신호

        if is_punct_only(s):
            cur.append((s, False))        # 앞 줄에 그대로 붙인다
        else:
            ws = bool(cur) and (prev_trailing or prev_end in SPACE_END or prev_end in BREAK_END)
            cur.append((s, ws))

        prev_trailing, prev_end = trailing, s[-1]

        if not trailing:
            if s[-1] in BREAK_END:
                flush()
            elif s[-1] not in SPACE_END and vwidth(s) <= short_w:
                flush()
    flush()
    return paras


def para_class(lines):
    """첫 글자로 대사/동물 말/속마음 구분 (색만 다르게. 글자는 그대로)"""
    txt = "".join(t for t, _ in lines).lstrip()
    if not txt:
        return ""
    c = txt[0]
    if c == "[":
        return " a"      # 동물 말
    if c in "“\"":
        return " d"      # 사람 대사
    if c in "‘'":
        return " t"      # 속마음
    return ""


def render_paragraph(kind, lines):
    if kind == "sep":
        return '<div class="sep">%s</div>' % html.escape(lines[0])
    out = ['<p class="k%s">' % para_class(lines)]
    for s, ws in lines:
        cls = "l"
        if is_punct_only(s):
            cls += " p"
        if ws:
            cls += " ws"
        out.append('<span class="%s">%s</span>' % (cls, html.escape(s)))
    out.append("</p>")
    return "".join(out)


# ---------------------------------------------------------------- HTML

CSS = """
html{-webkit-text-size-adjust:100%}
body{font-family:"맑은 고딕","Malgun Gothic","돋움",Dotum,sans-serif;
     font-size:17px;line-height:1.85;color:#1a1a1a;background:#fafaf8;margin:0;padding:0 0 140px}
body.s1{font-size:15px}body.s2{font-size:17px}body.s3{font-size:19px}body.s4{font-size:22px}
.wrap{max-width:760px;margin:0 auto;padding:0 24px}
.bar{position:sticky;top:0;z-index:10;background:#2b4a6f;color:#fff;padding:9px 24px;
     margin:0 -24px 22px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px}
.bar b{font-size:14px;margin-right:6px}
.bar a{color:#cfe0f5;text-decoration:none}
.bar a:hover{text-decoration:underline}
.bar .sp{flex:1}
button{font-family:inherit;font-size:13px;padding:4px 12px;cursor:pointer;
       border:1px solid #7d9cc0;background:#3d5f88;color:#fff;border-radius:3px}
button:hover{background:#4d7099}
button.on{background:#fff;color:#2b4a6f;font-weight:bold}
input[type=text]{font-family:inherit;font-size:13px;padding:4px 8px;width:90px;
                 border:1px solid #7d9cc0;border-radius:3px}
h1{font-size:20px;margin:22px 0 4px}
.sub{color:#666;font-size:13px;margin:0 0 26px}
h2.ch{font-size:22px;margin:56px 0 16px;padding:12px 16px;background:#eef4fb;
      border-left:7px solid #2b6cb0;scroll-margin-top:64px}
h2.ch .n{color:#2b6cb0}
h2.ch .lnk{float:right;font-size:12px;font-weight:normal;color:#8fa4bb;text-decoration:none}
h2.ch .lnk:hover{color:#2b6cb0}
p{margin:0 0 14px}
p.k{margin:0 0 0.95em}
body.read p.d{color:#1f3a5f}
body.read p.a{color:#1d6b3a}
body.read p.t{color:#6b5a3a}
.sep{text-align:center;color:#9aa3ad;letter-spacing:6px;margin:26px 0}
body.read span.l{display:inline}
body.read span.p{display:inline}
body.read span.ws::before{content:" "}
body.src span.l{display:block}
body.src span.p{display:block;color:#b03030}
body.src p{margin:0 0 20px;border-left:2px solid #e6e6e2;padding-left:12px}
.note{font-size:12.5px;color:#666}
.top{display:block;text-align:center;margin:40px 0 0}
@media print{.bar{display:none}body{background:#fff;font-size:11pt}h2.ch{page-break-after:avoid}}
"""

JS = """
var curMode='read', curSize=2;
function apply(){
  document.body.className=curMode+' s'+curSize;
  var r=document.getElementById('bRead'), s=document.getElementById('bSrc');
  if(r) r.className=(curMode==='read'?'on':'');
  if(s) s.className=(curMode==='src'?'on':'');
}
function setMode(m){
  curMode=m; apply();
  try{localStorage.setItem('novelMode',m);}catch(e){}
}
function setSize(d){
  curSize=Math.max(1,Math.min(4,curSize+d)); apply();
  try{localStorage.setItem('novelSize',''+curSize);}catch(e){}
}
function pad(n){ n=''+n; while(n.length<3) n='0'+n; return n; }
function jump(){
  var v=document.getElementById('jin').value.replace(/[^0-9]/g,'');
  if(!v) return;
  var el=document.getElementById('c'+parseInt(v,10));
  if(el){ el.scrollIntoView(); return; }
  var n=parseInt(v,10);
  if(n>=1&&n<=__LAST__){
    var i=Math.floor((n-1)/50), a=1+i*50, b=Math.min(a+49,__LAST__);
    location.href='원작_'+pad(a)+'-'+pad(b)+'.html#c'+n;
  } else { alert('1~__LAST__화 사이의 번호를 넣어주세요.'); }
}
function rangeFilter(){
  // 주소에 ?r=41-44 가 있으면 그 회차만 보이게 한다 (각색 문서의 회차 버튼이 이 형식으로 연다)
  var m=/[?&]r=(\d+)(?:-(\d+))?/.exec(location.search); if(!m) return;
  var a=parseInt(m[1],10), b=parseInt(m[2]||m[1],10);
  var w=document.querySelector('.wrap'); if(!w) return;
  var show=null, kids=Array.prototype.slice.call(w.children);
  for(var i=0;i<kids.length;i++){
    var el=kids[i];
    if(el.tagName==='H2'&&el.className.indexOf('ch')>=0){ var n=parseInt(el.id.replace('c',''),10); show=(n>=a&&n<=b); }
    if(show===null) continue;
    if(el.className==='top') continue;
    if(!show) el.style.display='none';
  }
  var bar=document.createElement('div');
  bar.style.cssText='position:sticky;top:0;z-index:5;background:#fff3c4;border-bottom:1px solid #d9b84a;padding:8px 14px;font-size:14px;margin:0 -22px';
  var base=location.pathname.split('/').pop();
  bar.innerHTML='지금 <b>'+a+(a===b?'':'~'+b)+'화</b>만 보입니다. <a href="'+base+'#c'+a+'">이 파일의 50화 전부 보기</a>';
  w.insertBefore(bar, w.firstChild);
  var t=document.getElementById('c'+a); if(t) setTimeout(function(){t.scrollIntoView();},30);
}
function chapterNav(){
  // 화마다 끝에 「← 이전 화 | 맨 위 | 다음 화 →」. 회차만 보는 상태(?r=)면 다음 화도 그 화만 연다
  var inRange=/[?&]r=/.test(location.search);
  var hs=Array.prototype.slice.call(document.querySelectorAll('h2.ch')); if(!hs.length) return;
  var st=document.createElement('style'); st.textContent='.chnav{display:flex;justify-content:space-between;margin:28px 0 10px;padding:10px 14px;background:#eef1ee;border-radius:6px;font-size:14px}.chnav a{text-decoration:none;font-weight:bold}'; document.head.appendChild(st);
  var here=decodeURIComponent(location.pathname.split('/').pop());
  function href(n){ var i=Math.floor((n-1)/50), a=1+i*50, b=Math.min(a+49,__LAST__); var f='원작_'+pad(a)+'-'+pad(b)+'.html'; return (inRange||f!==here)?(f+'?r='+n+'#c'+n):('#c'+n); }
  hs.forEach(function(h,idx){
    var n=parseInt(h.id.replace('c',''),10);
    var nav=document.createElement('div'); nav.className='chnav';
    nav.innerHTML=(n>1?'<a href="'+href(n-1)+'">← '+(n-1)+'화</a>':'<span></span>')+'<a href="#" onclick="window.scrollTo(0,0);return false;">↑ 맨 위</a>'+(n<800?'<a href="'+href(n+1)+'">'+(n+1)+'화 →</a>':'<span></span>');
    var next=hs[idx+1], parent=h.parentNode;
    if(next) parent.insertBefore(nav,next); else { var top=parent.querySelector('a.top'); if(top) parent.insertBefore(nav,top); else parent.appendChild(nav); }
  });
}
window.addEventListener('DOMContentLoaded',function(){
  try{ curMode=localStorage.getItem('novelMode')||'read';
       curSize=parseInt(localStorage.getItem('novelSize')||'2',10)||2; }catch(e){}
  apply();
  var j=document.getElementById('jin');
  if(j) j.addEventListener('keydown',function(e){ if(e.key==='Enter') jump(); });
  chapterNav(); rangeFilter(); if(window.hlInit) hlInit();
});
"""

# ---------------------------------------------------------------- 형광펜 · 메모(캡션)
# 원작 본문 형광펜·메모: 글자를 긁고 오른쪽 클릭 → 메모를 써야 형광펜. 오른쪽 패널에 목록, Esc 로 열고 닫기.
HL_JS = r"""
/*HL_BEGIN*/
var HL_KEY='wt_novel_hl', HL_USER='wt_memo_user', HL_OPEN='wt_hl_open', HL_WIDE='wt_hl_wide';
var HL_COLORS=['#fff176','#a5d6a7','#90caf9','#f8bbd0','#ffcc80','#ce93d8'];
var HL_CSS='mark.hl{padding:0;border-radius:2px;cursor:pointer;color:inherit}mark.hl.hl-on{outline:2px solid #e65100}'
+'#hlNote{position:absolute;z-index:60;width:340px;max-width:92vw;background:#fffef7;border:1px solid #c9b46a;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.25);padding:8px 10px;display:none;font-size:13.5px;line-height:1.5}'
+'#hlNote .hn-head{display:flex;gap:6px;align-items:baseline;margin-bottom:6px}#hlNote .hn-q{padding:1px 5px;border-radius:3px;flex:1;color:#222}#hlNote .hn-who{color:#666;font-size:12px;white-space:nowrap}'
+'#hlNote .hn-colors{margin:2px 0 6px;font-size:12px;color:#666}#hlNote .hl-sw{display:inline-block;width:18px;height:18px;border-radius:50%;margin:0 4px 0 0;vertical-align:middle;cursor:pointer;border:2px solid #fff;box-shadow:0 0 0 1px #bbb}#hlNote .hl-sw.me{box-shadow:0 0 0 2px #e65100}'
+'#hlNote .hn-ta{width:100%;box-sizing:border-box;min-height:72px;font-family:inherit;font-size:13.5px;line-height:1.5;padding:6px;border:1px solid #c9d2dc;border-radius:4px;resize:vertical;background:#fff}'
+'#hlNote .hn-btns{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}#hlNote .sp{flex:1}#hlNote button{padding:3px 9px;font-size:12.5px}#hlNote .hn-view{white-space:pre-wrap;padding:4px 0;color:#222}'
+'#hlTip{position:absolute;z-index:65;max-width:340px;background:#2b2b2b;color:#fff;border-radius:6px;padding:7px 10px;font-size:13px;line-height:1.5;box-shadow:0 3px 10px rgba(0,0,0,.3);display:none;pointer-events:none;white-space:pre-wrap;word-break:break-word}#hlTip .tw{color:#ffd54f;font-size:11.5px;margin-bottom:2px}'
+'#hlTab{position:fixed;right:0;top:45%;z-index:40;background:#2b4a6f;color:#fff;padding:10px 8px;border-radius:8px 0 0 8px;font-size:13px;line-height:1.3;text-align:center;cursor:pointer;box-shadow:-1px 1px 6px rgba(0,0,0,.3)}'
+'#hlPanel{position:fixed;top:0;right:0;bottom:0;width:460px;max-width:94vw;background:#fff;border-left:1px solid #c9d2dc;box-shadow:-3px 0 12px rgba(0,0,0,.12);z-index:45;display:none;flex-direction:column;font-size:14px}'
+'body.hlopen #hlPanel{display:flex}body.hlopen{padding-right:470px}body.hlopen.hlwide #hlPanel{width:700px}body.hlopen.hlwide{padding-right:710px}'
+'@media (max-width:1250px){body.hlopen,body.hlopen.hlwide{padding-right:0}}'
+'.hl-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#2b4a6f;color:#fff;font-size:15px}.hl-head .sp{flex:1}.hl-head button{padding:3px 9px}'
+'.hl-user,.hl-tools{padding:8px 12px;border-bottom:1px solid #e3e8ee;display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px}.hl-user input[type=text]{width:110px}'
+'.hl-list{flex:1;overflow:auto;padding:8px 12px 40px}.hl-ch{font-weight:bold;color:#2b6cb0;margin:14px 0 6px;font-size:15px;border-bottom:2px solid #eef4fb}'
+'.hl-item{border-left:6px solid #ddd;background:#fafaf8;margin:0 0 10px;padding:8px 10px;border-radius:0 6px 6px 0}.hl-item.hl-on{outline:2px solid #e65100}'
+'.hl-meta{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#555;margin-bottom:6px}.hl-meta .sp{flex:1}.hl-meta a{color:#2b6cb0;text-decoration:none;margin-left:6px}.hl-lost{color:#b03030;font-weight:bold}'
+'.hl-q{padding:4px 6px;border-radius:3px;font-size:14px;line-height:1.6;cursor:pointer;color:#222}'
+'.hl-note{width:100%;box-sizing:border-box;margin-top:6px;min-height:64px;font-family:inherit;font-size:14px;line-height:1.5;padding:6px;border:1px solid #c9d2dc;border-radius:4px;resize:vertical}'
+'.hl-notev{margin-top:6px;white-space:pre-wrap;font-size:13.5px}.hl-empty{color:#666;font-size:13px;line-height:1.6}'
+'.hl-rep{margin:5px 0 0 14px;padding:3px 8px;border-left:3px solid #bbb;background:#f6f6f2;font-size:12.5px;border-radius:3px}.hl-x{float:right;cursor:pointer;color:#b55;font-size:11px;margin-left:8px}'
+'@media print{#hlPanel,#hlTab,#hlNote,#hlTip{display:none!important}body.hlopen{padding-right:0}}';
function hlFile(){ return decodeURIComponent(location.pathname.split('/').pop()); }
function hlLoadAll(){ try{ return JSON.parse(localStorage.getItem(HL_KEY)||'{}')||{}; }catch(e){ return {}; } }
function hlLoad(){ return hlLoadAll()[hlFile()]||[]; }
function hlSave(list){ var d=hlLoadAll(); d[hlFile()]=list; try{ localStorage.setItem(HL_KEY, JSON.stringify(d)); }catch(e){ alert('저장 공간이 막혀 있어 형광펜을 저장하지 못했습니다.'); } hlSyncPush(); }
// 고칠 때는 서버의 최신 것을 먼저 받아 그 위에 내 변경 하나만 얹고 보낸다(다른 사람 것이 덮이지 않게). fn(이 파일의 목록) → 새 목록
function hlMutate(fn, after){
  function go(all){ var f=hlFile(), out=fn((all[f]||[]).slice()); if(!out) out=all[f]||[]; all[f]=out; try{ localStorage.setItem(HL_KEY, JSON.stringify(all)); }catch(e){} hlSyncPush(); hlRenderAll(); if(after) after(); }
  if(!HL_SRV){ go(hlLoadAll()); return; }
  fetch('/api/hl',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){ go((d&&typeof d==='object')?d:hlLoadAll()); }).catch(function(){ go(hlLoadAll()); });
}
// ── 연동(memo_server.py로 열었을 때만): 서버 파일이 기준. 열 때 받고, 20초마다 다시 받고, 쓰면 바로 보낸다
var HL_SRV=(location.protocol==='http:'||location.protocol==='https:');
function hlSyncPull(cb){ if(!HL_SRV){ if(cb) cb(false); return; }
  fetch('/api/hl',{cache:'no-store'}).then(function(r){ return r.json(); }).then(function(d){ var s=JSON.stringify(d||{}); var ch=(s!==(localStorage.getItem(HL_KEY)||'{}')); if(ch){ try{ localStorage.setItem(HL_KEY,s); }catch(e){} } if(cb) cb(ch); }).catch(function(){ if(cb) cb(false); }); }
function hlSyncPush(){ if(!HL_SRV) return; fetch('/api/hl',{method:'POST',headers:{'Content-Type':'application/json'},body:localStorage.getItem(HL_KEY)||'{}'}).catch(function(){ alert('서버에 저장하지 못했습니다(서버가 꺼졌나요?). 이 컴퓨터에는 남아 있습니다.'); }); }
function hlEsc(s){ return (''+(s==null?'':s)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
// 로그인 이름 = 쓰는 사람 이름. 사이트(서버)로 들어오면 /api/me 가 이름을 주고, 이름마다 색이 정해져 고정된다(각색 문서와 같은 규칙)
var HL_LOGIN='';
var USER_PAL=['#f2c94c','#e58b8b','#7fb3e6','#8fd19e','#f0a35e','#c39be0','#e6a0c4','#7fd0d0','#b7c66b','#d4a373','#9fb4d6','#f5b7a8'];
function userColorOf(name){ var h=0; for(var i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))>>>0; return USER_PAL[h%USER_PAL.length]; }
function hlUserGet(){ if(HL_LOGIN) return {name:HL_LOGIN, color:userColorOf(HL_LOGIN)}; var u={name:'',color:HL_COLORS[0]}; try{ var s=JSON.parse(localStorage.getItem(HL_USER)||'null'); if(s){ u.name=s.name||''; u.color=s.color||u.color; } }catch(e){} return u; }
function hlUser(){
  if(HL_LOGIN) return {name:HL_LOGIN, color:userColorOf(HL_LOGIN)};
  var n=document.getElementById('hlName'), c=document.getElementById('hlColor'), u=hlUserGet();
  if(n) u.name=n.value; if(c) u.color=c.value;
  try{ localStorage.setItem(HL_USER, JSON.stringify({name:u.name,color:u.color})); }catch(e){}
  return {name:(u.name.trim()||'이름 없음'), color:u.color};
}
function hlLoginInit(cb){ if(!HL_SRV){ cb(); return; } fetch('/api/me',{cache:'no-store'}).then(function(r){ return r.ok?r.json():{}; }).then(function(d){ var n=((d&&d.name)||'').trim(); if(n) HL_LOGIN=n; cb(); }).catch(function(){ cb(); }); }
function hlIndexParas(){
  var w=document.querySelector('.wrap'); if(!w) return;
  var ch=0, pi=0, kids=w.children;
  for(var i=0;i<kids.length;i++){ var el=kids[i];
    if(el.tagName==='H2'&&el.className.indexOf('ch')>=0){ ch=parseInt(el.id.replace('c',''),10); pi=0; continue; }
    if(el.tagName==='P'&&ch>0){ pi++; el.setAttribute('data-hk', ch+':'+pi); }
  }
}
function hlPara(ch,pi){ return document.querySelector('p[data-hk="'+ch+':'+pi+'"]'); }
function hlOffset(p,node,off){ var r=document.createRange(); r.selectNodeContents(p); r.setEnd(node,off); return r.toString().length; }
function hlFromSelection(){
  var sel=window.getSelection(); if(!sel||sel.rangeCount===0||sel.isCollapsed) return null;
  var r=sel.getRangeAt(0);
  function paraOf(n){ while(n&&n.nodeType!==1) n=n.parentNode; return (n&&n.closest)?n.closest('p[data-hk]'):null; }
  var ps=paraOf(r.startContainer), pe=paraOf(r.endContainer); if(!ps||!pe) return null;
  var all=Array.prototype.slice.call(document.querySelectorAll('p[data-hk]'));
  var a=all.indexOf(ps), b=all.indexOf(pe); if(a<0||b<0||b<a) return null;
  var parts=[];
  for(var i=a;i<=b;i++){ var p=all[i], len=p.textContent.length;
    var s=(i===a)?hlOffset(p,r.startContainer,r.startOffset):0;
    var e=(i===b)?hlOffset(p,r.endContainer,r.endOffset):len;
    if(e>s){ var hk=p.getAttribute('data-hk').split(':'); parts.push({ch:parseInt(hk[0],10),pi:parseInt(hk[1],10),s:s,e:e,q:p.textContent.slice(s,e)}); }
  }
  return parts.length?parts:null;
}
function hlWrap(p,s,e,id,color){
  var walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,null,false), pos=0, nodes=[], n;
  while((n=walker.nextNode())){ var L=n.nodeValue.length; if(pos+L>s&&pos<e) nodes.push([n,pos]); pos+=L; if(pos>=e) break; }
  nodes.forEach(function(it){ var t=it[0], base=it[1], L=t.nodeValue.length, a=Math.max(0,s-base), b=Math.min(L,e-base);
    if(b<L) t.splitText(b); if(a>0) t=t.splitText(a);
    var m=document.createElement('mark'); m.className='hl'; m.setAttribute('data-hid',id); m.style.background=color; // 왼쪽 클릭은 아무 일도 없음. 마우스를 올리면 메모가 위에 뜬다
    m.onmouseenter=function(){ hlTipShow(id,m); }; m.onmouseleave=hlTipHide;
    t.parentNode.insertBefore(m,t); m.appendChild(t); });
}
function hlUnwrap(p){ Array.prototype.slice.call(p.querySelectorAll('mark.hl')).forEach(function(m){ var par=m.parentNode; while(m.firstChild) par.insertBefore(m.firstChild,m); par.removeChild(m); }); p.normalize(); }
function hlRenderAll(){
  var seen={}; Array.prototype.slice.call(document.querySelectorAll('p[data-hk] mark.hl')).forEach(function(m){ var p=m.closest('p'); if(p) seen[p.getAttribute('data-hk')]=p; });
  for(var k in seen) hlUnwrap(seen[k]);
  var list=hlLoad(), moved=false;
  list.forEach(function(h){ (h.parts||[]).forEach(function(pt){ var p=hlPara(pt.ch,pt.pi); var ok=!!(p&&p.textContent.slice(pt.s,pt.e)===pt.q);
    if(!ok&&pt.q){ var cand=document.querySelectorAll('p[data-hk^="'+pt.ch+':"]'); for(var i=0;i<cand.length;i++){ var at=cand[i].textContent.indexOf(pt.q); if(at>=0){ p=cand[i]; pt.pi=parseInt(p.getAttribute('data-hk').split(':')[1],10); pt.s=at; pt.e=at+pt.q.length; ok=true; moved=true; break; } } }
    pt.lost=!ok; if(ok) hlWrap(p,pt.s,pt.e,h.id,h.color); }); });
  if(moved) hlSave(list);
  hlPanelRender();
}
// ── 메모를 써야 형광펜이 그어진다. 긁기만 하면 아무 일도 없다.
//    긁은 채 오른쫽 클릭 → 메모 칸 → 글을 쓰고 저장(또는 다른 곳 클릭)하면 그때 형광펜이 그어진다. 빈 채로 닫으면 아무것도 안 남는다.
// ── 되돌리기(Ctrl+Z) · 다시 하기(Ctrl+Shift+Z, Ctrl+Y) — 각 100단계. 내 형광펜·메모만(다른 사람 것은 그대로).
var HL_UNDO=[], HL_REDO=[];
function hlMineJson(){ return JSON.stringify(hlLoad().filter(hlMine)); }
function hlSnap(){ HL_UNDO.push(hlMineJson()); if(HL_UNDO.length>100) HL_UNDO.shift(); HL_REDO.length=0; }
function hlRestore(json){ var mine=JSON.parse(json); hlNoteCancel(); hlMutate(function(list){ return list.filter(function(h){return !hlMine(h);}).concat(mine); }); }
function hlUndo(){ if(!HL_UNDO.length) return; HL_REDO.push(hlMineJson()); if(HL_REDO.length>100) HL_REDO.shift(); hlRestore(HL_UNDO.pop()); }
function hlRedo(){ if(!HL_REDO.length) return; HL_UNDO.push(hlMineJson()); if(HL_UNDO.length>100) HL_UNDO.shift(); hlRestore(HL_REDO.pop()); }
// ── 마우스를 올리면 메모가 위에 뜬다
function hlTipShow(id,m){
  var h=hlLoad().filter(function(v){return v.id===id;})[0]; if(!h) return;
  var tip=document.getElementById('hlTip'); if(!tip){ tip=document.createElement('div'); tip.id='hlTip'; document.body.appendChild(tip); }
  var d=new Date(h.ts);
  tip.innerHTML='<div class="tw">'+hlEsc(h.who||'이름 없음')+' · '+(d.getMonth()+1)+'/'+d.getDate()+(h.note?'':' · 오른쪽 클릭으로 메모 쓰기')+'</div>'+(h.note?hlEsc(h.note):'<span style="color:#bbb">(메모 없음)</span>');
  tip.style.display='block'; tip.style.left='0px'; tip.style.top='0px';
  var rc=m.getBoundingClientRect(), tw=tip.offsetWidth, th=tip.offsetHeight;
  var left=Math.max(6, Math.min(window.scrollX+rc.left, window.scrollX+window.innerWidth-tw-10));
  var top=window.scrollY+rc.top-th-8; if(rc.top-th-8<0) top=window.scrollY+rc.bottom+8;
  tip.style.left=left+'px'; tip.style.top=top+'px';
}
function hlTipHide(){ var tip=document.getElementById('hlTip'); if(tip) tip.style.display='none'; }
function hlBoxEl(){
  var box=document.getElementById('hlNote');
  if(!box){ box=document.createElement('div'); box.id='hlNote'; document.body.appendChild(box);
    box.addEventListener('mousedown',function(e){ e.stopPropagation(); }); box.addEventListener('mouseup',function(e){ e.stopPropagation(); }); box.addEventListener('contextmenu',function(e){ e.stopPropagation(); }); }
  return box;
}
function hlBoxPlace(box,x,y){ var W=Math.min(340, window.innerWidth-24); var left=Math.max(8, Math.min(x, window.scrollX+window.innerWidth-W-16)); box.style.left=left+'px'; box.style.top=(y+6)+'px'; box.style.display='block';
  var ta=document.getElementById('hnTa'); if(ta){ ta.focus(); var L=ta.value.length; try{ ta.setSelectionRange(L,L); }catch(e){} } }
function hlNoteNew(parts,x,y){   // 아직 저장 안 된 새 형광펜의 메모 칸
  var box=hlBoxEl(); if(box.style.display==='block') hlNoteFlush();
  var u=hlUserGet(), q=parts.map(function(p){return p.q;}).join(' … '); if(q.length>90) q=q.slice(0,90)+'…';
  box._id=null; box._pending=parts; box._color=u.color;
  box.innerHTML='<div class="hn-head"><span class="hn-q" style="background:'+hlEsc(u.color)+'">'+hlEsc(q)+'</span><span class="hn-who">'+hlEsc(u.name.trim()||'이름 없음')+'</span></div>'
    +'<div class="hn-colors">'+HL_COLORS.map(function(c){ return '<span class="hl-sw'+(c.toLowerCase()===(u.color||'').toLowerCase()?' me':'')+'" data-c="'+c+'" style="background:'+c+'" onclick="hlPendColor(\''+c+'\')" title="형광펜 색"></span>'; }).join('')+' 색</div>'
    +'<textarea class="hn-ta" id="hnTa" placeholder="메모를 쓰고 저장하면 이 글귀에 형광펜이 그어집니다. 비워 두면 아무것도 안 남습니다"></textarea>'
    +'<div class="hn-btns"><button onclick="hlNoteHide()">저장(형광펜 긋기)</button><button onclick="hlNoteCancel()">취소</button></div>';
  hlBoxPlace(box,x,y);
}
function hlPendColor(c){ var box=document.getElementById('hlNote'); if(!box) return; box._color=c; var qel=box.querySelector('.hn-q'); if(qel) qel.style.background=c;
  Array.prototype.slice.call(box.querySelectorAll('.hl-sw')).forEach(function(s){ s.className='hl-sw'+((s.getAttribute('data-c')||'').toLowerCase()===c.toLowerCase()?' me':''); }); }
function hlNoteCancel(){ var box=document.getElementById('hlNote'); if(!box) return; box._pending=null; box._id=null; box.style.display='none'; }
function hlNoteBox(id,x,y){   // 이미 있는 형광펜의 메모 칸
  var h=hlLoad().filter(function(v){return v.id===id;})[0]; if(!h) return;
  var box=hlBoxEl();
  if(box.style.display==='block'&&(box._pending||(box._id&&box._id!==id))) hlNoteFlush();
  box._pending=null;
  var mine=hlMine(h), q=h.parts.map(function(p){return p.q;}).join(' … '); if(q.length>90) q=q.slice(0,90)+'…';   // 고치기는 쓴 사람만 · 지우기는 누구나(확인) · 남의 것에는 댓글
  var html='<div class="hn-head"><span class="hn-q" style="background:'+hlEsc(h.color)+'">'+hlEsc(q)+'</span><span class="hn-who">'+hlEsc(h.who)+(mine?'':' (다른 사람)')+'</span></div>';
  if(mine){
    html+='<div class="hn-colors">'+HL_COLORS.map(function(c){ return '<span class="hl-sw'+(c.toLowerCase()===(h.color||'').toLowerCase()?' me':'')+'" style="background:'+c+'" onclick="hlColor(\''+id+'\',\''+c+'\')" title="이 형광펜 색 바꾸기"></span>'; }).join('')+' 색</div>';
    html+='<textarea class="hn-ta" id="hnTa" placeholder="메모(캡션)를 여기에. 다른 곳을 누르면 저장됩니다">'+hlEsc(h.note||'')+'</textarea>';
  } else {
    html+='<div class="hn-view">'+(h.note?hlEsc(h.note):'<span style="color:#999">(메모 없음)</span>')+'</div>';
  }
  html+=hlRepsHtml(h)+'<div class="hn-btns"><input type="text" id="hnRep" placeholder="댓글 쓰기 (Enter)" style="flex:1;font-family:inherit;font-size:12.5px;padding:3px 6px" onkeydown="if(event.key===\'Enter\'){hlRepAdd(\''+id+'\',this.value);}"><button onclick="hlRepAdd(\''+id+'\',document.getElementById(\'hnRep\').value)">댓글</button></div>';
  html+='<div class="hn-btns">'+(mine?'<button onclick="hlNoteHide()">저장하고 닫기</button>':'<button onclick="hlNoteHide()">닫기</button>')+'<button onclick="hlDel(\''+id+'\')">형광펜 지우기</button><button onclick="hlOpen();hlFocus(\''+id+'\',false)">패널에서 보기</button></div>';
  box.innerHTML=html; box._id=id; hlBoxPlace(box,x,y);
}
function hlDate(ts){ var d=new Date(ts); return (d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function hlRepsHtml(h){ var reps=h.replies||[]; if(!reps.length) return ''; return '<div class="hn-reps">'+reps.map(function(r,j){ return '<div class="hl-rep" style="border-left-color:'+hlEsc(r.color||'#bbb')+'"><span class="hl-x" onclick="hlRepDel(\''+h.id+'\','+j+')">지우기</span><b>'+hlEsc(r.who)+'</b> <span style="color:#888;font-size:11px">'+hlDate(r.ts)+'</span> '+hlEsc(r.text)+'</div>'; }).join('')+'</div>'; }
function hlRepAdd(id,t){ t=(t||'').trim(); if(!t) return; var u=hlUser(); hlMutate(function(list){ list.forEach(function(h){ if(h.id===id){ h.replies=h.replies||[]; h.replies.push({who:u.name,color:u.color,ts:Date.now(),text:t}); } }); return list; }, function(){ var b=document.getElementById('hlNote'); if(b&&b.style.display==='block'&&b._id===id) hlNoteBox(id, parseInt(b.style.left,10), parseInt(b.style.top,10)-6); }); }
function hlRepDel(id,j){ var h=hlLoad().filter(function(x){return x.id===id;})[0]; if(!h||!(h.replies||[])[j]) return; var r=h.replies[j];
  if(!confirm(hlMine(r)?'내 댓글을 지울까요?':('다른 사람('+r.who+')의 댓글입니다. 정말 지울까요?'))) return; var sig=(r.who||'')+'|'+r.ts;
  hlMutate(function(list){ list.forEach(function(x){ if(x.id===id) x.replies=(x.replies||[]).filter(function(y){ return ((y.who||'')+'|'+y.ts)!==sig; }); }); return list; }, function(){ var b=document.getElementById('hlNote'); if(b&&b.style.display==='block'&&b._id===id) hlNoteBox(id, parseInt(b.style.left,10), parseInt(b.style.top,10)-6); }); }
function hlNoteFlush(){ // 칸에 쓴 글을 저장. 새 형광펜이면 글이 있을 때만 그때 긋는다. 있는 것이면 내 것·바뀐 것만
  var box=document.getElementById('hlNote'), ta=document.getElementById('hnTa'); if(!box||!ta) return;
  if(box._pending){ var t=ta.value.trim(); var parts=box._pending; box._pending=null; if(t) hlCreate(parts, box._color, t); return; }
  if(!box._id) return;
  var h=hlLoad().filter(function(v){return v.id===box._id;})[0]; if(!h||!hlMine(h)) return;
  if((h.note||'')!==ta.value){ hlNote(box._id, ta.value); hlPanelRender(); }
}
function hlNoteHide(){ var box=document.getElementById('hlNote'); if(!box||box.style.display!=='block') return; hlNoteFlush(); box.style.display='none'; box._id=null; box._pending=null; }
function hlColor(id,c){ hlNoteFlush(); hlSnap(); hlMutate(function(list){ list.forEach(function(h){ if(h.id===id&&hlMine(h)) h.color=c; }); return list; }, function(){
  var b=document.getElementById('hlNote'); if(b&&b.style.display==='block') hlNoteBox(id, parseInt(b.style.left,10), parseInt(b.style.top,10)-6); }); }
function hlCreate(parts,color,note){   // 메모가 있을 때만 불린다 — 그때 형광펜이 그어진다
  hlSnap(); var u=hlUser(); color=color||u.color;   // 이름은 묻지 않는다 — 패널 「쓰는 사람」에 적어 두면 그 이름, 아니면 「이름 없음」
  var h={id:'h'+Date.now().toString(36)+Math.floor(Math.random()*1000).toString(36), parts:parts, color:color, who:u.name, note:note||'', ts:Date.now()};
  try{ window.getSelection().removeAllRanges(); }catch(e){}
  hlMutate(function(list){ list.push(h); return list; }); return h;
}
function hlPanelEl(){ var pn=document.getElementById('hlPanel'); if(pn) return pn;
  pn=document.createElement('div'); pn.id='hlPanel'; var u=hlUserGet();
  pn.innerHTML='<div class="hl-head"><b>형광펜 메모</b> <span id="hlCnt" style="font-size:12.5px;opacity:.85"></span><span style="font-size:11.5px;opacity:.8;margin-left:6px">'+(HL_SRV?'연동 중(서버)':'이 컴퓨터에만 저장')+'</span><span class="sp"></span><button onclick="hlWide()" title="패널 넓게/좁게">넓게</button><button onclick="hlClose()">닫기 ✕</button></div>'
   +'<div class="hl-user">'+(HL_LOGIN?'로그인: <b>'+hlEsc(HL_LOGIN)+'</b> <span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:'+hlEsc(u.color)+';vertical-align:middle" title="이름마다 정해진 색"></span>':'쓰는 사람 <input type="text" id="hlName" placeholder="이름" value="'+hlEsc(u.name)+'"> <input type="color" id="hlColor" value="'+hlEsc(u.color)+'" title="내 형광펜 색">')+' <label><input type="checkbox" id="hlOnly" onchange="hlPanelRender()"> 지금 보이는 화만</label></div>'
   +'<div class="hl-tools"><button onclick="hlShowAllFiles()">전체 보기</button><span style="color:#666">긁고 → <b>오른쪽 클릭</b> → 메모를 써서 저장하면 형광펜 · 올리면 메모가 뜸 · Esc = 이 패널 닫기/열기 · Ctrl+Z 되돌리기 / Ctrl+Shift+Z 다시</span></div>'
   +'<div id="hlList" class="hl-list"></div>';
  document.body.appendChild(pn);
  ['hlName','hlColor'].forEach(function(id){ var el=document.getElementById(id); if(!el) return; el.addEventListener('change',function(){ hlUser(); hlPanelRender(); }); el.addEventListener('input',function(){ hlUser(); }); });
  return pn; }
function hlOpen(){ hlPanelEl(); document.body.classList.add('hlopen'); try{ if(localStorage.getItem(HL_WIDE)==='1') document.body.classList.add('hlwide'); localStorage.setItem(HL_OPEN,'1'); }catch(e){} var tab=document.getElementById('hlTab'); if(tab) tab.style.display='none'; hlPanelRender(); }
function hlClose(){ document.body.classList.remove('hlopen'); try{ localStorage.setItem(HL_OPEN,'0'); }catch(e){} var tab=document.getElementById('hlTab'); if(tab) tab.style.display='block'; }
function hlWide(){ var on=document.body.classList.toggle('hlwide'); try{ localStorage.setItem(HL_WIDE,on?'1':'0'); }catch(e){} }
function hlPanelRender(){
  var box=document.getElementById('hlList'); if(!box) return;
  var list=hlLoad().slice().sort(function(a,b){ var x=a.parts[0],y=b.parts[0]; return (x.ch-y.ch)||(x.pi-y.pi)||(x.s-y.s); });
  var only=(document.getElementById('hlOnly')||{}).checked;
  if(only) list=list.filter(function(h){ var h2=document.getElementById('c'+h.parts[0].ch); return h2&&h2.style.display!=='none'; });
  var cnt=document.getElementById('hlCnt'); if(cnt) cnt.textContent='이 파일 '+list.length+'개 · 화 순서';
  if(!list.length){ box.innerHTML='<p class="hl-empty">아직 없습니다.<br>① 본문 글자를 마우스로 긁고 → ② 그 위에서 <b>오른쪽 클릭</b> → ③ 뜨는 칸에 메모를 쓰고 저장(또는 다른 곳 클릭)하면 <b>그때 형광펜</b>이 그어집니다. 비워 두면 아무것도 안 남습니다.<br>형광펜 위에서 오른쪽 클릭하면 그 메모를 고치거나 지울 수 있고, 여기 패널에서도 됩니다. 글귀를 누르면 본문 그 자리로. <b>Esc</b> = 이 패널 닫기/열기.</p>'; return; }
  var html='', lastCh=0;
  list.forEach(function(h){ var pt=h.parts[0]; if(pt.ch!==lastCh){ html+='<div class="hl-ch">'+pt.ch+'화</div>'; lastCh=pt.ch; }
    var q=h.parts.map(function(x){return x.q;}).join(' … '); if(q.length>160) q=q.slice(0,160)+'…';
    var d=new Date(h.ts), lost=h.parts.some(function(x){return x.lost;});
    html+='<div class="hl-item" id="hli-'+h.id+'" style="border-left-color:'+hlEsc(h.color)+'">'
      +'<div class="hl-meta"><b>'+hlEsc(h.who)+'</b><span>'+(d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+'</span>'+(lost?'<span class="hl-lost">자리 못 찾음</span>':'')
      +'<span class="sp"></span><a href="#" onclick="hlGo(\''+h.id+'\');return false;">본문으로</a><a href="#" onclick="hlDel(\''+h.id+'\');return false;" title="'+(hlMine(h)?'내 것 지우기':'다른 사람 것 — 한 번 더 묻습니다')+'">지우기</a></div>'
      +'<div class="hl-q" style="background:'+hlEsc(h.color)+'" onclick="hlGo(\''+h.id+'\')">'+hlEsc(q)+'</div>'
      +(hlMine(h)?'<textarea class="hl-note" placeholder="메모(캡션)를 여기에 — 쓰고 다른 곳을 누르면 저장" onchange="hlNote(\''+h.id+'\',this.value)">'+hlEsc(h.note||'')+'</textarea>':(h.note?'<div class="hl-notev">'+hlEsc(h.note)+'</div>':'<div class="hl-notev" style="color:#aaa">(메모 없음)</div>'))
      +hlRepsHtml(h)+'<div style="display:flex;gap:4px;margin-top:4px"><input type="text" placeholder="댓글 쓰기 (Enter)" style="flex:1;font-family:inherit;font-size:12.5px;padding:3px 6px" onkeydown="if(event.key===\'Enter\'){hlRepAdd(\''+h.id+'\',this.value);}"></div></div>'; });
  box.innerHTML=html;
}
function hlMine(h){ var n=hlUserGet().name.trim(), w=(h.who||'').trim(); return n?(w===n):(w===''||w==='이름 없음'); }   // 내 이름으로 그은 것만 고치고 지운다. 이름을 안 적었으면 이름 없는 것이 내 것
function hlNote(id,v){ var h0=hlLoad().filter(function(x){return x.id===id;})[0]; if(!h0) return; if(!hlMine(h0)){ alert('다른 사람('+h0.who+')의 메모는 고칠 수 없습니다. 댓글로 적어 주세요.'); return; } if((h0.note||'')===v) return;
  hlSnap(); hlMutate(function(list){ var found=false; list.forEach(function(h){ if(h.id===id){ h.note=v; h.edited=Date.now(); found=true; } }); if(!found){ h0.note=v; list.push(h0); } return list; }); }
function hlDel(id){ var h=hlLoad().filter(function(x){return x.id===id;})[0]; if(!h) return; if(!confirm(hlMine(h)?'내 형광펜과 메모를 지울까요? (Ctrl+Z로 되돌릴 수 있습니다)':('다른 사람('+h.who+')이 그은 형광펜입니다. 정말 지울까요?'))) return; hlSnap(); var b=document.getElementById('hlNote'); if(b){ b.style.display='none'; b._id=null; } hlMutate(function(list){ return list.filter(function(x){return x.id!==id;}); }); }
function hlGo(id){
  var m=document.querySelector('mark.hl[data-hid="'+id+'"]');
  if(!m){ alert('본문에서 자리를 찾지 못했습니다(문단이 바뀐 듯). 메모의 글귀로 찾아 주세요.'); return; }
  if(!m.offsetParent){ var h=hlLoad().filter(function(x){return x.id===id;})[0]; var ch=h?h.parts[0].ch:0; location.href=encodeURI(hlFile())+'?hl='+id+'#c'+ch; return; }
  m.scrollIntoView({block:'center'});
  Array.prototype.slice.call(document.querySelectorAll('mark.hl[data-hid="'+id+'"]')).forEach(function(x){ x.classList.add('hl-on'); setTimeout(function(){x.classList.remove('hl-on');},1600); });
}
function hlFocus(id,edit){ var it=document.getElementById('hli-'+id); if(!it) return; it.scrollIntoView({block:'center'}); it.classList.add('hl-on'); setTimeout(function(){it.classList.remove('hl-on');},1600); if(edit){ var ta=it.querySelector('textarea'); if(ta) ta.focus(); } }
// (내보내기·불러오기 없음. 저장은 서버 저장소 하나)
function hlShowAllFiles(){
  var d=hlLoadAll(), rows=[]; for(var f in d) d[f].forEach(function(h){ rows.push([f,h]); });
  rows.sort(function(a,b){ return (a[1].parts[0].ch-b[1].parts[0].ch)||(a[1].parts[0].pi-b[1].parts[0].pi); });
  var box=document.getElementById('hlList'); if(!box) return;
  var cnt=document.getElementById('hlCnt'); if(cnt) cnt.textContent='전체 '+rows.length+'개';
  var html='<p class="hl-empty">모든 파일의 형광펜 · 화 순서. 글귀를 누르면 그 파일의 그 자리로 갑니다. <a href="#" onclick="hlPanelRender();return false;">← 이 파일만 보기</a></p>';
  if(!rows.length) html+='<p class="hl-empty">저장된 형광펜이 없습니다.</p>';
  rows.forEach(function(r){ var f=r[0], h=r[1], pt=h.parts[0]; var q=h.parts.map(function(x){return x.q;}).join(' … '); if(q.length>110) q=q.slice(0,110)+'…';
    html+='<div class="hl-item" style="border-left-color:'+hlEsc(h.color)+'"><div class="hl-meta"><b>'+pt.ch+'화</b><span>'+hlEsc(h.who)+'</span></div><div class="hl-q" style="background:'+hlEsc(h.color)+'" onclick="location.href=\''+encodeURI(f)+'?hl='+h.id+'#c'+pt.ch+'\'">'+hlEsc(q)+'</div>'+(h.note?'<div class="hl-notev">'+hlEsc(h.note)+'</div>':'')+'</div>'; });
  box.innerHTML=html;
}
function hlInit(){
  if(!document.querySelector('h2.ch')) return;
  hlLoginInit(hlInit2);
}
function hlInit2(){
  hlIndexParas();
  var st=document.createElement('style'); st.textContent=HL_CSS; document.head.appendChild(st);
  var tab=document.createElement('div'); tab.id='hlTab'; tab.title='형광펜 메모 패널 열기'; tab.innerHTML='형광펜<br>메모'; tab.onclick=hlOpen; document.body.appendChild(tab);
  var bar=document.querySelector('.bar'); if(bar){ var b=document.createElement('button'); b.textContent='형광펜 메모'; b.title='오른쪽에 형광펜 메모 패널을 열고 닫습니다'; b.onclick=function(){ if(document.body.classList.contains('hlopen')) hlClose(); else hlOpen(); }; bar.appendChild(b); }
  // 긁기만 하면 아무 일도 없다. 오른쪽 클릭: 긁은 채 → 새 메모 칸(글을 써서 저장하면 그때 형광펜) / 형광펜 위 → 그 메모 칸 / 그 외 → 브라우저 기본 메뉴
  document.addEventListener('contextmenu',function(e){
    if(e.target.closest&&(e.target.closest('#hlNote')||e.target.closest('#hlPanel')||e.target.closest('.bar'))) return;
    var sel=window.getSelection(), parts=(sel&&!sel.isCollapsed)?hlFromSelection():null;
    if(parts){ e.preventDefault(); hlNoteNew(parts, e.pageX, e.pageY); return; }
    var m=e.target.closest?e.target.closest('mark.hl'):null;
    if(m){ e.preventDefault(); hlTipHide(); hlNoteBox(m.getAttribute('data-hid'), e.pageX, e.pageY); return; }
  });
  window.addEventListener('scroll',hlTipHide,{passive:true});
  document.addEventListener('mousedown',function(e){ if(e.target.closest&&e.target.closest('#hlNote')) return; hlNoteHide(); });
  // Esc: 메모 칸이 떠 있으면 그것을 닫고(새 것은 취소, 있는 것은 저장), 아니면 오른쪽 패널을 닫기/열기
  document.addEventListener('keydown',function(e){
    var inBox=e.target&&(e.target.tagName==='TEXTAREA'||e.target.tagName==='INPUT');
    if((e.ctrlKey||e.metaKey)&&!inBox&&(e.key==='z'||e.key==='Z'||e.key==='y'||e.key==='Y')){ e.preventDefault(); if(e.shiftKey||e.key==='y'||e.key==='Y') hlRedo(); else hlUndo(); return; }
    if(e.key!=='Escape') return; var b=document.getElementById('hlNote');
    if(b&&b.style.display==='block'){ if(b._pending) hlNoteCancel(); else hlNoteHide(); return; }
    if(document.body.classList.contains('hlopen')) hlClose(); else hlOpen(); });
  hlRenderAll();
  hlSyncPull(function(ch){ if(ch) hlRenderAll(); });
  if(HL_SRV) setInterval(function(){ hlSyncPull(function(ch){ if(ch) hlRenderAll(); }); }, 20000);
  var m=/[?&]hl=([A-Za-z0-9]+)/.exec(location.search);
  if(m){ hlOpen(); setTimeout(function(){ hlGo(m[1]); hlFocus(m[1],false); },150); }
  // 패널은 단추(오른쪽 손잡이·위 「형광펜 메모」)를 눌렀을 때만 연다. 지난번에 열어 두었어도 다시 열지 않는다.
}
/*HL_END*/
"""


def page_html(idx, chapters, total):
    a, b = file_range(idx)
    p = ["<!DOCTYPE html>", '<html lang="ko"><head><meta charset="utf-8">',
         "<title>원작 %d~%d화 — %s</title>" % (a, b, html.escape(TITLE)),
         "<style>%s</style></head><body class=\"read\">" % CSS,
         '<div class="bar">', "<b>원작 %d~%d화</b>" % (a, b),
         '<button id="bRead" onclick="setMode(\'read\')">읽기</button>',
         '<button id="bSrc" onclick="setMode(\'src\')">원문</button>',
         '<button onclick="setSize(-1)" title="글자 작게">가−</button>',
         '<button onclick="setSize(1)" title="글자 크게">가＋</button>',
         '<span class="sp"></span>']
    if idx > 0:
        pa, pb = file_range(idx - 1)
        p.append('<a href="%s">← %d~%d</a>' % (file_name(idx - 1), pa, pb))
    p.append('<a href="원작_INDEX.html">목록</a>')
    if idx < total - 1:
        na, nb = file_range(idx + 1)
        p.append('<a href="%s">%d~%d →</a>' % (file_name(idx + 1), na, nb))
    p.append('<input type="text" id="jin" placeholder="화 번호">')
    p.append('<button onclick="jump()">이동</button></div>')

    p.append('<div class="wrap">')
    p.append("<h1>%s — 원작 %d~%d화</h1>" % (html.escape(TITLE), a, b))
    p.append('<p class="sub">읽기 모드는 잘린 줄을 문장 단위 문단으로 다시 묶은 것입니다. '
             '글자는 하나도 바꾸지 않았습니다. '
             '<span style="color:#1f3a5f">사람 대사</span> · '
             '<span style="color:#1d6b3a">동물 말</span> · '
             '<span style="color:#6b5a3a">속마음</span>은 색으로만 구분합니다. '
             '줄 단위로 대조하려면 <b>원문</b> 버튼을 누르세요. 원본 txt는 수정하지 않았습니다. '
             '<b>형광펜 메모:</b> 글자를 마우스로 긁고 그 위에서 <b>오른쪽 클릭</b> → 메모를 쓰고 저장하면 그때 형광펜이 그어집니다(메모 없이는 안 그어짐). 전체 목록은 위 「형광펜 메모」 단추 또는 <b>Esc</b>.'
             + '</p>')

    short_w = int(full_width_of(chapters) * 0.62)
    for no, body in chapters:
        p.append('<h2 class="ch" id="c%d"><a class="lnk" href="#c%d">#c%d</a>'
                 '<span class="n">%d화</span></h2>' % (no, no, no, no))
        for kind, lines in build_paragraphs(body, short_w):
            p.append(render_paragraph(kind, lines))

    p.append('<a class="top" href="#">↑ 맨 위로</a></div>')
    p.append("<script>%s%s</script></body></html>" % (JS.replace("__LAST__", str(LAST)), HL_JS.replace("__LAST__", str(LAST))))
    return "\n".join(p)


def index_html(nums, total):
    p = ["<!DOCTYPE html>", '<html lang="ko"><head><meta charset="utf-8">',
         "<title>원작 목록 — %s</title>" % html.escape(TITLE), "<style>%s" % CSS,
         """.grid{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0 30px}
.grid a{display:block;width:56px;text-align:center;padding:5px 0;font-size:13px;
        border:1px solid #d4d8dd;background:#fff;color:#2b4a6f;text-decoration:none;border-radius:3px}
.grid a:hover{background:#eef4fb;border-color:#2b6cb0}
h3{font-size:16px;margin:26px 0 6px;color:#2b4a6f}""",
         "</style></head><body class=\"read\">",
         '<div class="bar"><b>원작 목록</b><span class="sp"></span>'
         '<input type="text" id="jin" placeholder="화 번호">'
         '<button onclick="jump()">이동</button></div>',
         '<div class="wrap" style="max-width:980px">',
         "<h1>%s — 원작 1~%d화</h1>" % (html.escape(TITLE), LAST),
         '<p class="sub">총 %d화. 번호를 누르면 해당 회차로 이동합니다.</p>' % len(nums)]

    by = {}
    for n in nums:
        by.setdefault(file_index(n), []).append(n)
    for i in sorted(by):
        a, b = file_range(i)
        p.append("<h3>%d ~ %d화</h3><div class=\"grid\">" % (a, b))
        for n in by[i]:
            p.append('<a href="%s#c%d">%d</a>' % (file_name(i), n, n))
        p.append("</div>")

    p.append("</div><script>%s</script></body></html>" % JS.replace("__LAST__", str(LAST)))
    return "\n".join(p)


def main():
    all_ch = {}
    for fn, style in SOURCES:
        path = os.path.join(SRC_DIR, fn)
        if not os.path.isfile(path):
            print("건너뜀 (없음): %s" % fn)
            continue
        got = parse(path, style)
        print("%-26s  %3d화" % (fn, len(got)))
        for no, body in got:
            if no not in all_ch or len(body) > len(all_ch[no]):
                all_ch[no] = body

    if not all_ch:
        print("회차를 하나도 찾지 못했습니다.")
        return

    nums = sorted(all_ch)
    print("\n합계 %d화  (%d ~ %d)" % (len(nums), nums[0], nums[-1]))
    missing = [n for n in range(nums[0], nums[-1] + 1) if n not in all_ch]
    if missing:
        print("못 찾은 회차 %d개: %s%s"
              % (len(missing), ", ".join(map(str, missing[:25])),
                 " ..." if len(missing) > 25 else ""))

    if not os.path.isdir(OUT_DIR):
        os.makedirs(OUT_DIR)

    total = (LAST - FIRST) // STEP + 1
    buckets = {}
    for n in nums:
        buckets.setdefault(file_index(n), []).append((n, all_ch[n]))

    print("")
    for i in sorted(buckets):
        path = os.path.join(OUT_DIR, file_name(i))
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(page_html(i, buckets[i], total))
        mb = os.path.getsize(path) / 1024.0 / 1024.0
        print("  OK  %-22s %3d화  %.1f MB" % (file_name(i), len(buckets[i]), mb))

    ip = os.path.join(OUT_DIR, "원작_INDEX.html")
    with open(ip, "w", encoding="utf-8", newline="\n") as f:
        f.write(index_html(nums, total))
    print("  OK  원작_INDEX.html")
    print("\n완료:  %s" % ip)


if __name__ == "__main__":
    main()


def build_pages(chapters, out_dir, title):
    """chapters: {회차 번호: 본문}. out_dir 에 원작_NNN-NNN.html 과 원작_INDEX.html 을 쓴다."""
    global LAST, TITLE
    TITLE = title or "원작"
    nums = sorted(chapters)
    if not nums:
        return 0
    LAST = nums[-1]
    os.makedirs(out_dir, exist_ok=True)
    total = (LAST - FIRST) // STEP + 1
    buckets = {}
    for n in nums:
        buckets.setdefault(file_index(n), []).append((n, chapters[n]))
    for i in sorted(buckets):
        with open(os.path.join(out_dir, file_name(i)), "w", encoding="utf-8") as f:
            f.write(page_html(i, buckets[i], total))
    with open(os.path.join(out_dir, "원작_INDEX.html"), "w", encoding="utf-8") as f:
        f.write(index_html(nums, total))
    return len(nums)
