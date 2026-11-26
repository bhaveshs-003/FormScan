import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FieldOverlay from '../components/FieldOverlay';
import { ConfirmModal, EmptyState, Legend, Modal, Steps, TypeChip } from '../components/ui';
import { convertFieldType, FIELD_TYPES, TYPE_KEYS } from '../lib/fieldTypes';
import { useForm, useStore } from '../lib/store';
import { useToast } from '../lib/toast';

function MapTableModal({ field, open, onClose, onSave, onStatic }) {
  const [cols, setCols] = useState(field?.columns || []);
  const [rows, setRows] = useState(field?.rows || 4);
  const [error, setError] = useState('');
  if (!field) return null;
  const save = () => {
    const clean = cols.map((c) => c.trim());
    if (clean.some((c) => !c)) return setError('Every column needs a header.');
    if (rows < 1 || rows > 20) return setError('Rows must be between 1 and 20.');
    onSave({ columns: clean, rows: Number(rows) });
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Map table manually"
      size="lg"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onStatic}>Keep as static image</button>
          <span className="grow" />
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>Map as table</button>
        </>
      }
    >
      <div className="callout callout-error">
        <strong>Unsupported structure.</strong> {field.flagReason || 'The grid could not be mapped automatically.'} Confirm the columns and number of rows below.
      </div>
      <div className="map-grid">
        <div>
          <p className="field-label">Columns (suggested from OCR)</p>
          <ol className="col-list">
            {cols.map((c, i) => (
              <li key={i}>
                <label className="sr-only" htmlFor={`col-${i}`}>Column {i + 1} header</label>
                <input id={`col-${i}`} className="input" value={c} onChange={(e) => setCols(cols.map((x, j) => (j === i ? e.target.value : x)))} />
                <button className="icon-btn" onClick={() => setCols(cols.filter((_, j) => j !== i))} disabled={cols.length <= 1} aria-label={`Remove column ${i + 1}`}>✕</button>
              </li>
            ))}
          </ol>
          <button className="btn btn-ghost btn-sm" onClick={() => setCols([...cols, `Column ${cols.length + 1}`])} disabled={cols.length >= 6}>+ Add column</button>
          <div className="form-row mt">
            <label className="field-label" htmlFor="rows">Rows</label>
            <input id="rows" className="input input-sm" type="number" min="1" max="20" value={rows} onChange={(e) => setRows(e.target.value)} />
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>
        <div>
          <p className="field-label">Preview</p>
          <div className="table-preview">
            <table>
              <thead>
                <tr>{cols.map((c, i) => <th key={i}>{c || '—'}</th>)}</tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.min(Number(rows) || 0, 6) }).map((_, r) => (
                  <tr key={r}>{cols.map((_, c) => <td key={c} />)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default function Review() {
  const { id } = useParams();
  const form = useForm(id);
  const { updateField, setFields, markReviewed } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [mapFor, setMapFor] = useState(null);
  const [confirmContinue, setConfirmContinue] = useState(false);

  if (!form) {
    return (
      <div className="page">
        <EmptyState icon="⚠" title="Form not found" action={<Link className="btn btn-primary" to="/forms">Back to forms</Link>}>
          It may have been deleted.
        </EmptyState>
      </div>
    );
  }

  const low = form.fields.filter((f) => f.confidence === 'low');
  const unsupported = form.fields.filter((f) => f.flag === 'unsupported');
  const unresolved = low.length + unsupported.length;
  const selected = form.fields.find((f) => f.id === selectedId);

  const select = (fid) => {
    setSelectedId(fid);
    const f = form.fields.find((x) => x.id === fid);
    if (f && f.page !== page) setPage(f.page);
  };

  const confirmField = (f) => {
    updateField(form.id, f.id, { confidence: 'high' });
    toast.success(`“${f.label}” confirmed as ${FIELD_TYPES[f.type].label}.`);
  };

  const goEditor = () => {
    markReviewed(form.id);
    navigate(`/forms/${form.id}/edit`);
  };

  return (
    <div className="page page-wide">
      <Steps current={2} />
      <div className="page-head">
        <div>
          <Link to="/forms" className="back-link">← Forms</Link>
          <h1>Review detected fields</h1>
          <p className="muted">
            {form.name} · {form.fields.length} fields on {form.pages} pages
          </p>
        </div>
        <div className="head-actions">
          <button className="btn btn-primary" onClick={() => (unresolved ? setConfirmContinue(true) : goEditor())}>
            Continue to Editor →
          </button>
        </div>
      </div>

      <div className={`callout ${unresolved ? 'callout-warn' : 'callout-success'}`} role="status">
        {unresolved ? (
          <>
            <strong>{unresolved} item{unresolved > 1 ? 's' : ''} need your attention:</strong> {low.length} low-confidence field{low.length !== 1 ? 's' : ''} (amber) and {unsupported.length} unsupported structure{unsupported.length !== 1 ? 's' : ''} (red).
          </>
        ) : (
          <>
            <strong>✓ All fields reviewed.</strong> Continue to the editor to fine-tune labels and validation.
          </>
        )}
      </div>

      <div className="review-layout">
        <section className="viewer card" aria-label="Page viewer">
          <div className="viewer-bar">
            <div className="tabs" role="tablist" aria-label="Pages">
              {Array.from({ length: form.pages }).map((_, i) => {
                const flags = form.fields.filter((f) => f.page === i + 1 && (f.confidence === 'low' || f.flag)).length;
                return (
                  <button key={i} role="tab" aria-selected={page === i + 1} className={`tab ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>
                    Page {i + 1}
                    {flags > 0 && <span className="tab-flag">{flags}</span>}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="viewer-scroll">
            <FieldOverlay title={form.name.replace(/\s*\(.*\)$/, '')} page={page} fields={form.fields.filter((f) => f.page === page)} selectedId={selectedId} onSelect={select} />
          </div>
          <Legend />
        </section>

        <aside className="side-panel card" aria-label="Detected fields">
          {selected && (
            <div className={`selected-card ${selected.flag ? 'flag-red' : selected.confidence === 'low' ? 'flag-amber' : ''}`}>
              <div className="selected-head">
                <strong>{selected.label}</strong>
                <button className="icon-btn" onClick={() => setSelectedId(null)} aria-label="Clear selection">✕</button>
              </div>
              <p className="muted small">
                Detected: {FIELD_TYPES[selected.type].detectedAs} → mapped to <TypeChip type={selected.type} />
              </p>
              {selected.confidence === 'low' && (
                <>
                  <p className="flag-text amber">⚠ Low confidence (62%). {selected.lowReason}</p>
                  <label className="field-label" htmlFor="review-type">Field type</label>
                  <div className="row-gap">
                    <select
                      id="review-type"
                      className="input"
                      value={selected.type}
                      onChange={(e) => setFields(form.id, (fs) => fs.map((f) => (f.id === selected.id ? { ...convertFieldType(f, e.target.value), confidence: 'low', lowReason: f.lowReason } : f)))}
                    >
                      {TYPE_KEYS.filter((k) => k !== 'table').map((k) => <option key={k} value={k}>{FIELD_TYPES[k].label}</option>)}
                    </select>
                    <button className="btn btn-amber" onClick={() => confirmField(selected)}>Confirm</button>
                  </div>
                </>
              )}
              {selected.flag === 'unsupported' && (
                <>
                  <p className="flag-text red">⛔ Unsupported structure. {selected.flagReason}</p>
                  <button className="btn btn-danger" onClick={() => setMapFor(selected)}>Map manually</button>
                </>
              )}
            </div>
          )}

          {[...Array(form.pages)].map((_, pi) => (
            <div key={pi} className="field-group">
              <h2 className="group-title">Page {pi + 1}</h2>
              <ul className="field-list">
                {form.fields
                  .filter((f) => f.page === pi + 1)
                  .map((f) => (
                    <li key={f.id} className={`${f.id === selectedId ? 'selected' : ''} ${f.flag ? 'flag-red' : f.confidence === 'low' ? 'flag-amber' : ''}`}>
                      <button className="field-item" onClick={() => select(f.id)}>
                        <span className="swatch" style={{ '--c': FIELD_TYPES[f.type].color }} aria-hidden="true" />
                        <span className="grow">
                          <span className="fi-label">{f.label}</span>
                          <span className="fi-meta">
                            {FIELD_TYPES[f.type].detectedAs} → {FIELD_TYPES[f.type].label}
                          </span>
                        </span>
                      </button>
                      {f.confidence === 'low' && (
                        <button className="btn btn-amber btn-sm" onClick={() => confirmField(f)} aria-label={`Confirm ${f.label}`}>Confirm</button>
                      )}
                      {f.flag === 'unsupported' && (
                        <button className="btn btn-danger btn-sm" onClick={() => { select(f.id); setMapFor(f); }} aria-label={`Map ${f.label} manually`}>Map</button>
                      )}
                      {!f.flag && f.confidence !== 'low' && <span className="ok-tick" aria-label="Looks good">✓</span>}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </aside>
      </div>

      {mapFor && (
        <MapTableModal
          key={mapFor.id}
          field={mapFor}
          open
          onClose={() => setMapFor(null)}
          onSave={({ columns, rows }) => {
            updateField(form.id, mapFor.id, (f) => ({
              flag: null,
              columns,
              rows,
              colW: f.colW?.length === columns.length ? f.colW : undefined,
              headerH: rows === f.rows ? f.headerH : undefined,
            }));
            toast.success(`“${mapFor.label}” mapped as a ${columns.length}×${rows} table.`);
            setMapFor(null);
          }}
          onStatic={() => {
            setFields(form.id, (fs) => fs.map((f) => (f.id === mapFor.id ? convertFieldType(f, 'static') : f)));
            toast.success(`“${mapFor.label}” kept as a static element.`);
            setMapFor(null);
          }}
        />
      )}
      <ConfirmModal
        open={confirmContinue}
        title="Continue with unresolved flags?"
        confirmLabel="Continue anyway"
        onClose={() => setConfirmContinue(false)}
        onConfirm={goEditor}
      >
        <p>
          {unresolved} item{unresolved > 1 ? 's are' : ' is'} still flagged. You can resolve {unresolved > 1 ? 'them' : 'it'} later in the editor, but flagged fields are highlighted until confirmed.
        </p>
      </ConfirmModal>
    </div>
  );
}
