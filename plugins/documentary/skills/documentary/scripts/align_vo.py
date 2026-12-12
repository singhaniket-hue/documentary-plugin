r"""Align EITHER an existing user VO file OR generated TTS clips (English or Hinglish) to exact acoustic cue onsets.
Outputs: timeline.json, timeline_data.js, cue-sheet.json, out/cues.json, and <slug>.srt.

Usage (Existing VO recording — English or Hinglish):
  python3 "<skill_dir>/scripts/engine.py" py "<skill_dir>/scripts/align_vo.py" "<project_dir>" --vo "<vo.wav|mp3|m4a>" --cues "<cues_spec.json>" --fps 30 --lang en|hinglish

Usage (Generated TTS clips from out/voices/):
  python3 "<skill_dir>/scripts/engine.py" py "<skill_dir>/scripts/align_vo.py" "<project_dir>" --lines "<lines.json>" --cues "<cues_spec.json>" --fps 30 --lang en|hinglish

cues_spec.json schema:
{
  "slug": "my-film",
  "width": 3840, "height": 1646,
  "tail": 3.5,
  "lead": { "b01": 0.7, "b02": 0.8 },               // only used in --lines mode
  "cues": [
    { "name": "ucla", "clip": "b01", "words": ["ucla"], "nth": 0 },
    { "name": "crash", "clip": "b03", "words": ["crash", "crashes", "krash"], "nth": 0 }
  ]
}
"""
import argparse, json, os, re, subprocess
import numpy as np
import soundfile as sf
import soxr


def clean_tok(s):
    return re.sub(r'[^a-z0-9\u0900-\u097f]', '', s.lower())


def refine_onset(y, sr, approx_t, search_back=0.18, search_fwd=0.14):
    """Snap an ASR word start to the true acoustic RMS rise in the waveform."""
    win = int(0.012 * sr)
    hop = int(0.002 * sr)
    t0 = max(0.0, approx_t - search_back)
    t1 = min(len(y) / sr, approx_t + search_fwd)
    s0, s1 = int(t0 * sr), int(t1 * sr)
    if s1 - s0 <= win:
        return round(max(0.0, approx_t), 3)
    seg = y[s0:s1]
    rms = np.array([np.sqrt(np.mean(seg[i:i + win] ** 2)) for i in range(0, len(seg) - win, hop)])
    if len(rms) == 0 or rms.max() < 1e-4:
        return round(max(0.0, approx_t), 3)
    peak_idx = int(np.argmax(rms))
    pre = rms[:peak_idx + 1]
    thr = max(0.006, 0.12 * rms[peak_idx])
    below = np.where(pre < thr)[0]
    onset_idx = int(below[-1]) + 1 if len(below) else int(np.argmin(pre))
    return round(max(0.0, t0 + onset_idx * (hop / sr)), 3)


def find_word_in_list(words_list, aliases, nth=0):
    want = {clean_tok(a) for a in (aliases if isinstance(aliases, list) else [aliases])}
    hits = []
    for w, a, b in words_list:
        ct = clean_tok(w)
        if ct in want or any(x and x in ct for x in want if len(x) >= 4):
            hits.append((max(0.0, float(a)), max(0.0, float(b)), w))
    if len(hits) <= nth:
        raise RuntimeError(f'Cue word {aliases!r} (nth={nth}) not found in ASR words: {[w[0] for w in words_list]}')
    return hits[nth]


def transcribe_file(wav_path, lang):
    from faster_whisper import WhisperModel
    # Use 'small' multilingual model for Hinglish so mixed Hindi+English words transcribe reliably!
    model_name = 'base.en' if lang == 'en' else 'small'
    y, sr = sf.read(wav_path)
    if y.ndim > 1:
        y = y.mean(1)
    y16 = soxr.resample(y, sr, 16000, quality='HQ').astype(np.float32) if sr != 16000 else y.astype(np.float32)
    m = WhisperModel(model_name, device='cpu', compute_type='int8')
    kw = {'language': 'en'} if lang == 'en' else {}
    segs, info = m.transcribe(y16, beam_size=5, word_timestamps=True, **kw)
    words = []
    srt_cues = []
    for s in segs:
        txt = s.text.strip()
        if txt:
            srt_cues.append({'t0': round(s.start, 3), 't1': round(s.end + 0.25, 3), 'text': txt})
        for w in s.words:
            words.append([w.word.strip(), round(w.start, 3), round(w.end, 3)])
    print(f'Transcribed {os.path.basename(wav_path)} ({len(words)} words, model={model_name}, detected={info.language})')
    return y, sr, words, srt_cues


