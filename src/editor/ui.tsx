import {
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { GripVertical } from 'lucide-react'

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label?: ReactNode
  hint?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`field ${className ?? ''}`}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  ...rest
}: { value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <input className="input pii" value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  rows?: number
  placeholder?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  // auto-grow
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      className="input textarea pii"
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          title={o.title}
          className={o.value === value ? 'on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: ReactNode
  hint?: ReactNode
}) {
  return (
    <label className="toggle-row">
      <span className="toggle-text">
        <span>{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      <input type="checkbox" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="slider-row">
      <span className="slider-head">
        <span>{label}</span>
        <span className="mono">
          {Number.isInteger(step) ? value : value.toFixed(step < 0.1 ? 2 : 1)}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  )
}

export function IconButton({
  title,
  onClick,
  children,
  active,
  danger,
  disabled,
  className,
}: {
  title: string
  onClick?: () => void
  children: ReactNode
  active?: boolean
  danger?: boolean
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      className={`icon-btn ${active ? 'active' : ''} ${danger ? 'danger' : ''} ${className ?? ''}`}
      title={title}
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

export interface DropTarget {
  /** insert before this item; null = at the end of the group */
  beforeId: string | null
  group: string
}

/** Reorders by id; used by every sortable list. */
export function moveById<T extends { id: string }>(arr: T[], id: string, beforeId: string | null): T[] {
  const item = arr.find((x) => x.id === id)
  if (!item) return arr
  const rest = arr.filter((x) => x.id !== id)
  const i = beforeId ? rest.findIndex((x) => x.id === beforeId) : -1
  rest.splice(i < 0 ? rest.length : i, 0, item)
  return rest
}

function computeTarget(root: HTMLElement, dragId: string, y: number): DropTarget | null {
  const own = (el: Element) => el.closest('[data-sort-root]') === root
  let zones = [...root.querySelectorAll<HTMLElement>('[data-sort-zone]')].filter(own)
  if (!zones.length) zones = [root]
  // zone under the pointer, otherwise the nearest one
  let zone = zones[0]
  let best = Infinity
  for (const z of zones) {
    const r = z.getBoundingClientRect()
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
    if (d < best) {
      best = d
      zone = z
    }
  }
  const items = [...zone.querySelectorAll<HTMLElement>('[data-sort-id]')].filter(
    (el) => own(el) && el.dataset.sortId !== dragId,
  )
  const before = items.find((el) => {
    const r = el.getBoundingClientRect()
    return y < r.top + r.height / 2
  })
  return { beforeId: before?.dataset.sortId ?? null, group: zone.dataset.sortZone ?? '' }
}

/**
 * Pointer-based sorting (mouse, touch, pen). Drag starts after a few pixels of
 * movement, so a plain click on a row still works. Lists can be split into
 * groups (`zone(group)`); dropping into another group reports that group.
 */
export function useSortable(onDrop: (id: string, target: DropTarget) => void) {
  const [state, setState] = useState<{ id: string; dy: number; target: DropTarget | null } | null>(null)
  const onDropRef = useRef(onDrop)
  onDropRef.current = onDrop

  const start = (id: string) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    const t = e.target as HTMLElement
    if (!t.closest('[data-sort-handle]') && t.closest('button, input, select, textarea, a, label')) return
    const root = e.currentTarget.closest<HTMLElement>('[data-sort-root]')
    if (!root) return
    const sx = e.clientX
    const sy = e.clientY
    let active = false
    let target: DropTarget | null = null

    const move = (ev: PointerEvent) => {
      if (!active) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return
        active = true
        document.body.classList.add('is-sorting')
        window.getSelection()?.removeAllRanges()
      }
      ev.preventDefault()
      target = computeTarget(root, id, ev.clientY)
      setState({ id, dy: ev.clientY - sy, target })
    }
    const end = (commit: boolean) => () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      document.body.classList.remove('is-sorting')
      if (active) {
        // the pointerup is followed by a click on the row – swallow it
        const swallow = (ce: MouseEvent) => {
          ce.stopPropagation()
          ce.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
        if (commit && target) onDropRef.current(id, target)
      }
      setState(null)
    }
    const onUp = end(true)
    const onCancel = end(false)
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
  }

  const tgt = state?.target
  return {
    dragging: state?.id ?? null,
    /** grip icon; also starts a drag */
    handle: (id: string) => (
      <span
        className="drag-handle"
        data-sort-handle
        title="Ziehen zum Verschieben"
        onPointerDown={start(id)}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={16} />
      </span>
    ),
    /** props for a list item; `wholeRow` lets the entire row start a drag */
    item: (id: string, wholeRow = false) => ({
      'data-sort-id': id,
      'data-drop': tgt && tgt.beforeId === id && state?.id !== id ? 'above' : undefined,
      'data-dragging': state?.id === id ? 'true' : undefined,
      style: state?.id === id ? { transform: `translateY(${state.dy}px)`, zIndex: 10 } : undefined,
      onPointerDown: wholeRow ? start(id) : undefined,
    }),
    /** props for a group container */
    zone: (group: string) => ({
      'data-sort-zone': group,
      'data-drop-end': tgt && tgt.group === group && tgt.beforeId === null ? 'true' : undefined,
      'data-drop-zone': state && tgt?.group === group ? 'true' : undefined,
    }),
  }
}

/**
 * Keyboard handling for modal dialogs: Escape closes, ⌘P / Ctrl+P runs
 * `onPrint` instead of the app-wide print shortcut (capture phase wins).
 */
export function useModalKeys(onClose: () => void, onPrint?: () => void) {
  const ref = useRef({ onClose, onPrint })
  ref.current = { onClose, onPrint }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        ref.current.onClose()
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p' && ref.current.onPrint) {
        e.preventDefault()
        e.stopImmediatePropagation()
        ref.current.onPrint()
      }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])
}

/** Popover menu that closes on outside click / Escape. */
export function Popover({
  open,
  onClose,
  children,
  align = 'left',
  className,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  align?: 'left' | 'right'
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const t = window.setTimeout(() => window.addEventListener('pointerdown', down))
    window.addEventListener('keydown', key)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div ref={ref} className={`popover popover-${align} ${className ?? ''}`}>
      {children}
    </div>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>
}
