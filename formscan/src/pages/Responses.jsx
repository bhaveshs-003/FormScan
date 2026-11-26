import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ShareModal from '../components/ShareModal';
import { EmptyState, Pagination, SkeletonRows, Spinner, StatusBadge } from '../components/ui';
import { exportResponsesXlsx } from '../lib/exporters';
import { latestVersion, useForm, useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { displayValue, formatDateTime, slug } from '../lib/utils';

const DAY = 86400000;

/** Picks up to 3 key fields for the list preview (required text/date first). */
function keyFieldsOf(fields) {
  const inputs = fields.filter((f) => f.type === 'text' || f.type === 'date');
  const preferred = inputs.filter((f) => f.required);
  return [...preferred, ...inputs.filter((f) => !f.required)].slice(0, 3);
}

export default function Responses() {
  const { id } = useParams();
  const form = useForm(id);
  const { state } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [version, setVersion] = useState('all');
  const [range, setRange] = useState('any');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());
  const [shareOpen, setShareOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [zipping, setZipping] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    setPage(1);
  }, [q, version, range, sort, pageSize]);

  const all = useMemo(() => state.responses.filter((r) => r.formId === id), [state.responses, id]);
  const latest = form ? latestVersion(form) : null;
  const keyFields = useMemo(() => keyFieldsOf(latest?.fields || form?.fields || []), [latest, form]);
  const fieldsByVersion = useMemo(() => Object.fromEntries((form?.versions || []).map((v) => [v.version, v.fields])), [form]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const now = Date.now();
    const list = all.filter((r) => {
      if (version !== 'all' && r.version !== Number(version)) return false;
      if (range === '7' && r.submittedAt < now - 7 * DAY) return false;
      if (range === '30' && r.submittedAt < now - 30 * DAY) return false;
      if (range === 'older' && r.submittedAt >= now - 30 * DAY) return false;
      if (!term) return true;
      return r.ref.toLowerCase().includes(term) || Object.values(r.values).some((v) => typeof v === 'string' && !v.startsWith('data:') && v.toLowerCase().includes(term));
    });
    const name = (r) => String(r.values[keyFields[0]?.id] || '');
    return list.sort((a, b) => {
      if (sort === 'oldest') return a.submittedAt - b.submittedAt;
      if (sort === 'name-asc') return name(a).localeCompare(name(b));
      if (sort === 'name-desc') return name(b).localeCompare(name(a));
      return b.submittedAt - a.submittedAt;
    });
  }, [all, q, version, range, sort, keyFields]);

  if (!form) {
    return (
      <div className="page">
        <EmptyState icon="⚠" title="Form not found" action={<Link className="btn btn-primary" to="/forms">Back to forms</Link>}>It may have been deleted.</EmptyState>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const allOnPageSelected = visible.length > 0 && visible.every((r) => selected.has(r.id));
  const versionsInUse = [...new Set(all.map((r) => r.version))].sort();

  const toggle = (rid) => {
    const next = new Set(selected);
    if (next.has(rid)) next.delete(rid);
    else next.add(rid);
    setSelected(next);
  };
  const togglePage = () => {
    const next = new Set(selected);
    visible.forEach((r) => (allOnPageSelected ? next.delete(r.id) : next.add(r.id)));
    setSelected(next);
  };

  const onExport = async () => {
    setExporting(true);
    try {
      const file = await exportResponsesXlsx(form, all);
      toast.success(`Exported ${all.length} responses to ${file} (${form.versions.length} sheet${form.versions.length > 1 ? 's' : ''}, one per version).`);
    } catch (err) {
      console.error('[FormScan] xlsx export failed', err);
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const onZip = (count, label) => {
    setZipping(true);
    toast.info(`Preparing ZIP of ${count} PDF${count > 1 ? 's' : ''}…`, { duration: 1500 });
    setTimeout(() => {
      setZipping(false);
      toast.success(`${slug(form.name)}-${label}.zip is ready — ${count} PDF${count > 1 ? 's' : ''} (simulated download).`);
    }, 1600);
  };

  const filtersActive = q || version !== 'all' || range !== 'any';

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <Link to="/forms" className="back-link">← Forms</Link>
          <h1>{form.name}</h1>
          <div className="head-meta">
            <StatusBadge status={form.status} />
            {latest && <span className="version-pill">v{latest.version}</span>}
            <span className="muted">{all.length} response{all.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
        <div className="head-actions">
          <Link className="btn btn-ghost" to={`/forms/${form.id}/edit`}>Edit form</Link>
          <button className="btn btn-ghost" onClick={() => setShareOpen(true)}>Share</button>
          <button className="btn btn-primary" onClick={onExport} disabled={!all.length || exporting}>
            {exporting ? <><Spinner label="Exporting" /> Exporting…</> : '⬇ Export all to .xlsx'}
          </button>
        </div>
      </div>

      {!loading && all.length > 0 && (
        <>
          <div className="toolbar">
            <div className="search">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input className="input" type="search" placeholder="Search name, email, reference…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search responses" />
            </div>
            <label className="select-label">
              <span>Version</span>
              <select className="input" value={version} onChange={(e) => setVersion(e.target.value)}>
                <option value="all">All versions</option>
                {versionsInUse.map((v) => <option key={v} value={v}>Version {v}</option>)}
              </select>
            </label>
            <label className="select-label">
              <span>Submitted</span>
              <select className="input" value={range} onChange={(e) => setRange(e.target.value)}>
                <option value="any">Any time</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="older">Older than 30 days</option>
              </select>
            </label>
            <label className="select-label">
              <span>Sort</span>
              <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name-asc">{keyFields[0]?.label || 'Name'} (A–Z)</option>
                <option value="name-desc">{keyFields[0]?.label || 'Name'} (Z–A)</option>
              </select>
            </label>
          </div>

          <div className="bulk-bar" role="region" aria-label="Bulk actions">
            <span>
              {selected.size ? <strong>{selected.size} selected</strong> : <span className="muted">Select responses for bulk download</span>}
              {selected.size > 0 && <button className="link-btn" onClick={() => setSelected(new Set())}>Clear</button>}
            </span>
            <span className="bulk-actions">
              <button className="btn btn-ghost btn-sm" disabled={!selected.size || zipping} onClick={() => onZip(selected.size, 'selected')}>
                ⬇ Download ZIP ({selected.size})
              </button>
              <button className="btn btn-ghost btn-sm" disabled={!filtered.length || zipping} onClick={() => onZip(filtered.length, filtersActive ? 'filtered' : 'all')}>
                ⬇ ZIP {filtersActive ? 'current filter' : 'all'} ({filtered.length})
              </button>
            </span>
          </div>
        </>
      )}

      <section className="card" aria-label="Responses">
        {loading ? (
          <SkeletonRows rows={5} />
        ) : all.length === 0 ? (
          <EmptyState
            icon="📭"
            title="No responses yet"
            action={form.status === 'Draft' ? <Link className="btn btn-primary" to={`/forms/${form.id}/edit`}>Finish & save the form</Link> : <button className="btn btn-primary" onClick={() => setShareOpen(true)}>Share form</button>}
          >
            {form.status === 'Draft' ? 'Save this form as a template, then share the link to collect responses.' : 'Share the link to start collecting responses. New submissions appear here automatically.'}
          </EmptyState>
        ) : filtered.length === 0 ? (
          <EmptyState icon="🔍" title="No responses match your filters" action={<button className="btn btn-ghost" onClick={() => { setQ(''); setVersion('all'); setRange('any'); }}>Clear filters</button>} />
        ) : (
          <>
            <table className="table responsive-table">
              <thead>
                <tr>
                  <th scope="col" className="check-col">
                    <input type="checkbox" checked={allOnPageSelected} onChange={togglePage} aria-label="Select all responses on this page" />
                  </th>
                  <th scope="col">Reference</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Version</th>
                  {keyFields.map((f) => <th key={f.id} scope="col">{f.label}</th>)}
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const vf = fieldsByVersion[r.version] || [];
                  return (
                    <tr key={r.id} className={selected.has(r.id) ? 'row-selected' : ''}>
                      <td className="check-col">
                        <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select response ${r.ref}`} />
                      </td>
                      <td data-label="Reference">
                        <Link to={`/forms/${form.id}/responses/${r.id}`} className="mono">{r.ref}</Link>
                      </td>
                      <td data-label="Submitted">{formatDateTime(r.submittedAt)}</td>
                      <td data-label="Version"><span className="version-pill">v{r.version}</span></td>
                      {keyFields.map((f) => {
                        const vfField = vf.find((x) => x.id === f.id) || f;
                        return <td key={f.id} data-label={f.label}>{displayValue(vfField, r.values[f.id]) || <span className="muted">—</span>}</td>;
                      })}
                      <td className="row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/forms/${form.id}/responses/${r.id}`)} aria-label={`View response ${r.ref}`}>View</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/forms/${form.id}/responses/${r.id}/pdf`)} aria-label={`Download response ${r.ref} as PDF`}>PDF</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} total={filtered.length} pageSize={pageSize} onPageSize={setPageSize} sizes={[5, 10, 25]} />
          </>
        )}
      </section>
      <ShareModal form={form} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}
