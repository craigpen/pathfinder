"""Cut Statistics Canada table 37-10-0277 down to totals by institution, field of study and program type.

Part of the Canadian university build (see CLAUDE.md, universities.json). Run from a scratch folder:
  curl -o t.zip https://www150.statcan.gc.ca/n1/tbl/csv/37100277-eng.zip && unzip t.zip   (0.9 GB zip, 25 GB CSV)
  python filter_statcan.py 37100277.csv statcan_filtered.json   (about a minute)
  python build_ca.py [--apply]   (fetches university cities from Wikidata)
Keeps 2023/24 and 2024/25 rows totalled over credential, registration status, student status and gender.
Data: Statistics Canada Open Licence.
"""
import csv, sys, json, collections
src, dst = sys.argv[1], sys.argv[2]
need = ('"Total, credential type"', '"Total, registration status"', '"Total, status of student in Canada"', '"Total, gender"')
out = []
with open(src, encoding='utf-8-sig', newline='') as f:
    for line in f:
        if not line.startswith(('"2024/2025"', '"2023/2024"')):
            continue
        if not all(n in line for n in need):
            continue
        r = next(csv.reader([line]))
        if r[16]:
            out.append([r[0], r[1], r[3], r[4], r[6], r[16]])
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False)
print(len(out))
