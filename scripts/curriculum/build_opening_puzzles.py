#!/usr/bin/env python3
"""Deterministic opening-puzzle ingestion/packaging.

Inputs: one or more source collection JSON files shaped like:
  {slug, side, count, ratingMin, ratingMax, themes, puzzles:[{id,fen,moves,rating,themes}]}

Outputs (per collection): normalized pack JSON + manifest entry.
- validates FEN and move legality (python-chess)
- dedupes globally by lichess puzzle id (keeps first, records duplicates)
- preserves opening associations/themes/rating/solution
- emits compact versioned package suitable for static hosting/HF

No network. No auth bypass.
"""
from __future__ import annotations
import argparse, hashlib, json, os, sys
from pathlib import Path
import chess

def load_json(p: Path):
    return json.loads(p.read_text(encoding='utf-8'))

def norm_themes(v):
    if isinstance(v, str):
        return [x for x in v.split() if x]
    if isinstance(v, list):
        return [str(x) for x in v if str(x)]
    return []

def norm_moves(v):
    if isinstance(v, str):
        return [x for x in v.split() if x]
    if isinstance(v, list):
        return [str(x) for x in v if str(x)]
    return []

def validate_puzzle(p):
    errs=[]
    pid=str(p.get('id') or '').strip()
    fen=str(p.get('fen') or '').strip()
    moves=norm_moves(p.get('moves'))
    rating=p.get('rating')
    themes=norm_themes(p.get('themes'))
    if not pid: errs.append('missing_id')
    if not fen: errs.append('missing_fen')
    if len(moves) < 2: errs.append('moves_too_short')
    if not isinstance(rating,int): 
        try: rating=int(rating)
        except Exception: errs.append('bad_rating')
    board=None
    if fen:
        try:
            board=chess.Board(fen)
        except Exception as e:
            errs.append(f'illegal_fen:{e}')
    if board is not None and not errs:
        b=board.copy()
        try:
            # first move is opponent setup move in this schema
            for i,m in enumerate(moves):
                mv=chess.Move.from_uci(m)
                if mv not in b.legal_moves:
                    # allow promotion-less? no
                    errs.append(f'illegal_move:{i}:{m}')
                    break
                b.push(mv)
        except Exception as e:
            errs.append(f'move_parse:{e}')
    if errs: return None, errs
    # phase heuristic
    piece_count=len(board.piece_map()) if board else 0
    phase='endgame' if piece_count <= 10 else ('middlegame' if piece_count <= 24 else 'opening')
    # determine solver color = side to move after setup move
    b2=board.copy(); b2.push(chess.Move.from_uci(moves[0]))
    solver='w' if b2.turn==chess.WHITE else 'b'
    # motif = first theme that is not generic
    generic={'advantage','equality','crushing','master','short','long','veryLong','oneMove','smotheredMate'}
    motifs=[t for t in themes if t not in generic]
    return {
        'id': pid,
        'fen': fen,
        'moves': moves,
        'rating': int(rating),
        'themes': themes,
        'motifs': motifs,
        'phase': phase,
        'solver': solver,
        'solutionLength': max(0, len(moves)-1),
    }, []

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--input', nargs='+', required=True, help='Source collection JSON files')
    ap.add_argument('--out-dir', required=True)
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--version', default='1')
    args=ap.parse_args()
    out=Path(args.out_dir); out.mkdir(parents=True, exist_ok=True)
    manifest_path=Path(args.manifest)
    global_seen={}
    packages=[]
    report={'version':args.version,'packages':[], 'totals':{'packs':0,'puzzles':0,'duplicates':0,'invalid':0,'missing':0}}
    for src in args.input:
        p=Path(src)
        if not p.exists():
            report['packages'].append({'source':str(p),'status':'missing'})
            report['totals']['missing']+=1
            continue
        data=load_json(p)
        slug=data.get('slug') or p.stem.replace('puzzles_','')
        side=data.get('side') or 'w'
        puzzles=data.get('puzzles') or []
        out_puzzles=[]
        invalid=[]
        dups=0
        for raw in puzzles:
            norm, errs = validate_puzzle(raw)
            if errs:
                invalid.append({'id': raw.get('id'), 'errors': errs})
                continue
            pid=norm['id']
            if pid in global_seen:
                dups+=1
                # record association but don't duplicate puzzle
                continue
            global_seen[pid]=slug
            out_puzzles.append(norm)
        # deterministic order
        out_puzzles.sort(key=lambda x:(x['rating'], x['id']))
        pack={
            'format':'hanbit-opening-puzzles',
            'version':int(args.version),
            'slug':slug,
            'side':side,
            'count':len(out_puzzles),
            'ratingMin':min((x['rating'] for x in out_puzzles), default=0),
            'ratingMax':max((x['rating'] for x in out_puzzles), default=0),
            'themes':sorted({t for x in out_puzzles for t in x['themes']}),
            'puzzles':out_puzzles,
        }
        pack_name=f'{slug}.json'
        pack_path=out/pack_name
        pack_path.write_text(json.dumps(pack, ensure_ascii=False, separators=(',',':')), encoding='utf-8')
        sha=hashlib.sha256(pack_path.read_bytes()).hexdigest()
        entry={
            'slug':slug,'side':side,'file':pack_name,'count':len(out_puzzles),
            'ratingMin':pack['ratingMin'],'ratingMax':pack['ratingMax'],
            'version':int(args.version),'sha256':sha,'bytes':pack_path.stat().st_size,
        }
        packages.append(entry)
        report['packages'].append({'slug':slug,'status':'ok','count':len(out_puzzles),'invalid':len(invalid),'duplicates':dups,'invalidSamples':invalid[:10]})
        report['totals']['packs']+=1
        report['totals']['puzzles']+=len(out_puzzles)
        report['totals']['duplicates']+=dups
        report['totals']['invalid']+=len(invalid)
    manifest={'format':'hanbit-opening-puzzles-manifest','version':int(args.version),'packages':packages}
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, separators=(',',':')), encoding='utf-8')
    rep_path=manifest_path.with_suffix('.report.json')
    rep_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(report['totals'], ensure_ascii=False))
    print('manifest', manifest_path)
    print('report', rep_path)

if __name__=='__main__':
    main()
