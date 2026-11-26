import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageSvg from '../components/PageSvg';
import { ConfirmModal } from '../components/ui';
import { useToast } from '../lib/toast';
import { uid } from '../lib/utils';

// Mock camera capture. Timeline per capture:
// searching (hand shake) → detected (amber outline) → stable (green) → auto-capture.
// The 2nd capture of the session is always "blurry" so the retake flow can be demoed.

const PHASE_TEXT = {
  searching: 'Position the page inside the frame',
  detected: 'Page detected — hold steady…',
  stable: 'Stable — capturing',
  flash: 'Captured',
};

function Viewfinder({ samplePage, onCapture }) {
  const [phase, setPhase] = useState('searching');
  const captured = useRef(false);

  const fire = () => {
    if (captured.current) return;
    captured.current = true;
    setPhase('flash');
    setTimeout(onCapture, 280);
  };

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('detected'), 1400);
    const t2 = setTimeout(() => setPhase('stable'), 2600);
    const t3 = setTimeout(fire, 3400);
    return () => [t1, t2, t3].forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`viewfinder phase-${phase}`}>
      <div className="vf-desk" aria-hidden="true" />
      <div className="vf-paper-wrap" aria-hidden="true">
        <div className="vf-paper">
          <PageSvg page={samplePage} className="vf-page" />
          <div className="edge-outline">
            <span className="corner tl" />
            <span className="corner tr" />
            <span className="corner bl" />
            <span className="corner br" />
          </div>
        </div>
      </div>
      <div className="vf-guide" aria-hidden="true">
        <span className="g tl" />
        <span className="g tr" />
        <span className="g bl" />
        <span className="g br" />
      </div>
      <div className="vf-hint" role="status" aria-live="polite">
        {phase === 'stable' && <span className="vf-ring" aria-hidden="true" />}
        {PHASE_TEXT[phase]}
      </div>
      <div className="vf-badges" aria-hidden="true">
        <span>AUTO</span>
        <span>Edge detect ✓</span>
      </div>
      {phase === 'flash' && <div className="vf-flash" aria-hidden="true" />}
      <div className="vf-controls">
        <span className="vf-auto">Auto-capture on</span>
        <button className="shutter" onClick={fire} aria-label="Capture now">
          <span />
        </button>
        <span className="vf-auto right">Page {samplePage === 1 ? '1' : '2'} of sample</span>
      </div>
    </div>
  );
}

