"""Generalized Cinema Audio Mixer for Prestige Single-Take Documentaries ('__TITLE__').
Supports:
  - Existing user VO recordings (timeline.json mode == 'existing_vo')
  - Generated TTS clips in English or Hinglish (timeline.json mode == 'tts_clips')
  - Optional audio stems from user video clips (CLIP_AUDIO list)
  - Full tactile procedural foley suite driven by events.json['ev']
  - Dark investigative underscore (warm pulsing drone + muted pulse + CC0 VCSL instruments)
  - Smooth sidechain voice ducking, >= 2 dramatic silences, and spectral/RMS QC printout
"""
import json, os, sys
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
_candidates = [
    os.environ.get('LEMO_OPUSCAR_HOME', ''),
    os.environ.get('LIB', ''),
    os.path.abspath(os.path.join(HERE, '..', '..')),
    os.path.expanduser(os.path.join('~', 'lemo-opuscar')),
]
LIB = next((p for p in _candidates if p and os.path.isdir(os.path.join(p, 'core'))), _candidates[2])
if LIB not in sys.path:
    sys.path.insert(0, LIB)

from core.audio import sampler as S
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, brown, norm, compress, limit, add

S.seed(2026)
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))['ev']
DUR = float(TL['dur'])
N = int(round((DUR + 0.15) * SR))
C = TL.get('cues', {})

# Optional user video-clip audio stems (extracted by prep_media.py into assets/clips/<stem>/audio.wav)
# Example: CLIP_AUDIO = [dict(path='assets/clips/interview/audio.wav', t=12.5, gain=0.45, pan=0.0, fade=0.35)]
CLIP_AUDIO = []

# Dramatic silence windows: list of (t_cut, fade_out_s, t_return, fade_in_s) — include >= 2 for contrast!
SILENCE_GATES = []

# Optional diegetic CRT hum windows: list of (t_start, t_end, gain)
CRT_HUMS = []


# -------------------- 1. PRESTIGE TACTILE FOLEY SYNTHESIZERS --------------------

def sfx_paper_slide(dur=0.52):
    tt = t_(dur)
    return norm(bp(noise(dur), 620, 3200, 2) * np.sin(np.pi * tt / dur) ** 1.6)

def sfx_paper_settle(dur=0.42):
    tt = t_(dur)
    air = bp(noise(dur), 320, 1900, 2) * np.sin(np.pi * np.clip(tt / 0.28, 0, 1)) ** 1.6 * env_exp(dur, 0.11)
    th = np.zeros_like(tt)
    s0 = int(0.04 * SR); d2 = dur - 0.04; t2 = t_(d2)
    body = np.sin(2 * np.pi * 102 * t2 * (1 - 0.35 * t2)) * env_exp(d2, 0.032) + lp(noise(d2), 340) * env_exp(d2, 0.018) * 0.45
    th[s0:s0 + len(body)] = body[:len(th) - s0]
    return norm(air * 0.65 + th * 0.58)

def sfx_pin_lock():
    d = 0.075; tt = t_(d)
    tr = bp(noise(d), 2200, 6800, 2) * env_exp(d, 0.0022)
    ring = np.sin(2 * np.pi * 2480 * tt) * env_exp(d, 0.014) * 0.48 + np.sin(2 * np.pi * 1240 * tt) * env_exp(d, 0.018) * 0.35
    return norm(tr * 0.85 + ring)

def sfx_signal_zip(dur=0.44):
    tt = t_(dur); u = tt / dur
    f = 420 + 1850 * (u ** 1.4)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.45
    air = bp(noise(dur), 1400, 4800, 2) * 0.55
    return norm((tone + air) * (np.sin(np.pi * u) ** 1.2))

