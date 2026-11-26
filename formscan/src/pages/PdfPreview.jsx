import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import FilledValues from '../components/FilledValues';
import PageSvg from '../components/PageSvg';
import { Spinner } from '../components/ui';
import { downloadPagesAsPdf } from '../lib/exporters';
import { useToast } from '../lib/toast';
import { formatDateTime, slug } from '../lib/utils';
import { MissingResponse, useResponseContext } from './ResponseDetail';

export default function PdfPreview() {
  const { form, response, fields } = useResponseContext();
  const toast = useToast();
  const pageRefs = useRef([]);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(1);

  if (!form || !response) return <MissingResponse form={form} />;
  const title = form.name.replace(/\s*\(.*\)$/, '');

  const download = async () => {
    setBusy(true);
    try {
      const name = `${slug(form.name)}-${response.ref}.pdf`;
      await downloadPagesAsPdf(pageRefs.current.filter(Boolean), name);
      toast.success(`Downloaded ${name}.`);
    } catch (err) {
      console.error('[FormScan] PDF generation failed', err);
      toast.error('Could not generate the PDF. Try the Print option instead.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page pdf-page">
      <div className="page-head no-print">
        <div>
          <Link to={`/forms/${form.id}/responses/${response.id}`} className="back-link">← Response {response.ref}</Link>
          <h1>PDF preview</h1>
          <p className="muted">
            Original layout with answers placed in their field positions · v{response.version} · {formatDateTime(response.submittedAt)}
          </p>
        </div>
        <div className="head-actions">
          <div className="zoom" role="group" aria-label="Zoom">
            <button className="btn btn-ghost btn-sm" onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))} aria-label="Zoom out">−</button>
            <span className="mono">{Math.round(zoom * 100)}%</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setZoom((z) => Math.min(1.6, z + 0.2))} aria-label="Zoom in">+</button>
          </div>
          <button className="btn btn-ghost" onClick={() => window.print()}>Print</button>
          <button className="btn btn-primary" onClick={download} disabled={busy}>
            {busy ? <><Spinner label="Generating PDF" /> Generating…</> : '⬇ Download PDF'}
          </button>
        </div>
      </div>
      <div className="pdf-pages" style={{ '--zoom': zoom }}>
        {Array.from({ length: form.pages }).map((_, i) => (
          <div className="pdf-sheet" key={i}>
            <PageSvg ref={(el) => (pageRefs.current[i] = el)} page={i + 1} title={title} label={`Page ${i + 1} with response values`}>
              <FilledValues fields={fields} values={response.values} page={i + 1} />
            </PageSvg>
            <span className="pdf-page-num no-print">Page {i + 1} of {form.pages}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
