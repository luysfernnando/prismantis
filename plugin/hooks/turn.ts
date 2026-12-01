export type TurnCall = { id: string; tool: string; failed: boolean }
export type Turn = { head: string; calls: TurnCall[] }

type Row = { role: 'user' | 'assistant'; text: string; toolUses: readonly { tool_use_id: string; tool: string; isError?: true }[]; toolResults?: readonly unknown[] }

const EDITS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit'])

export const turnsOf = (messages: readonly Row[]): Map<string, Turn> => {
  const byCall = new Map<string, Turn>()
  let turn: Turn | undefined
  for (const m of messages) {
    if (m.role === 'user') {
      if (!m.toolResults?.length && m.text.trim() !== '') turn = undefined
      continue
    }
    for (const u of m.toolUses) {
      if (!turn) turn = { head: u.tool_use_id, calls: [] }
      turn.calls.push({ id: u.tool_use_id, tool: u.tool, failed: u.isError === true })
      byCall.set(u.tool_use_id, turn)
    }
  }
  return byCall
}

const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`

export const activityParts = (calls: readonly TurnCall[], failedIds: ReadonlySet<string> = new Set()): { text: string; failed: string } => {
  const failed = calls.filter(c => c.failed || failedIds.has(c.id)).length
  const edits = calls.filter(c => EDITS.has(c.tool)).length
  const parts = [count(calls.length, 'action')]
  if (edits) parts.push(count(edits, 'edit'))
  return { text: parts.join(' · '), failed: failed ? `${failed} failed` : '' }
}

export const activityText = (calls: readonly TurnCall[], failedIds?: ReadonlySet<string>): string => {
  const { text, failed } = activityParts(calls, failedIds)
  return failed ? `${text} · ${failed}` : text
}
