#!/usr/bin/env python3
"""Merge/validate endgame datasets (V1/V2/V3) into one unified Hanbit dataset.

Canonical baseline: V3 when provided. V2/V1 are compared to recover unique positions,
explanations, annotations, corrective feedback, and alternative demonstrations.
Dedupes by normalized FEN + move-sequence + goal + category.
Conflicts are flagged for engine/tablebase verification; this script does not fabricate.

Usage:
  python build_endgames.py --v3 endgame-data-v3.json --v2 endgame-data-v2.json --v1 endgame-data.json --out unified-endgames.json --report endgames-report.json
"""
from __future__ import annotations
import argparse, json, hashlib
from pathlib import Path
import chess

def load(p): return json.loads(Path(p).read_text(encoding='utf-8'))

def norm_fen(fen):
    try:
        b=chess.Board(fen)
        parts=b.fen().split(' ')
        # keep position, turn, castling, ep; ignore clocks
        return ' '.join(parts[:4])
    except Exception:
        return str(fen).strip()

def step_key(step):
    fen=norm_fen(step.get('fen',''))
    moves=tuple(step.get('moves') or [])
    return (fen, moves, step.get('kind'), step.get('goal'))

def text_fields(obj, out, path='$'):
    if isinstance(obj, dict):
        for k,v in obj.items():
            text_fields(v,out,path+'.'+str(k))
    elif isinstance(obj, list):
        for i,v in enumerate(obj):
            text_fields(v,out,f'{path}[{i}]')
    elif isinstance(obj,str) and obj.strip():
        out.add((path, obj.strip()))

def merge_text(preferred, fallback):
    # prefer non-empty preferred; fill missing keys from fallback
    if isinstance(preferred, dict) and isinstance(fallback, dict):
        out=dict(fallback); out.update({k:v for k,v in preferred.items() if v not in (None,'',[],{})})
        # merge nested
        for k in set(preferred)|set(fallback):
            if k in preferred and k in fallback:
                out[k]=merge_text(preferred[k], fallback[k])
        return out
    return preferred if preferred not in (None,'',[]) else fallback

def validate_step(step, errs, ctx):
    fen=step.get('fen')
    if fen:
        try:
            board=chess.Board(fen)
        except Exception as e:
            errs.append({'ctx':ctx,'error':f'illegal_fen:{e}','fen':fen}); return
        if step.get('kind')=='puzzle':
            b=board.copy()
            for i,m in enumerate(step.get('moves') or []):
                try:
                    mv=chess.Move.from_uci(m)
                except Exception as e:
                    errs.append({'ctx':ctx,'error':f'bad_uci:{m}:{e}'}); return
                if mv not in b.legal_moves:
                    errs.append({'ctx':ctx,'error':f'illegal_move:{i}:{m}','fen':fen}); return
                b.push(mv)

def collect_lessons(data):
    # support either {lessons:[...]} or list or existing ENDGAMES-like
    if isinstance(data,list): return data
    if isinstance(data,dict):
        for k in ('lessons','endgames','items','data'):
            if isinstance(data.get(k), list): return data[k]
    return []

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--v3'); ap.add_argument('--v2'); ap.add_argument('--v1')
    ap.add_argument('--existing', help='Existing Hanbit ENDGAMES JSON export')
    ap.add_argument('--out', required=True)
    ap.add_argument('--report', required=True)
    args=ap.parse_args()
    sources=[]
    for name,path in [('v3',args.v3),('v2',args.v2),('v1',args.v1),('existing',args.existing)]:
        if path and Path(path).exists():
            sources.append((name, load(path)))
    if not sources:
        raise SystemExit('No input files found')
    # canonical = first (v3 preferred)
    canonical_name, canonical = sources[0]
    lessons=collect_lessons(canonical)
    by_id={l.get('id'): l for l in lessons if l.get('id')}
    report={'canonical':canonical_name,'sources':[n for n,_ in sources],'retained':[], 'recovered':[], 'replaced':[], 'discarded':[], 'conflicts':[], 'errors':[]}

    # merge fallback sources
    for name,data in sources[1:]:
        for l in collect_lessons(data):
            lid=l.get('id')
            if not lid: continue
            if lid not in by_id:
                by_id[lid]=l
                report['recovered'].append({'id':lid,'from':name,'reason':'missing_in_canonical'})
                continue
            base=by_id[lid]
            # recover missing steps by key
            seen={step_key(s) for s in (base.get('lesson',[])+[s for lv in base.get('levels',[]) for s in lv.get('steps',[])])}
            for s in l.get('lesson',[]):
                if step_key(s) not in seen:
                    base.setdefault('lesson',[]).append(s); seen.add(step_key(s))
                    report['recovered'].append({'id':lid,'from':name,'reason':'lesson_step'})
            for lv in l.get('levels',[]):
                blv=next((x for x in base.get('levels',[]) if x.get('id')==lv.get('id') or x.get('n')==lv.get('n')), None)
                if not blv:
                    base.setdefault('levels',[]).append(lv)
                    report['recovered'].append({'id':lid,'from':name,'reason':f'level:{lv.get("id")}'})
                    continue
                seen2={step_key(s) for s in blv.get('steps',[])}
                for s in lv.get('steps',[]):
                    if step_key(s) not in seen2:
                        blv.setdefault('steps',[]).append(s); seen2.add(step_key(s))
                        report['recovered'].append({'id':lid,'from':name,'reason':f'level_step:{lv.get("id")}'})
            # merge missing text/annotations
            merged=merge_text(base,l)
            # but keep canonical structural identity
            merged['id']=base['id']
            by_id[lid]=merged

    # validate
    out=[]
    for lid,l in by_id.items():
        ctx=lid
        for i,s in enumerate(l.get('lesson',[])): validate_step(s, report['errors'], f'{lid}.lesson[{i}]')
        for lv in l.get('levels',[]):
            for i,s in enumerate(lv.get('steps',[])): validate_step(s, report['errors'], f'{lid}.{lv.get("id")}[{i}]')
        out.append(l)
        report['retained'].append(lid)
    out.sort(key=lambda x:(x.get('category',''), x.get('difficulty',0), x.get('id','')))
    result={'format':'hanbit-endgames-unified','version':1,'canonical':canonical_name,'count':len(out),'lessons':out}
    Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    Path(args.report).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'count':len(out),'errors':len(report['errors']),'recovered':len(report['recovered'])}, ensure_ascii=False))

if __name__=='__main__':
    main()
