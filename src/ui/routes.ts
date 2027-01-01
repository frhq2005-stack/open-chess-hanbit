import { createElement, lazy, type ComponentType, type ReactElement } from 'react'
import { Navigate, matchPath, useParams, useSearchParams, type Params } from 'react-router-dom'
import type { AppIconName } from './AppIcon'
import { NotFound } from './NotFound'
import { Home } from '../features/home/Home'

const PlayHub = lazy(() => import('../features/play/PlayHub'))
const PlayBot = lazy(() => import('../features/play/PlayBot'))
const PlayLocal = lazy(() => import('../features/play/PlayLocal'))
const League = lazy(() => import('../features/league/LeagueScreen'))
const VariantsHub = lazy(() => import('../features/variants/VariantsHub'))
const VariantSetup = lazy(() => import('../features/variants/VariantSetup'))
const VariantPlay = lazy(() => import('../features/variants/VariantPlay'))
const Review = lazy(() => import('../features/review/Review'))
const PuzzlesHub = lazy(() => import('../features/puzzles/PuzzlesHub'))
const Training = lazy(() => import('../features/weaknesses/Training'))
const ReviewDue = lazy(() => import('../features/weaknesses/ReviewDue'))
const Goals = lazy(() => import('../features/goals/Goals'))
const CloneManager = lazy(() => import('../features/clone/CloneManager'))
const PuzzleRated = lazy(() => import('../features/puzzles/PuzzleRated'))
const PuzzleRush = lazy(() => import('../features/puzzles/PuzzleRush'))
const PuzzleMistakes = lazy(() => import('../features/puzzles/PuzzleMistakes'))
const PuzzleReview = lazy(() => import('../features/puzzles/PuzzleReview'))
const PuzzleOpening = lazy(() => import('../features/puzzles/PuzzleOpening'))
const Openings = lazy(() => import('../features/openings/Openings'))
const OpeningTrainer = lazy(() => import('../features/openings/OpeningTrainer'))
const OpeningLesson = lazy(() => import('../features/openings/OpeningLesson'))
const OpeningDrills = lazy(() => import('../features/openings/OpeningDrills'))
const ManualOpeningEditor = lazy(() => import('../features/openings/ManualOpeningEditor'))
const ManualOpeningPlayer = lazy(() => import('../features/openings/ManualOpeningPlayer'))
const ManualOpeningDetail = lazy(() => import('../features/openings/ManualOpeningDetail'))
const Lessons = lazy(() => import('../features/lessons/Lessons'))
const OpeningLessonEditor = lazy(() => import('../features/lessons/OpeningLessonEditor'))
const UserOpeningLessonPlayer = lazy(() => import('../features/lessons/UserOpeningLessonPlayer'))
const Endgames = lazy(() => import('../features/endgames/Endgames'))
const EndgamePlayer = lazy(() => import('../features/endgames/EndgamePlayer'))
const TrapLesson = lazy(() => import('../features/traps/TrapLesson'))
const Curriculum = lazy(() => import('../features/curriculum/Curriculum'))
const MiddlegamePuzzle = lazy(() => import('../features/curriculum/MiddlegamePuzzle'))
const CoursePage = lazy(() => import('../features/curriculum/CoursePage'))
const CourseLesson = lazy(() => import('../features/curriculum/CourseLesson'))
const LessonPlayer = lazy(() => import('../features/lessons/LessonPlayer'))
const Analysis = lazy(() => import('../features/analysis/Analysis'))
const Games = lazy(() => import('../features/profile/Games'))
const Import = lazy(() => import('../features/import/Import'))
const Profile = lazy(() => import('../features/profile/Profile'))
const SettingsPage = lazy(() => import('../features/profile/SettingsPage'))

/** A fresh player per lesson: going back/forward between lessons must not carry the last one's state. */
function LessonRoute() {
  const { id } = useParams()
  return createElement(LessonPlayer, { key: id })
}

function LegacyOpeningLessonEditorRoute() {
  const [search] = useSearchParams()
  return search.get('id')
    ? createElement(OpeningLessonEditor)
    : createElement(Navigate, { to: '/openings/create', replace: true })
}

/** Where a route appears in the navigation: the group it belongs to and whether it has a slot in the mobile bar or its More menu. */
export interface NavPlace {
  label: string
  icon: AppIconName
  group?: NavGroup
  mobile?: 'bar' | 'more'
}

/** The navigation groups, in the order the APK's app showed them: Play, Learn, Progress and Settings. */
export const NAV_GROUPS = ['play', 'learn', 'progress', 'settings'] as const
export type NavGroup = (typeof NAV_GROUPS)[number]

export interface AppRoute {
  /** path under the layout, without the leading slash; '' is the home page */
  path: string
  /** a function, so each render creates a fresh element as JSX in App would */
  element: () => ReactElement
  /** i18n key of the tab title, or a function of the route's params that returns one */
  title?: string | ((params: Params) => string)
  /** the tab title is the page's h1 once it renders: the name lives in data the shell does not load (a lesson) */
  titleFromHeading?: boolean
  /** the navigation item this screen marks as current, when it has none of its own */
  section?: string | ((params: Params) => string)
  /** placeholder while the screen's code loads */
  skeleton: 'board' | 'hub' | 'setup'
  /** navigation entries appear in the order of this table */
  nav?: NavPlace
}

