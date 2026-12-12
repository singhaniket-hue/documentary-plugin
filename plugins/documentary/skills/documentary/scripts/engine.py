#!/usr/bin/env python3
"""Cross-platform runner for the Documentary plugin's Lemo-Opuscar render/audio engine.

Works identically on macOS, Linux, and Windows (PowerShell, cmd, Git Bash) across
OpenAI Codex, Claude Code, and Google Antigravity — with zero external dependencies
(Python 3 stdlib only).

Engine discovery order:
  1. --lib <path> flag
  2. LEMO_OPUSCAR_HOME environment variable
  3. LIB environment variable
  4. Current directory or its Git top-level (if it is a Lemo-Opuscar checkout)
  5. ~/lemo-opuscar (auto-cloned sparsely on `setup` / `status` / `deps`)

Usage:
  python3 engine.py setup|status
  python3 engine.py deps [voice] [music]
  python3 engine.py fetch <voice|hdri|instruments> [lib]
  python3 engine.py still|video|events|readcheck <project_dir> [args...]
  python3 engine.py sheet <out.jpg> <img1> [img2...] [--cols 4] [--w 480]
  python3 engine.py srt <cues.json> <out.srt>
  python3 engine.py mux <video.mp4> <mix.wav> <out.mp4> [fps=30] [grain=2]
  python3 engine.py tts <lines.json> <out_dir>
  python3 engine.py tts-zh|tts-edge <lines.json> <out_dir> [args...]
  python3 engine.py asr <lines.json> <voices_dir> [args...]
  python3 engine.py sampler [args...]
  python3 engine.py py <script.py> [args...]
  python3 engine.py sh <script.sh> [args...]
  python3 engine.py clean-check <project_dir>
  python3 engine.py check-image <image_path> [aspect_w:h]
  python3 engine.py lib-path
"""
import os
import re
import shutil
import subprocess
import sys

DEFAULT_REPO = os.environ.get(
    'LEMO_OPUSCAR_REPO', 'https://github.com/lemomo-ai/lemo-opuscar.git'
)
IS_WIN = os.name == 'nt'
FORBIDDEN_RE = re.compile(r'lemo ?lab|opus 5\.5', re.IGNORECASE)
SKIP_EXTS = {
    '.mp4', '.wav', '.mp3', '.ogg', '.flac', '.jpg', '.jpeg', '.png',
    '.webp', '.gif', '.ttf', '.otf', '.woff', '.woff2', '.onnx', '.bin',
    '.hdr', '.glb', '.gltf', '.pdf', '.zip', '.tar', '.gz',
}
SKIP_DIRS = {'node_modules', '.venv', '.git', 'out'}


def is_lib(path):
    if not path:
        return False
    return (
        os.path.isfile(os.path.join(path, 'AGENTS.md'))
        and os.path.isfile(os.path.join(path, 'core', 'render', 'video.mjs'))
    )


