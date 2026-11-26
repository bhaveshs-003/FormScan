// Geometry for the sample "Employee Onboarding Form".
// Page coordinate system: 850 x 1100 units (US Letter at 100 dpi).
// The printed page drawing (PageSvg) and the detected field boxes below both
// read from these constants, so overlays line up exactly with the paper.

export const PAGE_W = 850;
export const PAGE_H = 1100;
export const SAMPLE_PAGE_COUNT = 2;

export const G = {
  p1: {
    logo: { x: 50, y: 38, w: 170, h: 70 },
    name: { x: 50, y: 236, w: 480, h: 34 },
    empId: { x: 560, y: 236, w: 240, h: 34 },
    dob: { x: 50, y: 306, w: 230, h: 34 },
    email: { x: 310, y: 306, w: 490, h: 34 },
    phone: { x: 50, y: 376, w: 300, h: 34 },
    gender: {
      x: 372, y: 378, w: 430, h: 30,
      options: [
        { label: 'Male', cx: 388, cy: 393 },
        { label: 'Female', cx: 468, cy: 393 },
        { label: 'Other', cx: 560, cy: 393 },
        { label: 'Prefer not to say', cx: 642, cy: 393 },
      ],
    },
    address: { x: 50, y: 446, w: 750, h: 90 },
    dept: { x: 50, y: 621, w: 360, h: 34 },
    start: { x: 440, y: 621, w: 230, h: 34 },
    empType: {
      x: 42, y: 693, w: 560, h: 30,
      options: [
        { label: 'Full-time', cx: 58, cy: 708 },
        { label: 'Part-time', cx: 198, cy: 708 },
        { label: 'Contract', cx: 338, cy: 708 },
        { label: 'Intern', cx: 468, cy: 708 },
      ],
    },
    manager: { x: 50, y: 761, w: 480, h: 34 },
  },
  p2: {
    table: { x: 50, y: 165, w: 750, headerH: 34, rowH: 36, rows: 4, colW: [300, 200, 250] },
    equipment: {
      x: 42, y: 430, w: 640, h: 30,
      options: [
        { label: 'Laptop', cx: 58, cy: 445 },
        { label: 'Mobile phone', cx: 198, cy: 445 },
        { label: 'Access card', cx: 368, cy: 445 },
        { label: 'Parking permit', cx: 528, cy: 445 },
      ],
    },
    notes: { x: 50, y: 503, w: 750, h: 100 },
    declare: {
      x: 42, y: 722, w: 640, h: 30,
      options: [{ label: 'I confirm the information provided is accurate and complete', cx: 58, cy: 737 }],
    },
    signature: { x: 50, y: 793, w: 380, h: 100 },
    signDate: { x: 470, y: 793, w: 230, h: 34 },
  },
};

const t = G.p2.table;
const TABLE_H = t.headerH + t.rowH * t.rows;
const box = (g) => ({ x: g.x, y: g.y, w: g.w, h: g.h });
const optBoxes = (g) => g.options.map((o) => ({ label: o.label, cx: o.cx, cy: o.cy }));
const opts = (g) => g.options.map((o) => o.label);

/**
 * Builds the "AI detected" field list for the sample form.
 * @param {{withFlags?: boolean}} opts withFlags=true simulates a fresh scan
 *   (2 low-confidence fields + an unsupported table); false = all resolved.
 */
export function buildSampleFields({ withFlags = false } = {}) {
  return [
    { id: 'f_logo', page: 1, type: 'static', label: 'Company logo', ...box(G.p1.logo), required: false },
    { id: 'f_name', page: 1, type: 'text', label: 'Full name', ...box(G.p1.name), required: true, validation: { format: 'none', maxLength: 80 } },
    { id: 'f_empid', page: 1, type: 'text', label: 'Employee ID', ...box(G.p1.empId), required: false, validation: { format: 'alphanumeric', maxLength: 10 } },
    {
      id: 'f_dob', page: 1, type: 'date', label: 'Date of birth', ...box(G.p1.dob), required: false,
      validation: { dateFormat: 'DD/MM/YYYY' }, confidence: withFlags ? 'low' : 'high',
      lowReason: 'Segmented DD / MM / YYYY block could also be three short text boxes.',
    },
    { id: 'f_email', page: 1, type: 'text', label: 'Email address', ...box(G.p1.email), required: true, validation: { format: 'email', maxLength: 120 } },
    {
      id: 'f_phone', page: 1, type: 'text', label: 'Phone number', ...box(G.p1.phone), required: false,
      validation: { format: 'phone', maxLength: 20 }, confidence: withFlags ? 'low' : 'high',
      lowReason: 'Label partly obscured in the scan — OCR read "Ph0ne N0".',
    },
    { id: 'f_gender', page: 1, type: 'radio', label: 'Gender', ...box(G.p1.gender), required: false, options: opts(G.p1.gender), optionBoxes: optBoxes(G.p1.gender) },
    { id: 'f_address', page: 1, type: 'textarea', label: 'Residential address', ...box(G.p1.address), required: false, validation: { maxLength: 300 } },
    { id: 'f_dept', page: 1, type: 'text', label: 'Department', ...box(G.p1.dept), required: true, validation: { format: 'none', maxLength: 60 } },
    { id: 'f_start', page: 1, type: 'date', label: 'Start date', ...box(G.p1.start), required: true, validation: { dateFormat: 'DD/MM/YYYY' } },
    { id: 'f_emptype', page: 1, type: 'radio', label: 'Employment type', ...box(G.p1.empType), required: true, options: opts(G.p1.empType), optionBoxes: optBoxes(G.p1.empType) },
    { id: 'f_manager', page: 1, type: 'text', label: 'Reporting manager', ...box(G.p1.manager), required: false, validation: { format: 'none', maxLength: 80 } },
    {
      id: 'f_contacts', page: 2, type: 'table', label: 'Emergency contacts', x: t.x, y: t.y, w: t.w, h: TABLE_H,
      required: false, columns: ['Name', 'Relationship', 'Phone'], rows: t.rows, colW: t.colW, headerH: t.headerH,
      flag: withFlags ? 'unsupported' : null,
      flagReason: 'Merged header row and ruled grid could not be mapped automatically.',
    },
    { id: 'f_equipment', page: 2, type: 'checkbox', label: 'Equipment required', ...box(G.p2.equipment), required: false, options: opts(G.p2.equipment), optionBoxes: optBoxes(G.p2.equipment) },
    { id: 'f_notes', page: 2, type: 'textarea', label: 'Additional notes', ...box(G.p2.notes), required: false, validation: { maxLength: 500 } },
    { id: 'f_declare', page: 2, type: 'checkbox', label: 'Declaration', ...box(G.p2.declare), required: true, options: ['I confirm the information provided is accurate and complete'], optionBoxes: optBoxes(G.p2.declare) },
    { id: 'f_signature', page: 2, type: 'signature', label: 'Employee signature', ...box(G.p2.signature), required: true },
    { id: 'f_signdate', page: 2, type: 'date', label: 'Date signed', ...box(G.p2.signDate), required: true, validation: { dateFormat: 'DD/MM/YYYY' } },
  ].map((f) => ({ confidence: 'high', flag: null, ...f }));
}
