"""Download the IPEDS 2023 directory (degree-granting) and fall 2023 undergraduate enrollment.

Part of the US university refresh (see CLAUDE.md, universities.json). Run from a scratch folder:
the downloads (*.json) are written to and read from the current directory, not the repo.
Order: fetch_ipeds.py -> fetch_directory.py -> fetch_completions.py -> averages.py -> build_us.py [--apply]
"""
import json, subprocess
B = 'https://educationdata.urban.org/api/v1/college-university/ipeds/'
def pull(url, out, keep=None):
    rows = []
    while url:
        r = json.loads(subprocess.run(['curl', '-s', '-m', '300', url], capture_output=True).stdout)
        rows += r['results']; url = r.get('next')
    json.dump(rows, open(out, 'w'))
pull(B + 'directory/2023/?degree_granting=1', 'dir2023_full.json')
pull(B + 'fall-enrollment/2023/undergraduate/race/sex/?race=99&sex=99&ftpt=99&degree_seeking=1&class_level=99', 'enr2023.json')
