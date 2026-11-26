import { useEffect, useId, useRef } from 'react';
import { FIELD_TYPES, FLAG_COLORS } from '../lib/fieldTypes';

export function BrandMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--accent)" />
      <path d="M9 9h14M9 15h14M9 21h8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M21 19l2.5 2.5L28 17" stroke="#a5f3fc" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Modal({ open, title, onClose, children, footer, size = 'md', tone }) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const node = ref.current;
    const focusables = () =>
      node.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    (focusables()[0] || node).focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current?.();
      if (e.key === 'Tab') {
        const list = [...focusables()].filter((el) => !el.disabled);
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        className={`modal modal-${size} ${tone ? `modal-${tone}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={ref}
        tabIndex={-1}
      >
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose, children }) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="sm"
      tone={danger ? 'danger' : undefined}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      {message && <p>{message}</p>}
      {children}
    </Modal>
  );
}

const STATUS_HELP = {
  Draft: 'Not yet saved as a template',
  Ready: 'Saved template, not shared',
  Shared: 'Accepting responses via link',
  Disabled: 'Link disabled — not accepting responses',
};

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status.toLowerCase()}`} title={STATUS_HELP[status]}>
      <span className="badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export function TypeChip({ type, flag }) {
  const t = FIELD_TYPES[type];
  const color = flag ? FLAG_COLORS[flag] : t.color;
  return (
    <span className="type-chip" style={{ '--c': color }}>
      <span aria-hidden="true">{t.short}</span> {t.label}
    </span>
  );
}

export function Legend({ compact }) {
  return (
    <div className={`legend ${compact ? 'legend-compact' : ''}`} aria-label="Field type colour legend">
      {Object.entries(FIELD_TYPES).map(([k, t]) => (
        <span key={k} className="legend-item">
          <span className="legend-swatch" style={{ '--c': t.color }} aria-hidden="true" />
          {t.label}
        </span>
      ))}
      <span className="legend-item">
        <span className="legend-swatch legend-flag" style={{ '--c': FLAG_COLORS.low }} aria-hidden="true" />
        Low confidence
      </span>
      <span className="legend-item">
        <span className="legend-swatch legend-flag" style={{ '--c': FLAG_COLORS.unsupported }} aria-hidden="true" />
        Unsupported
      </span>
    </div>
  );
}

export function EmptyState({ icon = '📄', title, children, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Spinner({ label = 'Loading' }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-row">
          <span className="sk sk-lg" />
          <span className="sk" />
          <span className="sk sk-sm" />
        </div>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, id, describedBy }) {
  return (
    <label className="toggle" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={describedBy}
      />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
      <span className="toggle-label">{label}</span>
    </label>
  );
}

export function Pagination({ page, pageCount, onPage, total, pageSize, onPageSize, sizes = [5, 10, 20] }) {
  if (!total) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted">
        {from}–{to} of {total}
      </span>
      {onPageSize && (
        <label className="page-size">
          <span>Rows</span>
          <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="Rows per page">
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="page-btns">
        <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          ‹ Prev
        </button>
        {Array.from({ length: pageCount }).map((_, i) => (
          <button
            key={i}
            className={`btn btn-sm ${page === i + 1 ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onPage(i + 1)}
            aria-current={page === i + 1 ? 'page' : undefined}
            aria-label={`Page ${i + 1}`}
          >
            {i + 1}
          </button>
        ))}
        <button className="btn btn-ghost btn-sm" disabled={page >= pageCount} onClick={() => onPage(page + 1)} aria-label="Next page">
          Next ›
        </button>
      </div>
    </nav>
  );
}

export function Steps({ current }) {
  const steps = ['Capture', 'Process', 'Review', 'Edit', 'Share'];
  return (
    <ol className="steps" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className={i < current ? 'done' : i === current ? 'current' : ''} aria-current={i === current ? 'step' : undefined}>
          <span className="step-num">{i < current ? '✓' : i + 1}</span>
          <span className="step-label">{s}</span>
        </li>
      ))}
    </ol>
  );
}