def sfx_paper_slap(dur=0.38):
    tt = t_(dur)
    slap = bp(noise(dur), 450, 3400, 2) * env_exp(dur, 0.015)
    flutter = bp(noise(dur), 900, 4200, 2) * env_exp(dur, 0.045) * 0.40
    thud = np.sin(2 * np.pi * 118 * tt * (1 - 0.4 * tt)) * env_exp(dur, 0.030) * 0.78
    return norm(slap * 0.95 + flutter + thud)

def sfx_paper_glide(dur=0.78):
    tt = t_(dur)
    return norm(bp(noise(dur), 520, 2600, 2) * np.sin(np.pi * tt / dur) ** 2)

def sfx_key_relay(freq=1950):
    d = 0.090; tt = t_(d)
    tr = bp(noise(d), 1500, 5600, 2) * env_exp(d, 0.0026)
    ping = (np.sin(2 * np.pi * freq * tt) * env_exp(d, 0.014) * 0.58 +
            np.sin(2 * np.pi * (freq * 1.49) * tt) * env_exp(d, 0.009) * 0.30)
    body = np.sin(2 * np.pi * 230 * tt) * env_exp(d, 0.011) * 0.45
    return norm(tr * 0.8 + ping + body)

def sfx_crt_crash():
    d = 0.18; tt = t_(d)
    clk = hp(noise(d), 1700, 2) * env_exp(d, 0.0022)
    rel = np.sin(2 * np.pi * 640 * tt) * env_exp(d, 0.009) * 0.52
    drop = np.sin(2 * np.pi * (185 * np.exp(-tt * 14)) * tt) * env_exp(d, 0.048) * 0.85
    return norm(clk * 0.92 + rel + drop)

def sfx_crt_hum(dur):
    tt = t_(dur)
    hum = (np.sin(2 * np.pi * 120 * tt) * 0.50 +
           np.sin(2 * np.pi * 240 * tt + 0.6) * 0.24 +
           np.sin(2 * np.pi * 360 * tt + 1.3) * 0.10 +
           bp(noise(dur), 900, 2600, 2) * 0.06)
    return norm(hum * np.minimum(1.0, tt / 1.3) * np.minimum(1.0, (dur - tt) / 0.012))

def sfx_pencil_stroke(dur=1.15, seed=1):
    r = np.random.default_rng(seed)
    tt = t_(dur); raw = r.standard_normal(len(tt))
    tooth = bp(raw, 1500, 5600, 2)
    scratch = bp(raw, 720, 1600, 2) * 0.48
    mod = 0.72 + 0.28 * np.sin(2 * np.pi * 6.8 * tt + r.random() * 6) + 0.16 * np.sin(2 * np.pi * 17.5 * tt)
    env = np.minimum(1.0, tt / 0.035) * np.minimum(1.0, (dur - tt) / 0.08)
    return norm((tooth + scratch) * mod * env)

def sfx_year_roll(dur=1.30):
    tt = t_(dur); out = np.zeros_like(tt)
    out += bp(brown(dur), 95, 680, 2) * (np.sin(np.pi * tt / dur) ** 1.7) * 0.85
    for k in range(14):
        u = (k + 0.5) / 14.0
        t_tick = dur * (0.08 + 0.84 * (0.5 - 0.5 * np.cos(u * np.pi)))
        s0 = int(t_tick * SR)
        tk = sfx_pin_lock() * (0.35 + 0.45 * np.sin(u * np.pi))
        e0 = min(len(out), s0 + len(tk))
        out[s0:e0] += tk[:e0 - s0] * 0.45
    return norm(out)

def sfx_odometer_ticks(dur=1.10, count=16):
    tt = t_(dur); out = np.zeros_like(tt)
    for k in range(count):
        u = (k + 0.3) / count
        s0 = int(dur * (u ** 1.15) * SR)
        d = 0.025; t2 = t_(d)
        tk = bp(noise(d), 1800, 5200, 2) * env_exp(d, 0.0025) + np.sin(2 * np.pi * (1450 + k * 25) * t2) * env_exp(d, 0.005) * 0.35
        e0 = min(len(out), s0 + len(tk))
        out[s0:e0] += norm(tk)[:e0 - s0] * (0.35 + 0.55 * (1 - abs(u - 0.5) * 1.4))
    return norm(out)

