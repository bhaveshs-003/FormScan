import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Steps } from '../components/ui';

const ACCEPT = ['pdf', 'docx', 'jpg', 'jpeg', 'png', 'heic'];
const MAX_BYTES = 10 * 1024 * 1024;

const fmtSize = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const ext = (name) => name.split('.').pop().toLowerCase();

/** Validates by extension (HEIC often has no MIME type in browsers) and size. */
function validate(file) {
  if (!ACCEPT.includes(ext(file.name))) {
    return `“${file.name}” is not a supported file type. Please upload a PDF, DOCX, JPG, PNG or HEIC file.`;
  }
  if (file.size > MAX_BYTES) {
    return `“${file.name}” is ${fmtSize(file.size)}. The maximum file size is 10 MB — try compressing it or splitting it into smaller files.`;
  }
  if (file.size === 0) return `“${file.name}” appears to be empty.`;
  return '';
}

export default function Upload() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [name, setName] = useState('');

  const accept = (f) => {
    if (!f) return;
    const err = validate(f);
    setError(err);
    setFile(err ? null : { name: f.name, size: f.size, type: ext(f.name).toUpperCase() });
    if (!err && !name) setName(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  };

  return (
    <div className="page page-narrow">
      <Steps current={0} />
      <div className="page-head">
        <div>
          <Link to="/forms" className="back-link">← Forms</Link>
          <h1>Upload a form</h1>
          <p className="muted">We’ll detect the fields and keep the original layout.</p>
        </div>
      </div>

      <section className="card card-pad">
        <div
          className={`dropzone ${over ? 'is-over' : ''} ${error ? 'is-error' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (e.dataTransfer.files.length > 1) {
              setError('Please upload one file at a time.');
              return;
            }
            accept(e.dataTransfer.files[0]);
          }}
        >
          <div className="dz-icon" aria-hidden="true">⬆</div>
          <p className="dz-title">Drag and drop your form here</p>
          <p className="muted">PDF, DOCX, JPG, PNG or HEIC · up to 10 MB</p>
          <button className="btn btn-primary" onClick={() => inputRef.current.click()}>
            Browse files
          </button>
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            accept=".pdf,.docx,.jpg,.jpeg,.png,.heic"
            onChange={(e) => {
              accept(e.target.files[0]);
              e.target.value = '';
            }}
            aria-label="Choose a form file"
          />
        </div>

        {error && (
          <div className="callout callout-error" role="alert">
            <strong>Upload failed.</strong> {error}
          </div>
        )}

        {file && (
          <div className="file-card" role="status">
            <span className="file-type">{file.type}</span>
            <div className="grow">
              <strong>{file.name}</strong>
              <small className="muted block">{fmtSize(file.size)} · Ready to process</small>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setFile(null)} aria-label="Remove file">Remove</button>
          </div>
        )}

        {file && (
          <div className="form-row">
            <label className="field-label" htmlFor="form-name">Form name</label>
            <input id="form-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}

        <div className="demo-box">
          <span className="muted">Demo shortcuts:</span>
          <button className="btn btn-ghost btn-sm" onClick={() => accept({ name: 'Employee_Onboarding_Form.pdf', size: 1.8 * 1024 * 1024 })}>Valid PDF (1.8 MB)</button>
          <button className="btn btn-ghost btn-sm" onClick={() => accept({ name: 'onboarding-notes.txt', size: 4096 })}>Unsupported type</button>
          <button className="btn btn-ghost btn-sm" onClick={() => accept({ name: 'scanned-batch.pdf', size: 14.2 * 1024 * 1024 })}>Oversize (14.2 MB)</button>
        </div>

        <div className="form-actions">
          <Link to="/forms" className="btn btn-ghost">Cancel</Link>
          <button
            className="btn btn-primary"
            disabled={!file}
            onClick={() => navigate('/forms/new/processing', { state: { source: 'upload', fileName: file.name, name: name.trim() } })}
          >
            Process Form
          </button>
        </div>
      </section>
    </div>
  );
}
