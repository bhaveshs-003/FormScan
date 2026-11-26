export const uid = (prefix = 'id') =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** Formats an ISO date (YYYY-MM-DD) according to a field's date format rule. */
export function formatDateValue(iso, fmt = 'DD/MM/YYYY') {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  if (fmt === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (fmt === 'YYYY-MM-DD') return iso;
  return `${d}/${m}/${y}`;
}

export function formatDateTime(ts) {
  return new Date(ts).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function formatDay(ts) {
  return new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function timeAgo(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d > 1 ? 's' : ''} ago`;
  return formatDay(ts);
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/** Empty-value check that understands each field type's value shape. */
export function isEmptyValue(field, v) {
  if (v == null) return true;
  if (field.type === 'checkbox') return !Array.isArray(v) || v.length === 0;
  if (field.type === 'table') return !Array.isArray(v) || !v.some((row) => row.some((c) => String(c || '').trim()));
  return String(v).trim() === '';
}

/** Validates one respondent value against the field's type and rules. Returns an error string or ''. */
export function validateField(field, value) {
  if (field.type === 'static') return '';
  if (isEmptyValue(field, value)) {
    if (!field.required) return '';
    if (field.type === 'signature') return 'Please add your signature.';
    if (field.type === 'checkbox' || field.type === 'radio') return 'Please select an option.';
    if (field.type === 'table') return 'Please fill in at least one row.';
    return `${field.label} is required.`;
  }
  const rules = field.validation || {};
  if (field.type === 'text' || field.type === 'textarea') {
    const v = String(value).trim();
    const max = Number(rules.maxLength);
    if (max && v.length > max) return `Must be ${max} characters or fewer (currently ${v.length}).`;
    if (field.type === 'text') {
      if (rules.format === 'email' && !isEmail(v)) return 'Enter a valid email address, e.g. name@company.com.';
      if (rules.format === 'phone' && !/^\+?[\d\s()-]{7,20}$/.test(v)) return 'Enter a valid phone number (digits, spaces, +, - only).';
      if (rules.format === 'numeric' && !/^\d+$/.test(v)) return 'Use numbers only.';
      if (rules.format === 'alphanumeric' && !/^[a-z0-9]+$/i.test(v)) return 'Use letters and numbers only (no spaces or symbols).';
    }
  }
  if (field.type === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(value).getTime())) return 'Enter a valid date.';
  }
  return '';
}

/** Human-readable value for exports, previews and detail screens. */
export function displayValue(field, value) {
  if (isEmptyValue(field, value)) return '';
  switch (field.type) {
    case 'checkbox':
      return value.join(', ');
    case 'date':
      return formatDateValue(value, field.validation?.dateFormat);
    case 'signature':
      return 'Signed';
    case 'table':
      return value
        .filter((row) => row.some((c) => String(c || '').trim()))
        .map((row) => row.map((c) => c || '—').join(' / '))
        .join('; ');
    default:
      return String(value);
  }
}

/**
 * Signature of the parts of a form that change its data structure. Label,
 * required and validation edits do not create a new version; adding, removing
 * or retyping fields, or changing options/columns, does.
 */
export function structuralSignature(fields) {
  return JSON.stringify(
    fields.map((f) => [f.id, f.type, f.options || null, f.columns || null, f.rows || null]),
  );
}

/** Creates a mock handwritten signature as an SVG data URL (deterministic per name). */
export function mockSignature(name = 'A B') {
  let seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  let x = 14;
  let d = `M ${x} ${50 + rnd() * 10}`;
  const strokes = 6 + Math.floor(rnd() * 4);
  for (let i = 0; i < strokes; i++) {
    const nx = x + 22 + rnd() * 18;
    d += ` C ${x + 8} ${10 + rnd() * 20}, ${nx - 8} ${60 + rnd() * 25}, ${nx} ${30 + rnd() * 30}`;
    x = nx;
  }
  d += ` M 20 ${70 + rnd() * 6} Q ${x / 2} ${62 + rnd() * 10} ${x + 10} ${66 + rnd() * 6}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(x + 24, 200)} 90"><path d="${d}" fill="none" stroke="#1e3a8a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
