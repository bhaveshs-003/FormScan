// Login, Sign Up and Forgot Password screens (all simulated in the browser).
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useToast } from '../lib/toast';
import { BrandMark, Spinner } from '../components/ui';
import { isEmail } from '../lib/utils';

function Shell({ title, subtitle, children, footer }) {
    return (
        <div className="auth-page">
            <div className="auth-side" aria-hidden="true">
                <div className="auth-side-inner">
                    <div className="brand brand-lg">
                        <BrandMark size={36} />
                        <span>FormScan</span>
                    </div>
                    <h2>Paper forms to shareable digital forms, in minutes.</h2>
                    <ul>
                        <li>📷 Scan or upload any form</li>
                        <li>✨ AI detects fields and keeps the layout</li>
                        <li>🔗 Share a link — no login for respondents</li>
                        <li>📊 Export to Excel or the original PDF layout</li>
                    </ul>
                </div>
            </div>
            <main id="main" className="auth-main">
                <div className="auth-card">
                    <div className="brand auth-brand-mobile">
                        <BrandMark />
                        <span>FormScan</span>
                    </div>
                    <h1>{title}</h1>
                    {subtitle && <p className="muted">{subtitle}</p>}
                    {children}
                    {footer && <div className="auth-footer">{footer}</div>}
                </div>
                <p className="poc-note">Clickable POC — sign-in is simulated in your browser.</p>
            </main>
        </div>
    );
}

function PasswordInput({ id, value, onChange, autoComplete, invalid, describedBy }) {
    const [show, setShow] = useState(false);
    return (
        <div className="input-group">
            <input
                id={id}
                className="input"
                type={show ? 'text' : 'password'}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                autoComplete={autoComplete}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
            />
            <button type="button" className="input-addon" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? 'Hide' : 'Show'}
            </button>
        </div>
    );
}

const FieldError = ({ id, children }) =>
    children ? (
        <p id={id} className="field-error" role="alert">
            {children}
        </p>
    ) : null;

export function Login() {
    const { login, state } = useStore();
    const toast = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const isDemo = state.user?.email === 'demo@formscan.app';

    const submit = (e) => {
        e.preventDefault();
        const errs = {};
        if (!isEmail(email)) errs.email = 'Enter a valid email address.';
        if (!password) errs.password = 'Enter your password.';
        setErrors(errs);
        if (Object.keys(errs).length) return;
        setLoading(true);
        setTimeout(() => {
            const err = login(email, password);
            setLoading(false);
            if (err) {
                setErrors({ form: err });
                return;
            }
            toast.success(`Welcome back${state.user?.name ? `, ${state.user.name.split(' ')[0]}` : ''}!`);
            navigate(location.state?.from || '/forms', { replace: true });
        }, 600);
    };

    return (
        <Shell title="Log in" subtitle="Welcome back. Log in to manage your forms." footer={<>New to FormScan? <Link to="/signup">Create an account</Link></>}>
            {isDemo && (
                <div className="callout callout-info demo-creds">
                    <span>
                        Demo account: <code>demo@formscan.app</code> / <code>Demo@1234</code>
                    </span>
                    <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => {
                            setEmail('demo@formscan.app');
                            setPassword('Demo@1234');
                            setErrors({});
                        }}
                    >
                        Fill in
                    </button>
                </div>
            )}
            {!state.user && <div className="callout callout-warn">No account exists in this browser. Please sign up first.</div>}
            {errors.form && <div className="callout callout-error" role="alert">{errors.form}</div>}
            <form onSubmit={submit} noValidate className="stack">
                <div className="form-row">
                    <label className="field-label" htmlFor="email">Email</label>
                    <input
                        id="email"
                        className="input"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={!!errors.email || undefined}
                        aria-describedby={errors.email ? 'email-err' : undefined}
                    />
                    <FieldError id="email-err">{errors.email}</FieldError>
                </div>
                <div className="form-row">
                    <div className="label-row">
                        <label className="field-label" htmlFor="password">Password</label>
                        <Link to="/forgot-password" className="small-link">Forgot password?</Link>
                    </div>
                    <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" invalid={!!errors.password} describedBy={errors.password ? 'pw-err' : undefined} />
                    <FieldError id="pw-err">{errors.password}</FieldError>
                </div>
                <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                    {loading ? <Spinner label="Logging in" /> : 'Log in'}
                </button>
            </form>
        </Shell>
    );
}

