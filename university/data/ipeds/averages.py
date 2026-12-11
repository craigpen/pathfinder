"""Compute enrollment-weighted tuition averages (avg2023.json) for tuition-averages.json.

Part of the US university refresh (see CLAUDE.md, universities.json). Run from a scratch folder:
the downloads (*.json) are written to and read from the current directory, not the repo.
Order: fetch_ipeds.py -> fetch_directory.py -> fetch_completions.py -> averages.py -> build_us.py [--apply]
"""
import os
import json,collections
d={x['unitid']:x for x in json.load(open('dir2023_full.json'))}
enr={e['unitid']:e['enrollment_fall'] for e in json.load(open('enr2023.json'))}
tui=collections.defaultdict(dict)
for t in json.load(open('tui2023.json')):
    v=t['tuition_fees_published'] if (t['tuition_fees_published'] or 0)>0 else t['tuition_fees_ft']
    if v and v>0: tui[t['unitid']][t['tuition_type']]=v
def wavg(items):
    w=sum(e for _,e in items); return round(sum(v*e for v,e in items)/w) if w else None
four_pub=collections.defaultdict(list); out=[]; priv=[]; cc=collections.defaultdict(list); ccall=[]
for uid,x in d.items():
    e=enr.get(uid) or 0; t=tui.get(uid)
    if not t or e<=0: continue
    basic=x.get('cc_basic_2021') or 0
    if x['institution_level']==4 and 15<=basic<=23:
        if x['inst_control']==1 and 3 in t and 4 in t:
            four_pub[x['state_abbr']].append((t[3],e)); out.append((t[4],e))
        elif x['inst_control']==2 and 4 in t: priv.append((t[4],e))
    if x['inst_control']==1 and 2 in t and (x['institution_level']==2 or 1<=basic<=14):
        cc[x['state_abbr']].append((t[2],e)); ccall.append((t[2],e))
res={'instate':{s:wavg(v) for s,v in sorted(four_pub.items())},'outofstate':wavg(out),'private':wavg(priv),
     'community':{s:wavg(v) for s,v in sorted(cc.items())},'community_national':wavg(ccall)}
json.dump(res,open('avg2023.json','w'),indent=2)
old=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tuition-averages.json')))
print('outofstate',old['outofstate'],'->',res['outofstate'],'| private',old['private'],'->',res['private'],'| cc national',res['community_national'])
for s in ['NY','CA','TX','FL','NC','MA','MI','VT','WY','DC','PR']:
    print(s,old['instate'].get(s),'->',res['instate'].get(s),'| cc',res['community'].get(s))
print('states missing cc:',sorted(set(res['instate'])-set(res['community'])), 'old states',len(old['instate']),'new',len(res['instate']))
