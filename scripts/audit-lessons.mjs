#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { Chess } from 'chess.js'

const root = process.cwd()
const errors = []
const warnings = []

function err(ctx, msg) { errors.push(`${ctx}: ${msg}`) }
function warn(ctx, msg) { warnings.push(`${ctx}: ${msg}`) }
function readText(p) { return fs.readFileSync(path.join(root, p), 'utf8') }

function extractExportArray(text, exportName) {
  const marker = `export const ${exportName}`
  const idx = text.indexOf(marker)
  if (idx < 0) throw new Error(`Cannot find ${exportName}`)
  const eq = text.indexOf('=', idx)
  const start = text.indexOf('[', eq)
  if (start < 0) throw new Error(`Cannot find array start for ${exportName}`)
  let depth = 0, inStr = false, strCh = '', esc = false, lineComment = false, blockComment = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]
    if (lineComment) { if (ch === '\n') lineComment = false; continue }
    if (blockComment) { if (ch === '*' && next === '/') { blockComment = false; i++; } continue }
    if (inStr) {
      if (esc) { esc = false; continue }
      if (ch === '\\') { esc = true; continue }
      if (ch === strCh) inStr = false
      continue
    }
    if (ch === '/' && next === '/') { lineComment = true; i++; continue }
    if (ch === '/' && next === '*') { blockComment = true; i++; continue }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = true; strCh = ch; continue }
    if (ch === '[' || ch === '{') depth++
    if (ch === ']' || ch === '}') { depth--; if (depth === 0) {
      const jsonish = text.slice(start, i + 1)
      return Function(`"use strict"; return (${jsonish});`)()
    }}
  }
  throw new Error(`Unclosed array for ${exportName}`)
}

const PIECE_VALUE = { p:1, n:3, b:3, r:5, q:9, k:100 }

function isHangingAfterMove(chessAfterMove, square, movedPiece) {
  // Is the moved piece on `square` attacked by opponent and inadequately defended?
  const color = movedPiece.color
  const moves = chessAfterMove.moves({ verbose: true })
  const attackers = moves.filter(m => m.to === square)
  if (attackers.length === 0) return null
  const victimVal = PIECE_VALUE[movedPiece.type] ?? 0
  for (const a of attackers) {
    const attackerVal = PIECE_VALUE[a.piece] ?? 0
    if (victimVal <= attackerVal) continue // equal/lower value capture is not "hanging 3+"
    // simulate capture and see if we can recapture favorably
    const c2 = new Chess(chessAfterMove.fen())
    try { c2.move({ from: a.from, to: a.to, promotion: a.promotion }) } catch { continue }
    const recaptures = c2.moves({ verbose: true }).filter(m => m.to === a.to)
    const canRecaptureOk = recaptures.some(r => (PIECE_VALUE[r.piece] ?? 0) <= attackerVal)
    if (!canRecaptureOk) return { attacker: a.san || (a.from+a.to), attackerVal, victimVal }
  }
  return null
}

function checkPlayerMoveSafety(ctx, beforeFen, moveUci, afterGame, moveObj, allowSacrifice) {
  if (allowSacrifice) return
  if (afterGame.isCheckmate()) return
  // Check destination piece (the piece that just moved)
  const destPiece = afterGame.get(moveObj.to)
  if (destPiece) {
    const hang = isHangingAfterMove(afterGame, moveObj.to, destPiece)
    if (hang && hang.victimVal >= 3) {
      err(ctx, `move ${moveObj.san} (${moveUci}) leaves ${destPiece.type.toUpperCase()} hanging on ${moveObj.to} (attacked by ${hang.attacker})`)
    }
  }
  // Also detect if a queen that was safe before is now hanging (discovered exposure)
  const before = new Chess(beforeFen)
  for (const sq of ['a8','b8','c8','d8','e8','f8','g8','h8','a7','b7','c7','d7','e7','f7','g7','h7','a6','b6','c6','d6','e6','f6','g6','h6','a5','b5','c5','d5','e5','f5','g5','h5','a4','b4','c4','d4','e4','f4','g4','h4','a3','b3','c3','d3','e3','f3','g3','h3','a2','b2','c2','d2','e2','f2','g2','h2','a1','b1','c1','d1','e1','f1','g1','h1']) {
    const p = afterGame.get(sq)
    if (!p || p.color !== moveObj.color || p.type !== 'q') continue
    if (sq === moveObj.to) continue
    const beforeP = before.get(sq)
    if (!beforeP || beforeP.type !== 'q' || beforeP.color !== moveObj.color) continue
    const beforeHang = isHangingAfterMove(before, sq, beforeP)
    const afterHang = isHangingAfterMove(afterGame, sq, p)
    if (!beforeHang && afterHang) {
      err(ctx, `move ${moveObj.san} (${moveUci}) exposes queen on ${sq} (attacked by ${afterHang.attacker})`)
    }
  }
}

