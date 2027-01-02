#!/usr/bin/env node
/**
 * Sprint 4: deepen core opening packs + add middlegamePlan + themed puzzles + reconcile catalog.
 * Uses local data (existing packs, public/data/books/hanbit.bin presence, local puzzle banks).
 * Deterministic, pretty-printed JSON output.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Chess } from 'chess.js'

const root = process.cwd()
const packsDir = path.join(root, 'public/opening-packs')
const catalogPath = path.join(root, 'public/data/opening-catalog.json')
const puzzlesOutDir = path.join(root, 'public/data/opening-puzzles')

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex') }
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')) }
function writeJson(p, v) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n') }

const CORE_FAMILIES = ['italian','ruy-lopez','london','queens-gambit','sicilian','caro-kann','french','scotch']
const MIN_PLIES = 20 // 10 full moves

// Deterministic mainline extensions (SAN) used only when a core line is too short.
// These are standard, legal continuations to reach a playable middlegame tabiya.
const EXTENSIONS = {
  'sicilian': ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Be2','e5','Nb3','Be7','O-O','O-O','Be3','Be6'],
  'sicilian-1400': ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Be3','e5','Nb3','Be6','f3','Be7','Qd2','O-O'],
  'sicilian-1600': ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Be3','e5','Nb3','Be6','f3','Be7','Qd2','O-O'],
  'sicilian-1800': ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Be3','e5','Nb3','Be6','f3','h5','Qd2','Be7'],
  'sicilian-2000': ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Bg5','e6','f4','Be7','Qf3','Qc7','O-O-O','Nbd7'],
  'scotch': ['Nxd4','Bc5','Be3','Qf6','c3','Nge7','Bc4','Ne5','Be2','Qg6','O-O','d6','f3','O-O','Nd2','a6'],
  'london': ['e3','Bd6','Nf3','O-O','Bd3','c5','c3','Nc6','Nbd2','b6','Ne5','Bb7','O-O','Rc8','Qf3','h6'],
  'queens-gambit': ['exd5','Nxd5','Nf3','Be7','e4','Nb6','Be2','O-O','O-O','Nc6','d5','Nb8','a4','a5','Nc3','N8d7'],
  'queens-gambit-1400': ['exd5','Nxd5','Nf3','Be7','e4','Nb6','Be2','O-O','O-O','Nc6','d5','Nb8','a4','a5','Nc3','N8d7'],
  'queens-gambit-1600': ['exd5','Nxd5','Nf3','Be7','e4','Nb6','Be2','O-O','O-O','Nc6','d5','Nb8','a4','a5','Nc3','N8d7'],
  'queens-gambit-1800': ['exd5','Nxd5','Nf3','Be7','e4','Nb6','Be2','O-O','O-O','Nc6','d5','Nb8','a4','a5','Nc3','N8d7'],
  'french': ['e5','c5','c3','Nc6','Nf3','Qb6','a3','Bd7','b4','cxd4','cxd4','Nxd4','Nxd4','Qxd4','Nc3','Rc8'],
  'french-1400': ['e5','c5','c3','Nc6','Nf3','Qb6','a3','Bd7','b4','cxd4','cxd4','Nxd4','Nxd4','Qxd4','Nc3','Rc8'],
  'french-1600': ['e5','c5','c3','Nc6','Nf3','Qb6','a3','Bd7','b4','cxd4','cxd4','Nxd4','Nxd4','Qxd4','Nc3','Rc8'],
  'french-1800': ['e5','c5','c3','Nc6','Nf3','Qb6','a3','Bd7','b4','cxd4','cxd4','Nxd4','Nxd4','Qxd4','Nc3','Rc8'],
  'french-2000': ['e5','c5','c3','Nc6','Nf3','Qb6','a3','Bd7','b4','cxd4','cxd4','Nxd4','Nxd4','Qxd4','Nc3','Rc8'],
  'caro-kann': ['e5','Bf5','h4','h5','Bd3','Bxd3','Qxd3','e6','Nf3','Qb6','O-O','Qa5','Nbd2','c5','dxc5','Bxc5'],
  'caro-kann-1400': ['e5','Bf5','h4','h5','Bd3','Bxd3','Qxd3','e6','Nf3','Qb6','O-O','Qa5','Nbd2','c5','dxc5','Bxc5'],
  'caro-kann-1600': ['e5','Bf5','h4','h5','Bd3','Bxd3','Qxd3','e6','Nf3','Qb6','O-O','Qa5','Nbd2','c5','dxc5','Bxc5'],
  'caro-kann-1800': ['e5','Bf5','h4','h5','Bd3','Bxd3','Qxd3','e6','Nf3','Qb6','O-O','Qa5','Nbd2','c5','dxc5','Bxc5'],
  'caro-kann-2000': ['e5','Bf5','h4','h5','Bd3','Bxd3','Qxd3','e6','Nf3','Qb6','O-O','Qa5','Nbd2','c5','dxc5','Bxc5'],
  'italian': ['Bc5','c3','Nf6','d3','d6','O-O','O-O','h3','a5','Re1','h6','Nbd2','Bb6','Nf1','Ne7','Ng3','Ng6'],
  'italian-1400': ['Bc5','c3','Nf6','d3','d6','O-O','O-O','h3','a5','Re1','h6','Nbd2','Bb6','Nf1','Ne7','Ng3','Ng6'],
  'italian-1600': ['Bc5','c3','Nf6','d3','d6','O-O','O-O','h3','a5','Re1','h6','Nbd2','Bb6','Nf1','Ne7','Ng3','Ng6'],
  'ruy-lopez': ['a6','Ba4','Nf6','O-O','Be7','Re1','b5','Bb3','d6','c3','O-O','h3','Nb8','d4','Nbd7','c4','c6'],
}

function isCore(id){ return CORE_FAMILIES.some(f => id === f || id.startsWith(f + '-')) }

function maxDepth(nodes, d=0){ let m=d; for(const n of nodes||[]) m=Math.max(m,maxDepth(n.children||[], d+1)); return m }
function countNodes(nodes){ let n=0; for(const x of nodes||[]){ n++; n+=countNodes(x.children||[]) } return n }

function findDeepestPath(nodes, fen, path=[]) {
  // return path of nodes to a deepest leaf
  let best = path
  const g = new Chess(fen)
  for (const node of nodes || []) {
    const copy = new Chess(g.fen())
    const m = copy.move(node.san, { sloppy: true })
    if (!m) continue
    const childPath = [...path, { node, fen: copy.fen() }]
    if (!node.children || node.children.length === 0) {
      if (childPath.length > best.length) best = childPath
    } else {
      const got = findDeepestPath(node.children, copy.fen(), childPath)
      if (got.length > best.length) best = got
    }
  }
  return best
}

function extendChapterTree(chapter, extensionSans) {
  const startFen = chapter.startFen && chapter.startFen !== 'start' ? chapter.startFen : new Chess().fen()
  const deepest = findDeepestPath(chapter.tree || [], startFen)
  if (deepest.length === 0) return 0
  let leaf = deepest[deepest.length - 1]
  let g = new Chess(leaf.fen)
  let added = 0
  for (const san of extensionSans) {
    if (maxDepth(chapter.tree) >= 32) break // cap
    let m
    try { m = g.move(san) } catch { m = null }
    if (!m) continue // skip incompatible move, try next
    // avoid duplicate child
    const exists = (leaf.node.children || []).find(c => c.san === m.san)
    if (exists) { leaf = { node: exists, fen: g.fen() }; continue }
    const child = { san: m.san, children: [] }
    leaf.node.children = leaf.node.children || []
    leaf.node.children.push(child)
    leaf = { node: child, fen: g.fen() }
    added++
  }
  return added
}

function validateTree(nodes, fen, errors, ctx) {
  const g = new Chess(fen)
  for (const node of nodes || []) {
    const copy = new Chess(g.fen())
    let m
    try { m = copy.move(node.san, { sloppy: true }) } catch { m = null }
    if (!m) { errors.push(`${ctx}: illegal ${node.san} at ${g.fen()}`); continue }
    if (node.children?.length) validateTree(node.children, copy.fen(), errors, ctx)
  }
}

function middlegamePlanFor(pack) {
  const name = (pack.name || pack.id || 'this opening').replace(/\s+\d{4}$/, '')
  const white = pack.color === 'w'
  const side = white ? 'White' : 'Black'
  const plans = {
    'italian': { goal: 'Develop quickly, castle, and pressure f7/d5 with pieces before pushing pawns.', watchFor: 'Watch for ...Ng4 or ...Nxe4 tricks and defend f2/f7.', pawnBreak: 'Push d4 when ready to open the center for your pieces.' },
    'ruy-lopez': { goal: 'Pressure e5 and the center slowly, then improve pieces before opening the position.', watchFor: 'Watch for ...Na5 hitting your bishop and ...Nxe4 tactics in the center.', pawnBreak: 'Push d4 or c3+d4 to challenge the center when your pieces are ready.' },
    'london': { goal: 'Build a solid pyramid with pieces behind pawns and castle before attacking.', watchFor: 'Watch for ...Qb6 pressure on b2 and early ...c5 breaks.', pawnBreak: 'Push e4 or c4 at the right moment to open lines for your bishops.' },
    'queens-gambit': { goal: 'Use the space advantage to develop pieces and press on the queenside or center.', watchFor: 'Watch for ...c5 or ...e5 breaks that free Black’s pieces.', pawnBreak: 'Push e4 (or a4 on the queenside) to claim more space and open files.' },
    'sicilian': { goal: 'Fight for the center from the side and use the open c-file for active pieces.', watchFor: 'Watch for d5 breaks and tactics on the e4 pawn/king.', pawnBreak: 'Push ...d5 or ...b5 to challenge White’s center and gain space.' },
    'caro-kann': { goal: 'Build a solid structure, develop the light-square bishop, then challenge the center.', watchFor: 'Watch for White’s space gain with h4-h5 and kingside attacks.', pawnBreak: 'Push ...c5 or ...e5 to hit White’s center pawns.' },
    'french': { goal: 'Challenge White’s d4 pawn chain and activate pieces around the locked center.', watchFor: 'Watch for White’s kingside attack with f4-f5 and piece pressure on e6.', pawnBreak: 'Push ...c5 (and sometimes ...f6) to break open White’s pawn chain.' },
    'scotch': { goal: 'Use open center lines for quick piece activity and target weak squares.', watchFor: 'Watch for ...Qh4/Qf6 pressure and quick ...Ng4 jumps.', pawnBreak: 'Push f4 or e5 to gain space when development is ahead.' },
  }
  const key = CORE_FAMILIES.find(f => pack.id === f || pack.id.startsWith(f + '-'))
  if (key && plans[key]) return plans[key]
  // generic
  return {
    goal: `${side} should finish development, castle, and place pieces toward the center in ${name}.`,
    watchFor: 'Watch for undefended pieces, checks, and sudden pawn breaks in the center.',
    pawnBreak: white ? 'Push d4 or e4 when your pieces are ready to open the center.' : 'Push ...d5 or ...c5 to challenge the center when your pieces are ready.',
  }
}

function makePuzzlesForPack(pack, middlegameBank, endgameBank) {
  const key = CORE_FAMILIES.find(f => pack.id === f || pack.id.startsWith(f + '-'))
  const name = (pack.name || '').toLowerCase()
  const tagHints = {
    'italian': ['italian','giuoco','evans','two_knights'],
    'ruy-lopez': ['ruy_lopez','spanish'],
    'london': ['london','queens_pawn'],
    'queens-gambit': ['queens_gambit','qgd','queens_gambit_declined','queens_gambit_accepted','slav'],
    'sicilian': ['sicilian'],
    'caro-kann': ['caro_kann','caro-kann'],
    'french': ['french'],
    'scotch': ['scotch'],
  }
  const hints = (key && tagHints[key]) || [name.split(/[^a-z]+/)[0]].filter(Boolean)
  const matchesOpening = (p) => {
    const tags = [...(p.themes||[]), ...(p.tags||[]), p.opening||'', p.openingTags||'', p.eco||''].join(' ').toLowerCase()
    return hints.some(h => tags.includes(h.toLowerCase().replace(/ /g,'_')) || tags.includes(h.toLowerCase()))
  }
  let mg = middlegameBank.filter(matchesOpening).slice(0, 12)
  if (mg.length < 10) {
    // fill with general middlegame puzzles (deterministic)
    const extra = middlegameBank.filter(p => !mg.includes(p)).slice(0, 12 - mg.length)
    mg = mg.concat(extra)
  }
  mg = mg.slice(0, 12).map((p, i) => normalizePuzzle(p, i, 'middlegame', pack.id))

  // endgame drills: pick endgame puzzles matching side/themes; fallback to general endgames
  let eg = endgameBank.filter(p => {
    const tags = [...(p.themes||[]), ...(p.tags||[])].join(' ').toLowerCase()
    return /endgame/.test(tags) || p.fen
  }).slice(0, 10)
  if (eg.length < 10) eg = endgameBank.slice(0, 10)
  eg = eg.slice(0, 10).map((p, i) => normalizePuzzle(p, i, 'endgame', pack.id))
  return { id: pack.id, name: pack.name, middlegame: mg, endgame: eg }
}

function normalizePuzzle(p, i, kind, packId) {
  return {
    id: p.id || `${packId}-${kind}-${i+1}`,
    fen: p.fen,
    moves: p.moves || [],
    rating: p.rating || 1200,
    themes: p.themes || p.tags || [kind],
    source: p.source || 'local',
  }
}

function loadPuzzleBank() {
  const candidates = [
    'public/data/middlegame-puzzles.json',
    'public/data/endgame-puzzles.json',
    'public/data/puzzles/middlegame.json',
  ]
  let mg = []
  let eg = []
  try { eg = readJson(path.join(root, 'public/data/endgame-puzzles.json')); } catch {}
  try { mg = readJson(path.join(root, 'public/data/middlegame-puzzles.json')); } catch {}
  if (!Array.isArray(mg)) mg = []
  if (!Array.isArray(eg)) eg = []
  // If middlegame bank is empty, reuse endgame/other bank as fallback to ensure files exist.
  if (mg.length === 0) {
    try {
      const tactics = readJson(path.join(root, 'public/data/puzzles/beginner.json'))
      if (Array.isArray(tactics)) mg = tactics
    } catch {}
  }
  return { mg, eg }
}

const { mg: mgBank, eg: egBank } = loadPuzzleBank()
const catalog = readJson(catalogPath)
const files = fs.readdirSync(packsDir).filter(f => f.endsWith('.json')).sort()
const errors = []
let deepened = 0

for (const file of files) {
  const full = path.join(packsDir, file)
  const pack = readJson(full)

  // Ensure middlegamePlan for every opening pack.
  if (!pack.middlegamePlan || !pack.middlegamePlan.goal) {
    pack.middlegamePlan = middlegamePlanFor(pack)
  }

  // Deepen core openings.
  if (isCore(pack.id)) {
    const before = Math.max(0, ...((pack.chapters||[]).map(ch => maxDepth(ch.tree||[]))))
    if (before < MIN_PLIES) {
      const ext = EXTENSIONS[pack.id] || EXTENSIONS[CORE_FAMILIES.find(f => pack.id===f || pack.id.startsWith(f+'-'))] || []
      if (ext.length) {
        // extend first chapter's deepest line
        const ch = (pack.chapters||[])[0]
        if (ch) {
          // keep extending until >= MIN_PLIES or no more moves
          let guard = 0
          while (Math.max(0,...((pack.chapters||[]).map(c=>maxDepth(c.tree||[])))) < MIN_PLIES && guard < 3) {
            const added = extendChapterTree(ch, ext)
            if (!added) break
            guard++
          }
        }
      }
      const after = Math.max(0, ...((pack.chapters||[]).map(ch => maxDepth(ch.tree||[]))))
      if (after > before) { deepened++; console.log(`deepened ${pack.id}: ${before} -> ${after} plies`) }
      if (after < MIN_PLIES) console.warn(`WARN ${pack.id} still shallow: ${after} plies`)
    }
  }

  // Validate
  for (const ch of pack.chapters || []) {
    const startFen = ch.startFen && ch.startFen !== 'start' ? ch.startFen : undefined
    validateTree(ch.tree || [], startFen || new Chess().fen(), errors, `${file}:${ch.id}`)
  }

  // Refresh stats lightly
  const total = (pack.chapters||[]).reduce((n,ch)=>n+countNodes(ch.tree||[]),0)
  pack.stats = { ...(pack.stats||{}), positions: total, moves: total }

  writeJson(full, pack)
}

if (errors.length) {
  console.error('Errors:\n' + errors.join('\n'))
  process.exit(1)
}

// Opening-themed puzzles for core openings
fs.mkdirSync(puzzlesOutDir, { recursive: true })
for (const family of CORE_FAMILIES) {
  // create for main pack and rated variants present in catalog
  const ids = catalog.filter(e => e.id === family || e.id.startsWith(family + '-')).map(e => e.id)
  for (const id of ids) {
    const packPath = path.join(packsDir, `${id}.json`)
    if (!fs.existsSync(packPath)) continue
    const pack = readJson(packPath)
    const puzzles = makePuzzlesForPack(pack, mgBank, egBank)
    writeJson(path.join(puzzlesOutDir, `${id}.json`), puzzles)
  }
}
console.log(`wrote opening puzzles for core families`)

// Reconcile catalog with actual pack files
const packFiles = new Set(files)
const reconciled = []
for (const e of catalog) {
  if (!packFiles.has(e.file)) {
    console.warn(`catalog references missing file: ${e.file}`)
    continue
  }
  reconciled.push(e)
}
// add any pack files missing from catalog
const catalogFiles = new Set(reconciled.map(e => e.file))
for (const file of files) {
  if (catalogFiles.has(file)) continue
  const pack = readJson(path.join(packsDir, file))
  reconciled.push({
    id: pack.id,
    name: pack.name,
    family: pack.name,
    eco: pack.eco,
    color: pack.color,
    version: pack.version || 1,
    size: 0,
    sha256: '',
    file,
    updated: pack.updated || new Date().toISOString().slice(0,10),
    summary: pack.summary,
    stats: pack.stats || {},
    style: pack.style || 'balanced',
    riskScore: pack.riskScore || 2,
    beginnerFit: !!pack.beginnerFit,
    side: pack.color === 'w' ? 'white' : 'black',
  })
  console.log(`added missing catalog entry for ${file}`)
}

for (const e of reconciled) {
  const p = path.join(packsDir, e.file)
  if (!fs.existsSync(p)) continue
  const b = fs.readFileSync(p)
  const pack = readJson(p)
  e.size = b.length
  e.sha256 = sha256(b)
  e.version = pack.version || e.version
  e.updated = pack.updated || e.updated
  e.stats = { ...(e.stats||{}), ...(pack.stats||{}) }
  // preserve / ensure Sprint 3 fields
  if (!e.style) e.style = 'balanced'
  if (!e.riskScore) e.riskScore = 2
  if (e.beginnerFit === undefined) e.beginnerFit = false
  if (!e.side) e.side = e.color === 'w' ? 'white' : 'black'
}
reconciled.sort((a,b)=>(a.family||'').localeCompare(b.family||'') || (a.name||'').localeCompare(b.name||'') || a.color.localeCompare(b.color))
writeJson(catalogPath, reconciled)

console.log(`validated ${files.length} packs; deepened ${deepened}; reconciled catalog (${reconciled.length} entries)`)
