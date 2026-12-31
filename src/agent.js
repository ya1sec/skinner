// Talking to the person's own Hermes. The agent may run on another machine and cannot write here, so its words are
// the transport: it answers with a fenced block, and the block is read out of the chat like any other text.
import { host, surfaceModelSwitchConfirm } from '@hermes/plugin-sdk'
import { palette } from './recipe.js'
import REFERENCE from './reference.md'

const BLOCK = /```skinner(-refs)?\s*\n([\s\S]*?)```/g
/** -> { recipe, refs, words, broken } from an answer. */
export const readAnswer = (text) => {
  const out = { recipe: null, refs: null, words: String(text ?? '').replace(BLOCK, '').replace(/\n{3,}/g, '\n\n').trim(), broken: '' }
  for (const [, kind, body] of String(text ?? '').matchAll(BLOCK)) try { const j = JSON.parse(body); if (kind) out.refs = (Array.isArray(j) ? j : j.references ?? []).slice(0, 24); else out.recipe = j } catch (e) { out.broken = String(e.message ?? e).slice(0, 160) }
  return out
}
const SKILL = (name) => `If you have the skill skinner:${name}, load it with skill_view and follow it. If you do not, what is below is enough.`
const listed = (refs) => refs.map((r, i) => `${i + 1}. ${r.title || 'untitled'}${r.url ? ` ${r.url}` : ''}${r.kind === 'image' ? ' (picture attached)' : ''}${r.why ? ` - ${r.why}` : ''}`).join('\n')
const small = (recipe) => JSON.stringify(recipe)

export const ASK = {
  find: ({ words, refs, more }) => `Find visual references for how I want my Hermes to look: ${words || 'more like the ones I kept'}

---
This comes from Skinner, where I am making a skin for this app. ${SKILL('find-references')}
${refs.length ? `I already have:\n${listed(refs)}\n` : ''}${more ? 'Bring different ones from before; do not repeat any.\n' : ''}Look for real things with a strong visual idea: print, objects, instruments, packaging, signage, places, screens. Prefer museums, archives and makers' own pages over image boards. Open each page and check that it is what you say it is. Eight to twelve.
Answer with one or two sentences, then this block, and nothing after it. image must be a direct https address of a picture that loads.
\`\`\`skinner-refs
[{ "title": "", "url": "https://page", "image": "https://picture", "why": "what a skin could take from it, in a few words" }]
\`\`\``,
  make: ({ words, refs, measured, draft }) => `Make a Hermes skin from ${refs.length ? 'these references' : 'this'}${words ? `: ${words}` : '.'}

---
This comes from Skinner, where I am making a skin for this app. ${SKILL('extract-taste')}
${refs.length ? `References:\n${listed(refs)}\nLook at every picture and open every link before deciding. ` : ''}Find the one idea that makes ${refs.length ? 'them' : 'it'} recognisable and build on that; a skin that could have come from anywhere is a failure. Take its proportions, edges, type and restraint, not only its colors.
${measured?.length ? `Colors measured from the pictures, by area: ${measured.map((m) => `${m.hex} ${Math.round(m.share * 100)}%`).join(', ')}\n` : ''}${draft ? `A first draft made from those colors alone, to beat: ${small(draft)}\n` : ''}
${REFERENCE}
Answer with one or two sentences on the idea, then the whole recipe, and nothing after it.
\`\`\`skinner
{ ... }
\`\`\``,
  change: ({ words, points, recipe, reads }) => `${points.length ? `About ${points.join(' and ')}: ` : ''}${words}

---
This comes from Skinner, about the skin "${recipe.name}". ${SKILL('refine-taste')}
Change what I said is off and nothing else. If it can be read two ways, take the stronger one and say which. The recipe as it is now:
${small(recipe)}
What the rest works out to: light ${small(palette(recipe, 'light'))} dark ${small(palette(recipe, 'dark'))}
${reads.length ? `Does not read well at the moment: ${reads.join('; ')}\n` : ''}
${REFERENCE}
Answer with one sentence on what you changed, then only the fields that change, in the same shape, and nothing after it. null puts a field back to being worked out.
\`\`\`skinner
{ ... }
\`\`\``
}

