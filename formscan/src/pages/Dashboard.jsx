import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useResponseCounts, useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { AddFormMenu } from '../components/AppLayout';
import ShareModal from '../components/ShareModal';
import { ConfirmModal, EmptyState, Pagination, SkeletonRows, StatusBadge } from '../components/ui';
import { formatDateTime, timeAgo } from '../lib/utils';

const STATUSES = ['Draft', 'Ready', 'Shared', 'Disabled'];

function Highlight({ text, q }) {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

/** Search box with keyboard-navigable suggestions (ARIA combobox pattern). */
function SearchBox({ value, onChange, suggestions }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  useEffect(() => {
    const onDown = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  const show = open && value.trim() && suggestions.length > 0;
  const pick = (s) => {
    onChange(s.value);
    setOpen(false);
    setActive(-1);
  };
  return (
    <div className="search" ref={wrapRef}>
      <span className="search-icon" aria-hidden="true">⌕</span>
      <input
        className="input"
        type="search"
        placeholder="Search forms, fields or status…"
        value={value}
        role="combobox"
        aria-expanded={!!show}
        aria-controls="search-suggestions"
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `sugg-${active}` : undefined}
        aria-label="Search forms"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(suggestions.length - 1, a + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === 'Enter' && active >= 0) {
            e.preventDefault();
            pick(suggestions[active]);
          } else if (e.key === 'Escape') setOpen(false);
        }}
      />
      {show && (
        <ul className="suggestions" id="search-suggestions" role="listbox">
          {suggestions.map((s, i) => (
            <li
              key={`${s.kind}-${s.value}`}
              id={`sugg-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
            >
              <span className="sugg-kind">{s.kind}</span>
              <span>
                <Highlight text={s.value} q={value.trim()} />
              </span>
              {s.meta && <span className="muted sugg-meta">{s.meta}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { state, deleteForm } = useStore();
  const counts = useResponseCounts();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState('updated-desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [shareFor, setShareFor] = useState(null);
  const [deleteFor, setDeleteFor] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450); // simulated fetch
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    setPage(1);
  }, [q, status, sort, pageSize]);

  const suggestions = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const out = [];
    state.forms.forEach((f) => {
      if (f.name.toLowerCase().includes(term)) out.push({ kind: 'Form', value: f.name, meta: f.status });
    });
    STATUSES.forEach((s) => s.toLowerCase().startsWith(term) && out.push({ kind: 'Status', value: s }));
    const labels = new Set();
    state.forms.forEach((f) => f.fields.forEach((fl) => fl.label.toLowerCase().includes(term) && labels.add(fl.label)));
    [...labels].slice(0, 3).forEach((l) => out.push({ kind: 'Field', value: l }));
    return out.slice(0, 8);
  }, [q, state.forms]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = state.forms.filter((f) => {
      if (status !== 'All' && f.status !== status) return false;
      if (!term) return true;
      return (
        f.name.toLowerCase().includes(term) ||
        f.status.toLowerCase() === term ||
        f.fields.some((fl) => fl.label.toLowerCase().includes(term))
      );
    });
    const [key, dir] = sort.split('-');
    list = [...list].sort((a, b) => {
      let r = 0;
      if (key === 'name') r = a.name.localeCompare(b.name);
      else if (key === 'created') r = a.createdAt - b.createdAt;
      else if (key === 'responses') r = (counts[a.id] || 0) - (counts[b.id] || 0);
      else r = a.updatedAt - b.updatedAt;
      return dir === 'desc' ? -r : r;
    });
    return list;
  }, [state.forms, q, status, sort, counts]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const stats = STATUSES.map((s) => ({ s, n: state.forms.filter((f) => f.status === s).length }));

  const openForm = (f) => {
    if (f.status === 'Draft') navigate(f.reviewed ? `/forms/${f.id}/edit` : `/forms/${f.id}/review`);
    else navigate(`/forms/${f.id}/responses`);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Forms</h1>
          <p className="muted">Scan, map and share forms, then collect responses.</p>
        </div>
        <AddFormMenu />
      </div>

      <div className="stat-row" role="group" aria-label="Forms by status">
        {stats.map(({ s, n }) => (
          <button key={s} className={`stat-card ${status === s ? 'active' : ''}`} onClick={() => setStatus(status === s ? 'All' : s)} aria-pressed={status === s}>
            <StatusBadge status={s} />
            <strong>{n}</strong>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} suggestions={suggestions} />
        <label className="select-label">
          <span>Status</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>All</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="select-label">
          <span>Sort</span>
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="updated-desc">Last updated (newest)</option>
            <option value="updated-asc">Last updated (oldest)</option>
            <option value="created-desc">Date created (newest)</option>
            <option value="name-asc">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
            <option value="responses-desc">Most responses</option>
          </select>
        </label>
      </div>

      <section className="card" aria-label="Forms list">
        {loading ? (
          <SkeletonRows rows={4} />
        ) : state.forms.length === 0 ? (
          <EmptyState icon="🗂" title="No forms yet" action={<AddFormMenu align="left" />}>
            Scan a paper form or upload a file to create your first digital form.
          </EmptyState>
        ) : filtered.length === 0 ? (
          <EmptyState icon="🔍" title="No forms match your filters" action={<button className="btn btn-ghost" onClick={() => { setQ(''); setStatus('All'); }}>Clear filters</button>}>
            Try a different keyword or status.
          </EmptyState>
        ) : (
          <>
            <table className="table responsive-table">
              <thead>
                <tr>
                  <th scope="col">Form</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">Pages</th>
                  <th scope="col" className="num">Responses</th>
                  <th scope="col">Last updated</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((f) => (
                  <tr key={f.id}>
                    <td data-label="Form">
                      <button className="link-btn form-name" onClick={() => openForm(f)}>
                        <span className="form-thumb" aria-hidden="true">📄</span>
                        <span>
                          <Highlight text={f.name} q={q.trim()} />
                          <small className="muted block">{f.versions.length ? `Version ${f.versions.length}` : 'Not saved yet'}{f.reviewed ? '' : ' · Needs review'}</small>
                        </span>
                      </button>
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={f.status} />
                    </td>
                    <td data-label="Pages" className="num">{f.pages}</td>
                    <td data-label="Responses" className="num">{counts[f.id] || 0}</td>
                    <td data-label="Last updated">
                      <span title={formatDateTime(f.updatedAt)}>{timeAgo(f.updatedAt)}</span>
                    </td>
                    <td className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => openForm(f)} aria-label={`Open ${f.name}`}>Open</button>
                      <Link className="btn btn-ghost btn-sm" to={`/forms/${f.id}/edit`} aria-label={`Edit ${f.name}`}>Edit</Link>
                      <button className="btn btn-ghost btn-sm" onClick={() => setShareFor(f.id)} aria-label={`Share ${f.name}`}>Share</button>
                      <button className="btn btn-ghost btn-sm danger-text" onClick={() => setDeleteFor(f)} aria-label={`Delete ${f.name}`}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} total={filtered.length} pageSize={pageSize} onPageSize={setPageSize} sizes={[2, 5, 10]} />
          </>
        )}
      </section>

      <ShareModal form={state.forms.find((f) => f.id === shareFor)} open={!!shareFor} onClose={() => setShareFor(null)} />
      <ConfirmModal
        open={!!deleteFor}
        danger
        title="Delete form?"
        confirmLabel="Delete form"
        onClose={() => setDeleteFor(null)}
        onConfirm={() => {
          deleteForm(deleteFor.id);
          toast.success(`“${deleteFor.name}” was deleted.`);
          setDeleteFor(null);
        }}
      >
        <p>
          <strong>{deleteFor?.name}</strong> and its <strong>{counts[deleteFor?.id] || 0} responses</strong> will be permanently removed. The share link will stop working. This can’t be undone.
        </p>
      </ConfirmModal>
    </div>
  );
}
