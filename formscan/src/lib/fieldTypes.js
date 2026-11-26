// Single source of truth for field types: label, colour, short code and the
// "detected as" description used in the Review panel. Colours are reused by the
// Review overlay, Editor overlay and Legend so they stay consistent.

export const FIELD_TYPES = {
  text: {
    label: 'Text input',
    short: 'Aa',
    color: '#2563eb',
    detectedAs: 'Single-line box',
  },
  textarea: {
    label: 'Multi-line text',
    short: '¶',
    color: '#7c3aed',
    detectedAs: 'Large box',
  },
  checkbox: {
    label: 'Checkbox',
    short: '☑',
    color: '#0d9488',
    detectedAs: 'Square boxes',
  },
  radio: {
    label: 'Radio group',
    short: '◉',
    color: '#db2777',
    detectedAs: 'Round boxes',
  },
  date: {
    label: 'Date picker',
    short: '📅',
    color: '#16a34a',
    detectedAs: 'Date block',
  },
  table: {
    label: 'Table input',
    short: '▦',
    color: '#334155',
    detectedAs: 'Grid / table',
  },
  static: {
    label: 'Static element',
    short: '🖼',
    color: '#94a3b8',
    detectedAs: 'Image / drawing',
  },
  signature: {
    label: 'Signature pad',
    short: '✍',
    color: '#0891b2',
    detectedAs: 'Signature box',
  },
};

export const FLAG_COLORS = {
  low: '#d97706',
  unsupported: '#dc2626',
};

export const TYPE_KEYS = Object.keys(FIELD_TYPES);

export const TEXT_FORMATS = [
  { value: 'none', label: 'Any text' },
  { value: 'email', label: 'Email address' },
  { value: 'phone', label: 'Phone number' },
  { value: 'numeric', label: 'Numbers only' },
  { value: 'alphanumeric', label: 'Letters & numbers only' },
];

export const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

/** Fields that collect a value from respondents (everything but static). */
export const isInputField = (f) => f.type !== 'static';

/**
 * Returns a copy of `field` converted to `type`, keeping shared props
 * (id, label, geometry, required) and resetting type-specific defaults.
 */
export function convertFieldType(field, type) {
  const base = {
    id: field.id,
    page: field.page,
    x: field.x,
    y: field.y,
    w: field.w,
    h: field.h,
    label: field.label,
    required: type === 'static' ? false : field.required,
    type,
    confidence: 'high',
    flag: null,
  };
  switch (type) {
    case 'text':
      return { ...base, validation: { format: 'none', maxLength: '' } };
    case 'textarea':
      return { ...base, validation: { maxLength: '' } };
    case 'date':
      return { ...base, validation: { dateFormat: 'DD/MM/YYYY' } };
    case 'radio':
    case 'checkbox':
      return {
        ...base,
        options: field.options?.length ? field.options : ['Option 1', 'Option 2'],
        optionBoxes: field.optionBoxes,
      };
    case 'table':
      return {
        ...base,
        columns: field.columns?.length ? field.columns : ['Column 1', 'Column 2', 'Column 3'],
        rows: field.rows || 4,
      };
    default:
      return base;
  }
}
