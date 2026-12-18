import { Languages } from 'lucide-react'
import type { CVDoc, DateFormat, Design, HeadingStyle, Lang, PhotoShape, SkillStyle, TemplateId } from '../types'
import { COLOR_PRESETS, DEFAULT_DESIGN, FONTS, TEMPLATE_DEFAULTS, TEMPLATES, translateHeadings } from '../defaults'
import { formatDate } from '../cv/format'
import { Field, Segmented, Slider, TextInput, Toggle } from './ui'

type Update = (fn: (d: CVDoc) => CVDoc, key?: string) => void

function Thumb({ id }: { id: TemplateId }) {
  return (
    <div className={`thumb thumb-${id}`} aria-hidden>
      <i className="t-head" />
      <i className="t-side" />
      <i className="t-main">
        <b />
        <b />
        <b />
        <b />
      </i>
    </div>
  )
}

export function DesignTab({ doc, update }: { doc: CVDoc; update: Update }) {
  const d = doc.design
  const set = (patch: Partial<Design>, key?: string) => update((x) => ({ ...x, design: { ...x.design, ...patch } }), key)
  const twoCol = TEMPLATES.find((t) => t.id === d.template)?.twoColumn

  return (
    <div className="panel-body">
      <span className="eyebrow">Aussehen</span>
      <h2 className="panel-title">Design</h2>

      <section className="group">
        <h3 className="group-title">Vorlage</h3>
        <div className="tpl-grid">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              className={`tpl-card ${d.template === t.id ? 'on' : ''}`}
              onClick={() => set({ template: t.id, ...TEMPLATE_DEFAULTS[t.id] })}
              style={{ ['--t-accent' as string]: d.accent, ['--t-side' as string]: d.sidebarBg }}
            >
              <Thumb id={t.id} />
              <span className="tpl-name">{t.name}</span>
              <span className="tpl-desc">{t.desc}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="group">
        <h3 className="group-title">Farben</h3>
        <div className="swatches">
          {COLOR_PRESETS.map((c) => (
            <button
              key={c.name}
              title={c.name}
              className={`swatch ${d.accent === c.accent && d.sidebarBg === c.sidebar ? 'on' : ''}`}
              style={{ background: `linear-gradient(135deg, ${c.sidebar} 50%, ${c.accent} 50%)` }}
              onClick={() => set({ accent: c.accent, sidebarBg: c.sidebar })}
            />
          ))}
        </div>
        <div className="grid-2">
          <label className="color-field">
            <input type="color" value={d.accent} onChange={(e) => set({ accent: e.target.value }, 'd.accent')} />
            <span>
              <span className="field-label">Akzent</span>
              <span className="mono small">{d.accent}</span>
            </span>
          </label>
          <label className="color-field">
            <input type="color" value={d.sidebarBg} onChange={(e) => set({ sidebarBg: e.target.value }, 'd.side')} />
            <span>
              <span className="field-label">Fläche</span>
              <span className="mono small">{d.sidebarBg}</span>
            </span>
          </label>
        </div>
      </section>

      <section className="group">
        <h3 className="group-title">Schrift</h3>
        <div className="grid-2">
          <Field label="Text">
            <select className="input select" value={d.bodyFont} onChange={(e) => set({ bodyFont: e.target.value })}>
              {FONTS.map((f) => (
                <option key={f.id} value={f.id} style={{ fontFamily: f.family }}>
                  {f.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Überschriften & Name">
            <select className="input select" value={d.headingFont} onChange={(e) => set({ headingFont: e.target.value })}>
              {FONTS.map((f) => (
                <option key={f.id} value={f.id} style={{ fontFamily: f.family }}>
                  {f.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Slider label="Schriftgröße" value={d.fontSize} min={7.5} max={12} step={0.25} unit=" pt" onChange={(v) => set({ fontSize: v }, 'd.fs')} />
        <Slider label="Zeilenabstand" value={d.lineHeight} min={1.15} max={1.8} step={0.05} onChange={(v) => set({ lineHeight: v }, 'd.lh')} />
      </section>

      <section className="group">
        <h3 className="group-title">Abstände & Layout</h3>
        <Slider label="Seitenrand" value={d.margin} min={8} max={24} step={1} unit=" mm" onChange={(v) => set({ margin: v }, 'd.m')} />
        <Slider label="Abstand zwischen Abschnitten" value={d.sectionGap} min={2} max={14} step={0.5} unit=" mm" onChange={(v) => set({ sectionGap: v }, 'd.sg')} />
        <Slider label="Abstand zwischen Einträgen" value={d.entryGap} min={1} max={8} step={0.5} unit=" mm" onChange={(v) => set({ entryGap: v }, 'd.eg')} />
        {twoCol && (
          <Slider label="Breite Seitenspalte" value={d.sideWidth} min={24} max={44} step={1} unit=" %" onChange={(v) => set({ sideWidth: v }, 'd.sw')} />
        )}
      </section>

      <section className="group">
        <h3 className="group-title">Überschriften</h3>
        <Segmented<HeadingStyle>
          value={d.headingStyle}
          onChange={(v) => set({ headingStyle: v })}
          options={[
            { value: 'underline', label: 'Linie' },
            { value: 'bar', label: 'Balken' },
            { value: 'boxed', label: 'Box' },
            { value: 'plain', label: 'Schlicht' },
          ]}
        />
        <Toggle checked={d.uppercaseHeadings} onChange={(v) => set({ uppercaseHeadings: v })} label="Großbuchstaben" />
      </section>

      <section className="group">
        <h3 className="group-title">Fähigkeiten & Sprachen</h3>
        <Segmented<SkillStyle>
          value={d.skillStyle}
          onChange={(v) => set({ skillStyle: v })}
          options={[
            { value: 'dots', label: 'Punkte' },
            { value: 'bars', label: 'Balken' },
            { value: 'text', label: 'Text' },
            { value: 'chips', label: 'Chips' },
          ]}
        />
      </section>

      <section className="group">
        <h3 className="group-title">Foto</h3>
        <Segmented<PhotoShape>
          value={d.photoShape}
          onChange={(v) => set({ photoShape: v })}
          options={[
            { value: 'circle', label: 'Rund' },
            { value: 'rounded', label: 'Abgerundet' },
            { value: 'square', label: 'Eckig' },
          ]}
        />
        <Slider label="Größe" value={d.photoSize} min={20} max={60} step={1} unit=" mm" onChange={(v) => set({ photoSize: v }, 'd.ps')} />
        <Toggle
          checked={doc.basics.photoVisible}
          onChange={(v) => update((x) => ({ ...x, basics: { ...x.basics, photoVisible: v } }))}
          label="Foto anzeigen"
          hint={doc.basics.photo ? undefined : 'Noch kein Foto – solange wird ein Platzhalter angezeigt. Hochladen unter Schreiben → Grunddaten.'}
        />
      </section>

      <LanguageGroup doc={doc} update={update} />

      <section className="group">
        <h3 className="group-title">Details</h3>
        <Toggle checked={d.showIcons} onChange={(v) => set({ showIcons: v })} label="Icons bei Kontaktdaten" />
        <Toggle checked={d.linkUnderline} onChange={(v) => set({ linkUnderline: v })} label="Links unterstreichen" />
        <Toggle checked={d.highlightSummary} onChange={(v) => set({ highlightSummary: v })} label="Profil-Text farbig hinterlegen" />
        <button
          className="btn ghost full"
          onClick={() => set({ ...DEFAULT_DESIGN, template: d.template, ...TEMPLATE_DEFAULTS[d.template] })}
        >
          Design zurücksetzen
        </button>
      </section>
    </div>
  )
}

function LanguageGroup({ doc, update }: { doc: CVDoc; update: Update }) {
  const d = doc.design
  const sample = { start: '2025-03' }
  return (
    <section className="group">
      <h3 className="group-title">Sprache & Datum</h3>
      <p className="muted small">
        Die Sprache steuert Monatsnamen und den Text für laufende Einträge. Mit dem Button setzt du alle Standard-Überschriften in diese Sprache.
        Jede Überschrift kannst du außerdem einzeln im Abschnitt ändern.
      </p>
      <div className="lang-row">
        <Segmented<Lang>
          value={doc.lang}
          onChange={(lang) => update((x) => ({ ...x, lang }))}
          options={[
            { value: 'de', label: 'Deutsch' },
            { value: 'en', label: 'English' },
          ]}
        />
        <button className="btn" onClick={() => update((x) => translateHeadings(x, x.lang))} title="Alle Überschriften auf Standard dieser Sprache setzen">
          <Languages size={15} /> Überschriften übersetzen
        </button>
      </div>
      <div className="grid-2">
        <Field label="Datumsformat">
          <select className="input select" value={d.dateFormat} onChange={(e) => update((x) => ({ ...x, design: { ...x.design, dateFormat: e.target.value as DateFormat } }))}>
            {(['MM/YYYY', 'MM.YYYY', 'MMM YYYY', 'MMMM YYYY', 'YYYY'] as DateFormat[]).map((f) => (
              <option key={f} value={f}>
                {formatDate(sample.start, f, doc.lang)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Text für „bis heute“">
          <TextInput
            value={doc.labels.present}
            onChange={(v) => update((x) => ({ ...x, labels: { ...x.labels, present: v } }), 'labels.present')}
          />
        </Field>
      </div>
    </section>
  )
}
