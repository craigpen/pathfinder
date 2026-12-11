"""Refresh US salary ranges and job growth in ../careers.json from BLS data.

Run yearly after BLS publishes new data:
    python university/data/bls/refresh_bls.py

Inputs
- Wages: BLS OEWS national 25th and 75th percentile annual wage, fetched from the public BLS API
  (https://api.bls.gov/publicAPI/v2/timeseries/data/, no key needed for <= 25 requests/day).
  The range shown in the app is this "typical" middle-half range.
- Growth: projections-2025-35.tsv next to this script. Refresh it by copying the
  "Employment change, percent" column for the SOC codes below from
  https://www.bls.gov/emp/tables/occupational-projections-and-characteristics.htm
  (the XLSX link on that page blocks scripts; a browser works).

What it changes per career (only careers in SOC below)
- salaryUS_min/max = mean of the SOC codes' 25th/75th percentiles, rounded to $1k
  (skipped where BLS publishes no annual wage, e.g. actors and musicians, and for KEEP_SALARY)
- salaryEU_min/max = new US value x the career's previous EU/US ratio (keeps the EU estimate
  proportional; see CLAUDE.md "Salary Fields")
- growth {direction, magnitude, pct} and demand {label, pct, src} from the projection
Careers not in SOC (European Law, International Relations, Public Policy) are left alone.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CAREERS = os.path.join(HERE, '..', 'careers.json')
PROJECTIONS = os.path.join(HERE, 'projections-2025-35.tsv')
PERIOD_SRC = 'https://www.bls.gov/emp/tables/occupational-projections-and-characteristics.htm'

# career -> BLS SOC codes (averaged when several)
SOC = {
    'Software Engineering': ['15-1252'],
    'Computer Science': ['15-1252'],
    'Electrical Engineering': ['17-2071'],
    'Mechanical Engineering': ['17-2141'],
    'Data Science / AI': ['15-2051'],
    'Cybersecurity': ['15-1212'],
    'Engineering': ['17-2051'],
    'Game Development': ['15-1252'],
    'Finance / Banking': ['13-2051'],
    'Accounting': ['13-2011'],
    'Marketing / Management': ['13-1161'],
    'Economics': ['19-3011'],
    'Human Resources': ['13-1071'],
    'Operations / Supply Chain': ['13-1081'],
    'Management Consulting': ['13-1111'],
    'Real Estate / Property Management': ['11-9141'],
    'Hospitality / Hotel Management': ['11-9081'],
    'Actuarial Science': ['15-2011'],
    'Biology / Biotech': ['19-1029'],
    'Chemistry': ['19-2031'],
    'Physics': ['19-2012'],
    'Environmental / Climate': ['19-2041'],
    'Math / Statistics': ['15-2041'],
    'Zoology': ['19-1023'],
    'Astronomy': ['19-2011'],
    'Microbiology': ['19-1022'],
    'Genetics / Genomics': ['19-1042'],
    'Marine Biology': ['19-1023'],
    'Geology / Earth Sciences': ['19-2042'],
    'Anthropology': ['19-3091'],
    'Archaeology': ['19-3091'],
    'Linguistics': ['27-3091'],
    'Graphic / UX Design': ['27-1024'],
    'Film / Media Production': ['27-2012'],
    'Theater & Performing Arts': ['27-2011'],
    'Technical Theater / Live Events': ['27-4011'],
    'Architecture': ['17-1011'],
    'Writing / Communications': ['27-3043'],
    'Music (Performance/Production)': ['27-2042'],
    'Photography': ['27-4021'],
    'Interior Design': ['27-1025'],
    'Fashion Design': ['27-1022'],
    'Animation': ['27-1014'],
    'Landscape Architecture': ['17-1012'],
    'Medicine (MD/DO)': ['29-1229'],
    'Nursing': ['29-1141'],
    'Pharmacy': ['29-1051'],
    'Physical Therapy': ['29-1123'],
    'Psychology (Clinical)': ['19-3033'],
    'Veterinary Medicine': ['29-1131'],
    'Dentistry': ['29-1021'],
    'Public Health': ['19-1041'],
    'Physician Assistant / Nurse Practitioner': ['29-1071', '29-1171'],
    'Social Work': ['21-1021', '21-1022', '21-1023'],
    'Occupational Therapy': ['29-1122'],
    'Optometry': ['29-1041'],
    'Dietetics / Nutrition': ['29-1031'],
    'US Law (JD)': ['23-1011'],
    'Teaching (K-12)': ['25-2021', '25-2031'],
    'Higher Education Administration': ['11-9033'],
    'Curriculum & Instructional Design': ['25-9031'],
    'Agronomy / Crop Science': ['19-1013'],
    'Agricultural Engineering': ['17-2021'],
}

# Growth is refreshed for these, but not pay: OEWS top-codes physician wages and the
# "all other" group mixes residents with specialists, so the range is misleading.
KEEP_SALARY = {'Medicine (MD/DO)'}

def magnitude(pct):
    if pct <= -1: return 'declining', 'Declining'
    a = abs(pct)
    if a < 1: return 'flat', 'Flat'
    if a < 4: return 'low', 'Low'
    if a < 8: return 'moderate', 'Moderate'
    if a < 15: return 'high', 'High'
    return 'very_high', 'Very high'

def fetch_wages(codes):
    """{soc: {'p25': int|None, 'p75': int|None}} from OEWS (datatype 12 = 25th, 14 = 75th pct annual)."""
    series = {}
    for soc in codes:
        base = 'OEUN' + '0' * 13 + soc.replace('-', '')   # national area (7) + all industries (6)
        series[base + '12'] = (soc, 'p25')
        series[base + '14'] = (soc, 'p75')
    out = {soc: {'p25': None, 'p75': None} for soc in codes}
    ids = list(series)
    year = None
    for i in range(0, len(ids), 25):
        body = json.dumps({'seriesid': ids[i:i + 25], 'startyear': '2023', 'endyear': '2026'})
        r = subprocess.run(['curl', '-s', '-m', '120', '-X', 'POST', '-H', 'Content-Type: application/json',
                            '-d', body, 'https://api.bls.gov/publicAPI/v2/timeseries/data/'],
                           capture_output=True, text=True)
        resp = json.loads(r.stdout)
        if resp.get('status') != 'REQUEST_SUCCEEDED':
            sys.exit(f"BLS API error: {resp.get('message')}")
        for s in resp['Results']['series']:
            if not s['data']:
                continue
            latest = max(s['data'], key=lambda d: d['year'])
            soc, key = series[s['seriesID']]
            try:
                out[soc][key] = int(latest['value'])
                year = max(year or latest['year'], latest['year'])
            except ValueError:   # '-' or '*': not published / top-coded
                pass
    return out, year

def main():
    proj = {}
    with open(PROJECTIONS, encoding='utf-8') as fh:
        next(fh)
        for line in fh:
            soc, pct, _median, _title = line.rstrip('\n').split('\t')
            proj[soc] = float(pct)
    codes = sorted({s for v in SOC.values() for s in v})
    missing = [s for s in codes if s not in proj]
    if missing:
        sys.exit(f'Missing projections for {missing}')
    wages, wage_year = fetch_wages(codes)

    careers = json.load(open(CAREERS, encoding='utf-8'))
    for cat in careers.values():
        for name, d in cat['subjects'].items():
            if name not in SOC:
                continue
            socs = SOC[name]
            pct = round(sum(proj[s] for s in socs) / len(socs), 1)
            mag, label = magnitude(pct)
            d['growth'] = {'direction': 'positive' if pct >= 1 else 'negative' if pct <= -1 else 'neutral',
                           'magnitude': mag, 'pct': pct}
            d['demand'] = {'label': label, 'pct': pct, 'src': PERIOD_SRC}
            if name in KEEP_SALARY:
                continue
            p25 = [wages[s]['p25'] for s in socs]
            p75 = [wages[s]['p75'] for s in socs]
            if None in p25 or None in p75:
                print(f'  {name}: no published annual wage range, salary kept')
                continue
            lo = round(sum(p25) / len(p25), -3)
            hi = round(sum(p75) / len(p75), -3)
            if d.get('salaryUS_min') and d.get('salaryEU_min'):
                d['salaryEU_min'] = int(round(lo * d['salaryEU_min'] / d['salaryUS_min'], -3))
                d['salaryEU_max'] = int(round(hi * d['salaryEU_max'] / d['salaryUS_max'], -3))
            d['salaryUS_min'], d['salaryUS_max'] = int(lo), int(hi)

    with open(CAREERS, 'w', encoding='utf-8') as fh:
        json.dump(careers, fh, indent=2, ensure_ascii=False)
    print(f'Updated {len(SOC)} careers: OEWS wages {wage_year}, projections 2025-35')

if __name__ == '__main__':
    main()