def sfx_bar_slide(dur=1.15):
    tt = t_(dur); u = np.clip(tt / dur, 0, 1)
    vel = 6 * u * (1 - u)
    return norm(bp(noise(dur), 280, 1500, 2) * vel * 0.72 + lp(brown(dur), 240, 2) * vel * 0.65)

def sfx_arrow_shimmer(dur=1.45):
    tt = t_(dur); u = tt / dur
    f = 587.33 * (1.0 + 0.14 * u)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.18
    return norm((tone + bp(noise(dur), 1200, 3800, 2) * 0.28) * (np.sin(np.pi * u) ** 1.4))

def sfx_phone_chime():
    d = 1.75; tt = t_(d)
    def bell(freq, delay, amp, tau):
        out = np.zeros_like(tt); s0 = int(delay * SR)
        t2 = np.arange(len(tt) - s0) / SR
        att = 1.0 - np.exp(-t2 / 0.012)
        sig = (np.sin(2 * np.pi * freq * t2) * np.exp(-t2 / tau) +
               0.22 * np.sin(2 * np.pi * freq * 2.0 * t2) * np.exp(-t2 / (tau * 0.42)) +
               0.07 * np.sin(2 * np.pi * freq * 3.0 * t2) * np.exp(-t2 / (tau * 0.22)))
        out[s0:] = sig * att * amp
        return out
    return norm(lp(bell(587.33, 0.00, 0.85, 0.50) + bell(880.00, 0.085, 0.95, 0.68), 5000, 2))

def sfx_crane_air(dur=2.0):
    tt = t_(dur)
    return norm(bp(brown(dur), 70, 440, 2) * (np.sin(np.pi * tt / dur) ** 2))

def sfx_sub_impact(freq=58.27, dur=2.4):
    tt = t_(dur)
    f = freq * (1.0 - 0.10 * np.clip(tt / dur, 0, 1))
    sig = (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.72 +
           np.sin(2 * np.pi * np.cumsum(f * 2.0) / SR) * 0.32 +
           np.sin(2 * np.pi * np.cumsum(f * 3.0) / SR) * 0.14)
    return norm(sig * (1.0 - np.exp(-tt / 0.06)) * env_exp(dur, 0.72))


# -------------------- 2. VOICE LAYER (EXISTING VO OR GENERATED TTS CLIPS) --------------------
voice_mono = np.zeros(N, dtype=np.float64)
if TL.get('mode') == 'existing_vo':
    vo_path = os.path.join(HERE, TL['vo_file'])
    y, sr = sf.read(vo_path)
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = soxr.resample(y, sr, SR, quality='HQ')
    y = hp(y, 75, 2)
    e0 = min(N, len(y))
    voice_mono[:e0] = y[:e0]
else:
    for cid, clip in TL.get('clips', {}).items():
        p = os.path.join(HERE, 'out', 'voices', f'{cid}.wav')
        if not os.path.exists(p): continue
        y, sr = sf.read(p)
        if y.ndim > 1: y = y.mean(1)
        if sr != SR: y = soxr.resample(y, sr, SR, quality='HQ')
        y = hp(y, 75, 2)
        s0 = int(round(clip['t0'] * SR))
        e0 = min(N, s0 + len(y))
        voice_mono[s0:e0] += y[:e0 - s0]

voice_mono = compress(voice_mono, thr=0.16, ratio=3.2, att=0.004, rel=0.085)
vo_active = np.abs(voice_mono) > 0.015
vo_rms = np.sqrt(np.mean(voice_mono[vo_active] ** 2)) if np.any(vo_active) else 0.1
target_vo_rms = 10 ** (-17.2 / 20)
if np.any(vo_active):
    voice_mono = voice_mono * (target_vo_rms / max(vo_rms, 1e-6))
