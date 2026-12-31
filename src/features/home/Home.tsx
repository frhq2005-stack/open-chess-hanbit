import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, PuzzlePiece, Target, Crosshair, ClockCounterClockwise, CaretRight, Sword } from '@phosphor-icons/react'
import { Panel, RowChevron, SectionTitle, SkeletonText } from '../../ui/kit'
import { Logo } from '../../ui/Logo'
import { db } from '../../db/db'
import { gamesSince, useRecentGames } from '../../db/games'
import { dailyPuzzle, puzzleStartFen, solverColor, type Puzzle } from '../puzzles/puzzlesData'
import type { Side } from '../../chess/types'
import { playerName } from '../play/playerName'
import { formatResult } from '../../chess/util'
import { GOAL_IDS, goalProgress } from '../goals/progress'
import { studyResumePath } from '../../ui/studyResume'
import { StudyTags } from '../catalog/StudyTaxonomy'

export function Home() {
  const { t } = useTranslation()
  const games = useRecentGames(1)
  const [resumePath] = useState(studyResumePath)
  const now = Date.now()
  const due = useLiveQuery(() => db.repertoire.where('due').below(now).filter((r) => !r.deleted).count(), [now])
  const openingLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('opening').toArray()
    return rows.filter((r) => !r.deleted && r.due <= now).length
  }, [now]) ?? 0
  const trapLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('trap').toArray()
    return rows.filter((r) => !r.deleted && r.due <= now).length
  }, [now]) ?? 0
  const lessonLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('lesson').toArray()
    return rows.filter((r) => !r.deleted && r.due <= now).length
  }, [now]) ?? 0
  const goalsMet = useLiveQuery(async () => {
    const midnight = new Date().setHours(0, 0, 0, 0)
    const [attempts, played, lessons] = await Promise.all([
      db.puzzleAttempts.where('date').aboveOrEqual(midnight).toArray(),
      gamesSince(midnight),
      db.lessonProgress.where('updatedAt').aboveOrEqual(midnight).toArray(),
    ])
    return goalProgress(attempts, played, lessons).today.met
  }, [now])
  const [daily, setDaily] = useState<{ p: Puzzle; fen: string; color: Side } | null | 'error'>(null)
  useEffect(() => {
    let alive = true
    void dailyPuzzle()
      .then((p) => { if (alive) setDaily(p ? { p, fen: puzzleStartFen(p), color: solverColor(p) } : 'error') })
      .catch(() => { if (alive) setDaily('error') })
    return () => { alive = false }
  }, [])

  const last = games?.[0]
  const dueKnown = due !== undefined && goalsMet !== undefined
  const dueCount = (due ?? 0) + openingLeaks + trapLeaks + lessonLeaks
  const continueTo = resumePath ?? (last ? `/review/${last.id}` : '/lessons')
  const continueTitle = resumePath ? t('home.continue', 'Continue where you left off') : last ? t('home.review') : t('lessons.continue', 'Continue learning')
  const continueSub = resumePath
    ? (dueCount > 0 ? t('home.pickUpDue', 'Pick up where you stopped · {{count}} due', { count: dueCount }) : t('home.pickUp', 'Pick up where you stopped'))
    : last
    ? `${playerName(last.white, last.source, t)} ${t('games.vs')} ${playerName(last.black, last.source, t)} · ${formatResult(last.result)}`
    : (dueCount > 0 ? t('home.lessonsDue', 'Next lesson · {{count}} due', { count: dueCount }) : t('home.lessons', 'Pick up your next lesson'))

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-4 lg:px-6">
      <div className="mb-4 flex items-center gap-3">
        <Logo size={36} />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Hanbit Chess</h1>
          <p className="text-sm text-fg-2">{t('home.greeting')}</p>
        </div>
      </div>

      <HubTabs
        ariaLabel={t('nav.home')}
        tabs={[
          { to: '/openings', label: t('nav.openings', 'Openings'), icon: <BookOpen size={16} weight="bold" /> },
          { to: '/openings?tab=traps', label: t('traps.title', 'Traps'), icon: <Crosshair size={16} weight="bold" /> },
          { to: '/puzzles', label: t('nav.puzzles', 'Puzzles'), icon: <PuzzlePiece size={16} weight="bold" /> },
          { to: '/goals', label: t('goals.title', 'Goals'), icon: <Target size={16} weight="bold" /> },
        ]}
      />

      <Link to={continueTo} className="btn btn-primary flex min-h-14 w-full items-center justify-between !rounded-xl px-4 text-left" aria-label={continueTitle}>
        <span className="min-w-0">
          <span className="block font-bold">{continueTitle}</span>
          <span className="block truncate text-sm font-medium opacity-85">{continueSub}</span>
        </span>
        <span className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-sm font-bold">
          {dueCount > 0 ? <><ClockCounterClockwise size={16} weight="bold" aria-hidden="true" />{t('home.due', { count: dueCount })}</> : dueKnown ? <><span>{t('common.open', 'Open')}</span><CaretRight size={16} weight="bold" aria-hidden="true" /></> : <SkeletonText width="3ch" className="text-sm" />}
        </span>
      </Link>

      {/* Tier 3: short daily list */}
      <div className="mt-5">
        <SectionTitle className="mb-2" id="home-daily-plan">{t('home.dailyPlan', 'Daily plan')}</SectionTitle>
        <Panel className="overflow-hidden">
          <ul role="list" className="divide-y divide-line" aria-labelledby="home-daily-plan">
            <li>
              <Link to="/puzzles/daily" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ui bg-raise text-accent-mark" aria-hidden="true"><PuzzlePiece size={20} weight="bold" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('home.dailyPuzzle')}</span>
                  <span className="block text-sm text-fg-3">{daily === 'error' ? t('common.unavailable', 'Unavailable') : daily ? t('home.ratingValue', { rating: daily.p.rating }) : <SkeletonText width="7ch" className="text-sm" />}</span>
                </span>
                <RowChevron />
              </Link>
            </li>
            <li>
              <Link to="/goals" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ui bg-raise text-accent-mark" aria-hidden="true"><Target size={20} weight="bold" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('goals.title')}</span>
                  <span className="block text-sm text-fg-3 tabular">{goalsMet === undefined ? <SkeletonText width="4ch" className="text-sm" /> : t('goals.todayDone', { done: goalsMet, total: GOAL_IDS.length })}</span>
                </span>
                <RowChevron />
              </Link>
            </li>
            <li>
              <Link to="/openings" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ui bg-raise text-accent-mark" aria-hidden="true"><BookOpen size={20} weight="bold" /></span>
                <div className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('nav.openings')}</span>
                  <span className="block text-sm text-fg-3">{(openingLeaks + trapLeaks + (due ?? 0)) > 0 ? t('home.openingsDue', 'Review openings and traps') : t('traps.title', 'Traps & openings')}</span>
                  <StudyTags domain="opening" state={(openingLeaks + trapLeaks + (due ?? 0)) > 0 ? 'due' : 'new'} />
                </div>
                <RowChevron />
              </Link>
            </li>
            <li>
              <Link to="/play" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ui bg-raise text-accent-mark" aria-hidden="true"><Sword size={20} weight="bold" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('nav.play', 'Play')}</span>
                  <span className="block text-sm text-fg-3">{t('home.playSub', 'Play a bot or a friend')}</span>
                </span>
                <RowChevron />
              </Link>
            </li>
          </ul>
        </Panel>
      </div>


    </div>
  )
}
