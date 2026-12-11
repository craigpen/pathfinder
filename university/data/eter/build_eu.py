"""Rebuild European records in universities.json from eter_all.json (dry run unless --apply).

Run from the folder holding eter_all.json (see fetch_eter.py). Keeps every existing European record
(replacing programs and student count with EHESO-based ones where the school matches) and adds each public
institution with at least 1,000 bachelor's/long-degree students, plus listed medical and vet schools.

Programs are inferred from students per broad field of study (ISCED-F), which is coarse:
  - general programs need a minimum number of bachelor's students in the field (RULES)
  - Medicine: long-degree health students (MED_LONG thresholds) or the named lists (MED)
  - Veterinary Medicine: long-degree agriculture/vet students (DE, ES, IT) or the named lists (VET)
  - Law: long-degree law students (DE, IT, NO, SE), named lists (NL, DK, IE, CH), else universities with 500+
    business/law students that aren't technical schools
  - arts schools get arts programs only; niche subjects (NICHE) need a broad university (6+ fields)
  - Dentistry, Pharmacy, Actuarial Science, Marine Sciences: not inferred; kept on existing records where the field supports them (KEEP)
"""
import os, re, sys, json, collections
APPLY = '--apply' in sys.argv
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'universities.json')
u = json.load(open(P, encoding='utf-8'))
d = json.load(open('eter_all.json', encoding='utf-8'))
CC = {'UK': 'uk', 'FR': 'fr', 'DE': 'de', 'NL': 'nl', 'IT': 'it', 'ES': 'es', 'SE': 'se', 'DK': 'dk', 'IE': 'ie', 'NO': 'no', 'CH': 'ch'}
LANG = {'uk': 'English', 'ie': 'English', 'fr': 'French/English', 'de': 'German/English', 'it': 'Italian/English',
        'nl': 'Dutch/English', 'se': 'Swedish/English', 'dk': 'Danish/English', 'es': 'Spanish/English', 'no': 'Norwegian/English'}
CH_FR = {'Geneva', 'Genève', 'Lausanne', 'Neuchâtel', 'Fribourg', 'Delémont', 'Sion', 'Ecublens'}
CH_IT = {'Lugano', 'Manno', 'Mendrisio', 'Lugano-Viganello'}

def val(x, k):
    t = x.get(k, {}).get('v')
    return t if isinstance(t, (int, float)) else 0

def clean(n):
    n = re.sub(r'^The ', '', n.strip())
    n = re.sub(r'\s*\(EPE\)|^EPE[- ]|\bEPE\b\s*', '', n).strip()
    return n[0].upper() + n[1:]

def key(n):
    n = clean(n).lower()
    n = re.sub(r'[^a-z0-9àâäçéèêëîïôöùûüßåæøñíóúãõ ]', ' ', n)
    n = re.sub(r'\b(the|of|university|universit[éàyea]|universidad|universiteit|universität|di|de|du|des|la|le|and|und|y|i)\b', ' ', n)
    return ' '.join(n.split())

# existing European name -> EHESO English name, where the names differ
ALIAS = {
    'ETH Zurich (Swiss Federal Institute of Technology)': 'Federal Institute of Technology Zurich',
    'EPFL': 'Federal Institute of Technology Lausanne',
    'London School of Economics (LSE)': 'London School of Economics and Political Science',
    'University College London (UCL)': 'University College London',
    'Ludwig Maximilian University': 'Ludwig Maximilian University of Munich',
    'University of Göttingen': 'Georg August Göttingen University',
    'Berlin State University of the Arts': 'Berlin University of the Arts',
    'University of Padua': 'University of Padova',
    'University of Rome La Sapienza': 'Sapienza University of Rome',
    'Universidad Autónoma de Madrid': 'Autonomous University of Madrid',
    'Carlos III University': 'Carlos III University of Madrid',
    'Universitat Autònoma de Barcelona': 'Autonomous University of Barcelona',
    'Universitat Politècnica de Catalunya': 'Universitat Politècnica de Catalunya · BarcelonaTech',
    'Wageningen University': 'Wageningen University and Research Centre',
    'PSL University': 'PSL Research University',
    'Polytechnique Paris': 'École polytechnique',
    'Norwegian University of Science and Technology (NTNU)': 'Norwegian University of Science and Technology',
}

