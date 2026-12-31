# Hanbit Design Rulebook (baseline)

## Identity (from source + master)
- Deep navy backgrounds, muted indigo surfaces, cobalt-blue primary actions, lavender-gray secondary text/icons, near-white text, selective warm yellow semantic accents.
- Rounded tactile controls, purposeful button depth, bold approachable typography.
- Blue for primary actions/selection; semantic status colors with non-color cues.
- Avoid excessive gradients/glow/borders/nesting/generic dashboards/decorative clutter.

## Source tokens (observed)
- Fonts: Manrope (UI), Sora (display) in `src/index.css`.
- Dark theme core: `--bg #101726`, `--bg-rail #0a1220`, `--panel #182032`, `--panel-2 #202a3d`, `--accent #3f7df4`, `--text #e7edf8`, `--text-2 #99a9c2`.
- Touch target: `--tap 44px`.
- Radius: `--radius 12px`, cards 20px.

## Rules to apply
- One primary action per screen; secondary actions quieter.
- No duplicate CTA copy/duplicate status info in same view.
- Keep labels; add icons/structure for visual navigation (do not rely on color/text alone).
- Use existing tokens/components (`btn`, `card`, `Panel`, `PageHeader`, `HubTabs`).
- Preserve mobile 320/360/390/430 safety; avoid horizontal overflow.
- Board is primary in board screens; controls secondary.
- Progress must distinguish studied/practiced/solved/due/mastered.

## Known issues (baseline)
- Home: duplicated continue copy, repeated due info, Home/Today overlap, GitHub promo on home (fixed in code pass).
- Courses: horizontal overflow risk from tab bar/cards (fixed defensive overflow containment).
- No rendered screenshot evidence possible in current headless Android environment.
