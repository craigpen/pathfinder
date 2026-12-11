"""Download IPEDS 2023 bachelor's (award level 7) and professional-doctorate (23) completions by CIP code.

Part of the US university refresh (see CLAUDE.md, universities.json). Run from a scratch folder:
the downloads (*.json) are written to and read from the current directory, not the repo.
Order: fetch_ipeds.py -> fetch_directory.py -> fetch_completions.py -> averages.py -> build_us.py [--apply]
"""
import json,subprocess,sys
B='https://educationdata.urban.org/api/v1/college-university/ipeds/completions-cip-6/2023/?sex=99&race=99&majornum=1&award_level='
for lvl,out in ((7,'comp_bach.json'),(23,'comp_prof.json')):
    rows=[];url=B+str(lvl)
    while url:
        for i in range(5):
            try:
                r=json.loads(subprocess.run(['curl','-s','-m','600',url],capture_output=True).stdout); break
            except Exception: pass
        rows+=[(x['unitid'],x['cipcode_6digit'],x['awards_6digit']) for x in r['results']]; url=r.get('next')
        print(out,len(rows),r['count'],file=sys.stderr)
    json.dump(rows,open(out,'w'))
