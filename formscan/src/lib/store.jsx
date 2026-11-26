import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { buildSeed } from './seed';
import { buildSampleFields, SAMPLE_PAGE_COUNT } from './sampleForm';
import { structuralSignature, uid } from './utils';

// All "backend" state lives here. It is mirrored to localStorage only so that
// the share link keeps working when opened in a new tab during the demo.
const STORAGE_KEY = 'formscan-poc-state-v1';

const StoreContext = createContext(null);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn('[FormScan] Could not read saved demo state, reseeding.', err);
  }
  return buildSeed();
}

export const latestVersion = (form) => form.versions[form.versions.length - 1] || null;

/** True when the working copy differs from the last saved version. */
export function isDirty(form) {
  const v = latestVersion(form);
  if (!v) return true;
  return JSON.stringify(v.fields) !== JSON.stringify(form.fields);
}

export function hasStructuralChanges(form) {
  const v = latestVersion(form);
  if (!v) return false;
  return structuralSignature(v.fields) !== structuralSignature(form.fields);
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('[FormScan] Could not persist demo state.', err);
    }
  }, [state]);

  // Keep tabs in sync (e.g. respondent submits in another tab).
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue));
        } catch {
          /* ignore malformed */
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const patchForm = useCallback((id, fn) => {
    setState((s) => ({
      ...s,
      forms: s.forms.map((f) => (f.id === id ? { ...fn(f), updatedAt: Date.now() } : f)),
    }));
  }, []);

  const actions = useMemo(
    () => ({
      // ---------- auth (simulated) ----------
      login(email, password) {
        const { user } = stateRef.current;
        if (!user || user.email.toLowerCase() !== email.trim().toLowerCase() || user.password !== password) {
          return 'Incorrect email or password.';
        }
        setState((s) => ({ ...s, session: { email: s.user.email, at: Date.now() } }));
        return '';
      },
      signup({ name, email, password }) {
        setState((s) => ({
          ...s,
          user: { name, email: email.trim(), organisation: '', password },
          session: { email: email.trim(), at: Date.now() },
        }));
      },
      logout() {
        setState((s) => ({ ...s, session: null }));
      },
      updateProfile(patch) {
        setState((s) => ({ ...s, user: { ...s.user, ...patch } }));
      },
      changePassword(current, next) {
        if (stateRef.current.user?.password !== current) return 'Current password is incorrect.';
        setState((s) => ({ ...s, user: { ...s.user, password: next } }));
        return '';
      },
      deleteAccount() {
        setState({ user: null, session: null, forms: [], responses: [] });
      },
      resetDemo() {
        const seed = buildSeed();
        setState((s) => ({ ...seed, session: s.session ? { email: seed.user.email, at: Date.now() } : null }));
      },

      // ---------- forms ----------
      createFormFromSample({ name, source }) {
        const id = uid('frm');
        const now = Date.now();
        setState((s) => ({
          ...s,
          forms: [
            {
              id,
              name: name || 'Employee Onboarding Form (scanned)',
              status: 'Draft',
              source,
              pages: SAMPLE_PAGE_COUNT,
              createdAt: now,
              updatedAt: now,
              reviewed: false,
              fields: buildSampleFields({ withFlags: true }),
              versions: [],
              shareId: `${uid('f').slice(2, 8)}-${Math.random().toString(36).slice(2, 6)}`,
              linkEnabled: false,
            },
            ...s.forms,
          ],
        }));
        return id;
      },
      renameForm(id, name) {
        patchForm(id, (f) => ({ ...f, name }));
      },
      setFields(id, fields) {
        patchForm(id, (f) => ({ ...f, fields: typeof fields === 'function' ? fields(f.fields) : fields }));
      },
      updateField(formId, fieldId, patch) {
        patchForm(formId, (f) => ({
          ...f,
          fields: f.fields.map((fl) => (fl.id === fieldId ? { ...fl, ...(typeof patch === 'function' ? patch(fl) : patch) } : fl)),
        }));
      },
      markReviewed(id) {
        patchForm(id, (f) => ({ ...f, reviewed: true }));
      },
      /**
       * Saves the working copy as the form's template.
       * newVersion=true appends a version (used when responses exist and the
       * structure changed); otherwise the latest version is overwritten.
       */
      saveForm(id, { newVersion }) {
        patchForm(id, (f) => {
          const snapshot = JSON.parse(JSON.stringify(f.fields));
          let versions;
          if (!f.versions.length) versions = [{ version: 1, createdAt: Date.now(), fields: snapshot }];
          else if (newVersion) versions = [...f.versions, { version: f.versions.length + 1, createdAt: Date.now(), fields: snapshot }];
          else versions = f.versions.map((v, i) => (i === f.versions.length - 1 ? { ...v, fields: snapshot } : v));
          return { ...f, versions, reviewed: true, status: f.status === 'Draft' ? 'Ready' : f.status };
        });
      },
      deleteForm(id) {
        setState((s) => ({
          ...s,
          forms: s.forms.filter((f) => f.id !== id),
          responses: s.responses.filter((r) => r.formId !== id),
        }));
      },
      setLinkEnabled(id, enabled) {
        patchForm(id, (f) => ({ ...f, linkEnabled: enabled, status: enabled ? 'Shared' : 'Disabled' }));
      },

      // ---------- responses ----------
      addResponse(formId, version, values) {
        const response = {
          id: uid('rsp'),
          ref: `FS-${Math.floor(10000 + Math.random() * 89999)}`,
          formId,
          version,
          submittedAt: Date.now(),
          values,
        };
        setState((s) => ({ ...s, responses: [response, ...s.responses] }));
        return response;
      },
    }),
    [patchForm],
  );

  const value = useMemo(() => ({ state, ...actions }), [state, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function useForm(id) {
  const { state } = useStore();
  return state.forms.find((f) => f.id === id) || null;
}

export function useResponseCounts() {
  const { state } = useStore();
  return useMemo(() => {
    const counts = {};
    state.responses.forEach((r) => {
      counts[r.formId] = (counts[r.formId] || 0) + 1;
    });
    return counts;
  }, [state.responses]);
}