voice_buf = np.stack([voice_mono, voice_mono], axis=1)

# Smooth sidechain ducking (~-7.5 dB under active speech -> crisp ~11 dB separation!)
raw_env = np.abs(voice_mono)
vo_env = uniform_filter1d(raw_env, size=int(0.16 * SR))
vo_env = uniform_filter1d(np.maximum(vo_env, uniform_filter1d(raw_env, size=int(0.42 * SR))), size=int(0.22 * SR))
duck = 1.0 - 0.58 * np.clip(vo_env / (target_vo_rms * 0.85), 0.0, 1.0)


# -------------------- 3. AMBIENCE, VIDEO-CLIP STEMS & FOLEY LAYERS --------------------
amb_buf = np.zeros((N, 2), dtype=np.float64)
foley_buf = np.zeros((N, 2), dtype=np.float64)
clip_buf = np.zeros((N, 2), dtype=np.float64)

amb_buf[:, 0] += bp(brown(N / SR), 70, 520, 2)[:N] * 0.0068
amb_buf[:, 1] += bp(brown(N / SR), 70, 520, 2)[:N] * 0.0068

for t0, t1, g in CRT_HUMS:
    add(amb_buf, sfx_crt_hum(max(0.4, t1 - t0)), t0, gain=g, pan=0.0)

for ca in CLIP_AUDIO:
    cp = os.path.join(HERE, ca['path'])
    if not os.path.exists(cp): continue
    y, sr = sf.read(cp)
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = soxr.resample(y, sr, SR, quality='HQ')
    y = hp(y, 90, 2)
    fd = int(float(ca.get('fade', 0.25)) * SR)
    if fd > 0 and len(y) > fd * 2:
        y[:fd] *= np.linspace(0, 1, fd)
        y[-fd:] *= np.linspace(1, 0, fd)
    add(clip_buf, norm(y), float(ca['t']), gain=float(ca.get('gain', 0.14)), pan=float(ca.get('pan', 0.0)))

