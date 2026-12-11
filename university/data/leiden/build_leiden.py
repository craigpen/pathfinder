"""Add `research_rank` to universities.json from the CWTS Leiden Ranking Open Edition (dry run unless --apply).

Source:    https://open.leidenranking.com/  (CWTS, Leiden University; based on OpenAlex)
Edition:   2026 (released 2026-11-04; OpenAlex snapshot August 2026; 3,049 universities)
Data:      "Results" file, Zenodo record https://doi.org/10.5281/zenodo.23598718 (CWTS Leiden Ranking Open
           Edition 2026 - Results.xlsx, 678 MB). Zenodo lists the data under CC0 1.0 (public domain); we credit CWTS anyway.
Indicator: number of top-10% most-cited publications, P(top 10%) = column P_top_10, field "All sciences",
           period 2021-2024 (the site's default and latest), core publications only, FRACTIONAL counting
           (the site's defaults). Rank 1 = most such publications worldwide; ties share a rank.
           It measures research output that is highly cited, so big research universities rank high. It says
           nothing about teaching.

Run (from any folder):
  python build_leiden.py --extract path/to/Results.xlsx   # one-off, ~10 min: writes leiden_2026_ptop10.json (kept in repo)
  python build_leiden.py                                  # match to universities.json, print counts (dry run)
  python build_leiden.py --apply                          # write research_rank ('' where unmatched)
Matching is by name inside the same country (our US/Canada/European records vs Leiden country names), plus ALIAS
for names that differ. Unmatched Leiden universities with big P(top 10%) are listed so aliases can be added.
"""
import os, re, sys, json, unicodedata, collections
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'leiden_2026_ptop10.json')
P = os.path.join(HERE, '..', 'universities.json')
APPLY = '--apply' in sys.argv

FIELD, PERIOD = 'All sciences', '2021–2024'

