#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Chess } from 'chess.js'

const root = process.cwd()
const reps = JSON.parse(fs.readFileSync(path.join(root, 'public/data/chessreps.json'), 'utf8'))
const packsDir = path.join(root, 'public/opening-packs')
const catalogPath = path.join(root, 'public/data/opening-catalog.json')
const catalog = JSON.parse(fs.readFileSync(catalogPath,'utf8'))

function sha256(buf){return crypto.createHash('sha256').update(buf).digest('hex')}
function parseLineTokens(line){const tokens=Array.isArray(line)?line:String(line).split(/\s+/); const sans=[]; for(const t of tokens){if(!t) continue; if(/^\d+\.*$/.test(t)) continue; if(/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue; sans.push(t)} return sans}

function addLine(tree, sans, noteMap, startFen){
  const g = startFen && startFen!=='start' ? new Chess(startFen) : new Chess()
  let nodes = tree
  for(const san of sans){
    const before = g.fen()
    let m; try{ m=g.move(san) }catch{ m=null }
    if(!m) break
    let node = nodes.find(n=>n.san===m.san)
    if(!node){
      const note = noteMap[before] || null
      node = { san:m.san, ...(note?{comment:{en:String(note).slice(0,180), es:String(note).slice(0,180)}}:{}), children:[] }
      nodes.push(node)
    }
    nodes = node.children
  }
}
function count(nodes){let total=0,maxd=0; function walk(ns,d){for(const n of ns){total++; maxd=Math.max(maxd,d); walk(n.children||[],d+1)}} walk(nodes,1); return {total,maxd}}
function packDepth(pack){let maxd=0,total=0; for(const ch of pack.chapters||[]){const s=count(ch.tree||[]); total+=s.total; maxd=Math.max(maxd,s.maxd)} return {total,maxd}}

function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function findMatchingEntries(rep){
  const n=norm(rep.name); const slug=norm(rep.slug)
  return catalog.filter(e=>{
    const en=norm(e.name); const ef=norm(e.family); const eid=norm(e.id)
    if (eid.includes(slug) || slug.includes(eid)) return true
    if (en===n || ef===n) return true
    if (n && (en.includes(n) || n.includes(en))) return true
    return false
  })
}

let merged=0, skipped=0
for(const rep of reps){
  const matches = findMatchingEntries(rep)
  if(matches.length===0){ skipped++; continue }
  const noteMap = rep.notes || {}
  for(const entry of matches){
    const p = path.join(packsDir, entry.file)
    if(!fs.existsSync(p)) continue
    const pack = JSON.parse(fs.readFileSync(p,'utf8'))
    const before = packDepth(pack)
    // add each chessreps line as merged tree into first chapter or new chapters
    for(let i=0;i<(rep.lines||[]).length;i++){
      const sans=parseLineTokens(rep.lines[i])
      if(sans.length<4) continue
      // add to chapter 0 tree (merge)
      if(!pack.chapters?.[0]) continue
      addLine(pack.chapters[0].tree, sans, noteMap, pack.chapters[0].startFen || 'start')
    }
    const after = packDepth(pack)
    if(after.total > before.total){
      pack.version = (pack.version||1) + 1
      pack.updated = new Date().toISOString().slice(0,10)
      fs.writeFileSync(p, JSON.stringify(pack,null,2)+'\n')
      const b=fs.readFileSync(p)
      entry.size=b.length; entry.sha256=sha256(b); entry.version=pack.version; entry.updated=pack.updated
      entry.stats = { ...(entry.stats||{}), positions: after.total, moves: after.total, lines: Math.max(entry.stats?.lines||0, (rep.lines||[]).length) }
      merged++
      console.log(`merged ${rep.slug} -> ${entry.file} (${before.total} -> ${after.total} nodes, maxDepth ${before.maxd}->${after.maxd})`)
    }
  }
}
catalog.sort((a,b)=>(a.family||'').localeCompare(b.family||'') || (a.name||'').localeCompare(b.name||'') || a.color.localeCompare(b.color))
fs.writeFileSync(catalogPath, JSON.stringify(catalog,null,2)+'\n')
console.log(`merged packs: ${merged}, reps with no match: ${skipped}`)
