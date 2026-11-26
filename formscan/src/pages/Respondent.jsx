import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { LogoArt } from '../components/PageSvg';
import SignaturePad from '../components/SignaturePad';
import { BrandMark, Spinner } from '../components/ui';
import { latestVersion, useStore } from '../lib/store';
import { isEmptyValue, validateField } from '../lib/utils';

// Public, login-free form built from the latest saved version's mapped fields.

const draftKey = (shareId, version) => `formscan-draft-${shareId}-v${version}`;

function emptyValue(f) {
  if (f.type === 'checkbox') return [];
  if (f.type === 'table') return Array.from({ length: f.rows }, () => f.columns.map(() => ''));
  return '';
}

function TableInput({ field, value, onChange, onBlur, describedBy }) {
  const rows = value?.length ? value : emptyValue(field);
  const setCell = (r, c, v) => onChange(rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)));
  return (
    <div className="table-input" onBlur={onBlur}>
      <div className="table-scroll">
        <table aria-describedby={describedBy}>
          <thead>
            <tr>
              <th scope="col" className="row-num">#</th>
              {field.columns.map((c) => <th key={c} scope="col">{c}</th>)}
              <th scope="col"><span className="sr-only">Row actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                <td className="row-num">{r + 1}</td>
                {field.columns.map((c, ci) => (
                  <td key={c} data-label={c}>
                    <input className="input input-cell" value={row[ci] || ''} onChange={(e) => setCell(r, ci, e.target.value)} aria-label={`${field.label} row ${r + 1}, ${c}`} />
                  </td>
                ))}
                <td>
                  <button type="button" className="icon-btn sm" onClick={() => onChange(rows.filter((_, i) => i !== r))} disabled={rows.length <= 1} aria-label={`Remove row ${r + 1}`}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...rows, field.columns.map(() => '')])} disabled={rows.length >= 20}>
        + Add row
      </button>
    </div>
  );
}

function FieldInput({ f, value, onChange, onBlur, error }) {
  const id = `q-${f.id}`;
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errId : null, hintId].filter(Boolean).join(' ');
  const common = { id, onBlur, 'aria-invalid': !!error || undefined, 'aria-describedby': describedBy, 'aria-required': f.required || undefined };
  const v = f.validation || {};
  const max = Number(v.maxLength) || null;
  const label = (
    <>
      {f.label}
      {f.required ? <span className="req" aria-hidden="true"> *</span> : <span className="optional"> (optional)</span>}
    </>
  );

  let hint = '';
  if (f.type === 'text' && v.format === 'email') hint = 'e.g. name@company.com';
  if (f.type === 'text' && v.format === 'phone') hint = 'Include country code, e.g. +91 98765 43210';
  if (f.type === 'text' && v.format === 'alphanumeric') hint = 'Letters and numbers only';
  if (f.type === 'date') hint = `Recorded as ${v.dateFormat || 'DD/MM/YYYY'}`;
  if (f.type === 'checkbox' && f.options.length > 1) hint = 'Select all that apply';

  const errorEl = error ? <p className="field-error" id={errId}>{error}</p> : null;
  const hintEl = (
    <p className="hint" id={hintId}>
      {hint}
      {max && (f.type === 'text' || f.type === 'textarea') ? <span className={`counter ${String(value || '').length > max ? 'over' : ''}`}>{String(value || '').length}/{max}</span> : null}
    </p>
  );

  if (f.type === 'radio' || f.type === 'checkbox') {
    const isCheck = f.type === 'checkbox';
    const sel = isCheck ? value || [] : value;
    return (
      <fieldset className={`q q-group ${error ? 'has-error' : ''}`} aria-describedby={describedBy} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onBlur()}>
        <legend className="q-label">{label}</legend>
        <div className={`choice-list ${f.options.length > 3 ? 'choice-grid' : ''}`}>
          {f.options.map((o, i) => (
            <label key={o} className="choice">
              <input
                type={isCheck ? 'checkbox' : 'radio'}
                name={id}
                id={i === 0 ? id : undefined}
                value={o}
                checked={isCheck ? sel.includes(o) : sel === o}
                aria-invalid={!!error || undefined}
                onChange={(e) => onChange(isCheck ? (e.target.checked ? [...sel, o] : sel.filter((x) => x !== o)) : o)}
              />
              <span>{o}</span>
            </label>
          ))}
        </div>
        {errorEl}
        {hintEl}
      </fieldset>
    );
  }

  let control;
  switch (f.type) {
    case 'textarea':
      control = <textarea className="input" rows={4} value={value || ''} onChange={(e) => onChange(e.target.value)} {...common} />;
      break;
    case 'date':
      control = <input className="input input-date" type="date" value={value || ''} onChange={(e) => onChange(e.target.value)} {...common} />;
      break;
    case 'table':
      control = <TableInput field={f} value={value} onChange={onChange} onBlur={onBlur} describedBy={describedBy} />;
      break;
    case 'signature':
      control = <SignaturePad id={id} label={f.label} value={value} onChange={onChange} onBlur={onBlur} invalid={!!error} describedBy={describedBy} />;
      break;
    default: {
      const fmt = v.format;
      control = (
        <input
          className="input"
          type={fmt === 'email' ? 'email' : fmt === 'phone' ? 'tel' : 'text'}
          inputMode={fmt === 'numeric' ? 'numeric' : undefined}
          autoComplete={/name/i.test(f.label) ? 'name' : fmt === 'email' ? 'email' : fmt === 'phone' ? 'tel' : 'off'}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          {...common}
        />
      );
    }
  }

  return (
    <div className={`q ${error ? 'has-error' : ''}`}>
      <label className="q-label" htmlFor={id}>{label}</label>
      {control}
      {errorEl}
      {hintEl}
    </div>
  );
}

