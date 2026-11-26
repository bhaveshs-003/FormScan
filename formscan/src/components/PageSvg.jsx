import { forwardRef, useId } from 'react';
import { G, PAGE_H, PAGE_W } from '../lib/sampleForm';

// Renders the sample form as a realistic scanned paper page. System fonts only,
// so the SVG can also be rasterised for PDF export.

const INK = '#1f2328';
const FONT = 'Arial, Helvetica, sans-serif';

const Label = ({ x, y, children, req }) => (
  <text x={x} y={y} fontSize="12.5" fontFamily={FONT} fill={INK} fontWeight="600" letterSpacing="0.3">
    {children}
    {req && <tspan fill="#b91c1c"> *</tspan>}
  </text>
);

const Box = ({ g }) => <rect x={g.x} y={g.y} width={g.w} height={g.h} fill="none" stroke={INK} strokeWidth="1.2" />;

const Section = ({ y, children }) => (
  <g>
    <rect x="40" y={y} width="770" height="28" fill="#d9dde3" />
    <text x="52" y={y + 19} fontSize="13" fontFamily={FONT} fontWeight="700" fill={INK} letterSpacing="1">
      {children}
    </text>
  </g>
);

const Circle = ({ o }) => (
  <g>
    <circle cx={o.cx} cy={o.cy} r="7.5" fill="none" stroke={INK} strokeWidth="1.3" />
    <text x={o.cx + 14} y={o.cy + 4.5} fontSize="12.5" fontFamily={FONT} fill={INK}>
      {o.label}
    </text>
  </g>
);

const Square = ({ o }) => (
  <g>
    <rect x={o.cx - 7.5} y={o.cy - 7.5} width="15" height="15" fill="none" stroke={INK} strokeWidth="1.3" />
    <text x={o.cx + 14} y={o.cy + 4.5} fontSize="12.5" fontFamily={FONT} fill={INK}>
      {o.label}
    </text>
  </g>
);

