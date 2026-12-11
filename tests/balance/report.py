"""Balance report: reads the files tests/balance/simulate.js wrote and prints, in plain numbers,
team stats next to real pro football averages, rating drift, development by age, draft outcomes,
trade fairness and GM changes.  usage: python3 tests/balance/report.py out1.json [out2.json ...]"""
import json, sys, statistics as st

# real pro football, per team per game, 2024 regular season (Pro Football Reference league averages;
# sacks: league total / team games; passing yards there are net of sack yards)
PRO = {'points': 22.9, 'total yards': 337.4, 'pass att': 32.7, 'cmp%': 65.4, 'pass yds (net)': 217.6,
       'pass TD': 1.5, 'INT': 0.7, 'rush att': 27.0, 'rush yds': 119.8, 'rush TD': 0.9, 'sacks': 2.4,
       'fumbles lost': 0.5, 'FGA': 2.0, 'FG%': 84.0, 'XP%': 95.8}

D = [json.load(open(f)) for f in sys.argv[1:]]
if not D:
    sys.exit(__doc__)
S_all = [s for d in D for s in d['S']]
tg = sum(s['tg'] for s in S_all)
tot = {}
for s in S_all:
    for k, v in s['tot'].items():
        tot[k] = tot.get(k, 0) + v
pg = lambda k: tot[k] / tg
sack_yds = 6.0  # the sim takes 3 to 9 yards on a sack
ours = {'points': sum(s['pts'] for s in S_all) / tg, 'pass att': pg('att'), 'cmp%': 100 * tot['cmp'] / tot['att'],
        'pass yds (net)': pg('pY') - pg('sk') * sack_yds, 'pass TD': pg('pT'), 'INT': pg('pI'), 'rush att': pg('car'),
        'rush yds': pg('rY'), 'rush TD': pg('rT'), 'sacks': pg('sk'), 'fumbles lost': pg('fuL'), 'FGA': pg('fga'),
        'FG%': 100 * tot['fg'] / max(1, tot['fga']), 'XP%': 100 * tot['xpm'] / max(1, tot['xpa'])}
ours['total yards'] = ours['pass yds (net)'] + ours['rush yds']
print(f"{len(D)} leagues, {len(S_all)} seasons, {S_all[0]['teams']} teams, {S_all[0]['weeks']} weeks")
print("\nper team per game        game    pros   diff")
for k, v in PRO.items():
    print(f"  {k:18} {ours[k]:7.2f} {v:7.2f} {100 * (ours[k] - v) / v:+5.0f}%")

print("\nrating drift (first season -> last season, averaged over leagues)")
first, last = [d['S'][0] for d in D], [d['S'][-1] for d in D]
m = lambda L, f: st.mean(f(s) for s in L)
print(f"  all rostered players    {m(first, lambda s: s['allOvr']):.1f} -> {m(last, lambda s: s['allOvr']):.1f}")
print(f"  team overall            {m(first, lambda s: s['teamOvr']):.1f} -> {m(last, lambda s: s['teamOvr']):.1f}")
print(f"  team overall spread     {m(first, lambda s: s['teamSd']):.2f} -> {m(last, lambda s: s['teamSd']):.2f}")
print(f"  wins spread (sd)        {m(first, lambda s: st.pstdev(s['wins'])):.2f} -> {m(last, lambda s: st.pstdev(s['wins'])):.2f}")
print(f"  players rated 90+       {m(first, lambda s: s['n90']):.0f} -> {m(last, lambda s: s['n90']):.0f}")
print(f"  players rated 80+       {m(first, lambda s: s['n80']):.0f} -> {m(last, lambda s: s['n80']):.0f}")
print("  starters by position (first -> last, lowest and highest season):")
for p in first[0]['stPos']:
    rows = [st.mean(d['S'][i]['stPos'][p] for d in D) for i in range(min(len(d['S']) for d in D))]
    print(f"    {p:3} {rows[0]:.1f} -> {rows[-1]:.1f}   range {min(rows):.1f}-{max(rows):.1f}")

dev = {}
for d in D:
    for a, b in zip(d['S'], d['S'][1:]):
        prev = {x[0]: x for x in a['snap']}
        for x in b['snap']:
            p = prev.get(x[0])
            if p and p[6] and x[6]:
                dev.setdefault(p[2], []).append(x[1] - p[1])
print("\nrating change in a year, by age")
print("  " + "  ".join(f"{a}: {st.mean(v):+.1f}" for a, v in sorted(dev.items()) if len(v) >= 50))

print("\ndraft classes (rating after the rookie season and after the fourth)")
by = {}
for d in D:
    hist = {}
    for s in d['S']:
        for x in s['snap']:
            if x[5]:
                y, rd, pk = x[5]
                hist.setdefault((d['seed'], x[0]), {'rd': rd, 'y': y})[s['year'] - y] = x[1]
    endy = d['S'][-1]['year']
    for h in hist.values():
        if 0 in h and h['y'] + 4 <= endy:
            by.setdefault(h['rd'], []).append((h[0], h.get(3)))
for rd in sorted(by):
    v = by[rd]; a3 = [x[1] for x in v if x[1] is not None]
    print(f"  round {rd}: rookie {st.mean(x[0] for x in v):.1f}, year 4 {st.mean(a3):.1f}, still playing {100 * len(a3) / len(v):.0f}%, 80+ by year 4 {100 * sum(1 for x in a3 if x >= 80) / len(v):.0f}%")

print("\ntrades between computer teams (value by what each player really becomes)")
tr = [t for d in D for t in d['tr'] if not t['user']]
r = [min(max(1, t['tvA']), max(1, t['tvB'])) / max(max(1, t['tvA']), max(1, t['tvB'])) for t in tr]
pr = [min(max(1, t['pvA']), max(1, t['pvB'])) / max(max(1, t['pvA']), max(1, t['pvB'])) for t in tr]
print(f"  {len(tr) / len(S_all):.1f} a season; median fairness {st.median(r):.2f} (1 = even); one side gets under half: {100 * sum(1 for x in r if x < .5) / len(r):.0f}%")
print(f"  as the teams saw it at the time: median {st.median(pr):.2f}; under half: {100 * sum(1 for x in pr if x < .5) / len(pr):.0f}%")

print("\nGM changes")
fired = [g for d in D for g in d['gm'] if g['why'] == 'fired']
print(f"  fired {len(fired) / len(S_all):.2f} a season ({100 * len(fired) / len(S_all) / S_all[0]['teams']:.1f}% of teams), median tenure when fired {st.median(g['ten'] for g in fired) if fired else 0}")
ch, n = 0, 0
for d in D:
    for a, b in zip(d['S'], d['S'][1:]):
        if 'gmT' in a and 'gmT' in b:
            ch += sum(1 for x, y in zip(a['gmT'], b['gmT']) if x != y); n += 1
if n:
    print(f"  all changes (fired, retired, hired away) {ch / n:.2f} a season ({100 * ch / n / S_all[0]['teams']:.1f}% of teams)")
