'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useConference } from '@/context/ConferenceContext';
import { phoneDigits, whatsappHref } from '@/lib/contactLinks';
import { socialLinks } from '@/components/layout/socialLinks';
import { MOROCCO_OFFSET_MS } from '@/lib/siteMaintenance';
import '@/styles/site.css';
import '@/styles/site-morocco.css';
import '@/styles/maintenance.css';

const DEFAULT_MESSAGE = 'Please check back later. Thank you for using MYIMUN.';

function formatReturn(until: number) {
    // Shown exactly as entered: the app stores Morocco time as UTC+1 (see parseMoroccoDateTime),
    // so shift by one hour and format in UTC rather than trusting the browser's Casablanca rules.
    return new Intl.DateTimeFormat('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
    }).format(new Date(until + MOROCCO_OFFSET_MS));
}

/**
 * Branded "we'll be back" page shown to visitors while Website Maintenance is on.
 * Counts down to the return time and reloads by itself when it is reached.
 */
export function MaintenancePage({ until, message, preview = false }: { until: number | null; message: string; preview?: boolean }) {
    const { conferenceSettings, landingPage } = useConference();
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        const tick = () => setNow(Date.now());
        const first = requestAnimationFrame(tick);
        const id = setInterval(tick, 1000);
        return () => { cancelAnimationFrame(first); clearInterval(id); };
    }, []);

    const remaining = until !== null && now !== null ? Math.max(0, until - now) : null;

    // Back online: reload so the real site loads (not in the admin preview).
    useEffect(() => {
        if (preview || remaining !== 0) return;
        const id = setTimeout(() => window.location.reload(), 1500);
        return () => clearTimeout(id);
    }, [preview, remaining]);

    const units = remaining === null ? [] : [
        { value: Math.floor(remaining / 86400000), label: 'Days' },
        { value: Math.floor((remaining % 86400000) / 3600000), label: 'Hours' },
        { value: Math.floor((remaining % 3600000) / 60000), label: 'Minutes' },
        { value: Math.floor((remaining % 60000) / 1000), label: 'Seconds' },
    ];
    const whatsappPhone = conferenceSettings.whatsappSupportPhone;
    const hasWhatsapp = conferenceSettings.whatsappSupportEnabled && phoneDigits(whatsappPhone);

    return (
        <div className={`mnt site-dark${preview ? ' mnt--preview' : ''}`}>
            <title>We&apos;re updating our website | MYIMUN</title>
            <meta name="robots" content="noindex" />

            {preview && (
                <div className="mnt__preview">
                    Preview — this is what visitors see while Website Maintenance is on.
                    <Link href="/admin/settings">Back to settings</Link>
                </div>
            )}

            <span className="mnt__glow mnt__glow--a" aria-hidden="true" />
            <span className="mnt__glow mnt__glow--b" aria-hidden="true" />

            <main className="mnt__card">
                <div className="mnt__emblem" aria-hidden="true">
                    <span className="mnt__ring mnt__ring--outer"><i /></span>
                    <span className="mnt__ring mnt__ring--inner" />
                    <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" />
                </div>

                <span className="site-eyebrow">Scheduled Maintenance</span>
                <h1 className="mnt__title">We&apos;re updating our <span className="site-accent">website</span></h1>
                <p className="mnt__message">{message || DEFAULT_MESSAGE}</p>

                {until !== null && (
                    <>
                        <p className="mnt__timer-label">We&apos;ll be back in</p>
                        <div className="mnt__countdown" role="timer" aria-label="Time until the website is back online">
                            {(units.length ? units : [{ value: 0, label: 'Days' }, { value: 0, label: 'Hours' }, { value: 0, label: 'Minutes' }, { value: 0, label: 'Seconds' }]).map(u => (
                                <div key={u.label} className="mnt__cell">
                                    <b key={u.value}>{String(u.value).padStart(2, '0')}</b>
                                    <span>{u.label}</span>
                                </div>
                            ))}
                        </div>
                        <p className="mnt__return">
                            {remaining === 0
                                ? 'We’re back — reloading…'
                                : <>Back online on <strong>{formatReturn(until)}</strong> <em>(Morocco time)</em></>}
                        </p>
                    </>
                )}

                <span className="site-ornament" aria-hidden="true"><i /></span>

                <div className="mnt__contact">
                    <p>Questions in the meantime? Reach us here:</p>
                    <div className="mnt__social">
                        {socialLinks(landingPage.footerData).map(({ label, href, platform, Icon }) => (
                            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} data-platform={platform}>
                                <Icon size={19} />
                            </a>
                        ))}
                        {hasWhatsapp && (
                            <a href={whatsappHref(whatsappPhone, 'Hello MYIMUN Secretariat, I have a question.')} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" data-platform="whatsapp">
                                <MessageCircle size={19} />
                            </a>
                        )}
                    </div>
                </div>
            </main>

            <footer className="mnt__footer">
                <span>MYIMUN — Moroccan Youth International Model UN</span>
                <Link href="/login">Staff sign in</Link>
            </footer>
        </div>
    );
}
