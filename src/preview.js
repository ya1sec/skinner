// Hermes in a frame: real markup kept from the app, dressed in the app's own stylesheets and the skin being made.
import { createElement as h, useEffect, useRef, useState } from 'react'
import { HOOKS } from './hooks.js'
import { statesOf, hasShell, framePage, dressFrame, settleFrame } from './frame.js'

export const shellNow = () => document.documentElement.dataset.shell === 'portal' && hasShell('redesign') ? 'redesign' : 'classic'

/** What a click in the preview is called, from the inside out. */
const NAMES = [
  ["[data-slot='tool-approval-card'], [data-approval-stack]", 'the approval card'], ["[data-slot='clarify-inline']", 'the question card'], ["[class*='aui-error'], [data-slot*='error']", 'the error card'], [HOOKS.MENU, 'the menu'],
  ['button', (e) => `the ${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 24) || 'small'} button`], [HOOKS.CODE, 'code'], ['code', 'code in a sentence'], ['table', 'the table'], [HOOKS.MINE, 'your message'], [HOOKS.THEIRS, 'a reply'],
  ["[data-slot='composer-root'], [data-slot='composer-surface']", 'the message box'], ['[data-roster-key]', 'a row in the bot list'], ["[data-slot='pane-tab']", 'the name at the top'], [HOOKS.FIELD, 'a field'], ["[data-overlay-surface]", 'the settings page'], ["[data-slot='statusbar']", 'the bar at the bottom'], [HOOKS.TOOL, 'the panel beside the chat'], [HOOKS.SIDE, 'the sidebar'], ['[data-chat-surface]', 'the page behind the chat']
]
const nameOf = (el) => { for (const [sel, name] of NAMES) { try { const e = el.closest(sel); if (e) return { name: typeof name === 'function' ? name(e) : name, el: e } } catch { /* a selector this Hermes cannot read */ } } return null }

export const Preview = ({ theme, recipe, mode, state, shell, points, onPoint }) => {
  const box = useRef(null), frame = useRef(null), settled = useRef(null), [size, setSize] = useState(null), [ready, setReady] = useState(null), page = statesOf(shell).find((s) => s.key === state) ?? statesOf(shell)[0]
  useEffect(() => { const el = box.current, o = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight])); o.observe(el); return () => o.disconnect() }, [])
  // A new state is a new page, hidden until it is dressed; a new look only changes its stylesheet
  useEffect(() => { frame.current.srcdoc = framePage(page, [...document.querySelectorAll('link[rel="stylesheet"]:not([data-hermes-theme-font])')].map((l) => l.href)); return () => { settled.current?.(); settled.current = null } }, [page])
  const dress = () => dressFrame(frame.current?.contentDocument, { theme, recipe, mode, shell, state: page.key })
  useEffect(dress, [theme, mode])
  useEffect(() => { if (!points.length) frame.current?.contentDocument?.querySelectorAll('[data-sk-at]').forEach((e) => e.removeAttribute('data-sk-at')) }, [points.length])
  const loaded = () => {
    const doc = frame.current.contentDocument
    dress(); settled.current?.(); settled.current = settleFrame(doc)
    const at = () => doc.querySelectorAll('[data-sk-at]').forEach((e) => e.removeAttribute('data-sk-at'))
    doc.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); const hit = nameOf(e.target); at(); if (hit) { hit.el.setAttribute('data-sk-at', ''); onPoint?.(hit.name) } }, true)
    doc.addEventListener('submit', (e) => e.preventDefault(), true)
    setReady(page)
  }
  const [W, H] = page.size, k = size ? Math.min(size[0] / W, size[1] / H) : 0
  return h('div', { className: 'sk-frame', ref: box }, h('div', { className: 'sk-frame-in', style: { width: W * k, height: H * k, background: (mode === 'dark' && theme.darkColors || theme.colors).background } },
    h('iframe', { ref: frame, sandbox: 'allow-same-origin', title: `${page.label} in ${recipe.name}`, tabIndex: -1, onLoad: loaded, style: { width: W, height: H, transform: `scale(${k})` }, 'data-ready': ready === page || undefined })))
}
