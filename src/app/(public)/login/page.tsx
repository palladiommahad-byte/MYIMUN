'use client';

import React, { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, ArrowRight, AlertCircle, Phone, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import styles from '@/components/auth/auth.module.css';
import { firstAllowedAdminPage } from '@/lib/adminPages';

const STAFF = ['admin', 'secretary', 'manager'];

export default function LoginPage() {
    const { login } = useAuth();
    const router = useRouter();

    const [view, setView] = useState<'login' | 'forgot'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [forgotPhone, setForgotPhone] = useState('');
    const [forgotSent, setForgotSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const goView = (v: 'login' | 'forgot') => { setView(v); setError(null); setForgotSent(false); };
    const needsAccessHelp = view === 'login' && !!error && /request access|secretariat/i.test(error);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            const user = await login(email.trim(), password, rememberMe);
            if (user.mustChangeCredentials) {
                router.replace('/setup-admin');
            } else if (!STAFF.includes(user.role)) {
                router.replace('/dashboard/events');
            } else if (user.role === 'admin') {
                router.replace('/admin');
            } else {
                const firstAllowed = firstAllowedAdminPage(user);
                router.replace(firstAllowed?.path ?? '/admin');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed');
            setBusy(false);
        }
    };

    const handleForgot = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            const res = await fetch('/api/password-reset', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), phone: forgotPhone.trim() }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || json?.ok === false) throw new Error(json?.error || 'Could not send your request');
            setForgotSent(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className={styles.page}>
            <div className={styles.pageCard}>
                <div className={styles.shell}>
                    <div className={styles.head}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="MYIMUN" className={styles.logo} />
                        <h2 className={styles.title}>{view === 'login' ? 'Welcome Back' : 'Reset Password'}</h2>
                        <p className={styles.subtitle}>{view === 'login' ? 'Sign in to the MYIMUN Portal' : 'Send a reset request to the organizers'}</p>
                    </div>
                    <div className={styles.body}>

                    {view === 'forgot' ? (
                        forgotSent ? (
                            <div className={styles.success}>
                                <div className={styles.okIcon}>
                                    <CheckCircle2 size={32} />
                                </div>
                                <p className={styles.okTitle}>Request sent</p>
                                <p className={styles.okText}>
                                    The organizers have received your password reset request. They&apos;ll verify your details and contact you with a new password using the phone or email you provided.
                                </p>
                                <button onClick={() => goView('login')}
                                    className={`site-btn site-btn--primary ${styles.submit}`}>
                                    <ArrowLeft size={18} /> Back to Login
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleForgot} className={styles.form}>
                                <div className={styles.field}>
                                    <label className={styles.label}>Email Address</label>
                                    <div className={styles.control}>
                                        <Mail className={styles.icon} size={20} />
                                        <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                                            placeholder="you@example.com"
                                            className={styles.input} />
                                    </div>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Phone Number</label>
                                    <div className={styles.control}>
                                        <Phone className={styles.icon} size={20} />
                                        <input type="tel" required value={forgotPhone} onChange={e => setForgotPhone(e.target.value)}
                                            placeholder="+212 6 00 00 00 00"
                                            className={styles.input} />
                                    </div>
                                    <p className={styles.hint}>We use these to verify it&apos;s really you before resetting.</p>
                                </div>

                                {error && (
                                    <div className={`${styles.error} ${styles.errorLine}`}>
                                        <AlertCircle size={16} className="shrink-0" /><span>{error}</span>
                                    </div>
                                )}

                                <button type="submit" disabled={busy}
                                    className={`site-btn site-btn--primary ${styles.submit}`}>
                                    {busy ? <div className={styles.spinner} /> : <>Send Reset Request <ArrowRight size={18} /></>}
                                </button>
                                <button type="button" onClick={() => goView('login')}
                                    className={styles.back}>
                                    <ArrowLeft size={15} /> Back to login
                                </button>
                            </form>
                        )
                    ) : (
                    <>
                    <form onSubmit={handleSubmit} className={styles.form}>
                        <div className={styles.field}>
                            <label className={styles.label}>Email Address</label>
                            <div className={styles.control}>
                                <Mail className={styles.icon} size={20} />
                                <input
                                    type="email" required value={email} onChange={e => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className={styles.input}
                                />
                            </div>
                        </div>

                        <div className={styles.field}>
                            <div className={styles.labelRow}>
                                <label className={styles.label}>Password</label>
                                <button type="button" onClick={() => goView('forgot')} className={styles.link}>Forgot password?</button>
                            </div>
                            <div className={styles.control}>
                                <Lock className={styles.icon} size={20} />
                                <input
                                    type={showPassword ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className={styles.input}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(v => !v)}
                                    className={styles.eye}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                        </div>

                        <label className={styles.remember}>
                            <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={e => setRememberMe(e.target.checked)}
                                className={''}
                            />
                            <span className={''}>Remember me</span>
                        </label>

                        {error && (
                            <div className={styles.error}>
                                <div className={styles.errorLine}>
                                    <AlertCircle size={16} className="shrink-0" /><span>{error}</span>
                                </div>
                                {needsAccessHelp && (
                                    <button type="button" onClick={() => goView('forgot')} className={styles.link}>
                                        Request access from Secretariat
                                    </button>
                                )}
                            </div>
                        )}

                        <button
                            type="submit" disabled={busy}
                            className={`site-btn site-btn--primary ${styles.submit}`}
                        >
                            {busy ? <div className={styles.spinner} /> : <>Sign In <ArrowRight size={18} /></>}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className={styles.footnote}>
                        <p>
                            New here?{' '}
                            <Link href="/" className={styles.link}>Register on the home page</Link>
                        </p>
                    </div>
                    </>
                    )}
                    </div>
                </div>
            </div>
        </div>
    );
}
