// What Hermes itself does with a theme before any stylesheet runs: palette slots become variables on <html>.
// Copied in behavior from apps/desktop/src/themes/context.tsx (applyTheme), only for the preview; the real app does its own.
export const themeVars = (theme, mode) => {
  const c = mode === 'dark' ? theme.darkColors : theme.colors, dark = mode === 'dark'
  return {
    'color-scheme': mode, '--theme-foreground': c.foreground, '--theme-primary': c.primary, '--theme-secondary': c.secondary, '--theme-accent-soft': c.accent, '--theme-midground': c.midground, '--theme-warm': c.primary,
    '--theme-background-seed': c.background, '--theme-sidebar-seed': c.sidebarBackground, '--theme-card-seed': c.card, '--theme-elevated-seed': c.popover, '--theme-bubble-seed': c.userBubble,
    '--theme-mix-chrome': dark ? '74%' : '92%', '--theme-mix-sidebar': '100%', '--theme-mix-card': dark ? '38%' : '22%', '--theme-mix-elevated': dark ? '46%' : '28%', '--theme-mix-bubble': dark ? '46%' : '0%',
    '--dt-primary-foreground': c.primaryForeground, '--dt-secondary-foreground': c.secondaryForeground, '--dt-accent-foreground': c.accentForeground, '--dt-border': c.border, '--dt-input': c.input, '--dt-ring': c.ring, '--dt-muted': c.muted,
    '--dt-midground-foreground': c.midgroundForeground, '--dt-primary-solid': c.primary, '--dt-primary-solid-foreground': '#fcfcfc', '--dt-composer-ring': c.composerRing, '--dt-destructive': c.destructive, '--dt-destructive-foreground': c.destructiveForeground,
    '--dt-sidebar-border': c.sidebarBorder, '--dt-user-bubble-border': c.userBubbleBorder, '--dt-font-sans': theme.typography.fontSans, '--dt-font-mono': theme.typography.fontMono, '--noise-opacity-mul': dark ? 'calc(0.04 / 0.21)' : 'calc(0.34 / 0.21)'
  }
}
