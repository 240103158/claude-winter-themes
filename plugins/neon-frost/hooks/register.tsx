import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// Neon Frost: synthwave violet night, neon pink and ice cyan.
const { theme } = makeColors({
  label: 'Neon Frost',
  only: 'dark',
  roles: { accent: '#ff4fd8', danger: '#ff5c7a', success: '#4ff0b0', warning: '#ffc04d', pro: '#b28cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#120a24',
        'surface-1': '#1a1030',
        'surface-2': '#20143a',
        'surface-3': '#22163e',
        'text-primary': '#f6ecff',
        'text-secondary': '#d6c6ef',
        'text-muted': '#a99bc9',
      },
    },
  },
})

const SCENE_NAME = 'neon-frost'

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: SCENE_NAME, glass: { blur: 16, tint: '#120a24', opacity: 0.55 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: {
      color: '#fbefff',
      backgroundColor: '#2a1048',
      borderColor: '#ff4fd8',
      borderWidth: 1,
      radius: 12,
      paddingX: 14,
      paddingY: 10,
      shadow: { x: 0, y: 0, blur: 16, color: '#ff4fd855' },
    },
    ToolUse: { color: '#8fe9ff' },
  },
}

const COMMAND = 'neon-frost'

async function apply($: EngineInterface) {
  try {
    return await $.theme.set(LOOK)
  } catch (error) {
    $.ui.log(String(error))
    return await $.theme.set(BASE)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // Applied on demand only, so it doesn't fight another theme mod.
    await $.command.register({ name: COMMAND, description: 'Neon Frost theme: on (default) or off' })

    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    if (e.args.trim() === 'off') {
      await $.theme.clear()

      return { text: 'Neon Frost removed. Run /neon-frost to bring it back.' }
    }
    const set = await apply($)

    return {
      text: set.isDrawn
        ? 'Neon Frost applied. Made for dark windows.'
        : `Neon Frost is set, but nothing draws it here: ${set.reason}`,
    }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== SCENE_NAME || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A synthwave winter night: a striped ice sun over neon snowy peaks, an ice grid and neon pines in falling snow" />
  })
}
