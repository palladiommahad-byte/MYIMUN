'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, ArrowRight, AlertCircle, Phone, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { firstAllowedAdminPage } from '@/lib/adminPages';
import { useAuth } from '../../auth/AuthContext';
import styles from './auth.module.css';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialMode?: 'login' | 'register';
}

type Mode = 'login' | 'register' | 'forgot';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login' }) => {
    const [mode, setMode] = useState<Mode>(initialMode);
    const [isLoading, setIsLoading] = useState(false);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [forgotPhone, setForgotPhone] = useState('');
    const [forgotSent, setForgotSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { login, register } = useAuth();
    const router = useRouter();

    // Reset mode + fields when opening
    React.useEffect(() => {
        if (!isOpen) return;
        queueMicrotask(() => {
            setMode(initialMode);
            setError(null);
            setForgotSent(false);
        });
    }, [isOpen, initialMode]);

    const switchMode = (m: Mode) => { setMode(m); setError(null); setForgotSent(false); };
    const needsAccessHelp = mode === 'login' && !!error && /request access|secretariat/i.test(error);

    const handleForgot = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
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
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        if (mode === 'forgot') return handleForgot(e);
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            const user = mode === 'register'
                ? await register(fullName.trim(), email.trim(), password)
                : await login(email.trim(), password, rememberMe);
            setFullName(''); setEmail(''); setPassword('');
            onClose();
            if (!['admin', 'secretary', 'manager'].includes(user.role)) {
                router.push('/dashboard/events');
            } else if (user.role === 'admin') {
                router.push('/admin');
            } else {
                router.push(firstAllowedAdminPage(user)?.path ?? '/admin');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="auth-modal-backdrop fixed inset-0 z-[60] bg-[#051c56]/70 backdrop-blur-sm"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
                        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[70] w-full max-w-[484px] p-4"
                    >
                        <div className={styles.shell}>
                            <div className={styles.head}>
                                <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
                                    <X size={18} />
                                </button>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="MYIMUN" className={styles.logo} />
                                <h2 className={styles.title}>
                                    {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Join Next Gen' : 'Reset Password'}
                                </h2>
                                <p className={styles.subtitle}>
                                    {mode === 'login'
                                        ? 'Enter your credentials to access your account'
                                        : mode === 'register'
                                        ? 'Start your journey as a delegate today'
                                        : 'Send a reset request to the organizers'}
                                </p>
                            </div>

                            <div className={styles.body}>
                                {/* Tabs (hidden while resetting) */}
                                {mode !== 'forgot' && (
                                    <div className={styles.tabs}>
                                        <button
                                            onClick={() => switchMode('login')}
                                            type="button"
                                            className={`${styles.tab} ${mode === 'login' ? styles.tabActive : ''}`}
                                        >
                                            Log In
                                        </button>
                                        <button
                                            onClick={() => switchMode('register')}
                                            type="button"
                                            className={`${styles.tab} ${mode === 'register' ? styles.tabActive : ''}`}
                                        >
                                            Register
                                        </button>
                                    </div>
                                )}

                                {/* Forgot-password success */}
                                {mode === 'forgot' && forgotSent ? (
                                    <div className={styles.success}>
                                        <div className={styles.okIcon}>
                                            <CheckCircle2 size={32} />
                                        </div>
                                        <p className={styles.okTitle}>Request sent</p>
                                        <p className={styles.okText}>
                                            The organizers have received your password reset request. They&apos;ll verify your details and contact you with a new password using the phone or email you provided.
                                        </p>
                                        <button
                                            onClick={() => switchMode('login')}
                                            className={`site-btn site-btn--primary ${styles.submit}`}
                                        >
                                            <ArrowLeft size={18} /> Back to Login
                                        </button>
                                    </div>
                                ) : (
                                <form onSubmit={handleSubmit} className={styles.form}>
                                    {mode === 'register' && (
                                        <div className={styles.field}>
                                            <label className={styles.label}>Full Name</label>
                                            <div className={styles.control}>
                                                <User className={styles.icon} size={20} />
                                                <input
                                                    type="text"
                                                    placeholder="John Doe"
                                                    required
                                                    value={fullName}
                                                    onChange={e => setFullName(e.target.value)}
                                                    className={styles.input}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className={styles.field}>
                                        <label className={styles.label}>Email Address</label>
                                        <div className={styles.control}>
                                            <Mail className={styles.icon} size={20} />
                                            <input
                                                type="email"
                                                placeholder="you@example.com"
                                                required
                                                value={email}
                                                onChange={e => setEmail(e.target.value)}
                                                className={styles.input}
                                            />
                                        </div>
                                    </div>

                                    {mode === 'forgot' && (
                                        <div className={styles.field}>
                                            <label className={styles.label}>Phone Number</label>
                                            <div className={styles.control}>
                                                <Phone className={styles.icon} size={20} />
                                                <input
                                                    type="tel"
                                                    placeholder="+212 6 00 00 00 00"
                                                    required
                                                    value={forgotPhone}
                                                    onChange={e => setForgotPhone(e.target.value)}
                                                    className={styles.input}
                                                />
                                            </div>
                                            <p className={styles.hint}>We use these to verify it&apos;s really you before resetting.</p>
                                        </div>
                                    )}

                                    {mode !== 'forgot' && (
                                        <div className={styles.field}>
                                            <div className={styles.labelRow}>
                                                <label className={styles.label}>Password</label>
                                                {mode === 'login' && (
                                                    <button type="button" onClick={() => switchMode('forgot')} className={styles.link}>Forgot password?</button>
                                                )}
                                            </div>
                                            <div className={styles.control}>
                                                <Lock className={styles.icon} size={20} />
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    placeholder="••••••••"
                                                    required
                                                    minLength={mode === 'register' ? 8 : undefined}
                                                    value={password}
                                                    onChange={e => setPassword(e.target.value)}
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
                                    )}

                                    {mode === 'login' && (
                                        <label className={styles.remember}>
                                            <input
                                                type="checkbox"
                                                checked={rememberMe}
                                                onChange={e => setRememberMe(e.target.checked)}
                                                className={''}
                                            />
                                            <span className={''}>Remember me</span>
                                        </label>
                                    )}

                                    {mode === 'register' && (
                                        <p className={styles.hint}>Use at least 8 characters.</p>
                                    )}

                                    {error && (
                                        <div className={styles.error}>
                                            <div className={styles.errorLine}>
                                                <AlertCircle size={16} className="shrink-0" />
                                                <span>{error}</span>
                                            </div>
                                            {needsAccessHelp && (
                                                <button type="button" onClick={() => switchMode('forgot')} className={styles.link}>
                                                    Request access from Secretariat
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <button
                                        disabled={isLoading}
                                        type="submit"
                                        className={`site-btn site-btn--primary ${styles.submit}`}
                                    >
                                        {isLoading ? (
                                            <div className={styles.spinner} />
                                        ) : (
                                            <>
                                                {mode === 'login' ? 'Sign In to Account' : mode === 'register' ? 'Create Free Account' : 'Send Reset Request'}
                                                <ArrowRight size={20} />
                                            </>
                                        )}
                                    </button>

                                    {mode === 'forgot' && (
                                        <button type="button" onClick={() => switchMode('login')}
                                            className={styles.back}>
                                            <ArrowLeft size={15} /> Back to login
                                        </button>
                                    )}
                                </form>
                                )}

                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};