function CapturePreview({ capture, onKeep, onRetake }) {
  const [step, setStep] = useState('correcting'); // correcting → checked
  useEffect(() => {
    const t = setTimeout(() => setStep('checked'), 1200);
    return () => clearTimeout(t);
  }, []);
  const blurry = capture.blurry;
  return (
    <div className="capture-preview">
      <div className={`cp-image ${step === 'correcting' ? 'is-correcting' : 'is-corrected'} ${blurry ? 'is-blurry' : ''}`}>
        <PageSvg page={capture.page} className="cp-page" label={`Captured page ${capture.page}`} />
        {step === 'correcting' && <div className="scanline" aria-hidden="true" />}
      </div>
      <div className="cp-panel" role="status" aria-live="polite">
        {step === 'correcting' ? (
          <p className="cp-status">
            <span className="spinner spinner-light" aria-hidden="true" /> Auto-cropping, deskewing and checking quality…
          </p>
        ) : blurry ? (
          <>
            <div className="quality quality-bad">
              <strong>⚠ Image looks blurry</strong>
              <span>Text may not be detected accurately. Hold the phone steady and make sure the page is well lit.</span>
            </div>
            <div className="cp-actions">
              <button className="btn btn-ghost-light" onClick={onKeep}>Keep anyway</button>
              <button className="btn btn-primary" onClick={onRetake} autoFocus>Retake</button>
            </div>
          </>
        ) : (
          <>
            <div className="quality quality-good">
              <strong>✓ Looks good</strong>
              <span>Auto-cropped · Deskewed 6.8° · Sharpness 94%</span>
            </div>
            <div className="cp-actions">
              <button className="btn btn-ghost-light" onClick={onRetake}>Retake</button>
              <button className="btn btn-primary" onClick={onKeep} autoFocus>Use this page</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Tray({ pages, setPages, onAdd, onRetake, onProcess }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const toast = useToast();

  const move = (from, to) => {
    if (to < 0 || to >= pages.length || from === to) return;
    const next = [...pages];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setPages(next);
  };

  return (
    <div className="tray">
      <div className="tray-head">
        <h2>{pages.length} page{pages.length !== 1 ? 's' : ''} captured</h2>
        <p>Drag to reorder (or use the arrows). Tap a page to retake it.</p>
      </div>
      <ol className="tray-grid">
        {pages.map((p, i) => (
          <li
            key={p.id}
            className={`tray-item ${dragIdx === i ? 'dragging' : ''} ${overIdx === i && dragIdx !== i ? 'drop-target' : ''}`}
            draggable
            onDragStart={(e) => {
              setDragIdx(i);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOverIdx(i);
            }}
            onDragEnd={() => {
              setDragIdx(null);
              setOverIdx(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              move(dragIdx, i);
              setDragIdx(null);
              setOverIdx(null);
            }}
          >
            <div className={`tray-thumb ${p.blurry ? 'is-blurry' : ''}`}>
              <PageSvg page={p.page} label={`Page ${i + 1} thumbnail`} />
              <span className="tray-num">{i + 1}</span>
              {p.blurry && <span className="tray-warn" title="Blurry capture">⚠ Blurry</span>}
            </div>
            <div className="tray-actions">
              <button className="icon-btn" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move page ${i + 1} earlier`}>←</button>
              <button className="icon-btn" onClick={() => onRetake(i)} aria-label={`Retake page ${i + 1}`}>↻</button>
              <button className="icon-btn" onClick={() => setConfirmDel(i)} aria-label={`Delete page ${i + 1}`}>🗑</button>
              <button className="icon-btn" onClick={() => move(i, i + 1)} disabled={i === pages.length - 1} aria-label={`Move page ${i + 1} later`}>→</button>
            </div>
          </li>
        ))}
        <li>
          <button className="tray-add" onClick={onAdd}>
            <span aria-hidden="true">＋</span>
            Add page
          </button>
        </li>
      </ol>
      <div className="tray-foot">
        <button className="btn btn-primary btn-lg btn-block" onClick={onProcess} disabled={!pages.length}>
          Process Form ({pages.length} page{pages.length !== 1 ? 's' : ''})
        </button>
      </div>
      <ConfirmModal
        open={confirmDel !== null}
        title={`Delete page ${confirmDel + 1}?`}
        message="The captured image will be removed from this scan."
        confirmLabel="Delete page"
        danger
        onClose={() => setConfirmDel(null)}
        onConfirm={() => {
          setPages(pages.filter((_, i) => i !== confirmDel));
          setConfirmDel(null);
          toast.success('Page deleted.');
        }}
      />
    </div>
  );
}

export default function Scan() {
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [mode, setMode] = useState('camera'); // camera | preview | tray
  const [target, setTarget] = useState(null); // index being retaken, or null to append
  const [capture, setCapture] = useState(null);
  const [camKey, setCamKey] = useState(0);
  const count = useRef(0);

  const samplePage = target !== null ? pages[target]?.page ?? 1 : (pages.length % 2) + 1;

  const openCamera = (idx = null) => {
    setTarget(idx);
    setCamKey((k) => k + 1);
    setMode('camera');
  };

  const onCapture = () => {
    count.current += 1;
    setCapture({ id: uid('pg'), page: samplePage, blurry: count.current === 2 });
    setMode('preview');
  };

  const keep = () => {
    if (target !== null) setPages((ps) => ps.map((p, i) => (i === target ? capture : p)));
    else setPages((ps) => [...ps, capture]);
    setTarget(null);
    setMode('tray');
  };

  return (
    <div className="scan-screen">
      <header className="scan-top">
        <Link to="/forms" className="scan-close" aria-label="Cancel scan and return to forms">✕</Link>
        <h1>{mode === 'tray' ? 'Review pages' : target !== null ? `Retake page ${target + 1}` : `Scan page ${pages.length + 1}`}</h1>
        {mode !== 'tray' && pages.length > 0 ? (
          <button className="scan-done" onClick={() => setMode('tray')}>Pages ({pages.length})</button>
        ) : (
          <Link to="/forms/new/upload" className="scan-done">Upload instead</Link>
        )}
      </header>

      {mode === 'camera' && <Viewfinder key={camKey} samplePage={samplePage} onCapture={onCapture} />}
      {mode === 'preview' && capture && <CapturePreview key={capture.id} capture={capture} onKeep={keep} onRetake={() => openCamera(target)} />}
      {mode === 'tray' && (
        <Tray
          pages={pages}
          setPages={setPages}
          onAdd={() => openCamera(null)}
          onRetake={(i) => openCamera(i)}
          onProcess={() => navigate('/forms/new/processing', { state: { source: 'scan', pageCount: pages.length } })}
        />
      )}
    </div>
  );
}
