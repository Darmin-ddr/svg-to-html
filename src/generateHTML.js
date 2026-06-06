export function generateHTML(svgCode, title, bg) {
  const safeTitle = (title || 'Diagrama SVG').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: ${bg};
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    #toolbar {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 100;
      display: flex;
      align-items: center;
      gap: 4px;
      background: rgba(0,0,0,0.55);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 10px;
      padding: 6px 8px;
    }
    #toolbar button {
      background: transparent;
      border: none;
      color: #fff;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s;
    }
    #toolbar button:hover { background: rgba(255,255,255,0.12); }
    #zoom-label {
      color: rgba(255,255,255,0.6);
      font-size: 11px;
      font-family: monospace;
      min-width: 38px;
      text-align: center;
      user-select: none;
    }
    #toolbar .sep {
      width: 1px;
      height: 18px;
      background: rgba(255,255,255,0.15);
      margin: 0 2px;
    }
    #hint {
      position: fixed;
      bottom: 14px;
      left: 50%;
      transform: translateX(-50%);
      color: rgba(255,255,255,0.3);
      font-size: 11px;
      font-family: monospace;
      pointer-events: none;
      white-space: nowrap;
      transition: opacity 0.5s;
    }
    #canvas {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      cursor: grab;
    }
    #canvas.grabbing { cursor: grabbing; }
    /* #inner renders at natural SVG size — JS handles all positioning */
    #inner {
      transform-origin: 0 0;
      position: absolute;
      top: 0;
      left: 0;
      display: inline-block;
    }
    #inner svg { display: block; }
  </style>
</head>
<body>
  <div id="toolbar">
    <button id="btn-in" title="Zoom in">+</button>
    <span id="zoom-label">100%</span>
    <button id="btn-out" title="Zoom out">−</button>
    <div class="sep"></div>
    <button id="btn-fit" title="Ajustar a pantalla">⤢</button>
    <button id="btn-reset" title="Tamaño real (1:1)">1:1</button>
  </div>

  <div id="canvas">
    <div id="inner">
${svgCode.trim()}
    </div>
  </div>

  <div id="hint">Rueda: zoom · Arrastrar: mover · Doble clic: zoom ×2 · F: ajustar</div>

  <script>
    const canvas = document.getElementById('canvas');
    const inner = document.getElementById('inner');
    const label = document.getElementById('zoom-label');
    const hint = document.getElementById('hint');

    let scale = 1, tx = 0, ty = 0;
    let dragging = false, startX = 0, startY = 0, lastTx = 0, lastTy = 0;
    let lastDist = null;

    function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

    function applyTransform() {
      inner.style.transform = \`translate(\${tx}px, \${ty}px) scale(\${scale})\`;
      label.textContent = Math.round(scale * 100) + '%';
    }

    function zoomAt(cx, cy, factor) {
      const newScale = clamp(scale * factor, 0.01, 50);
      const ratio = newScale / scale;
      tx = cx - ratio * (cx - tx);
      ty = cy - ratio * (cy - ty);
      scale = newScale;
      applyTransform();
    }

    // Read natural SVG dimensions from attributes or viewBox
    function getSVGNaturalSize() {
      const svgEl = inner.querySelector('svg');
      if (!svgEl) return null;
      let w = parseFloat(svgEl.getAttribute('width'));
      let h = parseFloat(svgEl.getAttribute('height'));
      if (!w || !h) {
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
          const p = vb.trim().split(/[\\s,]+/);
          w = parseFloat(p[2]);
          h = parseFloat(p[3]);
        }
      }
      // Fallback to rendered size at current transform (reset transform first)
      if (!w || !h) {
        const saved = inner.style.transform;
        inner.style.transform = 'none';
        const r = inner.getBoundingClientRect();
        inner.style.transform = saved;
        w = r.width; h = r.height;
      }
      return (w && h) ? { w, h } : null;
    }

    function fitToScreen() {
      const size = getSVGNaturalSize();
      if (!size) return;
      const pad = 40;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      scale = Math.min((cw - pad * 2) / size.w, (ch - pad * 2) / size.h);
      tx = (cw - size.w * scale) / 2;
      ty = (ch - size.h * scale) / 2;
      applyTransform();
    }

    function resetToNative() {
      const size = getSVGNaturalSize();
      if (!size) return;
      scale = 1;
      tx = (canvas.clientWidth  - size.w) / 2;
      ty = (canvas.clientHeight - size.h) / 2;
      applyTransform();
    }

    // Wheel zoom
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });

    // Mouse drag
    canvas.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      dragging = true;
      startX = e.clientX; startY = e.clientY;
      lastTx = tx; lastTy = ty;
      canvas.classList.add('grabbing');
    });
    window.addEventListener('mousemove', e => {
      if (!dragging) return;
      tx = lastTx + e.clientX - startX;
      ty = lastTy + e.clientY - startY;
      applyTransform();
    });
    window.addEventListener('mouseup', () => { dragging = false; canvas.classList.remove('grabbing'); });

    // Touch pinch + drag
    canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        dragging = true;
        startX = e.touches[0].clientX; startY = e.touches[0].clientY;
        lastTx = tx; lastTy = ty; lastDist = null;
      } else if (e.touches.length === 2) {
        dragging = false;
        lastDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      if (e.touches.length === 2) {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (lastDist) {
          const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          const rect = canvas.getBoundingClientRect();
          zoomAt(cx - rect.left, cy - rect.top, dist / lastDist);
        }
        lastDist = dist;
      } else if (e.touches.length === 1 && dragging) {
        tx = lastTx + e.touches[0].clientX - startX;
        ty = lastTy + e.touches[0].clientY - startY;
        applyTransform();
      }
    }, { passive: false });
    canvas.addEventListener('touchend', () => { dragging = false; lastDist = null; });

    // Double click: zoom ×2 at point
    canvas.addEventListener('dblclick', e => {
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, 2);
    });

    // Toolbar
    document.getElementById('btn-in').addEventListener('click', () => {
      zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, 1.3);
    });
    document.getElementById('btn-out').addEventListener('click', () => {
      zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, 1 / 1.3);
    });
    document.getElementById('btn-fit').addEventListener('click', fitToScreen);
    document.getElementById('btn-reset').addEventListener('click', resetToNative);

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === '=' || e.key === '+') zoomAt(canvas.clientWidth/2, canvas.clientHeight/2, 1.2);
      else if (e.key === '-')             zoomAt(canvas.clientWidth/2, canvas.clientHeight/2, 1/1.2);
      else if (e.key === '0')             resetToNative();
      else if (e.key === 'f' || e.key === 'F') fitToScreen();
    });

    setTimeout(() => { hint.style.opacity = '0'; }, 4000);

    // Start fitted to screen
    fitToScreen();
  </script>
</body>
</html>`;
}
