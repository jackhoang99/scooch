"""
Makes Scooch's sounds from plain sine waves, so they're ours and tiny.
Run `python3 scripts/sounds.py` after changing one; it rewrites assets/sounds/*.wav.
"""
import math, random, struct, wave, os

RATE = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')


def tone(freq, length, vol=0.5, attack=0.004, decay=8.0, to=None, bright=0.0):
    """A soft bell: quick fade in, then dies away. `to` slides the pitch, `bright` adds an overtone."""
    n = int(RATE * length)
    out, phase = [], 0.0
    for i in range(n):
        t = i / RATE
        f = freq if to is None else freq + (to - freq) * (i / n)
        phase += 2 * math.pi * f / RATE
        env = min(1.0, t / attack) * math.exp(-decay * t)
        s = math.sin(phase) + bright * math.sin(2 * phase)
        out.append(vol * env * s / (1 + bright))
    return out


def noise(length, vol=0.3, peak=0.4):
    """A breath of air: filtered noise that swells and fades."""
    n, out, low = int(RATE * length), [], 0.0
    for i in range(n):
        x = i / n
        env = (x / peak) if x < peak else (1 - x) / (1 - peak)
        low += 0.12 * (random.uniform(-1, 1) - low)
        out.append(vol * env * low * 3)
    return out


def mix(*parts):
    """(start seconds, samples) pairs laid on top of each other."""
    n = max(int(at * RATE) + len(s) for at, s in parts)
    out = [0.0] * n
    for at, s in parts:
        o = int(at * RATE)
        for i, v in enumerate(s):
            out[o + i] += v
    return out


def save(name, samples):
    # A few milliseconds of fade at the end, so nothing clicks.
    tail = int(RATE * 0.006)
    for i in range(min(tail, len(samples))):
        samples[-1 - i] *= i / tail
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, s)) * 32767)) for s in samples))


random.seed(7)
os.makedirs(OUT, exist_ok=True)
# Picking an option (chips, stickers): barely there. Tabs and plain taps stay silent, like Hinge.
save('tap', tone(1900, 0.04, vol=0.22, decay=90, to=1500))
# Saving, reacting, stamping a sticker: a bubble popping.
save('pop', tone(520, 0.09, vol=0.5, decay=40, to=1250, bright=0.2))
# Sending a message or an ask: a quick rise, off it goes.
save('send', mix((0, tone(600, 0.16, vol=0.38, decay=22, to=1500)), (0, noise(0.12, vol=0.08))))
# Someone else wrote: two soft notes.
save('receive', mix((0, tone(1175, 0.18, vol=0.32, decay=18, bright=0.15)), (0.085, tone(1568, 0.3, vol=0.3, decay=12, bright=0.15))))
# Good news (they said yes, the table is up, the photo is posted): a bright two-note "that's right".
save('success', mix(
    (0, tone(1319, 0.2, vol=0.32, decay=14, bright=0.25)),
    (0.075, tone(1760, 0.42, vol=0.36, decay=8, bright=0.25)),
))
# You're in: Scooch's version of a match, the one big moment. A rising run that rings out with a sparkle on top.
save('match', mix(
    (0.00, tone(784, 0.4, vol=0.28, decay=9, bright=0.3)),
    (0.08, tone(988, 0.4, vol=0.28, decay=9, bright=0.3)),
    (0.16, tone(1175, 0.4, vol=0.28, decay=9, bright=0.3)),
    (0.26, tone(1568, 1.1, vol=0.36, decay=3.5, bright=0.3)),
    (0.26, tone(2349, 0.9, vol=0.1, decay=5)),
    (0.40, tone(3136, 0.5, vol=0.06, decay=9)),
))
# A card flicked away.
save('swipe', noise(0.18, vol=0.22, peak=0.3))
# Something went wrong: two low notes going down, gentle, not alarming.
save('error', mix((0, tone(392, 0.16, vol=0.35, decay=14, bright=0.3)), (0.12, tone(311, 0.25, vol=0.35, decay=11, bright=0.3))))
print('sounds written to', os.path.abspath(OUT))
