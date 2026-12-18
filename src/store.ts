import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CVDoc } from './types'
import { normalizeDoc, sampleDoc } from './defaults'

/** Older versions kept everything in localStorage; migrated once into the folder. */
const LEGACY_DOCS_KEY = 'cvgen.docs.v1'
const ACTIVE_KEY = 'cvgen.active.v1'
const HISTORY_LIMIT = 150
const COALESCE_MS = 900
const SAVE_DELAY = 400

export const CV_FOLDER = 'lebenslaeufe/'

interface State {
  ready: boolean
  docs: CVDoc[]
  activeId: string
  past: CVDoc[]
  future: CVDoc[]
  lastKey: string | null
  lastTime: number
}

type Action =
  | { type: 'load'; docs: CVDoc[] }
  | { type: 'update'; fn: (d: CVDoc) => CVDoc; key?: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'activate'; id: string }
  | { type: 'add'; doc: CVDoc }
  | { type: 'remove'; id: string }
  | { type: 'rename'; id: string; name: string }

function replaceActive(s: State, doc: CVDoc): CVDoc[] {
  return s.docs.map((d) => (d.id === s.activeId ? doc : d))
}

function reducer(s: State, a: Action): State {
  if (a.type === 'load') {
    const saved = localStorage.getItem(ACTIVE_KEY)
    const activeId = a.docs.some((d) => d.id === saved) ? saved! : a.docs[0].id
    return { ...s, ready: true, docs: a.docs, activeId, past: [], future: [] }
  }
  const cur = s.docs.find((d) => d.id === s.activeId) ?? s.docs[0]
  switch (a.type) {
    case 'update': {
      const next = { ...a.fn(cur), updatedAt: Date.now() }
      const now = Date.now()
      const coalesce = a.key != null && a.key === s.lastKey && now - s.lastTime < COALESCE_MS
      return {
        ...s,
        docs: replaceActive(s, next),
        past: coalesce ? s.past : [...s.past, cur].slice(-HISTORY_LIMIT),
        future: [],
        lastKey: a.key ?? null,
        lastTime: now,
      }
    }
    case 'undo': {
      if (!s.past.length) return s
      const prev = s.past[s.past.length - 1]
      return {
        ...s,
        docs: replaceActive(s, prev),
        past: s.past.slice(0, -1),
        future: [cur, ...s.future],
        lastKey: null,
      }
    }
    case 'redo': {
      if (!s.future.length) return s
      const [next, ...rest] = s.future
      return { ...s, docs: replaceActive(s, next), past: [...s.past, cur], future: rest, lastKey: null }
    }
    case 'activate':
      return { ...s, activeId: a.id, past: [], future: [], lastKey: null }
    case 'add':
      return { ...s, docs: [...s.docs, a.doc], activeId: a.doc.id, past: [], future: [], lastKey: null }
    case 'remove': {
      const docs = s.docs.filter((d) => d.id !== a.id)
      if (!docs.length) docs.push(sampleDoc())
      const activeId = docs.some((d) => d.id === s.activeId) ? s.activeId : docs[0].id
      return { ...s, docs, activeId, past: activeId === s.activeId ? s.past : [], future: [] }
    }
    case 'rename':
      return {
        ...s,
        docs: s.docs.map((d) => (d.id === a.id ? { ...d, name: a.name, updatedAt: Date.now() } : d)),
      }
  }
}

const initial: State = { ready: false, docs: [], activeId: '', past: [], future: [], lastKey: null, lastTime: 0 }

function legacyDocs(): CVDoc[] {
  try {
    const raw = localStorage.getItem(LEGACY_DOCS_KEY)
    return raw ? (JSON.parse(raw) as CVDoc[]).map(normalizeDoc) : []
  } catch {
    return []
  }
}