export function Signup() {
    const { signup } = useStore();
    const toast = useToast();
    const navigate = useNavigate();
    const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', terms: false });
    const [errors, setErrors] = useState({});
    const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    const aria = (k) => ({ 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `${k}-err` : undefined });

    const submit = (e) => {
        e.preventDefault();
        const errs = {};
        if (!f.name.trim()) errs.name = 'Enter your full name.';
        if (!isEmail(f.email)) errs.email = 'Enter a valid email address.';
        if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) errs.password = 'Use at least 8 characters, including a letter and a number.';
        if (f.confirm !== f.password) errs.confirm = 'Passwords do not match.';
        if (!f.terms) errs.terms = 'Please accept the terms to continue.';
        setErrors(errs);
        if (Object.keys(errs).length) return;
        signup({ name: f.name.trim(), email: f.email, password: f.password });
        toast.success('Account created. Welcome to FormScan!');
        navigate('/forms', { replace: true });
    };

    return (
        <Shell title="Create your account" subtitle="Start turning paper forms into digital forms." footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
            <form onSubmit={submit} noValidate className="stack">
                <div className="form-row">
                    <label className="field-label" htmlFor="name">Full name</label>
                    <input id="name" className="input" autoComplete="name" value={f.name} onChange={set('name')} {...aria('name')} />
                    <FieldError id="name-err">{errors.name}</FieldError>
                </div>
                <div className="form-row">
                    <label className="field-label" htmlFor="email">Work email</label>
                    <input id="email" className="input" type="email" autoComplete="email" value={f.email} onChange={set('email')} {...aria('email')} />
                    <FieldError id="email-err">{errors.email}</FieldError>
                </div>
                <div className="form-row">
                    <label className="field-label" htmlFor="password">Password</label>
                    <PasswordInput id="password" value={f.password} onChange={(v) => setF({ ...f, password: v })} autoComplete="new-password" invalid={!!errors.password} describedBy={errors.password ? 'password-err' : 'pw-hint'} />
                    {errors.password ? <FieldError id="password-err">{errors.password}</FieldError> : <p className="hint" id="pw-hint">At least 8 characters, including a letter and a number.</p>}
                </div>
                <div className="form-row">
                    <label className="field-label" htmlFor="confirm">Confirm password</label>
                    <PasswordInput id="confirm" value={f.confirm} onChange={(v) => setF({ ...f, confirm: v })} autoComplete="new-password" invalid={!!errors.confirm} describedBy={errors.confirm ? 'confirm-err' : undefined} />
                    <FieldError id="confirm-err">{errors.confirm}</FieldError>
                </div>
                <div className="form-row">
                    <label className="check">
                        <input type="checkbox" checked={f.terms} onChange={set('terms')} {...aria('terms')} />
                        <span>I agree to the Terms of Service and Privacy Policy.</span>
                    </label>
                    <FieldError id="terms-err">{errors.terms}</FieldError>
                </div>
                <button className="btn btn-primary btn-block" type="submit">Create account</button>
            </form>
        </Shell>
    );
}

export function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [status, setStatus] = useState('idle'); // idle | sending | sent

    const submit = (e) => {
        e.preventDefault();
        if (!isEmail(email)) {
            setError('Enter a valid email address.');
            return;
        }
        setError('');
        setStatus('sending');
        setTimeout(() => setStatus('sent'), 900);
    };

    if (status === 'sent') {
        return (
            <Shell title="Check your inbox">
                <div className="success-block" role="status">
                    <div className="success-icon" aria-hidden="true">✉</div>
                    <p>
                        If an account exists for <strong>{email}</strong>, we’ve sent a password reset link. It expires in 30 minutes.
                    </p>
                    <p className="hint">Simulated — no email is actually sent in this POC.</p>
                </div>
                <div className="stack">
                    <Link to="/login" className="btn btn-primary btn-block">Back to log in</Link>
                    <button className="btn btn-ghost btn-block" onClick={() => setStatus('idle')}>Use a different email</button>
                </div>
            </Shell>
        );
    }

    return (
        <Shell title="Reset your password" subtitle="Enter the email you signed up with and we’ll send you a reset link." footer={<Link to="/login">← Back to log in</Link>}>
            <form onSubmit={submit} noValidate className="stack">
                <div className="form-row">
                    <label className="field-label" htmlFor="email">Email</label>
                    <input
                        id="email"
                        className="input"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={!!error || undefined}
                        aria-describedby={error ? 'email-err' : undefined}
                    />
                    <FieldError id="email-err">{error}</FieldError>
                </div>
                <button className="btn btn-primary btn-block" type="submit" disabled={status === 'sending'}>
                    {status === 'sending' ? <Spinner label="Sending" /> : 'Send reset link'}
                </button>
            </form>
        </Shell>
    );
}