import { useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { latestVersion, useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { Modal, StatusBadge, Toggle } from './ui';

export const shareUrl = (form) => `${window.location.origin}/f/${form.shareId}`;

export async function copyText(text, inputEl) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers/contexts without the async clipboard API.
    if (!inputEl) return false;
    inputEl.select();
    return document.execCommand('copy');
  }
}

export default function ShareModal({ form, open, onClose }) {
  const { setLinkEnabled } = useStore();
  const toast = useToast();
  const inputRef = useRef(null);
  const helpId = useId();
  if (!form) return null;
  const url = shareUrl(form);
  const v = latestVersion(form);
  const isDraft = form.status === 'Draft' || !v;

  const onCopy = async () => {
    const ok = await copyText(url, inputRef.current);
    if (ok) toast.success('Link copied to clipboard.');
    else toast.error('Could not copy automatically — select the link and copy it manually.');
  };

  return (
    <Modal open={open} onClose={onClose} title={`Share “${form.name}”`}>
      {isDraft ? (
        <div className="callout callout-info">
          <p>
            <strong>Save this form as a template before sharing.</strong> Respondents always see the latest saved version.
          </p>
          <Link to={`/forms/${form.id}/edit`} className="btn btn-primary btn-sm" onClick={onClose}>
            Open editor
          </Link>
        </div>
      ) : (
        <div className="share-body">
          <div className="share-status">
            <StatusBadge status={form.status} />
            <span className="muted">Link points to Version {v.version}</span>
          </div>
          <label className="field-label" htmlFor="share-url">
            Public form link
          </label>
          <div className="copy-row">
            <input id="share-url" ref={inputRef} className="input mono" readOnly value={url} onFocus={(e) => e.target.select()} aria-describedby={helpId} />
            <button className="btn btn-primary" onClick={onCopy} disabled={!form.linkEnabled}>
              Copy link
            </button>
          </div>
          <p id={helpId} className="hint">
            Anyone with the link can respond — no login required.
          </p>
          <div className="share-toggle">
            <Toggle
              id="link-enabled"
              checked={form.linkEnabled}
              label={form.linkEnabled ? 'Link enabled — accepting responses' : 'Link disabled — not accepting responses'}
              onChange={(on) => {
                setLinkEnabled(form.id, on);
                toast.success(on ? 'Link enabled. The form is now accepting responses.' : 'Link disabled. Respondents will see a closed message.');
              }}
            />
          </div>
          <div className="share-actions">
            <a className="btn btn-ghost" href={url} target="_blank" rel="noopener noreferrer">
              Open respondent view ↗
            </a>
            <Link className="btn btn-ghost" to={`/f/${form.shareId}`} onClick={onClose}>
              Open in this tab
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
