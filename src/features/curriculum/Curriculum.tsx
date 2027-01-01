import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, CheckCircle } from '@phosphor-icons/react'
import { PageHeader, Panel } from '../../ui/kit'
import { loadCatalog, groupByFamily, type PackEntry } from '../openings/packCatalog'
import { loadTraps, trapsForOpeningSide, type Trap } from '../traps/trapsData'
import { loadMiddlegame, puzzlesForOpening, type MiddlegamePuzzle } from '../openings/middlegameData'
import { loadOpeningReview, type OpeningReviewMap } from '../openings/openingReview'
import { ENDGAMES } from '../endgames/endgamesData'
import { LESSONS, type Lesson } from '../lessons/lessonData'
import { db } from '../../db/db'
import { useSettings } from '../../settings'
import { localize } from '../../i18n/content'
import { StudyTags, type StudyDomain } from '../catalog/StudyTaxonomy'

type Unit = { id: string; kind: 'lesson' | 'opening' | 'traps' | 'middlegame' | 'endgame'; title: string; href: string; progressKeys: string[] }
type Track = { id: string; kind: Unit['kind']; level: 1 | 2 | 3; title: string; lessonCategory?: Lesson['category']; side?: 'w' | 'b'; units: Unit[] }

function buildLessonTrack(category: string): Track | null {
  const lessons = LESSONS.filter((lesson) => lesson.category === category)
  if (lessons.length === 0) return null
  const level = category === 'basics' ? 1 : category === 'endgames' ? 3 : 2
  return {
    id: `lessons-${category}`,
    kind: 'lesson' as const,
    level: level as 1 | 2 | 3,
    title: category,
    lessonCategory: category as Lesson['category'],
    units: lessons.map((lesson) => ({
      id: `lesson-${lesson.id}`,
      kind: 'lesson' as const,
      title: lesson.title.en,
      href: `/lessons/${lesson.id}`,
      progressKeys: [lesson.id],
    })),
  }
}

function buildOpeningTrack(family: { key: string; family: string; color: 'w' | 'b'; entries: PackEntry[] }, traps: Trap[], middlegame: Record<string, MiddlegamePuzzle[]>): Track {
  const first = family.entries[0]
  const units: Unit[] = []
  // Add traps for the opening side
  for (const trap of trapsForOpeningSide(traps, family.family, family.color).slice(0, 2)) {
    units.push({ id: `trap-${family.key}-${trap.id}`, kind: 'traps', title: trap.name, href: `/traps/${trap.id}`, progressKeys: [`trap-${trap.id}`] })
  }
  // Add middlegame puzzles for this opening
  for (const pz of puzzlesForOpening(middlegame, family.family)) {
    units.push({ id: `puzzle-${family.key}-${pz.id}`, kind: 'middlegame', title: `${pz.opening} · ${pz.rating}`, href: `/middlegame/${pz.id}`, progressKeys: [`puzzle-${pz.id}`] })
  }
  // Add opening lessons (first 3 entries)
  for (const entry of family.entries.slice(0, 3)) {
    units.push({ id: `opening-${family.key}-${entry.id}`, kind: 'opening', title: entry.name, href: `/openings/${entry.id}`, progressKeys: [`opening-${entry.id}`] })
  }
  return { id: `track-${first.id}`, kind: 'opening' as const, level: 1, title: family.family, side: family.color, units }
}

function buildTracks(catalog: PackEntry[], traps: Trap[], middlegame: Record<string, MiddlegamePuzzle[]>): Track[] {
  const openingTracksWithStats = groupByFamily(catalog)
    .map((f) => ({ track: buildOpeningTrack(f, traps, middlegame), lines: f.entries[0]?.stats?.lines ?? 0 }))
    .filter(({ track }) => track.units.length > 0)

  // Sort by number of opening lines (descending so more popular openings come first)
  openingTracksWithStats.sort((a, b) => b.lines - a.lines)

  // Map back to just tracks
  const openingTracks = openingTracksWithStats.map(({ track }) => track)

  // Build lesson tracks for each category
  const lessonTracks: Track[] = []
  ;['basics', 'positional', 'tactical', 'endgames'].forEach((category) => {
    const track = buildLessonTrack(category)
    if (track) lessonTracks.push(track)
  })

  // Build endgame tracks
  const endgameTracks: Track[] = ENDGAMES.map((e, i) => ({
    id: `endgame-${e.id}`,
    kind: 'endgame',
    level: (i < 9 ? 1 : i < 18 ? 2 : 3) as 1 | 2 | 3,
    title: e.title.en,
    units: [{ id: `endgame-${e.id}`, kind: 'endgame', title: e.title.en, href: `/endgames/${e.id}`, progressKeys: [`endgame:${e.id}`] }],
  }))

  // Combine all tracks, sorted by level (1=foundations, 2=developing, 3=advanced)
  return [1, 2, 3].flatMap((level) => [
    ...lessonTracks.filter((t) => t.level === level),
    ...openingTracks.filter((t) => t.level === level),
    ...endgameTracks.filter((t) => t.level === level),
  ])
}

