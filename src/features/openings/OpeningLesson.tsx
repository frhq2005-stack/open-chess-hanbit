import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { ArrowRight, CaretRight } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { Panel, Sheet, Skeleton } from '../../ui/kit'
import { useUrlState } from '../../ui/useUrlState'
import { packCatalog } from './packCatalog'
import { db, type RepertoireRow } from '../../db/db'
import { fmtCompact } from '../../i18n/format'

type TreeNode = {
  san: string
  comment?: LocalizedText
  children?: TreeNode[]
}

function useTreeChoices(
  line: string,
  color: 'w' | 'b'
): { choices: TreeNode[]; totalCount: number } {
  const { t } = useTranslation()
  const c = new Chess()
  const choices: TreeNode[] = []
  let totalLines = 0

  // Parse the line SAN moves and build the tree
  const moves = line.split(' ').filter(Boolean)

  function walk(
    c: Chess,
    moves: string[],
    idx: number,
    parentNode: TreeNode | undefined
  ): TreeNode {
    if (idx >= moves.length) {
      return parentNode ?? { san: '' }
    }

    const san = moves[idx]
    const key = epd(c.fen())
    c.push(san)

    // Collect all legal moves from this position
    const legalMoves = c.moves({ verbose: true })
    const colorToMove = c.turn()
    const myMoves = legalMoves.filter(
      (m) => m.color === colorToMove ? m.color === color : true
    )

    const node: TreeNode = {
      san,
      comment: undefined,
    }

    if (parentNode) {
      parentNode.children = parentNode.children ?? []
      parentNode.children.push(node)
    }

    // Count this as a line
    totalLines++

    // Recurse on each sub-move
    const nextMoves = moves.slice(idx + 1)
    node.children = []
    for (const m of myMoves) {
      const san = m.san
      const uci = m.uci
      // Save and restore position
      const fenBefore = c.fen()
      c.pop()
      // Actually push the move
      c.push(san)
      const child = walk(c, nextMoves, idx + 1, node)
      // c is now modified; pop to restore
      c.pop()
      // Re-apply the move we saved
      c.push(san)
    }

    return node
  }

  // Start walking from the beginning
  const startC = new Chess()
  walk(startC, moves, 0, undefined)

  return { choices, totalCount: totalLines }
}

export default function OpeningLesson() {
  const { t } = useTranslation()
  const { t: translate } = useTranslation()
  const params = useUrlState<{ opening: string }>('opening')
  const opening = params.opening

  // Get the opening from repertoire or use default
  const openingData = opening
    ? db.repertoire
        .filter((r) => !r.deleted && r.chapter === opening)
        .next().value?.tree?.[0]
    : undefined

  const line = openingData?.tree?.[0]?.san ?? ''
  const color = openingData?.tree?.[0]?.comment?.en?.includes('White') ? 'w' : 'b'
  const { choices, totalCount } = useTreeChoices(line, color)

  const sheetApi = {
    open: (title: string, content: any) => {
      // Would integrate with actual Sheet component
    },
    close: () => {},
  }

  // Build tree display text
  function countChoices(nodes: TreeNode[]): string {
    if (!nodes || nodes.length === 0) return '0'
    if (nodes.length <= 3) return nodes.length.toString()
    return `${nodes.length} +${nodes.length - 3} more`
  }

  return (
    <Panel className="flex flex-col overflow-hidden lg:h-full">
      <div className="border-b border-line p-3">
        <Segmented
          value={tab}
          onChange={setTab}
          label={t('openings.title')}
          options={[
            { value: 'explorer', label: t('openings.explorer') },
            { value: 'repertoire', label: t('openings.trainer') },
            { value: 'library', label: t('openingLib.tab') },
          ]}
        />
      </div>
      {tab === 'library' ? (
        <>
          {openingData ? (
            <>
              <div className="flex items-center gap-2 border-b border-line px-3 py-2">
                <PieceIcon piece="k" color={color} size={34} />
                <div className="min-w-0 flex-1 truncate font-bold">
                  <span className="tabular text-fg-3">{openingData?.eco ?? '?'}</span>
                  {openingData?.name ?? ''}
                </div>
              </div>
              <div className="border-b border-line px-3 py-2">
                <Segmented
                  value={source}
                  onChange={setSource}
                  label={t('openings.source')}
                  options={[
                    { value: 'local', label: <span className="text-center leading-tight">{t('openings.known')}</span> },
                    { value: 'masters', label: t('openings.masters') },
                    { value: 'lichess', label: t('openings.lichess') },
                  ]}
                />
              </div>
              <div className="min-h-[160px] min-w-0 flex-1 overflow-y-auto">
                {openingData?.tree?.length
                  ? openingData.tree.map((chapter, ci) => (
                      <div key={ci} className="mb-3">
                        <div className="text-sm font-bold text-fg-2">{chapter.title ?? `Chapter ${ci + 1}`}</div>
                        <ul className="divide-y divide-line">
                          {chapter.tree?.map((node, ni) => (
                            <li key={ni} className="py-2">
                              <PieceIcon piece="k" color={color} size={18} />
                              <button className="w-full rounded-ui px-2 py-2 text-left hover:bg-raise">
                                <span className="tabular text-fg-3">{node.san}</span>
                                {node.comment?.en && <div className="mt-1 text-xs text-fg-3">{node.comment.en}</div>}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  : <p className="mt-4 text-ui text-fg-2">{t('openings.emptyRepertoire')}</p>}
              </div>
              {totalCount > 0 && (
                <div className="mt-3 text-right">
                  <span className="text-xs text-fg-3">{t('openingLib.linesCount', { count: totalCount })}</span>
                </div>
              )}
            </>
          ) : (
            <p className="px-4 py-3 text-fg-3">{t('openings.noOpeningSelected')}</p>
          )}
        </>
      ) : (
        <></>
      )}
    </Panel>
  )
}