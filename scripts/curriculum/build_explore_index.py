#!/usr/bin/env python3
"""Build compact global opening search index for Hanbit Explore.

Outputs:
  manifest.json
  openings.json                  (small opening list)
  openings/<slug>.json           (chapter/line metadata for one opening)
  pos/<bb>.json                  (global EPD bucket: epd -> [[o,rMask,l,ply,cu,cs],...])

Deterministic. No network.
"""
from __future__ import annotations
import argparse, json, hashlib
from pathlib import Path
from collections import defaultdict

def load(p): return json.loads(Path(p).read_text(encoding='utf-8'))
START_EPD = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'

def norm_epd(fen: str) -> str:
    parts = fen.split(' ')
    # keep piece, turn, castling, ep (4 fields)
    if len(parts) >= 4:
        return ' '.join(parts[:4])
    return fen

def fnv1a64(s: str) -> int:
    h = 0xcbf29ce484222325
    for b in s.encode('utf-8'):
        h ^= b
        h = (h * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return h

def epd_key(epd: str) -> str:
    return f"{fnv1a64(epd):016x}"

def bucket_for(epd: str, bits: int = 8) -> str:
    return f"{fnv1a64(epd) & ((1<<bits)-1):02x}"

RATINGS=[800,1000,1200,1400,1600,1800,2000,2200]
RANK={r:i for i,r in enumerate(RATINGS)}
def rating_mask(ratings):
    m=0
    for r in ratings: m |= 1<<RANK.get(r,0)
    return m

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--split-dir', required=True)
    ap.add_argument('--out-dir', required=True)
    ap.add_argument('--slugs', default='')
    ap.add_argument('--bucket-bits', type=int, default=8)
    args=ap.parse_args()
    split=Path(args.split_dir); out=Path(args.out_dir)
    (out/'pos').mkdir(parents=True, exist_ok=True)
    (out/'openings').mkdir(parents=True, exist_ok=True)
    slugs=[s for s in args.slugs.split(',') if s] if args.slugs else sorted([d.name for d in split.iterdir() if (d/'index.json').exists()])
    openings=[]
    buckets=defaultdict(lambda: defaultdict(list)) # bucket -> epd -> hits
    total_entries=0

    for oi, slug in enumerate(slugs):
        cdir=split/slug
        idx=load(cdir/'index.json')
        positions=load(cdir/'positions.json')
        paths=load(cdir/'paths.json')
        lessons=load(cdir/'lessons.json')
        # build per-opening line table
        line_table=[] # index -> {id,ch,t,uci,san,rMask}
        line_key_to_idx={}
        chapter_meta={}
        # gather chapter meta and line info per profile
        per_profile={}
        for rating_str in sorted((idx.get('profiles') or {}).keys(), key=lambda x:int(x)):
            rating=int(rating_str)
            prof=load(cdir/f'profile-{rating}.json')
            per_profile[rating]=prof
            for ch_id,ch in (prof.get('chapters') or {}).items():
                chapter_meta.setdefault(ch_id, {'id':ch_id,'title':ch.get('title'),'level':ch.get('level'),'parentId':ch.get('parentId'),'order':ch.get('order',0)})
        # build lines union
        for rating, prof in per_profile.items():
            for lid in prof.get('lessonIds',[]):
                lesson=lessons.get(lid)
                if not lesson: continue
                line_id=lesson.get('lineId') or lid
                if line_id not in line_key_to_idx:
                    line_key_to_idx[line_id]=len(line_table)
                    path=paths.get(line_id) or []
                    line_table.append({
                        'id':line_id,
                        'lessonId':lid,
                        'ch': lesson.get('chapterId'),
                        't': lesson.get('title'),
                        'san': ' '.join(s.get('san','') for s in path),
                        'uci': ' '.join(s.get('uci','') for s in path),
                        'n': len(path),
                        'rMask': 0,
                    })
                li=line_key_to_idx[line_id]
                line_table[li]['rMask'] |= 1<<RANK.get(rating,0)

        # emit opening meta
        meta={'slug':slug,'name':idx.get('name',slug),'color':idx.get('color','w'),'profiles':sorted([int(x) for x in (idx.get('profiles') or {}).keys()]),'chapters':list(chapter_meta.values()),'lines':line_table}
        (out/'openings'/f'{slug}.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')), encoding='utf-8')

        openings.append({'i':oi,'slug':slug,'name':idx.get('name',slug),'color':idx.get('color','w'),'profiles':meta['profiles'],'lineCount':len(line_table),'chapterCount':len(chapter_meta)})

        # build positionId->epd lookup from positions.json
        pos_epd = {pid: norm_epd(fen) for pid, fen in positions.items()}
        # we need path steps by lineId to get positionIds
        # position index (use line table paths)
        for li,line in enumerate(line_table):
            line_id=line['id']
            path_steps = paths.get(line_id) or []
            path_uci=line['uci'].split() if line['uci'] else []
            path_san=line['san'].split() if line['san'] else []
            rMask=line['rMask']
            start_epd=START_EPD
            cu=path_uci[0] if path_uci else ''
            cs=path_san[0] if path_san else ''
            b=bucket_for(start_epd,args.bucket_bits)
            buckets[b][start_epd].append([oi,rMask,li,0,cu,cs])
            total_entries+=1
            for i,step in enumerate(path_steps):
                pid = step.get('positionId')
                fen = pos_epd.get(pid)
                if not fen:
                    # fallback: no fen known, skip rest
                    break
                epd = fen
                nxt_u=path_uci[i+1] if i+1 < len(path_uci) else ''
                nxt_s=path_san[i+1] if i+1 < len(path_san) else ''
                b=bucket_for(epd,args.bucket_bits)
                buckets[b][epd].append([oi,rMask,li,i+1,nxt_u,nxt_s])
                total_entries+=1

    bucket_manifest={}
    total_pos=0
    for b,items in buckets.items():
        compact={}
        for epd,hits in items.items():
            merged={}
            for h in hits:
                key=(h[0],h[2],h[3],h[4],h[5])
                if key in merged: merged[key][1] |= h[1]
                else: merged[key]=h
            compact[epd_key(epd)]=list(merged.values())
            total_pos+=1
        raw=json.dumps(compact,ensure_ascii=False,separators=(',',':'))
        (out/'pos'/f'{b}.json').write_text(raw,encoding='utf-8')
        bucket_manifest[b]={'file':f'pos/{b}.json','positions':len(compact),'bytes':len(raw.encode('utf-8')),'sha256':hashlib.sha256(raw.encode('utf-8')).hexdigest()}

    (out/'openings.json').write_text(json.dumps({'format':'hanbit-explore-openings','version':1,'openings':openings},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    manifest={'format':'hanbit-explore-index','version':1,'hash':'fnv1a64','bucketBits':args.bucket_bits,'openings':len(openings),'positionKeys':total_pos,'entries':total_entries,'buckets':bucket_manifest,
        'openingsFile':{'file':'openings.json','bytes':(out/'openings.json').stat().st_size,'sha256':hashlib.sha256((out/'openings.json').read_bytes()).hexdigest()}}
    (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    # size
    total_bytes=sum(f.stat().st_size for f in out.rglob('*') if f.is_file())
    print(json.dumps({'openings':len(openings),'positionKeys':total_pos,'entries':total_entries,'totalBytes':total_bytes}, ensure_ascii=False))

if __name__=='__main__':
    main()
