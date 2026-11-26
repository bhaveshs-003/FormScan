import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import PageSvg from '../components/PageSvg';
import { BrandMark, Spinner } from '../components/ui';
import { PAGE_H, PAGE_W } from '../lib/sampleForm';
import { latestVersion, useStore } from '../lib/store';
import { isEmptyValue, validateField } from '../lib/utils';

// Public, login-free form rendered as the original scanned image with inputs overlaid.

const draftKey = (shareId, version) => `formscan-draft-${shareId}-v${version}`;
const pct = (v, total) => `${(v / total) * 100}%`;

function emptyValue(f) {
  if (f.type === 'checkbox') return [];
  if (f.type === 'table') return Array.from({ length: f.rows }, () => f.columns.map(() => ''));
  return '';
}

// Compact canvas-only signature pad designed for overlay use.
function OverlaySigPad({ value, onChange, onBlur, invalid, label }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const [hasInk, setHasInk] = useState(!!value);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = rect.width * dpr;
    c.height = rect.height * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#1d3b8b';
    g.lineWidth = 2;
    if (value) {
      const img = new Image();
      img.onload = () => g.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = value;
    }
  }, []);

  const getPos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const startDraw = (e) => {
    e.preventDefault();
    canvasRef.current.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = getPos(e);
  };
  const moveDraw = (e) => {
    if (!drawing.current) return;
    const p = getPos(e);
    const g = canvasRef.current.getContext('2d');
    g.beginPath();
    g.moveTo(last.current.x, last.current.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    last.current = p;
  };
  const endDraw = () => {
    if (!drawing.current) return;
    drawing.current = false;
    setHasInk(true);
    onChange(canvasRef.current.toDataURL('image/png'));
    onBlur();
  };
  const clear = () => {
    const c = canvasRef.current;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    setHasInk(false);
    onChange('');
  };

  return (
    <div className={`overlay-sigpad${invalid ? ' is-invalid' : ''}`}>
      <canvas
        ref={canvasRef}
        className="overlay-sigpad-canvas"
        aria-label={hasInk ? `${label}: signature added` : `${label}: draw your signature`}
        onPointerDown={startDraw}
        onPointerMove={moveDraw}
        onPointerUp={endDraw}
        onPointerCancel={endDraw}
        onBlur={onBlur}
      />
      {!hasInk && <span className="overlay-sigpad-hint" aria-hidden="true">Draw signature</span>}
      {hasInk && (
        <button type="button" className="overlay-sigpad-clear" onClick={clear} title="Clear signature">✕</button>
      )}
    </div>
  );
}

// Renders a single field's interactive control overlaid on the form image.
function FieldImageInput({ f, value, onChange, onBlur, error }) {
  const id = `ri-${f.id}`;
  const invalid = !!error;

  const boxStyle = {
    position: 'absolute',
    left: pct(f.x, PAGE_W),
    top: pct(f.y, PAGE_H),
    width: pct(f.w, PAGE_W),
    height: pct(f.h, PAGE_H),
  };

  if (f.type === 'radio' || f.type === 'checkbox') {
    const isCheck = f.type === 'checkbox';
    const sel = isCheck ? (value || []) : value;
    return (
      <>
        {(f.optionBoxes || []).map((o) => {
          const checked = isCheck ? sel.includes(o.label) : sel === o.label;
          return (
            <label
              key={o.label}
              title={o.label}
              className="respond-opt"
              style={{ position: 'absolute', left: pct(o.cx, PAGE_W), top: pct(o.cy, PAGE_H) }}
            >
              <input
                type={isCheck ? 'checkbox' : 'radio'}
                name={id}
                value={o.label}
                checked={checked}
                className="sr-only"
                onChange={(e) => {
                  if (isCheck) {
                    onChange(e.target.checked ? [...sel, o.label] : sel.filter((x) => x !== o.label));
                  } else {
                    onChange(o.label);
                  }
                  onBlur();
                }}
              />
              {checked && (
                isCheck
                  ? <span className="respond-check-fill" aria-hidden="true">✓</span>
                  : <span className="respond-radio-fill" aria-hidden="true" />
              )}
            </label>
          );
        })}
      </>
    );
  }

  if (f.type === 'table') {
    let cx = f.x;
    const colXs = (f.colW || []).map((w) => { const x = cx; cx += w; return x; });
    const rows = value?.length ? value : Array.from({ length: f.rows }, () => f.columns.map(() => ''));
    return (
      <>
        {rows.map((row, r) =>
          row.map((cell, c) => (
            <input
              key={`${r}-${c}`}
              className="respond-input"
              value={cell || ''}
              aria-label={`${f.columns[c]}, row ${r + 1}`}
              aria-invalid={invalid || undefined}
              onChange={(e) => {
                const next = rows.map((rr, ri) =>
                  ri === r ? rr.map((v, ci) => (ci === c ? e.target.value : v)) : rr,
                );
                onChange(next);
              }}
              onBlur={onBlur}
              style={{
                position: 'absolute',
                left: pct(colXs[c] + 4, PAGE_W),
                top: pct(f.y + f.headerH + r * f.rowH + 4, PAGE_H),
                width: pct(f.colW[c] - 8, PAGE_W),
                height: pct(f.rowH - 8, PAGE_H),
              }}
            />
          ))
        )}
      </>
    );
  }

  if (f.type === 'signature') {
    return (
      <div className="respond-sig-wrap" style={boxStyle}>
        <OverlaySigPad
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          invalid={invalid}
          label={f.label}
        />
      </div>
    );
  }

  if (f.type === 'textarea') {
    return (
      <textarea
        id={id}
        className="respond-input"
        aria-label={f.label}
        aria-invalid={invalid || undefined}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        style={{ ...boxStyle }}
      />
    );
  }

  // text and date
  return (
    <input
      id={id}
      type={f.type === 'date' ? 'date' : 'text'}
      className="respond-input"
      aria-label={f.label}
      aria-invalid={invalid || undefined}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      style={{ ...boxStyle }}
    />
  );
}

