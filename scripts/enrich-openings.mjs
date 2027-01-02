import fs from 'node:fs'
import path from 'node:path'
import { Chess } from 'chess.js'

const root = process.cwd()
const dir = path.join(root, 'public/opening-packs')
const files = fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort()

function pieceName(p) {
  return ({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'})[p]||'piece'
}

function reasonFor(move, before, after, san, openingName) {
  // move is chess.js move object
  const side = move.color === 'w' ? 'White' : 'Black'
  const sideEs = move.color === 'w' ? 'Las blancas' : 'Las negras'
  const isCapture = !!move.captured
  const isCheck = after.inCheck()
  const isMate = after.isCheckmate()
  const isCastle = san === 'O-O' || san === 'O-O-O'
  const isPromo = !!move.promotion
  const to = move.to
  const from = move.from
  const piece = pieceName(move.piece)
  const pieceEs = ({pawn:'peón',knight:'caballo',bishop:'alfil',rook:'torre',queen:'dama',king:'rey'})[move.piece]||'pieza'

  const center = ['d4','e4','d5','e5']
  const extCenter = ['c3','c4','c5','c6','d3','d6','e3','e6','f3','f4','f5','f6']
  const devSq = { w: {n:['f3','c3','e2','d2'], b:['c4','f4','b5','g5','e2','d3','e3'], k:[], q:[]}, b:{n:['f6','c6','e7','d7'], b:['c5','f5','b4','g4','e7','d6','e6']} }

  let en='', es=''
  if (isMate) { en = `${side} delivers checkmate.`; es = `${sideEs} dan jaque mate.` }
  else if (isCastle) {
    const long = san === 'O-O-O'
    en = `${side} castles ${long?'queenside':'kingside'}, bringing the king to safety and connecting the rooks.`
    es = `${sideEs} se enrocan ${long?'por el flanco de dama':'en corto'}, poniendo el rey a salvo y conectando las torres.`
  } else if (isPromo) {
    en = `${side} promotes the pawn, gaining a decisive new piece.`; es = `${sideEs} coronan el peón y obtienen una pieza decisiva.`
  } else if (isCapture) {
    const cap = pieceName(move.captured)
    const capEs = ({pawn:'peón',knight:'caballo',bishop:'alfil',rook:'torre',queen:'dama',king:'rey'})[move.captured]||'pieza'
    en = `${side} captures the ${cap} on ${to}${isCheck?', giving check':''}, changing the material balance and opening lines.`
    es = `${sideEs} capturan el ${capEs} en ${to}${isCheck?', dando jaque':''}, cambiando el balance material y abriendo líneas.`
  } else if (isCheck) {
    en = `${side} plays ${san}, giving check and forcing a response.`
    es = `${sideEs} juegan ${san}, dando jaque y forzando una respuesta.`
  } else if (move.piece === 'p' && center.includes(to)) {
    en = `${side} occupies the center with ${san}, claiming space and opening lines for development.`
    es = `${sideEs} ocupan el centro con ${san}, ganando espacio y abriendo líneas para el desarrollo.`
  } else if (move.piece === 'p' && extCenter.includes(to)) {
    en = `${side} plays ${san}, supporting the center and shaping the pawn structure.`
    es = `${sideEs} juegan ${san}, apoyando el centro y definiendo la estructura de peones.`
  } else if ((move.piece==='n'||move.piece==='b') && (from[1]==='1'||from[1]==='8')) {
    en = `${side} develops the ${piece} to ${to}, improving piece activity and preparing castling.`
    es = `${sideEs} desarrollan el ${pieceEs} a ${to}, mejorando la actividad y preparando el enroque.`
  } else if (move.piece === 'n' || move.piece === 'b') {
    en = `${side} places the ${piece} on ${to}, improving its activity and pressure.`
    es = `${sideEs} colocan el ${pieceEs} en ${to}, mejorando su actividad y presión.`
  } else if (move.piece === 'r') {
    en = `${side} activates the rook with ${san}, supporting open or important files.`
    es = `${sideEs} activan la torre con ${san}, apoyando columnas abiertas o importantes.`
  } else if (move.piece === 'q') {
    en = `${side} develops the queen to ${to}, connecting plans while keeping an eye on key squares.`
    es = `${sideEs} desarrollan la dama a ${to}, conectando planes y vigilando casillas clave.`
  } else if (move.piece === 'k') {
    en = `${side} moves the king to ${to}, improving king safety or preparing endgame activity.`
    es = `${sideEs} mueven el rey a ${to}, mejorando su seguridad o su actividad en el final.`
  } else {
    en = `${side} plays ${san}, improving the position and keeping the plan flexible.`
    es = `${sideEs} juegan ${san}, mejorando la posición y manteniendo el plan flexible.`
  }

  // small context hint
  if (!isMate && !isCheck && after.inCheck()===false) {
    // no-op
  }
  return { en, es }
}

function ensurePlan(pack, chapter) {
  if (chapter.plan && chapter.plan.en && chapter.plan.es) return false
  const name = chapter.title || pack.name || 'This line'
  const side = pack.color === 'white' ? 'White' : pack.color === 'black' ? 'Black' : 'Both sides'
  const sideEs = pack.color === 'white' ? 'Las blancas' : pack.color === 'black' ? 'Las negras' : 'Ambos bandos'
  const ideas = Array.isArray(pack.ideas) ? pack.ideas.filter(Boolean).slice(0,3) : []
  const ideaText = ideas.length ? ` Key ideas: ${ideas.join('; ')}.` : ''
  const ideaTextEs = ideas.length ? ` Ideas clave: ${ideas.join('; ')}.` : ''
  chapter.plan = {
    en: `${name}: ${side} aims to complete development, keep the king safe, and reach a playable middlegame with clear piece plans.${ideaText}`,
    es: `${name}: ${sideEs} buscan completar el desarrollo, mantener el rey seguro y llegar a un medio juego jugable con planes claros.${ideaTextEs}`,
  }
  return true
}

let filesChanged=0, nodesChanged=0, plansAdded=0, nodesTotal=0

for (const file of files) {
  const full = path.join(dir, file)
  const pack = JSON.parse(fs.readFileSync(full,'utf8'))
  let changed=false
  const chapters = pack.chapters || []
  for (const ch of chapters) {
    if (ensurePlan(pack, ch)) { plansAdded++; changed=true }
    const startFen = ch.startFen && ch.startFen !== 'start' ? ch.startFen : undefined
    function walk(nodes, g) {
      for (const node of nodes) {
        nodesTotal++
        const copy = new Chess(g.fen())
        let m=null
        try { m = copy.move(node.san) } catch { m=null }
        if (!m) { continue } // don't touch illegal; report already exists
        const after = copy
        if (!node.comment || !node.comment.en || !node.comment.es || String(node.comment.en).trim().length < 10) {
          node.comment = reasonFor(m, g, after, node.san, pack.name)
          nodesChanged++
          changed=true
        } else {
          // keep existing comment
        }
        if (Array.isArray(node.children) && node.children.length) walk(node.children, after)
      }
    }
    const g = startFen ? new Chess(startFen) : new Chess()
    if (Array.isArray(ch.tree)) walk(ch.tree, g)
  }
  if (changed) {
    fs.writeFileSync(full, JSON.stringify(pack))
    filesChanged++
  }
}

console.log(JSON.stringify({files:files.length, filesChanged, nodesTotal, nodesChanged, plansAdded}))
