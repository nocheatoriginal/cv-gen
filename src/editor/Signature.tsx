import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { ChevronRight, Eraser, PenLine, Trash2, Upload, X } from 'lucide-react'
import type { CVDoc, Signature } from '../types'
import { signatureDate } from '../cv/blocks'
import { Field, IconButton, Segmented, TextInput, Toggle, useModalKeys } from './ui'

type Update = (fn: (d: CVDoc) => CVDoc, key?: string) => void

const INKS = { black: '#1b1c20', blue: '#1f4fbf' } as const
type Ink = keyof typeof INKS

const PAD_W = 520
const PAD_H = 180

/**
 * Turns any drawing or photo of a signature into a tightly cropped PNG with a
 * transparent background: light pixels become transparent, dark ones ink.
 */
function toInkPng(src: CanvasImageSource, w: number, h: number, ink: string): string | null {
  const scale = Math.min(1, 1400 / w)
  const cw = Math.round(w * scale)
  const ch = Math.round(h * scale)
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, cw, ch)
  ctx.drawImage(src, 0, 0, cw, ch)
  const data = ctx.getImageData(0, 0, cw, ch)
  const px = data.data
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16))
  let minX = cw
  let minY = ch
  let maxX = -1
  let maxY = -1
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
    // paper (bright) → transparent, ink (dark) → opaque; soft edge in between
    const a = Math.max(0, Math.min(255, (205 - lum) * 2.2))
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = a
    if (a > 40) {
      const p = i / 4
      const x = p % cw
      const y = (p - x) / cw
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) return null
  ctx.putImageData(data, 0, 0)
  const pad = 6
  const x0 = Math.max(0, minX - pad)
  const y0 = Math.max(0, minY - pad)
  const x1 = Math.min(cw, maxX + pad)
  const y1 = Math.min(ch, maxY + pad)
  const out = document.createElement('canvas')
  out.width = x1 - x0
  out.height = y1 - y0
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
  return out.toDataURL('image/png')
}

/** Crops a drawing (transparent canvas) to its strokes, keeping their colours. */
function cropDrawing(c: HTMLCanvasElement): string | null {
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height)
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
  if (maxX < 0) return null
  const pad = 8
  const x0 = Math.max(0, minX - pad)
  const y0 = Math.max(0, minY - pad)
  const out = document.createElement('canvas')
  out.width = Math.min(width, maxX + pad) - x0
  out.height = Math.min(height, maxY + pad) - y0
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
  return out.toDataURL('image/png')
}

function SignatureDialog({ onSave, onClose }: { onSave: (png: string) => void; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number; mx: number; my: number } | null>(null)
  const [ink, setInk] = useState<Ink>('blue')
  const [empty, setEmpty] = useState(true)
  useModalKeys(onClose)

  useEffect(() => {
    const c = canvas.current!
    const dpr = window.devicePixelRatio || 1
    c.width = PAD_W * dpr
    c.height = PAD_H * dpr
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }, [])

  const pos = (e: RPointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * PAD_W, y: ((e.clientY - r.top) / r.height) * PAD_H }
  }
  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* pointer already gone */
    }
    const p = pos(e)
    last.current = { ...p, mx: p.x, my: p.y }
    const ctx = canvas.current!.getContext('2d')!
    ctx.fillStyle = INKS[ink]
    ctx.beginPath()
    ctx.arc(p.x, p.y, 1.3, 0, Math.PI * 2)
    ctx.fill()
    setEmpty(false)
  }
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    const l = last.current
    if (!l) return
    const ctx = canvas.current!.getContext('2d')!
    const coalesced = e.nativeEvent.getCoalescedEvents?.()
    const events = coalesced?.length ? coalesced : [e.nativeEvent]
    for (const ev of events) {
      const p = pos(ev as unknown as RPointerEvent)
      const mx = (l.x + p.x) / 2
      const my = (l.y + p.y) / 2
      // faster strokes get thinner, like a real pen
      const speed = Math.hypot(p.x - l.x, p.y - l.y)
      ctx.strokeStyle = INKS[ink]
      ctx.lineWidth = Math.max(1.4, 3 - speed * 0.06)
      ctx.beginPath()
      ctx.moveTo(l.mx, l.my)
      ctx.quadraticCurveTo(l.x, l.y, mx, my)
      ctx.stroke()
      Object.assign(l, { x: p.x, y: p.y, mx, my })
    }
  }
  const up = () => (last.current = null)

  const clear = () => {
    const c = canvas.current!
    c.getContext('2d')!.clearRect(0, 0, PAD_W, PAD_H)
    setEmpty(true)
  }

  const save = () => {
    const png = cropDrawing(canvas.current!)
    if (png) onSave(png)
  }

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-label="Unterschrift zeichnen">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Unterschrift</span>
            <h3>Zeichnen</h3>
          </div>
          <button className="icon-btn" onClick={onClose} title="Schließen">
            <X size={18} />
          </button>
        </div>
        <div className="sig-pad-wrap">
          <canvas
            ref={canvas}
            className="sig-pad"
            style={{ aspectRatio: `${PAD_W} / ${PAD_H}` }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
          <span className="sig-pad-line" />
          {empty && <span className="sig-pad-hint">Hier mit Maus, Trackpad oder Stift unterschreiben</span>}
        </div>
        <div className="sig-pad-tools">
          <Segmented<Ink>
            value={ink}
            onChange={setInk}
            options={[
              { value: 'blue', label: 'Blau' },
              { value: 'black', label: 'Schwarz' },
            ]}
          />
          <span className="field-hint">Die Farbe gilt für neue Striche.</span>
        </div>
        <div className="modal-actions">
          <button className="btn ghost" onClick={clear} disabled={empty}>
            <Eraser size={15} /> Leeren
          </button>
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn primary" disabled={empty} onClick={save}>
            Übernehmen
          </button>
        </div>
      </div>
    </div>
  )
}

