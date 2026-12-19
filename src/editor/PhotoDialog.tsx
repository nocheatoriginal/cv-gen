import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { ImagePlus, RotateCcw, X } from 'lucide-react'
import type { PhotoShape } from '../types'
import { Slider, useModalKeys } from './ui'

const VIEW = 280 // px, crop viewport
const OUT = 640 // px, exported image size

/**
 * Pick an image, then pan (drag) and zoom it into a square crop.
 * Result is a compact JPEG data URL stored inside the CV document.
 */
export function PhotoDialog({
  initial,
  shape,
  onSave,
  onClose,
}: {
  initial: string
  shape: PhotoShape
  onSave: (dataUrl: string) => void
  onClose: () => void
}) {
  const [src, setSrc] = useState(initial)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 }) // offset of image centre from viewport centre, px
  const fileRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  useModalKeys(onClose)

  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    const i = new Image()
    i.onload = () => {
      setImg(i)
      setZoom(1)
      setPos({ x: 0, y: 0 })
    }
    i.src = src
  }, [src])

  useEffect(() => {
    if (!initial) fileRef.current?.click()
  }, [initial])

  // base scale: image covers the viewport
  const base = img ? VIEW / Math.min(img.naturalWidth, img.naturalHeight) : 1
  const scale = base * zoom
  const w = img ? img.naturalWidth * scale : 0
  const h = img ? img.naturalHeight * scale : 0
  const clamp = (p: { x: number; y: number }) => ({
    x: Math.min(Math.max(p.x, -(w - VIEW) / 2), (w - VIEW) / 2),
    y: Math.min(Math.max(p.y, -(h - VIEW) / 2), (h - VIEW) / 2),
  })
  const cp = clamp(pos)

  const onFile = (f: File | undefined) => {
    if (!f) return
    const r = new FileReader()
    r.onload = () => setSrc(r.result as string)
    r.readAsDataURL(f)
  }

  const down = (e: RPointerEvent) => {
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    dragRef.current = { x: e.clientX, y: e.clientY, px: cp.x, py: cp.y }
  }
  const move = (e: RPointerEvent) => {
    const d = dragRef.current
    if (!d) return
    setPos(clamp({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y }))
  }
  const up = () => (dragRef.current = null)

  const save = () => {
    if (!img) return
    const c = document.createElement('canvas')
    c.width = OUT
    c.height = OUT
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, OUT, OUT)
    const k = OUT / VIEW
    const left = VIEW / 2 + cp.x - w / 2
    const top = VIEW / 2 + cp.y - h / 2
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, left * k, top * k, w * k, h * k)
    onSave(c.toDataURL('image/jpeg', 0.88))
  }

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label="Foto bearbeiten">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Foto</span>
            <h3>Zuschneiden</h3>
          </div>
          <button className="icon-btn" onClick={onClose} title="Schließen">
            <X size={18} />
          </button>
        </div>

        <div
          className={`crop-view crop-${shape} ${img ? '' : 'empty'}`}
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={img ? down : undefined}
          onPointerMove={move}
          onPointerUp={up}
          onWheel={(e) => img && setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY * 0.0015)))}
          onClick={img ? undefined : () => fileRef.current?.click()}
        >
          {img ? (
            <img
              src={src}
              alt=""
              draggable={false}
              className="pii-img"
              style={{
                width: w,
                height: h,
                left: VIEW / 2 + cp.x - w / 2,
                top: VIEW / 2 + cp.y - h / 2,
              }}
            />
          ) : (
            <span className="crop-empty">
              <ImagePlus size={28} />
              Bild auswählen
            </span>
          )}
          <div className="crop-mask" />
        </div>
        <p className="field-hint center">Ziehen zum Verschieben · Mausrad oder Regler zum Zoomen</p>

        {img && <Slider label="Zoom" value={zoom} min={1} max={4} step={0.01} onChange={setZoom} />}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />

        <div className="modal-actions">
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={16} /> Anderes Bild
          </button>
          {img && (
            <button
              className="btn ghost"
              onClick={() => {
                setZoom(1)
                setPos({ x: 0, y: 0 })
              }}
            >
              <RotateCcw size={15} /> Zurücksetzen
            </button>
          )}
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn primary" disabled={!img} onClick={save}>
            Übernehmen
          </button>
        </div>
      </div>
    </div>
  )
}
