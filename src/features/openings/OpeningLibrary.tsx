import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { ArrowLeft, Download, Plus, BookOpen, MagnifyingGlass, Brain } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { ErrorNotice, Segmented, SkeletonRows, toast } from '../../ui/kit'
import { installedPacks, markPackInstalled } from '../../db/openingPacks'
import { db } from '../../db/db'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Lang } from '../../settings'
import { StudyTags, TaxonomySelector, type IntentRating, type SkillBand } from '../catalog/StudyTaxonomy'
import { addLine } from './repertoire'
import { loadTraps, trapsForOpening } from '../traps/trapsData'
import {
  clearCatalogCache,
  loadCatalog,
  loadPack,
  localized,
  packLines,
  packToPgn,
  PackError,
  type PackColor,
  type PackEntry,
  type OpeningPack,
  type PackErrorKind,
} from './packCatalog'

type ColorFilter = 'all' | PackColor

function intentOf(score?: number): IntentRating {
  return score === 1 || score === 2 || score === 3 || score === 4 || score === 5 ? score : 3
}

function skillOf(rating?: number): SkillBand {
  return !rating || rating <= 1600 ? 'foundation' : rating <= 2000 ? 'club' : 'sharp'
}

export default function OpeningLibrary({ onShow, initialColor = 'all' }: { onShow: (sans: string[], color: PackColor, packId: string) => void; initialColor?: ColorFilter }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const lang = (i18n.resolvedLanguage ?? 'en') as Lang
  const [entries, setEntries] = useState<PackEntry[] | null>(null)
  const [error, setError] = useState<PackErrorKind | null>(null)
  const [query, setQuery] = useState('')
  const [color, setColor] = useState<ColorFilter>(initialColor)
  useEffect(() => { setColor(initialColor) }, [initialColor])
  const [rating, setRating] = useState<'all' | number>('all')
  const [intent, setIntent] = useState<'all' | IntentRating>('all')
  const [skill, setSkill] = useState<'all' | SkillBand>('all')
  const [onlyInstalled, setOnlyInstalled] = useState(false)
  const [installed, setInstalled] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<{ entry: PackEntry; pack: OpeningPack } | null>(null)
  const [busy, setBusy] = useState(false)
  const dueOpenings = useLiveQuery(async () => {
    const now = Date.now()
    const rows = await db.srs.where('kind').equals('opening').toArray()
    const set = new Set<string>()
    for (const r of rows) {
      if (r.deleted || r.due > now) continue
      const id = r.openingId ?? r.refId.split(':')[0]
      if (id) set.add(id)
    }
    return set
  }, []) ?? new Set<string>()

  const refresh = () => {
    setError(null)
    setEntries(null)
    clearCatalogCache()
    void loadCatalog().then(setEntries).catch((e: unknown) => setError(e instanceof PackError ? e.kind : 'format'))
  }
  useEffect(() => {
    void loadCatalog().then(setEntries).catch((e: unknown) => setError(e instanceof PackError ? e.kind : 'format'))
    void installedPacks().then((rows) => setInstalled(new Set(rows.map(r => r.id)))).catch(() => {})
  }, [])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return (entries ?? []).filter((e) => {
      if (color !== 'all' && e.color !== color) return false
      if (rating !== 'all' && e.rating !== rating) return false
      if (intent !== 'all' && intentOf(e.riskScore) !== intent) return false
      if (skill !== 'all' && skillOf(e.rating) !== skill) return false
      if (onlyInstalled && !installed.has(e.id)) return false
      if (!needle) return true
      return [e.name, e.family, e.eco, localized(e.summary, lang)].some((v) => v.toLowerCase().includes(needle))
    })
  }, [entries, query, color, rating, intent, skill, lang, onlyInstalled, installed])

  const groups = useMemo(() => {
    const map = new Map<string, { key: string; family: string; eco: string; color: PackColor; summary: PackEntry['summary']; entries: PackEntry[] }>()
    for (const e of filtered) {
      const key = `${e.family || e.name}__${e.color}`
      const g = map.get(key) ?? { key, family: e.family || e.name, eco: e.eco, color: e.color, summary: e.summary, entries: [] }
      g.entries.push(e)
      map.set(key, g)
    }
    return [...map.values()]
      .map((g) => ({ ...g, entries: [...g.entries].sort((a, b) => (a.rating ?? 0) - (b.rating ?? 0) || a.name.localeCompare(b.name)) }))
      .sort((a, b) => (a.eco[0] || '').localeCompare(b.eco[0] || '') || a.family.localeCompare(b.family) || a.color.localeCompare(b.color))
  }, [filtered])

  const open = async (entry: PackEntry, install: boolean) => {
    if (busy) return
    setBusy(true)
    try {
      const pack = await loadPack(entry)
      if (install) { await markPackInstalled(entry.id, entry.version); setInstalled(prev => new Set([...prev, entry.id])) }
      setSelected({ entry, pack })
    } catch (e) {
      toast(t(`openingLib.downloadError.${e instanceof PackError ? e.kind : 'format'}`), 'error')
    } finally {
      setBusy(false)
    }
  }


  const addPack = async () => {
    if (!selected || busy) return
    setBusy(true)
    try {
      const lines = packLines(selected.pack, lang)
      let added = 0
      for (const line of lines) added += await addLine(line.sans, selected.entry.color)
      toast(t('openingLib.added', { count: added }), 'success')
      await markPackInstalled(selected.entry.id, selected.entry.version); setInstalled(prev => new Set([...prev, selected.entry.id]))
      navigate(`/openings/trainer/${selected.entry.color}`)
    } catch {
      toast(t('common.error'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const savePgn = () => {
    if (!selected) return
    const text = packToPgn(selected.entry, selected.pack, lang)
    const url = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${selected.entry.id}.pgn`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (error) return <ErrorNotice className="p-4" text={t(`openingLib.downloadError.${error}`)} onRetry={refresh} />
  if (!entries) return <div className="p-3"><SkeletonRows count={5} /></div>

  if (selected) {
    return (
      <PackDetail
        selected={selected}
        lang={lang}
        busy={busy}
        onBack={() => setSelected(null)}
        onStudy={(sans) => onShow(sans, selected.entry.color, selected.entry.id)}
        onAdd={() => void addPack()}
        onPgn={savePgn}
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-line p-3">
        <h2 className="text-lg font-extrabold">{t('openingLib.title')}</h2>
        <p className="mt-1 text-sm text-fg-3">{t('openingLib.intro')}</p>
        <label className="mt-3 flex items-center gap-2 rounded-ui bg-panel-2 px-3">
          <MagnifyingGlass size={18} weight="bold" className="shrink-0 text-fg-3" />
          <span className="sr-only">{t('openings.searchLabel')}</span>
          <input className="min-h-10 min-w-0 flex-1 bg-transparent text-ui outline-none" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <Segmented
          className="mt-2"
          label={t('openingLib.importColor')}
          value={color}
          onChange={setColor}
          options={[
            { value: 'all', label: t('openingLib.allLevels') },
            { value: 'w', label: t('common.white') },
            { value: 'b', label: t('common.black') },
          ]}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button className={`btn btn-sm !min-h-8 !px-2.5 text-xs ${onlyInstalled ? 'btn-primary' : ''}`} onClick={() => setOnlyInstalled(v=>!v)}>
            {t('openingLib.installed', 'Installed')}
          </button>
        </div>
        <select className="field mt-2 min-h-9 text-ui" value={rating} onChange={(e) => setRating(e.target.value === 'all' ? 'all' : Number(e.target.value))} aria-label={t('openingLib.allLevels')}>
          <option value="all">{t('openingLib.allLevels')}</option>
          {[1400, 1600, 1800, 2000, 2200].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <div className="mt-2 grid gap-2">
          <TaxonomySelector
            label="Intent"
            value={intent}
            onChange={setIntent}
            options={[
              { value: 'all', label: 'Any intent' },
              { value: 1, label: '1 · Safe' },
              { value: 2, label: '2' },
              { value: 3, label: '3 · Balanced' },
              { value: 4, label: '4' },
              { value: 5, label: '5 · Aggressive' },
            ]}
          />
          <TaxonomySelector
            label="Skill band"
            value={skill}
            onChange={setSkill}
            options={[
              { value: 'all', label: 'Any level' },
              { value: 'foundation', label: 'Foundation' },
              { value: 'club', label: 'Club' },
              { value: 'sharp', label: 'Sharp' },
            ]}
          />
        </div>
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
        {groups.map((g, idx) => {
          const base = g.entries.find((e) => !e.rating) ?? g.entries[0]
          const prev = groups[idx - 1]
          const prevStyle = prev ? (prev.entries[0].style ?? 'balanced') : null
          const style = g.entries[0].style ?? 'balanced'
          const showStyle = idx === 0 || prevStyle !== style
          const risk = g.entries[0].riskScore ?? 2
          const riskLabel = ['','Safe & Solid','Balanced / Classical','Positional','Sharp / Tactical','Aggressive / Gambit'][risk] ?? 'Balanced'
          return (
            <li key={g.key} className="p-3">
              {showStyle && <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-fg-3">{style}</div>}
              <div className="flex items-start gap-2">
                <PieceIcon piece="k" color={g.color} size={22} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{g.family}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${g.color==='w' ? 'bg-raise text-fg' : 'bg-fg text-bg'}`}>{t('common.' + (g.color === 'w' ? 'white' : 'black'))}</span>
                    <span className="inline-flex rounded-full border border-line px-2 py-0.5 text-fg-2" title={`Risk ${risk}/5`}>{riskLabel}</span>
                    {g.entries[0].beginnerFit && <span className="inline-flex rounded-full bg-accent/15 px-2 py-0.5 font-semibold text-accent-mark">{t('openings.beginnerFit','Great for beginners')}</span>}
                    {g.entries.some(e => dueOpenings.has(e.id)) && <span className="inline-flex rounded-full bg-danger/15 px-2 py-0.5 font-semibold text-danger">{t('openings.leak','Leak')}</span>}
                  </div>
                  <StudyTags
                    className="mt-1.5"
                    domain="opening"
                    side={g.color === 'w' ? 'white' : 'black'}
                    intent={intentOf(g.entries[0].riskScore)}
                    skill={skillOf(g.entries[0].rating)}
                    state={g.entries.some((entry) => dueOpenings.has(entry.id)) ? 'due' : 'new'}
                  />
                  <div className="mt-1 text-xs text-fg-3">
                    {g.entries.length > 1 ? `${g.entries.length} levels` : t('openingLib.linesCount', { count: base.stats.lines })}
                  </div>
                  <p className="mt-1 text-sm text-fg-2 line-clamp-2">{localized(g.summary, lang)}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn min-h-9 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${base.id}`)}>
                  <BookOpen size={16} weight="bold" /> {t('lessons.lesson', 'Learn')}
                </button>
                <button className="btn min-h-9 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${base.id}?mode=practice`)}>
                  {t('lessons.practice', 'Practice')}
                </button>
                <button className="btn min-h-9 px-3 text-ui" disabled={busy} onClick={() => void open(base, false)}>
                  {t('openingLib.study', 'Details')}
                </button>
              </div>
              {g.entries.length > 1 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {g.entries.map((e) => (
                    <button key={e.id} className="btn btn-sm text-xs" onClick={() => navigate(`/openings/lesson/${e.id}`)}>
                      {e.rating ? `${e.rating}` : t('openingLib.allLevels', 'All')}
                    </button>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="border-t border-line p-3 text-xs text-fg-3">{t('openingLib.offlineNote')}</p>
    </div>
  )
}

function PackDetail({
  selected,
  lang,
  busy,
  onBack,
  onStudy,
  onAdd,
  onPgn,
}: {
  selected: { entry: PackEntry; pack: OpeningPack }
  lang: Lang
  busy: boolean
  onBack: () => void
  onStudy: (sans: string[]) => void
  onAdd: () => void
  onPgn: () => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { entry, pack } = selected
  const lines = useMemo(() => packLines(pack, lang), [pack, lang])
  const [allTraps, setAllTraps] = useState<import('../traps/trapsData').Trap[]>([])
  useEffect(() => { void loadTraps().then(setAllTraps).catch(() => {}) }, [])
  const linkedTraps = useMemo(() => {
    const names = [entry.name, entry.family, pack.name].filter(Boolean)
    const seen = new Set<string>()
    const out: import('../traps/trapsData').Trap[] = []
    for (const n of names) for (const tr of trapsForOpening(allTraps, n)) { if (!seen.has(tr.id)) { seen.add(tr.id); out.push(tr) } }
    return out
  }, [allTraps, entry.name, entry.family, pack.name])
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
      <div className="sticky top-0 z-(--z-sticky) flex items-center gap-2 border-b border-line bg-panel p-3">
        <button className="btn btn-ghost btn-icon" onClick={onBack} aria-label={t('openingLib.backToCourse')} title={t('openingLib.backToCourse')}>
          <ArrowLeft size={20} weight="bold" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{entry.name}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-3">
            <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${entry.color==='w' ? 'bg-raise text-fg border border-line' : 'bg-fg text-bg'}`}>{t('common.' + (entry.color === 'w' ? 'white' : 'black'))}</span>
            <span className="inline-flex rounded-full border border-line px-2 py-0.5 text-fg-2">{['','Safe & Solid','Balanced / Classical','Positional','Sharp / Tactical','Aggressive / Gambit'][entry.riskScore ?? 2] ?? 'Balanced'}</span>
            {entry.beginnerFit && <span className="inline-flex rounded-full bg-accent/15 px-2 py-0.5 font-semibold text-accent-mark">{t('openings.beginnerFit','Great for beginners')}</span>}
            <span className="font-mono text-[10px] text-fg-4" title={`ECO ${entry.eco}`}>ECO {entry.eco}</span>
          </div>
        </div>
      </div>
      <div className="grid min-w-0 gap-3 p-3" style={{ paddingBottom: 'calc(var(--dock-height, 72px) + env(safe-area-inset-bottom) + 24px)' }}>
        <p className="text-ui text-fg-2">{localized(pack.summary, lang)}</p>
        {(pack as any).middlegamePlan && (
          <div className="rounded-ui-lg border border-line bg-panel-2 p-3">
            <div className="text-xs font-bold text-fg-3">{t('openings.middlegamePlan', 'Middlegame plan')}</div>
            <p className="mt-1 text-sm text-fg">{(pack as any).middlegamePlan.goal}</p>
            <div className="mt-2 text-xs font-bold text-fg-3">{t('openings.watchFor', 'Watch for')}</div>
            <p className="text-sm text-fg-2">{(pack as any).middlegamePlan.watchFor}</p>
            <div className="mt-2 text-xs font-bold text-fg-3">{t('openings.pawnBreak', 'Pawn break')}</div>
            <p className="text-sm text-fg-2">{(pack as any).middlegamePlan.pawnBreak}</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-primary min-h-11 !min-w-0 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${entry.id}`)}>
            <BookOpen size={16} weight="bold" /> {t('lessons.lesson', 'Study')}
          </button>
          <button className="btn min-h-11 !min-w-0 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${entry.id}?mode=practice`)}>
            {t('lessons.practice', 'Practice')}
          </button>
        </div>
        <details className="rounded-ui-lg border border-line bg-panel-2 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-fg">{t('openings.notesAndDrills', 'Notes, drills & options')}</summary>
          <div className="mt-3 grid gap-3">
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-sm" onClick={() => navigate(`/openings/drills/${entry.id}/middlegame`)}>{t('openings.middlegameDrills', 'Middlegame drills')}</button>
              <button className="btn btn-sm" onClick={() => navigate(`/openings/drills/${entry.id}/endgame`)}>{t('openings.endgameDrills', 'Endgame drills')}</button>
              <button className="btn btn-sm" onClick={() => navigate('/play')}>{t('openings.practiceVsBot', 'Play vs bot')}</button>
              <button className="btn btn-sm" disabled={busy} onClick={onAdd}><Plus size={16} weight="bold" /> {t('openingLib.practiceAll')}</button>
              <button className="btn btn-sm" onClick={onPgn}><Download size={16} weight="bold" /> {t('openingLib.download')}</button>
            </div>
            {pack.guide && (
              <div>
                <div className="text-xs font-bold text-fg-3">{t('openingLib.goal')}</div>
                <p className="mt-1 text-ui">{localized(pack.guide.goal, lang)}</p>
                <div className="mt-2 text-xs font-bold text-fg-3">{t('openingLib.strengths')}</div>
                <p className="text-sm">{pack.guide.strengths.map((s) => localized(s, lang)).join(' · ')}</p>
                <div className="mt-2 text-xs font-bold text-fg-3">{t('openingLib.weaknesses')}</div>
                <p className="text-sm">{pack.guide.weaknesses.map((s) => localized(s, lang)).join(' · ')}</p>
              </div>
            )}
            {pack.ideas.length > 0 && (
              <div>
                <div className="text-xs font-bold text-fg-3">{t('openingLib.idea')}</div>
                <ul className="mt-1 list-disc pl-5 text-sm text-fg-2">
                  {pack.ideas.map((idea, i) => <li key={i}>{localized(idea, lang)}</li>)}
                </ul>
              </div>
            )}
          </div>
        </details>
        <div className="text-xs font-bold text-fg-3">{t('openingLib.sectionLibrary', 'Variations')}</div>
        <div className="grid gap-2">
          {lines.map((line, idx) => (
            <button
              key={line.id}
              className="w-full rounded-xl border border-line bg-panel-2 px-3 py-3 text-left hover:bg-raise active:translate-y-[1px]"
              onClick={() => navigate(`/openings/lesson/${entry.id}?mode=learn&chapter=${idx}`)}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 font-semibold text-fg [overflow-wrap:anywhere]">{line.chapter}</span>
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-3 tabular-nums">{line.sans.length} {t('common.moves', 'moves')}</span>
              </div>
              <div className="mt-1 text-xs text-fg-3">{t('openings.startAtStep1', 'Start at step 1 · interactive lesson')}</div>
            </button>
          ))}
        </div>
        {linkedTraps.length > 0 && (
          <>
            <div className="mt-2 text-xs font-bold text-fg-3">{t('traps.commonInOpening', 'Common traps in this opening')}</div>
            <ul className="divide-y divide-line">
              {linkedTraps.slice(0, 8).map((trap) => (
                <li key={trap.id} className="py-2 flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{trap.name}</div>
                    <div className="mt-0.5 text-xs text-fg-3">{trap.side === 'w' ? t('common.white') : t('common.black')} · {['','Safe','Balanced','Positional','Sharp','Aggressive'][trap.riskScore ?? 4] ?? 'Sharp'}</div>
                  </div>
                  <button className="btn btn-sm text-xs shrink-0" onClick={() => navigate(`/traps/${trap.id}`)}>{t('common.open', 'Open')}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {pack.traps.length > 0 && (
          <>
            <div className="mt-2 text-xs font-bold text-fg-3">{t('openingLib.tabTraps')}</div>
            <p className="text-xs text-fg-3">{t('openingLib.trapsIntro')}</p>
            <ul className="divide-y divide-line">
              {pack.traps.map((trap) => (
                <li key={trap.id} className="py-2">
                  <div className="text-sm font-bold">{trap.move}</div>
                  <div className="font-mono text-xs text-fg-2">{trap.line.join(' ')}</div>
                  <p className="mt-1 text-xs text-fg-3">{t('openingLib.trapExplain', { move: trap.move })}</p>
                  <button className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent underline underline-offset-2" onClick={() => onStudy(trap.line)}>
                    <Brain size={14} weight="bold" /> {t('openingLib.studyTrap')}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