function Shell({ children, title }) {
  return (
    <div className="public-page">
      <main id="main" className="public-main">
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

  // Load: simulated fetch + restore session draft.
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
    } catch {
      /* ignore */
    }
    setValues(initial);
    setSaveState({ status: restored ? 'saved' : 'idle', at: restored ? Date.now() : null, restored });
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
    // Re-initialise only when the form version changes, not on unrelated store updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const errors = useMemo(() => Object.fromEntries(fields.map((f) => [f.id, validateField(f, values[f.id])])), [fields, values]);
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
          <p className="muted">“{form.name}” has been closed by its owner. If you think this is a mistake, please contact the person who shared the link.</p>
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

  const logo = fields.find((f) => f.type === 'static');
  let lastPage = 0;

  return (
    <Shell title={form.name}>
      <form className="public-card public-form" onSubmit={submit} noValidate>
        <header className="pf-head">
          {logo && (
            <svg viewBox="0 0 180 70" className="pf-logo" role="img" aria-label="Company logo">
              <LogoArt />
            </svg>
          )}
          <h1>{form.name}</h1>
          <p className="muted">Fields marked <span className="req">*</span> are required. Your progress is saved in this browser session.</p>
          <div className="pf-meta">
            <div className="pf-progress" aria-label={`${requiredDone} of ${requiredFields.length} required fields complete`}>
              <span style={{ width: `${requiredFields.length ? (requiredDone / requiredFields.length) * 100 : 100}%` }} />
            </div>
            <span className={`autosave autosave-${saveState.status}`} role="status" aria-live="polite">
              {saveState.status === 'saving' && 'Saving…'}
              {saveState.status === 'saved' && `✓ Saved in this browser session${saveState.at ? ` · ${new Date(saveState.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
              {saveState.status === 'error' && '⚠ Could not save in this browser'}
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
                    href={`#q-${f.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(`q-${f.id}`);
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

        {inputs.map((f) => {
          const header = f.page !== lastPage && form.pages > 1 ? <h2 className="pf-section">Part {f.page} of {form.pages}</h2> : null;
          lastPage = f.page;
          return (
            <div key={f.id}>
              {header}
              <FieldInput
                f={f}
                value={values[f.id]}
                onChange={(v) => setValue(f.id, v)}
                onBlur={() => setTouched((t) => ({ ...t, [f.id]: true }))}
                error={visibleError(f.id)}
              />
            </div>
          );
        })}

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
