import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// New Year night: deep navy sky, snow-white words, gold and holly red.
const { theme } = makeColors({
  label: 'New Year night',
  only: 'dark',
  roles: { accent: '#f2c14e', danger: '#ff6b6b', success: '#6fd08c', warning: '#ffb347', pro: '#b79cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b1328',
        'surface-1': '#111b36',
        'surface-2': '#162241',
        'surface-3': '#182545',
        'text-primary': '#f1f4ff',
        'text-secondary': '#c7cfe6',
        'text-muted': '#9ea9c8',
      },
    },
  },
})

const SCENE_NAME = 'new-year-night'

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: SCENE_NAME, glass: { blur: 16, tint: '#0b1328', opacity: 0.55 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: {
      color: '#fff6ea',
      backgroundColor: '#8e1b2b',
      borderColor: '#f2c14e',
      borderWidth: 1,
      radius: 16,
      paddingX: 14,
      paddingY: 10,
      shadow: { x: 0, y: 3, blur: 12, color: '#00000066' },
    },
    ToolUse: { color: '#c7cfe6' },
  },
}

const COMMAND = 'new-year-night'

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
    await $.command.register({ name: COMMAND, description: 'New Year night theme: on (default) or off' })

    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    if (e.args.trim() === 'off') {
      await $.theme.clear()

      return { text: 'New Year night removed. Run /new-year-night to bring it back.' }
    }
    const set = await apply($)

    return {
      text: set.isDrawn
        ? 'New Year night applied. Made for dark windows. С Новым годом!'
        : `New Year night is set, but nothing draws it here: ${set.reason}`,
    }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== SCENE_NAME || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A snowy New Year night: decorated trees, Santa waving, a sleigh flying past the moon" />
  })
}