export const LogoArt = ({ x = 0, y = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="0" y="6" width="58" height="58" rx="10" fill="#1e3a5f" />
    <path d="M14 50 L29 16 L44 50 M20 38 H38" stroke="#f5f5f4" strokeWidth="5" fill="none" strokeLinejoin="round" />
    <text x="68" y="34" fontSize="22" fontFamily={FONT} fontWeight="800" fill="#1e3a5f" letterSpacing="1">
      ACME
    </text>
    <text x="68" y="54" fontSize="11" fontFamily={FONT} fill="#475569" letterSpacing="2.4">
      INDUSTRIES
    </text>
  </g>
);

function DateBox({ g }) {
  const segs = ['D', 'D', '/', 'M', 'M', '/', 'Y', 'Y', 'Y', 'Y'];
  const cw = g.w / segs.length;
  return (
    <g>
      <Box g={g} />
      {segs.map((s, i) => (
        <g key={i}>
          {i > 0 && s !== '/' && segs[i - 1] !== '/' && (
            <line x1={g.x + cw * i} y1={g.y + g.h - 9} x2={g.x + cw * i} y2={g.y + g.h} stroke={INK} strokeWidth="0.8" />
          )}
          <text
            x={g.x + cw * i + cw / 2}
            y={g.y + g.h / 2 + 4}
            textAnchor="middle"
            fontSize={s === '/' ? 15 : 10}
            fontFamily={FONT}
            fill={s === '/' ? INK : '#9ca3af'}
          >
            {s}
          </text>
        </g>
      ))}
    </g>
  );
}

function Ruled({ g, gap = 22 }) {
  const lines = [];
  for (let y = g.y + gap; y < g.y + g.h - 4; y += gap) lines.push(y);
  return (
    <g>
      <Box g={g} />
      {lines.map((y) => (
        <line key={y} x1={g.x + 8} x2={g.x + g.w - 8} y1={y} y2={y} stroke="#9ca3af" strokeWidth="0.7" strokeDasharray="2 3" />
      ))}
    </g>
  );
}

function Page1({ title }) {
  const p = G.p1;
  return (
    <g>
      <LogoArt x={p.logo.x} y={p.logo.y} />
      <text x="800" y="70" textAnchor="end" fontSize="22" fontFamily={FONT} fontWeight="800" fill={INK} letterSpacing="0.6">
        {title.toUpperCase()}
      </text>
      <text x="800" y="94" textAnchor="end" fontSize="11" fontFamily={FONT} fill="#4b5563" letterSpacing="1">
        HR-ONB-01 · REV 3 · CONFIDENTIAL WHEN COMPLETED
      </text>
      <line x1="40" x2="810" y1="125" y2="125" stroke={INK} strokeWidth="2" />
      <text x="40" y="152" fontSize="11.5" fontFamily={FONT} fill="#374151" fontStyle="italic">
        Please complete in BLOCK CAPITALS using black ink. Fields marked * are mandatory.
      </text>

      <Section y={175}>SECTION A — PERSONAL DETAILS</Section>
      <Label x={p.name.x} y={p.name.y - 8} req>Full Name</Label>
      <Box g={p.name} />
      <Label x={p.empId.x} y={p.empId.y - 8}>Employee ID</Label>
      <Box g={p.empId} />
      <Label x={p.dob.x} y={p.dob.y - 8}>Date of Birth</Label>
      <DateBox g={p.dob} />
      <Label x={p.email.x} y={p.email.y - 8} req>Email Address</Label>
      <Box g={p.email} />
      <Label x={p.phone.x} y={p.phone.y - 8}>Phone No.</Label>
      <Box g={p.phone} />
      <Label x={p.gender.x + 8} y={p.phone.y - 8}>Gender</Label>
      {p.gender.options.map((o) => <Circle key={o.label} o={o} />)}
      <Label x={p.address.x} y={p.address.y - 8}>Residential Address</Label>
      <Ruled g={p.address} />

      <Section y={560}>SECTION B — EMPLOYMENT DETAILS</Section>
      <Label x={p.dept.x} y={p.dept.y - 8} req>Department</Label>
      <Box g={p.dept} />
      <Label x={p.start.x} y={p.start.y - 8} req>Start Date</Label>
      <DateBox g={p.start} />
      <Label x={50} y={683} req>Employment Type</Label>
      {p.empType.options.map((o) => <Circle key={o.label} o={o} />)}
      <Label x={p.manager.x} y={p.manager.y - 8}>Reporting Manager</Label>
      <Box g={p.manager} />

      {/* Decorative office-use block (not a field — realistic noise for detection) */}
      <rect x="40" y="850" width="770" height="140" fill="none" stroke="#6b7280" strokeWidth="1" strokeDasharray="5 4" />
      <text x="52" y="874" fontSize="11" fontFamily={FONT} fontWeight="700" fill="#4b5563" letterSpacing="1.4">
        FOR HR OFFICE USE ONLY
      </text>
      <text x="52" y="906" fontSize="11" fontFamily={FONT} fill="#6b7280">Received by: ______________________</text>
      <text x="430" y="906" fontSize="11" fontFamily={FONT} fill="#6b7280">HRIS ref: ________________</text>
      <text x="52" y="940" fontSize="11" fontFamily={FONT} fill="#6b7280">Documents verified: ☐ ID ☐ Address ☐ Education</text>
      <text x="52" y="972" fontSize="11" fontFamily={FONT} fill="#6b7280">Remarks: __________________________________________________</text>

      <text x="425" y="1060" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="#6b7280">
        Page 1 of 2
      </text>
    </g>
  );
}

function Page2({ title }) {
  const p = G.p2;
  const t = p.table;
  const tableH = t.headerH + t.rowH * t.rows;
  const cols = ['NAME', 'RELATIONSHIP', 'PHONE'];
  let cx = t.x;
  const colX = t.colW.map((w) => {
    const x = cx;
    cx += w;
    return x;
  });
  return (
    <g>
      <text x="40" y="66" fontSize="15" fontFamily={FONT} fontWeight="700" fill={INK}>
        {title} <tspan fontWeight="400" fill="#4b5563">(continued)</tspan>
      </text>
      <text x="810" y="66" textAnchor="end" fontSize="10.5" fontFamily={FONT} fill="#4b5563">HR-ONB-01</text>
      <line x1="40" x2="810" y1="88" y2="88" stroke={INK} strokeWidth="1.6" />

      <Section y={120}>SECTION C — EMERGENCY CONTACTS</Section>
      <rect x={t.x} y={t.y} width={t.w} height={t.headerH} fill="#eceef1" />
      <rect x={t.x} y={t.y} width={t.w} height={tableH} fill="none" stroke={INK} strokeWidth="1.3" />
      {colX.map((x, i) => (
        <g key={i}>
          {i > 0 && <line x1={x} x2={x} y1={t.y} y2={t.y + tableH} stroke={INK} strokeWidth="1" />}
          <text x={x + 10} y={t.y + 22} fontSize="11.5" fontFamily={FONT} fontWeight="700" fill={INK} letterSpacing="0.8">
            {cols[i]}
          </text>
        </g>
      ))}
      {Array.from({ length: t.rows }).map((_, r) => (
        <line key={r} x1={t.x} x2={t.x + t.w} y1={t.y + t.headerH + r * t.rowH} y2={t.y + t.headerH + r * t.rowH} stroke={INK} strokeWidth="1" />
      ))}

      <Section y={375}>SECTION D — EQUIPMENT &amp; ACCESS</Section>
      <Label x={50} y={421}>Equipment Required (tick all that apply)</Label>
      {p.equipment.options.map((o) => <Square key={o.label} o={o} />)}
      <Label x={p.notes.x} y={p.notes.y - 8}>Additional Notes</Label>
      <Ruled g={p.notes} gap={24} />

      <Section y={630}>SECTION E — DECLARATION</Section>
      <text x="50" y="680" fontSize="11.5" fontFamily={FONT} fill="#374151">
        I declare that the information given in this form is true to the best of my knowledge. I understand that
      </text>
      <text x="50" y="698" fontSize="11.5" fontFamily={FONT} fill="#374151">
        providing false information may result in withdrawal of the offer or termination of employment.
      </text>
      {p.declare.options.map((o) => <Square key={o.label} o={o} />)}
      <Label x={p.signature.x} y={p.signature.y - 8} req>Employee Signature</Label>
      <Box g={p.signature} />
      <line x1={p.signature.x + 16} x2={p.signature.x + p.signature.w - 16} y1={p.signature.y + 78} y2={p.signature.y + 78} stroke="#9ca3af" strokeWidth="0.8" />
      <text x={p.signature.x + 16} y={p.signature.y + 92} fontSize="9" fontFamily={FONT} fill="#9ca3af">Sign within the box</text>
      <Label x={p.signDate.x} y={p.signDate.y - 8} req>Date</Label>
      <DateBox g={p.signDate} />

      <text x="425" y="1060" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="#6b7280">
        Page 2 of 2
      </text>
    </g>
  );
}

/**
 * @param {number} page 1-based page number (pages beyond 2 reuse the sample art)
 * @param {string} title printed form title
 * @param {boolean} scanned adds paper texture / scanner shading
 * @param children extra SVG content drawn on top (e.g. filled values for PDF)
 */
const PageSvg = forwardRef(function PageSvg({ page = 1, title = 'Employee Onboarding Form', scanned = true, children, className, label }, ref) {
  const uid = useId().replace(/:/g, '');
  const p = ((page - 1) % 2) + 1;
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}
      className={className}
      role="img"
      aria-label={label || `${title}, page ${page}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <filter id={`grain${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={page * 7} result="n" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.32  0 0 0 0 0.25  0 0 0 0.09 0" />
        </filter>
        <linearGradient id={`shade${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.07" />
          <stop offset="0.04" stopColor="#000" stopOpacity="0" />
          <stop offset="0.96" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect width={PAGE_W} height={PAGE_H} fill={scanned ? '#fbf9f3' : '#ffffff'} />
      {scanned && <rect width={PAGE_W} height={PAGE_H} filter={`url(#grain${uid})`} />}
      <g opacity={scanned ? 0.92 : 1}>{p === 1 ? <Page1 title={title} /> : <Page2 title={title} />}</g>
      {scanned && <rect width={PAGE_W} height={PAGE_H} fill={`url(#shade${uid})`} />}
      {children}
    </svg>
  );
});

export default PageSvg;