function replayPuzzleMoves(ctx, fen, moves, also = [], opts = {}) {
  const g = new Chess(fen)
  const moveList = moves || []
  if (moveList.length === 0) { err(ctx, 'puzzle has no moves'); return { ok:false, endsMate:false } }
  for (let i = 0; i < moveList.length; i++) {
    const uci = moveList[i]
    const beforeFen = g.fen()
    const move = g.move({ from: uci.slice(0,2), to: uci.slice(2,4), promotion: uci[4] || undefined })
    if (!move) { err(ctx, `illegal move ${uci} at ply ${i} (${beforeFen})`); return { ok:false, endsMate:false } }
    const isPlayerMove = i % 2 === 0
    if (isPlayerMove && opts.checkHanging) checkPlayerMoveSafety(ctx, beforeFen, uci, g, move, opts.allowSacrifice)
  }
  const endsMate = g.isCheckmate()
  for (const alt of also) {
    const g2 = new Chess(fen)
    const base = moveList.slice(0, -1)
    let ok = true
    for (const uci of base) {
      const m = g2.move({ from: uci.slice(0,2), to: uci.slice(2,4), promotion: uci[4] || undefined })
      if (!m) { ok=false; break }
    }
    if (!ok) { err(ctx, `alternate line base invalid for ${alt}`); continue }
    const m = g2.move({ from: alt.slice(0,2), to: alt.slice(2,4), promotion: alt[4] || undefined })
    if (!m) { err(ctx, `alternate last move illegal: ${alt}`); continue }
  }
  return { ok:true, endsMate, finalFen: g.fen() }
}

function hasText(v) {
  if (v == null) return false
  if (typeof v === 'string') return v.trim().length > 0
  if (typeof v === 'object') return Object.values(v).some(x => typeof x === 'string' && x.trim().length > 0)
  return false
}

function auditLesson(lesson) {
  const ctx = `lesson:${lesson.id}`
  const title = `${lesson.title?.en || ''} ${lesson.title?.es || ''}`.toLowerCase()
  const cat = (lesson.category || '').toLowerCase()
  const isMateLesson = title.includes('mate') || title.includes('checkmate') || cat.includes('mate') || cat.includes('checkmate')
  const isBeginner = cat === 'basics' || lesson.id === 'hanging-pieces'

  if (!lesson.steps || lesson.steps.length < 2) {
    err(ctx, `has fewer than 2 interactive steps (${lesson.steps?.length ?? 0})`)
  }
  if (!hasText(lesson.title)) err(ctx, 'empty/placeholder title')
  if (!hasText(lesson.intro)) err(ctx, 'empty/placeholder intro')
  for (const lang of ['en','es']) {
    for (const field of ['title','intro']) {
      const v = lesson?.[field]?.[lang]
      if (typeof v === 'string' && /^(todo|tbd|lorem ipsum|placeholder)$/i.test(v.trim())) err(ctx, `placeholder ${field}.${lang}`)
    }
  }

  let hasMatePuzzleEnd = false
  let hasMatePractice = false
  for (const [i, step] of (lesson.steps || []).entries()) {
    const sctx = `${ctx}#step${i+1}`
    if (!hasText(step.text)) err(sctx, 'empty/placeholder coach text')
    for (const lang of ['en','es']) {
      const v = step?.text?.[lang]
      if (typeof v === 'string' && /^(todo|tbd|lorem ipsum|placeholder)$/i.test(v.trim())) err(sctx, `placeholder text.${lang}`)
    }
    if (!step.fen) { err(sctx, 'missing fen'); continue }
    try { new Chess(step.fen) } catch (e) { err(sctx, `invalid FEN: ${e.message}`); continue }

    if (step.kind === 'puzzle') {
      const res = replayPuzzleMoves(sctx, step.fen, step.moves, step.also, { checkHanging: isBeginner, allowSacrifice: !!step.allowSacrifice })
      if (res.ok && res.endsMate) hasMatePuzzleEnd = true
      // For beginner puzzle steps, also flag if any player's move hangs a 3+ piece regardless of "beginner" being only basics/hanging-pieces (runbook says "beginner lesson's correct move")
      if (isBeginner && res.ok) {
        // already checked
      }
    } else if (step.kind === 'practice') {
      if (step.goal === 'win' || step.goal === 'mate') hasMatePractice = true
    } else {
      err(sctx, `unknown step kind: ${step.kind}`)
    }
  }

  if (isMateLesson) {
    // runbook: "Any lesson whose title or category contains checkmate or mate does NOT end with game.isCheckmate() === true"
    // For practice-only mate lessons we can't prove via scripted line; require at least one puzzle mate end OR mark as error.
    // To satisfy strictly: require a scripted puzzle ending in checkmate.
    if (!hasMatePuzzleEnd) {
      err(ctx, 'checkmate/mate lesson does not contain a scripted line ending with isCheckmate() === true')
    }
  }
}