const page = (C: ComponentType) => () => createElement(C)

/** Every screen of the app: App builds the routes, Layout the navigation and placeholders, useRouteChange the tab titles. */
export const APP_ROUTES: AppRoute[] = [
  { path: '', element: page(Home), skeleton: 'hub', nav: { label: 'nav.today', icon: 'home', mobile: 'bar' } },
  { path: 'play', element: page(PlayHub), title: 'nav.play', skeleton: 'setup', nav: { label: 'nav.play', icon: 'play', group: 'play', mobile: 'bar' } },
  { path: 'league', element: page(League), title: 'league.title', skeleton: 'hub', nav: { label: 'league.title', icon: 'league', group: 'play' } },
  { path: 'variants', element: page(VariantsHub), title: 'variants.title', skeleton: 'hub', nav: { label: 'variants.title', icon: 'variants', group: 'play' } },
  { path: 'puzzles', element: page(PuzzlesHub), title: 'nav.puzzles', skeleton: 'hub', nav: { label: 'nav.puzzles', icon: 'puzzles', group: 'progress' } },
  { path: 'curriculum', element: page(Curriculum), title: 'curriculum.title', skeleton: 'hub', nav: { label: 'curriculum.title', icon: 'curriculum', group: 'learn', mobile: 'bar' } },
  { path: 'courses/:slug', element: page(CoursePage), title: 'curriculum.title', section: '/curriculum', skeleton: 'hub' },
  { path: 'courses/:slug/lesson/:lessonId', element: page(CourseLesson), title: 'openingLib.tab', section: '/curriculum', skeleton: 'board' },
  { path: 'study', element: () => createElement(Navigate, { to: '/curriculum', replace: true }), skeleton: 'hub' },
  { path: 'lessons', element: page(Lessons), title: 'nav.study', skeleton: 'hub', nav: { label: 'nav.study', icon: 'learn', group: 'learn' } },
  { path: 'openings', element: page(Openings), title: 'nav.openings', skeleton: 'hub', nav: { label: 'nav.openings', icon: 'openings', group: 'learn' } },
  { path: 'endgames', element: page(Endgames), title: 'endgames.title', skeleton: 'hub', nav: { label: 'endgames.title', icon: 'trophy', group: 'learn' } },
  { path: 'traps', element: () => createElement(Navigate, { to: '/openings?tab=traps', replace: true }), title: 'traps.title', skeleton: 'hub' },
  { path: 'traps/:trapId', element: page(TrapLesson), title: 'traps.title', section: '/traps', skeleton: 'board' },
  { path: 'analysis', element: page(Analysis), title: 'nav.analysis', skeleton: 'board', nav: { label: 'nav.analysis', icon: 'analysis', group: 'play' } },
  { path: 'games', element: page(Games), title: 'nav.games', skeleton: 'hub', nav: { label: 'nav.reviewTab', icon: 'games', group: 'progress', mobile: 'bar' } },
  { path: 'import', element: page(Import), title: 'nav.import', skeleton: 'hub', nav: { label: 'nav.import', icon: 'import', group: 'progress' } },
  { path: 'profile', element: page(Profile), title: 'nav.profile', skeleton: 'hub', nav: { label: 'nav.me', icon: 'profile', group: 'settings', mobile: 'bar' } },
  { path: 'settings', element: page(SettingsPage), title: 'nav.settings', skeleton: 'hub', nav: { label: 'nav.settings', icon: 'settings', group: 'settings' } },

  // league rivals are bots whose id starts with "league-" (rivalId in league.ts): their games belong to the League
  {
    path: 'play/bot/:botId',
    element: page(PlayBot),
    title: (p) => (p.botId?.startsWith('league-') ? 'league.title' : 'nav.play'),
    section: (p) => (p.botId?.startsWith('league-') ? '/league' : '/play'),
    skeleton: 'board',
  },
  // Two players opens on its setup, laid out as Play's
  { path: 'play/local', element: page(PlayLocal), title: 'play.local', section: '/play', skeleton: 'setup' },
  { path: 'variants/:id', element: page(VariantSetup), title: (p) => `variants.v.${p.id}.name`, section: '/variants', skeleton: 'setup' },
  { path: 'variants/:id/play', element: page(VariantPlay), title: (p) => `variants.v.${p.id}.name`, section: '/variants', skeleton: 'board' },
  { path: 'review/:id', element: page(Review), title: 'review.title', section: '/games', skeleton: 'board' },
  { path: 'training', element: page(Training), title: 'training.title', section: '/', skeleton: 'hub' },
  { path: 'review-due', element: page(ReviewDue), title: 'training.reviewDue', section: '/training', skeleton: 'hub' },
  { path: 'review', element: () => createElement(Navigate, { to: '/games', replace: true }), skeleton: 'hub' },
  { path: 'goals', element: page(Goals), title: 'goals.title', section: '/', skeleton: 'hub' },
  { path: 'clones', element: page(CloneManager), title: 'clone.title', section: '/play', skeleton: 'hub' },
  { path: 'puzzles/rated', element: page(PuzzleRated), title: 'nav.puzzles', section: '/puzzles', skeleton: 'board' },
  { path: 'puzzles/daily', element: () => createElement(PuzzleRated, { daily: true }), title: 'puzzles.daily', section: '/puzzles', skeleton: 'board' },
  {
    path: 'puzzles/rush/:mode',
    element: page(PuzzleRush),
    title: (p) => (p.mode === 'streak' ? 'puzzles.streakMode' : 'puzzles.rush'),
    section: '/puzzles',
    skeleton: 'board',
  },
  { path: 'puzzles/mistakes', element: page(PuzzleMistakes), title: 'puzzles.mistakes', section: '/puzzles', skeleton: 'board' },
  { path: 'puzzles/review', element: page(PuzzleReview), title: 'puzzles.review', section: '/puzzles', skeleton: 'board' },
  { path: 'puzzles/opening/:slug', element: page(PuzzleOpening), title: 'nav.puzzles', section: '/puzzles', skeleton: 'board' },
  { path: 'openings/trainer/:color', element: page(OpeningTrainer), title: 'openings.trainer', section: '/openings', skeleton: 'board' },
  { path: 'openings/lesson/:packId', element: page(OpeningLesson), title: 'openingLib.tab', section: '/openings', skeleton: 'board' },
  { path: 'openings/drills/:packId/:kind', element: page(OpeningDrills), title: 'nav.puzzles', section: '/openings', skeleton: 'board' },
  { path: 'openings/create', element: page(ManualOpeningEditor), title: 'openings.title', section: '/openings', skeleton: 'board' },
  { path: 'openings/mine/:openingId', element: page(ManualOpeningDetail), title: 'nav.openings', section: '/openings', skeleton: 'hub' },
  { path: 'openings/mine/:openingId/:lineId', element: page(ManualOpeningPlayer), title: 'nav.learn', titleFromHeading: true, section: '/openings', skeleton: 'board' },
  { path: 'middlegame/:puzzleId', element: page(MiddlegamePuzzle), title: 'curriculum.kind.middlegame', section: '/curriculum', skeleton: 'board' },
  { path: 'lessons/create', element: page(LegacyOpeningLessonEditorRoute), title: 'lessons.manualLessons.editor', section: '/lessons', skeleton: 'hub' },
  { path: 'lessons/mine/:id', element: page(UserOpeningLessonPlayer), title: 'nav.learn', titleFromHeading: true, section: '/lessons', skeleton: 'board' },
  // the lesson's name is in lessonData, which stays in the lesson chunk: the shell reads it from the h1
  { path: 'lessons/:id', element: page(LessonRoute), title: 'nav.learn', titleFromHeading: true, section: '/lessons', skeleton: 'board' },
  { path: 'endgames/:id', element: page(EndgamePlayer), title: 'endgames.title', titleFromHeading: true, section: '/endgames', skeleton: 'board' },
  { path: '*', element: page(NotFound), skeleton: 'hub' },
]

