#!/usr/bin/env node
/**
 * Offline opening-depth pipeline scaffold (Phase 2).
 *
 * Intended inputs (download locally, not committed):
 * - lichess-org/chess-openings TSV/Parquet (ECO spine)
 * - Lichess Elite / Open PGN dumps
 * - lichess_db_eval.jsonl.zst
 * - lichess_db_puzzle.csv.zst
 *
 * This scaffold currently:
 * - loads existing opening packs
 * - validates move legality with chess.js
 * - can emit pretty-printed deterministic JSON
 * - refreshes opening-catalog hashes/sizes
 *
 * Full dataset ingestion/expansion is TODO (needs local datasets).
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Chess } from 'chess.js'

const root = process.cwd()
const packsDir = path.join(root, 'public/opening-packs')
const catalogPath = path.join(root, 'public/data/opening-catalog.json')

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex') }

function validateTree(nodes, fen, errors, ctx) {
  const g = new Chess(fen)
  for (const node of nodes || []) {
    const copy = new Chess(g.fen())
    const m = copy.move(node.san, { sloppy: true })
    if (!m) { errors.push(`${ctx}: illegal ${node.san} at ${g.fen()}`); continue }
    if (node.children?.length) validateTree(node.children, copy.fen(), errors, ctx)
  }
}

const files = fs.readdirSync(packsDir).filter(f => f.endsWith('.json')).sort()
const errors = []
for (const file of files) {
  const full = path.join(packsDir, file)
  const pack = JSON.parse(fs.readFileSync(full, 'utf8'))
  for (const ch of pack.chapters || []) {
    const startFen = ch.startFen && ch.startFen !== 'start' ? ch.startFen : undefined
    validateTree(ch.tree || [], startFen || new Chess().fen(), errors, `${file}:${ch.id}`)
  }
  fs.writeFileSync(full, JSON.stringify(pack, null, 2) + '\n')
}
if (errors.length) {
  console.error('Errors:\n' + errors.join('\n'))
  process.exit(1)
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
for (const e of catalog) {
  const p = path.join(packsDir, e.file)
  if (!fs.existsSync(p)) continue
  const b = fs.readFileSync(p)
  e.size = b.length
  e.sha256 = sha256(b)
}
fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n')
console.log(`validated ${files.length} packs; refreshed catalog hashes`)
