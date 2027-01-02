#!/usr/bin/env node
/**
 * Build a small Polyglot .bin book from local opening packs.
 * This gives offline book move lookup (Phase 2). Not a substitute for a large
 * master book, but real Polyglot format and runtime-readable.
 */
import fs from 'node:fs'
import path from 'node:path'
import { Chess } from 'chess.js'

const root = process.cwd()
const packsDir = path.join(root, 'public/opening-packs')
const outDir = path.join(root, 'public/data/books')
fs.mkdirSync(outDir, { recursive: true })

// --- Polyglot random table (781 values) copied from src/chess/polyglotRandom.ts
const RANDOM = JSON.parse(fs.readFileSync(path.join(root,'scripts/polyglot-random.json'),'utf8')).map(BigInt)

const PIECE_INDEX = { p:0,n:1,b:2,r:3,q:4,k:5 }
const FILE_TO_IDX = {a:0,b:1,c:2,d:3,e:4,f:5,g:6,h:7}
const FILES = ['a','b','c','d','e','f','g','h']

function fenBoard(fen){
  const placement = fen.trim().split(/\s+/)[0]
  const rows = placement.split('/')
  const board = Array.from({length:8},()=>Array(8).fill(null))
  for(let fenRank=0; fenRank<8; fenRank++){
    const rank=7-fenRank; let file=0
    for(const ch of rows[fenRank]||''){
      if(/[1-8]/.test(ch)){ file+=Number(ch); continue }
      if(file<8) board[rank][file]=ch
      file++
    }
  }
  return board
}
function pieceRandom(piece,file,rank){
  const isWhite = piece===piece.toUpperCase()
  const kind = PIECE_INDEX[piece.toLowerCase()]
  const offset = 64*(2*kind + (isWhite?1:0)) + 8*rank + file
  return RANDOM[offset]
}
function hasLegalEpCapture(fen){
  const parts=fen.trim().split(/\s+/)
  const turn=parts[1]||'w'; const ep=parts[3]||'-'
  if(ep==='-'||ep.length!==2) return false
  const file=FILE_TO_IDX[ep[0]]; const rank=Number(ep[1])-1
  if(file===undefined||Number.isNaN(rank)) return false
  const board=fenBoard(fen)
  if(turn==='w'){
    if(rank!==5) return false
    const fromRank=4; const left=file>0?board[fromRank][file-1]:null; const right=file<7?board[fromRank][file+1]:null
    return left==='P'||right==='P'
  } else {
    if(rank!==2) return false
    const fromRank=3; const left=file>0?board[fromRank][file-1]:null; const right=file<7?board[fromRank][file+1]:null
    return left==='p'||right==='p'
  }
}
function polyglotHash(fen){
  const parts=fen.trim().split(/\s+/)
  const turn=parts[1]||'w'; const castling=parts[2]||'-'; const ep=parts[3]||'-'
  const board=fenBoard(fen)
  let h=0n
  for(let rank=0;rank<8;rank++) for(let file=0;file<8;file++){ const p=board[rank][file]; if(p) h^=pieceRandom(p,file,rank) }
  if(castling.includes('K')) h^=RANDOM[768]
  if(castling.includes('Q')) h^=RANDOM[769]
  if(castling.includes('k')) h^=RANDOM[770]
  if(castling.includes('q')) h^=RANDOM[771]
  if(ep!=='-' && hasLegalEpCapture(fen)){ const file=FILE_TO_IDX[ep[0]]; if(file!==undefined) h^=RANDOM[772+file] }
  if(turn==='w') h^=RANDOM[780]
  return h
}
function encodeMove(from,to,promotion){
  const fromFile=FILES.indexOf(from[0]); const fromRank=Number(from[1])-1
  const toFile=FILES.indexOf(to[0]); const toRank=Number(to[1])-1
  const promo = promotion ? ({n:1,b:2,r:3,q:4}[promotion.toLowerCase()] ?? 0) : 0
  return toFile | (toRank<<3) | (fromFile<<6) | (fromRank<<9) | (promo<<12)
}

// collect entries: key -> move -> weight
const map = new Map()
function add(key, move, weight=1){
  let m = map.get(key)
  if(!m){ m=new Map(); map.set(key,m) }
  m.set(move, (m.get(move)||0) + weight)
}

function walk(nodes, fen){
  const g = new Chess(fen)
  for(const node of nodes||[]){
    const copy = new Chess(g.fen())
    let m; try{ m=copy.move(node.san) }catch{ m=null }
    if(!m) continue
    const key = polyglotHash(g.fen())
    const move = encodeMove(m.from, m.to, m.promotion)
    // weight: prefer default/mainline nodes slightly; give some base
    add(key, move, 10)
    if(node.children?.length) walk(node.children, copy.fen())
  }
}

const files = fs.readdirSync(packsDir).filter(f=>f.endsWith('.json')).sort()
for(const file of files){
  const pack = JSON.parse(fs.readFileSync(path.join(packsDir,file),'utf8'))
  for(const ch of pack.chapters||[]){
    const start = ch.startFen && ch.startFen!=='start' ? ch.startFen : undefined
    walk(ch.tree||[], start || new Chess().fen())
  }
}

const entries = []
for(const [key, moves] of map.entries()){
  for(const [move, weight] of moves.entries()){
    entries.push({key, move, weight: Math.min(65535, weight), learn:0})
  }
}
entries.sort((a,b)=> (a.key < b.key ? -1 : a.key > b.key ? 1 : a.move - b.move))

const buf = Buffer.alloc(entries.length * 16)
for(let i=0;i<entries.length;i++){
  const e=entries[i]; const o=i*16
  // key uint64 big endian
  const hi = Number((e.key >> 32n) & 0xffffffffn)
  const lo = Number(e.key & 0xffffffffn)
  buf.writeUInt32BE(hi, o)
  buf.writeUInt32BE(lo, o+4)
  buf.writeUInt16BE(e.move, o+8)
  buf.writeUInt16BE(e.weight, o+10)
  buf.writeUInt32BE(e.learn, o+12)
}
const outPath = path.join(outDir, 'hanbit.bin')
fs.writeFileSync(outPath, buf)
const manifest = { format:'hanbit-polyglot-books', books:[{ id:'hanbit', name:'Hanbit Opening Book', file:'data/books/hanbit.bin', entries: entries.length, size: buf.length, generated: new Date().toISOString().slice(0,10) }] }
fs.writeFileSync(path.join(outDir,'manifest.json'), JSON.stringify(manifest,null,2)+'\n')
console.log(`wrote ${outPath} (${entries.length} entries, ${buf.length} bytes)`)
