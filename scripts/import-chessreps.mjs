#!/usr/bin/env node
/**
 * Import local chessreps.json lines into opening-pack JSON format.
 * Uses existing local repo data only (no scraping).
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Chess } from 'chess.js'

const root = process.cwd()
const reps = JSON.parse(fs.readFileSync(path.join(root, 'public/data/chessreps.json'), 'utf8'))
const packsDir = path.join(root, 'public/opening-packs')
const catalogPath = path.join(root, 'public/data/opening-catalog.json')

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex') }

function parseLineTokens(line) {
  // chessreps lines can be arrays of tokens like ["1.","e4","e5","2",...]
  const tokens = Array.isArray(line) ? line : String(line).split(/\s+/)
  const sans = []
  for (const t of tokens) {
    if (!t) continue
    if (/^\d+\.*$/.test(t)) continue
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue
    sans.push(t)
  }
  return sans
}

function addLine(tree, sans, noteMap, startFen) {
  const g = startFen && startFen !== 'start' ? new Chess(startFen) : new Chess()
  let nodes = tree
  for (const san of sans) {
    const before = g.fen()
    let m
    try { m = g.move(san) } catch { m = null }
    if (!m) break
    const key = before
    let node = nodes.find(n => n.san === m.san)
    if (!node) {
      const note = noteMap[before] || noteMap[g.fen()] || null
      node = { san: m.san, ...(note ? { comment: { en: String(note).slice(0,180), es: String(note).slice(0,180) } } : {}), children: [] }
      nodes.push(node)
    }
    nodes = node.children
  }
}

function count(nodes) {
  let total=0,maxd=0
  function walk(ns,d){ for(const n of ns){ total++; maxd=Math.max(maxd,d); walk(n.children||[],d+1) } }
  walk(nodes,1); return {total,maxd}
}

function buildPack(rep) {
  const noteMap = rep.notes || {}
  const chapters = []
  const lines = rep.lines || []
  for (let i=0;i<lines.length;i++) {
    const sans = parseLineTokens(lines[i])
    if (!sans.length) continue
    const tree = []
    addLine(tree, sans, noteMap, 'start')
    const stats = count(tree)
    if (stats.total === 0) continue
    chapters.push({
      id: `ch-${i+1}`,
      title: rep.lineNames?.[i] || `${rep.name} Line ${i+1}`,
      default: i===0,
      startFen: 'start',
      tree,
      plan: { en: `${rep.name}: follow the main moves and reach a playable middlegame.`, es: `${rep.name}: sigue las jugadas principales y llega a un medio juego jugable.` }
    })
  }
  return {
    format: 'open-chess-opening-pack',
    id: `chessreps-${rep.slug}`,
    version: 1,
    name: rep.name,
    eco: '',
    color: rep.side === 'white' ? 'w' : 'b',
    summary: { en: rep.description || rep.name, es: rep.description || rep.name },
    ideas: [],
    guide: { goal:{en:'Learn the key moves and plans.',es:'Aprende las jugadas y planes clave.'}, plans:[], strengths:[], weaknesses:[] },
    source: { name: 'Chessreps (local repo data)', url: '', license: 'Local repo data' },
    updated: new Date().toISOString().slice(0,10),
    chapters,
    traps: []
  }
}

const catalog = JSON.parse(fs.readFileSync(catalogPath,'utf8'))
const existing = new Set(catalog.map(e=>e.file))
let added=0
for (const rep of reps) {
  const pack = buildPack(rep)
  if (!pack.chapters.length) continue
  const file = `${pack.id}.json`
  const out = path.join(packsDir, file)
  fs.writeFileSync(out, JSON.stringify(pack, null, 2) + '\n')
  const b = fs.readFileSync(out)
  const totalPositions = pack.chapters.reduce((s,ch)=>s+count(ch.tree).total,0)
  const entry = {
    id: pack.id, name: pack.name, family: pack.name, eco: pack.eco || 'A00', color: pack.color, version: pack.version,
    size: b.length, sha256: sha256(b), file, updated: pack.updated,
    summary: pack.summary,
    stats: { chapters: pack.chapters.length, positions: totalPositions, branches: 0, lines: pack.chapters.length, moves: totalPositions, trainable: Math.max(0,totalPositions-1), transpositions:0, opponentPositions:0, opponentLegal:0, opponentCovered:0, responseCoverage:0, practicalCoverage:0, traps:0 }
  }
  if (!existing.has(file)) { catalog.push(entry); added++; existing.add(file); }
  else {
    const idx = catalog.findIndex(e=>e.file===file)
    if (idx>=0) catalog[idx] = { ...catalog[idx], ...entry, version: (catalog[idx].version||1) + 1 }
  }
}
catalog.sort((a,b)=>(a.family||'').localeCompare(b.family||'') || (a.name||'').localeCompare(b.name||'') || a.color.localeCompare(b.color))
fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n')
console.log(`generated ${reps.length} reps, added ${added} catalog entries, total catalog ${catalog.length}`)