def run_existing_vo(proj, vo_path, spec, fps, lang):
    # Convert any mp3/m4a/wav cleanly to 48 kHz wav working copy inside out/
    out_vo = os.path.join(proj, 'out', 'vo_master_48k.wav')
    os.makedirs(os.path.dirname(out_vo), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', vo_path, '-ar', '48000', '-ac', '1', out_vo], check=True)
    y, sr, words, srt_cues = transcribe_file(out_vo, lang)
    tail = float(spec.get('tail', 2.5))
    dur = round(len(y) / sr + tail, 3)

    cues = {}
    for c in spec.get('cues', []):
        a, b, raw = find_word_in_list(words, c['words'], int(c.get('nth', 0)))
        t_ref = refine_onset(y, sr, a, float(c.get('back', 0.18)), float(c.get('fwd', 0.14)))
        cues[c['name']] = {'word': raw, 't': t_ref, 'frame': int(round(t_ref * fps)), 'end_t': round(b, 3)}

    return {
        'mode': 'existing_vo',
        'vo_file': 'out/vo_master_48k.wav',
        'lang': lang,
        'visual_lang': 'en',
        'fps': fps,
        'width': int(spec.get('width', 3840)),
        'height': int(spec.get('height', 1646)),
        'dur': dur,
        'frames': int(round(dur * fps)),
        'cues': cues,
        'words': words,
    }, srt_cues


def run_tts_lines(proj, lines_path, spec, fps, lang):
    vdir = os.path.join(proj, 'out', 'voices')
    lines = json.load(open(lines_path, encoding='utf-8'))
    dur_map = json.load(open(os.path.join(vdir, 'dur.json'), encoding='utf-8'))
    words_path = os.path.join(vdir, 'words.json')
    words_map = json.load(open(words_path, encoding='utf-8')) if os.path.exists(words_path) else {}

    lead_map = spec.get('lead', {})
    tail = float(spec.get('tail', 3.5))

    cursor = 0.0
    clips = {}
    srt_cues = []
    wav_cache = {}
    for L in lines:
        cid = L['id']
        cursor += float(lead_map.get(cid, 0.85))
        t0 = round(cursor, 3)
        d = float(dur_map[cid])
        t1 = round(t0 + d, 3)
        clips[cid] = {'id': cid, 't0': t0, 't1': t1, 'dur': d, 'text': L['text'], 'sub': L.get('sub', L['text'])}
        srt_cues.append({'t0': t0, 't1': round(t1 + 0.30, 3), 'text': L.get('sub', L['text'])})
        cursor = t1
        y, sr = sf.read(os.path.join(vdir, f'{cid}.wav'))
        wav_cache[cid] = (y.mean(1) if y.ndim > 1 else y, sr)

    dur = round(cursor + tail, 3)
    cues = {}
    for c in spec.get('cues', []):
        cid = c['clip']
        y, sr = wav_cache[cid]
        if c.get('clip_start'):
            win, hop = int(0.010 * sr), int(0.002 * sr)
            rms = np.array([np.sqrt(np.mean(y[i:i + win] ** 2)) for i in range(0, min(len(y) - win, int(0.45 * sr)), hop)])
            idx = int(np.argmax(rms > 0.012)) if np.any(rms > 0.012) else 0
            local = round(idx * hop / sr, 3)
            raw = c['words'][0] if isinstance(c['words'], list) else str(c['words'])
            end_local = round(len(y) / sr, 3)
        else:
            a, end_local, raw = find_word_in_list(words_map[cid], c['words'], int(c.get('nth', 0)))
            local = refine_onset(y, sr, a, float(c.get('back', 0.16)), float(c.get('fwd', 0.14)))
        abs_t = round(clips[cid]['t0'] + local, 3)
        cues[c['name']] = {
            'clip': cid,
            'word': raw,
            'local_s': local,
            't': abs_t,
            'frame': int(round(abs_t * fps)),
            'end_t': round(clips[cid]['t0'] + end_local, 3),
        }

    return {
        'mode': 'tts_clips',
        'lang': lang,
        'visual_lang': 'en',
        'fps': fps,
        'width': int(spec.get('width', 3840)),
        'height': int(spec.get('height', 1646)),
        'dur': dur,
        'frames': int(round(dur * fps)),
        'clips': clips,
        'cues': cues,
    }, srt_cues


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('project_dir')
    ap.add_argument('--vo', help='Existing user voiceover audio file (.wav/.mp3/.m4a)')
    ap.add_argument('--lines', help='TTS lines.json (reads out/voices/*.wav)')
    ap.add_argument('--cues', required=True, help='Path to cues_spec.json')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--lang', default='en', choices=['en', 'hinglish'])
    args = ap.parse_args()

    if bool(args.vo) == bool(args.lines):
        raise SystemExit('Specify exactly one of --vo or --lines')

    proj = os.path.abspath(args.project_dir)
    spec = json.load(open(args.cues, encoding='utf-8'))

    if args.vo:
        tl, srt_cues = run_existing_vo(proj, args.vo, spec, args.fps, args.lang)
    else:
        tl, srt_cues = run_tts_lines(proj, args.lines, spec, args.fps, args.lang)

    os.makedirs(os.path.join(proj, 'out'), exist_ok=True)
    json.dump(tl, open(os.path.join(proj, 'timeline.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    json.dump({'fps': tl['fps'], 'dur': tl['dur'], 'frames': tl['frames'], 'cues': tl['cues']},
              open(os.path.join(proj, 'cue-sheet.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    json.dump(srt_cues, open(os.path.join(proj, 'out', 'cues.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    with open(os.path.join(proj, 'timeline_data.js'), 'w', encoding='utf-8') as f:
        f.write('// Auto-generated by align_vo.py — single source of truth timeline\n')
        f.write('export const TL = ' + json.dumps(tl, indent=2, ensure_ascii=False) + ';\n')

    print(f"\nLocked timeline: DUR = {tl['dur']:.3f}s ({tl['frames']} frames @ {tl['fps']}fps, narration={args.lang}, visuals=en)")
    for k, v in tl['cues'].items():
        print(f"  {k:16s}  word={str(v['word']):14s}  t={v['t']:7.3f}s  frame={v['frame']:5d}")


if __name__ == '__main__':
    main()
