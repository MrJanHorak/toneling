"""Extracts bare melodies from public-domain tune books for src/content/tunes.json.

Input: the ABC folders inside the music21 wheel (pip download --no-deps music21==10.5.3).
Only pitch and duration are kept. Ornaments, bowings, chords and layout are dropped, and
everything besides the melody is arranged in src/game/arrange.ts.

    python3 -I import_tunes.py CORPUS_DIR candidates            list what passes the audit
    python3 -I import_tunes.py CORPUS_DIR build PICKS OUT.json  write the picked ids

essenFolksong is excluded on purpose: its license allows non-commercial use only.
"""
import glob, json, os, re, sys, unicodedata
from fractions import Fraction as F

BOOKS = {
    "ryansMammoth": ("Ryan's Mammoth Collection", 1883, "US", "United States"),
    "oneills1850": ("O'Neill's Music of Ireland", 1903, "IE", "Ireland"),
    "airdsAirs": ("Aird's Selection of Airs", 1782, "GB", "Scotland"),
    "miscFolk/northumbrianminstrelsyopus.abc": ("Northumbrian Minstrelsy", 1882, "GB", "Northumbria"),
}
MAJOR = [0, 2, 4, 5, 7, 9, 11]
MINOR = [0, 2, 3, 5, 7, 8, 10]
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
KP = {  # Krumhansl-Kessler profiles
    "major": [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
    "minor": [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
}
# meter: (bar length in whole notes, felt beats per bar)
METERS = {"C|": ("2/2", F(1), 2), "2/4": ("2/4", F(1, 2), 2), "6/8": ("6/8", F(3, 4), 2),
          "3/4": ("3/4", F(3, 4), 3), "9/8": ("9/8", F(9, 8), 3)}

# Spelling and capitals only, where the source file has a slip.
TITLES = {
    "The Dublin Boy's": "The Dublin Boys",
    "Rory O'more": "Rory O'More",
    "My Love She's but a Lassie yet": "My Love She's but a Lassie Yet",
    "My Dearie an thou die": "My Dearie an Thou Die",
    "I'll Touzle your Kurchy": "I'll Touzle Your Kurchy",
    "The Maid At The Churn": "The Maid at the Churn",
    "The Rambler From Clare": "The Rambler from Clare",
}

class Reject(Exception):
    pass

def parse_key(text):
    m = re.fullmatch(r"([A-G])([#b]?)\s*(m|min|minor|maj|major)?", text.strip(), re.I)
    if not m or not m[1].isupper():
        raise Reject("key")
    minor = (m[3] or "").lower() in ("m", "min", "minor")
    return (PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]]) % 12, "minor" if minor else "major"

def signature(tonic, mode):
    major = (tonic + 3) % 12 if mode == "minor" else tonic
    n = (major * 7) % 12
    n = n - 12 if n > 6 else n
    order = "FCGDAEB"
    return {k: 1 for k in order[:n]} if n >= 0 else {k: -1 for k in order[::-1][:-n]}

TOKEN = re.compile(r"""
 (?P<skip>"[^"]*"|\{[^}]*\}|![^!]*!|\\\n|[~.uvTHJLMOPRS)\s`]|\((?!\d)) |
 (?P<tuplet>\(3(?!:)) |
 (?P<bar>:\|\]?|\|:|::|:\|:|\|\||\|\]|\[\||\|[12]|\[[12]|\|) |
 (?P<note>(?P<acc>\^|_|=)?(?P<name>[A-Ga-g])(?P<oct>[,']*)(?P<len>\d*/*\d*)) |
 (?P<rest>[z](?P<rlen>\d*/*\d*)) | (?P<tie>-) | (?P<broken>[<>])
""", re.X)

def length(s):
    if not s:
        return F(1)
    m = re.fullmatch(r"(\d*)(/*)(\d*)", s)
    num = F(int(m[1] or 1))
    if not m[2]:
        return num
    return num / (int(m[3]) if m[3] else 2 ** len(m[2]))

