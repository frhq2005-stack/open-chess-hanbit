import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { useLiveQuery } from 'dexie-react-hooks'
import { GithubLogo, PuzzlePiece, Target } from '@phosphor-icons/react'
import { ExternalLink, Panel, RowChevron, SectionTitle, SkeletonText } from '../../ui/kit'
import { Logo } from '../../ui/Logo'
import { db } from '../../db/db'
import { gamesSince, useRecentGames } from '../../db/games'
import { dailyPuzzle, puzzleStartFen, solverColor, type Puzzle } from '../puzzles/puzzlesData'
import type { Side } from '../../chess/types'
import { playerName } from '../play/playerName'
import { REPO_URL } from '../../ui/links'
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
  const [daily, setDaily] = useState<{ p: Puzzle; fen: string; color: Side } | null>(null)
  useEffect(() => {
    let alive = true
    void dailyPuzzle()
      .then((p) => { if (alive && p) setDaily({ p, fen: puzzleStartFen(p), color: solverColor(p) }) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const last = games?.[0]
  const continueTo = resumePath ?? (last ? `/review/${last.id}` : '/lessons')
  const continueTitle = resumePath ? t('home.continue', 'Continue where you left off') : last ? t('home.review') : t('lessons.continue', 'Continue learning')
  const continueSub = resumePath
    ? t('home.continue', 'Continue where you left off')
    : last
    ? `${playerName(last.white, last.source, t)} ${t('games.vs')} ${playerName(last.black, last.source, t)} · ${formatResult(last.result)}`
    : t('home.lessons', 'Pick up your next lesson')
  const dueCount = (due ?? 0) + openingLeaks + trapLeaks + lessonLeaks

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
          { to: '/', label: t('nav.home', 'Today'), end: true },
          { to: '/openings', label: t('nav.openings', 'Openings') },
          { to: '/openings?tab=traps', label: t('traps.title', 'Traps') },
          { to: '/puzzles', label: t('nav.puzzles', 'Puzzles') },
          { to: '/goals', label: t('goals.title', 'Goals') },
        ]}
      />

      <Link to={continueTo} className="btn btn-primary flex min-h-14 w-full items-center justify-between !rounded-xl px-4 text-left">
        <span className="min-w-0">
          <span className="block font-bold">{continueTitle}</span>
          <span className="block truncate text-sm font-medium opacity-80">{continueSub}</span>
        </span>
        <span className="ml-3 shrink-0">{dueCount > 0 ? `${dueCount} due` : <RowChevron />}</span>
      </Link>

      {/* Tier 3: short daily list */}
      <div className="mt-5">
        <SectionTitle className="mb-2">{t('home.today', 'Today')}</SectionTitle>
        <Panel className="overflow-hidden">
          <ul role="list" className="divide-y divide-line">
            <li>
              <Link to="/puzzles/daily" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <PuzzlePiece size={20} weight="bold" className="shrink-0 text-accent-mark" />
                <span className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('home.dailyPuzzle')}</span>
                  <span className="block text-sm text-fg-3">{daily ? t('home.ratingValue', { rating: daily.p.rating }) : <SkeletonText width="7ch" className="text-sm" />}</span>
                </span>
                <RowChevron />
              </Link>
            </li>
            <li>
              <Link to="/goals" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <Target size={20} weight="bold" className="shrink-0 text-accent-mark" />
                <span className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('goals.title')}</span>
                  <span className="block text-sm text-fg-3 tabular">{t('goals.todayDone', { done: goalsMet ?? 0, total: GOAL_IDS.length })}</span>
                </span>
                <RowChevron />
              </Link>
            </li>
            <li>
              <Link to="/openings" className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-raise text-[11px] font-bold text-fg-2">♞</span>
                <div className="min-w-0 flex-1">
                  <span className="block text-ui font-semibold">{t('nav.openings')}</span>
                  <span className="block text-sm text-fg-3">{dueCount ? t('home.due', { count: dueCount }) : t('traps.title', 'Traps & openings')}</span>
                  <StudyTags domain="opening" state={dueCount > 0 ? 'due' : 'new'} />
                </div>
                <RowChevron />
              </Link>
            </li>
          </ul>
        </Panel>
      </div>

      <p className="mt-6 px-1 text-sm text-fg-3">
        {t('home.openSource')}{' '}
        <ExternalLink href={REPO_URL} className="inline-flex items-center gap-1 font-semibold text-fg-2 underline underline-offset-2 hover:text-fg">
          <GithubLogo size={15} weight="fill" /> {t('home.star')}
        </ExternalLink>
      </p>
    </div>
  )
}
