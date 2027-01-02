"""Puts side.html, the list of all projects, into every page, and count.html, which counts the visits and says so.
Run it after you change one of them or add a page:

    python side.py
    python side.py --knightwalker <folder>     also renews knightwalker/ from a copy of its own website
"""
import pathlib, re, shutil, sys

HERE = pathlib.Path(__file__).resolve().parent
OPEN, CLOSE = '<!-- projects -->', '<!-- /projects -->'
COUNT, COUNTED = '<!-- count -->', '<!-- /count -->'
OLD, NEW = 'https://atlas-xv.github.io/knightwalker/', 'https://darkhorizonproject.com/knightwalker/'


def side(root, page):
    """The list as one page needs it: with the way back to the front page, and its own entry marked."""
    html = (HERE / 'side.html').read_text('utf-8').strip().replace('{root}', root)
    return html.replace(f' data-page="{page}"', ' aria-current="page"') if f' data-page="{page}"' in html else html


def put(path):
    page = path.parent.name if path.parent != HERE else 'home'
    # Nobody knows from which folder the page for lost visitors is shown, so its links start at the top.
    root = '/' if path.name == '404.html' else '../' if path.parent != HERE else './'
    html = path.read_text('utf-8')
    if OPEN not in html:
        return False
    main = 'main' if 'id="main"' in html else 'top'
    mine = re.sub(r' data-page="[^"]*"', '', side(root, 'none' if path.name == '404.html' else page)).replace('{main}', main)
    new = re.sub(re.escape(OPEN) + '.*?' + re.escape(CLOSE), lambda _: f'{OPEN}\n{mine}\n{CLOSE}', html, flags=re.S)
    # A page that counts visits says so at its bottom, so one without a bottom does not count.
    # The pages of Knightwalker promise "no tracking", so nobody is counted there either.
    new = re.sub(' *' + re.escape(COUNT) + '.*?' + re.escape(COUNTED) + '\n', '', new, flags=re.S)
    if page != 'knightwalker' and '  </div>\n</footer>' in new:
        words, script = (HERE / 'count.html').read_text('utf-8').strip().split('\n')
        new = new.replace('  </div>\n</footer>', f'    {COUNT}{words}{COUNTED}\n  </div>\n</footer>')
        new = new.replace('</body>', f'{COUNT}{script}{COUNTED}\n</body>')
    if new != html:
        path.write_text(new, 'utf-8', newline='\n')
    return True


def knightwalker(source):
    """Its website stays as its maker wrote it. Only the address and the list of projects are ours."""
    to = HERE / 'knightwalker'
    if not (source / 'index.html').is_file():
        sys.exit(f'No website in {source}')
    if to.exists():
        shutil.rmtree(to)
    shutil.copytree(source, to, ignore=shutil.ignore_patterns('.git', '.nojekyll', '404.html'))
    for path in to.glob('*.html'):
        html = path.read_text('utf-8').replace(OLD, NEW)
        html, heads = re.subn('</head>', '<link rel="stylesheet" href="../side.css">\n</head>', html, count=1)
        html, bodies = re.subn(r'(<body[^>]*>)', rf'\1\n{OPEN}{CLOSE}', html, count=1)
        if not heads or not bodies:
            sys.exit(f'{path.name} has changed too much: no head or body found')
        path.write_text(html, 'utf-8', newline='\n')


if len(sys.argv) == 3 and sys.argv[1] == '--knightwalker':
    knightwalker(pathlib.Path(sys.argv[2]))
elif len(sys.argv) > 1:
    sys.exit(__doc__)
pages = sorted([*HERE.glob('*.html'), *HERE.glob('*/*.html')])
print('The list is in', sum(put(p) for p in pages if p.name not in ('side.html', 'count.html')), 'pages')
