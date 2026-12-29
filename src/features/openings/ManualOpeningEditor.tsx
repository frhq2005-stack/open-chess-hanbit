import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../ui/kit'
import { ManualOpeningError, getManualOpening, saveManualOpening, type ManualOpeningDraft } from './manualOpenings'

type LineDraft = ManualOpeningDraft['lines'][number] & { notesText: string }

function blankLine(): LineDraft {
  return { kind: 'main', label: '', pgn: '', notes: [], notesText: '' }
}

export default function ManualOpeningEditor() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const editId = search.get('id')
  const [name, setName] = useState('')
  const [eco, setEco] = useState('')
  const [summary, setSummary] = useState('')
  const [color, setColor] = useState<'w' | 'b'>('w')
  const [lines, setLines] = useState<LineDraft[]>([blankLine()])
  const [loaded, setLoaded] = useState(!editId)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!editId) return
    let active = true
    getManualOpening(editId).then((opening) => {
      if (!active) return
      if (!opening) {
        setError(t('lessons.notFound'))
      } else {
        setName(opening.name)
        setEco(opening.eco)
        setSummary(opening.summary)
        setColor(opening.color)
        setLines(opening.lines.map((line) => ({ ...line, notesText: line.notes.join('\n') })))
      }
      setLoaded(true)
    }).catch((reason: unknown) => {
      console.error(reason)
      if (active) {
        setError(t('openings.manual.loadError'))
        setLoaded(true)
      }
    })
    return () => { active = false }
  }, [editId, t])

  const updateLine = (index: number, patch: Partial<LineDraft>) => {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line))
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await saveManualOpening({
        ...(editId ? { id: editId } : {}),
        name,
        eco,
        summary,
        color,
        lines: lines.map(({ notesText, ...line }) => ({
          ...line,
          notes: notesText.split('\n'),
        })),
      })
      navigate('/openings', { replace: true })
    } catch (reason) {
      console.error(reason)
      const key = reason instanceof ManualOpeningError && reason.code === 'invalid-line'
        ? 'openings.manual.invalidLine'
        : 'openings.manual.loadError'
      setError(t(key))
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto min-h-full max-w-3xl pb-[calc(var(--dock-height,72px)+var(--inset-bottom)+28px)]">
      <PageHeader title={t(editId ? 'lessons.manualLessons.edit' : 'openings.manual.addManual')} back="/openings" />
      {!loaded ? (
        <p className="px-4 text-sm text-fg-2">{t('common.loading')}</p>
      ) : (
        <form className="grid gap-4 px-4 lg:px-6" onSubmit={(event) => void save(event)}>
          <p className="text-sm text-fg-2">{t('openings.manual.editorIntro')}</p>
          {error && <p role="alert" className="rounded-lg border border-danger bg-panel p-3 text-sm">{error}</p>}
          <label className="grid gap-1 text-sm font-semibold">
            {t('lessons.manualLessons.lessonTitle')}
            <input className="input w-full" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold">
              {t('openings.manual.sideToTrain')}
              <select className="input w-full" value={color} onChange={(event) => setColor(event.target.value === 'b' ? 'b' : 'w')}>
                <option value="w">{t('common.white')}</option>
                <option value="b">{t('common.black')}</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              {t('openings.manual.eco')}
              <input className="input w-full" maxLength={12} value={eco} onChange={(event) => setEco(event.target.value)} />
            </label>
          </div>
          <label className="grid gap-1 text-sm font-semibold">
            {t('openings.manual.summary')}
            <textarea className="input min-h-20 w-full" maxLength={500} value={summary} onChange={(event) => setSummary(event.target.value)} />
          </label>

          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold">{t('openings.manual.lines')}</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLines((current) => [...current, blankLine()])}>
                {t('openings.manual.addLine')}
              </button>
            </div>
            {lines.map((line, index) => (
              <section key={line.id ?? index} className="grid gap-3 rounded-xl border border-line bg-panel p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm font-semibold">
                    {t('lessons.manualLessons.line')}
                    <select
                      className="input w-full"
                      value={line.kind}
                      onChange={(event) => updateLine(index, { kind: event.target.value === 'variation' ? 'variation' : 'main' })}
                    >
                      <option value="main">{t('lessons.manualLessons.mainLine')}</option>
                      <option value="variation">{t('lessons.manualLessons.variation')}</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-semibold">
                    {t('openings.manual.lineLabel')}
                    <input className="input w-full" maxLength={100} value={line.label} onChange={(event) => updateLine(index, { label: event.target.value })} />
                  </label>
                </div>
                <label className="grid gap-1 text-sm font-semibold">
                  {t('openings.manual.moves')}
                  <textarea
                    className="input min-h-24 w-full font-mono text-sm"
                    required
                    value={line.pgn}
                    placeholder={t('openings.manual.movesHint')}
                    onChange={(event) => updateLine(index, { pgn: event.target.value })}
                  />
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  {t('lessons.manualLessons.notes')}
                  <textarea
                    className="input min-h-24 w-full"
                    value={line.notesText}
                    placeholder={t('openings.manual.notesHint')}
                    onChange={(event) => updateLine(index, { notesText: event.target.value })}
                  />
                </label>
                {lines.length > 1 && (
                  <button type="button" className="btn btn-ghost btn-sm justify-self-start" onClick={() => setLines((current) => current.filter((_, i) => i !== index))}>
                    {t('common.delete')}
                  </button>
                )}
              </section>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? t('common.loading') : t('common.save')}</button>
            <Link className="btn btn-secondary" to="/openings">{t('common.cancel')}</Link>
          </div>
        </form>
      )}
    </div>
  )
}
