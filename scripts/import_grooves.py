"""Cuts one-to-four-bar drum loops out of the Groove MIDI Dataset for src/content/grooves.json.

Input: the unpacked groove-v1.0.0-midionly.zip (CC BY 4.0, Magenta / Google). Timing is
snapped to a grid, velocities are kept, and pads are mapped to General MIDI drum notes.

    python3 -I import_grooves.py GROOVE_DIR candidates
    python3 -I import_grooves.py GROOVE_DIR build PICKS OUT.json
"""
import csv, json, os, struct, sys

# Roland TD-11 pads to General MIDI, as listed on the dataset page.
PADS = {36: 36, 38: 38, 40: 38, 37: 37, 48: 48, 50: 48, 45: 45, 47: 45, 43: 43, 58: 43,
        46: 46, 26: 46, 42: 42, 22: 42, 44: 44, 49: 49, 55: 49, 57: 49, 52: 49, 51: 51, 59: 51, 53: 53}
PPQ = 192
BEATS = {"4-4": 4, "3-4": 3, "6-8": 2}  # felt beats per bar

def read_hits(path):
    """(quarter position, pad, velocity) for each note-on. Minimal type 0/1 SMF reader."""
    b = open(path, "rb").read()
    _, _, tracks, division = struct.unpack(">IHHH", b[4:14])
    pos, hits = 14, []
    for _ in range(tracks):
        size = struct.unpack(">I", b[pos + 4:pos + 8])[0]
        i, end, tick, status = pos + 8, pos + 8 + size, 0, 0
        pos = end
        while i < end:
            delta = 0
            while True:
                delta = delta << 7 | b[i] & 127
                i += 1
                if not b[i - 1] & 128:
                    break
            tick += delta
            if b[i] & 128:
                status = b[i]
                i += 1
            if status in (0xFF, 0xF0, 0xF7):
                i += status == 0xFF
                n = 0
                while True:
                    n = n << 7 | b[i] & 127
                    i += 1
                    if not b[i - 1] & 128:
                        break
                i += n
            else:
                if status >> 4 == 9 and b[i + 1]:
                    hits.append((tick / division, b[i], b[i + 1]))
                i += 1 if status >> 4 in (12, 13) else 2
    return sorted(hits)

def loops(path, meter):
    """Yields (error, start bar, bars, hits) for each window, on the best fitting grid."""
    hits = [(q / (1.5 if meter == "6-8" else 1), PADS[p], v) for q, p, v in read_hits(path) if p in PADS]
    if not hits:
        return
    per = BEATS[meter]
    grids = [32] if meter == "6-8" else [48, 32, 64]
    for bars in (2, 1) if meter == "4-4" else (2,):
        size = per * bars
        for start in range(1, int(hits[-1][0] // per) - bars):
            a = start * per
            window = [h for h in hits if a - 0.12 <= h[0] < a + size - 0.12]
            if len(window) < 6 * bars:
                continue
            best = None
            for grid in grids:
                snapped = [(round((q - a) * PPQ / grid) * grid, p, v) for q, p, v in window]
                err = sum(abs((q - a) * PPQ - t) for (q, _, _), (t, _, _) in zip(window, snapped)) / len(window) / grid
                if best is None or err < best[0] * 0.8:
                    best = (err, grid, snapped)
            err, grid, snapped = best
            loud = {}
            for t, p, v in snapped:
                loud[t, p] = max(v, loud.get((t, p), 0))
            yield err, start, bars, grid, sorted([t, p, v] for (t, p), v in loud.items())

def quality(hits, meter, bars):
    """Backbeat clarity: a groove must state its meter. Returns None when it doesn't."""
    beats = BEATS[meter] * bars
    at = lambda beat, pads: any(t == beat * PPQ and p in pads for t, p, _ in hits)
    kick, snare = {36}, {37, 38}
    per = BEATS[meter]
    if not all(at(b * per, kick) for b in range(bars)):
        return None
    if any(p in (48, 45, 43, 49) for _, p, _ in hits):  # no fills or crashes inside a loop
        return None
    back = [b * per + k for b in range(bars) for k in {"4-4": (1, 3), "6-8": (1,), "3-4": ()}[meter]]
    if not all(at(b, snare) for b in back):
        return None
    pulse = sum(at(b, {42, 44, 46, 51, 53, 36, 38, 37}) for b in range(beats))
    return pulse / beats if pulse == beats else None

def main():
    root, command = sys.argv[1:3]
    found = []
    for row in csv.DictReader(open(os.path.join(root, "info.csv"))):
        if row["beat_type"] != "beat" or row["time_signature"] not in BEATS:
            continue
        best = None
        for err, start, bars, grid, hits in loops(os.path.join(root, row["midi_filename"]), row["time_signature"]):
            if quality(hits, row["time_signature"], bars) is None:
                continue
            rank = err + (0.03 if bars == 1 else 0)
            if best is None or rank < best[0]:
                best = (rank, err, start, bars, grid, hits)
        if best:
            found.append((row, best))
    if command == "candidates":
        found.sort(key=lambda f: (f[0]["time_signature"], f[0]["style"], f[1][0]))
        for row, (_, err, start, bars, grid, hits) in found:
            print(row["time_signature"], row["style"], row["bpm"], row["midi_filename"].split("/", 1)[1][:28], f"err={err:.2f} bar={start} bars={bars} grid={grid} n={len(hits)}")
        return
    by_path = {row["midi_filename"]: (row, best) for row, best in found}
    out = []
    for line in open(sys.argv[3]):
        name, path = line.split()
        row, (_, _, _, bars, grid, hits) = by_path[path]
        meter = row["time_signature"]
        feel = "triple" if meter == "3-4" else "compound" if meter == "6-8" or grid == 64 else "simple"
        # A 6/8 file counts its tempo in quarters; the game counts dotted quarters.
        bpm = int(row["bpm"]) / (1.5 if meter == "6-8" else 1)
        out.append(json.dumps(dict(id=name, style=row["style"], feel=feel, bpm=round(bpm), beats=BEATS[meter] * bars,
                                   file=path, hits=hits), separators=(",", ":")))
    open(sys.argv[4], "w").write("[\n" + ",\n".join(out) + "\n]\n")
    print("wrote", len(out))

main()