for idx, ev in enumerate(EV):
    t = float(ev['t']); tp = ev['type']
    g = float(ev.get('gain', 1.0)); pan = float(ev.get('pan', 0.0))
    if tp == 'paper_slide':     add(foley_buf, sfx_paper_slide(), t, gain=0.09 * g, pan=pan)
    elif tp == 'paper_settle':  add(foley_buf, sfx_paper_settle(), t - 0.04, gain=0.16 * g, pan=pan)
    elif tp == 'pin_lock':      add(foley_buf, sfx_pin_lock(), t, gain=0.14 * g, pan=pan)
    elif tp == 'route_trace':   add(foley_buf, sfx_paper_glide(float(ev.get('dur', 1.4))), t, gain=0.065 * g, pan=pan)
    elif tp == 'signal_zip':    add(foley_buf, sfx_signal_zip(float(ev.get('dur', 0.44))), t, gain=0.11 * g, pan=pan)
    elif tp == 'key_L':         add(foley_buf, sfx_key_relay(1860), t, gain=0.18 * g, pan=pan)
    elif tp == 'key_O':         add(foley_buf, sfx_key_relay(2140), t, gain=0.18 * g, pan=pan)
    elif tp == 'crt_crash':     add(foley_buf, sfx_crt_crash(), t, gain=0.25 * g, pan=pan)
    elif tp == 'paper_glide':   add(foley_buf, sfx_paper_glide(float(ev.get('dur', 0.85))), t, gain=0.06 * g, pan=pan)
    elif tp == 'wax_oval':
        add(foley_buf, sfx_pencil_stroke(0.50, seed=22 + idx), t, gain=0.15 * g, pan=pan)
        add(foley_buf, sfx_pencil_stroke(0.62, seed=23 + idx), t + 0.34, gain=0.14 * g, pan=pan + 0.08)
    elif tp == 'year_roll':     add(foley_buf, sfx_year_roll(float(ev.get('dur', 1.30))), t, gain=0.16 * g, pan=pan)
    elif tp == 'arrow_trace':   add(foley_buf, sfx_arrow_shimmer(float(ev.get('dur', 1.45))), t, gain=0.075 * g, pan=pan)
    elif tp == 'arrow_arrive':
        add(foley_buf, S.note('hand_chimes', 'A5', 1.2, vel=0.38), t, gain=0.065 * g, pan=pan)
        add(foley_buf, sfx_pin_lock(), t, gain=0.11 * g, pan=pan)
    elif tp == 'pencil_under':  add(foley_buf, sfx_pencil_stroke(float(ev.get('dur', 1.25)), seed=37 + idx), t, gain=0.16 * g, pan=pan)
    elif tp == 'paper_slap':    add(foley_buf, sfx_paper_slap(), t - 0.015, gain=0.28 * g, pan=pan)
    elif tp == 'bar_slide':     add(foley_buf, sfx_bar_slide(float(ev.get('dur', 1.15))), t, gain=0.13 * g, pan=pan)
    elif tp == 'odometer_tick': add(foley_buf, sfx_odometer_ticks(float(ev.get('dur', 1.10)), count=16), t, gain=0.095 * g, pan=pan)
    elif tp == 'wiki_stroke':   add(foley_buf, sfx_pencil_stroke(0.72, seed=100 + idx), t, gain=0.075 * g, pan=pan)
    elif tp == 'crane_air':     add(foley_buf, sfx_crane_air(float(ev.get('dur', 2.2))), t, gain=0.070 * g, pan=pan)
    elif tp == 'scale_swell':   add(foley_buf, sfx_sub_impact(58.27, 2.6), t, gain=0.15 * g, pan=0.0)
    elif tp == 'phone_dive':    add(foley_buf, sfx_crane_air(2.0), t, gain=0.048 * g, pan=pan)
    elif tp == 'phone_chime':   add(foley_buf, sfx_phone_chime(), t, gain=0.175 * g, pan=pan)


# -------------------- 4. DARK INVESTIGATIVE UNDERSCORE (VCSL + WARM DRONE) --------------------
tt_full = np.arange(N) / SR
drone = np.zeros((N, 2), dtype=np.float64)

def add_warm_pad(t0, t1, freq, gain=0.052):
    s0 = int(t0 * SR); s1 = min(N, int(t1 * SR))
    if s1 <= s0: return
    d = (s1 - s0) / SR
    tt = np.arange(s1 - s0) / SR
    env = np.minimum(1.0, tt / 1.4) * np.minimum(1.0, (d - tt) / 1.6)
    lfo = 0.78 + 0.22 * np.sin(2 * np.pi * 0.42 * tt)
    L = (np.sin(2 * np.pi * freq * tt) * 0.42 +
         np.sin(2 * np.pi * (freq * 2.001) * tt + 0.3) * 0.38 +
         np.sin(2 * np.pi * (freq * 3.000) * tt + 0.8) * 0.16) * env * lfo * gain
    R = (np.sin(2 * np.pi * (freq * 0.9995) * tt + 0.4) * 0.42 +
         np.sin(2 * np.pi * (freq * 1.999) * tt + 0.9) * 0.38 +
         np.sin(2 * np.pi * (freq * 3.002) * tt + 1.4) * 0.16) * env * lfo * gain
    drone[s0:s1, 0] += L
    drone[s0:s1, 1] += R

# Starter warm D3 investigative pad + sparse VCSL cues — customize to match your film's emotional arc!
add_warm_pad(0.4, max(2.0, DUR - 1.0), 146.83, 0.050)

score_events = [
    dict(t=0.80, inst='harp',             pitch='D4', dur=3.8, vel=0.40, pan=-0.20, gain=0.72),
    dict(t=3.50, inst='vibraphone_bowed', pitch='A3', dur=6.0, vel=0.35, pan= 0.16, gain=0.48, attack=1.2, release=1.4),
]

