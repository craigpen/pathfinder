"""Rebuild US records in universities.json from the IPEDS downloads (dry run unless --apply).

Part of the US university refresh (see CLAUDE.md, universities.json). Run from a scratch folder:
the downloads (*.json) are written to and read from the current directory, not the repo.
Order: fetch_ipeds.py -> fetch_directory.py -> fetch_completions.py -> averages.py -> build_us.py [--apply]
"""
import os
import json, re, sys, collections
APPLY = '--apply' in sys.argv
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'universities.json')
u = json.load(open(P, encoding='utf-8'))
d = {x['unitid']: x for x in json.load(open('dir2023_full.json'))}
enr = {e['unitid']: e['enrollment_fall'] for e in json.load(open('enr2023.json'))}

tui = collections.defaultdict(dict)
for t in json.load(open('tui2023.json')):
    v = t['tuition_fees_published'] if (t['tuition_fees_published'] or 0) > 0 else t['tuition_fees_ft']
    if v and v > 0:
        tui[t['unitid']][t['tuition_type']] = v
adm = {}
for f in ['adm2023.json', 'adm2024.json']:
    for a in json.load(open(f)):
        if (a['number_applied'] or 0) > 0 and (a['number_admitted'] or -1) >= 0:
            adm[a['unitid']] = a['number_admitted'] / a['number_applied'] * 100

# program name -> CIP prefixes (as strings, 2/4/6 digits of the 6-digit code)
BACH = {
    'Computer Science & IT': ['11'],
    'Data Science & Artificial Intelligence': ['3070', '3071', '110102'],
    'Engineering': ['14'],
    'Engineering – Electrical & Electronic': ['1410', '1447'],
    'Engineering – Mechanical, Aeronautical & Manufacturing': ['1419', '1402', '1436'],
    'Accounting & Finance': ['5203', '5208'],
    'Business & Management Studies': ['52'],
    'Actuarial Science': ['521304'],
    'Hospitality & Leisure Management': ['5209'],
    'Economics & Econometrics': ['4506', '520601'],
    'Biological Sciences': ['26'],
    'Zoology': ['2607'],
    'Marine Sciences': ['261302', '400607'],
    'Chemistry': ['4005'],
    'Physics & Astronomy': ['4008', '4002'],
    'Geology': ['4006'],
    'Environmental Sciences': ['03'],
    'Mathematics': ['27'],
    'Psychology': ['42'],
    'Politics & International Studies': ['4510', '4509'],
    'Anthropology': ['4502'],
    'Archaeology': ['4503'],
    'Social Work': ['4407'],
    'Linguistics': ['1601'],
    'Communications & Media Studies': ['09', '10'],
    'Art & Design': ['5004', '5007'],
    'Performing Arts': ['5005', '5003'],
    'Music': ['5009'],
    'Architecture': ['04'],
    'Education': ['13'],
    'Agriculture': ['0100', '0101', '0102', '0103', '0104', '0105', '0106', '0107', '0108', '0109', '0110', '0111', '0112', '0199', '1403'],
    'Nursing': ['5138'],
    'Health & Clinical Sciences': ['51'],
    'Public Health': ['5122'],
    'Pharmacy & Pharmacology': ['5120'],
}
PROF = {  # need the professional doctorate itself
    'Medicine': ['5112', '5119'],
    'Dentistry': ['5104'],
    'Veterinary Medicine': ['0180', '5124'],
    'Law': ['2201'],
    'Pharmacy & Pharmacology': ['5120'],
}

def cip(c):
    return f'{c:06d}'

def awards(path):
    per = collections.defaultdict(collections.Counter)
    for uid, code, n in json.load(open(path)):
        if code and code != 99 and (n or 0) > 0:
            per[uid][code] += n
    return per
bach, prof = awards('comp_bach.json'), awards('comp_prof.json')

def program_list(uid):
    progs = set()
    by_prog = collections.Counter()
    for code, n in bach.get(uid, {}).items():
        s = cip(code)
        for prog, prefixes in BACH.items():
            if any(s.startswith(p) for p in prefixes):
                by_prog[prog] += n
    progs |= {p for p, n in by_prog.items() if n >= 1 and p not in PROF}
    for code, n in prof.get(uid, {}).items():
        s = cip(code)
        for prog, prefixes in PROF.items():
            if any(s.startswith(p) for p in prefixes):
                progs.add(prog)
    if by_prog.get("Pharmacy & Pharmacology", 0) >= 1:
        progs.add('Pharmacy & Pharmacology')
    return sorted(progs)