function Shell({ children, title, wide }) {
  return (
    <div className="public-page">
      <main id="main" className={`public-main${wide ? ' public-main--wide' : ''}`}>
        {children}
      </main>
      <footer className="public-footer">
        <BrandMark size={18} /> Powered by <strong>FormScan</strong>
        {title && <span className="muted"> · {title}</span>}
      </footer>
    </div>
  );
}

export default function Respondent() {
  const { shareId } = useParams();
  const { state, addResponse } = useStore();
  const form = state.forms.find((f) => f.shareId === shareId);
  const version = form ? latestVersion(form) : null;
  const fields = useMemo(() => version?.fields || [], [version]);
  const key = version ? draftKey(shareId, version.version) : null;

  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState({});
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saveState, setSaveState] = useState({ status: 'idle', at: null, restored: false });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const summaryRef = useRef(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    if (!key) {
      const t = setTimeout(() => setLoading(false), 400);
      return () => clearTimeout(t);
    }
    let restored = false;
    let initial = Object.fromEntries(fields.filter((f) => f.type !== 'static').map((f) => [f.id, emptyValue(f)]));
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        initial = { ...initial, ...JSON.parse(raw) };
        restored = true;
      }
    } catch { /* ignore */ }
    setValues(initial);
    setSaveState({ status: restored ? 'saved' : 'idle', at: restored ? Date.now() : null, restored });
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const errors = useMemo(
    () => Object.fromEntries(fields.map((f) => [f.id, validateField(f, values[f.id])])),
    [fields, values],
  );
  const visibleError = (fid) => (touched[fid] || submitAttempted ? errors[fid] : '');

  const setValue = (fid, v) => {
    const next = { ...values, [fid]: v };
    setValues(next);
    setSaveState((s) => ({ ...s, status: 'saving' }));
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
        setSaveState((s) => ({ ...s, status: 'saved', at: Date.now() }));
      } catch {
        setSaveState((s) => ({ ...s, status: 'error' }));
      }
    }, 500);
  };

  const inputs = fields.filter((f) => f.type !== 'static');
  const requiredFields = inputs.filter((f) => f.required);
  const requiredDone = requiredFields.filter((f) => !isEmptyValue(f, values[f.id]) && !errors[f.id]).length;
  const errorList = inputs.filter((f) => errors[f.id]);

  const submit = (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (errorList.length) {
      setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const clean = Object.fromEntries(inputs.map((f) => [f.id, values[f.id]]));
      const r = addResponse(form.id, version.version, clean);
      clearTimeout(saveTimer.current);
      sessionStorage.removeItem(key);
      setSubmitting(false);
      setDone(r);
      window.scrollTo(0, 0);
    }, 900);
  };

  if (loading) {
    return (
      <Shell>
        <div className="public-card center-block" aria-busy="true">
          <Spinner label="Loading form" />
          <p className="muted">Loading form…</p>
        </div>
      </Shell>
    );
  }

  if (!form || !version) {
    return (
      <Shell>
        <div className="public-card center-block">
          <div className="big-icon" aria-hidden="true">🔗</div>
          <h1>Form not found</h1>
          <p className="muted">This link is invalid or the form has been removed. Please check the link with the person who sent it.</p>
        </div>
      </Shell>
    );
  }

  if (!form.linkEnabled) {
    return (
      <Shell title={form.name}>
        <div className="public-card center-block">
          <div className="big-icon" aria-hidden="true">🔒</div>
          <h1>This form is no longer accepting responses</h1>
          <p className="muted">"{form.name}" has been closed by its owner. If you think this is a mistake, please contact the person who shared the link.</p>
        </div>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell title={form.name}>
        <div className="public-card center-block">
          <div className="success-icon" aria-hidden="true">✓</div>
          <h1>Thank you — your response has been submitted</h1>
          <p className="muted">Reference <strong className="mono">{done.ref}</strong> · {new Date(done.submittedAt).toLocaleString('en-GB')}</p>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setDone(null);
              setSubmitAttempted(false);
              setTouched({});
              setValues(Object.fromEntries(inputs.map((f) => [f.id, emptyValue(f)])));
              setSaveState({ status: 'idle', at: null, restored: false });
            }}
          >
            Submit another response
          </button>
        </div>
      </Shell>
    );
  }

  const pages = Array.from({ length: form.pages }, (_, i) => i + 1);

  return (
    <Shell title={form.name} wide>
      <form className="public-card" onSubmit={submit} noValidate>
        <header className="pf-head">
          <h1>{form.name}</h1>
          <p className="muted">Fill in the form below. Fields marked <span className="req">*</span> are required. Your progress is saved in this browser session.</p>
          <div className="pf-meta">
            <div className="pf-progress" aria-label={`${requiredDone} of ${requiredFields.length} required fields complete`}>
              <span style={{ width: `${requiredFields.length ? (requiredDone / requiredFields.length) * 100 : 100}%` }} />
            </div>
            <span className={`autosave autosave-${saveState.status}`} role="status" aria-live="polite">
              {saveState.status === 'saving' && 'Saving…'}
              {saveState.status === 'saved' && `✓ Saved${saveState.at ? ` · ${new Date(saveState.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
              {saveState.status === 'error' && '⚠ Could not save'}
              {saveState.status === 'idle' && 'Auto save on'}
            </span>
          </div>
          {saveState.restored && <div className="callout callout-info small">We restored the answers you entered earlier in this session.</div>}
        </header>

        {submitAttempted && errorList.length > 0 && (
          <div className="error-summary" tabIndex={-1} ref={summaryRef} role="alert">
            <h2>Please fix {errorList.length} problem{errorList.length > 1 ? 's' : ''} before submitting</h2>
            <ul>
              {errorList.map((f) => (
                <li key={f.id}>
                  <a
                    href={`#ri-${f.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(`ri-${f.id}`);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      el?.focus({ preventScroll: true });
                    }}
                  >
                    {f.label}: {errors[f.id]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pf-pages">
          {pages.map((pageNum) => (
            <div key={pageNum}>
              {pages.length > 1 && <p className="pf-page-num">Page {pageNum} of {pages.length}</p>}
              <div className="pf-page-scroll">
                <div className="page-stage respond-stage">
                  <PageSvg page={pageNum} title={form.name} className="page-svg" />
                  <div className="overlay-layer">
                    {fields
                      .filter((f) => f.page === pageNum && f.type !== 'static')
                      .map((f) => (
                        <FieldImageInput
                          key={f.id}
                          f={f}
                          value={values[f.id]}
                          error={visibleError(f.id)}
                          onChange={(v) => setValue(f.id, v)}
                          onBlur={() => setTouched((t) => ({ ...t, [f.id]: true }))}
                        />
                      ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pf-submit">
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? <><Spinner label="Submitting" /> Submitting…</> : 'Submit'}
          </button>
          <p className="hint center">By submitting, you confirm the information is accurate.</p>
        </div>
      </form>
    </Shell>
  );
}