# Named lists where long-degree health/vet students aren't reported separately (EHESO English names, "The " dropped)
MED = {
    'uk': ['University of Aberdeen', 'Anglia Ruskin University', 'Aston University', 'Bangor University', 'University of Birmingham',
           'University of Brighton', 'University of Sussex', 'University of Bristol', 'Brunel University London', 'University of Buckingham',
           'University of Cambridge', 'Cardiff University', 'University of Central Lancashire', 'University of Chester', 'University of Dundee',
           'University of East Anglia', 'Edge Hill University', 'University of Edinburgh', 'University of Exeter', 'University of Glasgow',
           'University of Hull', 'Imperial College London', 'Keele University', 'University of Kent', 'King\'s College London',
           'University of Lancaster', 'University of Leeds', 'University of Leicester', 'University of Lincoln', 'University of Liverpool',
           'University of Manchester', 'Newcastle University', 'University of Nottingham', 'University of Oxford', 'University of Plymouth',
           'Queen Mary University of London', 'Queen\'s University of Belfast', 'University of Sheffield', 'University of Southampton',
           'University of St Andrews', 'St George\'s, University of London', 'University of Sunderland', 'Swansea University',
           'University of Ulster', 'University College London', 'University of Warwick', 'University of Worcester', 'University of York'],
    'nl': ['University of Amsterdam', 'VU University Amsterdam', 'Leiden University', 'Utrecht University', 'University of Groningen',
           'Erasmus University Rotterdam', 'Radboud University Nijmegen', 'Maastricht University'],
    'dk': ['University of Copenhagen', 'Aarhus University', 'University of Southern Denmark', 'Aalborg University'],
    'ie': ['Trinity College Dublin', 'University College Dublin', 'Royal College of Surgeons in Ireland', 'University College Cork',
           'University of Galway', 'University of Limerick'],
}
MED_LONG = {'de': 1000, 'fr': 1000, 'es': 500, 'it': 1200, 'se': 700, 'no': 800, 'ch': 500}
VET = {
    'uk': ['Royal Veterinary College', 'University of Edinburgh', 'University of Glasgow', 'University of Liverpool', 'University of Bristol',
           'University of Cambridge', 'University of Nottingham', 'University of Surrey', 'Harper Adams University', 'Aberystwyth University',
           'University of Central Lancashire'],
    'nl': ['Utrecht University'], 'dk': ['University of Copenhagen'], 'ie': ['University College Dublin'],
    'se': ['Swedish University of Agricultural Sciences'], 'no': ['Norwegian University of Life Sciences'],
    'ch': ['University of Bern', 'University of Zurich'],
    'fr': ['National veterinary school of Toulouse', 'National veterinary school of Alfort', 'VetAgro Sup Marcy-l\'Étoile',
           'Nantes-Atlantic national college of veterinary medicine, food science and engineering'],
}
VET_LONG = {'de': 300, 'es': 150, 'it': 250}
LAW_LONG = {'de', 'it', 'no', 'se'}
LAW = {
    'nl': ['Leiden University', 'University of Amsterdam', 'VU University Amsterdam', 'Utrecht University', 'University of Groningen',
           'Erasmus University Rotterdam', 'Radboud University Nijmegen', 'Maastricht University', 'Tilburg University', 'Open University of the Netherlands'],
    'dk': ['University of Copenhagen', 'Aarhus University', 'University of Southern Denmark', 'Aalborg University', 'Copenhagen Business School'],
    'ie': ['Trinity College Dublin', 'University College Dublin', 'University College Cork', 'University of Galway', 'University of Limerick',
           'Maynooth University', 'Dublin City University', 'Technological University Dublin', 'Griffith College'],
    'ch': ['University of Basel', 'University of Bern', 'University of Fribourg', 'University of Geneva', 'University of Lausanne',
           'University of Lucerne', 'University of Neuchâtel', 'University of St. Gallen', 'University of Zurich'],
}
TECH = re.compile(r'technical|technology|technological|polytechn|politecn|politècn|politécn|imperial college|applied sciences', re.I)
NICHE = {'Linguistics', 'Archaeology', 'Anthropology', 'Geology', 'Zoology'}
# programs EHESO can't show; an existing record keeps them only where its fields support them
KEEP = {'Dentistry': ('09', 500), 'Pharmacy & Pharmacology': ('09', 500), 'Marine Sciences': ('05', 300), 'Actuarial Science': ('05', 300)}
ARTS = re.compile(r'\b(art|arts|design|music|musik|musique|kunst|künste|conservat\w*|drama|theatre|theater|film|dance|belle arti|fine arts|creative)\b', re.I)