def norm(s):
    return re.sub(r'[^a-z0-9]', '', s.lower().replace('&', 'and').replace('-', ' '))
idx = {}
for uid, x in d.items():
    idx.setdefault((norm(x['inst_name']), x['state_abbr']), uid)
for uid, x in d.items():  # names as this script writes them (suffix dropped, " (ST)" added)
    clean = re.sub(r'-(Main Campus|Campus Immersion)$', '', x['inst_name'])
    idx.setdefault((norm(clean), x['state_abbr']), uid)
    idx.setdefault((norm(f"{clean} ({x['state_abbr']})"), x['state_abbr']), uid)
idx[(norm('Georgia Institute of Technology'), 'GA')] = 139755

CONTROL = {1: 'Public', 2: 'Private not-for-profit', 3: 'Private for-profit'}
def tier(r):
    return 'Very selective' if r < 15.5 else 'Selective' if r < 40.5 else 'Less selective'
def clean_name(n):
    return re.sub(r'-(Main Campus|Campus Immersion)$', '', n)

existing = {}
for i, x in enumerate(u):
    if x['country'] == 'us':
        uid = idx.get((norm(x['name']), x.get('state')))
        existing[uid] = i

added, prog_changes = [], []
for uid, x in d.items():
    if uid in existing:
        continue
    basic = x.get('cc_basic_2021') or 0
    nbach = sum(bach.get(uid, {}).values())
    if (x['institution_level'] == 4 and x['inst_control'] in (1, 2) and not (1 <= basic <= 14)
            and (enr.get(uid) or 0) >= 1000 and nbach >= 50 and x['state_abbr'] not in ('PR', 'GU', 'VI', 'MP', 'AS', 'FM', 'MH', 'PW')):
        t = tui.get(uid, {})
        ins, out = t.get(3) or t.get(4), t.get(4) or t.get(3)
        r = adm.get(uid)
        rec = {
            'name': clean_name(x['inst_name']), 'country': 'us', 'state': x['state_abbr'],
            'city': f"{x['city']}, {x['state_abbr']}", 'type': CONTROL[x['inst_control']], 'qs_rank': '',
            'acceptance_rate': f'{r:.1f}' if r is not None else '', 'student_pop': str(enr[uid]),
            'tuition': out, 'tuition_instate': ins, 'tuition_outofstate': out,
            'language': 'English', 'strengths': [], 'selectivity': tier(r) if r is not None else 'Less selective',
            'programs': program_list(uid), 'control': CONTROL[x['inst_control']],
        }
        b = bach.get(uid, {})
        relig = sum(n for c, n in b.items() if cip(c)[:2] in ('38', '39'))
        if not rec['programs'] and relig >= 0.8 * sum(b.values()):
            continue   # seminaries: degrees almost all in theology/religious studies
        if r is None:
            rec['admission_note'] = 'Open admission (no application cutoff reported)'
        added.append(rec)

for uid, i in existing.items():
    x = u[i]
    new = program_list(uid) if uid else None
    if new:
        prog_changes.append((x['name'], sorted(set(x['programs']) - set(new)), sorted(set(new) - set(x['programs']))))
        x['programs'] = new

names = collections.Counter(r['name'] for r in u + added)
dups = [n for n, c in names.items() if c > 1]
print('existing US', len(existing), '| added', len(added), '| duplicate names', dups[:10])
pc = collections.Counter(p for r in [u[i] for i in existing.values()] + added for p in r['programs'])
print(pc.most_common())
for n, rm, ad in prog_changes[:8]:
    print(n, '| removed', rm, '| added', ad)
if APPLY:
    for r in added:  # disambiguate same-named schools in different states
        if names[r['name']] > 1:
            r['name'] = f"{r['name']} ({r['state']})"
    u += sorted(added, key=lambda r: r['name'].lower())
    # one record per line, compact: keeps the file small and diffs readable
    open(P, 'w', encoding='utf-8', newline='\n').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=True, separators=(',', ':')) for r in u) + '\n]\n')
    print('wrote', len(u))