export function SignatureEditor({ doc, update, back }: { doc: CVDoc; update: Update; back: () => void }) {
  const s = doc.signature
  const [drawing, setDrawing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Signature>, key?: string) =>
    update((d) => ({ ...d, signature: { ...d.signature, ...patch } }), key)

  const upload = (f: File | undefined) => {
    if (!f) return
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      const png = toInkPng(img, img.naturalWidth, img.naturalHeight, INKS.black)
      URL.revokeObjectURL(url)
      if (!png) return setError('Auf dem Bild wurde keine Unterschrift erkannt.')
      setError(null)
      set({ image: png, visible: true })
    }
    img.onerror = () => setError('Das Bild konnte nicht gelesen werden.')
    img.src = url
  }

  return (
    <div className="panel-body">
      <button className="crumb" onClick={back}>
        Abschnitte <ChevronRight size={14} />
      </button>
      <h2 className="panel-title">Unterschrift</h2>
      <p className="muted small">
        In Deutschland endet ein Lebenslauf oft mit Ort, Datum und Unterschrift. Ohne Bild bleibt die Linie frei, dann kannst
        du auf dem Ausdruck von Hand unterschreiben.
      </p>

      <Toggle checked={s.visible} onChange={(v) => set({ visible: v })} label="Am Ende des Lebenslaufs anzeigen" />

      <div className="sig-preview">
        {s.image ? <img className="pii-img" src={s.image} alt="Unterschrift" /> : <span className="muted small">Noch keine Unterschrift</span>}
      </div>
      <div className="sig-actions">
        <button className="btn" onClick={() => setDrawing(true)}>
          <PenLine size={15} /> Zeichnen
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()} title="Foto oder Scan einer Unterschrift auf weißem Papier">
          <Upload size={15} /> Bild hochladen
        </button>
        {s.image && (
          <IconButton title="Unterschrift entfernen" danger onClick={() => set({ image: '' })}>
            <Trash2 size={17} />
          </IconButton>
        )}
      </div>
      <p className="field-hint">
        Beim Hochladen wird das Papier automatisch entfernt. Am besten eignet sich ein Foto mit dunklem Stift auf weißem Papier.
      </p>
      {error && <p className="c-error small">{error}</p>}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          upload(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <div className="grid-2">
        <Field label="Ort">
          <TextInput value={s.place} onChange={(v) => set({ place: v }, 'sig.place')} placeholder="z. B. Berlin" />
        </Field>
        <Field label="Datum" hint="Leer = immer das heutige Datum">
          <TextInput value={s.date} onChange={(v) => set({ date: v }, 'sig.date')} placeholder={signatureDate({ ...doc, signature: { ...s, date: '' } })} />
        </Field>
      </div>
      <Toggle checked={s.showName} onChange={(v) => set({ showName: v })} label="Name unter der Linie" />

      {drawing && (
        <SignatureDialog
          onClose={() => setDrawing(false)}
          onSave={(png) => {
            set({ image: png, visible: true })
            setDrawing(false)
          }}
        />
      )}
    </div>
  )
}