# program -> (ISCED-F broad field codes, minimum bachelor's + long-degree students, universities only?)
RULES = {
    'Education': (['01'], 100, False),
    'Linguistics': (['02'], 1000, True), 'Archaeology': (['02'], 2000, True),
    'Psychology': (['03'], 500, True), 'Economics & Econometrics': (['03', '04'], 1000, True),
    'Politics & International Studies': (['03'], 500, True), 'Communications & Media Studies': (['03'], 300, False),
    'Anthropology': (['03'], 1500, True), 'Social Work': (['09'], 500, False),
    'Business & Management Studies': (['04'], 100, False), 'Accounting & Finance': (['04'], 300, False),
    'Mathematics': (['05'], 300, True), 'Biological Sciences': (['05'], 300, True), 'Chemistry': (['05'], 300, True),
    'Physics & Astronomy': (['05'], 500, True), 'Environmental Sciences': (['05', '08'], 200, False),
    'Geology': (['05'], 1500, True), 'Zoology': (['05'], 1500, True),
    'Computer Science & IT': (['06'], 50, False), 'Data Science & Artificial Intelligence': (['06'], 300, False),
    'Engineering': (['07'], 100, False), 'Engineering – Electrical & Electronic': (['07'], 500, False),
    'Engineering – Mechanical, Aeronautical & Manufacturing': (['07'], 500, False), 'Architecture': (['07'], 1000, False),
    'Agriculture': (['08'], 100, False),
    'Nursing': (['09'], 200, False), 'Health & Clinical Sciences': (['09'], 200, False), 'Public Health': (['09'], 1000, True),
    'Hospitality & Leisure Management': (['10'], 200, False),
}

def programs(x, cc, name):
    F = {f'{i:02d}': val(x, f'STUD.ISCED6FOE{i:02d}') + val(x, f'STUD.ISCED7LONGFOE{i:02d}') for i in range(11)}
    total = sum(F.values()) or 1
    uni = x.get('BAS.INSTCATSTAND', {}).get('v') == 1
    broad = sum(1 for f in F.values() if f >= 200) >= 6
    out = set()
    arts_school = bool(ARTS.search(name)) and not re.search(r'applied sciences', name, re.I) or F['02'] / total >= 0.6
    if arts_school:
        if F['02'] >= 100:
            out.add('Art & Design')
            if re.search(r'music|musik|musique|conservat|drama|theat|perform|dance', name, re.I):
                out |= {'Music', 'Performing Arts'}
        if F['03'] >= 300: out.add('Communications & Media Studies')
        if F['04'] >= 300: out.add('Business & Management Studies')
        if F['01'] >= 100: out.add('Education')
        return out
    for p, (fields, n, uni_only) in RULES.items():
        if sum(F[f] for f in fields) >= n and (uni or not uni_only) and (p not in NICHE or broad):
            out.add(p)
    if TECH.search(name) and not re.search(r'applied sciences', name, re.I):
        out -= {'Nursing', 'Social Work'}
    if cc in LAW_LONG:
        law = val(x, 'STUD.ISCED7LONGFOE04') > 50
    elif cc in LAW:
        law = name in LAW[cc]
    else:
        law = uni and F['04'] >= 500 and not TECH.search(name)
    if law:
        out.add('Law')
    if name in MED.get(cc, []) or (cc in MED_LONG and val(x, 'STUD.ISCED7LONGFOE09') >= MED_LONG[cc]):
        out.add('Medicine')
    if name in VET.get(cc, []) or (cc in VET_LONG and val(x, 'STUD.ISCED7LONGFOE08') >= VET_LONG[cc]):
        out.add('Veterinary Medicine')
    return out