/** The agent a new chat goes to: the one in front. Requests only reach the machine this window works on, so an agent in front that lives on another one gives way to this machine's own. */
export const frontAgent = () => { const { focusedSessionProfile: name, focusedSessionOwner: owner, connectionId } = host.state, at = owner?.get()?.connectionId, here = connectionId?.get(); return (!(at && here && at !== here) && name.get()) || 'default' }
/** What an agent works with when nothing is picked. */
export const usualModel = async (profile) => { const r = await host.request('model.options', { profile, explicit_only: true }); return { model: r?.model ?? '', provider: r?.provider ?? '' } }
const usualLevel = async (profile) => (await host.request('config.get', { key: 'reasoning', profile }).catch(() => null))?.value
/** A pick is for the agent it was made with: another one may not have that model. */
export const pickFor = (pick, profile) => pick && (pick.agent ?? profile) === profile ? pick : undefined
const same = (a, b) => a?.model === b?.model && a?.provider === b?.provider && (a?.effort ?? '') === (b?.effort ?? '')
/** Hermes answered, and the answer is no: say it about the model instead of the connection. */
const refused = (m, e) => typeof e?.code === 'number' ? Object.assign(new Error(String(e.data?.detail || (/\s/.test(e.message) && e.message) || 'Pick another one.')), { model: m.model }) : e
/** Gives a chat that is already there another model. --session keeps it to this chat: without it Hermes may save it as the default. False when it costs more and the person said no. */
const switchChat = async (sid, m) => {
  const put = (key, value, more) => host.request('config.set', { session_id: sid, key, value, ...more }).catch((e) => { throw refused(m, e) })
  const model = (more) => put('model', `${m.model}${m.provider ? ` --provider ${m.provider}` : ''} --session`, more), r = await model()
  if (r?.confirm_required && !await surfaceModelSwitchConfirm({ model: m.model, confirmMessage: r.confirm_message, failureMessage: 'The model stays as it was.', requestConfirmed: () => model({ confirm_expensive_model: true }) })) return false
  if (m.effort) await put('reasoning', m.effort)
  return true
}

