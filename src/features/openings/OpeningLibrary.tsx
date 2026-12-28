import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { ArrowLeft, Download, Plus, BookOpen, MagnifyingGlass, Brain } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { ErrorNotice, Segmented, SkeletonRows, toast } from '../../ui/kit'
import { installedPacks, markPackInstalled } from '../../db/openingPacks'
import type { Lang } from '../../settings'
import { addLine } from './repertoire'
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

export default function OpeningLibrary({ onShow }: { onShow: (sans: string[], color: PackColor) => void }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const lang = (i18n.resolvedLanguage ?? 'en') as Lang
  const [entries, setEntries] = useState<PackEntry[] | null>(null)
  const [error, setError] = useState<PackErrorKind | null>(null)
  const [query, setQuery] = useState('')
  const [color, setColor] = useState<ColorFilter>('all')
  const [rating, setRating] = useState<'all' | number>('all')
  const [eco, setEco] = useState<'all' | 'A' | 'B' | 'C' | 'D' | 'E'>('all')
  const [onlyInstalled, setOnlyInstalled] = useState(false)
  const [installed, setInstalled] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<{ entry: PackEntry; pack: OpeningPack } | null>(null)
  const [busy, setBusy] = useState(false)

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
      if (eco !== 'all' && !(e.eco || '').toUpperCase().startsWith(eco)) return false
      if (onlyInstalled && !installed.has(e.id)) return false
      if (!needle) return true
      return [e.name, e.family, e.eco, localized(e.summary, lang)].some((v) => v.toLowerCase().includes(needle))
    })
  }, [entries, query, color, rating, lang, eco, onlyInstalled, installed])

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
        onStudy={(sans) => onShow(sans, selected.entry.color)}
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
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="ECO">
          {(['all','A','B','C','D','E'] as const).map((v) => (
            <button key={v} className={`btn btn-sm !min-h-8 !px-2.5 text-xs ${eco===v ? 'btn-primary' : ''}`} onClick={() => setEco(v)}>
              {v === 'all' ? t('common.all', 'All') : `ECO ${v}`}
            </button>
          ))}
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
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
        {groups.map((g, idx) => {
          const base = g.entries.find((e) => !e.rating) ?? g.entries[0]
          const prev = groups[idx - 1]
          const ecoLetter = (g.eco || '?')[0].toUpperCase()
          const showEco = idx === 0 || (prev?.eco || '?')[0].toUpperCase() !== ecoLetter
          return (
            <li key={g.key} className="p-3">
              {showEco && <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-fg-3">ECO {ecoLetter}</div>}
              <div className="flex items-start gap-2">
                <PieceIcon piece="k" color={g.color} size={22} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold"><span className="tabular text-fg-3">{g.eco}</span> {g.family}</div>
                  <div className="text-xs text-fg-3">
                    {g.entries.length > 1 ? `${g.entries.length} levels` : t('openingLib.linesCount', { count: base.stats.lines })}
                    {' · '}{t('common.' + (g.color === 'w' ? 'white' : 'black'))}
                  </div>
                  <p className="mt-1 text-sm text-fg-2 line-clamp-2">{localized(g.summary, lang)}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn btn-primary min-h-9 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${base.id}`)}>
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
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
      <div className="sticky top-0 z-(--z-sticky) flex items-center gap-2 border-b border-line bg-panel p-3">
        <button className="btn btn-ghost btn-icon" onClick={onBack} aria-label={t('openingLib.backToCourse')} title={t('openingLib.backToCourse')}>
          <ArrowLeft size={20} weight="bold" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold"><span className="tabular text-fg-3">{entry.eco}</span> {entry.name}</div>
          <div className="text-xs text-fg-3">
            {t('openingLib.coverage', { pct: entry.stats.responseCoverage })} · {t('openingLib.practicalCoverage', { pct: entry.stats.practicalCoverage })}
          </div>
        </div>
      </div>
      <div className="grid min-w-0 gap-3 p-3">
        <p className="text-ui text-fg-2">{localized(pack.summary, lang)}</p>
        {pack.guide && (
          <div className="rounded-ui-lg bg-panel-2 p-3">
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
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary min-h-9 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${entry.id}`)}>
            <BookOpen size={16} weight="bold" /> {t('lessons.lesson', 'Learn')}
          </button>
          <button className="btn min-h-9 px-3 text-ui" onClick={() => navigate(`/openings/lesson/${entry.id}?mode=practice`)}>
            {t('lessons.practice', 'Practice')}
          </button>
          <button className="btn min-h-9 px-3 text-ui" disabled={busy} onClick={onAdd}>
            <Plus size={16} weight="bold" /> {t('openingLib.practiceAll')}
          </button>
          <button className="btn min-h-9 px-3 text-ui" onClick={onPgn}>
            <Download size={16} weight="bold" /> {t('openingLib.download')}
          </button>
        </div>
        <div className="text-xs font-bold text-fg-3">{t('openingLib.sectionLibrary')}</div>
        <ul className="divide-y divide-line">
          {lines.map((line) => (
            <li key={line.id} className="py-2">
              <button className="w-full text-left" onClick={() => onStudy(line.sans)}>
                <div className="text-sm font-semibold text-accent underline underline-offset-2">{line.chapter}</div>
                <div className="mt-0.5 break-words font-mono text-xs text-fg-2 [overflow-wrap:anywhere]">{line.sans.join(' ')}</div>
                {line.comments.map((c, i) => <p key={i} className="mt-1 text-xs text-fg-3">{c}</p>)}
              </button>
            </li>
          ))}
        </ul>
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
