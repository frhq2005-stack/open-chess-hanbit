#!/usr/bin/env python3
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
INV = ROOT / 'screen_inventory.json'
STATE = ROOT / 'design-audit' / 'AUDIT_STATE.md'
SCREENS = ROOT / 'design-audit' / 'screens'

LAWS = [
  "Nielsen heuristics: visibility of system status, match real world, user control/freedom, consistency, error prevention, recognition over recall, flexibility/efficiency, aesthetic/minimalist, recover from errors, help/docs.",
  "Norman: clear affordances/signifiers, natural mapping, immediate feedback, feedforward.",
  "Gestalt: proximity, similarity, continuity, common region, figure-ground.",
  "Fitts: primary actions large/close/easy to hit (44-48px). Hick-Hyman: reduce choices. Jakob: familiar patterns.",
  "Cognitive: reduce working memory/load, progressive disclosure, chunking, recognition over recall, serial position.",
  "Visual: hierarchy (size/weight/contrast/space), alignment, spacing rhythm, typography scale, optical balance, no equal emphasis.",
  "Accessibility: WCAG 2.2 AA contrast, labels/names, focus visible, keyboard/touch, reduced motion, non-color cues, semantic structure.",
  "Mobile: 320/360/390/430 widths, safe areas, one-handed reach, no horizontal overflow, no tiny targets.",
  "Chess learning: board prominent, legal moves/turn/last move clear, corrective feedback, retrieval/spaced practice, no fake mastery, preserve progress/IDs.",
  "Visual navigation (language-independent): icons+layout+position+board cues make purpose/action/nav understandable without reading text."
]

RESOURCES = [
  "Icons: Phosphor (already installed) — pick semantically clear icons per action; consistent weight/size; aria-label on icon-only controls.",
  "UI patterns: Radix-like accessible primitives patterns (focus, dialog/sheet behavior), Material/HIG touch targets, Fluent/Carbon clarity.",
  "Research: NN/g heuristics, WCAG 2.2, Baymard forms/filters where relevant, Refactoring UI hierarchy/spacing, Laws of UX (Fitts/Hick/Jakob/Gestalt).",
  "Chess refs: Lichess/chessground interaction expectations (board first, clear turn/move/result), Anki/FSRS review clarity.",
  "Fonts/tokens: keep Sora/Manrope and existing navy/cobalt tokens; use tokenized spacing/type/radius/tap targets."
]

REQUIRED_STEPS = [
  "1. READ screen source files fully. List actual user tasks, states, and failure points.",
  "2. AUDIT against every law/principle above. Write concrete findings (critical/high/medium/low) with file+line evidence.",
  "3. USE resources: improve icons (Phosphor), hierarchy/spacing/typography, affordances, feedback, empty/error/loading states, accessibility labels/focus/tap targets, responsive 320px, chess clarity.",
  "4. IMPLEMENT smallest coherent code changes (real edits). No mockups/reports-only.",
  "5. VERIFY: npx tsc -b --noEmit and npm run build (and relevant tests). Fix regressions.",
  "6. UPDATE design-audit/screens/<id>.md with findings, changes, evidence, tests, status IMPLEMENTED.",
  "7. UPDATE design-audit/SCREEN_INVENTORY.md status for this screen.",
  "8. RUN this script again and continue to next screen. Do not stop."
]

def load_inventory():
    return json.loads(INV.read_text())

def status_for(inv, sid):
    md = ROOT / 'design-audit' / 'SCREEN_INVENTORY.md'
    if md.exists():
        for line in md.read_text().splitlines():
            if line.startswith(f"| {sid} |"):
                parts = [p.strip() for p in line.strip('|').split('|')]
                return parts[-1] if parts else 'PENDING'
    return 'PENDING'

def main():
    inv = load_inventory()
    # prioritize: not IMPLEMENTED
    next_item = None
    for it in inv:
        st = status_for(inv, it['id'])
        if st.upper() not in ('IMPLEMENTED', 'IMPLEMENTED - VISUAL VERIFICATION PENDING', 'COMPLETE'):
            next_item = it
            break
    if not next_item:
        # if all marked implemented but user wants max effort re-audit, allow --force
        if '--force' in sys.argv:
            # pick first with no "v2" marker
            for it in inv:
                rec = SCREENS / f"{it['id']}.md"
                txt = rec.read_text() if rec.exists() else ''
                if 'v2 deep pass' not in txt.lower():
                    next_item = it
                    break
        if not next_item:
            print('ALL SCREENS AUDITED. Run final cross-screen consistency pass, then visual verification.')
            return

    st = status_for(inv, next_item['id'])
    print(f"=== REPROMPT: MAX-EFFORT UI AUDIT ===")
    print(f"Target: {next_item['id']} — {next_item['screen']}")
    print(f"Status: {st}")
    print(f"Routes: {', '.join(next_item.get('routes',[]))}")
    print(f"States: {', '.join(next_item.get('states',[]))}")
    print("Files:")
    for f in next_item.get('files',[]): print(f" - {f}")
    print("\nLAWS/PRINCIPLES TO APPLY:")
    for x in LAWS: print(f" - {x}")
    print("\nRESOURCES TO USE:")
    for x in RESOURCES: print(f" - {x}")
    print("\nREQUIRED STEPS (do all):")
    for x in REQUIRED_STEPS: print(x)
    print("\nDO NOT STOP at analysis. Make real code changes. When done, run: python3 design-audit/reprompter.py --force")

if __name__ == '__main__':
    main()
