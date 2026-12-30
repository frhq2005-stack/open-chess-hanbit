"""Hanbit curriculum compiler v2. Use only authorized source material."""
import argparse,json,pathlib,uuid,collections,time,urllib.request,urllib.parse,urllib.error,os
P=pathlib.Path
BASE='https://firebasestorage.googleapis.com/v0/b/cheab-97e6a.firebasestorage.app/o/'
def load(p): return json.loads(p.read_text(encoding='utf-8'))
def save(p,d):
 p.parent.mkdir(parents=True,exist_ok=True); t=p.with_suffix('.tmp'); t.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf-8'); t.replace(p)
def uid(s): return str(uuid.uuid5(uuid.NAMESPACE_URL,'hanbit:'+s))
def walk(nodes,path=()):
 for n in nodes:
  q=path+(n,)
  if n.get('children'): yield from walk(n['children'],q)
  else: yield q
def merge(slug,docs,out):
 lines={}; positions=collections.defaultdict(set); edges=collections.defaultdict(set); color=docs[0]['orientation']; name=docs[0]['name']; root={'children':{},'endpoints':[]}
 for d in sorted(docs,key=lambda d:int(d['eloKey']),reverse=True):
  assert d['orientation']==color
  for c in d['chapters']:
   t=d['trees'][c['id']]
   for path in walk(t['nodes']):
    key=tuple(n['uci'] for n in path); node=root; before=' '.join(t['rootFen'].split()[:4]); prefix=[]
    for n in path:
     prefix.append(n['uci']); after=' '.join(n['fen'].split()[:4]); positions[after].add(' '.join(prefix)); edges[before].add(n['uci']); before=after
     node=node['children'].setdefault(n['uci'],{'san':n['san'],'fen':n['fen'],'children':{},'endpoints':[]})
    if key not in lines: lines[key]={'id':'line-'+uid(slug+' '+ ' '.join(key)),'path':path,'sources':[]}
    src={'elo':d['eloKey'],'generatedAt':d.get('generatedAt'),'chapter':c,'notes':[n.get('comment','') for n in path]}; lines[key]['sources'].append(src); node['endpoints'].append(lines[key]['id']) if lines[key]['id'] not in node['endpoints'] else None
 export=[]; metadata={}; counters=collections.Counter()
 for key,v in lines.items():
  c=v['sources'][0]['chapter']; kind={'chapter':'main','subchapter':'variation','section':'sub-variation','subsection':'sub-variation'}.get(c['level'],'variation'); counters[kind]+=1
  path=v['path']; pgn=' '.join((str(i//2+1)+'. ' if i%2==0 else '')+n['san'] for i,n in enumerate(path)); item={'id':v['id'],'kind':kind,'label':c['title'],'pgn':pgn,'notes':v['sources'][0]['notes']}; export.append(item); metadata[v['id']]=v['sources']
 save(out/(slug+'.hanbit.json'),{'format':'hanbit-manual-openings','version':1,'openings':[{'id':'opening-'+uid(slug),'updatedAt':int(time.time()*1000),'name':name,'eco':'','summary':'','color':color,'tags':[],'lines':export}]})
 save(out/(slug+'.master.json'),{'slug':slug,'name':name,'color':color,'tree':root,'sourcesByLine':metadata,'transpositions':{k:sorted(v) for k,v in positions.items() if len(v)>1},'trainingSideAlternatives':{k:sorted(v) for k,v in edges.items() if k.split()[1]==color and len(v)>1}})
 p=out/(slug+".master.json"); save(p,enrich(load(p)))
 print(slug,len(export),'unique lines',dict(counters))
def enrich(master):
 slug=master['slug']; color=master['color']; profiles={}; positions={}; lessons={}; paths={}; explanations={}
 def visit(node,prefix=(),before=None):
  for lid in node['endpoints']: paths[lid]=list(prefix)
  for uci,n in node['children'].items():
   after=' '.join(n['fen'].split()[:4]); pid=uid(after); positions[pid]=after
   step={'uci':uci,'san':n['san'],'positionId':pid}
   if before is not None and positions[before].split()[1]==color:
    step['reviewId']=uid(before+':'+uci)
   visit(n,prefix+(step,),pid)
 visit(master['tree'])
 for lid,sources in master['sourcesByLine'].items():
  for s in sources:
   e=str(s['elo']); c=s['chapter']; p=profiles.setdefault(e,{'rating':int(e),'chapters':{},'modules':[],'lessonIds':[],'recommendations':{},'sourceDates':[]})
   if s.get('generatedAt') not in p['sourceDates']: p['sourceDates'].append(s.get('generatedAt'))
   cid=uid(slug+':'+e+':'+str(c['id'])); parent=uid(slug+':'+e+':'+str(c['parentId'])) if c.get('parentId') else None
   ch=p['chapters'].setdefault(cid,{'title':c['title'],'level':c['level'],'parentId':parent,'order':c.get('order',0),'lessonIds':[],'metadata':c,'children':[]})
   lessonid=uid(cid+':'+lid); ch['lessonIds'].append(lessonid); p['lessonIds'].append(lessonid)
   path=paths[lid]; drills=[]
   for i,step in enumerate(path):
    if 'reviewId' not in step: continue
    prev=path[i-1]['positionId']; rid=step['reviewId']; p['recommendations'].setdefault(prev,[])
    if step['uci'] not in p['recommendations'][prev]: p['recommendations'][prev].append(step['uci'])
    explanations.setdefault(rid,{'status':'needs_authoring','intention':None,'opponentThreat':None,'plan':None,'alternatives':[],'annotations':[],'evidence':[]})
    drills.append({'reviewId':rid,'positionId':prev,'expectedUci':step['uci'],'ply':i+1,'explanationId':rid})
   lessons[lessonid]={'lineId':lid,'chapterId':cid,'rating':int(e),'title':c['title'],'incomplete':bool(c.get('incomplete')),'drills':drills,'modes':['guided','recall','review'],'sourceNotes':s['notes']}
 for e,p in profiles.items():
  for cid,ch in p['chapters'].items():
   parent=ch['parentId']
   if parent in p['chapters'] and parent!=cid: p['chapters'][parent]['children'].append(cid)
   else: p['modules'].append(cid)
  def order(cid): return (str(p['chapters'][cid]['order']).zfill(12),cid)
  p['modules'].sort(key=order)
  for ch in p['chapters'].values(): ch['children'].sort(key=order)
  p['conflicts']={k:v for k,v in p['recommendations'].items() if len(v)>1}
 master.update({'format':'hanbit-curriculum','version':2,'profiles':profiles,'positions':positions,'paths':paths,'lessons':lessons,'explanations':explanations,'presentation':{'tabs':['overview','learn','repertoire','ideas','traps','practice','review','reference'],'defaultView':'learn','referenceAccess':'all','profileSelection':'explicit','reviewIdentity':'position-and-move','guidance':['arrows','hints','unaided'],'explanationPolicy':'show only verified content; missing content stays null','navigation':'profile/modules/chapters/lessons'},'validation':{'legality':'not_checked','hierarchy':'source_preserved','explanations':'not_authored','positionIdentity':'source FEN first four fields'}})
 return master
def main():
 a=argparse.ArgumentParser(); a.add_argument('--manifest',type=P,required=True); a.add_argument('--input',type=P,required=True); a.add_argument('--output',type=P,required=True); a.add_argument('--slug'); a.add_argument('--download',action='store_true'); a.add_argument('--yes',action='store_true',help='Non-interactive confirmation (only use when reuse is authorized)'); args=a.parse_args(); args.input.mkdir(parents=True,exist_ok=True)
 if args.download and input("Confirm authorized retrieval and reuse (yes): ") != "yes": raise SystemExit("Download cancelled")
 for c in load(args.manifest)['courses']:
  s=c['slug']; docs=[]
  if args.slug and s!=args.slug: continue
  for e in c['eloKeys']:
   p=args.input/f'courses-v5_{s}_{s}-{e}.json'
   if not p.exists() and args.download:
    url=BASE+urllib.parse.quote(f'courses-v5/{s}/{s}-{e}.json',safe='')+'?alt=media'
    try:
     with urllib.request.urlopen(url,timeout=45) as r: d=json.load(r)
     if d['slug']!=f'{s}-{e}': raise ValueError('unexpected slug')
     save(p,d)
    except urllib.error.HTTPError as ex:
     if ex.code in (401,403,429): raise SystemExit(f'Stopping: HTTP {ex.code}')
     print(url,ex); continue
    except (OSError,ValueError) as ex: print(url,ex); continue
    finally: time.sleep(1)
   if p.exists():
    d=load(p); assert d['slug']==f'{s}-{e}'; docs.append(d)
  if docs: merge(s,docs,args.output)
  if len(docs)!=len(c['eloKeys']): print(s,'missing editions:',len(c['eloKeys'])-len(docs))
if __name__=='__main__': main()