/** One conversation per skin, kept in Hermes like any other so it can be opened and read. */
export const makeAgent = (ctx, shelf, on) => {
  const live = new Map()   // running session id -> { id, tries }
  const calls = new Map()   // skin id -> the message on its way, so Stop also holds before Hermes has it
  const start = async (id) => {
    const s = shelf.skin(id), chat = s.session; let pick = pickFor(s.model, chat?.profile ?? frontAgent()), back
    if (chat?.stored) try { back = await host.request('session.resume', { session_id: chat.stored, profile: chat.profile }) } catch (e) { if (typeof e?.code !== 'number') throw e }   // an answer means it is gone, or on another backend: begin again. No answer means not connected
    if (back?.session_id) {
      const keep = (model) => shelf.change(id, { session: { ...chat, model } })
      if (pick && !(same(pick, chat.model) && [undefined, pick.model].includes(back.info?.model))) { if (await switchChat(back.session_id, pick.effort || !chat.model?.effort ? pick : { ...pick, effort: await usualLevel(chat.profile) })) keep(pick); else shelf.change(id, { model: chat.model }) }
      // Nothing picked any more: the chat goes back to what its agent uses now
      if (!pick && chat.model) { const usual = await usualModel(chat.profile), effort = await usualLevel(chat.profile); if (usual.model && await switchChat(back.session_id, { ...usual, effort })) keep(undefined) }
      return back.session_id
    }
    const profile = frontAgent(); pick = pickFor(s.model, profile)
    const model = pick && { model: pick.model, provider: pick.provider, ...(pick.effort && { reasoning_effort: pick.effort }) }
    // Hermes takes a chat with the same title for the same chat, so a second skin of one name gets a number
    const title = `Skinner: ${shelf.recipeOf(id)?.name ?? s.words?.slice(0, 40) ?? 'a new skin'}`; let r
    for (let n = 1; n < 30; n++) { r = await host.request('session.create', { title: n > 1 ? `${title} ${n}` : title, profile, ...model }).catch((e) => { throw pick && /model|provider/i.test(`${e?.message} ${e?.data?.reason}`) ? refused(pick, e) : e }); if (!r.message_count && !Object.values(shelf.get().skins).some((k) => k.id !== id && k.session?.stored === (r.stored_session_id ?? r.session_id))) break }
    shelf.change(id, { session: { stored: r.stored_session_id ?? r.session_id, profile, model: pick } })
    return r.session_id
  }
  const send = async (id, text, pictures = [], tries = 0) => {
    const call = {}, stopped = () => calls.get(id) !== call; calls.set(id, call)
    on.status(id, { busy: true, doing: 'Asking your Hermes', trouble: '', said: '' })
    try {
      const sid = await start(id); if (stopped()) return
      live.set(sid, { id, tries })
      const sent = []
      for (const p of pictures) sent.push(await host.request('image.attach_bytes', { session_id: sid, content_base64: p.data, filename: p.name }))
      if (stopped()) return
      const said = { session_id: sid, text }, held = sent.filter((r) => r?.path && r.mime).map((r) => ({ path: r.path, mime: r.mime }))
      // 0.23 only sends a picture that is named again with the message. A backend that does not know the word takes the plain message, with the pictures it already holds.
      if (held.length) await host.request('prompt.submit', { ...said, submission_id: crypto.randomUUID(), attachments: held }).catch((e) => { if (/invalid|unknown|unexpected|4000|4094/i.test(`${e?.code} ${e?.message ?? e}`)) return host.request('prompt.submit', said); throw e })
      else await host.request('prompt.submit', said)
    } catch (e) { if (!stopped()) on.status(id, { busy: false, trouble: e?.model ? `${e.model} cannot be used here. ${e.message.slice(0, 200)}` : `Your Hermes could not be reached. ${String(e?.message ?? e).slice(0, 140)}` }) }
  }
  ctx.onEvent('*', (event) => {
    const turn = live.get(event.session_id), p = event.payload ?? {}
    // A skin written in any other chat is offered, never opened or put on by itself
    if (!turn) { if (event.type === 'message.complete' && String(p.text).includes('```skinner\n')) { const { recipe } = readAnswer(p.text); if (recipe?.name && (recipe.colors?.light?.ground || recipe.colors?.dark?.ground)) on.found(recipe) } return }
    const { id } = turn
    if (event.type === 'tool.start') on.status(id, { busy: true, doing: { browser: 'Looking at a page', web: 'Searching the web', vision: 'Looking at a picture', skill: 'Reading how to do this', terminal: 'Measuring' }[/^(browser|web|vision|skill|terminal)/.exec(p.name ?? '')?.[1]] ?? 'Working on it' })
    if (event.type === 'message.delta') on.status(id, { busy: true, doing: 'Writing it down' })
    if (event.type === 'approval.request' || event.type === 'clarify.request') on.status(id, { busy: true, asks: true, doing: 'Your Hermes has a question for you' })
    if (event.type === 'error') { live.delete(event.session_id); on.status(id, { busy: false, asks: false, trouble: String(p.message ?? 'Something went wrong.').slice(0, 200) }) }
    if (event.type === 'message.complete') {
      const answer = readAnswer(p.text)
      if (p.status === 'error' || p.status === 'interrupted') { live.delete(event.session_id); return on.status(id, { busy: false, asks: false, trouble: p.status === 'error' ? `Your Hermes could not finish that${shelf.skin(id)?.model ? ` with ${shelf.skin(id).model.model}` : ''}. Its chat says why.` : '' }) }
      let problem = answer.broken && `the block is not valid JSON (${answer.broken})`
      if (!problem && (answer.recipe || answer.refs)) try { on.answer(id, answer) } catch (e) { problem = String(e.message ?? e) }
      if (problem && !turn.tries) return void send(id, `That could not be used: ${problem}. Send the same answer again with the block put right.`, [], 1)
      live.delete(event.session_id)
      on.status(id, { busy: false, asks: false, doing: '', trouble: problem ? 'The answer could not be read as a skin. Ask again, or open the chat.' : '', said: answer.recipe && !problem ? '' : answer.words.slice(0, 600) })
    }
  })
  const asked = new Map()   // the last thing said per skin, so it can be said again
  return {
    ask: (id, kind, facts, pictures) => { asked.set(id, [ASK[kind](facts), pictures]); return send(id, ...asked.get(id)) },
    again: (id) => asked.has(id) && send(id, ...asked.get(id)),
    stop: async (id) => { calls.delete(id); for (const [sid, t] of live) if (t.id === id) { live.delete(sid); try { await host.request('session.interrupt', { session_id: sid }) } catch { /* already over */ } } on.status(id, { busy: false, asks: false, doing: '' }) },
    read: (id) => { const s = shelf.skin(id)?.session; if (s) host.openSession(s.stored, { profile: s.profile }) }
  }
}
