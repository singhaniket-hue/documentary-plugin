r"""Scaffold a new Prestige Single-Take Documentary project from the skill's templates + self-hosted OFL fonts.
Usage:
  python3 "<skill_dir>/scripts/engine.py" py "<skill_dir>/scripts/scaffold_doc.py" "<project_dir>" --title "My Film" [--slug my-film] [--lang en|hinglish]
"""
import argparse, os, re, shutil, urllib.request

SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMPL_DIR = os.path.join(SKILL_DIR, 'templates')
FONT_CACHE = os.path.join(os.path.expanduser('~'), '.cache', 'documentary-skill', 'fonts')

FONT_SPECS = [
    ('IBM Plex Mono',      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=block'),
    ('Newsreader',         'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,600;6..72,700&display=block'),
    ('Inter',              'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=block'),
    ('Cormorant Garamond', 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&display=block'),
    ('Courier Prime',      'https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=block'),
    ('Cinzel',             'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500&display=block'),
]


def ensure_fonts(target_fonts_dir):
    os.makedirs(target_fonts_dir, exist_ok=True)
    cache_css = os.path.join(FONT_CACHE, 'fonts.css')
    if os.path.exists(cache_css) and len([f for f in os.listdir(FONT_CACHE) if f.endswith('.woff2')]) >= 15:
        for fn in os.listdir(FONT_CACHE):
            shutil.copy2(os.path.join(FONT_CACHE, fn), os.path.join(target_fonts_dir, fn))
        print(f'Copied cached OFL fonts ({len(os.listdir(FONT_CACHE))} files) -> {target_fonts_dir}')
        return

    os.makedirs(FONT_CACHE, exist_ok=True)
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36'}
    css_all = []
    idx = 0
    for name, url in FONT_SPECS:
        css = urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=25).read().decode('utf-8')
        blocks = re.findall(r'/\*\s*latin\s*\*/\s*@font-face\s*\{[^}]+\}', css) or re.findall(r'@font-face\s*\{[^}]+\}', css)
        for b in blocks:
            def repl(m):
                nonlocal idx
                fn = f'font_{idx}.woff2'; idx += 1
                data = urllib.request.urlopen(urllib.request.Request(m.group(1), headers=headers), timeout=25).read()
                with open(os.path.join(FONT_CACHE, fn), 'wb') as f:
                    f.write(data)
                return f'url({fn})'
            css_all.append(re.sub(r'url\((https://[^)]+)\)', repl, b))
        print(f'  Downloaded OFL font: {name} ({len(blocks)} blocks)')
    with open(cache_css, 'w', encoding='utf-8') as f:
        f.write('\n\n'.join(css_all) + '\n')
    for fn in os.listdir(FONT_CACHE):
        shutil.copy2(os.path.join(FONT_CACHE, fn), os.path.join(target_fonts_dir, fn))
    print(f'Self-hosted {idx} OFL woff2 font files -> {target_fonts_dir}')


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('project_dir', help='Target folder for the documentary project')
    ap.add_argument('--title', default='Untitled Documentary')
    ap.add_argument('--slug', default='')
    ap.add_argument('--lang', default='en', choices=['en', 'hinglish'])
    ap.add_argument('--overwrite', action='store_true')
    args = ap.parse_args()

    proj = os.path.abspath(args.project_dir)
    slug = args.slug or re.sub(r'[^a-z0-9-]+', '-', os.path.basename(proj).lower()).strip('-') or 'documentary'

    for sub in ('assets', 'fonts', 'out', 'qa'):
        os.makedirs(os.path.join(proj, sub), exist_ok=True)

    # Copy & personalize templates
    for fn in os.listdir(TMPL_DIR):
        src = os.path.join(TMPL_DIR, fn)
        dst = os.path.join(proj, fn)
        if not os.path.isfile(src):
            continue
        if os.path.exists(dst) and not args.overwrite:
            print(f'  skip existing {fn} (use --overwrite to replace)')
            continue
        txt = open(src, encoding='utf-8').read()
        txt = txt.replace('__TITLE__', args.title).replace('__SLUG__', slug).replace('__LANG__', args.lang)
        with open(dst, 'w', encoding='utf-8', newline='\n') as f:
            f.write(txt)
        print(f'  wrote {fn}')

    ensure_fonts(os.path.join(proj, 'fonts'))
    print(f'\nScaffold ready at: {proj}')
    print(f'  Title: {args.title} | Slug: {slug} | Narration lang: {args.lang} | Visuals: English only')
    print('Next steps:')
    print('  1. Put user photos/scans/videos in assets/ and run scripts/prep_media.py')
    print('  2. Align existing VO or generate TTS + run scripts/align_vo.py')
    print('  3. Customize camera.js, surfaces.js, graphics.js, index.html, mix.py')


if __name__ == '__main__':
    main()