async function api(method: string, path = '', body?: unknown) {
  const res = await fetch(`/api/cvs${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`${method} ${path || '/'}: ${res.status} ${await res.text()}`)
  return res.json()
}

/** Embeds the photo, so every file in the folder is self-contained. */
async function portable(doc: CVDoc): Promise<CVDoc> {
  const photo = await toDataUrl(doc.basics.photo).catch(() => '')
  return photo === doc.basics.photo ? doc : { ...doc, basics: { ...doc.basics, photo } }
}

export function useDocs() {
  const [state, dispatch] = useReducer(reducer, initial)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  /** last version written to disk, per id; anything else is dirty */
  const saved = useRef(new Map<string, CVDoc>())
  const timer = useRef<number | undefined>(undefined)
  const docsRef = useRef(state.docs)
  docsRef.current = state.docs

  // ---- load from the folder (once) ----
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      let docs: CVDoc[]
      try {
        docs = ((await api('GET')) as CVDoc[]).map(normalizeDoc)
        docs.forEach((d) => saved.current.set(d.id, d))
        if (!docs.length) {
          // first start: take over what the browser had, else the example
          const legacy = legacyDocs()
          docs = legacy.length ? legacy : [sampleDoc()]
        }
        docs.sort((a, b) => a.name.localeCompare(b.name, 'de'))
      } catch (e) {
        console.error(e)
        setSaveError('Der Speicher-Ordner ist nicht erreichbar. Starte die App mit ./run.sh.')
        docs = legacyDocs()
        if (!docs.length) docs = [sampleDoc()]
      }
      if (!cancelled) dispatch({ type: 'load', docs })
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // ---- save changed documents to the folder ----
  const flush = useCallback(async () => {
    const docs = docsRef.current
    const known = saved.current
    const dirty = docs.filter((d) => known.get(d.id) !== d)
    const removed = [...known.keys()].filter((id) => !docs.some((d) => d.id === id))
    if (!dirty.length && !removed.length) return
    setSaving(true)
    try {
      for (const d of dirty) {
        await api('PUT', `/${d.id}`, await portable(d))
        known.set(d.id, d)
      }
      for (const id of removed) {
        await api('DELETE', `/${id}`)
        known.delete(id)
      }
      localStorage.removeItem(LEGACY_DOCS_KEY) // migration done
      setSaveError(null)
    } catch (e) {
      console.error(e)
      setSaveError('Speichern im Ordner fehlgeschlagen. Läuft die App noch (./run.sh)?')
    } finally {
      setSaving(false)
    }
  }, [])

  useEffect(() => {
    if (!state.ready) return
    localStorage.setItem(ACTIVE_KEY, state.activeId)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, SAVE_DELAY)
  }, [state.docs, state.activeId, state.ready, flush])

  // last chance when the tab is closed
  useEffect(() => {
    const onHide = () => {
      for (const d of docsRef.current)
        if (saved.current.get(d.id) !== d)
          fetch(`/api/cvs/${d.id}`, { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
    }
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [])

  const doc = state.docs.find((d) => d.id === state.activeId) ?? state.docs[0]
  const update = useCallback((fn: (d: CVDoc) => CVDoc, key?: string) => dispatch({ type: 'update', fn, key }), [])

  return {
    ready: state.ready,
    docs: state.docs,
    doc,
    update,
    undo: useCallback(() => dispatch({ type: 'undo' }), []),
    redo: useCallback(() => dispatch({ type: 'redo' }), []),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    activate: useCallback((id: string) => dispatch({ type: 'activate', id }), []),
    add: useCallback((d: CVDoc) => dispatch({ type: 'add', doc: d }), []),
    remove: useCallback((id: string) => dispatch({ type: 'remove', id }), []),
    rename: useCallback((id: string, name: string) => dispatch({ type: 'rename', id, name }), []),
    saveError,
    saving,
  }
}

export type DocsApi = ReturnType<typeof useDocs>

/** Small persisted UI preference. */
export function usePref<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`cvgen.pref.${key}`)
      return raw == null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })
  useEffect(() => {
    localStorage.setItem(`cvgen.pref.${key}`, JSON.stringify(v))
  }, [key, v])
  return [v, setV] as const
}

export async function toDataUrl(src: string): Promise<string> {
  if (!src || src.startsWith('data:')) return src
  const blob = await (await fetch(src)).blob()
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsDataURL(blob)
  })
}
