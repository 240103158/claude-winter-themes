import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// Honu Lagoon: shallow aqua water, made for light windows.
const { theme } = makeColors({
  label: 'Honu Lagoon',
  only: 'light',
  roles: { accent: '#1f7fb8', danger: '#c23b5a', success: '#2f8a5f', warning: '#b07a12', pro: '#7a4fa3' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#cfeef3',
        'surface-1': '#e4f7f9',
        'surface-2': '#f3fcfd',
        'surface-3': '#f3fcfd',
        'text-primary': '#0f2f3d',
        'text-secondary': '#2f5566',
        'text-muted': '#456b7a',
      },
    },
  },
})

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'light',
  backdrop: { scene: 'honu-lagoon', glass: { blur: 18, tint: '#e6f8fb', opacity: 0.55 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: {
      color: '#0f2f3d',
      backgroundColor: '#ffffff',
      radius: 14,
      paddingX: 14,
      paddingY: 10,
      shadow: { x: 0, y: 2, blur: 8, color: '#1f6f8f33' },
    },
    ToolUse: { color: '#2f5566' },
  },
}

const COMMAND = 'honu-lagoon'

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
    await $.command.register({ name: COMMAND, description: 'Honu Lagoon theme: on (default) or off' })

    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    if (e.args.trim() === 'off') {
      await $.theme.clear()

      return { text: 'Honu Lagoon removed. Run /honu-lagoon to bring it back.' }
    }
    const set = await apply($)

    return {
      text: set.isDrawn
        ? 'Honu Lagoon applied. Made for light windows.'
        : `Honu Lagoon is set, but nothing draws it here: ${set.reason}`,
    }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== 'honu-lagoon' || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Pixel sea turtles drifting in a sunlit aqua lagoon" />
  })
}
