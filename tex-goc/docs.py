"""Chuyển tài liệu LaTeX (lý thuyết / công thức) sang HTML cho mục Khóa học -> Lý thuyết / Công thức.
Đầu ra: docs.json  {kind: {grade: {title, toc:[[id,level,text]], html}}}"""
import re, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build
from build import tikz_svg, attach_uri, esc

build.PRE = build.PRE.replace(r'\usepackage{tkz-tab}', r'\usepackage{tkz-tab}\usepackage{tkz-euclide}\usetikzlibrary{intersections,patterns.meta,decorations.pathmorphing}\usepgfplotslibrary{fillbetween}\usepackage{tikz-3dplot}')

SRC = os.path.join(build.SRC, 'docs_src')
OUT = sys.argv[1] if len(sys.argv) > 1 else '../docs.json'

COL = {'red': '#c0392b', 'blue': '#1f4fb0', 'violet': '#7b2a9a', 'purple': '#7b2a9a', 'green': '#1e7a3a', 'magenta': '#b0268a',
       'orange': '#c06000', 'black': '#111', 'gray': '#555', 'teal': '#0f6b6b', 'brown': '#7a4a1a', 'cyan': '#0b7a99'}
def color(spec):
    base = spec.split('!')[0].strip()
    c = COL.get(base, '#1f4fb0')
    if '!' in spec and 'black' in spec: c = {'#1f4fb0': '#1a3c80', '#c0392b': '#8b1f1f'}.get(c, c)
    return c

MATHENV = 'equation|equation\\*|align|align\\*|gather|gather\\*|multline|multline\\*|eqnarray|eqnarray\\*'

def find_close(s, i):
    """s[i]=='{' -> index of matching '}'"""
    d = 0
    for j in range(i, len(s)):
        c = s[j]
        if c == '\\': continue
        if c == '{' and (j == 0 or s[j-1] != '\\'): d += 1
        elif c == '}' and (j == 0 or s[j-1] != '\\'):
            d -= 1
            if d == 0: return j
    return len(s) - 1

def arg(s, i):
    """skip spaces, read {..} at i; return (content, next_index)"""
    while i < len(s) and s[i] in ' \t\n': i += 1
    if i < len(s) and s[i] == '{':
        j = find_close(s, i); return s[i+1:j], j + 1
    return '', i

def opt(s, i):
    while i < len(s) and s[i] in ' \t\n': i += 1
    if i < len(s) and s[i] == '[':
        d = 0
        for j in range(i, len(s)):
            if s[j] == '[': d += 1
            elif s[j] == ']':
                d -= 1
                if d == 0: return s[i+1:j], j + 1
    return None, i

def env_end(s, name, start):
    rx = re.compile(r'\\(begin|end)\{' + re.escape(name) + r'\}')
    d = 0
    for m in rx.finditer(s, start):
        d += 1 if m.group(1) == 'begin' else -1
        if d == 0: return m.start(), m.end()
    return len(s), len(s)

