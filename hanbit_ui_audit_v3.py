#!/usr/bin/env python3
"""Hanbit audit controller. Python 3.9+, standard library only. Single writer."""
import argparse, json, os, pathlib, shlex, subprocess, sys, hashlib

CATEGORIES = ('function','hierarchy','typography','ia','interaction','cognitive_load','accessibility','responsive','performance','states','visual_navigation','chess_learning','design_consistency')
VISUAL = ('purpose','primary_action','navigation','affordance','orientation','feedback','recovery','back')
FINAL = 'final-review'

def require(ok, message):
    if not ok: raise ValueError(message)
def read(p): return json.loads(p.read_text(encoding='utf-8'))
def save(p, data):
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix+'.tmp')
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')
    os.replace(tmp,p)
def nonempty(v): return isinstance(v,str) and bool(v.strip())
def inventory(path):
    rows=read(path)
    require(isinstance(rows,list) and rows,'Inventory must be a nonempty array')
    ids=set()
    for x in rows:
        require(isinstance(x,dict) and nonempty(x.get('id')) and nonempty(x.get('screen')),'Each item needs id and screen')
        require(x['id'] not in ids and x['id']!=FINAL,'Duplicate or reserved id')
        ids.add(x['id'])
    return rows

def validate(r, item, root):
    require(isinstance(r,dict) and r.get('id')==item['id'],'Report ID mismatch')
    require(r.get('status')=='done','Report is blocked or incomplete')
    for k in ('findings','changes','limitations','research','tests','visual_navigation','evidence'):
        require(isinstance(r.get(k),list),f'Missing list: {k}')
    checks=r.get('criteria',{})
    require(isinstance(checks,dict),'criteria must be an object')
    for k in CATEGORIES:
        c=checks.get(k,{})
        require(isinstance(c,dict) and c.get('result') in ('pass','na') and nonempty(c.get('reason')),f'Unresolved criterion: {k}')
        if k in ('function','visual_navigation','design_consistency'): require(c['result']=='pass',f'{k} cannot be skipped')
    for f in r['findings']:
        require(isinstance(f,dict) and f.get('severity') in ('critical','high','medium','low') and nonempty(f.get('problem')) and f.get('resolution') in ('fixed','deferred') and nonempty(f.get('evidence')),'Invalid finding')
        require(f['severity'] not in ('critical','high') or f['resolution']=='fixed','Unresolved serious finding')
    require(r['research'],'Research evidence required')
    for s in r['research']:
        require(isinstance(s,dict) and all(nonempty(s.get(k)) for k in ('url','finding','application','limitations')) and s['url'].startswith(('https://','http://')),'Invalid research record')
    require(r['tests'],'Test evidence required')
    for t in r['tests']:
        require(isinstance(t,dict) and t.get('result')=='pass' and all(nonempty(t.get(k)) for k in ('name','command','evidence')),'Failed or incomplete test')
    seen=set()
    for v in r['visual_navigation']:
        require(isinstance(v,dict) and v.get('result') in ('pass','na') and all(nonempty(v.get(k)) for k in ('task','cues','evidence','category')),'Invalid visual-navigation record')
        seen.add(v['category'])
        if v['category'] in ('purpose','primary_action','navigation'): require(v['result']=='pass','Essential visual task cannot be skipped')
    require(set(VISUAL)<=seen,'Missing visual-navigation categories')
    # Screenshot/rendered evidence requirement skipped by project decision (headless environment).
    # Evidence entries are optional; if provided, they must be well-formed.
    ev=r.get('evidence',[])
    require(isinstance(ev,list),'evidence must be a list')
    for e in ev:
        require(isinstance(e,dict) and nonempty(e.get('path')) and nonempty(e.get('kind')),'Invalid evidence entry')
        pth=(root/e['path']).resolve()
        if pth.exists():
            require(pth.is_relative_to(root) and pth.is_file() and pth.stat().st_size>0,'Evidence file invalid: '+str(pth))
    if item['id']==FINAL:
        require(isinstance(r.get('journeys'),list) and r['journeys'] and all(isinstance(j,dict) and j.get('result')=='pass' and nonempty(j.get('task')) and nonempty(j.get('evidence')) for j in r['journeys']),'Final journey evidence required')
        require(r.get('inventory_reconciled') is True,'Final inventory reconciliation required')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('action',choices=['init','upgrade','sync','next','complete','status','run','reopen','schema'])
    ap.add_argument('--queue',default='.hanbit-audit/queue.json'); ap.add_argument('--inventory'); ap.add_argument('--report'); ap.add_argument('--agent'); ap.add_argument('--id'); ap.add_argument('--master',default='HANBIT_DESIGN_MASTER.md'); ap.add_argument('--max-tasks',type=int,default=0)
    a=ap.parse_args(); root=pathlib.Path.cwd().resolve(); q=pathlib.Path(a.queue); report=pathlib.Path(a.report) if a.report else q.parent/'report.json'
    def fresh(x): return dict(x,status='pending')
    def final(): return fresh({'id':FINAL,'screen':'Application-wide consistency, journeys and regression audit'})
    def example(id):
        return dict(id=id,status='done',findings=[],changes=[],limitations=[],research=[dict(url='https://example.org',finding='actual finding',application='actual application',limitations='actual limitations')],tests=[dict(name='test',command='actual command',result='pass',evidence='actual log reference')],visual_navigation=[dict(category=k,task='actual task',cues='actual cues',evidence='actual observation',result='pass') for k in VISUAL],evidence=[dict(kind=k,path='actual/project-relative/path') for k in ('before','after','masked','test-log')],journeys=[],inventory_reconciled=False)
    if a.action=='schema': print(json.dumps(example(a.id or 'screen-id'),indent=2)); return
    if a.action=='init':
        require(not q.exists(),'Queue exists; use upgrade or sync'); require(a.inventory,'--inventory required')
        save(q,{'version':3,'items':[fresh(x) for x in inventory(pathlib.Path(a.inventory))]+[final()]}); return
    require(q.exists(),'Initialize first'); d=read(q)
    if a.action=='upgrade':
        if isinstance(d,list):
            backup=q.with_name('queue.pre-v3.json'); require(not backup.exists(),'Backup exists; inspect before migrating'); save(backup,d)
            d={'version':3,'items':d}
        require(d.get('version')==3,'Unknown queue version')
        for x in d['items']:
            if x.get('status')=='done':
                try: validate(x.get('report'),x,root)
                except (ValueError,TypeError): x['previous_report']=x.pop('report',{}); x['status']='pending'
        save(q,d); print('Migration complete; insufficiently verified tasks requeued.'); return
    require(isinstance(d,dict) and d.get('version')==3,'Run upgrade first'); items=d['items']
    if a.action=='sync':
        require(a.inventory,'--inventory required'); new=inventory(pathlib.Path(a.inventory)); old={x['id']:x for x in items if x['id']!=FINAL}
        # Preserve removed entries for audit; agent must account for retired routes.
        merged=[]
        for x in new:
            prior=old.pop(x['id'],None)
            if prior:
                changed=any(prior.get(k)!=v for k,v in x.items() if k not in ('status','report'))
                prior.update({k:v for k,v in x.items() if k not in ('status','report')})
                if changed: prior['status']='pending'
                merged.append(prior)
            else: merged.append(fresh(x))
        for x in old.values(): x['status']='pending'; x['retired_candidate']=True; merged.append(x)
        d['items']=merged+[final()]; save(q,d); return
    if a.action=='reopen':
        target=next((x for x in items if x['id']==a.id),None); require(target is not None,'Unknown id'); target['status']='pending'; items[-1]['status']='pending'; save(q,d); return
    if a.action=='status':
        for x in items: print(x['status'],x['id'],x['screen'])
        print(f"{sum(x['status']=='done' for x in items)}/{len(items)} complete"); return
    def current(): return next((x for x in items if x['status']!='done'),None)
    def prompt(x):
        if not x: return 'Audit complete. Review evidence and remaining limitations.'
        master=pathlib.Path(a.master); require(master.is_file(),'Master prompt missing: '+str(master))
        return f'''Read and follow the entire {master.resolve()} before acting. Current task: {json.dumps(x,ensure_ascii=False)}\nUse the current navy/cobalt tactile identity, not Obsidian. Inspect, render, research, diagnose, implement and verify. Follow every master criterion, including text masking. Write the report to {report.resolve()}. Obtain schema with python hanbit_ui_audit_v3.py schema --id {shlex.quote(x['id'])}. Replace all example values with real evidence. Store evidence inside the project. If blocked, write status blocked and explain; do not fabricate evidence. Do not edit the queue. If shared changes invalidate completed screens, reopen them after this task is accepted. For final-review reconcile inventory, run full checks and record complete journeys. In manual mode run complete and follow the next prompt; in CLI mode return after writing report and let the controller advance.\n'''
    def complete():
        x=current(); require(x is not None,'No pending task'); r=read(report); validate(r,x,root)
        x.update(status='done',report=r); save(q,d)
    if a.action=='next': print(prompt(current()))
    elif a.action=='complete': complete(); print(prompt(current()))
    elif a.action=='run':
        require(a.agent,'--agent must be a real CLI accepting stdin'); require(a.max_tasks>=0,'Invalid task limit'); n=0
        while current() and (not a.max_tasks or n<a.max_tasks):
            report.unlink(missing_ok=True)
            result=subprocess.run(shlex.split(a.agent),input=prompt(current())+'\nCLI mode: write report and return; do not run controller commands.',text=True)
            require(result.returncode==0 and report.is_file(),'Agent failed or no report; queue preserved'); complete(); n+=1
        print(prompt(current()))
if __name__=='__main__':
    try: main()
    except (ValueError,OSError,TypeError,KeyError) as e: sys.exit('Audit stopped: '+str(e))
