import { useEffect, useRef, useState } from 'react';

/**
 * Freeform signature pad (canvas, pointer events: mouse, touch, pen).
 * Includes a "type instead" mode as an accessible alternative for keyboard users.
 * Emits a PNG data URL via onChange ('' when cleared).
 */
export default function SignaturePad({ id, value, onChange, onBlur, invalid, describedBy, label }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const [mode, setMode] = useState('draw');
  const [typed, setTyped] = useState('');
  const [hasInk, setHasInk] = useState(!!value);

  const ctx = () => canvasRef.current.getContext('2d');

  // Size the backing store for crisp lines on high-DPI screens, and restore any saved value.
  useEffect(() => {
    const c = canvasRef.current;
    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = r.width * dpr;
      c.height = r.height * dpr;
      const g = ctx();
      g.scale(dpr, dpr);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = '#1d3b8b';
      g.lineWidth = 2.4;
      if (value) {
        const img = new Image();
        img.onload = () => g.drawImage(img, 0, 0, r.width, r.height);
        img.src = value;
      }
    };
    resize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const pos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const start = (e) => {
    e.preventDefault();
    canvasRef.current.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
    const g = ctx();
    g.beginPath();
    g.arc(last.current.x, last.current.y, 1.1, 0, Math.PI * 2);
    g.fillStyle = '#1d3b8b';
    g.fill();
  };
  const move = (e) => {
    if (!drawing.current) return;
    const p = pos(e);
    const g = ctx();
    g.beginPath();
    g.moveTo(last.current.x, last.current.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    last.current = p;
  };
  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    setHasInk(true);
    onChange(canvasRef.current.toDataURL('image/png'));
  };

  const clear = () => {
    const c = canvasRef.current;
    ctx().clearRect(0, 0, c.width, c.height);
    setHasInk(false);
    setTyped('');
    onChange('');
  };

  const renderTyped = (text) => {
    setTyped(text);
    const c = canvasRef.current;
    const r = c.getBoundingClientRect();
    const g = ctx();
    g.clearRect(0, 0, c.width, c.height);
    if (!text.trim()) {
      setHasInk(false);
      onChange('');
      return;
    }
    g.fillStyle = '#1d3b8b';
    g.font = `italic 34px "Segoe Script", "Brush Script MT", "Snell Roundhand", cursive`;
    g.textBaseline = 'middle';
    g.fillText(text, 18, r.height / 2, r.width - 36);
    setHasInk(true);
    onChange(c.toDataURL('image/png'));
  };

  return (
    <div className={`sigpad ${invalid ? 'is-invalid' : ''}`}>
      <div className="sigpad-modes" role="group" aria-label={`${label} input method`}>
        <button type="button" className={mode === 'draw' ? 'active' : ''} aria-pressed={mode === 'draw'} onClick={() => { setMode('draw'); clear(); }}>
          ✍ Draw
        </button>
        <button type="button" className={mode === 'type' ? 'active' : ''} aria-pressed={mode === 'type'} onClick={() => { setMode('type'); clear(); }}>
          ⌨ Type instead
        </button>
      </div>
      <div className="sigpad-canvas-wrap">
        <canvas
          ref={canvasRef}
          id={mode === 'draw' ? id : undefined}
          className="sigpad-canvas"
          role="img"
          aria-label={hasInk ? `${label}: signature added` : `${label}: signature area, draw with mouse, finger or pen`}
          tabIndex={mode === 'draw' ? 0 : -1}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onPointerDown={mode === 'draw' ? start : undefined}
          onPointerMove={mode === 'draw' ? move : undefined}
          onPointerUp={mode === 'draw' ? end : undefined}
          onPointerCancel={mode === 'draw' ? end : undefined}
          onBlur={onBlur}
          style={{ touchAction: 'none' }}
        />
        {!hasInk && mode === 'draw' && <span className="sigpad-placeholder" aria-hidden="true">Sign here</span>}
        <span className="sigpad-line" aria-hidden="true" />
      </div>
      {mode === 'type' && (
        <input
          id={id}
          className="input"
          placeholder="Type your full name"
          value={typed}
          onChange={(e) => renderTyped(e.target.value)}
          onBlur={onBlur}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
      )}
      <div className="sigpad-foot">
        <span className="hint">{hasInk ? '✓ Signature captured' : 'Use your mouse, finger or stylus'}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={clear} disabled={!hasInk}>
          Clear
        </button>
      </div>
    </div>
  );
}
