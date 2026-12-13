import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'session-band',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const NOW = Date.parse('2026-12-13T12:00:00Z')
const STATE: Record<string, unknown> = {
  'session-band.limits': [
    { kind: 'five_hour', percentUsed: 32, resetsAt: '2026-12-13T12:26:00Z' },
    { kind: 'seven_day', percentUsed: 56, resetsAt: '2026-12-15T16:00:00Z' },
  ],
  'session-band.peers': [
    { id: 'local_a', title: 'Landing page fixes', state: 'working' },
    { id: 'local_b', title: 'Theme ideas', state: 'idle' },
  ],
  'session-band.now': NOW,
}

test('the band shows limits with time left and the running sessions', async ($, on) => {
  on('state.get', (_, e) => ({ value: { value: STATE[`session-band.${e.key}`], version: 1 } }))

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  const five = await ui.find({ type: 'Text', text: /^5 ч ▮▮▮▯▯▯▯▯ 32% 26 м$/ })
  expect(five?.text).toBe('5 ч ▮▮▮▯▯▯▯▯ 32% 26 м')
  // one percent only, no label repeating it
  expect(five?.text.match(/32%/g)?.length).toBe(1)
  expect((await ui.find({ type: 'Text', text: /^7 дн .* 56% 2 д 4 ч$/ }))?.text).toBe('7 дн ▮▮▮▮▯▯▯▯ 56% 2 д 4 ч')
  expect((await ui.find({ type: 'Text', text: /Landing page/ }))?.text).toBe('Landing page fixes')
  await ui.unmount()
})

test('with nothing measured yet the band stays empty', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('an idle session from the sidebar is listed', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as never)
  on('mcp.call', () => ({
    value: {
      isError: false,
      content: [{ type: 'text', text: JSON.stringify([{ sessionId: 'local_x', title: 'Weekly report draft', state: 'idle', live: false, isArchived: false }]) }],
    },
  }) as never)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect((await ui.find({ type: 'Text', text: /Weekly report/ }))?.text).toMatch(/^Weekly report draft$/)
  await ui.unmount()
})

test('a failing call is said in the band', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as never)
  on('mcp.call', () => ({ value: { isError: true, content: [{ type: 'text', text: 'no such server' }] } }) as never)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect((await ui.find({ type: 'Text', text: /недоступны/ }))?.text).toBe('сессии недоступны: no such server')
  await ui.unmount()
})

test('a click on a session opens it beside this one', async ($, on) => {
  on('state.get', (_, e) => ({ value: { value: STATE[`session-band.${e.key}`], version: 1 } }))
  const calls: unknown[] = []
  on('mcp.call', (_, e) => {
    calls.push(e)
    return { value: { isError: false, content: [] } } as never
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'local_a' })

  expect(JSON.stringify(calls)).toContain('open_session_in')
  expect(JSON.stringify(calls)).toContain('local_a')
  await ui.unmount()
})