def parse_first_strain(body, unit, sig):
    """Returns (notes, bar lengths) of the first strain. Notes are [midi|None, whole-note fraction]."""
    cur, bars, acc, pos = [], [], {}, 0
    tuplet = 0
    broken = None
    tie = False
    while pos < len(body):
        m = TOKEN.match(body, pos)
        if not m:
            raise Reject("token " + body[pos])
        pos = m.end()
        if m["skip"]:
            continue
        if m["bar"]:
            acc = {}
            b = m["bar"]
            if b in ("|1", "[1", "|2", "[2"):
                raise Reject("first ending")  # kept simple: no alternative endings
            if cur:
                bars.append(sum(d for _, d in cur) - sum(bars))
                if bars[-1] == 0:
                    bars.pop()
                # "|:" after a pickup opens the strain, any other double bar closes it.
                if b != "|" and len(bars) > 1:
                    return cur, bars
            continue
        if m["tuplet"]:
            tuplet = 3
            continue
        if m["tie"]:
            tie = True
            continue
        if m["broken"]:
            if not cur or broken:
                raise Reject("broken")
            up = m["broken"] == ">"
            cur[-1][1] *= F(3, 2) if up else F(1, 2)
            broken = F(1, 2) if up else F(3, 2)
            continue
        dur = length(m["len"] if m["note"] else m["rlen"]) * unit
        if tuplet:
            dur *= F(2, 3)
            tuplet -= 1
        if broken:
            dur *= broken
            broken = None
        if m["rest"]:
            cur.append([None, dur])
            continue
        name = m["name"]
        base = 60 + PC[name.upper()] + (12 if name.islower() else 0)
        base += 12 * (m["oct"].count("'") - m["oct"].count(","))
        slot = (name, m["oct"])
        if m["acc"]:
            acc[slot] = {"^": 1, "_": -1, "=": 0}[m["acc"]]
        midi = base + acc.get(slot, sig.get(name.upper(), 0))
        if tie and cur and cur[-1][0] == midi:
            cur[-1][1] += dur
        else:
            cur.append([midi, dur])
        tie = False
    if not bars:
        raise Reject("no bars")
    return cur, bars

def audit(notes, bars, bar):
    """Drops the pickup and demands exactly 8 bars, each one the length the meter says."""
    pickup = bars[0] if bars[0] < bar else F(0)
    full = bars[1:] if pickup else bars
    if len(full) != 8 or any(b != bar for b in full[:-1]):
        raise Reject("bars")
    # The last bar is often short by the pickup that leads back into the repeat.
    missing = bar - full[-1]
    if missing not in (0, pickup):
        raise Reject("bars")
    rest, t = [], F(0)
    for midi, d in notes:
        if t >= pickup:
            rest.append([midi, d])
        elif t + d > pickup:
            raise Reject("pickup")
        t += d
    rest[-1][1] += missing
    assert sum(d for _, d in rest) == 8 * bar
    return rest

def check_key(notes, tonic, mode):
    pitched = [(m, d) for m, d in notes if m is not None]
    if len(pitched) < 16:
        raise Reject("few notes")
    degrees = {(m - tonic) % 12 for m, _ in pitched}
    scale = MAJOR if mode == "major" else MINOR
    if not degrees <= set(scale):
        raise Reject("chromatic")
    if mode == "major" and not {4, 5, 11} <= degrees or mode == "minor" and not {2, 3, 8} <= degrees:
        raise Reject("signature not proven")
    if (pitched[-1][0] - tonic) % 12:
        raise Reject("final")
    hist = [0.0] * 12
    for m, d in pitched:
        hist[m % 12] += float(d)
    def corr(t, md):
        p = [KP[md][(i - t) % 12] for i in range(12)]
        mh, mp = sum(hist) / 12, sum(p) / 12
        num = sum((a - mh) * (b - mp) for a, b in zip(hist, p))
        return num / (sum((a - mh) ** 2 for a in hist) * sum((b - mp) ** 2 for b in p)) ** 0.5
    best = max(((corr(t, md), t, md) for t in range(12) for md in KP))
    if (best[1], best[2]) != (tonic, mode):
        raise Reject("key-finder disagrees")
    return round(best[0], 3)

