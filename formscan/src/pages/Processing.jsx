import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PageSvg from '../components/PageSvg';
import { Steps } from '../components/ui';
import { useStore } from '../lib/store';

// Simulated AI pipeline (~3 s). Whatever was scanned/uploaded, the sample form
// with its pre-mapped fields is loaded.

const STEPS = [
  'Enhancing image & correcting perspective',
  'Reading text (OCR)',
  'Detecting boxes, tables & signature areas',
  'Mapping fields to input types',
];

export default function Processing() {
  const { createFormFromSample } = useStore();
  const navigate = useNavigate();
  const { state: nav } = useLocation();
  const [step, setStep] = useState(0);
  const created = useRef(false);

  useEffect(() => {
    const timers = STEPS.map((_, i) => setTimeout(() => setStep(i + 1), (i + 1) * 750));
    const done = setTimeout(() => {
      if (created.current) return;
      created.current = true;
      const id = createFormFromSample({
        name: nav?.name || (nav?.source === 'upload' ? 'Employee Onboarding Form (uploaded)' : 'Employee Onboarding Form (scanned)'),
        source: nav?.source || 'scan',
      });
      navigate(`/forms/${id}/review`, { replace: true });
    }, 3200);
    return () => [...timers, done].forEach(clearTimeout);
  }, [createFormFromSample, navigate, nav]);

  const pct = Math.round((step / STEPS.length) * 100);

  return (
    <div className="processing-screen">
      <div className="processing-card">
        <Steps current={1} />
        <div className="proc-visual" aria-hidden="true">
          <PageSvg page={1} className="proc-page" />
          <div className="proc-scan" />
          <div className="proc-boxes">
            <span style={{ left: '6%', top: '21.5%', width: '56%', height: '3%' }} />
            <span style={{ left: '6%', top: '40.5%', width: '88%', height: '8%' }} />
            <span style={{ left: '6%', top: '56.5%', width: '42%', height: '3%' }} />
          </div>
        </div>
        <h1>Processing your form…</h1>
        <p className="muted">
          {nav?.fileName ? `Analysing “${nav.fileName}”` : `Analysing ${nav?.pageCount || 2} captured page${(nav?.pageCount || 2) > 1 ? 's' : ''}`}
        </p>
        <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Processing progress">
          <span style={{ width: `${pct}%` }} />
        </div>
        <ol className="proc-steps" aria-live="polite">
          {STEPS.map((s, i) => (
            <li key={s} className={i < step ? 'done' : i === step ? 'active' : ''}>
              <span aria-hidden="true">{i < step ? '✓' : i === step ? '•' : '○'}</span> {s}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
