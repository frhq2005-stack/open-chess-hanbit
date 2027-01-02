import fs from 'node:fs'
import path from 'node:path'
import { Chess } from 'chess.js'

const root = process.cwd()
const report = []
let totalChecks = 0
let totalErrors = 0

function log(line='') { report.push(line) }
function err(scope, msg) { totalErrors++; report.push(`- [ERROR] ${scope}: ${msg}`) }
function warn(scope, msg) { report.push(`- [WARN] ${scope}: ${msg}`) }
function ok(scope, msg) { report.push(`- [OK] ${scope}: ${msg}`) }

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')) }

function extractTsArray(file, exportName) {
  const src = fs.readFileSync(file, 'utf8')
  // find `export const NAME ... = [` and capture until matching final `]` followed by optional ; and EOF-ish
  const marker = `export const ${exportName}`
  const i = src.indexOf(marker)
  if (i < 0) throw new Error(`export ${exportName} not found in ${file}`)
  const eq = src.indexOf('=', i)
  const start = src.indexOf('[', eq)
  if (start < 0) throw new Error(`array start not found for ${exportName}`)
  // find matching bracket
  let depth = 0, inStr = null, esc = false, lineComment=false, blockComment=false
  for (let j=start; j<src.length; j++) {
    const c = src[j], n = src[j+1]
    if (lineComment) { if (c==='\n') lineComment=false; continue }
    if (blockComment) { if (c==='*' && n==='/' ) { blockComment=false; j++; } continue }
    if (inStr) {
      if (esc) { esc=false; continue }
      if (c==='\\') { esc=true; continue }
      if (c===inStr) inStr=null
      continue
    }
    if (c==='/' && n==='/' ) { lineComment=true; j++; continue }
    if (c==='/' && n==='*') { blockComment=true; j++; continue }
    if (c==='"' || c==="'" || c==='`') { inStr=c; continue }
    if (c==='[') depth++
    if (c===']') { depth--; if (depth===0) {
      const json = src.slice(start, j+1)
      // TS literals are valid JSON here (double quotes, no trailing commas) in these files
      return JSON.parse(json)
    }}
  }
  throw new Error(`unterminated array for ${exportName}`)
}

function playSans(startFen, sans, scope) {
  const g = startFen && startFen !== 'start' ? new Chess(startFen) : new Chess()
  totalChecks++
  // validate start fen
  if (startFen && startFen !== 'start') {
    try { new Chess(startFen) } catch(e) { err(scope, `illegal FEN: ${startFen} (${e.message})`); return g }
  }
  for (let i=0;i<sans.length;i++) {
    const san = sans[i]
    totalChecks++
    try {
      const m = g.move(san)
      if (!m) { err(scope, `illegal move #${i+1} "${san}" from FEN ${g.fen()}`); return g }
    } catch(e) {
      err(scope, `illegal move #${i+1} "${san}" from FEN ${g.fen()} (${e.message})`)
      return g
    }
  }
  return g
}

function walkTree(nodes, g, scope, depth=0) {
  if (!Array.isArray(nodes)) return
  for (const node of nodes) {
    totalChecks++
    const copy = new Chess(g.fen())
    let m
    try { m = copy.move(node.san) } catch(e) { m = null }
    if (!m) {
      err(scope, `illegal tree move "${node.san}" at depth ${depth} from FEN ${g.fen()}`)
      continue
    }
    if (Array.isArray(node.children) && node.children.length > 0) {
      walkTree(node.children, copy, scope, depth+1)
    }
  }
}

function sansFromPgn(pgn) {
  if (!pgn || typeof pgn !== 'string') return null
  try {
    const g = new Chess()
    g.loadPgn(pgn)
    return g.history()
  } catch {
    // try sloppy
    try {
      const g = new Chess()
      g.loadPgn(pgn, { sloppy: true })
      return g.history()
    } catch {
      return null
    }
  }
}

// Traps
log('# Content Report')
log()
log(`Generated: ${new Date().toISOString()}`)
log()
log('## Traps')
const traps = readJson(path.join(root,'public/data/traps.json'))
log(`Count: ${traps.length}`)
let trapOk=0, trapErr=0
for (const t of traps) {
  const before = totalErrors
  const scope = `trap ${t.id} (${t.name})`
  const sans = Array.isArray(t.moves) ? t.moves : sansFromPgn(t.pgn)
  if (!sans || sans.length===0) err(scope, 'no moves/pgn')
  else playSans('start', sans, scope)
  // refutation: may be a PGN line or a move string or array
  if (Array.isArray(t.refutationMoves) && t.refutationMoves.length>0) {
    playSans('start', t.refutationMoves, scope + ' refutation')
  } else if (typeof t.refutationPgn === 'string') {
    const rs = sansFromPgn(t.refutationPgn)
    if (rs) playSans('start', rs, scope + ' refutation')
  }
  if (t.criticalPly && sans && (t.criticalPly < 1 || t.criticalPly > sans.length)) warn(scope, `criticalPly ${t.criticalPly} out of range (moves=${sans.length})`)
  if (totalErrors===before) trapOk++
  else trapErr++
}
log(`Result: ${trapOk} OK, ${trapErr} with errors`)
log()

