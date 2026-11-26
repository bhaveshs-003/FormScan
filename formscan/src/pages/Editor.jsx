import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FieldOverlay from '../components/FieldOverlay';
import ShareModal from '../components/ShareModal';
import { EmptyState, Legend, Modal, StatusBadge, Steps, Toggle } from '../components/ui';
import { convertFieldType, DATE_FORMATS, FIELD_TYPES, TEXT_FORMATS, TYPE_KEYS } from '../lib/fieldTypes';
import { hasStructuralChanges, isDirty, latestVersion, useForm, useResponseCounts, useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { uid } from '../lib/utils';

function inferType({ w, h }) {
  if (w <= 40 && h <= 40) return 'checkbox';
  if (h >= 70 && w >= 150) return 'textarea';
  return 'text';
}

function OptionsEditor({ field, onChange }) {
  const opts = field.options || [];
  return (
    <div className="form-row">
      <span className="field-label">Options</span>
      <ol className="col-list">
        {opts.map((o, i) => (
          <li key={i}>
            <label className="sr-only" htmlFor={`opt-${i}`}>Option {i + 1}</label>
            <input id={`opt-${i}`} className="input input-sm" value={o} onChange={(e) => onChange(opts.map((x, j) => (j === i ? e.target.value : x)))} />
            <button className="icon-btn" disabled={opts.length <= 1} onClick={() => onChange(opts.filter((_, j) => j !== i))} aria-label={`Remove option ${o}`}>✕</button>
          </li>
        ))}
      </ol>
      <button className="btn btn-ghost btn-sm" onClick={() => onChange([...opts, `Option ${opts.length + 1}`])}>+ Add option</button>
    </div>
  );
}

function Properties({ form, field, onPatch, onType, onDelete, onConfirm }) {
  if (!field) {
    return (
      <div className="props-empty">
        <p><strong>No field selected</strong></p>
        <p className="muted small">Select a field on the page or in the list. Use <b>Draw field</b> to add a new one by dragging a box on the page.</p>
        <ul className="kbd-help small muted">
          <li><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> nudge (hold <kbd>Shift</kbd> for 10)</li>
          <li><kbd>Delete</kbd> remove selected field</li>
        </ul>
      </div>
    );
  }
  const v = field.validation || {};
  const setV = (patch) => onPatch({ validation: { ...v, ...patch } });
  return (
    <div className="props">
      <div className="props-head">
        <span className="swatch" style={{ '--c': FIELD_TYPES[field.type].color }} aria-hidden="true" />
        <h2>Field properties</h2>
      </div>
      {field.confidence === 'low' && (
        <div className="callout callout-warn small">
          Low confidence — check the type.
          <button className="btn btn-amber btn-sm" onClick={onConfirm}>Confirm</button>
        </div>
      )}
      {field.flag === 'unsupported' && (
        <div className="callout callout-error small">
          Unsupported structure. <Link to={`/forms/${form.id}/review`}>Map it in Review</Link>
        </div>
      )}
      <div className="form-row">
        <label className="field-label" htmlFor="p-label">Label</label>
        <input id="p-label" className="input" value={field.label} onChange={(e) => onPatch({ label: e.target.value })} />
      </div>
      <div className="form-row">
        <label className="field-label" htmlFor="p-type">Field type</label>
        <select id="p-type" className="input" value={field.type} onChange={(e) => onType(e.target.value)}>
          {TYPE_KEYS.map((k) => <option key={k} value={k}>{FIELD_TYPES[k].label}</option>)}
        </select>
        <p className="hint">Changing type affects stored data and creates a new version if the form has responses.</p>
      </div>
      {field.type !== 'static' && (
        <div className="form-row">
          <Toggle id="p-required" checked={!!field.required} onChange={(on) => onPatch({ required: on })} label="Required" />
        </div>
      )}

      {(field.type === 'text' || field.type === 'textarea') && (
        <fieldset className="fieldset">
          <legend>Validation</legend>
          {field.type === 'text' && (
            <div className="form-row">
              <label className="field-label" htmlFor="p-format">Format</label>
              <select id="p-format" className="input" value={v.format || 'none'} onChange={(e) => setV({ format: e.target.value })}>
                {TEXT_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          )}
          <div className="form-row">
            <label className="field-label" htmlFor="p-max">Max length</label>
            <input id="p-max" className="input input-sm" type="number" min="1" max="5000" placeholder="No limit" value={v.maxLength ?? ''} onChange={(e) => setV({ maxLength: e.target.value ? Number(e.target.value) : '' })} />
          </div>
        </fieldset>
      )}
      {field.type === 'date' && (
        <fieldset className="fieldset">
          <legend>Validation</legend>
          <div className="form-row">
            <label className="field-label" htmlFor="p-datefmt">Date format</label>
            <select id="p-datefmt" className="input" value={v.dateFormat || 'DD/MM/YYYY'} onChange={(e) => setV({ dateFormat: e.target.value })}>
              {DATE_FORMATS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </fieldset>
      )}
      {(field.type === 'radio' || field.type === 'checkbox') && <OptionsEditor field={field} onChange={(options) => onPatch({ options })} />}
      {field.type === 'table' && (
        <fieldset className="fieldset">
          <legend>Table</legend>
          <ol className="col-list">
            {(field.columns || []).map((c, i) => (
              <li key={i}>
                <label className="sr-only" htmlFor={`tc-${i}`}>Column {i + 1}</label>
                <input id={`tc-${i}`} className="input input-sm" value={c} onChange={(e) => onPatch({ columns: field.columns.map((x, j) => (j === i ? e.target.value : x)) })} />
                <button className="icon-btn" disabled={field.columns.length <= 1} onClick={() => onPatch({ columns: field.columns.filter((_, j) => j !== i), colW: undefined })} aria-label={`Remove column ${c}`}>✕</button>
              </li>
            ))}
          </ol>
          <button className="btn btn-ghost btn-sm" onClick={() => onPatch({ columns: [...field.columns, `Column ${field.columns.length + 1}`], colW: undefined })}>+ Add column</button>
          <div className="form-row mt">
            <label className="field-label" htmlFor="p-rows">Rows</label>
            <input id="p-rows" className="input input-sm" type="number" min="1" max="20" value={field.rows} onChange={(e) => onPatch({ rows: Math.max(1, Math.min(20, Number(e.target.value) || 1)), headerH: undefined })} />
          </div>
        </fieldset>
      )}
      {field.type === 'static' && <p className="hint">Static elements appear on the form as-is and don’t collect data.</p>}
      {field.type === 'signature' && <p className="hint">Respondents draw (or type) a signature on a signature pad.</p>}

      <details className="geom">
        <summary>Position &amp; size</summary>
        <p className="small muted mono">
          Page {field.page} · x {Math.round(field.x)} · y {Math.round(field.y)} · {Math.round(field.w)}×{Math.round(field.h)}
        </p>
      </details>
      <button className="btn btn-ghost danger-text btn-block" onClick={onDelete}>Delete field</button>
    </div>
  );
}

export default function Editor() {
  const { id } = useParams();
  const form = useForm(id);
  const counts = useResponseCounts();
  const { setFields, updateField, saveForm, renameForm } = useStore();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [drawing, setDrawing] = useState(false);
  const [versionModal, setVersionModal] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);

  if (!form) {
    return (
      <div className="page">
        <EmptyState icon="⚠" title="Form not found" action={<Link className="btn btn-primary" to="/forms">Back to forms</Link>}>It may have been deleted.</EmptyState>
      </div>
    );
  }

  const responses = counts[form.id] || 0;
  const v = latestVersion(form);
  const dirty = isDirty(form);
  const structural = hasStructuralChanges(form);
  const selected = form.fields.find((f) => f.id === selectedId);
  const tabOrder = Object.fromEntries(form.fields.map((f, i) => [f.id, i + 1]));
  const flagged = form.fields.filter((f) => f.confidence === 'low' || f.flag).length;

  const select = (fid) => {
    setSelectedId(fid);
    const f = form.fields.find((x) => x.id === fid);
    if (f && f.page !== page) setPage(f.page);
  };
  const patch = (p) => updateField(form.id, selectedId, p);
  const changeType = (type) => {
    setFields(form.id, (fs) => fs.map((f) => (f.id === selectedId ? convertFieldType(f, type) : f)));
    toast.info(`Field type changed to ${FIELD_TYPES[type].label}.`);
  };
  const removeField = (fid) => {
    const f = form.fields.find((x) => x.id === fid);
    setFields(form.id, (fs) => fs.filter((x) => x.id !== fid));
    setSelectedId(null);
    toast.success(`“${f.label}” deleted.`);
  };
  const moveField = (from, to) => {
    if (to < 0 || to >= form.fields.length || from === to) return;
    setFields(form.id, (fs) => {
      const next = [...fs];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };
  const addDrawn = (rect) => {
    const type = inferType(rect);
    const n = form.fields.filter((f) => f.label.startsWith('New field')).length + 1;
    const base = { id: uid('f'), page, label: `New field ${n}`, required: false, ...rect };
    const field = convertFieldType(base, type);
    setFields(form.id, (fs) => {
      const lastOnPage = fs.map((f) => f.page).lastIndexOf(page);
      const next = [...fs];
      next.splice(lastOnPage + 1, 0, field);
      return next;
    });
    setSelectedId(field.id);
    setDrawing(false);
    toast.success(`Field added — detected as ${FIELD_TYPES[type].label} from its shape.`);
  };
  const onFieldKey = (e, f) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeField(f.id);
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) {
      e.preventDefault();
      updateField(form.id, f.id, (x) => ({ x: Math.max(0, x.x + d[0]), y: Math.max(0, x.y + d[1]) }));
    }
  };

  const doSave = (newVersion) => {
    const nextV = newVersion ? form.versions.length + 1 : Math.max(1, form.versions.length);
    saveForm(form.id, { newVersion });
    setVersionModal(false);
    toast.success(newVersion ? `Saved as Version ${nextV}. The shared link now points to Version ${nextV}.` : `Template saved (Version ${nextV}).`);
  };
  const onSave = () => {
    if (v && !dirty) {
      toast.info('No changes to save.');
      return;
    }
    if (responses > 0 && structural) setVersionModal(true);
    else doSave(false);
  };

  return (
    <div className="editor">
      <div className="editor-head">
        <div className="editor-title">
          <Link to="/forms" className="back-link">← Forms</Link>
          <div className="title-row">
            <label className="sr-only" htmlFor="form-title">Form name</label>
            <input id="form-title" className="title-input" value={form.name} onChange={(e) => renameForm(form.id, e.target.value)} />
            <span className="version-pill" title="Current saved version">{v ? `v${v.version}` : 'v—'}</span>
            <StatusBadge status={form.status} />
            {dirty ? (
              <span className="dirty-pill">● Unsaved changes{structural && responses > 0 ? ` · will create v${form.versions.length + 1}` : ''}</span>
            ) : (
              <span className="saved-pill">✓ Saved</span>
            )}
          </div>
        </div>
        <div className="head-actions">
          <Link className="btn btn-ghost" to={`/forms/${form.id}/responses`}>Responses ({responses})</Link>
          <button className="btn btn-ghost" onClick={() => setShareOpen(true)}>Share</button>
          <button className="btn btn-primary" onClick={onSave}>Save as Template</button>
        </div>
      </div>
      {form.status === 'Draft' && <Steps current={3} />}

      <div className="editor-grid">
        <aside className="card editor-list" aria-label="Fields in tab order">
          <div className="panel-head">
            <h2>Fields <span className="muted">({form.fields.length})</span></h2>
            {flagged > 0 && <span className="tab-flag" title="Flagged fields">{flagged} flagged</span>}
          </div>
          <p className="hint">Tab order — drag or use arrows to reorder.</p>
          <ol className="order-list">
            {form.fields.map((f, i) => (
              <li
                key={f.id}
                className={`${f.id === selectedId ? 'selected' : ''} ${dragIdx === i ? 'dragging' : ''}`}
                draggable
                onDragStart={() => setDragIdx(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  moveField(dragIdx, i);
                  setDragIdx(null);
                }}
                onDragEnd={() => setDragIdx(null)}
              >
                <span className="drag-grip" aria-hidden="true">⋮⋮</span>
                <button className="order-item" onClick={() => select(f.id)} aria-current={f.id === selectedId || undefined}>
                  <span className="order-num">{i + 1}</span>
                  <span className="swatch" style={{ '--c': f.flag ? '#dc2626' : f.confidence === 'low' ? '#d97706' : FIELD_TYPES[f.type].color }} aria-hidden="true" />
                  <span className="grow ellipsis">{f.label}</span>
                  <span className="page-tag">P{f.page}</span>
                </button>
                <span className="order-btns">
                  <button className="icon-btn sm" onClick={() => moveField(i, i - 1)} disabled={i === 0} aria-label={`Move ${f.label} up`}>▲</button>
                  <button className="icon-btn sm" onClick={() => moveField(i, i + 1)} disabled={i === form.fields.length - 1} aria-label={`Move ${f.label} down`}>▼</button>
                </span>
              </li>
            ))}
          </ol>
        </aside>

        <section className="card editor-canvas" aria-label="Page editor">
          <div className="viewer-bar">
            <div className="tabs" role="tablist" aria-label="Pages">
              {Array.from({ length: form.pages }).map((_, i) => (
                <button key={i} role="tab" aria-selected={page === i + 1} className={`tab ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>
                  Page {i + 1}
                </button>
              ))}
            </div>
            <button className={`btn btn-sm ${drawing ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={drawing} onClick={() => setDrawing((d) => !d)}>
              {drawing ? '✕ Cancel drawing' : '▭ Draw field'}
            </button>
          </div>
          {drawing && <div className="draw-hint" role="status">Drag on the page to draw a box. The field type is suggested from its shape.</div>}
          <div className="viewer-scroll">
            <FieldOverlay
              mode="edit"
              title={form.name.replace(/\s*\(.*\)$/, '')}
              page={page}
              fields={form.fields.filter((f) => f.page === page)}
              selectedId={selectedId}
              onSelect={setSelectedId}
              drawing={drawing}
              onDraw={addDrawn}
              onGeometry={(fid, g) => updateField(form.id, fid, g)}
              onFieldKeyDown={onFieldKey}
              tabOrder={tabOrder}
            />
          </div>
          <Legend compact />
        </section>

        <aside className="card editor-props" aria-label="Field properties">
          <Properties
            form={form}
            field={selected}
            onPatch={patch}
            onType={changeType}
            onDelete={() => removeField(selectedId)}
            onConfirm={() => {
              patch({ confidence: 'high' });
              toast.success('Field confirmed.');
            }}
          />
        </aside>
      </div>

      <Modal
        open={versionModal}
        onClose={() => setVersionModal(false)}
        title={`Create Version ${form.versions.length + 1}?`}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setVersionModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => doSave(true)}>Create Version {form.versions.length + 1}</button>
          </>
        }
      >
        <div className="version-explainer">
          <div className="vx-box">
            <span className="version-pill">v{form.versions.length}</span>
            <small>{responses} existing responses stay linked to this version</small>
          </div>
          <span aria-hidden="true" className="vx-arrow">→</span>
          <div className="vx-box vx-new">
            <span className="version-pill">v{form.versions.length + 1}</span>
            <small>New responses use this version</small>
          </div>
        </div>
        <p>
          This form already has <strong>{responses} responses</strong>. You’ve made structural changes (fields added, removed or retyped), so saving will create <strong>Version {form.versions.length + 1}</strong>.
        </p>
        <p>The shared link will point to the new version. Exports include one sheet per version.</p>
      </Modal>
      <ShareModal form={form} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}
