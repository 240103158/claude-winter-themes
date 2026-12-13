import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// Winter Den: warm plum room lit by the fire, icy blue accents.
const { theme, problems } = makeColors({
  label: 'Winter Den',
  only: 'dark',
  roles: { accent: '#7fc8ff', danger: '#ff6b7a', success: '#7ad99a', warning: '#ffc46b', pro: '#c3a0ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1c1220',
        'surface-1': '#241828',
        'surface-2': '#2a1d2f',
        'surface-3': '#2c1f32',
        'text-primary': '#f7eef2',
        'text-secondary': '#dccbd6',
        'text-muted': '#ad9bab',
      },
    },
  },
})

const SCENE_NAME = 'winter-den'

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: SCENE_NAME, glass: { blur: 8, tint: '#1c1220', opacity: 0.55 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: {
      color: '#f7eef2',
      backgroundColor: '#3a2638',
      borderColor: '#7fc8ff',
      borderWidth: 1,
      radius: 10,
      paddingX: 14,
      paddingY: 10,
      shadow: { x: 0, y: 2, blur: 12, color: '#ff9a3c33' },
    },
    ToolUse: { color: '#cfe8ff' },
  },
}

const COMMAND = 'winter-den'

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
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await $.command.register({ name: COMMAND, description: 'Winter Den theme: on (default) or off' })
    const set = await apply($)

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    if (e.args.trim() === 'off') {
      await $.theme.clear()

      return { text: 'Winter Den removed. Run /winter-den to bring it back.' }
    }
    const set = await apply($)

    return {
      text: set.isDrawn
        ? 'Winter Den applied. Made for dark windows.'
        : `Winter Den is set, but nothing draws it here: ${set.reason}`,
    }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== SCENE_NAME || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A cosy room drawn in glowing dots: a fireplace, a decorated tree, a sleeping cat and snow falling past the window" />
  })
}
