import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { CaretRight, DownloadSimple, Plus, UploadSimple } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { Panel, toast } from '../../ui/kit'
import { saveTextFile } from '../../ui/files'
import {
  exportManualOpenings,
  importManualOpenings,
  listManualOpenings,
  parseManualOpeningsBackup,
} from './manualOpenings'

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


  return (
    <div className="grid gap-3">
      <Panel className="grid gap-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link className="btn btn-primary" to="/openings/create">
            <Plus size={18} weight="bold" /> {t('openings.manual.addManual')}
          </Link>
          <button className="btn btn-sm !min-h-11" type="button" disabled={!openings.length} onClick={exportData}>
            <DownloadSimple size={16} weight="bold" aria-hidden="true" />
            {t('openings.manual.exportJson')}
          </button>
          <label className="btn btn-sm !min-h-11 cursor-pointer">
            <UploadSimple size={16} weight="bold" aria-hidden="true" />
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
        </div>
        <p className="text-xs text-fg-3">{t('openings.manual.shareHint')}</p>
      </Panel>
      <Panel className="divide-y divide-line overflow-hidden">
        {!openings.length ? (
          <p className="p-4 text-sm text-fg-2">{t('openings.manual.empty')}</p>
        ) : openings.map((opening) => (
          <Link key={opening.id} to={`/openings/mine/${encodeURIComponent(opening.id)}`} className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise">
            <div className="shrink-0 rounded-lg border border-line bg-panel-2 p-1">
              <PieceIcon piece="k" color={opening.color} size={28} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="min-w-0 flex-1 truncate font-bold">{opening.name}</h2>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-fg-3">
                <span className="font-semibold text-fg-2">{opening.color === 'w' ? t('common.white') : t('common.black')}</span>
                {opening.eco && <span className="font-mono text-xs text-fg-3">ECO {opening.eco}</span>}
                <span className="tabular">{opening.lines.length} {t('openings.manual.lines', 'lines')}</span>
                {(opening.tags ?? []).slice(0,3).map(tag => <span key={tag} className="rounded-full border border-line bg-panel-2 px-2 py-0.5 text-fg-2">{tag}</span>)}
              </div>
              {opening.summary && <p className="mt-1 truncate text-sm text-fg-2">{opening.summary}</p>}
            </div>
            <CaretRight size={18} className="shrink-0 text-fg-3" aria-hidden />
          </Link>
        ))}
      </Panel>
    </div>
  )
}
