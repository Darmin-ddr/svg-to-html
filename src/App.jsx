import { useState, useRef, useEffect, useCallback } from 'react'
import { generateHTML } from './generateHTML'
import './App.css'

const DEFAULT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
  <defs>
    <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#c8f55a" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#5af5c8" stop-opacity="0.1"/>
    </linearGradient>
  </defs>
  <rect width="400" height="240" fill="#0e0f11" rx="12"/>
  <rect width="400" height="240" fill="url(#g1)" rx="12"/>
  <circle cx="200" cy="110" r="50" fill="none" stroke="#c8f55a" stroke-width="1.5" stroke-dasharray="6 4" opacity="0.6"/>
  <circle cx="200" cy="110" r="30" fill="#c8f55a" opacity="0.1"/>
  <text x="200" y="115" text-anchor="middle" font-size="13" fill="#c8f55a" font-family="monospace" font-weight="500">SVG listo</text>
  <text x="200" y="195" text-anchor="middle" font-size="11" fill="#555a6e" font-family="monospace">Pega tu código en el editor</text>
</svg>`

function IconDownload() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  )
}

function IconCopy() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  )
}

function IconCheck() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}

function isValidSVG(code) {
  if (!code.trim()) return false
  try {
    const doc = new DOMParser().parseFromString(code, 'image/svg+xml')
    return !doc.querySelector('parsererror')
  } catch { return false }
}

// Pan+zoom hook for the preview
function usePanZoom(enabled) {
  const ref = useRef(null)
  const state = useRef({ scale: 1, tx: 0, ty: 0, dragging: false, sx: 0, sy: 0, ltx: 0, lty: 0, lastDist: null })

  const apply = useCallback(() => {
    const { scale, tx, ty } = state.current
    if (ref.current) {
      ref.current.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`
    }
  }, [])

  const zoomAt = useCallback((cx, cy, factor) => {
    const s = state.current
    const ns = Math.min(20, Math.max(0.05, s.scale * factor))
    const ratio = ns / s.scale
    s.tx = cx - ratio * (cx - s.tx)
    s.ty = cy - ratio * (cy - s.ty)
    s.scale = ns
    apply()
  }, [apply])

  const reset = useCallback(() => {
    const s = state.current
    s.scale = 1; s.tx = 0; s.ty = 0
    apply()
  }, [apply])

  useEffect(() => {
    if (!enabled) return
    const el = ref.current?.parentElement
    if (!el) return

    const onWheel = e => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.12 : 1/1.12)
    }
    const onDown = e => {
      if (e.button !== 0) return
      const s = state.current
      s.dragging = true; s.sx = e.clientX; s.sy = e.clientY; s.ltx = s.tx; s.lty = s.ty
      el.style.cursor = 'grabbing'
    }
    const onMove = e => {
      const s = state.current
      if (!s.dragging) return
      s.tx = s.ltx + e.clientX - s.sx
      s.ty = s.lty + e.clientY - s.sy
      apply()
    }
    const onUp = () => {
      state.current.dragging = false
      el.style.cursor = 'grab'
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('mousedown', onDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    el.style.cursor = 'grab'

    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('mousedown', onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [enabled, apply, zoomAt])

  return { ref, reset, zoomAt }
}

function IconFile() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  )
}

function readSVGFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.name.endsWith('.svg') && file.type !== 'image/svg+xml') {
      reject(new Error('El archivo debe ser .svg'))
      return
    }
    const reader = new FileReader()
    reader.onload = e => resolve({ content: e.target.result, name: file.name.replace(/\.svg$/i, '') })
    reader.onerror = () => reject(new Error('Error al leer el archivo'))
    reader.readAsText(file)
  })
}

