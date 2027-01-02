import argparse, json, pathlib, uuid, collections, time, urllib.request, urllib.parse, urllib.error, os, sys, traceback
from datetime import datetime, timezone
import chess

P = pathlib.Path
BASE='https://firebasestorage.googleapis.com/v0/b/cheab-97e6a.firebasestorage.app/o/'

def load(p): return json.loads(P(p).read_text(encoding='utf-8'))
def save_json(p, d):
    p=P(p); p.parent.mkdir(parents=True, exist_ok=True)
    t=p.with_suffix(p.suffix+'.tmp')
    t.write_text(json.dumps(d, ensure_ascii=False, separators=(',',':')), encoding='utf-8')
    t.replace(p)

def uid(s): return str(uuid.uuid5(uuid.NAMESPACE_URL,'hanbit:'+s))

def walk(nodes,path=()):
    for n in nodes:
        q=path+(n,)
        if n.get('children'): yield from walk(n['children'],q)
        else: yield q

def merge(slug, docs):
    lines={}; positions=collections.defaultdict(set); edges=collections.defaultdict(set); color=docs[0]['orientation']; name=docs[0]['name']; root={'children':{},'endpoints':[]}
    for d in sorted(docs,key=lambda d:int(d['eloKey']),reverse=True):
        if d['orientation']!=color: raise ValueError(f'{slug}: orientation mismatch')
        for c in d['chapters']:
            t=d['trees'][c['id']]
            for path in walk(t['nodes']):
                key=tuple(n['uci'] for n in path); node=root; before=' '.join(t['rootFen'].split()[:4]); prefix=[]
                for n in path:
                    prefix.append(n['uci']); after=' '.join(n['fen'].split()[:4]); positions[after].add(' '.join(prefix)); edges[before].add(n['uci']); before=after
                    node=node['children'].setdefault(n['uci'],{'san':n['san'],'fen':n['fen'],'children':{},'endpoints':[]})
                if key not in lines: lines[key]={'id':'line-'+uid(slug+' '+ ' '.join(key)),'path':path,'sources':[]}
                src={'elo':d['eloKey'],'generatedAt':d.get('generatedAt'),'chapter':c,'notes':[n.get('comment','') for n in path]}
                lines[key]['sources'].append(src)
                if lines[key]['id'] not in node['endpoints']: node['endpoints'].append(lines[key]['id'])
    export=[]; metadata={}; counters=collections.Counter()
    for key,v in lines.items():
        c=v['sources'][0]['chapter']; kind={'chapter':'main','subchapter':'variation','section':'sub-variation','subsection':'sub-variation'}.get(c['level'],'variation'); counters[kind]+=1
        path=v['path']; pgn=' '.join((str(i//2+1)+'. ' if i%2==0 else '')+n['san'] for i,n in enumerate(path))
        item={'id':v['id'],'kind':kind,'label':c['title'],'pgn':pgn,'notes':v['sources'][0]['notes']}
        export.append(item); metadata[v['id']]=v['sources']
    hanbit={'format':'hanbit-manual-openings','version':1,'openings':[{'id':'opening-'+uid(slug),'updatedAt':int(time.time()*1000),'name':name,'eco':'','summary':'','color':color,'tags':[],'lines':export}]}
    master={'slug':slug,'name':name,'color':color,'tree':root,'sourcesByLine':metadata,'transpositions':{k:sorted(v) for k,v in positions.items() if len(v)>1},'trainingSideAlternatives':{k:sorted(v) for k,v in edges.items() if k.split()[1]==color and len(v)>1}}
    master=enrich(master)
    return hanbit, master, dict(counters), len(export)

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
        def order(cid, p=p): return (str(p['chapters'][cid]['order']).zfill(12),cid)
        p['modules'].sort(key=order)
        for ch in p['chapters'].values(): ch['children'].sort(key=order)
        p['conflicts']={k:v for k,v in p['recommendations'].items() if len(v)>1}
    master.update({'format':'hanbit-curriculum','version':2,'profiles':profiles,'positions':positions,'paths':paths,'lessons':lessons,'explanations':explanations,'presentation':{'tabs':['overview','learn','repertoire','ideas','traps','practice','review','reference'],'defaultView':'learn','referenceAccess':'all','profileSelection':'explicit','reviewIdentity':'position-and-move','guidance':['arrows','hints','unaided'],'explanationPolicy':'show only verified content; missing content stays null','navigation':'profile/modules/chapters/lessons'},'validation':{'legality':'not_checked','hierarchy':'source_preserved','explanations':'not_authored','positionIdentity':'source FEN first four fields'}})
    return master

def validate_master(master):
    errors=[]; warnings=[]
    positions = master.get('positions', {})
    paths = master.get('paths', {})
    lessons = master.get('lessons', {})
    explanations = master.get('explanations', {})
    profiles = master.get('profiles', {})
    # paths replay
    for lid, steps in paths.items():
        board = chess.Board()
        for i, step in enumerate(steps):
            uci=step.get('uci'); san=step.get('san'); pid=step.get('positionId')
            try: move=chess.Move.from_uci(uci)
            except Exception: errors.append(f'{lid} step {i} bad uci {uci}'); break
            if move not in board.legal_moves: errors.append(f'{lid} step {i} illegal {uci} at {board.fen()}'); break
            board_san=board.san(move)
            if board_san.rstrip('+#') != str(san).rstrip('+#'): warnings.append(f'{lid} step {i} san mismatch {san}!={board_san}')
            board.push(move)
            fen4=' '.join(board.fen().split()[:4])
            if pid not in positions: errors.append(f'{lid} step {i} missing position {pid}'); break
            if positions[pid] != fen4: errors.append(f'{lid} step {i} fen mismatch'); break
        if len(errors)>200: errors.append('too many path errors; stopping'); break
    # lessons/drills
    for lesson_id, lesson in lessons.items():
        lid=lesson.get('lineId')
        if lid not in paths: errors.append(f'lesson {lesson_id} missing line {lid}'); continue
        path=paths[lid]
        for dr in lesson.get('drills', []):
            rid=dr.get('reviewId'); pid=dr.get('positionId'); uci=dr.get('expectedUci'); ply=dr.get('ply')
            if rid not in explanations: errors.append(f'lesson {lesson_id} missing explanation {rid}')
            if pid not in positions: errors.append(f'lesson {lesson_id} missing position {pid}')
            if not isinstance(ply,int) or ply<1 or ply>len(path): errors.append(f'lesson {lesson_id} bad ply {ply}'); continue
            step=path[ply-1]
            if step.get('uci')!=uci: errors.append(f'lesson {lesson_id} drill uci mismatch at ply {ply}')
            if step.get('positionId')==pid: errors.append(f'lesson {lesson_id} drill position is step pos not before-pos')
            if pid in positions:
                try:
                    b=chess.Board(positions[pid]+' 0 1'); m=chess.Move.from_uci(uci)
                    if m not in b.legal_moves: errors.append(f'lesson {lesson_id} illegal drill {uci}')
                except Exception as ex: errors.append(f'lesson {lesson_id} drill replay error {ex}')
        if len(errors)>400: errors.append('too many lesson errors; stopping'); break
    # trainingSideAlternatives
    for fen4,moves in master.get('trainingSideAlternatives',{}).items():
        for uci in moves:
            try:
                b=chess.Board(fen4+' 0 1'); m=chess.Move.from_uci(uci)
                if m not in b.legal_moves: errors.append(f'trainingSideAlternatives illegal {uci}')
            except Exception as ex: errors.append(f'trainingSideAlternatives error {ex}')
        if len(errors)>500: break
    # profile recommendations
    for e,prof in profiles.items():
        for pid,moves in prof.get('recommendations',{}).items():
            if pid not in positions: warnings.append(f'profile {e} recommendation unknown position')
            for uci in moves:
                if pid in positions:
                    try:
                        b=chess.Board(positions[pid]+' 0 1'); m=chess.Move.from_uci(uci)
                        if m not in b.legal_moves: errors.append(f'profile {e} illegal recommendation {uci}')
                    except Exception as ex: errors.append(f'profile {e} recommendation error {ex}')
        # hierarchy
        chapters=prof.get('chapters',{})
        for cid,ch in chapters.items():
            parent=ch.get('parentId')
            if parent and parent not in chapters: errors.append(f'profile {e} missing parent {parent}')
            for child in ch.get('children',[]): 
                if child not in chapters: errors.append(f'profile {e} missing child {child}')
        for mid in prof.get('modules',[]):
            if mid not in chapters: errors.append(f'profile {e} missing module {mid}')
        for cid,ch in chapters.items():
            for lid in ch.get('lessonIds',[]):
                if lid not in lessons: errors.append(f'profile {e} missing lesson {lid}')
        if len(errors)>600: break
    # transpositions
    for fen4, srcs in master.get('transpositions',{}).items():
        if fen4 not in set(positions.values()): warnings.append(f'transposition key not in positions values')
        for src in srcs[:20]:
            b=chess.Board(); ok=True
            for uci in str(src).split():
                try: m=chess.Move.from_uci(uci)
                except Exception: errors.append(f'transposition bad uci {uci}'); ok=False; break
                if m not in b.legal_moves: errors.append(f'transposition illegal {uci}'); ok=False; break
                b.push(m)
            if ok:
                end=' '.join(b.fen().split()[:4])
                if end!=fen4: errors.append('transposition replay mismatch')
        if len(errors)>700: break
    master['validation'] = {'legality':'validated_python_chess' if not errors else 'invalid', 'hierarchy':'source_preserved', 'explanations':'not_authored', 'positionIdentity':'source FEN first four fields', 'errorCount':len(errors), 'warningCount':len(warnings)}
    return errors, warnings

def split_master(master, out_dir):
    out=P(out_dir); out.mkdir(parents=True, exist_ok=True)
    profiles_summary={}
    for k,p in master['profiles'].items():
        profiles_summary[k]={'rating':p['rating'],'modules':p['modules'],'lessonCount':len(p.get('lessonIds',[])),'sourceDates':p.get('sourceDates',[]),'conflictCount':len(p.get('conflicts',{}))}
    index={'format':master['format'],'version':master['version'],'slug':master['slug'],'name':master['name'],'color':master['color'],'presentation':master.get('presentation'),'validation':master.get('validation'),'profiles':profiles_summary,'transpositionCount':len(master.get('transpositions',{})),'trainingSideAlternativeCount':len(master.get('trainingSideAlternatives',{})),'counts':{'positions':len(master['positions']),'paths':len(master['paths']),'lessons':len(master['lessons']),'explanations':len(master['explanations'])}}
    save_json(out/'index.json', index)
    for k,p in master['profiles'].items(): save_json(out/f'profile-{k}.json', p)
    save_json(out/'positions.json', master['positions'])
    save_json(out/'paths.json', master['paths'])
    save_json(out/'lessons.json', master['lessons'])
    save_json(out/'explanations.json', master['explanations'])
    save_json(out/'transpositions.json', master.get('transpositions',{}))
    save_json(out/'alternatives.json', master.get('trainingSideAlternatives',{}))

def download_edition(slug, elo, source_dir, log):
    p=P(source_dir)/f'courses-v5_{slug}_{slug}-{elo}.json'
    if p.exists():
        return p, 'cached'
    url=BASE+urllib.parse.quote(f'courses-v5/{slug}/{slug}-{elo}.json', safe='')+'?alt=media'
    try:
        req=urllib.request.Request(url, headers={'User-Agent':'hanbit-curriculum-pipeline/2'})
        with urllib.request.urlopen(req, timeout=60) as r:
            d=json.load(r)
        if d.get('slug') != f'{slug}-{elo}':
            raise ValueError(f"unexpected slug {d.get('slug')}")
        save_json(p,d)
        log.append({'event':'download_ok','slug':slug,'elo':elo,'url':url})
        return p, 'downloaded'
    except urllib.error.HTTPError as ex:
        body=''
        try: body=ex.read().decode('utf-8','ignore')[:200]
        except Exception: pass
        log.append({'event':'http_error','slug':slug,'elo':elo,'status':ex.code,'url':url,'body':body})
        if ex.code in (401,403,429):
            raise
        return None, f'http_{ex.code}'
    except Exception as ex:
        log.append({'event':'error','slug':slug,'elo':elo,'url':url,'error':str(ex)})
        return None, 'error'

def process_course(course, source_dir, out_dir, split_dir, log, delay=1.0):
    slug=course['slug']; elos=course.get('eloKeys',[])
    docs=[]; missing=[]
    for elo in elos:
        try:
            p, status = download_edition(slug, elo, source_dir, log)
        except urllib.error.HTTPError as ex:
            return {'slug':slug,'status':'stopped','http':ex.code,'missing':missing,'downloaded':len(docs)}
        if status == 'downloaded':
            time.sleep(delay)
        if p and p.exists():
            try:
                d=load(p)
                if d.get('slug') != f'{slug}-{elo}':
                    log.append({'event':'slug_mismatch','slug':slug,'elo':elo,'got':d.get('slug')})
                    missing.append(elo); continue
                docs.append(d)
            except Exception as ex:
                log.append({'event':'load_error','slug':slug,'elo':elo,'error':str(ex)})
                missing.append(elo)
        else:
            missing.append(elo)
    if not docs:
        return {'slug':slug,'status':'missing','missing':missing,'editions':0}
    try:
        hanbit, master, counters, line_count = merge(slug, docs)
    except Exception as ex:
        log.append({'event':'merge_error','slug':slug,'error':str(ex),'trace':traceback.format_exc()[-1000:]})
        return {'slug':slug,'status':'merge_error','error':str(ex),'missing':missing,'editions':len(docs)}
    errors, warnings = validate_master(master)
    save_json(P(out_dir)/(slug+'.hanbit.json'), hanbit)
    save_json(P(out_dir)/(slug+'.master.json'), master)
    split_master(master, P(split_dir)/slug)
    result={'slug':slug,'name':master.get('name'),'color':master.get('color'),'status':'ok' if not errors else 'invalid','editions':len(docs),'expectedEditions':len(elos),'missingEditions':missing,'uniqueLines':line_count,'lineKinds':counters,'profiles':sorted(master['profiles'].keys(), key=lambda x:int(x)),'positions':len(master['positions']),'paths':len(master['paths']),'lessons':len(master['lessons']),'explanations':len(master['explanations']),'transpositions':len(master.get('transpositions',{})),'trainingSideAlternatives':len(master.get('trainingSideAlternatives',{})),'errorCount':len(errors),'warningCount':len(warnings),'errors':errors[:50],'warnings':warnings[:30]}
    log.append({'event':'course_done','slug':slug,'status':result['status'],'editions':len(docs),'missing':missing,'errors':len(errors),'warnings':len(warnings)})
    return result

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--source', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--split', required=True)
    ap.add_argument('--report', required=True)
    ap.add_argument('--slug', action='append', default=[])
    ap.add_argument('--max', type=int, default=0)
    ap.add_argument('--delay', type=float, default=1.0)
    ap.add_argument('--confirm-authorized', action='store_true')
    args=ap.parse_args()
    manifest=load(args.manifest)
    courses=manifest.get('courses',[])
    if args.slug:
        wanted=set(args.slug)
        courses=[c for c in courses if c['slug'] in wanted]
    if args.max>0: courses=courses[:args.max]

    # if any missing source files would require download, require confirmation
    needs_download=False
    for c in courses:
        for e in c.get('eloKeys',[]):
            p=P(args.source)/f"courses-v5_{c['slug']}_{c['slug']}-{e}.json"
            if not p.exists(): needs_download=True; break
        if needs_download: break
    if needs_download and not args.confirm_authorized:
        print('ERROR: missing source files require download. Re-run with --confirm-authorized (reuse permission must be confirmed).', file=sys.stderr)
        sys.exit(2)

    P(args.source).mkdir(parents=True, exist_ok=True)
    P(args.out).mkdir(parents=True, exist_ok=True)
    P(args.split).mkdir(parents=True, exist_ok=True)
    log=[]
    results=[]
    stopped=None
    for i,c in enumerate(courses,1):
        slug=c['slug']
        print(f'[{i}/{len(courses)}] {slug}', flush=True)
        r=process_course(c, args.source, args.out, args.split, log, delay=args.delay)
        results.append(r)
        print('  ->', r['status'], 'editions=', r.get('editions'), 'missing=', r.get('missingEditions', r.get('missing')), 'errors=', r.get('errorCount'), flush=True)
        if r.get('status')=='stopped':
            stopped=r
            break
        # incremental report
        report={'generatedAt':datetime.now(timezone.utc).isoformat(),'manifest':str(args.manifest),'totalCourses':len(manifest.get('courses',[])),'processed':len(results),'stopped':stopped,'results':results,'logTail':log[-200:]}
        save_json(args.report, report)
    report={'generatedAt':datetime.now(timezone.utc).isoformat(),'manifest':str(args.manifest),'totalCourses':len(manifest.get('courses',[])),'processed':len(results),'stopped':stopped,'summary':{
        'ok':sum(1 for r in results if r.get('status')=='ok'),
        'invalid':sum(1 for r in results if r.get('status')=='invalid'),
        'missing':sum(1 for r in results if r.get('status') in ('missing','merge_error','stopped')),
        'totalEditions':sum(r.get('editions',0) for r in results),
        'totalMissingEditions':sum(len(r.get('missingEditions', r.get('missing',[]))) for r in results),
        'totalErrors':sum(r.get('errorCount',0) for r in results),
    },'results':results,'logTail':log[-500:]}
    save_json(args.report, report)
    print('REPORT', args.report)
    print(json.dumps(report['summary'], ensure_ascii=False))

if __name__=='__main__':
    main()
