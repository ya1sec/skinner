// Which model works on a skin. The menu is Hermes' own; a pick belongs to this skin's chat and never becomes the default.
import { createElement as h, useEffect, useState } from 'react'
import { host, useValue, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, ModelCatalogMenu, ModelMenuCloseContext, reasoningEffortLabel } from '@hermes/plugin-sdk'
import { frontAgent, usualModel } from './agent.js'

/** `frontAgent`, kept up to date. */
export const useFront = () => { useValue(host.state.focusedSessionOwner); useValue(host.state.connectionId); useValue(host.state.focusedSessionProfile); return frontAgent() }
const plain = (model) => String(model).split('/').pop()

const heard = new Map()   // agent -> its usual model, so the name is there at once the next time

export const ModelPicker = ({ pick, profile, onPick }) => {
  const [open, setOpen] = useState(false), [, again] = useState(0), usual = heard.get(profile) ?? { model: '', provider: '' }
  // A page that is open before Hermes has connected gets no answer yet, so it asks again, ever more slowly
  useEffect(() => { let timer, pause = 1000, here = true; const ask = () => usualModel(profile).then((m) => { heard.set(profile, m); if (here) again((n) => n + 1) }, () => { if (here) timer = setTimeout(ask, pause = Math.min(pause * 1.5, 60000)) }); void ask(); return () => { here = false; clearTimeout(timer) } }, [profile])
  const on = pick ?? usual, effort = pick?.effort ?? '', put = (model, provider, level) => onPick({ agent: profile, model, provider, ...(level && { effort: level }) })
  const controller = {
    allowSpeed: false, current: { model: on.model, provider: on.provider, effort, fast: false }, presetFor: () => ({}),
    select: (model, provider) => put(model, provider, effort), applyPreset: (preset, row) => put(row.model, row.provider, preset.effort),
    setOptions: (patch, row) => patch.effort !== undefined && put(row.model, row.provider, patch.effort)
  }
  const name = on.model ? plain(on.model) : 'Model', level = effort && reasoningEffortLabel(effort)
  return h(DropdownMenu, { modal: false, open, onOpenChange: setOpen },
    h(DropdownMenuTrigger, { asChild: true }, h('button', { type: 'button', className: 'sk-quiet sk-model', 'aria-label': `Model: ${name}${level ? ` ${level}` : ''}`, title: on.model ? `${on.model}${pick ? '' : ', what this agent uses'}` : 'Model' }, h('span', null, name), level && h('small', null, level), h('svg', { width: 10, height: 10, viewBox: '0 0 10 10', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M2.5 4 5 6.5 7.5 4' })))),
    h(DropdownMenuContent, { align: 'start', className: 'w-72 p-0' }, h(ModelMenuCloseContext.Provider, { value: () => setOpen(false) },
      h(ModelCatalogMenu, { controller, profile, request: host.request, footer: pick && h(DropdownMenuItem, { onSelect: () => onPick(null) }, usual.model ? `Back to ${plain(usual.model)}` : 'Back to what this agent uses') }))))
}
