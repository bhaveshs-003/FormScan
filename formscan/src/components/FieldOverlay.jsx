import { useRef, useState } from 'react';
import PageSvg from './PageSvg';
import { FIELD_TYPES, FLAG_COLORS } from '../lib/fieldTypes';
import { PAGE_H, PAGE_W } from '../lib/sampleForm';
import { clamp } from '../lib/utils';

const pct = (v, total) => `${(v / total) * 100}%`;
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const MIN = 14;

export function fieldColor(f) {
  if (f.flag === 'unsupported') return FLAG_COLORS.unsupported;
  if (f.confidence === 'low') return FLAG_COLORS.low;
  return FIELD_TYPES[f.type].color;
}

function applyResize(g, handle, dx, dy) {
  let { x, y, w, h } = g;
  if (handle.includes('e')) w = Math.max(MIN, w + dx);
  if (handle.includes('s')) h = Math.max(MIN, h + dy);
  if (handle.includes('w')) {
    const nw = Math.max(MIN, w - dx);
    x += w - nw;
    w = nw;
  }
  if (handle.includes('n')) {
    const nh = Math.max(MIN, h - dy);
    y += h - nh;
    h = nh;
  }
  return bound({ x, y, w, h });
}

const bound = (g) => {
  const w = Math.min(g.w, PAGE_W);
  const h = Math.min(g.h, PAGE_H);
  return { w, h, x: clamp(g.x, 0, PAGE_W - w), y: clamp(g.y, 0, PAGE_H - h) };
};

/**
 * Page image with interactive field boxes.
 * mode="review": click to select. mode="edit": move, resize, draw new boxes.
 */
export default function FieldOverlay({
  title,
  page,
  fields,
  selectedId,
  onSelect,
  mode = 'review',
  drawing = false,
  onGeometry,
  onDraw,
  onFieldKeyDown,
  tabOrder,
}) {
  const layerRef = useRef(null);
  const [drag, setDrag] = useState(null); // {id, handle, start:{x,y}, orig, geom}
  const [draft, setDraft] = useState(null); // drawing rect

  const toPage = (e) => {
    const r = layerRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * PAGE_W, y: ((e.clientY - r.top) / r.height) * PAGE_H };
  };

  const startDrag = (e, f, handle) => {
    if (mode !== 'edit' || drawing) return;
    e.stopPropagation();
    e.preventDefault();
    onSelect?.(f.id);
    layerRef.current.setPointerCapture(e.pointerId);
    const orig = { x: f.x, y: f.y, w: f.w, h: f.h };
    setDrag({ id: f.id, handle, start: toPage(e), orig, geom: orig });
  };

  const onLayerDown = (e) => {
    if (mode !== 'edit') return;
    if (!drawing) {
      if (e.target === layerRef.current) onSelect?.(null);
      return;
    }
    e.preventDefault();
    layerRef.current.setPointerCapture(e.pointerId);
    const p = toPage(e);
    setDraft({ sx: p.x, sy: p.y, x: p.x, y: p.y, w: 0, h: 0 });
  };

  const onMove = (e) => {
    if (drag) {
      const p = toPage(e);
      const dx = p.x - drag.start.x;
      const dy = p.y - drag.start.y;
      const geom = drag.handle === 'move' ? bound({ ...drag.orig, x: drag.orig.x + dx, y: drag.orig.y + dy }) : applyResize(drag.orig, drag.handle, dx, dy);
      setDrag({ ...drag, geom });
    } else if (draft) {
      const p = toPage(e);
      setDraft({
        ...draft,
        x: Math.min(draft.sx, p.x),
        y: Math.min(draft.sy, p.y),
        w: Math.abs(p.x - draft.sx),
        h: Math.abs(p.y - draft.sy),
      });
    }
  };

  const onUp = () => {
    if (drag) {
      const g = drag.geom;
      const changed = ['x', 'y', 'w', 'h'].some((k) => Math.round(g[k]) !== Math.round(drag.orig[k]));
      if (changed) onGeometry?.(drag.id, { x: Math.round(g.x), y: Math.round(g.y), w: Math.round(g.w), h: Math.round(g.h) });
      setDrag(null);
    }
    if (draft) {
      if (draft.w > MIN && draft.h > MIN) {
        onDraw?.(bound({ x: Math.round(draft.x), y: Math.round(draft.y), w: Math.round(draft.w), h: Math.round(draft.h) }));
      }
      setDraft(null);
    }
  };

  return (
    <div className={`page-stage ${mode === 'edit' ? 'is-edit' : ''} ${drawing ? 'is-drawing' : ''}`}>
      <PageSvg page={page} title={title} className="page-svg" />
      <div
        className="overlay-layer"
        ref={layerRef}
        onPointerDown={onLayerDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {fields.map((f) => {
          const g = drag?.id === f.id ? drag.geom : f;
          const color = fieldColor(f);
          const selected = f.id === selectedId;
          const flagged = f.flag === 'unsupported' ? 'flag-red' : f.confidence === 'low' ? 'flag-amber' : '';
          return (
            <div
              key={f.id}
              role="button"
              tabIndex={drawing ? -1 : 0}
              aria-pressed={selected}
              aria-label={`${f.label}, ${FIELD_TYPES[f.type].label}${f.confidence === 'low' ? ', low confidence' : ''}${f.flag === 'unsupported' ? ', unsupported structure' : ''}`}
              className={`field-box ${selected ? 'selected' : ''} ${flagged} type-${f.type}`}
              style={{ left: pct(g.x, PAGE_W), top: pct(g.y, PAGE_H), width: pct(g.w, PAGE_W), height: pct(g.h, PAGE_H), '--c': color }}
              onPointerDown={(e) => (mode === 'edit' ? startDrag(e, f, 'move') : null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(f.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect?.(f.id);
                }
                onFieldKeyDown?.(e, f);
              }}
            >
              <span className="field-tag">
                {tabOrder && <b>{tabOrder[f.id]}</b>}
                <span aria-hidden="true">{f.flag === 'unsupported' ? '⛔' : f.confidence === 'low' ? '⚠' : FIELD_TYPES[f.type].short}</span>
                <span className="field-tag-label">{f.label}</span>
              </span>
              {mode === 'edit' && selected && !drawing &&
                HANDLES.map((h) => (
                  <span key={h} className={`handle handle-${h}`} onPointerDown={(e) => startDrag(e, f, h)} aria-hidden="true" />
                ))}
            </div>
          );
        })}
        {draft && (
          <div
            className="draw-draft"
            style={{ left: pct(draft.x, PAGE_W), top: pct(draft.y, PAGE_H), width: pct(draft.w, PAGE_W), height: pct(draft.h, PAGE_H) }}
          />
        )}
      </div>
    </div>
  );
}
