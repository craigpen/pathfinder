"""Add Canadian universities to universities.json from statcan_filtered.json (dry run unless --apply).

Run from the folder holding statcan_filtered.json (see filter_statcan.py). Replaces all Canadian records.
Includes each university-type institution with at least 1,000 students in undergraduate programs, 2024/25.
Programs use the same CIP -> program table as the US build (build_us.py), matched on 4-digit CIP codes
(6-digit US codes are skipped): a program is listed if 10+ students are enrolled in its codes in
undergraduate or post-bachelor's (non-graduate) programs; Medicine, Dentistry, Vet and Law need 50+.
Cities come from Wikidata (located in, P131), falling back to the province.
"""
import os, re, sys, ast, json, subprocess, collections
APPLY = '--apply' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, '..', 'universities.json')
u = json.load(open(P, encoding='utf-8'))
tables = {}
for node in ast.parse(open(os.path.join(HERE, '..', 'ipeds', 'build_us.py'), encoding='utf-8').read()).body:
    if isinstance(node, ast.Assign) and getattr(node.targets[0], 'id', None) in ('BACH', 'PROF'):
        tables[node.targets[0].id] = ast.literal_eval(node.value)
BACH, PROF = tables['BACH'], tables['PROF']
YEAR = '2024/2025'
PROGRAM_TYPES = {'Undergraduate program', 'Post-baccalaureate non-graduate program'}
PROVINCES = {'Newfoundland and Labrador', 'Prince Edward Island', 'Nova Scotia', 'New Brunswick', 'Quebec', 'Ontario', 'Manitoba',
             'Saskatchewan', 'Alberta', 'British Columbia', 'Yukon', 'Northwest Territories', 'Nunavut', 'Canada'}

ug = collections.Counter(); pop = collections.Counter(); field = collections.defaultdict(collections.Counter)
for yr, geo, fos, ptype, itype, v in json.load(open('statcan_filtered.json', encoding='utf-8')):
    if yr != YEAR or geo in PROVINCES:
        continue
    v = int(float(v))
    if fos == 'Total, field of study':
        if itype == 'University' and ptype == 'Undergraduate program':
            ug[geo] += v
        if itype == 'Total, institution type' and ptype == 'Total, program type':
            pop[geo] = v
        continue
    m = re.search(r'\[(\d\d)\.(\d\d)\]', fos)
    if m and itype == 'University' and ptype in PROGRAM_TYPES:
        field[geo][m.group(1) + m.group(2)] += v

def has(codes, cips, n):
    return sum(c for k, c in cips.items() if any(len(p) <= 4 and k.startswith(p) for p in codes)) >= n

# Wikidata cities
q = ('SELECT DISTINCT ?uLabel ?cityLabel WHERE { VALUES ?t { wd:Q3918 wd:Q875538 wd:Q15936437 wd:Q902104 wd:Q23002054 wd:Q62078547 '
     'wd:Q1371037 wd:Q38723 wd:Q2385804 wd:Q189004 } ?u wdt:P31 ?t; wdt:P17 wd:Q16; wdt:P131 ?city. '
     'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,fr". } }')
r = subprocess.run(['curl', '-s', '-m', '180', '-G', '-H', 'Accept: application/sparql-results+json', '-A', 'pathfinder-data-script/1.0',
                    '--data-urlencode', 'query=' + q, 'https://query.wikidata.org/sparql'], capture_output=True)
norm = lambda s: re.sub(r'[^a-z]', '', s.lower().replace('université', 'universite').replace('é', 'e').replace('è', 'e'))
city = {}
for b in json.loads(r.stdout)['results']['bindings']:
    c = b['cityLabel']['value']
    if c not in PROVINCES and not re.match(r'Q\d+$', c):
        city.setdefault(norm(b['uLabel']['value']), c)