/** The routes shown in the navigation, in table order. */
export const NAV_ROUTES = APP_ROUTES.filter((r): r is AppRoute & { nav: NavPlace } => !!r.nav).map((r) => ({ to: `/${r.path}`, ...r.nav }))

export type NavItem = (typeof NAV_ROUTES)[number]

/** The route that renders a path, with its params; the catch-all is left out. */
function matchRoute(pathname: string) {
  for (const r of APP_ROUTES) {
    if (r.path === '*') continue
    const m = matchPath({ path: `/${r.path}`, end: true }, pathname)
    if (m) return { route: r, params: m.params }
  }
  return undefined
}

/** i18n keys of the tab title for a path, most specific first: the screen's own, then its section's. */
export function routeTitle(pathname: string): string[] {
  const hit = matchRoute(pathname)
  if (!hit) return []
  const { route, params } = hit
  const own = typeof route.title === 'function' ? route.title(params) : route.title
  const section = APP_ROUTES.find((r) => r.nav && `/${r.path}` === navItemFor(pathname))?.title
  return [own, typeof section === 'string' ? section : undefined].filter((k): k is string => !!k)
}

/** Whether a path takes its tab title from the page's h1. */
export function titleFromHeading(pathname: string): boolean {
  return !!matchRoute(pathname)?.route.titleFromHeading
}

/** The `to` of the navigation item a path marks as current; none for unknown paths. */
export function navItemFor(pathname: string): string | undefined {
  const hit = matchRoute(pathname)
  if (!hit) return undefined
  const { route, params } = hit
  if (route.nav) return `/${route.path}`
  return typeof route.section === 'function' ? route.section(params) : route.section
}

/** The loading placeholder for a path: board-shaped for board screens, cards for hubs, lists and unknown paths. */
export function skeletonFor(pathname: string): AppRoute['skeleton'] {
  return APP_ROUTES.find((r) => r.path !== '*' && matchPath({ path: `/${r.path}`, end: true }, pathname))?.skeleton ?? 'hub'
}
