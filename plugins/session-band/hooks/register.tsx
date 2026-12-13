import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Limit, Peer } from '../types'

const limits = atom({ plugin: 'session-band', key: 'limits' } as const, [])
const peers = atom({ plugin: 'session-band', key: 'peers' } as const, [])
const now = atom({ plugin: 'session-band', key: 'now' } as const, 0)
const problem = atom({ plugin: 'session-band', key: 'problem' } as const, null as string | null)

const LABEL: Record<string, string> = { five_hour: '5 ч', seven_day: '7 дн', spend_limit: 'лимит' }
const DOT: Record<string, string> = {
  working: '#ffb347',
  needs_input: '#ff6b7a',
  failed: '#ff4d4d',
  unread: '#7fc8ff',
  idle: '#8a8494',
}
const MAX_PEERS = 5

/** "26 м", "3 ч 12 м", "2 д 4 ч": the time left until a window resets. */
function left(resetsAt: string | undefined, at: number): string {
  if (resetsAt === undefined) return ''
  const ms = Date.parse(resetsAt) - at
  if (!Number.isFinite(ms) || ms <= 0) return 'сейчас'
  const m = Math.round(ms / 60000)
  if (m < 60) return `${m} м`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ч ${m % 60} м`
  return `${Math.floor(h / 24)} д ${h % 24} ч`
}

function barColor(p: number): string {
  return p >= 90 ? '#ff6b7a' : p >= 70 ? '#ffb347' : '#7fc8ff'
}

async function refreshPeers($: EngineInterface) {
  try {
    const res = await $.mcp.call('ccd_session_mgmt', 'list_sessions', { limit: 12 })
    const block = res.content.find(c => c.type === 'text')
    const text = block !== undefined && 'text' in block ? String(block.text) : ''
    if (res.isError) {
      await update($, problem, () => `сессии недоступны: ${text.slice(0, 80) || 'ошибка сервиса'}`)
      return
    }
    const rows = JSON.parse(text || '[]') as { sessionId?: string; title?: string; state?: string; isRunning?: boolean; isArchived?: boolean; sideChat?: boolean }[]
    // The sidebar's most recent sessions, whatever their state, newest first.
    const list: Peer[] = rows
      .filter(r => r.sessionId !== undefined && !r.sideChat && !r.isArchived)
      .slice(0, MAX_PEERS)
      .map(r => ({ id: String(r.sessionId), title: r.title ?? 'Без названия', state: r.state ?? (r.isRunning ? 'working' : 'idle') }))
    await update($, peers, () => list)
    await update($, problem, () => null)
  } catch (error) {
    await update($, problem, () => `сессии недоступны: ${String(error).slice(0, 80)}`)
  }
}

/** Shows the clicked session beside this one, as the app's split view. */
async function openSession($: EngineInterface, peer: Peer) {
  try {
    const res = await $.mcp.call('ccd_window', 'open_session_in', { session_id: peer.id, target: 'split' })
    if (res.isError) {
      const block = res.content.find(c => c.type === 'text')
      const text = block !== undefined && 'text' in block ? String(block.text) : ''
      $.ui.toast(`Не открылась «${peer.title}»: ${text.slice(0, 120) || 'откройте её в боковой панели'}`)
    }
  } catch (error) {
    $.ui.toast(`Не открылась «${peer.title}»: ${String(error).slice(0, 120)}`)
  }
}

const SEGMENTS = 8

async function refreshLimits($: EngineInterface, from?: readonly Limit[]) {
  try {
    const list = from ?? (await $.session.usage()).rateLimits
    await update($, limits, () => list.map(l => ({ kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt })))
    const t = await $.clock.now()
    await update($, now, () => t)
  } catch (error) {
    $.ui.log(`session-band limits: ${String(error)}`)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const out = await next(e)
    // Each on its own: a failure of one leaves the other.
    await Promise.all([refreshLimits($), refreshPeers($)])
    // Sessions and countdowns move on their own: look again each minute.
    try {
      $.clock.every(60_000, () => {
        void refreshPeers($)
        void $.clock.now().then(t => update($, now, () => t)).catch(() => undefined)
      })
    } catch (error) {
      $.ui.log(`session-band timer: ${String(error)}`)
    }

    return out
  })

  on('session.measure', async ($, e, next) => {
    await refreshLimits($, e.rateLimits)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const out = await next(e)
    await refreshPeers($)

    return out
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const ls = await read($, limits)
    const ps = await read($, peers)
    const at = await read($, now)
    const why = await read($, problem)
    if (ls.length === 0 && ps.length === 0 && why === null) return next(e)
    const { Box, Text, Button } = $.ui.resolve(e)
    const short = (t: string) => (t.length > 22 ? `${t.slice(0, 21)}…` : t)

    return (
      <Box flexDirection="column" gap={1} paddingX={1}>
        {ps.length > 0 && (
          <Box flexDirection="row" gap={2} flexWrap="wrap">
            {ps.map(p => (
              <Button key={p.id} plain onPress={() => openSession($, p)}>
                <Text color={DOT[p.state] ?? DOT.idle}>● </Text>
                <Text size="footnote">{short(p.title)}</Text>
              </Button>
            ))}
          </Box>
        )}
        {why !== null && (
          <Text size="footnote" dimColor>
            {why}
          </Text>
        )}
        {ls.length > 0 && (
          <Box flexDirection="row" gap={3} flexWrap="wrap">
            {ls.map(l => {
              const filled = Math.min(SEGMENTS, Math.max(l.percentUsed > 0 ? 1 : 0, Math.round((l.percentUsed / 100) * SEGMENTS)))
              return (
                <Text key={l.kind} size="footnote" tabular>
                  <Text dimColor>{LABEL[l.kind] ?? l.kind} </Text>
                  <Text color={barColor(l.percentUsed)}>{'▮'.repeat(filled)}</Text>
                  <Text dimColor>{'▯'.repeat(SEGMENTS - filled)}</Text>
                  <Text bold> {Math.round(l.percentUsed)}%</Text>
                  <Text dimColor> {left(l.resetsAt, at)}</Text>
                </Text>
              )
            })}
          </Box>
        )}
      </Box>
    )
  })
}