export default function App() {
  const [svg, setSvg] = useState(DEFAULT_SVG)
  const [title, setTitle] = useState('')
  const [bg, setBg] = useState('#ffffff')
  const [tab, setTab] = useState('editor')
  const [copied, setCopied] = useState(false)
  const [draggingOver, setDraggingOver] = useState(false)
  const [fileError, setFileError] = useState('')
  const fileInputRef = useRef(null)

  const loadFile = useCallback(async (file) => {
    setFileError('')
    try {
      const { content, name } = await readSVGFile(file)
      setSvg(content)
      if (!title) setTitle(name)
    } catch (e) {
      setFileError(e.message)
      setTimeout(() => setFileError(''), 3000)
    }
  }, [title])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDraggingOver(false)
    const file = e.dataTransfer.files[0]
    if (file) loadFile(file)
  }, [loadFile])

  const onDragOver = (e) => { e.preventDefault(); setDraggingOver(true) }
  const onDragLeave = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDraggingOver(false) }

  const valid = isValidSVG(svg)
  const html = generateHTML(svg, title, bg)

  const { ref: innerRef, reset: resetZoom, zoomAt } = usePanZoom(tab === 'preview')

  const download = () => {
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = (title || 'diagrama') + '.html'
    a.click()
    URL.revokeObjectURL(url)
  }

  const copy = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const zoomIn = () => {
    const el = innerRef.current?.parentElement
    if (!el) return
    const r = el.getBoundingClientRect()
    zoomAt(r.width / 2, r.height / 2, 1.3)
  }
  const zoomOut = () => {
    const el = innerRef.current?.parentElement
    if (!el) return
    const r = el.getBoundingClientRect()
    zoomAt(r.width / 2, r.height / 2, 1 / 1.3)
  }

  const tabs = ['editor', 'preview', 'código']

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <span className="logo-mark" aria-hidden="true">◈</span>
          <h1 className="logo-text">SVG<span className="logo-arrow">→</span>HTML</h1>
        </div>
        <div className="header-actions">
          <button className="btn-secondary" onClick={() => copy(svg)}>
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? 'Copiado' : 'Copiar SVG'}
          </button>
          <button className="btn-primary" onClick={download} disabled={!valid}>
            <IconDownload />
            Descargar .html
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="tabs">
        {tabs.map(t => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
        {!valid && svg.trim() && (
          <span className="invalid-badge">SVG inválido</span>
        )}
      </nav>

      {/* Content */}
      <main className="content">

        {/* EDITOR */}
        {tab === 'editor' && (
          <div
            className={`editor-pane ${draggingOver ? 'drop-active' : ''}`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
          >
            {draggingOver && (
              <div className="drop-overlay">
                <div className="drop-message">
                  <span className="drop-icon">⬇</span>
                  Suelta el archivo .svg aquí
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".svg,image/svg+xml"
              style={{ display: 'none' }}
              onChange={e => { if (e.target.files[0]) loadFile(e.target.files[0]); e.target.value = '' }}
            />

            <div className="field">
              <div className="field-label-row">
                <label className="field-label">Código SVG</label>
                <button className="btn-file" onClick={() => fileInputRef.current?.click()}>
                  <IconFile /> Abrir archivo
                </button>
              </div>
              {fileError && <span className="file-error">{fileError}</span>}
              <textarea
                className={`code-input ${!valid && svg.trim() ? 'error' : ''}`}
                value={svg}
                onChange={e => setSvg(e.target.value)}
                spellCheck={false}
                placeholder="Arrastra un .svg aquí, abre un archivo, o pega el código…"
              />
            </div>

            <div className="row-fields">
              <div className="field flex-1">
                <label className="field-label">Título de la página</label>
                <input
                  className="text-input"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Diagrama SVG"
                />
              </div>
              <div className="field">
                <label className="field-label">Fondo</label>
                <div className="color-picker-wrap">
                  <input
                    type="color"
                    value={bg}
                    onChange={e => setBg(e.target.value)}
                    className="color-input"
                  />
                  <span className="color-hex">{bg}</span>
                </div>
              </div>
            </div>

            <div className="editor-actions">
              <button className="btn-primary" onClick={download} disabled={!valid}>
                <IconDownload /> Descargar .html
              </button>
              <button className="btn-secondary" onClick={() => copy(html)} disabled={!valid}>
                {copied ? <IconCheck /> : <IconCopy />}
                {copied ? 'Copiado' : 'Copiar HTML'}
              </button>
            </div>

            <div className="tip">
              <span className="tip-label">tip</span>
              Arrastra un .svg directamente sobre esta ventana para cargarlo al instante. El HTML generado incluye zoom y arrastre — sin dependencias.
            </div>
          </div>
        )}

        {/* PREVIEW */}
        {tab === 'preview' && (
          <div className="preview-pane">
            <div className="preview-canvas" style={{ background: bg }}>
              <div ref={innerRef} className="preview-inner">
                {valid
                  ? <div dangerouslySetInnerHTML={{ __html: svg }} />
                  : <div className="preview-empty">
                      <span>Pega un SVG válido<br/>en el Editor</span>
                    </div>
                }
              </div>
            </div>

            {valid && (
              <div className="preview-toolbar">
                <button className="zoom-btn" onClick={zoomIn} title="Zoom in">+</button>
                <button className="zoom-btn" onClick={zoomOut} title="Zoom out">−</button>
                <button className="zoom-btn" onClick={resetZoom} title="Restablecer">⊙</button>
                <span className="zoom-hint">Rueda · Arrastrar · Pellizco</span>
              </div>
            )}
          </div>
        )}

        {/* CÓDIGO */}
        {tab === 'código' && (
          <div className="code-pane">
            <div className="code-header">
              <span className="code-title">HTML generado</span>
              <div className="code-actions">
                <button className="btn-secondary sm" onClick={() => copy(html)}>
                  {copied ? <IconCheck /> : <IconCopy />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
                <button className="btn-primary sm" onClick={download} disabled={!valid}>
                  <IconDownload /> Descargar
                </button>
              </div>
            </div>
            <pre className="html-preview">{html}</pre>
          </div>
        )}
      </main>
    </div>
  )
}