music_raw = S.render(score_events, dur=N / SR, master=False).astype(np.float64)
music_raw = S.room(music_raw.astype(np.float32), size=0.56, mix=0.26, predelay=0.018, damp=0.56).astype(np.float64)
music_raw += drone
music_raw[:, 0] = hp(music_raw[:, 0], 85, 2)
music_raw[:, 1] = hp(music_raw[:, 1], 85, 2)

gate = np.ones(N, dtype=np.float64)
for t_cut, f_out, t_ret, f_in in SILENCE_GATES:
    gc = np.clip((tt_full - t_cut) / max(0.01, f_out), 0, 1)
    gr = np.clip((tt_full - t_ret) / max(0.01, f_in), 0, 1)
    gate *= (1.0 - gc + gc * gr)

end_fade = np.clip((DUR - tt_full) / 0.55, 0, 1)
gate *= end_fade

m_active = np.abs(music_raw[:, 0]) > 0.002
m_rms = np.sqrt(np.mean(music_raw[m_active] ** 2)) if np.any(m_active) else 0.05
target_music_rms = target_vo_rms * (10 ** (-8.0 / 20))
music_buf = music_raw * (target_music_rms / max(m_rms, 1e-6))
music_buf[:, 0] *= gate * duck
music_buf[:, 1] *= gate * duck
clip_buf[:, 0] *= end_fade * duck; clip_buf[:, 1] *= end_fade * duck
amb_buf[:, 0] *= end_fade; amb_buf[:, 1] *= end_fade
foley_buf[:, 0] *= end_fade; foley_buf[:, 1] *= end_fade


# -------------------- 5. MASTER SUM, DIAGNOSTICS & EXPORT --------------------
mix = voice_buf + music_buf + foley_buf + amb_buf + clip_buf
mix[:, 0] = limit(mix[:, 0], ceil=0.88, look=0.005)
mix[:, 1] = limit(mix[:, 1], ceil=0.88, look=0.005)

N_exact = int(round(DUR * SR))
mix = mix[:N_exact].astype(np.float32)
assert np.all(np.isfinite(mix)), 'NaN/Inf detected in audio mix!'

out_wav = os.path.join(HERE, 'out', 'mix.wav')
os.makedirs(os.path.dirname(out_wav), exist_ok=True)
sf.write(out_wav, mix, SR, subtype='PCM_24')

vo_m = voice_buf[:N_exact].mean(1); mu_m = music_buf[:N_exact].mean(1)
vo_db = 20 * np.log10(np.sqrt(np.mean(vo_m[np.abs(vo_m) > 0.01] ** 2)) + 1e-9) if np.any(np.abs(vo_m) > 0.01) else -99.0
mu_db = 20 * np.log10(np.sqrt(np.mean(mu_m[np.abs(mu_m) > 0.001] ** 2)) + 1e-9) if np.any(np.abs(mu_m) > 0.001) else -99.0
spec = np.abs(np.fft.rfft(mu_m)) ** 2
freqs = np.fft.rfftfreq(len(mu_m), 1 / SR)
low_rel_db = 10 * np.log10((spec[(freqs >= 20) & (freqs <= 120)].sum() / (spec[freqs >= 20].sum() + 1e-12)) + 1e-12)
peak_db = 20 * np.log10(np.abs(mix).max() + 1e-9)

print(f'Wrote {out_wav} ({len(mix)/SR:.3f}s @ {SR}Hz stereo)')
print(f'  Voice RMS (active): {vo_db:.1f} dBFS | Music RMS (ducked): {mu_db:.1f} dBFS | Delta: {vo_db - mu_db:.1f} dB')
print(f'  Music 20-120 Hz relative energy: {low_rel_db:.1f} dB | Master peak: {peak_db:.2f} dBFS')
