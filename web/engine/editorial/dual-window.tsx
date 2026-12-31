import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
  Cloud,
  Cpu,
  Link2,
  Link2Off,
  LogIn,
  Monitor,
  NotebookPen,
  PanelsTopLeft,
  Pencil,
  RotateCcw,
  Save,
  Server,
  Sparkles,
} from 'lucide-react'
import type { LandingLocale } from '../apps/web/src/landing/i18n/locale.js'
import { readingDemo } from './developers-copy'

type Access = 'guest' | 'signedIn' | 'declined' | 'connected' | 'disconnected'
type Intent = 'summary' | 'save'
type Model = 'local' | 'cloud'
type Request = 'idle' | 'running' | 'done'
const models = ['local', 'cloud'] as const
const icons = { local: Cpu, cloud: Cloud }

export function DualWindowDemo({ locale }: { locale: LandingLocale }) {
  const copy = readingDemo[locale]
  // A shared connection unlocks both actions. Only an explicit click sends a passage or saves a note.
  const [access, setAccess] = useState<Access>('guest')
  const [intent, setIntent] = useState<Intent | null>(null)
  const [model, setModel] = useState<Model>('local')
  const [request, setRequest] = useState<Request>('idle')
  const [tried, setTried] = useState({ local: false, cloud: false })
  // The open editor, page-local note and last desktop copy belong to this simulation alone.
  const [draft, setDraft] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState('')

  const online = access === 'connected'
  const guest = access === 'guest'
  const pending = online ? null : intent
  const choosing = online && intent === 'summary'
  const editing = draft !== null
  const text = (draft ?? note).trim()
  const current = !!saved && text === saved
  const noteStatus = current ? copy.saved : online ? copy.unsaved : copy.localOnly
  const running = request === 'running'
  const complete = request === 'done'
  const next = tried.local && tried.cloud ? copy.compared : copy.tryOther
  const route = copy[model]
  const accessLabel = {
    guest: copy.unconnected,
    signedIn: copy.signedIn,
    connected: copy.connected,
    declined: copy.declined,
    disconnected: copy.offline,
  }
  const connection = pending ? (guest ? copy.signInNeeded : copy.awaiting) : accessLabel[access]
  const requestLabel = { idle: copy.idle, running: copy.running, done: copy.sent }
  const pcStatus = choosing ? requestLabel[request] : online ? copy.linked : copy.unlinked
  const ConnectionIcon = online ? Link2 : pending ? LogIn : Link2Off
  const ModelIcon = icons[model]

  const summaryAction = useRef<HTMLButtonElement>(null)
  const saveButton = useRef<HTMLButtonElement>(null)
  const noteButton = useRef<HTMLButtonElement>(null)
  const loginButton = useRef<HTMLButtonElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const desktopNote = useRef<HTMLParagraphElement>(null)
  const reply = useRef<HTMLDivElement>(null)
  const focusAfter = useRef<'summary' | 'save' | 'note' | 'login' | 'editor' | null>(null)

  useEffect(() => {
    const key = focusAfter.current
    if (!key) return
    focusAfter.current = null
    const targets = {
      summary: summaryAction,
      save: saveButton,
      note: noteButton,
      login: loginButton,
      editor,
    }
    const target = targets[key]
    target.current?.focus({ preventScroll: true })
    target.current?.scrollIntoView({ block: 'nearest' })
  }, [intent, access, editing, saved])

  useEffect(() => {
    if (!running) return
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1150
    const timer = window.setTimeout(() => {
      setTried((prev) => ({ ...prev, [model]: true }))
      setRequest('done')
    }, delay)
    return () => window.clearTimeout(timer)
  }, [running, model])

  useEffect(() => {
    if (saved) desktopNote.current?.scrollIntoView({ block: 'nearest' })
  }, [saved])
  useEffect(() => {
    if (complete && document.activeElement !== editor.current) {
      reply.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [complete])

  function disconnect() {
    setAccess('disconnected')
    setIntent(null)
    if (running) setRequest('idle')
    focusAfter.current = 'summary'
  }

  function restart() {
    setAccess('guest')
    setIntent(null)
    setDraft(null)
    setNote('')
    setSaved('')
    setModel('local')
    setTried({ local: false, cloud: false })
    setRequest('idle')
    focusAfter.current = null
  }

  function requestAccess(action: Intent) {
    setIntent(action)
    focusAfter.current = online ? action : 'login'
  }

  function authorization(action: Intent) {
    return (
      <div className="rw-auth" role="group" aria-describedby="reader-permission">
        <p className="rw-message" id="reader-permission">
          {guest ? (action === 'summary' ? copy.loginAI : copy.loginSave) : copy.permission}
        </p>
        <button
          type="button"
          className="rw-primary"
          ref={loginButton}
          aria-describedby="reader-permission"
          onClick={() => {
            setAccess(guest ? 'signedIn' : 'connected')
            focusAfter.current = guest ? 'login' : action
          }}
        >
          {guest ? <LogIn size={17} aria-hidden /> : <Link2 size={18} aria-hidden />}
          {guest ? copy.signIn : copy.allow}
        </button>
        <button
          type="button"
          className="rw-text"
          onClick={() => {
            if (!guest) setAccess('declined')
            setIntent(null)
            focusAfter.current = action
          }}
        >
          {guest ? copy.cancelLogin : copy.decline}
        </button>
      </div>
    )
  }

  function save() {
    if (!text || current) return
    setNote(text)
    setDraft(null)
    if (!online) {
      requestAccess('save')
      return
    }
    setSaved(text)
    if (intent === 'save') setIntent(null)
    focusAfter.current = 'note'
  }

  function edit() {
    if (intent === 'save') setIntent(null)
    setDraft(note)
    focusAfter.current = 'editor'
  }

  function summaryControls() {
    if (pending === 'summary') return authorization('summary')
    if (!choosing)
      return (
        <>
          <button
            type="button"
            className="rw-primary"
            ref={summaryAction}
            onClick={() => requestAccess('summary')}
          >
            <Sparkles size={18} aria-hidden />
            {copy.start}
          </button>
          {!online && <span>{copy.preview}</span>}
        </>
      )
    return (
      <>
        <div className="rw-models" role="group" aria-label={copy.choose}>
          {models.map((choice) => {
            const Icon = icons[choice]
            return (
              <button
                type="button"
                key={choice}
                ref={choice === model ? summaryAction : undefined}
                aria-pressed={choice === model}
                onClick={() => {
                  if (choice === model) return
                  setModel(choice)
                  setRequest('idle')
                }}
              >
                <Icon size={17} aria-hidden />
                {copy[choice].name}
              </button>
            )
          })}
        </div>
        <p className="rw-message" id="reader-route">
          {route.detail}
        </p>
        <button
          type="button"
          className="rw-primary"
          aria-disabled={running}
          aria-describedby="reader-route"
          onClick={() => {
            if (!running) setRequest('running')
          }}
        >
          <Sparkles size={17} aria-hidden />
          {running ? copy.running : complete ? copy.repeat : copy.run}
        </button>
      </>
    )
  }

  function noteControls() {
    if (!editing && !note)
      return (
        <div className="rw-add">
          <button className="rw-text" type="button" ref={noteButton} onClick={edit}>
            <Pencil size={16} aria-hidden />
            {copy.add}
          </button>
          {!online && <span>{copy.guestNote}</span>}
        </div>
      )
    return (
      <>
        <div className="rw-label">
          <label htmlFor={editing ? 'reader-note' : undefined}>{copy.note}</label>
          <span>{noteStatus}</span>
          {editing ? (
            <button
              className="rw-text"
              type="button"
              onClick={() => {
                setDraft(null)
                focusAfter.current = 'note'
              }}
            >
              {copy.cancel}
            </button>
          ) : (
            <button className="rw-text" type="button" ref={noteButton} onClick={edit}>
              <Pencil size={14} aria-hidden />
              {copy.edit}
            </button>
          )}
        </div>
        {editing ? (
          <textarea
            ref={editor}
            id="reader-note"
            rows={2}
            maxLength={120}
            value={draft}
            placeholder={copy.placeholder}
            onChange={(e) => setDraft(e.target.value)}
          />
        ) : (
          <p className="rw-note" dir="auto">
            {note}
          </p>
        )}
        {pending === 'save'
          ? authorization('save')
          : (editing || !current) && (
              <div className="rw-actions rw-note-actions">
                {!current && (
                  <button
                    type="button"
                    ref={saveButton}
                    className="rw-save"
                    disabled={!text}
                    onClick={save}
                  >
                    <Save size={17} aria-hidden />
                    {intent === 'save' ? copy.confirm : saved ? copy.update : copy.save}
                  </button>
                )}
                {editing &&
                  (text ? (
                    <button
                      type="button"
                      className="rw-text"
                      onClick={() => {
                        setNote(text)
                        setDraft(null)
                        focusAfter.current = 'note'
                      }}
                    >
                      {copy.apply}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="rw-text"
                      onClick={() => {
                        setDraft(copy.example)
                        editor.current?.focus()
                      }}
                    >
                      {copy.useExample}
                    </button>
                  ))}
              </div>
            )}
      </>
    )
  }

  return (
    <div className="rw" role="region" aria-label={copy.title}>
      <div className="rw-top">
        <div className="rw-connection">
          <ConnectionIcon size={18} aria-hidden />
          <strong>{connection}</strong>
          {online && (
            <button type="button" className="rw-text" onClick={disconnect}>
              {copy.disconnect}
            </button>
          )}
        </div>
        <button type="button" className="rw-text rw-reset" aria-label={copy.reset} onClick={restart}>
          <RotateCcw size={16} aria-hidden />
          <span>{copy.reset}</span>
        </button>
      </div>
      <div className="rw-pair">
        <article className="rw-window rw-web" aria-label={copy.web}>
          <div className="rw-chrome">
            <h3>
              <PanelsTopLeft size={21} aria-hidden />
              {copy.web}
            </h3>
            <span>{guest ? copy.guest : copy.signedIn}</span>
          </div>
          <div className="rw-page">
            <div className="rw-book">
              <BookOpen size={19} aria-hidden />
              <strong>{copy.book}</strong>
              <span>{copy.location}</span>
            </div>
            <blockquote>
              <mark>{copy.passage}</mark>
            </blockquote>
            <div className="rw-actions rw-ai">{summaryControls()}</div>
            {complete && (
              <div className="rw-reply" ref={reply}>
                <strong>
                  {copy.reply} · {route.name}
                </strong>
                <small>{copy.sample}</small>
                <p>{route.summary}</p>
                <div className="rw-next">
                  {next}
                  <a href="#code" className="rw-text">
                    {copy.viewCode}
                  </a>
                </div>
              </div>
            )}
            {noteControls()}
          </div>
        </article>

        <div className="rw-bridge" data-linked={online} aria-hidden>
          <span className={running ? 'rw-out' : ''}>
            {running ? <ArrowRight size={21} /> : <ConnectionIcon size={21} />}
          </span>
        </div>

        <article className="rw-window rw-pc" aria-label={copy.desktop}>
          <div className="rw-chrome">
            <h3>
              <Monitor size={21} aria-hidden />
              {copy.desktop}
            </h3>
            <span>
              <i />
              {copy.online}
            </span>
          </div>
          <div className="rw-page">
            <div className="rw-shelf">
              <img src="/lab/media/coast.webp" width="80" height="100" alt="" />
              <div>
                <strong>{copy.book}</strong>
                <span>{copy.location}</span>
              </div>
            </div>
            <div className="rw-label">
              <strong>{copy.notesHeading}</strong>
              {saved && (
                <span>
                  <CircleCheck size={15} aria-hidden />
                  {current ? copy.received : copy.previous}
                </span>
              )}
            </div>
            {saved ? (
              <p key={saved} ref={desktopNote} className="rw-note" dir="auto">
                {saved}
              </p>
            ) : (
              <div className="rw-empty">
                <NotebookPen size={24} aria-hidden />
                <div>
                  <strong>{copy.empty}</strong>
                  <p>{copy.beforeSave}</p>
                </div>
              </div>
            )}
          </div>
          <div className="rw-runtime">
            <div className="rw-runtime-head">
              <strong>
                <Server size={18} aria-hidden />
                {copy.home}
              </strong>
              <small>{pcStatus}</small>
            </div>
            <dl className="rw-available">
              {models.map((choice) => {
                const Icon = icons[choice]
                const selected = choosing && choice === model
                return (
                  <div key={choice} data-selected={selected}>
                    <dt>
                      <Icon size={19} aria-hidden />
                      {copy[choice].name}
                    </dt>
                    <dd>
                      <Check size={14} strokeWidth={3} aria-hidden />
                      {selected ? copy.inUse : copy[choice].state}
                    </dd>
                  </div>
                )
              })}
            </dl>
            {choosing && (
              <div className="rw-route">
                <span>
                  <PanelsTopLeft size={16} aria-hidden />
                  {copy.selected}
                </span>
                <ArrowRight size={16} aria-hidden />
                <span>
                  <Monitor size={16} aria-hidden />
                  {copy.pc}
                </span>
                <ArrowRight size={16} aria-hidden />
                <span>
                  <ModelIcon size={16} aria-hidden />
                  {route.name}
                </span>
              </div>
            )}
            <p>{choosing ? route.route : online ? copy.granted : copy.standby}</p>
          </div>
        </article>
      </div>
      <div className="sr" role="status" aria-atomic="true">
        {connection}
        {(note || editing) && ' · ' + noteStatus}
        {running && ' · ' + copy.running}
        {complete && ' · ' + route.name + ' · ' + route.summary + ' · ' + next}
        {choosing && !running && !complete && ' · ' + route.detail}
      </div>
      <p className="rw-disclaimer">{copy.simulation}</p>
    </div>
  )
}
