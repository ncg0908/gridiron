"""GM career report: reads the files tests/balance/career.js wrote and prints, per group of leagues, how your team did against the
teams run by the five best computer GMs, how your reputation moved, how often you lost your job, and the league's competitive balance.
usage: python3 tests/balance/career_report.py label=glob [label=glob ...]   e.g. none='/tmp/bal/n1_none_*.json'"""
import json, sys, glob, statistics as st

def o2r(o):  # an old GM rating on the reputation scale (for builds before reputation existed)
    return max(0, min(100, round((o - 55) / .3 if o <= 70 else 50 + (o - 70) / .44)))

def team_stats(rows):
    n = len(rows) or 1
    return {'n': len(rows), 'title': 100 * sum(r['t'] for r in rows) / n, 'gb': 100 * sum(r['gb'] for r in rows) / n,
            'po': 100 * sum(r['po'] for r in rows) / n, 'wp': 100 * sum(r['wp'] for r in rows) / n}

def season_row(s, tid):
    w, l = s['w'][tid], s['l'][tid]
    return {'t': int(s['champ'] == tid), 'gb': int(s['champ'] == tid or s['ru'] == tid), 'po': int(s['seed'][tid] > 0), 'wp': w / max(1, w + l)}

def group(files):
    D = [json.load(open(f)) for f in files]
    you, top, reps, spans, lost, sat, sds, rec, ch, nseas, errs = [], [], {}, [], 0, 0, [], [0, 0], 0, 0, 0
    for d in D:
        S = d['S']; errs += len(d.get('errs', []))
        rv = [s['repAfter'] if s.get('repAfter') is not None else (o2r(s['ovrAfter']) if s.get('ovrAfter') is not None else None) for s in S]
        rv = [x for x in rv if x is not None]
        if rv: spans.append(max(rv + [50]) - min(rv + [50]))
        for i, x in enumerate(rv): reps.setdefault(i, []).append(x)
        for i, s in enumerate(S):
            nseas += 1
            if s['u'] >= 0: you.append(season_row(s, s['u']))
            else: sat += 1
            if s['u'] >= 0 and s.get('uAfter', s['u']) < 0: lost += 1
            ai = sorted([(o, t) for t, o in enumerate(s['gmO']) if o is not None], reverse=True)[:5]
            top += [season_row(s, t) for _, t in ai]
            sds.append(s['sd'])
            if i + 3 < len(S):
                order = sorted(range(len(s['w'])), key=lambda t: s['w'][t])
                for t in order[:4]:
                    rec[1] += 1
                    if any(sorted(range(len(x['w'])), key=lambda q: -x['w'][q]).index(t) < len(x['w']) // 2 for x in S[i + 1:i + 4]): rec[0] += 1
            if i: ch += sum(1 for a, b in zip(S[i - 1]['gmId'], s['gmId']) if a != b)
    return {'you': team_stats(you), 'top': team_stats(top), 'reps': reps, 'spans': spans, 'lost': lost, 'sat': sat, 'sd': st.mean(sds),
            'rec': 100 * rec[0] / max(1, rec[1]), 'ch': ch / max(1, nseas - len(D)), 'leagues': len(D), 'errs': errs}

G = []
for a in sys.argv[1:]:
    lab, pat = a.split('=', 1); fs = sorted(glob.glob(pat))
    if fs: G.append((lab, group(fs)))
print(f"{'':10} {'seasons':>7} {'titles':>7} {'GB apps':>7} {'playoff':>7} {'win %':>6}   rep span (median, min)  lost job  sat out")
for lab, g in G:
    y, t = g['you'], g['top']
    sp = sorted(g['spans'])
    print(f"{lab:10} {y['n']:7} {y['title']:6.1f}% {y['gb']:6.1f}% {y['po']:6.1f}% {y['wp']:5.1f}%   {st.median(sp) if sp else 0:5.0f} {min(sp) if sp else 0:5.0f}            {g['lost']:5} {g['sat']:7}")
    print(f"{'  top-5 AI':10} {t['n']:7} {t['title']:6.1f}% {t['gb']:6.1f}% {t['po']:6.1f}% {t['wp']:5.1f}%")
print("\nreputation by season (mean over leagues; old builds: old GM rating on the same scale)")
for lab, g in G:
    print(f"  {lab:10} " + " ".join(f"{st.mean(g['reps'][i]):3.0f}" for i in sorted(g['reps'])))
print("\nleague balance            team OVR sd   bottom-4 back to top half within 3 yrs   GM changes a season")
for lab, g in G:
    print(f"  {lab:22} {g['sd']:8.2f} {g['rec']:20.1f}% {g['ch']:22.2f}" + (f"   ({g['errs']} errors)" if g['errs'] else ''))