function auditEndgame(endgame) {
  const ctx = `endgame:${endgame.id}`
  const title = `${endgame.title?.en || ''} ${endgame.title?.es || ''}`.toLowerCase()
  const goal = (endgame.goal || '').toLowerCase()
  const isMate = goal === 'mate' || title.includes('mate') || title.includes('checkmate')
  if (!hasText(endgame.title)) err(ctx, 'empty title')
  if (!hasText(endgame.intro)) err(ctx, 'empty intro')
  const steps = [...(endgame.lesson || []), ...(endgame.levels || []).flatMap(l => l.steps || [])]
  if (!endgame.lesson || endgame.lesson.length < 1) err(ctx, 'missing lesson steps')
  let hasMatePuzzleEnd = false
  for (const [i, step] of steps.entries()) {
    const sctx = `${ctx}#${i+1}`
    if (!hasText(step.text)) err(sctx, 'empty/placeholder coach text')
    if (!step.fen) { err(sctx, 'missing fen'); continue }
    try { new Chess(step.fen) } catch (e) { err(sctx, `invalid FEN: ${e.message}`); continue }
    if (step.kind === 'puzzle') {
      const res = replayPuzzleMoves(sctx, step.fen, step.moves, step.also, { checkHanging: false })
      if (res.ok && res.endsMate) hasMatePuzzleEnd = true
    }
  }
  if (isMate && !hasMatePuzzleEnd) {
    const hasMatePractice = steps.some(st => st.kind === 'practice' && (st.goal === 'win' || st.goal === 'mate'))
    if (hasMatePractice) warn(ctx, 'mate/checkmate endgame has practice-mate goal but no scripted puzzle line ending in isCheckmate() === true')
    else err(ctx, 'mate/checkmate endgame does not contain a scripted puzzle line ending with isCheckmate() === true')
  }
}

function auditTrap(trap) {
  const ctx = `trap:${trap.id || trap.name || 'unknown'}`
  if (!trap.name || !String(trap.name).trim()) err(ctx, 'missing name')
  if (trap.description !== undefined && !String(trap.description).trim()) err(ctx, 'empty description')
  if (trap.why !== undefined && !String(trap.why).trim()) err(ctx, 'empty why')
  const hasPgn = typeof trap.pgn === 'string' && trap.pgn.trim().length > 0
  const hasMoves = Array.isArray(trap.moves) && trap.moves.length > 0
  if (!hasPgn && !hasMoves) { err(ctx, 'missing pgn/moves'); return }
  const g = new Chess()
  let replayed = 0
  if (hasPgn) {
    try {
      const cleaned = trap.pgn.replace(/\{[^}]*\}/g,' ').replace(/\([^)]*\)/g,' ').replace(/\d+\.(\.\.)?/g,' ').replace(/\?+|!+/g,'').replace(/(1-0|0-1|1\/2-1\/2|\*)/g,' ').trim()
      const sans = cleaned.split(/\s+/).filter(Boolean)
      for (const san of sans) {
        const m = g.move(san)
        if (!m) { err(ctx, `illegal PGN move ${san} at ${g.fen()}`); break }
        replayed++
      }
    } catch (e) { err(ctx, `PGN replay failed: ${e.message}`) }
  } else if (hasMoves) {
    for (const san of trap.moves) {
      try { const m = g.move(san); if(!m) { err(ctx, `illegal move ${san}`); break } replayed++ } catch(e) { err(ctx, `illegal move ${san}: ${e.message}`); break }
    }
  }
  if (replayed < 2) err(ctx, `too few replayed moves (${replayed})`)
  if ((trap.result || '').toLowerCase() === 'mate' && replayed > 0 && !g.isCheckmate()) {
    warn(ctx, `result is mate but final position is not checkmate (${g.fen()})`)
  }
}

function loadEndgames() {
  const unified = path.join(root, 'src/features/endgames/endgames.unified.json')
  if (fs.existsSync(unified)) {
    const raw = JSON.parse(fs.readFileSync(unified, 'utf8'))
    return raw.lessons || raw.endgames || raw
  }
  const jsonPath = path.join(root, 'public/data/endgames.json')
  if (fs.existsSync(jsonPath)) return JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  return extractExportArray(readText('src/features/endgames/endgamesData.ts'), 'ENDGAMES')
}

const lessons = extractExportArray(readText('src/features/lessons/lessonData.ts'), 'LESSONS')
const endgames = loadEndgames()
const traps = JSON.parse(readText('public/data/traps.json'))

console.log(`Auditing ${lessons.length} lessons, ${endgames.length} endgames, ${traps.length} traps...`)
for (const lesson of lessons) auditLesson(lesson)
for (const eg of endgames) auditEndgame(eg)
for (const trap of traps) auditTrap(trap)

console.log('')
console.log(`Errors: ${errors.length}`)
console.log(`Warnings: ${warnings.length}`)
for (const w of warnings) console.log(`WARN  ${w}`)
for (const e of errors) console.log(`ERROR ${e}`)

if (errors.length > 0) process.exit(1)
console.log('AUDIT OK')
