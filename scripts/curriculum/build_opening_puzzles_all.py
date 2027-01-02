#!/usr/bin/env python3
import argparse, csv, io, json, os, re, sys
from collections import defaultdict

try:
    import zstandard as zstd
except Exception:
    zstd = None

def norm(s):
    return re.sub(r'[^a-z0-9]+', ' ', (s or '').lower()).strip()

def slug_tokens(slug):
    stop = {'the','a','an','of','vs','against','and','with','by','for'}
    toks = [t for t in re.split(r'[^a-z0-9]+', slug.lower()) if t and t not in stop]
    # normalize common
    rep = {'queens':'queen','kings':'king','bishops':'bishop','knights':'knight','rooks':'rook','pawns':'pawn'}
    return [rep.get(t,t) for t in toks]

def course_matchers(courses):
    out = []
    for c in courses:
        slug = c['slug']
        name = c.get('name','')
        toks = slug_tokens(slug)
        # special cases
        key = ' '.join(toks)
        out.append((slug, name, toks, key))
    return out

# manual alias boosts / mappings for tricky names
ALIASES = {
    'anti-london': ['london system'],
    'queens-gambit-accepted-black': ['queen gambit accepted'],
    'anti-albin': ['albin countergambit', 'queen gambit accepted'],
    'open-game-vs-english': ['english opening'],
    'sicilian-vs-english': ['english opening sicilian'],
    'budapest-gambit': ['budapest gambit', 'budapest defense'],
    'budapest-gambit-black': ['budapest gambit', 'budapest defense'],
    'anti-benoni-modern': ['benoni defense modern'],
    'anti-benoni-taimanov': ['benoni defense taim'],
    'anti-benoni-classical': ['benoni defense classical'],
    'anti-benoni-fianchetto': ['benoni defense fianchetto'],
    'caro-kann-white': ['caro kann'],
    'caro-kann-black': ['caro kann'],
    'alien-martian-gambits': ['caro kann'],
    'alien-gambit-refutation': ['caro kann'],
    'martian-gambit-refutation': ['caro kann'],
    'jobava-london': ['london system'],
    'scandinavian-white': ['scandinavian defense'],
    'scandinavian-black': ['scandinavian defense'],
    'philidor-modern': ['philidor defense'],
    'philidor-bc4': ['philidor defense'],
    'colle-koltanowski': ['colle system'],
    'colle-zukertort': ['colle system'],
    'nimzo-indian-black': ['nimzo indian defense'],
    'anti-benko-accepted': ['benko gambit'],
    'anti-benko-e3': ['benko gambit'],
    'anti-benko-b6': ['benko gambit'],
    'anti-benko-declined': ['benko gambit declined'],
    'englund-gambit-black': ['englund gambit'],
    'anti-london-nc6': ['london system'],
    'giuoco-piano-black': ['giuoco piano', 'italian game'],
    'open-sicilian-nc6': ['sicilian defense'],
    'vienna-game-black': ['vienna game'],
    'scotch-game-black': ['scotch game'],
    'bishops-opening-black': ['bishop opening'],
    'center-game-black': ['center game'],
    'pirc-white': ['pirc defense'],
    'four-knights-black': ['four knights game'],
    'alekhine-white': ['alekhine defense'],
    'owen-white': ['owen defense'],
    'kings-gambit-black': ['king gambit'],
    'nimzowitsch-white': ['nimzowitsch defense'],
    'modern-white': ['modern defense'],
    'wayward-queen-black': ['wayward queen'],
    'bird-opening-black': ['bird opening'],
    'vant-kruijs-black': ['van kruijs opening', 'kadas opening'],
    'reti-opening-black': ['reti opening'],
    'hungarian-opening-black': ['hungarian opening'],
    'nimzo-larsen-black': ['nimzo larsen attack'],
    'mieses-opening-black': ['mieses opening'],
    'polish-opening-black': ['polish opening', 'sokolsky opening'],
    'queens-pawn-e3-black': ['queen pawn'],
    'queens-pawn-nc3-black': ['queen pawn'],
    'queens-pawn-c3-black': ['queen pawn'],
    'old-benoni-white': ['old benoni', 'benoni defense'],
    'mikenas-defense-white': ['mikenas defense', 'english opening'],
    'van-geet-black': ['van geet opening'],
    'grob-black': ['grob opening'],
    'saragossa-black': ['saragossa opening'],
    'kings-pawn-d3-black': ['king pawn'],
    'busch-gass-white': ['busch gass gambit', 'king gambit'],
    'napoleon-attack-black': ['napoleon attack', 'king pawn'],
    'mcconnell-defense-white': ['mcconnell defense', 'king pawn'],
    'kadas-black': ['kadas opening'],
    'damiano-defense-white': ['damiano defense'],
    'bowdler-attack-black': ['sicilian defense bowdler'],
    'smith-morra-gambit-black': ['smith morra gambit', 'sicilian defense smith morra'],
    'closed-sicilian-black': ['sicilian defense closed'],
    'levitsky-attack-black': ['levitsky attack'],
    'st-george-defense-white': ['st george defense'],
    'barnes-opening-black': ['barnes opening'],
    'ponziani-opening-black': ['ponziani opening'],
    'ware-opening-black': ['ware opening'],
    'paris-defense-white': ['semi slav defense'], 
    'anderssen-opening-black': ['anderssen opening'],
    'italian-modern': ['italian game two knights', 'italian game'],
    'italian-classical': ['italian game classical', 'giuoco piano'],
    'italian-evans': ['evans gambit'],
    'petrovs-defense': ['petrov defense', 'russian game'],
    'queens-gambit': ['queen gambit declined', 'queen gambit'],
    'scotch-gambit': ['scotch gambit'],
    'two-knights-defense': ['two knights defense'],
    'kings-indian-attack-e4': ['king indian attack'],
    'slav-exchange': ['slav defense exchange'],
    'grunfeld-exchange': ['grunfeld defense exchange'],
    'grunfeld-fianchetto': ['grunfeld defense'],
    'austrian-attack-pirc': ['pirc defense austrian'],
    'austrian-attack-d6': ['pirc defense austrian'],
    'czech-pirc': ['pirc defense czech'],
    'austrian-attack-e5': ['modern defense'],
    'classical-nc3': ['pirc defense classical'],
    'scandinavian-black': ['scandinavian defense'],
    'open-sicilian-e6': ['sicilian defense open'],
    'open-sicilian-d6': ['sicilian defense open'],
    'closed-sicilian': ['sicilian defense closed'],
    'anti-sicilian-bb5': ['sicilian defense'],
    'alapin-sicilian': ['sicilian defense alapin'],
    'anti-sicilian-c3': ['sicilian defense'],
    'grand-prix-attack': ['sicilian defense grand prix'],
    'smith-morra-gambit': ['smith morra gambit'],
    'delayed-alapin': ['sicilian defense alapin'],
    'sicilian-moscow': ['sicilian defense moscow'],
    'french-black': ['french defense'],
    'tarrasch-french': ['french defense tarrasch'],
    'advanced-french': ['french defense advance'],
    'exchange-french': ['french defense exchange'],
    'winawer-french': ['french defense winawer'],
    'petrovs-black': ['petrov defense'],
    'four-knights-spanish': ['four knights game spanish'],
    'four-knights-italian': ['four knights game italian'],
    'four-knights-symmetrical': ['four knights game'],
    'stafford-gambit': ['petrov defense stafford gambit', 'stafford gambit'],
    'halloween-gambit': ['four knights game halloween gambit'],
    'scandinavian-icelandic': ['scandinavian defense icelandic'],
    'scandinavian-main-m3': ['scandinavian defense'],
    'scandinavian-main-qe5': ['scandinavian defense'],
    'scandinavian-main-qa5': ['scandinavian defense'],
    'gambit-bhf4': ['london system'],
    'gambit-e3': ['queen gambit'],
    'london-2nf3-nf6': ['london system'],
    'london-2bf4-c5': ['london system'],
    'london-2bf4-other': ['london system'],
    'exchange-slav': ['slav defense exchange'],
    'slav-mainline': ['slav defense'],
    'trompowsky-2bg5': ['trompowsky attack'],
    'trompowsky-2ne4': ['trompowsky attack'],
    'jobava-2nc3-d5': ['jobava london'],
    'bogo-4bd2': ['bogo indian defense'],
    'bogo-4nbd2': ['bogo indian defense'],
    'nimzo-4e3': ['nimzo indian defense'],
    'nimzo-4f3': ['nimzo indian defense'],
    'catalan-closed': ['catalan opening closed'],
    'catalan-open': ['catalan opening open'],
    'queens-gambit-bb4': ['queen gambit'],
    'queens-gambit-e5': ['albin countergambit', 'queen gambit'],
    'queens-gambit-nf6': ['queen gambit'],
    'lion-defense': ['lion defense'],

    'sicilian-najdorf': ['sicilian defense najdorf'],
    'sicilian-dragon': ['sicilian defense dragon'],
    'sicilian-classical': ['sicilian defense classical'],
    'sicilian-scheveningen': ['sicilian defense scheveningen'],
    'sicilian-sveshnikov': ['sicilian defense sveshnikov'],
    'sicilian-accelerated-dragon': ['accelerated dragon'],
    'sicilian-alapin': ['sicilian defense alapin'],
    'sicilian-kan': ['sicilian defense kan'],
    'sicilian-taimanov': ['sicilian defense taimanov'],
    'sicilian-lowenthal': ['sicilian defense lowenthal'],
    'sicilian-four-knights': ['sicilian defense four knights'],
    'sicilian-pin': ['sicilian defense pin'],
    'sicilian-smith-morra': ['smith morra'],
    'sicilian-grand-prix': ['grand prix'],
    'sicilian-closed': ['sicilian defense closed'],
    'sicilian-wing-gambit': ['sicilian defense wing gambit'],
    'sicilian-nimzowitsch': ['sicilian defense nimzowitsch'],
    'french-defense': ['french defense'],
    'french-advance': ['french defense advance'],
    'french-tarrasch': ['french defense tarrasch'],
    'french-winawer': ['french defense winawer'],
    'french-classical': ['french defense classical'],
    'french-rubinstein': ['french defense rubinstein'],
    'caro-kann': ['caro kann'],
    'caro-kann-advance': ['caro kann advance'],
    'caro-kann-exchange': ['caro kann exchange'],
    'caro-kann-panov': ['caro kann panov'],
    'caro-kann-classical': ['caro kann classical'],
    'scandinavian-defense': ['scandinavian defense'],
    'alekhine-defense': ['alekhine defense'],
    'pirc-defense': ['pirc defense'],
    'modern-defense': ['modern defense'],
    'kings-gambit': ['king gambit'],
    'kings-gambit-accepted': ['king gambit accepted'],
    'kings-indian-defense': ['king indian defense'],
    'kings-indian-attack': ['king indian attack'],
    'queens-gambit': ['queen gambit'],
    'queens-gambit-accepted': ['queen gambit accepted'],
    'queens-gambit-declined': ['queen gambit declined'],
    'queens-indian-defense': ['queen indian defense'],
    'nimzo-indian-defense': ['nimzo indian defense'],
    'bogo-indian-defense': ['bogo indian defense'],
    'grunfeld-defense': ['grunfeld defense'],
    'grunfeld': ['grunfeld defense'],
    'benoni-defense': ['benoni defense'],
    'modern-benoni': ['modern benoni'],
    'benko-gambit': ['benko gambit'],
    'dutch-defense': ['dutch defense'],
    'london-system': ['london system'],
    'english-opening': ['english opening'],
    'reti-opening': ['reti opening'],
    'catalan-opening': ['catalan opening'],
    'ruy-lopez': ['ruy lopez'],
    'italian-game': ['italian game'],
    'scotch-game': ['scotch game'],
    'vienna-game': ['vienna game'],
    'four-knights-game': ['four knights game'],
    'petrov-defense': ['petrov defense', 'russian game'],
    'philidor-defense': ['philidor defense'],
    'slav-defense': ['slav defense'],
    'semi-slav-defense': ['semi slav defense'],
    'tarrasch-defense': ['tarrasch defense'],
    'chigorin-defense': ['chigorin defense'],
    'nimzowitsch-defense': ['nimzowitsch defense'],
    'old-indian-defense': ['old indian defense'],
    'budapest-gambit': ['budapest gambit'],
    'trompowsky-attack': ['trompowsky attack'],
    'torre-attack': ['torre attack'],
    'bird-opening': ['bird opening'],
    'englund-gambit': ['englund gambit'],
    'albin-counter-gambit': ['albin countergambit', 'albin counter gambit'],
    'blackmar-diemer-gambit': ['blackmar diemer gambit'],
    'danish-gambit': ['danish gambit'],
    'evans-gambit': ['evans gambit'],
    'smith-morra-gambit': ['smith morra gambit'],
    'vienna-gambit': ['vienna gambit'],
    'latvian-gambit': ['latvian gambit'],
    'elephant-gambit': ['elephant gambit'],
    'portuguese-gambit': ['portuguese gambit'],
    'stafford-gambit': ['stafford gambit'],
    'halloween-gambit': ['halloween gambit'],
    'ponziani-opening': ['ponziani opening'],
    'bishops-opening': ['bishop opening'],
    'center-game': ['center game'],
    'kings-pawn-opening': ['king pawn opening', 'king pawn game'],
    'queens-pawn-opening': ['queen pawn opening', 'queen pawn game'],
    'grobs-attack': ['grob opening'],
    'polish-opening': ['polish opening', 'sokolsky opening'],
    'nimzo-larsen-attack': ['nimzo larsen attack'],
    'colle-system': ['colle system'],
    'jobava-london': ['jobava london'],
    'larsen-opening': ['larsen opening'],
}