// Opening packs
log('## Opening packs')
const catalog = readJson(path.join(root,'public/data/opening-catalog.json'))
log(`Catalog entries: ${catalog.length}`)
let packOk=0, packErr=0, packMissing=0
for (const entry of catalog) {
  const before = totalErrors
  const scope = `pack ${entry.id} (${entry.file})`
  const file = path.join(root, 'public/opening-packs', entry.file)
  if (!fs.existsSync(file)) { err(scope, 'file missing'); packMissing++; packErr++; continue }
  let pack
  try { pack = readJson(file) } catch(e) { err(scope, `invalid JSON: ${e.message}`); packErr++; continue }
  const chapters = pack.chapters || []
  if (chapters.length===0) warn(scope, 'no chapters')
  for (const ch of chapters) {
    const cscope = `${scope} chapter ${ch.id||ch.title||'?'}`
    if (ch.startFen && ch.startFen !== 'start') {
      totalChecks++
      try { new Chess(ch.startFen) } catch(e) { err(cscope, `illegal startFen: ${ch.startFen}`) }
    }
    const g = ch.startFen && ch.startFen !== 'start' ? new Chess(ch.startFen) : new Chess()
    if (Array.isArray(ch.tree)) walkTree(ch.tree, g, cscope)
    else warn(cscope, 'no tree')
  }
  // also check traps inside pack if present
  if (Array.isArray(pack.traps)) {
    for (const tt of pack.traps) {
      const tscope = `${scope} trap ${tt.id||tt.name||'?'}`
      if (Array.isArray(tt.moves)) playSans('start', tt.moves, tscope)
      if (Array.isArray(tt.refutationMoves) && tt.refutationMoves.length) playSans('start', tt.refutationMoves, tscope+' refutation')
    }
  }
  if (totalErrors===before) packOk++; else packErr++
}
log(`Result: ${packOk} OK, ${packErr} with errors, ${packMissing} missing`)
log()

// Endgames
log('## Endgames')
let endgames
try {
  endgames = extractTsArray(path.join(root,'src/features/endgames/endgamesData.ts'), 'ENDGAMES')
} catch(e) {
  err('endgames', `failed to parse: ${e.message}`)
  endgames = []
}
log(`Lessons: ${endgames.length}`)
let egOk=0, egErr=0
for (const eg of endgames) {
  const before = totalErrors
  const scope = `endgame ${eg.id}`
  const steps = [...(eg.lesson||[]), ...(eg.levels||[]).flatMap(l=>l.steps||[])]
  for (let i=0;i<steps.length;i++) {
    const st = steps[i]
    const sscope = `${scope} step ${i+1} (${st.kind})`
    totalChecks++
    try { new Chess(st.fen) } catch(e) { err(sscope, `illegal FEN: ${st.fen} (${e.message})`); continue }
    if (st.kind === 'puzzle' && Array.isArray(st.moves)) {
      playSans(st.fen, st.moves, sscope)
    }
  }
  if (totalErrors===before) egOk++; else egErr++
}
log(`Result: ${egOk} OK, ${egErr} with errors`)
log()

// Lessons
log('## Lessons')
let lessons = []
try {
  lessons = extractTsArray(path.join(root,'src/features/lessons/lessonData.ts'), 'LESSONS')
} catch(e) {
  // fallback: try dynamic import via node strip-types
  try {
    const mod = await import('file://' + path.join(root,'src/features/lessons/lessonData.ts'))
    lessons = mod.LESSONS || []
    warn('lessons', `TS parse fallback used (${e.message})`)
  } catch(e2) {
    err('lessons', `failed to parse: ${e.message}; import fallback: ${e2.message}`)
    lessons = []
  }
}
log(`Lessons: ${lessons.length}`)
let lessonOk=0, lessonErr=0
for (const lesson of lessons) {
  const before = totalErrors
  const scope = `lesson ${lesson.id}`
  const steps = lesson.steps || []
  for (let i=0;i<steps.length;i++) {
    const st = steps[i]
    const sscope = `${scope} step ${i+1} (${st.type||'?'})`
    if (st.fen) {
      totalChecks++
      try { new Chess(st.fen) } catch(e) { err(sscope, `illegal FEN: ${st.fen} (${e.message})`); continue }
    }
    // try moves sequences if present
    if (Array.isArray(st.moves)) {
      playSans(st.fen || 'start', st.moves, sscope)
    }
    if (Array.isArray(st.solution)) {
      playSans(st.fen || 'start', st.solution, sscope + ' solution')
    }
    if (st.correct && Array.isArray(st.correct)) {
      // some lessons encode correct as moves
    }
  }
  if (totalErrors===before) lessonOk++; else lessonErr++
}
log(`Result: ${lessonOk} OK, ${lessonErr} with errors`)
log()

log('## Summary')
log(`Total checks: ${totalChecks}`)
log(`Total errors: ${totalErrors}`)
log(`Traps: ${trapOk}/${traps.length} OK`)
log(`Opening packs: ${packOk}/${catalog.length} OK (${packMissing} missing)`)
log(`Endgames: ${egOk}/${endgames.length} OK`)
log(`Lessons: ${lessonOk}/${lessons.length} OK`)
log()
log('Items with errors should be fixed if clear, otherwise labelled "needs review" in content. No content was deleted.')

fs.mkdirSync(path.join(root,'docs/agent'), { recursive: true })
fs.writeFileSync(path.join(root,'docs/agent/CONTENT-REPORT.md'), report.join('\n') + '\n')
console.log(`Wrote docs/agent/CONTENT-REPORT.md (${totalErrors} errors, ${totalChecks} checks)`)