CITY_FIX = {
    'Memorial University of Newfoundland': "St. John's", 'Acadia University': 'Wolfville', 'Mount Saint Vincent University': 'Halifax',
    "Saint Mary's University": 'Halifax', 'Mount Allison University': 'Sackville', 'University of New Brunswick': 'Fredericton',
    'Université de Moncton': 'Moncton', 'St. Thomas University': 'Fredericton', "Bishop's University": 'Sherbrooke',
    'Université Laval': 'Quebec City', 'Université de Sherbrooke': 'Sherbrooke', 'Concordia University': 'Montreal',
    'Université du Québec à Chicoutimi': 'Saguenay', 'Université du Québec à Montréal': 'Montreal',
    'Université du Québec en Abitibi-Témiscamingue': 'Rouyn-Noranda', 'Université du Québec à Trois-Rivières': 'Trois-Rivières',
    'Université du Québec en Outaouais': 'Gatineau', 'Université du Québec à Rimouski': 'Rimouski', 'École de technologie supérieure': 'Montreal',
    'Télé-université (Téluq)': 'Quebec City (online)', 'University of Guelph': 'Guelph', 'Lakehead University': 'Thunder Bay',
    'Laurentian University': 'Sudbury', 'McMaster University': 'Hamilton', 'Nipissing University': 'North Bay',
    'University of Ottawa': 'Ottawa', 'Trent University': 'Peterborough', 'Western University': 'London',
    'Wilfrid Laurier University': 'Waterloo', 'University of Windsor': 'Windsor', 'Ontario Tech University': 'Oshawa',
    'Algoma University': 'Sault Ste. Marie', 'Concordia University of Edmonton': 'Edmonton', 'University of Lethbridge': 'Lethbridge',
    'MacEwan University': 'Edmonton', 'Mount Royal University': 'Calgary', 'Alberta University of the Arts': 'Calgary',
    'University of Northern British Columbia': 'Prince George', 'University of Victoria': 'Victoria', 'Thompson Rivers University': 'Kamloops',
    'Kwantlen Polytechnic University': 'Surrey', 'University of the Fraser Valley': 'Abbotsford', 'Capilano University': 'North Vancouver',
    'University of British Columbia': 'Vancouver', 'Simon Fraser University': 'Burnaby', 'Vancouver Island University': 'Nanaimo',
    'Carleton University': 'Ottawa',
}
RENAME = {"University of Ottawa-Université d'Ottawa": 'University of Ottawa', 'Grant MacEwan University': 'MacEwan University'}

FRENCH = re.compile(r'^(Université|École|Polytechnique|HEC|Institut national|Télé-université)')
added, missing_city = [], []
for geo, n in ug.items():
    if n < 1000:
        continue
    name, prov = geo.rsplit(', ', 1)
    name = RENAME.get(name, name)
    cips = field[geo]
    progs = {p for p, codes in BACH.items() if has(codes, cips, 10)}
    progs |= {p for p, codes in PROF.items() if has(codes, cips, 50)}
    if not progs:
        continue
    c = CITY_FIX.get(name) or city.get(norm(name)) or city.get(norm(re.sub(r'^The ', '', name)))
    if not c:
        missing_city.append(name)
    added.append({'name': name, 'country': 'ca', 'city': c or prov, 'province': prov, 'type': 'Public', 'qs_rank': '',
                  'acceptance_rate': '', 'student_pop': str(pop[geo] or n), 'tuition': 29100,
                  'language': 'French' if FRENCH.match(name) else 'English/French' if name in ('University of Ottawa', 'Laurentian University') else 'English',
                  'strengths': [], 'selectivity': '', 'programs': sorted(progs),
                  'admission_note': 'Grades-based (high school average); some programs add a supplementary application'})
print('Canadian universities', len(added), '| city from province for:', missing_city)
print({a['name']: a['city'] for a in added})
print('Medicine', sorted(a['name'] for a in added if 'Medicine' in a['programs']))
print('Vet', sorted(a['name'] for a in added if 'Veterinary Medicine' in a['programs']))
print('Dentistry', len([a for a in added if 'Dentistry' in a['programs']]), '| Law', len([a for a in added if 'Law' in a['programs']]))
taken = {r['name'] for r in u if r['country'] != 'ca'}
for a in added:
    if a['name'] in taken:
        a['name'] += ' (Canada)'
print('renamed for clashes:', [a['name'] for a in added if a['name'].endswith('(Canada)')])
if APPLY:
    u = [r for r in u if r['country'] != 'ca'] + added
    # one record per line, compact: keeps the file small and diffs readable
    open(P, 'w', encoding='utf-8', newline='\n').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=True, separators=(',', ':')) for r in u) + '\n]\n')
    print('written', P)