def matches_course(tags_norm, slug, name, toks, key):
    aliases = ALIASES.get(slug, [])
    candidates = aliases + [key, norm(name)]
    # also try slug-derived
    for cand in candidates:
        c = cand.strip()
        if not c: continue
        # require all words in candidate to appear in tags
        words = [w for w in c.split() if len(w) > 2]
        if not words: continue
        if all(w in tags_norm for w in words):
            # avoid overly generic matches
            if len(words) == 1 and words[0] in {'opening','defense','attack','game','system','gambit'}:
                continue
            return True
    # token fallback: require at least 2 meaningful tokens or a unique one
    if len(toks) >= 2:
        if all(t in tags_norm for t in toks): return True
    return False

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--csv', required=True)
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--out-dir', required=True, help='public/data/puzzles/openings')
    ap.add_argument('--course-dir', required=True, help='public/data/courses')
    ap.add_argument('--max-per-course', type=int, default=200)
    args = ap.parse_args()

    manifest = json.load(open(args.manifest))
    courses = manifest['courses']
    matchers = course_matchers(courses)

    buckets = {c['slug']: [] for c in courses}
    seen = {c['slug']: set() for c in courses}
    # precompute wanted
    wanted = set(buckets.keys())

    opener = open
    path = args.csv
    if path.endswith('.zst'):
        if not zstd: raise SystemExit('zstandard module required for .zst')
        fh = open(path, 'rb')
        dctx = zstd.ZstdDecompressor()
        stream = dctx.stream_reader(fh)
        text = io.TextIOWrapper(stream, encoding='utf-8', errors='ignore')
    else:
        fh = open(path, 'r', encoding='utf-8', errors='ignore')
        text = fh

    reader = csv.DictReader(text)
    total = 0
    kept = 0
    for row in reader:
        total += 1
        tags = (row.get('OpeningTags') or row.get('Opening') or row.get('Themes') or '').replace('_', ' ')
        tags_norm = norm(tags)
        if not tags_norm:
            continue
        # cheap prefilter
        # try matching
        matched = []
        for slug, name, toks, key in matchers:
            if len(buckets[slug]) >= args.max_per_course: continue
            if matches_course(tags_norm, slug, name, toks, key):
                matched.append(slug)
        if not matched:
            continue
        pid = row.get('PuzzleId') or row.get('id')
        if not pid: continue
        fen = row.get('FEN') or row.get('fen')
        moves = (row.get('Moves') or row.get('moves') or '').split()
        rating = int(row.get('Rating') or row.get('rating') or 1500)
        themes = (row.get('Themes') or '').split()
        url = row.get('GameUrl') or row.get('gameUrl') or ''
        if not fen or not moves: continue
        item = {
            'id': pid,
            'fen': fen,
            'moves': moves,
            'rating': rating,
            'ratingDeviation': int(row.get('RatingDeviation') or 0) or None,
            'themes': themes,
            'gameUrl': url,
            'openingTags': (row.get('OpeningTags') or '').split(),
        }
        for slug in matched:
            if pid in seen[slug]: continue
            if len(buckets[slug]) >= args.max_per_course: continue
            buckets[slug].append(item)
            seen[slug].add(pid)
            kept += 1
        if total % 500000 == 0:
            filled = sum(1 for s in wanted if len(buckets[s]) >= 20)
            print(f'processed {total} rows, kept {kept}, courses>=20 puzzles: {filled}/{len(courses)}', flush=True)
        # early stop if all filled
        if all(len(buckets[s]) >= args.max_per_course for s in wanted):
            print('all courses filled', flush=True)
            break

    try:
        text.close()
    except Exception: pass
    try: fh.close()
    except Exception: pass

    os.makedirs(args.out_dir, exist_ok=True)
    manifest_out = {
        'schemaVersion': 1,
        'generatedAt': __import__('datetime').datetime.utcnow().isoformat() + 'Z',
        'source': 'lichess_db_puzzle.csv.zst (CC0)',
        'maxPerCourse': args.max_per_course,
        'packages': [],
    }

    # load existing manifest to preserve catalan firebase source metadata if better
    existing = {}
    old_manifest_path = os.path.join(args.out_dir, 'manifest.json')
    if os.path.exists(old_manifest_path):
        try:
            old = json.load(open(old_manifest_path))
            for p in old.get('packages', []): existing[p['slug']] = p
        except Exception: pass

    for c in courses:
        slug = c['slug']
        puzzles = buckets[slug]
        # if no puzzles found, keep existing package if any
        if not puzzles and slug in existing:
            manifest_out['packages'].append(existing[slug])
            # also ensure course copy exists
            src = os.path.join(args.out_dir, f'{slug}.json')
            cdir = os.path.join(args.course_dir, slug)
            if os.path.isdir(cdir) and os.path.exists(src):
                import shutil; shutil.copy2(src, os.path.join(cdir,'puzzles.json'))
            continue
        # preserve existing if it is larger/better (e.g. curated firebase pack)
        if slug in existing and existing[slug].get('count',0) > len(puzzles) and len(puzzles) < 50:
            manifest_out['packages'].append(existing[slug])
            src = os.path.join(args.out_dir, f'{slug}.json')
            cdir = os.path.join(args.course_dir, slug)
            if os.path.isdir(cdir) and os.path.exists(src):
                import shutil; shutil.copy2(src, os.path.join(cdir,'puzzles.json'))
            continue
        # sort deterministically: rating then id
        puzzles.sort(key=lambda x: (x.get('rating',1500), x.get('id','')))
        pack = {
            'schemaVersion': 1,
            'slug': slug,
            'name': c.get('name', slug),
            'count': len(puzzles),
            'puzzles': puzzles,
        }
        out_path = os.path.join(args.out_dir, f'{slug}.json')
        with open(out_path, 'w') as f: json.dump(pack, f, ensure_ascii=False, separators=(',',':'))
        # also copy into course dir as puzzles.json
        cdir = os.path.join(args.course_dir, slug)
        if os.path.isdir(cdir):
            with open(os.path.join(cdir, 'puzzles.json'), 'w') as f: json.dump(pack, f, ensure_ascii=False, separators=(',',':'))
        manifest_out['packages'].append({
            'slug': slug,
            'name': c.get('name', slug),
            'count': len(puzzles),
            'file': f'{slug}.json',
        })
        print(f'{slug}: {len(puzzles)}')

    with open(os.path.join(args.out_dir, 'manifest.json'), 'w') as f:
        json.dump(manifest_out, f, ensure_ascii=False, indent=2)
    print(f'Done. total_rows={total} kept={kept}')

if __name__ == '__main__':
    main()
