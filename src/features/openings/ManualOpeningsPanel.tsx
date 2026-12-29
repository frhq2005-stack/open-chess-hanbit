import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { CaretRight, Plus } from '@phosphor-icons/react'
import { Panel, toast } from '../../ui/kit'
import { saveTextFile } from '../../ui/files'
import {
  deleteManualOpening,
  exportManualOpenings,
  importManualOpenings,
  listManualOpenings,
  parseManualOpeningsBackup,
  type ManualOpening,
} from './manualOpenings'

function lineTitle(opening: ManualOpening, line: ManualOpening['lines'][number], t: TFunction) {
  return line.label || `${opening.name} · ${line.kind === 'main' ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation')}`
}

export function ManualOpeningsPanel() {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const openings = useLiveQuery(() => listManualOpenings(), []) ?? []

  const exportData = () => {
    void saveTextFile('hanbit-manual-openings.json', exportManualOpenings(openings), 'application/json')
      .catch((error: unknown) => {
        console.error(error)
        toast(t('openings.manual.exportError'), 'error')
      })
  }

  const importData = async (file?: File) => {
    if (!file) return
    try {
      const backup = parseManualOpeningsBackup(JSON.parse(await file.text()) as unknown)
      await importManualOpenings(backup)
      toast(t('openings.manual.imported', { count: backup.length }), 'success')
    } catch (error) {
      console.error(error)
      toast(t('openings.manual.invalidBackup'), 'error')
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  const remove = async (opening: ManualOpening) => {
    if (!window.confirm(t('openings.manual.deleteConfirm', { name: opening.name }))) return
    try {
      await deleteManualOpening(opening.id)
    } catch (error) {
      console.error(error)
      toast(t('common.error'), 'error')
    }
  }

  return (
    <div className="grid gap-3">
      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <Link className="btn btn-primary" to="/openings/create">
          <Plus size={18} weight="bold" /> {t('openings.manual.addManual')}
        </Link>
        <details className="relative">
          <summary className="btn btn-secondary cursor-pointer list-none">{t('openings.manual.backupTools')}</summary>
          <div className="absolute left-0 z-10 mt-2 grid min-w-56 gap-2 rounded-xl border border-line bg-panel p-3 shadow-lg sm:left-auto sm:right-0">
            <button className="btn btn-secondary" type="button" disabled={!openings.length} onClick={exportData}>
              {t('openings.manual.exportJson')}
            </button>
            <label className="btn btn-secondary cursor-pointer">
              {t('openings.manual.importJson')}
              <input
                ref={input}
                className="sr-only"
                type="file"
                accept="application/json,.json"
                aria-label={t('openings.manual.importJson')}
                onChange={(event) => void importData(event.currentTarget.files?.[0])}
              />
            </label>
            <p className="max-w-64 text-xs text-fg-3">{t('openings.manual.shareHint')}</p>
          </div>
        </details>
      </Panel>
      <Panel className="divide-y divide-line overflow-hidden">
        {!openings.length ? (
          <p className="p-4 text-sm text-fg-2">{t('openings.manual.empty')}</p>
        ) : openings.map((opening) => (
          <section key={opening.id} className="grid gap-3 p-4">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{opening.name}</h2>
                <p className="mt-1 text-sm text-fg-3">
                  {opening.eco ? `ECO ${opening.eco} · ` : ''}{opening.color === 'w' ? t('common.white') : t('common.black')}
                </p>
                {opening.summary && <p className="mt-1 line-clamp-2 text-sm text-fg-2">{opening.summary}</p>}
              </div>
              <details className="shrink-0">
                <summary className="btn btn-ghost btn-sm cursor-pointer list-none">{t('openings.manual.manage')}</summary>
                <div className="mt-2 flex justify-end gap-2">
                  <Link className="btn btn-secondary btn-sm" to={`/openings/create?id=${encodeURIComponent(opening.id)}`}>
                    {t('lessons.manualLessons.edit')}
                  </Link>
                  <button className="btn btn-secondary btn-sm" onClick={() => void remove(opening)}>
                    {t('common.delete')}
                  </button>
                </div>
              </details>
            </div>
            <div className="grid gap-2">
              {opening.lines.map((line) => (
                <Link
                  key={line.id}
                  className="row-link flex items-center justify-between gap-3 rounded-lg border border-line bg-raise px-3 py-2.5"
                  to={`/openings/mine/${encodeURIComponent(opening.id)}/${encodeURIComponent(line.id)}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{lineTitle(opening, line, t)}</span>
                    <span className="block text-xs text-fg-3">
                      {line.kind === 'main' ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation')}
                    </span>
                  </span>
                  <CaretRight size={18} className="shrink-0 text-fg-3" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </Panel>
    </div>
  )
}
