// Content validator (T-003): checks the bundled content files and reports counts of
// legal vs flagged entries. Run with `node scripts/content-validator.mjs`.
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/** Structural checks per file kind. Each returns the list of problems for one entry. */
function catalogEntryErrors(entry) {
  const errs = []
  if (typeof entry !== 'object' || entry === null) return ['entry is not an object']
  if (typeof entry.id !== 'string') errs.push('id')
  if (typeof entry.name !== 'string') errs.push('name')
  if (typeof entry.file !== 'string') errs.push('file')
  return errs
}

function packEntryErrors(entry) {
  const errs = []
  if (typeof entry !== 'object' || entry === null) return ['entry is not an object']
  if (typeof entry.id !== 'string') errs.push('id')
  if (typeof entry.name !== 'string') errs.push('name')
  if (typeof entry.eco !== 'string') errs.push('eco')
  return errs
}

function openingsErrors(data) {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return ['not an object of positions']
  return []
}

function puzzleItemErrors(item) {
  const errs = []
  if (!Array.isArray(item)) return ['item is not an array']
  if (item.length < 5) return [`item has ${item.length} fields, expected at least 5`]
  if (typeof item[0] !== 'string') errs.push('id')
  if (typeof item[1] !== 'string') errs.push('fen')
  if (typeof item[2] !== 'string') errs.push('moves')
  if (typeof item[3] !== 'number') errs.push('n')
  if (typeof item[4] !== 'string') errs.push('text')
  return errs
}

/** Validate one JSON file and return { ok, total, legal, flagged, errors }. */
export function validateFile(path) {
  let raw
  try {
    raw = readFileSync(path, 'utf8')
  } catch {
    return { ok: false, total: 0, legal: 0, flagged: 0, errors: [`unreadable: ${path}`] }
  }
  let data
  try {
    data = JSON.parse(raw)
  } catch (e) {
    return { ok: false, total: 0, legal: 0, flagged: 0, errors: [`invalid JSON: ${e.message}`] }
  }
  const base = path.split('/').pop()
  const errors = []
  let total = 0
  let legal = 0
  if (base === 'opening-catalog.json') {
    if (!Array.isArray(data)) {
      return { ok: false, total: 0, legal: 0, flagged: 0, errors: ['opening-catalog.json is not an array'] }
    }
    total = data.length
    data.forEach((entry, i) => {
      const errs = catalogEntryErrors(entry)
      if (errs.length > 0) errors.push(`entry ${i}: ${errs.join(', ')}`)
      else legal++
    })
  } else if (base === 'openings.json') {
    const errs = openingsErrors(data)
    if (errs.length > 0) {
      total = 0
      errors.push(errs[0])
    } else {
      total = Object.keys(data).length
      legal = total
    }
  } else if (/^r\d+\.json$/.test(base) && /\/puzzles\//.test(path)) {
    if (!Array.isArray(data)) {
      return { ok: false, total: 0, legal: 0, flagged: 0, errors: [`${base} is not an array`] }
    }
    total = data.length
    data.forEach((item, i) => {
      const errs = puzzleItemErrors(item)
      if (errs.length > 0) errors.push(`item ${i}: ${errs.join(', ')}`)
      else legal++
    })
  } else if (base.endsWith('.json') && /\/opening-packs\//.test(path)) {
    total = 1
    const errs = packEntryErrors(data)
    if (errs.length > 0) errors.push(errs.join(', '))
    else legal++
  } else {
    total = 1
    legal = 1
  }
  const flagged = total - legal
  return { ok: flagged === 0 && errors.length === 0, total, legal, flagged, errors }
}

/** Collect the content sets and aggregate legal/flagged counts. */
export function collectReport() {
  const sets = []
  const addSet = (name, files) => {
    let total = 0
    let legal = 0
    let flagged = 0
    for (const f of files) {
      const r = validateFile(f)
      total += r.total
      legal += r.legal
      flagged += r.flagged
    }
    sets.push({ name, total, legal, flagged })
  }
  addSet('opening-catalog entries', [resolve('public/data/opening-catalog.json')])
  const packFiles = readdirSync('public/opening-packs').filter((f) => f.endsWith('.json')).map((f) => join('public/opening-packs', f))
  addSet('opening packs', packFiles)
  const puzzleFiles = readdirSync('public/data/puzzles').filter((f) => /^r\d+\.json$/.test(f)).map((f) => join('public/data/puzzles', f))
  addSet('puzzles', puzzleFiles)
  addSet('openings.json (positions)', [resolve('public/data/openings.json')])
  return { sets, total: sets.reduce((s, x) => s + x.total, 0), legal: sets.reduce((s, x) => s + x.legal, 0), flagged: sets.reduce((s, x) => s + x.flagged, 0) }
}

// CLI: node scripts/content-validator.mjs
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const report = collectReport()
  for (const s of report.sets) {
    console.log(`${s.name}: total=${s.total} legal=${s.legal} flagged=${s.flagged}`)
  }
  console.log(`TOTAL: total=${report.total} legal=${report.legal} flagged=${report.flagged}`)
}