def extract(xlsx):
    import zipfile
    import xml.etree.ElementTree as ET
    ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    z = zipfile.ZipFile(xlsx)
    S = [''.join(t.text or '' for t in si.iter(ns + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    out = {}
    for sheet in ('sheet2', 'sheet3'):
        with z.open('xl/worksheets/%s.xml' % sheet) as f:
            for ev, el in ET.iterparse(f):
                if el.tag != ns + 'row':
                    continue
                c = {}
                for x in el:
                    v = x.find(ns + 'v')
                    if v is not None:
                        c[re.match(r'[A-Z]+', x.get('r')).group()] = S[int(v.text)] if x.get('t') == 's' else v.text
                el.clear()
                # A name, B ROR, C country, D field, E period, F core only, G fractional, Q P_top_10
                if c.get('D') == FIELD and c.get('E') == PERIOD and c.get('F') == '1' and c.get('G') == '1':
                    out[c['B']] = {'name': c['A'], 'ror': c['B'], 'country': c['C'], 'p_top10': float(c['Q'])}
    rows = sorted(out.values(), key=lambda r: -r['p_top10'])
    prev, rank = None, 0
    for i, r in enumerate(rows, 1):
        if r['p_top10'] != prev:
            rank, prev = i, r['p_top10']
        r['rank'] = rank
    json.dump(rows, open(CACHE, 'w', encoding='utf-8', newline='\n'), ensure_ascii=True, separators=(',', ':'))
    print('extracted', len(rows), 'universities ->', CACHE)

if '--extract' in sys.argv:
    extract(sys.argv[sys.argv.index('--extract') + 1])
    sys.exit()

LEIDEN_COUNTRY = {'us': 'United States', 'ca': 'Canada', 'uk': 'United Kingdom', 'fr': 'France', 'de': 'Germany',
                  'nl': 'Netherlands', 'it': 'Italy', 'es': 'Spain', 'se': 'Sweden', 'dk': 'Denmark', 'ie': 'Ireland',
                  'no': 'Norway', 'ch': 'Switzerland'}

# our record name (without any " (ST)" suffix handled in code) -> exact Leiden name
ALIAS = {
    # US: our IPEDS names carry the campus; Leiden uses the university name
    'University of Michigan-Ann Arbor': 'University of Michigan',
    'Columbia University in the City of New York': 'Columbia University',
    'University of Washington-Seattle Campus': 'University of Washington, Seattle',
    'Ohio State University-Main Campus': 'Ohio State University',
    'University of Pittsburgh-Pittsburgh Campus': 'University of Pittsburgh',
    'Pennsylvania State University-Main Campus': 'Pennsylvania State University',
    'Purdue University-Main Campus': 'Purdue University',
    'Rutgers University-New Brunswick': 'Rutgers, The State University of New Jersey',
    'University of Colorado Denver/Anschutz Medical Campus': 'University of Colorado, Denver',
    'Arizona State University Campus Immersion': 'Arizona State University',
    'North Carolina State University at Raleigh': 'North Carolina State University',
    'University of Virginia-Main Campus': 'University of Virginia',
    'University of Miami': 'University of Miami',
    'Miami University-Oxford': 'Miami University',
    'University of Georgia': 'University of Georgia, Athens',
    'University of South Florida': 'University of South Florida, Tampa',
    'Colorado State University-Fort Collins': 'Colorado State University',
    'University at Buffalo': 'University at Buffalo, The State University of New York',
    'Northeastern University': 'Northeastern University, USA',
    'University of Oklahoma-Norman Campus': 'University of Oklahoma',
    'Stony Brook University': 'Stony Brook University, The State University of New York',
    'Tulane University of Louisiana': 'Tulane University',
    'University of New Mexico-Main Campus': 'University of New Mexico',
    'Louisiana State University and Agricultural & Mechanical College': 'Louisiana State University',
    'The University of Alabama': 'University of Alabama, Tuscaloosa',
    'Oklahoma State University-Main Campus': 'Oklahoma State University, Stillwater',
    'University of Arkansas': 'University of Arkansas, Fayetteville',
    'Saint Louis University': 'St Louis University',
    'North Dakota State University-Main Campus': 'North Dakota State University',
    'University of Arkansas for Medical Sciences': 'University of Arkansas for Medical Sciences, Little Rock',
    'Kent State University at Kent': 'Kent State University',
    'University at Albany': 'University at Albany, The State University of New York',
    'University of New Hampshire-Main Campus': 'University of New Hampshire',
    'Binghamton University': 'Binghamton University, State University of New York',
    'New Mexico State University-Main Campus': 'New Mexico State University',
    'University of Maine': 'University of Maine, Orono',
    'University of Akron Main Campus': 'University of Akron',
    "St. John's University-New York": "St. John's University",
    'William & Mary': 'College of William and Mary',
    'CUNY City College': 'City College of New York',
    'Embry-Riddle Aeronautical University-Daytona Beach': 'Embry-Riddle Aeronautical University',
    'CUNY Hunter College': 'Hunter College, City University of New York',
    'CUNY Graduate School and University Center': 'The Graduate Center, City University of New York',
    # Canada
    'Ontario Tech University': 'University of Ontario Institute of Technology',
    # UK
    'University College London (UCL)': 'University College London',
    'London School of Economics (LSE)': 'London School of Economics and Political Science',
    'City, University of London': "City St George's, University of London",
    'Royal Veterinary College': 'Royal Veterinary College, University of London',
    # France (EHESO English names -> Leiden names)
    'University of Paris': 'Universit\u00e9 de Paris-Cit\u00e9 (EPE)',
    'University of Paris-Saclay': 'Universit\u00e9 Paris-Saclay (EPE)',
    'University of Montpellier': 'University of Montpellier (EPE)',
    'University of Toulouse': 'Universit\u00e9 de Toulouse (EPE)',
    'Universit\u00e9 de Lille': 'Universit\u00e9 de Lille (EPE)',
    'University of Rennes': 'Universit\u00e9 de Rennes (EPE)',
    'Nantes universit\u00e9': 'Nantes Universit\u00e9 (EPE)',
    'Universit\u00e9 Clermont Auvergne': 'Universit\u00e9 Clermont-Auvergne (EPE)',
    'Paris 12 Val de Marne University': 'Universit\u00e9 Paris-Est Cr\u00e9teil Val de Marne',
    'University of Burgundy': 'Universit\u00e9 Bourgogne Europe (EPE)',
    'University of Franche-Comt\u00e9': 'Universit\u00e9 Marie & Louis Pasteur (EPE)',
    'Jean Monnet University': 'Universit\u00e9 Jean Monnet (EPE)',
    'University of Caen Lower Normandy': 'University of Caen Normandy',
    'Institut national des sciences appliqu\u00e9es de Lyon': 'Institut National des Sciences Appliqu\u00e9es - INSA Lyon',
    'Institut national des sciences appliqu\u00e9es de Toulouse': 'Institut National des Sciences Appliqu\u00e9es - INSA Toulouse',
    'Institut national des sciences appliqu\u00e9es de Rouen': 'Institut National des Sciences Appliqu\u00e9es - INSA Rouen',
    'University of Savoy Mont Blanc': 'Universit\u00e9 Savoie Mont Blanc',
    'National Polytechnic Institute of Toulouse': 'Institut National Polytechnique de Toulouse',
    'Institut polytechnique de Bordeaux': 'Bordeaux INP',
    'Pantheon-Sorbonne University': 'Universit\u00e9 Paris I - Panth\u00e9on-Sorbonne',
    'University of Paris 3 - Sorbonne Nouvelle': 'University of Paris III - Sorbonne Nouvelle',
    'Universit\u00e9 Toulouse Capitole': 'Universit\u00e9 Toulouse Capitole (EPE)',
    'University Paris Nanterre': 'Paris West University Nanterre La D\u00e9fense',
    'University of Rennes 2 \u2013 Upper Brittany': 'University of Rennes 2',
    'University of Toulouse II - Jean Jaur\u00e8s': 'University of Toulouse-Jean Jaur\u00e8s',
    'University of Perpignan': 'University of Perpignan Via Domitia',
    'University of the Littoral Opal Coast': "Universit\u00e9 du Littoral C\u00f4te d'Opale",
    'Paul Val\u00e9ry University, Montpellier 3': 'University de Montpellier Paul-Val\u00e9ry (EPE)',
    'University of Western Brittany': 'Universit\u00e9 de Bretagne Occidentale (EPE)',
    'Paris 13 University': 'Universit\u00e9 Sorbonne Paris Nord',
    'Paris Institute of political studies': 'Sciences Po',
    "VetAgro Sup Marcy-l'\u00c9toile": 'VetAgro Sup',
    'Centrale Lille Institut': '\u00c9cole Centrale de Lille',
    # Germany
    'Ludwig Maximilian University': 'Ludwig-Maximilians-Universit\u00e4t M\u00fcnchen',
    'Aachen University': 'RWTH Aachen University',
    'University of Erlangen-N\u00fcrnberg': 'Friedrich-Alexander-Universit\u00e4t Erlangen-N\u00fcrnberg',
    'Free University Berlin': 'Freie Universit\u00e4t Berlin',
    'University of G\u00f6ttingen': 'Georg-August-Universit\u00e4t G\u00f6ttingen',
    'T\u00fcbingen University': 'Eberhard Karls University of T\u00fcbingen',
    'Frankfurt University': 'Goethe University Frankfurt',
    'University of W\u00fcrzburg': 'Julius-Maximilians-Universit\u00e4t W\u00fcrzburg',
    'Technical University of Berlin': 'Technische Universit\u00e4t Berlin',
    'Technical University of Darmstadt': 'Technische Universit\u00e4t Darmstadt',
    'University of Hannover': 'Gottfried Wilhelm Leibniz Universit\u00e4t Hannover',
    'Martin Luther University': 'Martin Luther University Halle-Wittenberg',
    'Brunswick University of Technology': 'Technische Universit\u00e4t Braunschweig',
    'University of L\u00fcbeck': 'University of Luebeck',
    'University of Kaiserslautern': 'Rheinland-Pf\u00e4lzische Technische Universit\u00e4t Kaiserslautern-Landau',
    'Brandenburg University of Technology (BTU) Cottbus \u2013 Senftenberg': 'Brandenburg University of Technology Cottbus-Senftenberg',
    'Helmut Schmidt University of the Federal Armed Forces Hamburg': 'Helmut-Schmidt-Universit\u00e4t/Universit\u00e4t der Bundeswehr Hamburg',
    # Netherlands, Italy, Spain, Ireland, Norway, Switzerland
    'Universit\u00e0 Bocconi': 'Bocconi University',
    'San Pablo-CEU University': 'CEU San Pablo University',
    'Catholic University of Valencia': 'Universidad Cat\u00f3lica de Valencia San Vicente M\u00e1rtir',
    'Radboud University Nijmegen': 'Radboud University',
    'Wageningen University': 'Wageningen University & Research',
    'VU University Amsterdam': 'Vrije Universiteit Amsterdam',
    'University of Rome La Sapienza': 'Sapienza University of Rome',
    'University of Padua': 'University of Padova',
    'University of Modena and Reggio Emilia (UNIMORE)': 'University of Modena and Reggio Emilia',
    'University "Magna Graecia"': 'University "Magna Gr\u00e6cia" of Catanzaro',
    'University of Piemonte Orientale "Amedeo Avogadro"': 'University of Eastern Piedmont Amedeo Avogadro',
    'University of Naples "Parthenope"': 'Parthenope University of Naples',
    'Polytechnic of Bari': 'Politecnico di Bari',
    'Marche Polytechnic University': 'Universit\u00e0 Politecnica delle Marche',
    'University of Sannio': 'Universit\u00e0 degli Studi del Sannio di Benevento',
    'Universitat Polit\u00e8cnica de Catalunya': 'Universitat Polit\u00e8cnica de Catalunya, BarcelonaTech',
    'Technical University of Valencia': 'Universitat Polit\u00e8cnica de Val\u00e8ncia',
    'Carlos III University': 'Carlos III University of Madrid',
    'University of Vigo': 'Universidade de Vigo',
    'Miguel Hern\u00e1ndez University of Elche': 'Miguel Hern\u00e1ndez University',
    'Technical University of Cartagena': 'Universidad Polit\u00e9cnica de Cartagena',
    'Trinity College Dublin': 'Trinity College Dublin, The University of Dublin',
    'Maynooth University': 'National University of Ireland, Maynooth',
    'RCSI University of Medicine and Health Sciences': 'Royal College of Surgeons in Ireland',
    'Norwegian University of Science and Technology (NTNU)': 'Norwegian University of Science and Technology',
    "University of Tromso - Norway's Arctic University": 'UiT The Arctic University of Norway',
    'University of Southeast Norway': 'University College of Southeast Norway',
    'ETH Zurich (Swiss Federal Institute of Technology)': 'ETH Z\u00fcrich',
    'Federal Institute of Technology Lausanne': 'Ecole Polytechnique F\u00e9d\u00e9rale de Lausanne',
}

STOP = r'the|of|university|universit[eay]|universitat|universidad|universiteit|universitaet|di|de|du|des|del|della|degli|studi|la|le|and|et|und|y|i|in|at|am|an|der|den|von|zu|for'

def key(n):
    n = re.sub(r'\s*\([A-Z]{2}\)$|\s*\(Canada\)$', '', n)
    n = unicodedata.normalize('NFKD', n.lower().replace('&', ' and ')).encode('ascii', 'ignore').decode()
    n = re.sub(r'[^a-z0-9 ]', ' ', n)
    n = re.sub(r'\b(%s)\b' % STOP, ' ', n)
    return ' '.join(n.split())

L = json.load(open(CACHE, encoding='utf-8'))
u = json.load(open(P, encoding='utf-8'))
by_country = collections.defaultdict(lambda: collections.defaultdict(list))
for r in L:
    by_country[r['country']][key(r['name'])].append(r)
exact = {r['name']: r for r in L}

bad = [k for k, v in ALIAS.items() if v not in exact or not any(r['name'] == k for r in u)]
print('ALIAS entries not found in our data or Leiden:', bad)
used = set()
match = {}
ambiguous = []
for i, rec in enumerate(u):
    cn = LEIDEN_COUNTRY.get(rec['country'])
    hit = None
    if rec['name'] in ALIAS:
        hit = exact.get(ALIAS[rec['name']])
    else:
        cands = by_country[cn].get(key(rec['name']), [])
        if len(cands) == 1:
            hit = cands[0]
        elif len(cands) > 1:
            ambiguous.append((rec['name'], [c['name'] for c in cands]))
    if hit:
        if hit['ror'] in used:
            ambiguous.append((rec['name'], ['already used: ' + hit['name']]))
            continue
        used.add(hit['ror'])
        match[i] = hit

print('Leiden universities in our 13 countries:', sum(1 for r in L if r['country'] in LEIDEN_COUNTRY.values()))
for code, cn in LEIDEN_COUNTRY.items():
    tot = sum(1 for r in u if r['country'] == code)
    m = sum(1 for i in match if u[i]['country'] == code)
    lt = sum(1 for r in L if r['country'] == cn)
    print(f'  {code}: matched {m} of {tot} of our records ({lt} in Leiden)')
print('ambiguous / duplicate:', ambiguous)
print('\nUnmatched Leiden universities (top 25 per country by rank) - add ALIAS entries:')
for code, cn in LEIDEN_COUNTRY.items():
    miss = [r for r in L if r['country'] == cn and r['ror'] not in used][:25]
    print(' ', code, '; '.join(f"{r['name']} (#{r['rank']})" for r in miss))
print('\nOur records without a match, sorted by rank-less size, biggest 25 per country:')
for code in LEIDEN_COUNTRY:
    miss = sorted((r for i, r in enumerate(u) if r['country'] == code and i not in match),
                  key=lambda r: -(int(r['student_pop']) if str(r.get('student_pop', '')).isdigit() else 0))[:25]
    print(' ', code, '; '.join(r['name'] for r in miss))

if APPLY:
    for i, rec in enumerate(u):
        rec['research_rank'] = str(match[i]['rank']) if i in match else ''
    open(P, 'w', encoding='utf-8', newline='\n').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=True, separators=(',', ':')) for r in u) + '\n]\n')
    print('written', P)
