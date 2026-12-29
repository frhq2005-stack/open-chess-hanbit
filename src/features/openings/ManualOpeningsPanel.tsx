import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react'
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
      <p className="max-w-[70ch] text-sm text-fg-2">{t('openings.manual.intro')}</p>
      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <Link className="btn btn-primary" to="/openings/create">
          <Plus size={18} weight="bold" /> {t('openings.manual.addManual')}
        </Link>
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
      </Panel>
      <p className="text-xs text-fg-3">{t('openings.manual.shareHint')}</p>
      <Panel className="divide-y divide-line overflow-hidden">
        <div className="p-4">
          <div className="font-bold">{t('lessons.manualLessons.heading')}</div>
          <p className="mt-1 text-sm text-fg-3">{t('openings.manual.hiddenBundled')}</p>
        </div>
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
                {opening.summary && <p className="mt-2 text-sm text-fg-2">{opening.summary}</p>}
              </div>
              <Link className="btn btn-ghost btn-icon btn-sm" to={`/openings/create?id=${encodeURIComponent(opening.id)}`} aria-label={`${t('lessons.manualLessons.edit')} ${opening.name}`}>
                <PencilSimple size={18} />
              </Link>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => void remove(opening)} aria-label={`${t('common.delete')} ${opening.name}`}>
                <Trash size={18} />
              </button>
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
                  <span className="btn btn-sm shrink-0">{t('openings.manual.study')}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </Panel>
    </div>
  )
}
