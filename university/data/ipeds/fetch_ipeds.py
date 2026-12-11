"""Download IPEDS 2023-24 tuition and fall 2023/2024 admissions for all schools.

Part of the US university refresh (see CLAUDE.md, universities.json). Run from a scratch folder:
the downloads (*.json) are written to and read from the current directory, not the repo.
Order: fetch_ipeds.py -> fetch_directory.py -> fetch_completions.py -> averages.py -> build_us.py [--apply]
"""
import json,subprocess,sys
def pull(url,out):
    rows=[]
    while url:
        r=json.loads(subprocess.run(['curl','-s','-m','300',url],capture_output=True).stdout)
        rows+=r['results']; url=r.get('next'); print(out,len(rows),file=sys.stderr)
    json.dump(rows,open(out,'w'))
B='https://educationdata.urban.org/api/v1/college-university/ipeds/'
pull(B+'academic-year-tuition/2023/?level_of_study=1','tui2023.json')
pull(B+'admissions-enrollment/2024/?sex=99','adm2024.json')
pull(B+'admissions-enrollment/2023/?sex=99','adm2023.json')
