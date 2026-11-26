import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { BrandMark, ConfirmModal } from './ui';

export function useOutsideClose(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);
  return ref;
}

export function AddFormMenu({ align = 'right', label = '+ Add Form', className = 'btn btn-primary' }) {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClose(open, setOpen);
  const navigate = useNavigate();
  const go = (to) => {
    setOpen(false);
    navigate(to);
  };
  return (
    <div className="menu-wrap" ref={ref}>
      <button className={className} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className={`menu menu-${align}`} role="menu">
          <button role="menuitem" className="menu-item" onClick={() => go('/forms/new/scan')}>
            <span className="menu-icon" aria-hidden="true">📷</span>
            <span>
              <strong>Scan New Form</strong>
              <small>Use your camera to capture paper pages</small>
            </span>
          </button>
          <button role="menuitem" className="menu-item" onClick={() => go('/forms/new/upload')}>
            <span className="menu-icon" aria-hidden="true">⬆</span>
            <span>
              <strong>Upload File</strong>
              <small>PDF, DOCX, JPG, PNG or HEIC up to 10 MB</small>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { state, logout, resetDemo } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useOutsideClose(open, setOpen);
  const initials = (state.user?.name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="avatar-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label="Account menu">
        <span className="avatar">{initials}</span>
        <span className="avatar-name">{state.user?.name}</span>
      </button>
      {open && (
        <div className="menu menu-right" role="menu">
          <div className="menu-header">
            <strong>{state.user?.name}</strong>
            <small>{state.user?.email}</small>
          </div>
          <button role="menuitem" className="menu-item" onClick={() => { setOpen(false); navigate('/profile'); }}>
            My Profile
          </button>
          <button role="menuitem" className="menu-item" onClick={() => { setOpen(false); setConfirmReset(true); }}>
            Reset demo data
          </button>
          <button role="menuitem" className="menu-item" onClick={() => { logout(); navigate('/login'); }}>
            Log out
          </button>
        </div>
      )}
      <ConfirmModal
        open={confirmReset}
        title="Reset demo data?"
        message="This restores the 4 sample forms and 25 sample responses and removes anything you created in this browser."
        confirmLabel="Reset data"
        danger
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemo();
          setConfirmReset(false);
          navigate('/forms');
          toast.success('Demo data has been reset.');
        }}
      />
    </div>
  );
}

export default function AppLayout() {
  const { pathname } = useLocation();
  const wide = /\/(edit|review)$/.test(pathname);
  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/forms" className="brand" aria-label="FormScan home">
            <BrandMark />
            <span>FormScan</span>
            <span className="poc-pill">POC</span>
          </Link>
          <nav className="topnav" aria-label="Main">
            <NavLink to="/forms" end>
              Forms
            </NavLink>
            <NavLink to="/profile">Profile</NavLink>
          </nav>
          <div className="topbar-actions">
            <AddFormMenu label="+ Add Form" />
            <UserMenu />
          </div>
        </div>
      </header>
      <main id="main" className={`main ${wide ? 'main-wide' : ''}`} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
