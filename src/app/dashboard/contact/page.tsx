'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, MessageCircle, Phone, MapPin, Send, MessageSquare } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { DEFAULT_DELEGATE_SUPPORT, resolveDelegateSupport } from '@/lib/delegateSupport';
import { phoneDigits, whatsappHref } from '@/lib/contactLinks';
import { useConference } from '@/context/ConferenceContext';

const C = {
    bg: '#F3F6FB', surface: '#FFFFFF', border: '#E3E8F2',
    text: '#0B1B3D', textSec: '#5D6A82', textMuted: '#8A96AD',
    accent: '#0f5eff', green: '#10B981', purple: '#B8923F',
    shadow: '0 1px 2px rgba(11,27,61,0.04), 0 12px 28px -16px rgba(11,27,61,0.22)',
};

const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', border: `1px solid ${C.border}`,
    borderRadius: 8, fontSize: 13, color: C.text, background: C.bg,
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
};

export default function ContactPage() {
    const { showToast } = useToast();
    const router = useRouter();
    const { conferenceSettings, messageSecretariat } = useConference();
    const whatsappPhone = conferenceSettings.whatsappSupportPhone;
    const [message, setMessage] = useState('');
    const [support, setSupport] = useState(DEFAULT_DELEGATE_SUPPORT);
    const [sending, setSending] = useState(false);

    useEffect(() => {
        void fetch('/api/settings/delegate-support', { cache: 'no-store' })
            .then(res => res.ok ? res.json() : null)
            .then(json => { if (json?.ok) setSupport(resolveDelegateSupport(json.data)); })
            .catch(() => {});
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim()) { showToast('Please write a message', 'warning'); return; }
        setSending(true);
        try {
            await messageSecretariat(message.trim());
            showToast('Message sent to Secretariat', 'success');
            setMessage('');
            router.push('/dashboard/messages');
        } catch (error) {
            showToast(error instanceof Error ? error.message : 'Could not send your message', 'error');
        } finally {
            setSending(false);
        }
    };

    const focusBorder = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { e.target.style.borderColor = C.accent; };
    const blurBorder  = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { e.target.style.borderColor = C.border; };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, fontFamily: '"Dubai","Inter",system-ui,sans-serif' }}>

            <div className="page-banner">
                <h1 style={{ fontFamily: '"Dubai","Sora",Inter,sans-serif', fontWeight: 700, fontSize: 26, color: C.text, marginBottom: 4 }}>
                    Contact Secretariat
                </h1>
                <p style={{ fontSize: 14, color: C.textSec }}>Need assistance? Reach out to the organizing team. Replies arrive in your Messages chat.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px]" style={{ gap: 20 }}>

                {/* Form */}
                <div className="p-4 sm:p-6" style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, boxShadow: C.shadow, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                        <MessageSquare size={16} style={{ color: C.accent }} />
                        <span style={{ fontSize: 15, fontWeight: 600, color: C.text }}>Send a Message</span>
                    </div>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: C.textSec, marginBottom: 6 }}>Message</label>
                            <textarea value={message} placeholder="Describe your issue or question in detail…"
                                onChange={e => setMessage(e.target.value)}
                                style={{ ...inputStyle, minHeight: 140, resize: 'vertical' } as React.CSSProperties}
                                onFocus={focusBorder} onBlur={blurBorder}
                            />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" disabled={sending}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px', borderRadius: 8, border: 'none', cursor: 'pointer', background: C.accent, color: 'white', fontSize: 14, fontWeight: 600, boxShadow: `0 2px 8px ${C.accent}40` }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#0a4be0'}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = C.accent}
                            >
                                <Send size={14} /> {sending ? 'Sending...' : 'Send Message'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Contact info */}
                <div className="p-4 sm:p-6" style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, boxShadow: C.shadow, display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
                    <p style={{ fontSize: 15, fontWeight: 600, color: C.text }}>Direct Contact</p>
                    {[
                        { Icon: Mail,   color: C.accent,  label: 'Email Us',            detail: support.email,          sub: support.emailNote,     href: `mailto:${support.email}` },
                        ...(conferenceSettings.whatsappSupportEnabled && phoneDigits(whatsappPhone) ? [{ Icon: MessageCircle, color: C.green, label: 'WhatsApp', detail: whatsappPhone, sub: support.whatsappNote, href: whatsappHref(whatsappPhone, 'Hello MYIMUN Secretariat, I need support.'), external: true }] : []),
                        { Icon: Phone,  color: C.green,   label: 'Emergency Line',      detail: support.emergencyPhone, sub: support.emergencyNote, href: `tel:${support.emergencyPhone.replace(/\s/g, '')}` },
                        { Icon: MapPin, color: C.purple,  label: 'Secretariat Office',  detail: support.office,         sub: support.officeNote,    href: undefined },
                    ].map(({ Icon, color, label, detail, sub, href, external }) => (
                        <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
                            <div style={{ width: 38, height: 38, borderRadius: '50%', background: `${color}14`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Icon size={17} style={{ color }} />
                            </div>
                            <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                                <p style={{ fontSize: 10, fontWeight: 600, color: C.textMuted, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 3 }}>{label}</p>
                                {href ? (
                                    <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} style={{ fontSize: 13, fontWeight: 500, color: C.text, textDecoration: 'none' }}
                                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = color}
                                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = C.text}
                                    >{detail}</a>
                                ) : (
                                    <p style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{detail}</p>
                                )}
                                <p style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>{sub}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
