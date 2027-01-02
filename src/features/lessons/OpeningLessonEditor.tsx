import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { loadCatalog, loadPack, packLines, isMainPackLine, type OpeningPack, type PackEntry } from '../openings/packCatalog'
import { PageHeader } from '../../ui/kit'
import { useSettings } from '../../settings'
import { getUserOpeningLesson, saveUserOpeningLesson, type UserOpeningLesson } from './userOpeningLessons'

export default function OpeningLessonEditor() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const editId = search.get('id')
  const [catalog, setCatalog] = useState<PackEntry[]>([])
  const [existing, setExisting] = useState<UserOpeningLesson>()
  const [packId, setPackId] = useState('')
  const [pack, setPack] = useState<OpeningPack | null>(null)
  const [selectedLineId, setSelectedLineId] = useState('')
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState<string[]>([])
  const [loadingError, setLoadingError] = useState(false)
  const [saving, setSaving] = useState(false)
  const entry = catalog.find((item) => item.id === packId)
  const lines = useMemo(() => pack ? packLines(pack, lang) : [], [pack, lang])
  const line = lines.find((item) => item.id === selectedLineId)

  useEffect(() => {
    let active = true
    Promise.all([loadCatalog(), editId ? getUserOpeningLesson(editId) : Promise.resolve(undefined)])
      .then(([entries, lesson]) => {
        if (!active) return
        setCatalog(entries)
        setExisting(lesson)
        if (lesson) {
          setPackId(lesson.packId)
          setTitle(lesson.title)
        } else if (search.get('pack')) {
          setPackId(search.get('pack')!)
        }
      })
      .catch(() => { if (active) setLoadingError(true) })
    return () => { active = false }
  }, [editId, search])

  useEffect(() => {
    if (!entry) {
      setPack(null)
      return
    }
    const controller = new AbortController()
    setPack(null)
    loadPack(entry, controller.signal)
      .then((loaded) => setPack(loaded))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadingError(true)
        if (error instanceof Error && error.name !== 'AbortError') console.error(error)
      })
    return () => controller.abort()
  }, [entry])

  useEffect(() => {
    if (!pack || selectedLineId) return
    const savedLine = existing?.packId === pack.id
      ? lines.find((item) => item.chapterId === existing.chapterId && item.sans.join(' ') === existing.sans.join(' '))
      : undefined
    const initial = savedLine ?? lines[0]
    if (!initial) return
    setSelectedLineId(initial.id)
    setNotes(savedLine && existing ? [...existing.notes] : Array(initial.sans.length).fill(''))
  }, [existing, lines, pack, selectedLineId])

  const selectOpening = (id: string) => {
    setPackId(id)
    setSelectedLineId('')
    setNotes([])
  }

  const selectLine = (id: string) => {
    setSelectedLineId(id)
    const selected = lines.find((candidate) => candidate.id === id)
    setNotes(selected ? Array(selected.sans.length).fill('') : [])
  }

  const save = async () => {
    if (!entry || !pack || !line || !title.trim()) return
    setSaving(true)
    try {
      const saved = await saveUserOpeningLesson({
        ...(existing ? { id: existing.id } : {}),
        title: title.trim(),
        packId: entry.id,
        openingName: entry.name,
        eco: entry.eco,
        color: entry.color,
        chapterId: line.chapterId,
        chapter: line.chapter,
        sans: [...line.sans],
        notes: line.sans.map((_, index) => notes[index] ?? ''),
      })
      navigate(`/lessons/mine/${saved.id}`, { replace: true })
    } catch (error) {
      console.error(error)
      setLoadingError(true)
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader title={t('lessons.manualLessons.editor')} back="/lessons" sub={t('lessons.manualLessons.editorIntro', 'Build a lesson step by step with clear positions and notes.')} />
      <div className="grid gap-4 px-4 lg:px-6">
        <p className="max-w-[65ch] text-sm text-fg-2">{t('lessons.manualLessons.description')}</p>
        {loadingError && <p role="alert" className="rounded-lg border border-danger bg-panel p-3 text-sm">{t('lessons.manualLessons.loadError')}</p>}
        <label className="grid gap-1 text-sm font-semibold">
          {t('lessons.manualLessons.lessonTitle')}
          <input
            className="field w-full"
            value={title}
            maxLength={120}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          {t('lessons.manualLessons.opening')}
          <select className="field w-full" value={packId} onChange={(event) => selectOpening(event.target.value)}>
            <option value="">{t('lessons.manualLessons.chooseOpening')}</option>
            {catalog.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.eco}</option>)}
          </select>
        </label>
        {entry && pack && lines.length > 0 && (
          <>
            <label className="grid gap-1 text-sm font-semibold">
              {t('lessons.manualLessons.line')}
              <select className="field w-full" value={selectedLineId} onChange={(event) => selectLine(event.target.value)}>
                {lines.map((candidate) => {
                  const chapter = pack.chapters.find((item) => item.id === candidate.chapterId)!
                  const kind = isMainPackLine(chapter, candidate) ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation')
                  const preview = candidate.sans.slice(0, 5).join(' ')
                  return <option key={candidate.id} value={candidate.id}>{kind} · {candidate.chapter} · {candidate.sans.length} plies · {preview}{candidate.sans.length > 5 ? ' …' : ''}</option>
                })}
              </select>
            </label>
            {line && (
              <section className="grid gap-3">
                <h2 className="text-sm font-bold">{t('lessons.manualLessons.notes')}</h2>
                {line.sans.map((san, index) => {
                  const moveNumber = Math.floor(index / 2) + 1
                  const notation = `${moveNumber}${index % 2 === 0 ? '.' : '...'} ${san}`
                  return (
                    <label key={`${line.id}-${index}`} className="grid gap-1 rounded-xl border border-line bg-panel p-3 text-sm">
                      <span className="font-semibold">{notation}</span>
                      <textarea
                        className="field min-h-16 w-full resize-y"
                        value={notes[index] ?? ''}
                        maxLength={1000}
                        aria-label={`${t('lessons.manualLessons.noteForMove')} ${notation}`}
                        placeholder={t('lessons.manualLessons.notePlaceholder')}
                        onChange={(event) => setNotes((current) => current.map((note, noteIndex) => noteIndex === index ? event.target.value : note))}
                      />
                    </label>
                  )
                })}
              </section>
            )}
          </>
        )}
        {entry && !pack && !loadingError && <p className="text-sm text-fg-3">{t('common.loading')}</p>}
        {entry && pack && lines.length === 0 && <p className="text-sm text-fg-3">{t('lessons.manualLessons.noLines')}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Link className="btn btn-secondary" to="/lessons">{t('common.cancel')}</Link>
          <button className="btn btn-primary" disabled={!line || !title.trim() || saving} onClick={() => void save()}>
            {saving ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </div>
    </div>
  )
}