function unitDone(unit: Unit, review: OpeningReviewMap, doneLessons: Set<string>): boolean {
  if (unit.kind === 'lesson') return unit.progressKeys.some((key) => doneLessons.has(key))
  if (unit.kind === 'endgame') return unit.progressKeys.some((k) => doneLessons.has(k.replace('endgame:', '')))
  if (unit.kind === 'opening') return unit.progressKeys.some((k) => Object.keys(review[k] ?? {}).length > 0)
  return unit.progressKeys.some((k) => Object.keys(review[k] ?? {}).length > 0)
}

function unitDomain(kind: Unit['kind']): StudyDomain {
  return kind === 'traps' ? 'trap' : kind
}

export default function Curriculum() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [catalog, setCatalog] = useState<PackEntry[] | null>(null)
  const [traps, setTraps] = useState<Trap[] | null>(null)
  const [middlegame, setMiddlegame] = useState<Record<string, MiddlegamePuzzle[]> | null>(null)
  const [review, setReview] = useState<OpeningReviewMap | null>(null)

  useEffect(() => { loadCatalog().then(setCatalog).catch(() => setCatalog([])) }, [])
  useEffect(() => { loadTraps().then(setTraps).catch(() => setTraps([])) }, [])
  useEffect(() => { loadMiddlegame().then(setMiddlegame).catch(() => setMiddlegame({})) }, [])
  useEffect(() => { loadOpeningReview().then(setReview).catch(() => setReview({})) }, [])

  const lessonProgress = useLiveQuery(() => db.lessonProgress.filter((p) => !p.deleted).toArray(), [])
  const doneLessons = useMemo(() => new Set((lessonProgress ?? []).filter((p) => p.completed).map((p) => p.lessonId)), [lessonProgress])

  const tracks = useMemo(() => (catalog && traps && middlegame ? buildTracks(catalog, traps, middlegame) : []), [catalog, traps, middlegame])

  const next = useMemo(() => {
    if (!review) return null
    for (const track of tracks) for (const unit of track.units) if (!unitDone(unit, review, doneLessons)) return { track, unit }
    return null
  }, [tracks, review, doneLessons])

  if (!catalog || !traps || !middlegame || !review) return <div className="mx-auto max-w-4xl p-4"><Panel className="p-4">{t('common.loading', 'Loading...')}</Panel></div>

  const levels = [1, 2, 3] as const

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('curriculum.title', 'Learn path')} />
      <div className="grid min-w-0 gap-4 overflow-x-hidden px-4 lg:px-6">
        <p className="text-sm text-fg-2">{t('curriculum.intro', 'A path through openings, traps and endgames, from the first idea to instinct.')}</p>
        {next && (
          <Panel className="grid min-w-0 gap-2 overflow-hidden p-4">
            <div className="min-w-0 text-xs font-bold uppercase tracking-wide text-fg-3">{t('curriculum.upNext', 'Up next')}</div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-fg-3">{next.track.title}</div>
              <div className="truncate font-bold">{next.unit.title}</div>
            </div>
            <Link to={next.unit.href} className="btn btn-primary w-fit">{t('curriculum.start', 'Start')} <ArrowRight size={18} weight="bold" aria-hidden="true" /></Link>
          </Panel>
        )}
        {levels.map((level) => {
          const levelTracks = tracks.filter((tr) => tr.level === level)
          if (levelTracks.length === 0) return null
          const levelNames = { 1: t('curriculum.level.foundations', 'Foundations'), 2: t('curriculum.level.developing', 'Developing'), 3: t('curriculum.level.advanced', 'Advanced') }
          return (
            <section key={level} className="grid min-w-0 gap-2">
              <div className="min-w-0 text-xs font-bold uppercase tracking-wide text-fg-3">
                {levelNames[level]}
              </div>
              {levelTracks.map((track) => {
                return (
                  <Panel key={track.id} className="min-w-0 overflow-hidden p-4">
                    <div className="truncate font-bold">
                      {track.lessonCategory
                        ? t(`lessons.category.${track.lessonCategory}`, track.title)
                        : localize(track.kind === 'endgame' ? (ENDGAMES.find((e) => `endgame-${e.id}` === track.id)?.title ?? { en: track.title, es: track.title }) : { en: track.title, es: track.title }, lang, '') || track.title}
                    </div>
                    <ul className="mt-2 divide-y divide-line">
                      {track.units.map((unit) => {
                        const done = review ? unitDone(unit, review, doneLessons) : false
                        return (
                          <li key={unit.id}>
                            <Link to={unit.href} className="row-link flex min-h-11 min-w-0 items-center gap-3 py-2 hover:bg-raise">
                              {done ? <CheckCircle size={20} weight="fill" className="shrink-0 text-accent-mark" aria-hidden="true" /> : <span className="h-5 w-5 shrink-0 rounded-full border-2 border-raise-2" aria-hidden="true" />}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">
                                  {unit.kind === 'lesson'
                                    ? localize(LESSONS.find((lesson) => `lesson-${lesson.id}` === unit.id)?.title ?? { en: unit.title, es: unit.title }, lang, '') || unit.title
                                    : unit.title}
                                </span>
                                <StudyTags className="mt-1" domain={unitDomain(unit.kind)} skill={track.level === 1 ? 'foundation' : track.level === 2 ? 'club' : 'sharp'} state={done ? 'mastered' : 'new'} />
                              </span>
                              <span className="shrink-0 text-xs text-fg-3">{t(`curriculum.kind.${unit.kind}`, unit.kind)}</span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </Panel>
                )
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}