#!/usr/bin/env node
/**
 * Enrich opening packs using lichess-org/chess-openings TSVs (CC0/public data).
 * - Adds canonical ECO line variations as extra children where they extend existing trees.
 * - Adds ecoName to catalog entries when missing.
 * - Keeps moves legal (chess.js validation).
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Chess } from 'chess.js'

const root = process.cwd()
const packsDir = path.join(root, 'public/opening-packs')
const catalogPath = path.join(root, 'public/data/opening-catalog.json')
const dataDir = path.join(root, 'scripts/data')

function sha256(buf){return crypto.createHash('sha256').update(buf).digest('hex')}
function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function parsePgnMoves(pgn){
  return pgn.replace(/\{[^}]*\}/g,' ').replace(/\d+\.(\.\.)?/g,' ').replace(/(1-0|0-1|1\/2-1\/2|\*)/g,' ').trim().split(/\s+/).filter(Boolean)
}

function loadTsv(){
  const rows=[]
  for(const f of ['a.tsv','b.tsv','c.tsv','d.tsv','e.tsv']){
    const p=path.join(dataDir,f)
    if(!fs.existsSync(p)) continue
    const lines=fs.readFileSync(p,'utf8').trim().split(/\n/)
    for(let i=1;i<lines.length;i++){
      const [eco,name,pgn]=lines[i].split('\t')
      if(!eco||!name||!pgn) continue
      rows.push({eco:eco.trim(), name:name.trim(), pgn:pgn.trim(), moves:parsePgnMoves(pgn)})
    }
  }
  return rows
}

function addLine(tree, sans, comment){
  const g=new Chess()
  let nodes=tree
  for(let i=0;i<sans.length;i++){
    const san=sans[i]
    let m; try{ m=g.move(san) }catch{ m=null }
    if(!m) break
    let node=nodes.find(n=>n.san===m.san)
    if(!node){
      node={san:m.san, children:[]}
      if(i===sans.length-1 && comment) node.comment={en:comment, es:comment}
      nodes.push(node)
    }
    nodes=node.children
  }
}

function count(nodes){let total=0,maxd=0; function walk(ns,d){for(const n of ns){total++; maxd=Math.max(maxd,d); walk(n.children||[],d+1)}} walk(nodes,1); return {total,maxd}}

const rows=loadTsv()
console.log(`loaded ${rows.length} ECO rows`)
const catalog=JSON.parse(fs.readFileSync(catalogPath,'utf8'))

let enriched=0
for(const entry of catalog){
  const p=path.join(packsDir, entry.file)
  if(!fs.existsSync(p)) continue
  const pack=JSON.parse(fs.readFileSync(p,'utf8'))
  const en=norm(entry.name); const ef=norm(entry.family||'')
  const ecoPrefix=(entry.eco||'').toUpperCase().slice(0,2)

  // find matching eco rows
  const matches = rows.filter(r=>{
    const rn=norm(r.name)
    if(r.eco.toUpperCase()=== (entry.eco||'').toUpperCase()) return true
    if(en && (rn===en || rn.startsWith(en+':') || rn.startsWith(en+' '))) return true
    if(ef && ef!==en && (rn===ef || rn.startsWith(ef+':') || rn.startsWith(ef+' '))) return true
    // some special cases
    if(en.includes('queen gambit') && rn.includes('queen gambit')) return r.name.toLowerCase().includes('declined') === en.includes('declined')
    return false
  }).slice(0,30)

  if(matches.length===0) continue

  // set ecoName
  const main = matches.find(r=>norm(r.name)===en) || matches.find(r=>r.eco.toUpperCase()===(entry.eco||'').toUpperCase()) || matches[0]
  if(main && !entry.ecoName) entry.ecoName = main.name

  // add lines
  if(!pack.chapters?.[0]) continue
  const before=count(pack.chapters[0].tree).total
  for(const r of matches){
    if(r.moves.length < 2) continue
    addLine(pack.chapters[0].tree, r.moves, `${r.eco} ${r.name}`)
  }
  const after=count(pack.chapters[0].tree)
  if(after.total>before || entry.ecoName){
    pack.version=(pack.version||1)+1
    pack.updated='2026-12-28'
    if(main && !pack.ecoName) pack.ecoName = main.name
    fs.writeFileSync(p, JSON.stringify(pack,null,2)+'\n')
    const b=fs.readFileSync(p)
    entry.size=b.length; entry.sha256=sha256(b); entry.version=pack.version; entry.updated=pack.updated
    entry.stats = { ...(entry.stats||{}), positions:after.total, moves:after.total, trainable:Math.max(0,after.total-1) }
    if(after.total>before) { enriched++; console.log(`enriched ${entry.file}: ${before} -> ${after.total} nodes (+${matches.length} eco lines considered)`) }
  }
}

catalog.sort((a,b)=>(a.family||'').localeCompare(b.family||'') || (a.name||'').localeCompare(b.name||'') || a.color.localeCompare(b.color))
fs.writeFileSync(catalogPath, JSON.stringify(catalog,null,2)+'\n')
console.log(`enriched ${enriched} packs`)
