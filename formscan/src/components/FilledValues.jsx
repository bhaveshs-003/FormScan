import { displayValue, isEmptyValue } from '../lib/utils';

// Draws response values onto the page SVG at each field's coordinates so the
// output preserves the original paper layout.

const INK = '#1d3b8b';
const FONT = '"Courier New", Courier, monospace';
const CHAR_W = 0.6; // monospace glyph width as a fraction of font size

function fit(text, width, size) {
  const max = Math.max(1, Math.floor((width - 12) / (size * CHAR_W)));
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function wrap(text, width, size) {
  const max = Math.max(1, Math.floor((width - 16) / (size * CHAR_W)));
  const out = [];
  String(text)
    .split('\n')
    .forEach((para) => {
      let line = '';
      para.split(' ').forEach((word) => {
        if ((line + ' ' + word).trim().length > max) {
          if (line) out.push(line);
          line = word;
        } else line = (line + ' ' + word).trim();
      });
      out.push(line);
    });
  return out;
}

function tableGeometry(f) {
  const headerH = f.headerH || Math.min(34, f.h / (f.rows + 1));
  const rowH = (f.h - headerH) / f.rows;
  const colW = f.colW?.length === f.columns.length ? f.colW : f.columns.map(() => f.w / f.columns.length);
  return { headerH, rowH, colW };
}

export default function FilledValues({ fields, values, page }) {
  return (
    <g>
      {fields
        .filter((f) => f.page === page && f.type !== 'static' && !isEmptyValue(f, values[f.id]))
        .map((f) => {
          const v = values[f.id];
          switch (f.type) {
            case 'text':
            case 'date': {
              const size = Math.min(15, f.h * 0.5);
              return (
                <text key={f.id} x={f.x + 8} y={f.y + f.h / 2 + size * 0.35} fontSize={size} fontFamily={FONT} fill={INK} fontWeight="700">
                  {fit(displayValue(f, v), f.w, size)}
                </text>
              );
            }
            case 'textarea': {
              const size = 13;
              const lh = 22;
              const lines = wrap(v, f.w, size).slice(0, Math.max(1, Math.floor((f.h - 4) / lh)));
              return (
                <text key={f.id} fontSize={size} fontFamily={FONT} fill={INK} fontWeight="700">
                  {lines.map((l, i) => (
                    <tspan key={i} x={f.x + 10} y={f.y + 17 + i * lh}>
                      {l}
                    </tspan>
                  ))}
                </text>
              );
            }
            case 'radio':
            case 'checkbox': {
              const selected = Array.isArray(v) ? v : [v];
              const boxes = (f.optionBoxes || []).filter((b) => selected.includes(b.label));
              const unplaced = selected.filter((s) => !(f.optionBoxes || []).some((b) => b.label === s));
              return (
                <g key={f.id}>
                  {boxes.map((b) =>
                    f.type === 'radio' ? (
                      <circle key={b.label} cx={b.cx} cy={b.cy} r="4.5" fill={INK} />
                    ) : (
                      <path key={b.label} d={`M${b.cx - 5} ${b.cy} l4 4.5 l7 -10`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
                    ),
                  )}
                  {unplaced.length > 0 && (
                    <text x={f.x + 8} y={f.y + f.h / 2 + 5} fontSize="13" fontFamily={FONT} fill={INK} fontWeight="700">
                      {fit(unplaced.join(', '), f.w, 13)}
                    </text>
                  )}
                </g>
              );
            }
            case 'table': {
              const { headerH, rowH, colW } = tableGeometry(f);
              return (
                <g key={f.id}>
                  {v.slice(0, f.rows).map((row, r) => {
                    let cx = f.x;
                    return row.map((cell, c) => {
                      const x = cx;
                      cx += colW[c] || 0;
                      if (!cell) return null;
                      return (
                        <text key={`${r}-${c}`} x={x + 10} y={f.y + headerH + r * rowH + rowH / 2 + 4.5} fontSize="13" fontFamily={FONT} fill={INK} fontWeight="700">
                          {fit(String(cell), colW[c] || 100, 13)}
                        </text>
                      );
                    });
                  })}
                </g>
              );
            }
            case 'signature':
              return <image key={f.id} href={v} x={f.x + 6} y={f.y + 4} width={f.w - 12} height={f.h - 22} preserveAspectRatio="xMidYMid meet" />;
            default:
              return null;
          }
        })}
    </g>
  );
}