class Doc:
    def __init__(self):
        self.toc = []; self.n = 0; self.labels = {}; self.eqn = 0; self.chap = 0
    def hid(self):
        self.n += 1; return f'd{self.n}'

    def heading(self, level, title):
        title = re.sub(r'\\color\{[^}]*\}', '', title)
        h = self.conv(title).strip()
        txt = re.sub(r'<[^>]+>', '', h).strip()
        if level == 2:
            self.chap += 1
            pre = f'<span class="dch">Chương {self.chap}</span>'
        else: pre = ''
        i = self.hid(); self.toc.append([i, level, txt])
        return f'<h{level} id="{i}" class="dh{level}">{pre}{h}</h{level}>'

    def math(self, m):
        m = re.sub(r'\\label\{([^}]*)\}', '', m)
        return esc(m)

    def conv(self, s):
        out = []; i = 0; n = len(s); buf = []
        def flush():
            if buf: out.append(self.text(''.join(buf))); buf.clear()
        while i < n:
            c = s[i]
            if c == '$':
                flush()
                if s.startswith('$$', i):
                    j = s.find('$$', i + 2); j = n if j < 0 else j
                    out.append('\\[' + self.math(s[i+2:j]) + '\\]'); i = j + 2; continue
                j = i + 1
                while j < n and not (s[j] == '$' and s[j-1] != '\\'): j += 1
                out.append('$' + self.math(s[i+1:j]) + '$'); i = j + 1; continue
            if c == '\\':
                if s.startswith('\\[', i):
                    flush(); j = s.find('\\]', i + 2); j = n if j < 0 else j
                    out.append('\\[' + self.math(s[i+2:j]) + '\\]'); i = j + 2; continue
                if s.startswith('\\(', i):
                    flush(); j = s.find('\\)', i + 2); j = n if j < 0 else j
                    out.append('$' + self.math(s[i+2:j]) + '$'); i = j + 2; continue
                m = re.match(r'\\([A-Za-z]+\*?)', s[i:])
                if not m:
                    if s.startswith('\\\\', i):
                        flush(); _, k = opt(s, i + 2); out.append('<br>'); i = k; continue
                    buf.append(s[i:i+2]); i += 2; continue
                cmd = m.group(1); k = i + len(m.group(0))
                if cmd == 'begin':
                    flush(); name, k2 = arg(s, k)
                    a, b = env_end(s, name, i)
                    inner = s[k2:a]
                    out.append(self.env(name, inner)); i = b; continue
                if cmd in ('chapter', 'chapter*', 'section', 'section*', 'subsection', 'subsection*', 'subsubsection', 'subsubsection*', 'paragraph'):
                    flush(); t, k2 = arg(s, k)
                    lvl = {'chapter': 2, 'section': 3, 'subsection': 4, 'subsubsection': 5, 'paragraph': 6}[cmd.rstrip('*')]
                    if lvl == 6: out.append('<p class="dpar"><b>' + self.conv(t) + '</b></p>')
                    else: out.append(self.heading(lvl, t))
                    i = k2; continue
                if cmd == 'textcolor':
                    flush(); col, k2 = arg(s, k); body, k3 = arg(s, k2)
                    if re.search(r'\\(chapter|section|subsection)', body):
                        out.append(self.conv(body))
                    else: out.append(f'<span style="color:{color(col)}">' + self.conv(body) + '</span>')
                    i = k3; continue
                if cmd in ('textbf', 'textit', 'emph', 'underline', 'fbox', 'boxed', 'textsf', 'texttt', 'mbox', 'text', 'large', 'huge', 'Large', 'LARGE'):
                    if cmd in ('large', 'huge', 'Large', 'LARGE'): i = k; continue
                    flush(); body, k2 = arg(s, k)
                    tag = {'textbf': ('<b>', '</b>'), 'textit': ('<i>', '</i>'), 'emph': ('<i>', '</i>'), 'underline': ('<u>', '</u>'),
                           'fbox': ('<span class="dbx">', '</span>'), 'boxed': ('<span class="dbx">', '</span>')}.get(cmd, ('', ''))
                    out.append(tag[0] + self.conv(body) + tag[1]); i = k2; continue
                if cmd == 'includegraphics':
                    flush(); _, k2 = opt(s, k); p, k3 = arg(s, k2)
                    uri = attach_uri(p)
                    out.append(f'<figure class="fg"><img alt="Hình vẽ" src="{uri}"></figure>' if uri else '<div class="fgx">[Hình vẽ đang cập nhật]</div>')
                    i = k3; continue
                if cmd == 'eqref' or cmd == 'ref':
                    flush(); lab, k2 = arg(s, k); out.append(f'({self.labels.get(lab, "?")})'); i = k2; continue
                if cmd in ('label', 'vspace', 'hspace', 'setcounter', 'shorthandoff', 'pagestyle', 'thispagestyle', 'lfoot', 'rfoot', 'cfoot', 'definecolor', 'pgfplotsset', 'usetikzlibrary'):
                    a1, k2 = arg(s, k)
                    if cmd in ('setcounter', 'definecolor'): _, k2 = arg(s, k2)
                    if cmd == 'definecolor': _, k2 = arg(s, k2)
                    i = k2; continue
                if cmd in ('noindent', 'centering', 'raggedright', 'newpage', 'clearpage', 'bigskip', 'medskip', 'smallskip', 'tableofcontents', 'fancyhf', 'par', 'hfill', 'quad', 'qquad', 'small', 'normalsize', 'bfseries', 'itshape', 'color', 'renewcommand', 'item'):
                    if cmd == 'color': _, k = arg(s, k)
                    if cmd == 'renewcommand':
                        _, k = arg(s, k); _, k = arg(s, k)
                    if cmd in ('quad', 'qquad'): buf.append('&emsp;')
                    if cmd == 'par': buf.append('\n\n')
                    i = k; continue
                buf.append(s[i:k]); i = k; continue
            if c == '%' and (i == 0 or s[i-1] != '\\'):
                j = s.find('\n', i); i = n if j < 0 else j + 1; continue
            buf.append(c); i += 1
        flush()
        return ''.join(out)

    def text(self, t):
        t = esc(t)
        t = t.replace('\\%', '%').replace('\\&amp;', '&amp;').replace('\\_', '_').replace('\\#', '#').replace('\\ ', ' ')
        t = t.replace('---', '—').replace('--', '–').replace('~', '&nbsp;').replace('``', '“').replace("''", '”')
        t = t.replace('\\ldots', '…').replace('\\dots', '…')
        t = t.replace('{', '').replace('}', '')
        t = re.sub(r'\n\s*\n', '<br class="pb">', t)
        return t

    def items(self, inner):
        """split list body into top-level \\item chunks"""
        res, d, pos, started = [], 0, 0, False
        for m in re.finditer(r'\\begin\{[^}]*\}|\\end\{[^}]*\}|\\item\b(\[[^\]]*\])?', inner):
            t = m.group(0)
            if t.startswith('\\begin'): d += 1
            elif t.startswith('\\end'): d -= 1
            elif d == 0:
                if started: res.append((lab, inner[pos:m.start()]))
                started = True; pos = m.end(); lab = (m.group(1) or '')[1:-1] if m.group(1) else None
        if started: res.append((lab, inner[pos:]))
        pre = inner[:inner.find('\\item')] if '\\item' in inner else ''
        return pre, res

    def env(self, name, inner):
        base = name.rstrip('*')
        if re.fullmatch(MATHENV, name):
            lab = re.search(r'\\label\{([^}]*)\}', inner)
            body = self.math(inner)
            if lab and not name.endswith('*'):
                self.eqn += 1; self.labels[lab.group(1)] = self.eqn
                return f'\\[\\begin{{{base}*}}{body}\\tag{{{self.eqn}}}\\end{{{base}*}}\\]'
            return f'\\[\\begin{{{base}*}}{body}\\end{{{base}*}}\\]' if base in ('align', 'gather', 'multline') else '\\[' + body + '\\]'
        if name in ('tikzpicture',):
            code = '\\begin{tikzpicture}' + inner + '\\end{tikzpicture}'
            code = code.replace('\\shorthandoff{"}', '')
            uri = tikz_svg(code)
            return f'<figure class="fg"><img alt="Hình vẽ" src="{uri}"></figure>' if uri else '<div class="fgx">[Hình vẽ]</div>'
        if name in ('itemize', 'enumerate'):
            o = None
            if inner.lstrip().startswith('['):
                o, k = opt(inner, 0); inner = inner[k:]
            pre, its = self.items(inner)
            fmt = None
            if name == 'enumerate':
                lab = o or ''
                if 'Bài tập' in lab: fmt = 'Bài tập {n}.'
                elif 'Câu' in lab: fmt = 'Câu {n}.'
                elif 'Ví dụ' in lab: fmt = 'Ví dụ {n}.'
                elif '\\alph' in lab: fmt = '{a})'
                elif '\\Alph' in lab: fmt = '{A}.'
                else: fmt = '{n}.'
            lis = []
            for k, (lb, body) in enumerate(its):
                if name == 'itemize': mark = ''
                else: mark = fmt.format(n=k+1, a='abcdefghij'[k % 10], A='ABCDEFGHIJ'[k % 10])
                if lb: mark = self.conv(lb)
                lis.append(f'<li>{"<span class=dlm>"+mark+"</span>" if mark else ""}<div class="dli">{self.conv(body)}</div></li>')
            cls = 'dul' if name == 'itemize' else 'dol'
            return self.conv(pre) + f'<ul class="{cls}">' + ''.join(lis) + '</ul>'
        if name in ('center',):
            return '<div class="ctr">' + self.conv(inner) + '</div>'
        if name in ('figure', 'table'):
            _, k = opt(inner, 0)
            return '<div class="dfig">' + self.rows(inner[k:]) + '</div>'
        if name == 'minipage':
            _, k = opt(inner, 0); w, k = arg(inner, k)
            return '<div class="dmp">' + self.conv(inner[k:]) + '</div>'
        if name in ('tcolorbox', 'mybox', 'mybox2'):
            _, k = opt(inner, 0)
            return '<div class="dbox">' + self.conv(inner[k:]) + '</div>'
        if name in ('multicols',):
            c, k = arg(inner, 0)
            return f'<div class="dcols">' + self.conv(inner[k:]) + '</div>'
        if name in ('tabular', 'tabularx', 'longtable', 'array'):
            k = 0
            if name == 'tabularx': _, k = arg(inner, k)
            _, k = opt(inner, k); _, k = arg(inner, k)
            return self.table(inner[k:])
        if name == 'document':
            return self.conv(inner)
        return self.conv(inner)

    def rows(self, inner):
        # group consecutive minipages into a flex row
        h = self.conv(inner)
        return re.sub(r'((?:<div class="dmp">.*?</div>\s*(?:&emsp;|\s|<br class="pb">)*){2,})', lambda m: '<div class="drow">' + m.group(1) + '</div>', h, flags=re.S) if False else '<div class="drow">' + h + '</div>'

    def table(self, body):
        body = re.sub(r'\\(hline|cline\{[^}]*\}|toprule|midrule|bottomrule)', '', body)
        rows = [r for r in re.split(r'\\\\(?:\[[^\]]*\])?', body) if r.strip()]
        out = []
        for r in rows:
            cells = build.split_amp(r)
            tds = []
            for ccell in cells:
                ccell = ccell.strip(); span = ''
                mm = re.match(r'\\multicolumn\{(\d+)\}\{[^}]*\}\{(.*)\}$', ccell, re.S)
                if mm: span = f' colspan="{mm.group(1)}"'; ccell = mm.group(2)
                ccell = re.sub(r'\\makecell\{(.*)\}$', r'\1', ccell, flags=re.S)
                tds.append(f'<td{span}>{self.conv(ccell)}</td>')
            out.append('<tr>' + ''.join(tds) + '</tr>')
        return '<div class="tbw"><table class="tb dtb">' + ''.join(out) + '</table></div>'

def convert(path, title):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'(?<!\\)%.*', '', s)
    s = re.sub(r'\\setlength\s*\{?\\[A-Za-z]+\}?\s*\{[^}]*\}', '', s)
    s = s.split('\\begin{document}', 1)[1].split('\\end{document}', 1)[0]
    # \textcolor{red}{\section{...}} -> \section{...}
    d = Doc()
    html = d.conv(s)
    html = re.sub(r'(<br class="pb">\s*){2,}', '<br class="pb">', html)
    html = re.sub(r'(?:<br>\s*)+(</div>|</li>)', r'\1', html)
    return {'title': title, 'toc': d.toc, 'html': html}

if __name__ == '__main__':
    os.makedirs(build.FIG, exist_ok=True)
    docs = {
        'cong-thuc': {'9': convert(os.path.join(SRC, 'congthuctoan9.tex'), 'Tóm tắt công thức Toán 9')},
        'ly-thuyet': {'12': convert(os.path.join(SRC, 'tonghop12.tex'), 'Lý thuyết Toán 12 – Kiến thức nền tảng')},
    }
    json.dump(docs, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
    for k, v in docs.items():
        for g, dd in v.items(): print(k, g, len(dd['html']), len(dd['toc']), dd['html'].count('fgx'))
