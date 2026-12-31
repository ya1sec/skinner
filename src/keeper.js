// Hermes keeps a theme for each agent. Someone who enables a skin means the whole app, so this stays mounted, draws
// nothing, carries the skin to each agent as it comes to the front, and takes it off again the same way.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { host, useTheme, useValue } from '@hermes/plugin-sdk'

export const makeKeeper = (shelf) => () => {
  const theme = useTheme(), { themeName } = theme, who = useValue(host.state.profile) || 'default', was = useRef({ who: null, at: 0 })
  useLayoutEffect(() => shelf.hears(theme), [theme])
  useEffect(() => {
    const first = was.current.who === null, moved = was.current.who !== who
    if (moved) was.current = { who, at: Date.now() }
    // Right after a switch the theme is the other agent's; any later change is someone's choice in Settings
    if (Date.now() - was.current.at < 900 && !(first && shelf.chosenSince(who, themeName))) { const t = setTimeout(() => shelf.follow(who), 60); return () => clearTimeout(t) }
    shelf.noticed(themeName)
  }, [who, themeName])
  return null
}
