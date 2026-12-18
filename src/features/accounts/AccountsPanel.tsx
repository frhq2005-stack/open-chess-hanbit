import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowsClockwise, CheckCircle } from '@phosphor-icons/react'
import { ErrorNotice, Panel, SectionTitle, SkeletonText, Toggle, absoluteDate, toast, useOnline } from '../../ui/kit'
import { useSettings } from '../../settings'
import { ACCOUNT_SITES, RATING_KINDS, type AccountSite } from './accountsApi'
import { autoSyncDue, linkAccount, loadAccounts, setAutoSync, syncAccounts, type AccountError } from './accounts'

/** Public usernames only: no private token is needed and no games are written here. */
export default function AccountsPanel() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const online = useOnline()
  const accounts = useLiveQuery(loadAccounts, [], undefined)
  const [names, setNames] = useState({ chesscom: '', lichess: '' })
  const [busy, setBusy] = useState<AccountSite | 'all' | null>(null)
  const [error, setError] = useState<AccountError>()
  const autoChecked = useRef(false)

  useEffect(() => {
    if (accounts) setNames({ chesscom: accounts.chesscom ?? '', lichess: accounts.lichess ?? '' })
  }, [accounts])

  const run = useCallback(
    async (target: AccountSite | 'all') => {
      if (!accounts || busy) return
      setBusy(target)
      setError(undefined)
      try {
        const result = await syncAccounts(accounts, target, { online })
        setError(result.error)
        if (result.imported > 0) toast(t('import.imported', { count: result.imported }), 'success')
      } catch {
        setError('failed')
      } finally {
        setBusy(null)
      }
    },
    [accounts, busy, online, t],
  )

  useEffect(() => {
    if (!accounts || !online || autoChecked.current || !autoSyncDue(accounts)) return
    autoChecked.current = true
    void run('all')
  }, [accounts, online, run])

  return (
    <section className="grid gap-2">
      <SectionTitle>{t('accounts.title')}</SectionTitle>
      {!accounts ? (
        <Panel className="grid gap-3 p-4">
          <SkeletonText width="60%" />
          <SkeletonText width="80%" />
        </Panel>
      ) : (
        <Panel className="grid gap-3 p-4">
          <p className="text-sm text-fg-2">{t('accounts.intro')}</p>
          {ACCOUNT_SITES.map((site) => {
            const ratings = accounts.ratings?.[site]
            return (
              <div key={site} className="rounded-ui-lg bg-panel-2 p-3" data-site={site}>
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 font-bold">{t(`accounts.${site}`)}</span>
                  {accounts[site] && (
                    <button
                      type="button"
                      className="btn btn-ghost min-h-9 px-2 text-ui"
                      disabled={!!busy || !online}
                      onClick={() => void run(site)}
                    >
                      <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
                      {t('accounts.sync')}
                    </button>
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">{t('accounts.username')}</span>
                    <input
                      className="field font-mono text-sm"
                      value={names[site]}
                      onChange={(e) => setNames((n) => ({ ...n, [site]: e.target.value }))}
                      placeholder={t('accounts.username')}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      data-account={site}
                    />
                  </label>
                  <button type="button" className="btn" onClick={() => void linkAccount(site, names[site])}>
                    <CheckCircle size={18} weight="bold" aria-hidden="true" />
                    {t('common.save')}
                  </button>
                </div>
                {ratings && (
                  <div className="mt-2 flex flex-wrap gap-1.5" data-ratings={site}>
                    {RATING_KINDS.filter((kind) => typeof ratings[kind] === 'number').map((kind) => (
                      <span key={kind} className="tabular rounded bg-raise px-2 py-1 text-xs font-semibold text-fg-2">
                        {t(`accounts.rating.${kind}`)} {ratings[kind]}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <Toggle checked={accounts.autoSync} onChange={(v) => void setAutoSync(v)} label={t('accounts.auto')} hint={t('accounts.autoHint')} />
          <div className="flex flex-wrap items-center gap-2 text-sm text-fg-3">
            <span className="min-w-0 flex-1">
              {accounts.lastSync
                ? t('accounts.lastSync', { date: absoluteDate(accounts.lastSync, lang) })
                : t('accounts.neverSynced')}
            </span>
            {(accounts.chesscom || accounts.lichess) && (
              <button
                type="button"
                className="btn min-h-9 px-3 text-ui"
                disabled={!!busy || !online}
                onClick={() => void run('all')}
              >
                <ArrowsClockwise size={18} weight="bold" className={busy ? 'animate-spin motion-reduce:animate-none' : ''} aria-hidden="true" />
                {busy ? t('accounts.syncing') : t('accounts.syncAll')}
              </button>
            )}
          </div>
          {error && <ErrorNotice text={t(`accounts.error.${error}`)} onRetry={online ? () => void run('all') : undefined} />}
          {!online && <p className="text-sm text-fg-3">{t('accounts.offline')}</p>}
          <p className="text-xs text-fg-3">{t('accounts.note')}</p>
        </Panel>
      )}
    </section>
  )
}
