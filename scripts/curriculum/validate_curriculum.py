import json, sys, collections
from pathlib import Path
import chess

def load(p): return json.loads(Path(p).read_text(encoding='utf-8'))

def validate(master_path):
    master = load(master_path)
    errors = []
    warnings = []
    slug = master.get('slug')
    color = master.get('color')
    if master.get('format') != 'hanbit-curriculum' or master.get('version') != 2:
        errors.append(f'bad format/version: {d.get("format")} {d.get("version")}')
    if color not in ('w','b'):
        errors.append(f'bad color: {color}')

    positions = master.get('positions', {})
    paths = master.get('paths', {})
    lessons = master.get('lessons', {})
    explanations = master.get('explanations', {})
    profiles = master.get('profiles', {})

    # validate positions are valid FEN-like (4 fields)
    for pid, fen4 in positions.items():
        parts = fen4.split()
        if len(parts) != 4:
            errors.append(f'position {pid} bad fen4: {fen4}')
            if len(errors) > 50: break

    # validate paths: replay UCIs from startpos, check FENs match
    bad_lines = 0
    for lid, steps in paths.items():
        board = chess.Board()
        for i, step in enumerate(steps):
            uci = step.get('uci')
            san = step.get('san')
            pid = step.get('positionId')
            try:
                move = chess.Move.from_uci(uci)
            except Exception:
                errors.append(f'{lid} step {i} bad uci {uci}')
                bad_lines += 1
                break
            if move not in board.legal_moves:
                errors.append(f'{lid} step {i} illegal {uci} at {board.fen()}')
                bad_lines += 1
                break
            board_san = board.san(move)
            # SAN can differ in notation style slightly; be tolerant but record
            if board_san != san:
                # normalize check/mate markers
                if board_san.rstrip('+#') != str(san).rstrip('+#'):
                    warnings.append(f'{lid} step {i} san mismatch {san} vs {board_san}')
            board.push(move)
            fen4 = ' '.join(board.fen().split()[:4])
            if pid not in positions:
                errors.append(f'{lid} step {i} missing positionId {pid}')
                bad_lines += 1
                break
            if positions[pid] != fen4:
                errors.append(f'{lid} step {i} fen mismatch pos {positions[pid]} != replay {fen4}')
                bad_lines += 1
                break
        if bad_lines > 100:
            errors.append('too many bad lines, stopping line validation')
            break

    # validate lessons/drills
    for lesson_id, lesson in lessons.items():
        lid = lesson.get('lineId')
        if lid not in paths:
            errors.append(f'lesson {lesson_id} missing line {lid}')
            continue
        path = paths[lid]
        for dr in lesson.get('drills', []):
            rid = dr.get('reviewId')
            pid = dr.get('positionId')
            uci = dr.get('expectedUci')
            ply = dr.get('ply')
            if rid not in explanations:
                errors.append(f'lesson {lesson_id} drill missing explanation {rid}')
            if pid not in positions:
                errors.append(f'lesson {lesson_id} drill missing position {pid}')
            if not isinstance(ply, int) or ply < 1 or ply > len(path):
                errors.append(f'lesson {lesson_id} bad ply {ply}')
                continue
            step = path[ply-1]
            if step.get('uci') != uci:
                errors.append(f'lesson {lesson_id} drill uci mismatch at ply {ply}: {uci} vs {step.get("uci")}')
            if step.get('positionId') == pid:
                errors.append(f'lesson {lesson_id} drill positionId is step position not before-position at ply {ply}')
            # verify move legal from before position
            if pid in positions:
                try:
                    b = chess.Board(positions[pid] + ' 0 1')
                    m = chess.Move.from_uci(uci)
                    if m not in b.legal_moves:
                        errors.append(f'lesson {lesson_id} illegal drill move {uci} from {positions[pid]}')
                except Exception as ex:
                    errors.append(f'lesson {lesson_id} drill replay error: {ex}')
        if len(errors) > 200:
            errors.append('too many errors, stopping')
            break

    # validate recommendations
    for pid, moves in master.get('trainingSideAlternatives', {}).items():
        # pid is fen4
        for uci in moves:
            try:
                b = chess.Board(pid + ' 0 1')
                m = chess.Move.from_uci(uci)
                if m not in b.legal_moves:
                    errors.append(f'trainingSideAlternatives illegal {uci} from {pid}')
            except Exception as ex:
                errors.append(f'trainingSideAlternatives error {ex}')
        if len(errors) > 250: break

    # validate profile recommendations/conflicts
    for e, prof in profiles.items():
        for pid, moves in prof.get('recommendations', {}).items():
            for uci in moves:
                if pid not in positions:
                    warnings.append(f'profile {e} recommendation unknown position {pid}')
                    continue
                try:
                    b = chess.Board(positions[pid] + ' 0 1')
                    m = chess.Move.from_uci(uci)
                    if m not in b.legal_moves:
                        errors.append(f'profile {e} recommendation illegal {uci} from {positions[pid]}')
                except Exception as ex:
                    errors.append(f'profile {e} recommendation error {ex}')
        if len(errors) > 300: break

    # hierarchy checks
    for e, prof in profiles.items():
        chapters = prof.get('chapters', {})
        for cid, ch in chapters.items():
            parent = ch.get('parentId')
            if parent and parent not in chapters:
                errors.append(f'profile {e} chapter {cid} missing parent {parent}')
            for child in ch.get('children', []):
                if child not in chapters:
                    errors.append(f'profile {e} chapter {cid} missing child {child}')
        for mid in prof.get('modules', []):
            if mid not in chapters:
                errors.append(f'profile {e} module missing {mid}')
        # lesson refs
        seen = set()
        for cid, ch in chapters.items():
            for lid in ch.get('lessonIds', []):
                if lid not in lessons:
                    errors.append(f'profile {e} chapter {cid} missing lesson {lid}')
                seen.add(lid)
        # profile lessonIds may include duplicates? check
        # duplicates not fatal but report
        if len(prof.get('lessonIds', [])) != len(set(prof.get('lessonIds', []))):
            warnings.append(f'profile {e} has duplicate lessonIds ({len(prof.get("lessonIds",[]))} vs {len(set(prof.get("lessonIds",[])))})')

    # transpositions: mapped positions should exist and each source path should replay to same fen4
    trans = master.get('transpositions', {})
    for fen4, srcs in trans.items():
        # fen4 should be a known position value
        if fen4 not in set(positions.values()):
            # might still be valid (e.g. root-like) but warn
            warnings.append(f'transposition key not in positions values: {fen4[:40]}')
        if not isinstance(srcs, list) or len(srcs) < 2:
            errors.append(f'transposition {fen4[:40]} has <2 sources')
        for src in srcs[:20]:
            b = chess.Board()
            ok = True
            for uci in str(src).split():
                try:
                    m = chess.Move.from_uci(uci)
                except Exception:
                    errors.append(f'transposition bad uci {uci} in {src[:60]}'); ok=False; break
                if m not in b.legal_moves:
                    errors.append(f'transposition illegal uci {uci} in {src[:60]}'); ok=False; break
                b.push(m)
            if ok:
                end=' '.join(b.fen().split()[:4])
                if end != fen4:
                    errors.append(f'transposition replay mismatch {end} != {fen4}')
        if len(errors) > 400: break

    # duplicates
    line_ids = [l.get('lineId') for l in lessons.values()]
    # lineIds may repeat across profiles - that's expected
    # but (profile,lineId,chapter) lesson ids should be unique keys
    if len(lessons) != len(set(lessons.keys())):
        errors.append('duplicate lesson keys')

    report = {
        'slug': slug,
        'name': master.get('name'),
        'color': color,
        'profiles': sorted(profiles.keys(), key=lambda x:int(x)),
        'positions': len(positions),
        'paths': len(paths),
        'lessons': len(lessons),
        'explanations': len(explanations),
        'transpositions': len(master.get('transpositions', {})),
        'trainingSideAlternatives': len(master.get('trainingSideAlternatives', {})),
        'errors': errors[:200],
        'warnings': warnings[:100],
        'errorCount': len(errors),
        'warningCount': len(warnings),
        'ok': len(errors) == 0,
    }
    return report

if __name__ == '__main__':
    for p in sys.argv[1:]:
        r = validate(p)
        print(json.dumps(r, ensure_ascii=False, indent=2))
        if not r['ok']:
            sys.exit(1)
