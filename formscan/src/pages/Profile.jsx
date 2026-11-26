import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../components/ui';
import { useResponseCounts, useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { isEmail } from '../lib/utils';

const Err = ({ id, children }) => (children ? <p id={id} className="field-error" role="alert">{children}</p> : null);

function Row({ id, label, error, children, hint }) {
  return (
    <div className="form-row">
      <label className="field-label" htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      <Err id={`${id}-err`}>{error}</Err>
    </div>
  );
}

const aria = (id, err) => ({ 'aria-invalid': !!err || undefined, 'aria-describedby': err ? `${id}-err` : undefined });

export default function Profile() {
  const { state, updateProfile, changePassword, deleteAccount } = useStore();
  const counts = useResponseCounts();
  const toast = useToast();
  const navigate = useNavigate();
  const user = state.user || { name: '', email: '', organisation: '' };

  const [editing, setEditing] = useState(false);
  const [p, setP] = useState({ name: user.name, email: user.email, organisation: user.organisation || '' });
  const [pErr, setPErr] = useState({});

  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErr, setPwErr] = useState({});

  const [delOpen, setDelOpen] = useState(false);
  const [delText, setDelText] = useState('');

  const totalResponses = Object.values(counts).reduce((a, b) => a + b, 0);

  const saveProfile = (e) => {
    e.preventDefault();
    const errs = {};
    if (!p.name.trim()) errs.name = 'Enter your name.';
    if (!isEmail(p.email)) errs.email = 'Enter a valid email address.';
    setPErr(errs);
    if (Object.keys(errs).length) return;
    updateProfile({ name: p.name.trim(), email: p.email.trim(), organisation: p.organisation.trim() });
    setEditing(false);
    toast.success('Profile updated.');
  };

  const savePassword = (e) => {
    e.preventDefault();
    const errs = {};
    if (!pw.current) errs.current = 'Enter your current password.';
    if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) errs.next = 'Use at least 8 characters, including a letter and a number.';
    else if (pw.next === pw.current) errs.next = 'New password must be different from the current one.';
    if (pw.confirm !== pw.next) errs.confirm = 'Passwords do not match.';
    if (Object.keys(errs).length) {
      setPwErr(errs);
      return;
    }
    const err = changePassword(pw.current, pw.next);
    if (err) {
      setPwErr({ current: err });
      return;
    }
    setPwErr({});
    setPw({ current: '', next: '', confirm: '' });
    toast.success('Password changed.');
  };

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>My Profile</h1>
          <p className="muted">Manage your account details and security.</p>
        </div>
      </div>

      <section className="card card-pad" aria-labelledby="pd-title">
        <div className="section-head">
          <h2 id="pd-title">Profile details</h2>
          {!editing && <button className="btn btn-ghost btn-sm" onClick={() => { setP({ name: user.name, email: user.email, organisation: user.organisation || '' }); setEditing(true); }}>Edit</button>}
        </div>
        {editing ? (
          <form onSubmit={saveProfile} noValidate className="stack">
            <Row id="pf-name" label="Full name" error={pErr.name}>
              <input id="pf-name" className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} autoComplete="name" {...aria('pf-name', pErr.name)} />
            </Row>
            <Row id="pf-email" label="Email" error={pErr.email} hint="Used to log in. (Simulated — no verification email is sent.)">
              <input id="pf-email" className="input" type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} autoComplete="email" {...aria('pf-email', pErr.email)} />
            </Row>
            <Row id="pf-org" label="Organisation">
              <input id="pf-org" className="input" value={p.organisation} onChange={(e) => setP({ ...p, organisation: e.target.value })} autoComplete="organization" />
            </Row>
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => { setEditing(false); setPErr({}); }}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save changes</button>
            </div>
          </form>
        ) : (
          <dl className="detail-list compact">
            <div className="detail-row"><dt>Full name</dt><dd>{user.name}</dd></div>
            <div className="detail-row"><dt>Email</dt><dd>{user.email}</dd></div>
            <div className="detail-row"><dt>Organisation</dt><dd>{user.organisation || <span className="muted">Not set</span>}</dd></div>
          </dl>
        )}
      </section>

      <section className="card card-pad" aria-labelledby="pw-title">
        <h2 id="pw-title">Change password</h2>
        <form onSubmit={savePassword} noValidate className="stack">
          <Row id="pw-current" label="Current password" error={pwErr.current}>
            <input id="pw-current" className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} {...aria('pw-current', pwErr.current)} />
          </Row>
          <Row id="pw-next" label="New password" error={pwErr.next} hint="At least 8 characters, including a letter and a number.">
            <input id="pw-next" className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} {...aria('pw-next', pwErr.next)} />
          </Row>
          <Row id="pw-confirm" label="Confirm new password" error={pwErr.confirm}>
            <input id="pw-confirm" className="input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} {...aria('pw-confirm', pwErr.confirm)} />
          </Row>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Update password</button>
          </div>
        </form>
      </section>

      <section className="card card-pad danger-zone" aria-labelledby="dz-title">
        <h2 id="dz-title">Delete account</h2>
        <p className="muted">Permanently delete your account, all {state.forms.length} forms and {totalResponses} responses. Shared links will stop working.</p>
        <button className="btn btn-danger" onClick={() => { setDelText(''); setDelOpen(true); }}>Delete account…</button>
      </section>

      <Modal
        open={delOpen}
        onClose={() => setDelOpen(false)}
        title="Delete your account?"
        size="sm"
        tone="danger"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setDelOpen(false)}>Cancel</button>
            <button
              className="btn btn-danger"
              disabled={delText !== 'DELETE'}
              onClick={() => {
                deleteAccount();
                toast.success('Your account and all data have been deleted.');
                navigate('/signup', { replace: true });
              }}
            >
              Delete everything
            </button>
          </>
        }
      >
        <div className="callout callout-error">
          <strong>This can’t be undone.</strong> All <strong>{state.forms.length} forms</strong> and <strong>{totalResponses} responses</strong> will be removed, and every shared link will stop working.
        </div>
        <div className="form-row">
          <label className="field-label" htmlFor="del-confirm">Type <code>DELETE</code> to confirm</label>
          <input id="del-confirm" className="input" value={delText} onChange={(e) => setDelText(e.target.value)} autoComplete="off" />
        </div>
      </Modal>
    </div>
  );
}
