import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/ui';
import { useForm, useStore } from '../lib/store';
import { displayValue, formatDateTime, isEmptyValue } from '../lib/utils';

export function useResponseContext() {
  const { id, rid } = useParams();
  const form = useForm(id);
  const { state } = useStore();
  const formResponses = state.responses.filter((r) => r.formId === id).sort((a, b) => b.submittedAt - a.submittedAt);
  const response = formResponses.find((r) => r.id === rid);
  const fields = form?.versions.find((v) => v.version === response?.version)?.fields || [];
  const idx = formResponses.indexOf(response);
  return { form, response, fields, prev: formResponses[idx - 1], next: formResponses[idx + 1] };
}

export function MissingResponse({ form }) {
  return (
    <div className="page">
      <EmptyState icon="⚠" title="Response not found" action={<Link className="btn btn-primary" to={form ? `/forms/${form.id}/responses` : '/forms'}>Back</Link>}>
        It may have been deleted or the link is incorrect.
      </EmptyState>
    </div>
  );
}

function Value({ field, value }) {
  if (isEmptyValue(field, value)) return <span className="muted">Not answered</span>;
  if (field.type === 'signature') return <img src={value} alt="Respondent signature" className="sig-img" />;
  if (field.type === 'table') {
    const rows = value.filter((row) => row.some((c) => String(c || '').trim()));
    return (
      <div className="table-scroll">
        <table className="mini-table">
          <thead>
            <tr>{field.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>{row.map((c, j) => <td key={j}>{c || '—'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (field.type === 'textarea') return <span className="pre">{value}</span>;
  return <span>{displayValue(field, value)}</span>;
}

export default function ResponseDetail() {
  const { form, response, fields, prev, next } = useResponseContext();
  if (!form || !response) return <MissingResponse form={form} />;
  const inputs = fields.filter((f) => f.type !== 'static');

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <Link to={`/forms/${form.id}/responses`} className="back-link">← {form.name} responses</Link>
          <h1>Response <span className="mono">{response.ref}</span></h1>
          <div className="head-meta">
            <span className="version-pill">v{response.version}</span>
            <span className="muted">Submitted {formatDateTime(response.submittedAt)}</span>
          </div>
        </div>
        <div className="head-actions">
          <Link className="btn btn-primary" to={`/forms/${form.id}/responses/${response.id}/pdf`}>⬇ Download as PDF</Link>
        </div>
      </div>

      <section className="card">
        <dl className="detail-list">
          {inputs.map((f) => (
            <div key={f.id} className="detail-row">
              <dt>{f.label}</dt>
              <dd><Value field={f} value={response.values[f.id]} /></dd>
            </div>
          ))}
        </dl>
      </section>

      <nav className="prev-next" aria-label="Other responses">
        {prev ? <Link className="btn btn-ghost" to={`/forms/${form.id}/responses/${prev.id}`}>← Newer</Link> : <span />}
        {next ? <Link className="btn btn-ghost" to={`/forms/${form.id}/responses/${next.id}`}>Older →</Link> : <span />}
      </nav>
    </div>
  );
}
