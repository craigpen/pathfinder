"""Download European university data from EHESO (formerly ETER), reference year 2023 (falls back to 2022).

Part of the European university refresh (see CLAUDE.md, universities.json). Run from a scratch folder:
writes eter_all.json to the current directory. Then run build_eu.py [--apply] from the same folder.
Public API used by the EHESO database page (eter-project.com), no key. Data licence: CC BY 4.0, source EHESO.
"""
import json, subprocess, sys
F = ['BAS.ETERID', 'BAS.INSTNAME', 'BAS.INSTNAMEENGL', 'BAS.INSTCATSTAND', 'BAS.LEGALSTAT', 'GEO.CITY',
     'STUD.ISCED6TOTAL', 'STUD.ISCED7TOTAL', 'STUD.ISCED7LONGTOTAL', 'STUD.TOTALISCED5_7']
F += [f'STUD.ISCED6FOE{i:02d}' for i in range(11)] + [f'STUD.ISCED7LONGFOE{i:02d}' for i in range(11)]
out = {}
for cc in ['UK', 'FR', 'DE', 'NL', 'IT', 'ES', 'SE', 'DK', 'IE', 'NO', 'CH']:
    for yr in (2023, 2022):
        body = json.dumps({'filter': {'BAS.REFYEAR.v': {'$in': [yr]}, 'BAS.COUNTRY.v': {'$in': [cc]}},
                           'fieldIds': F, 'searchTerms': []})
        r = subprocess.run(['curl', '-s', '-m', '300', '-X', 'POST', '-H', 'Content-Type: application/json',
                            'https://eter-project.com/api/4.0/HEIs/query', '-d', body], capture_output=True)
        rows = json.loads(r.stdout)
        n = sum(1 for x in rows if isinstance(x.get('STUD.ISCED6TOTAL', {}).get('v'), (int, float)))
        print(cc, yr, len(rows), 'institutions,', n, 'with bachelor numbers', file=sys.stderr)
        if n:
            out[cc] = {'year': yr, 'rows': rows}
            break
json.dump(out, open('eter_all.json', 'w', encoding='utf-8'), ensure_ascii=False)