def clean_title(t):
    t = re.sub(r"\s*--.*$", "", t).strip().rstrip(".")
    t = re.sub(r"^(The|A|An)\s+(.*)$", r"\1 \2", re.sub(r"^(.*), (The|A|An)$", r"\2 \1", t))
    if t.isupper():
        t = re.sub(r"[A-Za-z]+('[A-Za-z]+)?", lambda m: m[0].capitalize(), t)
    return t

def transcriber(z):
    """Name only. Contact details in the source files are private data and stay out."""
    z = re.sub(r"<[^>]*>|\S*[@:]\S*\.\S+|\(.*?\)|https?\S+|www\.\S+|\*.*$|\d{4,}.*$", " ", z)
    z = re.sub(r"(?i)\"|contributed|transcribed|\bby\b|[,/].*$", " ", z)
    return " ".join(z.split())

def tunes(corpus):
    for key, book in BOOKS.items():
        path = os.path.join(corpus, key)
        for file in sorted([path] if os.path.isfile(path) else glob.glob(path + "/*.abc")):
            for raw in re.split(r"(?m)^(?=X:)", open(file, encoding="utf-8", errors="replace").read())[1:]:
                yield key, book, raw

def main():
    corpus, command = sys.argv[1:3]
    out, seen, why = [], set(), {}
    for source, (book, year, iso, region), raw in tunes(corpus):
        lines = [re.sub(r"(?<!\\)%.*$", "", l) for l in raw.splitlines()]
        head, body, in_body = {}, [], False
        try:
            for l in lines:
                m = re.match(r"([A-Za-z]):(.*)$", l)
                if m and not (in_body and m[1] in "Ww"):
                    if in_body and m[1] in "KMLPV":
                        raise Reject("changes midway")
                    head.setdefault(m[1], m[2].strip())
                    in_body = in_body or m[1] == "K"
                elif in_body and l.strip() and not m:
                    body.append(l)
            if head.get("M") not in METERS:
                raise Reject("meter")
            meter, bar, beats = METERS[head["M"]]
            tonic, mode = parse_key(head.get("K", ""))
            unit = F(head.get("L", "1/8"))
            strain, bars = parse_first_strain("\n".join(body) + "\n", unit, signature(tonic, mode))
            notes = audit(strain, bars, bar)
            fit = check_key(notes, tonic, mode)
            title = clean_title(head["T"])
            title = TITLES.get(title, title)
            pitches = [m for m, _ in notes if m is not None]
            if max(pitches) - min(pitches) > 19:
                raise Reject("range")
            slug = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode().lower().replace("'", "")).strip("-")
            if slug in seen:
                raise Reject("duplicate")
            seen.add(slug)
            beat = bar / beats
            ticks = [[m, d / beat * 192] for m, d in notes]
            if any(t.denominator != 1 for _, t in ticks):
                raise Reject("ticks")
            out.append(dict(id=slug, title=title, book=book, year=year, originCountryIso=iso, regionLabel=region,
                            kind=head.get("R", "").strip().lower(), transcriber=transcriber(head.get("Z", "")),
                            meter=meter, beatsPerBar=beats, keyTonic=tonic, mode=mode,
                            notes=[[m, int(t)] for m, t in ticks], fit=fit))
        except Reject as e:
            why[str(e).split(" ")[0]] = why.get(str(e).split(" ")[0], 0) + 1
    if command == "candidates":
        print(len(out), "pass;", sorted(why.items(), key=lambda x: -x[1]))
        for t in out:
            print(t["id"], "|", t["regionLabel"], t["meter"], t["keyTonic"], t["mode"], t["kind"], t["transcriber"], t["fit"])
    else:
        picks = open(sys.argv[3]).read().split()
        by_id = {t["id"]: t for t in out}
        missing = [p for p in picks if p not in by_id]
        if missing:
            sys.exit(f"not available: {missing}")
        rows = []
        for p in picks:
            t = by_id[p]
            del t["fit"]
            rows.append(json.dumps(t, ensure_ascii=False, separators=(",", ":")))
        open(sys.argv[4], "w").write("[\n" + ",\n".join(rows) + "\n]\n")
        print("wrote", len(rows))

main()