# per-country defaults from existing public records
fee = {}
for r in u:
    if r['country'] != 'us' and r.get('type') == 'Public':
        fee.setdefault(r['country'], collections.Counter())[(r['tuition'], r.get('tuition_eu'), r.get('tuition_eu_note'), r.get('admission_note'))] += 1
fee = {c: k.most_common(1)[0][0] for c, k in fee.items()}

existing = {}
for r in u:
    if r['country'] != 'us':
        existing.setdefault((r['country'], key(ALIAS.get(r['name']) or r['name'])), r)
matched, added, skipped = set(), [], collections.Counter()
for E, blk in d.items():
    cc = CC[E]
    for x in blk['rows']:
        raw = x.get('BAS.INSTNAMEENGL', {}).get('v') or x.get('BAS.INSTNAME', {}).get('v')
        if not raw:
            continue
        name = clean(raw)
        progs = programs(x, cc, name)
        size = val(x, 'STUD.ISCED6TOTAL') + val(x, 'STUD.ISCED7LONGTOTAL')
        pop = val(x, 'STUD.TOTALISCED5_7')
        r = existing.get((cc, key(name)))
        if r:
            matched.add(id(r))
            F = {f'{i:02d}': val(x, f'STUD.ISCED6FOE{i:02d}') + val(x, f'STUD.ISCED7LONGFOE{i:02d}') for i in range(11)}
            kept = {p for p in r['programs'] if p in KEEP and F[KEEP[p][0]] >= KEEP[p][1]}
            r['programs'] = sorted(progs | kept)
            if pop:
                r['student_pop'] = str(int(pop))
            continue
        listed = name in MED.get(cc, []) or name in VET.get(cc, [])
        if x.get('BAS.LEGALSTAT', {}).get('v') == 1:
            skipped['private (fees unknown)'] += 1; continue
        if size < 1000 and not listed:
            skipped['under 1,000 students'] += 1; continue
        if not progs:
            skipped['no programs'] += 1; continue
        city = x.get('GEO.CITY', {}).get('v') or ''
        tu, te, ten, adm = fee[cc]
        lang = LANG.get(cc) or ('French/English' if city in CH_FR else 'Italian/English' if city in CH_IT else 'German/English')
        added.append({'name': name, 'country': cc, 'city': city, 'type': 'Public', 'qs_rank': '', 'acceptance_rate': '',
                      'student_pop': str(int(pop or size)), 'tuition': tu, 'language': lang, 'strengths': [], 'selectivity': '',
                      'programs': sorted(progs), 'tuition_eu': te, 'tuition_eu_note': ten,
                      'admission_note': 'Portfolio or audition' if ARTS.search(name) and progs <= {'Art & Design', 'Music', 'Performing Arts', 'Education'} else adm})

# a name can repeat across countries; within one country add the city
names = collections.Counter((a['country'], a['name']) for a in added)
for a in added:
    if names[(a['country'], a['name'])] > 1:
        a['name'] += f" ({a['city']})"
unmatched = [r['name'] for r in u if r['country'] != 'us' and id(r) not in matched]
print('existing European matched', len(matched), '| unmatched (kept as is):', unmatched)
print('added', len(added), collections.Counter(a['country'] for a in added), '| skipped', dict(skipped))
print('Medicine:', collections.Counter(r['country'] for r in u + added if r['country'] != 'us' and 'Medicine' in r['programs']))
print('Vet:', collections.Counter(r['country'] for r in u + added if r['country'] != 'us' and 'Veterinary Medicine' in r['programs']))
if APPLY:
    u += added
    # one record per line, compact: keeps the file small and diffs readable
    open(P, 'w', encoding='utf-8', newline='\n').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=True, separators=(',', ':')) for r in u) + '\n]\n')
    print('written', P)