def git_toplevel(cwd):
    try:
        out = subprocess.check_output(
            ['git', 'rev-parse', '--show-toplevel'],
            cwd=cwd,
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        return os.path.abspath(out) if out else None
    except Exception:
        return None


def resolve_lib(explicit_lib, caller_cwd):
    if explicit_lib:
        return os.path.abspath(os.path.expanduser(explicit_lib))
    for env_key in ('LEMO_OPUSCAR_HOME', 'LIB'):
        val = os.environ.get(env_key, '').strip()
        if val:
            return os.path.abspath(os.path.expanduser(val))
    cur = os.path.abspath(caller_cwd)
    if is_lib(cur):
        return cur
    top = git_toplevel(cur)
    if top and is_lib(top):
        return top
    return os.path.abspath(os.path.expanduser(os.path.join('~', 'lemo-opuscar')))


def find_sh():
    if IS_WIN:
        for candidate in (
            r'C:\Program Files\Git\bin\sh.exe',
            r'C:\Program Files\Git\usr\bin\sh.exe',
            r'C:\Program Files (x86)\Git\bin\sh.exe',
        ):
            if os.path.isfile(candidate):
                return candidate
        found = shutil.which('sh')
        if found:
            return found
        sys.stderr.write(
            'ERROR: POSIX sh not found. Install Git for Windows (provides Git Bash sh.exe) '
            'or add sh to PATH.\n'
        )
        sys.exit(2)
    return shutil.which('sh') or '/bin/sh'


def to_posix_path(path_value):
    if not path_value:
        return path_value
    if not IS_WIN:
        return path_value
    norm = path_value.replace('\\', '/')
    m = re.match(r'^([A-Za-z]):/(.*)$', norm)
    if m:
        return f'/{m.group(1).lower()}/{m.group(2)}'
    return norm


def resolve_caller_path(path_value, caller_cwd, lib, allow_nonexistent=False):
    if not path_value:
        return path_value
    expanded = os.path.expanduser(path_value)
    if os.path.isabs(expanded):
        return os.path.abspath(expanded)
    from_caller = os.path.abspath(os.path.join(caller_cwd, expanded))
    from_lib = os.path.abspath(os.path.join(lib, expanded))
    if os.path.exists(from_caller):
        return from_caller
    if os.path.exists(from_lib):
        return from_lib
    if allow_nonexistent:
        return from_caller
    return path_value


def venv_python(lib):
    candidates = [
        os.path.join(lib, '.venv', 'Scripts', 'python.exe'),
        os.path.join(lib, '.venv', 'bin', 'python'),
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    sys.stderr.write(
        f"ERROR: Python .venv not found under '{lib}'. "
        f"Run: python3 {os.path.abspath(__file__)} deps voice music\n"
    )
    sys.exit(2)


def ensure_lib_cloned(lib):
    if is_lib(lib):
        return
    if os.path.exists(lib) and os.listdir(lib):
        sys.stderr.write(
            f"ERROR: '{lib}' exists and is not empty, but is not a Lemo-Opuscar library. "
            "Set LEMO_OPUSCAR_HOME to another folder.\n"
        )
        sys.exit(2)
    if not shutil.which('git'):
        sys.stderr.write('ERROR: git is required to download Lemo-Opuscar.\n')
        sys.exit(2)
    os.makedirs(os.path.dirname(lib) or '.', exist_ok=True)
    print(f'Cloning Lemo-Opuscar (sparse) into {lib} ...')
    r = subprocess.run([
        'git', 'clone', '--quiet', '--depth', '1', '--filter=blob:none',
        '--sparse', '--branch', 'main', DEFAULT_REPO, lib,
    ])
    if r.returncode != 0:
        shutil.rmtree(lib, ignore_errors=True)
        sys.stderr.write('ERROR: git clone of Lemo-Opuscar failed (check network/git).\n')
        sys.exit(r.returncode)
    env = os.environ.copy()
    env['MSYS_NO_PATHCONV'] = '1'
    subprocess.run(
        [
            'git', 'sparse-checkout', 'set', '--no-cone',
            '/*', '!/styles/*/demo/', '!/styleboard/',
            '!/docs/readme/', '!/docs/cover.jpg', '!/styles/*/poster.jpg',
        ],
        cwd=lib,
        env=env,
        stderr=subprocess.DEVNULL,
    )
    subprocess.run(['git', '-C', lib, 'config', 'lemo.managed', 'true'])


def build_env(lib):
    env = os.environ.copy()
    env['LEMO_OPUSCAR_HOME'] = lib.replace('\\', '/')
    env['LIB'] = to_posix_path(lib) if IS_WIN else lib
    env['PYTHONUTF8'] = '1'
    env['PYTHONIOENCODING'] = 'utf-8'
    return env


def run_cmd(cmd, cwd, env):
    proc = subprocess.run(cmd, cwd=cwd, env=env)
    return proc.returncode


def cmd_clean_check(target):
    if not os.path.isdir(target):
        sys.stderr.write(f'ERROR: Project folder not found: {target}\n')
        return 2
    hits = []
    for root, dirs, files in os.walk(target):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fn in files:
            if fn in ('LICENSE', 'CREDITS'):
                continue
            _, ext = os.path.splitext(fn)
            if ext.lower() in SKIP_EXTS:
                continue
            path = os.path.join(root, fn)
            try:
                with open(path, 'r', encoding='utf-8', errors='ignore') as f:
                    for lineno, line in enumerate(f, 1):
                        if re.match(r'^\s*(export\s+)?LIB=', line):
                            continue
                        if FORBIDDEN_RE.search(line):
                            hits.append(f'{path}:{lineno}: {line.strip()}')
            except OSError:
                continue
    if hits:
        print('FOUND forbidden LemoLab / Opus 5.5 references:')
        for h in hits:
            print(f'  {h}')
        return 1
    print(f'OK: no LemoLab or Opus 5.5 references found in {target}')
    return 0


def cmd_check_image(py_exe, img_path, aspect, lib, env):
    code = (
        "import os, sys\n"
        "from PIL import Image\n"
        "path = sys.argv[1]\n"
        "want_s = sys.argv[2] if len(sys.argv) > 2 else ''\n"
        "if not os.path.isfile(path):\n"
        "    print(f'ERROR: file not found: {path}', file=sys.stderr); sys.exit(2)\n"
        "size_b = os.path.getsize(path)\n"
        "if size_b < 8192:\n"
        "    print(f'ERROR: image too small ({size_b} bytes < 8192)', file=sys.stderr); sys.exit(2)\n"
        "with Image.open(path) as im:\n"
        "    w, h = im.size\n"
        "ratio = w / h\n"
        "print(f'OK: {w}x{h} (ratio {ratio:.3f}, {size_b / 1024:.1f} KB) -> {path}')\n"
        "if want_s:\n"
        "    aw, ah = map(float, want_s.split(':'))\n"
        "    want = aw / ah\n"
        "    if abs(ratio / want - 1.0) > 0.05:\n"
        "        print(f'ERROR: aspect {ratio:.3f} outside +-5% of {want_s} ({want:.3f})', file=sys.stderr)\n"
        "        sys.exit(3)\n"
    )
    return run_cmd([py_exe, '-c', code, img_path, aspect], cwd=lib, env=env)


def main():
    raw = sys.argv[1:]
    explicit_lib = None
    if len(raw) >= 2 and raw[0] == '--lib':
        explicit_lib = raw[1]
        raw = raw[2:]
    elif raw and raw[0].startswith('--lib='):
        explicit_lib = raw[0].split('=', 1)[1]
        raw = raw[1:]

    if not raw or raw[0] in ('-h', '--help', 'help'):
        print(__doc__.strip())
        return 0

    cmd = raw[0].lower()
    rest = raw[1:]
    caller_cwd = os.getcwd()
    lib = resolve_lib(explicit_lib, caller_cwd)

    if cmd == 'lib-path':
        print(lib)
        return 0

    if cmd in ('setup', 'status', 'deps'):
        ensure_lib_cloned(lib)
    elif not is_lib(lib):
        sys.stderr.write(
            f"ERROR: Lemo-Opuscar library not found at '{lib}'.\n"
            f"Run `python3 {os.path.abspath(__file__)} setup` to download it automatically, "
            "or set LEMO_OPUSCAR_HOME to an existing checkout.\n"
        )
        return 2

    env = build_env(lib)

    if cmd in ('setup', 'status'):
        sh = find_sh()
        return run_cmd([sh, 'plugin/skills/lemo-opuscar/scripts/setup.sh'], cwd=lib, env=env)

    if cmd == 'deps':
        sh = find_sh()
        return run_cmd([sh, 'plugin/skills/lemo-opuscar/scripts/setup.sh', 'deps', *rest], cwd=lib, env=env)

    if cmd == 'fetch':
        if not rest:
            sys.stderr.write('Usage: engine.py fetch <voice|hdri|instruments> [lib]\n')
            return 2
        sh = find_sh()
        return run_cmd([sh, 'tools/fetch.sh', *rest], cwd=lib, env=env)

    if cmd in ('still', 'video', 'events', 'readcheck'):
        if not rest:
            sys.stderr.write(f'Usage: engine.py {cmd} <project_dir> [args...]\n')
            return 2
        resolved = [resolve_caller_path(rest[0], caller_cwd, lib)]
        i = 1
        while i < len(rest):
            if rest[i] == '--out' and i + 1 < len(rest):
                resolved.append('--out')
                resolved.append(resolve_caller_path(rest[i + 1], caller_cwd, lib, allow_nonexistent=True))
                i += 2
            else:
                resolved.append(rest[i])
                i += 1
        return run_cmd(['node', f'core/render/{cmd}.mjs', *resolved], cwd=lib, env=env)

    if cmd == 'sheet':
        if len(rest) < 2:
            sys.stderr.write('Usage: engine.py sheet <out.jpg> <img1> [img2...] [--cols 4] [--w 480]\n')
            return 2
        py_exe = venv_python(lib)
        resolved = [resolve_caller_path(rest[0], caller_cwd, lib, allow_nonexistent=True)]
        i = 1
        while i < len(rest):
            if rest[i].startswith('-'):
                resolved.append(rest[i])
                if i + 1 < len(rest) and not rest[i + 1].startswith('-'):
                    resolved.append(rest[i + 1])
                    i += 2
                else:
                    i += 1
            else:
                resolved.append(resolve_caller_path(rest[i], caller_cwd, lib))
                i += 1
        return run_cmd([py_exe, 'core/render/sheet.py', *resolved], cwd=lib, env=env)

    if cmd == 'srt':
        if len(rest) < 2:
            sys.stderr.write('Usage: engine.py srt <cues.json> <out.srt>\n')
            return 2
        py_exe = venv_python(lib)
        in_json = resolve_caller_path(rest[0], caller_cwd, lib)
        out_srt = resolve_caller_path(rest[1], caller_cwd, lib, allow_nonexistent=True)
        return run_cmd([py_exe, 'core/render/srt.py', in_json, out_srt], cwd=lib, env=env)

    if cmd == 'mux':
        if len(rest) < 3:
            sys.stderr.write('Usage: engine.py mux <video.mp4> <mix.wav> <out.mp4> [fps=30] [grain=2]\n')
            return 2
        sh = find_sh()
        mux_env = env.copy()
        mux_env.setdefault('LEMO_COLOR', 'bt709')
        mux_args = [
            to_posix_path(resolve_caller_path(rest[0], caller_cwd, lib)),
            to_posix_path(resolve_caller_path(rest[1], caller_cwd, lib)),
            to_posix_path(resolve_caller_path(rest[2], caller_cwd, lib, allow_nonexistent=True)),
            *rest[3:],
        ]
        return run_cmd([sh, 'core/render/mux.sh', *mux_args], cwd=lib, env=mux_env)

    if cmd == 'tts':
        if len(rest) < 2:
            sys.stderr.write('Usage: engine.py tts <lines.json> <out_dir>\n')
            return 2
        py_exe = venv_python(lib)
        return run_cmd([
            py_exe, 'core/tts/tts.py',
            resolve_caller_path(rest[0], caller_cwd, lib),
            resolve_caller_path(rest[1], caller_cwd, lib, allow_nonexistent=True),
        ], cwd=lib, env=env)

    if cmd in ('tts-zh', 'tts-edge'):
        if len(rest) < 2:
            sys.stderr.write('Usage: engine.py tts-zh <lines.json> <out_dir> [args...]\n')
            return 2
        py_exe = venv_python(lib)
        return run_cmd([
            py_exe, 'core/tts/tts_zh.py',
            resolve_caller_path(rest[0], caller_cwd, lib),
            resolve_caller_path(rest[1], caller_cwd, lib, allow_nonexistent=True),
            *rest[2:],
        ], cwd=lib, env=env)

    if cmd == 'asr':
        if len(rest) < 2:
            sys.stderr.write('Usage: engine.py asr <lines.json> <voices_dir> [args...]\n')
            return 2
        py_exe = venv_python(lib)
        return run_cmd([
            py_exe, 'core/tts/asr_check.py',
            resolve_caller_path(rest[0], caller_cwd, lib),
            resolve_caller_path(rest[1], caller_cwd, lib),
            *rest[2:],
        ], cwd=lib, env=env)

    if cmd == 'sampler':
        py_exe = venv_python(lib)
        resolved = []
        for arg in rest:
            if not arg.startswith('-') and os.path.exists(os.path.join(caller_cwd, arg)):
                resolved.append(resolve_caller_path(arg, caller_cwd, lib))
            else:
                resolved.append(arg)
        return run_cmd([py_exe, 'core/audio/sampler.py', *resolved], cwd=lib, env=env)

    if cmd == 'py':
        if not rest:
            sys.stderr.write('Usage: engine.py py <script.py> [args...]\n')
            return 2
        py_exe = venv_python(lib)
        py_env = env.copy()
        prev_pp = py_env.get('PYTHONPATH', '')
        py_env['PYTHONPATH'] = lib + (os.pathsep + prev_pp if prev_pp else '')
        if not rest[0].startswith('-'):
            resolved = [resolve_caller_path(rest[0], caller_cwd, lib), *rest[1:]]
        else:
            resolved = list(rest)
        return run_cmd([py_exe, *resolved], cwd=caller_cwd, env=py_env)

    if cmd == 'sh':
        if not rest:
            sys.stderr.write('Usage: engine.py sh <script.sh> [args...]\n')
            return 2
        sh = find_sh()
        script_path = to_posix_path(resolve_caller_path(rest[0], caller_cwd, lib))
        return run_cmd([sh, script_path, *rest[1:]], cwd=lib, env=env)

    if cmd == 'clean-check':
        if not rest:
            sys.stderr.write('Usage: engine.py clean-check <project_dir>\n')
            return 2
        target = resolve_caller_path(rest[0], caller_cwd, lib)
        return cmd_clean_check(target)

    if cmd == 'check-image':
        if not rest:
            sys.stderr.write('Usage: engine.py check-image <image_path> [aspect_w:h]\n')
            return 2
        py_exe = venv_python(lib)
        img_path = resolve_caller_path(rest[0], caller_cwd, lib)
        aspect = rest[1] if len(rest) > 1 else ''
        return cmd_check_image(py_exe, img_path, aspect, lib, env)

    sys.stderr.write(
        f"Unknown command '{cmd}'. Supported: setup, status, deps, fetch, still, video, "
        "events, readcheck, sheet, srt, mux, tts, tts-zh, tts-edge, asr, sampler, py, sh, "
        "clean-check, check-image, lib-path\n"
    )
    return 2


if __name__ == '__main__':
    sys.exit(main())
