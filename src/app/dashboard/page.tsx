'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/auth/AuthContext';
import { useConference } from '@/context/ConferenceContext';
import { getFlagUrl } from '@/lib/countries';
import { FileText, Clock, CheckCircle, Download, Calendar, ArrowRight, Zap, Award, Megaphone, AlertTriangle, BadgeCheck, CalendarDays, ClipboardList, CreditCard, Hand, Mic, UserRound, Users } from 'lucide-react';
import { CertificateDownloadButton, CertificatePreview } from '@/components/CertificateDownloadButton';
import { AWARDS, AWARD_TYPES, AwardRecord, certificateDate, isCertificateEligible } from '@/lib/awards';
import { BadgeDownloadButton } from '@/components/BadgeDownloadButton';
import { AcceptanceLetterDownloadButton, AcceptanceLetterPreview } from '@/components/AcceptanceLetterButton';

/* ── Light-theme constants ── */
const C = {
    bg:       '#F3F6FB',
    surface:  '#FFFFFF',
    border:   '#E3E8F2',
    text:     '#0B1B3D',
    textSec:  '#5D6A82',
    textMuted:'#8A96AD',
    accent:   '#0f5eff',
    green:    '#10B981',
    amber:    '#F59E0B',
    red:      '#EF4444',
    purple:   '#B8923F',
    cyan:     '#38BDF8',
    shadow:   '0 1px 2px rgba(11,27,61,0.04), 0 12px 28px -16px rgba(11,27,61,0.22)',
};

const PSTYLE: Record<string, { iconBg: string; iconColor: string; labelColor: string; label: string }> = {
    high:   { iconBg: `${C.amber}18`,  iconColor: C.amber,  labelColor: C.amber,  label: 'High Priority'   },
    medium: { iconBg: `${C.accent}15`, iconColor: C.accent, labelColor: C.accent, label: 'Medium Priority' },
    done:   { iconBg: `${C.green}18`,  iconColor: C.green,  labelColor: C.green,  label: 'Completed'       },
    closed: { iconBg: `${C.red}12`,    iconColor: C.red,    labelColor: C.red,    label: 'Closed'          },
};

export default function DashboardPage() {
    const { user } = useAuth();
    const { committees, getApplicationForDelegate, getRegistrationForDelegate, getPapersForDelegate, getPaymentForDelegate, openingSpeeches, landingPage, events, announcements, refunds } = useConference();

    const delegateId = user?.id ?? '';
    const application = getApplicationForDelegate(delegateId);
    const approvedApp = application?.status === 'Approved' ? application : undefined;
    const registration = getRegistrationForDelegate(delegateId);

    // A delegate only "represents" a country once the secretariat has approved
    // their committee application AND assigned a country — never before.
    const displayCountry = approvedApp?.assignedCountry;
    const committee      = approvedApp ? (committees.find(c => c.abbr === approvedApp.committeeAbbr)?.name ?? approvedApp.committeeAbbr) : undefined;
    const isAssigned      = !!displayCountry;
    const flagUrl         = displayCountry ? getFlagUrl(displayCountry) : undefined;

    const activeEvent   = events[0];
    const certName      = registration?.fullName || user?.name || 'Delegate';
    const certDate      = certificateDate(activeEvent) || landingPage.conference.date || '';
    const certLocation  = activeEvent?.certLocation  || '';
    const certSignatory = activeEvent?.certSignatory || '';
    const certEdition   = activeEvent?.certEditionNumber;
    const certDirector  = activeEvent?.certDirector;

    const isAccepted = registration?.status === 'Accepted';
    /* Certificate and badge: accepted and paid delegates only. */
    const isEligible = !!registration && isCertificateEligible(registration, refunds);
    const [myAwards, setMyAwards] = React.useState<AwardRecord[]>([]);
    React.useEffect(() => {
        fetch('/api/awards')
            .then(r => r.json())
            .then(body => { if (body.ok) setMyAwards(body.data); })
            .catch(() => {});
    }, []);
    const [currentTime, setCurrentTime] = React.useState<number | null>(null);

    React.useEffect(() => {
        const id = requestAnimationFrame(() => setCurrentTime(Date.now()));
        return () => cancelAnimationFrame(id);
    }, []);
    const now = currentTime ?? 0;

    /* Certificate available from the last day of the conference at 00:00 Morocco time (UTC+1) */
    const isCertAvailable = (() => {
        if (!activeEvent?.endDate) return false;
        const available = new Date(activeEvent.endDate + 'T00:00:00+01:00');
        return now >= available.getTime();
    })();
    const isCertOpen = isEligible && isCertAvailable;
    const fmtDate = (iso: string) => {
        if (!iso) return iso;
        try { return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch { return iso; }
    };
    const letterEditionYear = activeEvent?.letterEditionYear || '';
    const letterStart = fmtDate(activeEvent?.startDate || '');
    const letterEnd   = fmtDate(activeEvent?.endDate   || '');

    /* ── Position paper deadline: first day of conference at 00:00 Morocco time (UTC+1) ── */
    const papers        = getPapersForDelegate(delegateId);
    const latestPaper   = papers.length > 0 ? papers[papers.length - 1] : null;
    const openingSpeech = approvedApp
        ? openingSpeeches.find(speech => speech.delegateId === delegateId && speech.committee === approvedApp.committeeAbbr) ?? null
        : null;
    const isPaperDeadlinePassed = (() => {
        if (!activeEvent?.startDate) return false;
        const deadline = new Date(activeEvent.startDate + 'T00:00:00+01:00'); // midnight Morocco (UTC+1)
        return now > deadline.getTime();
    })();

    const TASKS = [
        {
            id: 1, title: 'Submit Position Paper', href: '/dashboard/papers', icon: FileText,
            priority: latestPaper ? 'done' : isPaperDeadlinePassed ? 'closed' : 'high',
            due: latestPaper
                ? (latestPaper.status === 'Approved' ? 'Approved' : latestPaper.status === 'Rejected' ? 'Rejected' : 'Submitted')
                : isPaperDeadlinePassed ? 'Closed' : 'Open',
            done: !!latestPaper,
        },
        { id: 2, title: registration?.paymentStatus === 'Paid' ? 'Payment Successfully' : 'Waiting Payment', href: '/dashboard/payments', icon: CreditCard,
            priority: registration?.paymentStatus === 'Paid' ? 'done' : 'high',
            due: registration?.paymentStatus === 'Paid' ? 'Confirmed' : 'Required',
            done: registration?.paymentStatus === 'Paid' },
        {
            id: 3, title: 'Opening Speech Draft', href: '/dashboard/opening-speech', icon: Mic,
            priority: openingSpeech ? 'done' : 'medium',
            due: openingSpeech ? 'Submitted' : 'Not submitted',
            done: !!openingSpeech,
        },
    ];

    const doneCount = TASKS.filter(t => t.done).length;
    const payment = getPaymentForDelegate(delegateId);
    const isPaid = registration?.paymentStatus === 'Paid' && payment?.status !== 'Declined';
    const paymentValue = isPaid ? 'Paid' : payment?.status === 'Pending' ? 'In review' : payment?.status === 'Declined' ? 'Declined' : 'Due';
    const paymentHint = isPaid ? 'Confirmed' : payment?.status === 'Pending' ? 'Receipt sent' : payment?.status === 'Declined' ? 'Send a new receipt' : 'Receipt required';
    const daysLeft = activeEvent?.startDate && now
        ? Math.ceil((new Date(activeEvent.startDate + 'T00:00:00+01:00').getTime() - now) / 86_400_000)
        : null;
    const STATS = [
        { label: 'Registration', icon: ClipboardList, tone: registration?.status === 'Accepted' ? 'green' : 'blue',
          value: registration?.status ?? 'Not started', hint: registration ? 'Your application' : 'Open the form to begin', href: '/dashboard/registration' },
        { label: 'Committee', icon: Users, tone: approvedApp ? 'green' : 'blue',
          value: approvedApp?.committeeAbbr ?? application?.status ?? 'Not applied', hint: committee ?? 'Choose your committee', href: '/dashboard/committee' },
        { label: 'Payment', icon: CreditCard, tone: isPaid ? 'green' : 'amber',
          value: paymentValue, hint: paymentHint, href: '/dashboard/payments' },
        { label: 'Conference', icon: CalendarDays, tone: 'gold',
          value: daysLeft === null ? 'Soon' : daysLeft > 0 ? `${daysLeft} days` : isCertAvailable ? 'Completed' : 'Underway',
          hint: activeEvent?.startDate ? fmtDate(activeEvent.startDate) : 'Dates to be announced', href: '/dashboard/schedule' },
    ];

    return (
        <div style={{ fontFamily: '"Dubai","Inter",system-ui,sans-serif', display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* ── Hero banner ── */}
            <div className="app-hero relative overflow-hidden rounded-xl px-5 py-6 sm:px-7 sm:py-8"
                style={{
                    background: 'linear-gradient(150deg, #0f5eff 0%, #0a45c8 45%, #051c56 100%)',
                }}>
                <div className="absolute inset-0 pointer-events-none"
                    style={{ background: 'radial-gradient(ellipse 60% 80% at 90% 10%, rgba(255,255,255,0.12), transparent)' }} />
                {/* White logo — small, top-right on mobile */}
                <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" className="block sm:hidden"
                    style={{
                        position: 'absolute', right: 14, top: 14,
                        width: 44, height: 'auto', opacity: 0.9, pointerEvents: 'none',
                    }} />
                {/* White logo — right center on larger screens */}
                <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" className="hidden sm:block"
                    style={{
                        position: 'absolute', right: 40, top: '50%', transform: 'translateY(-50%)',
                        width: 140, height: 'auto', opacity: 1, pointerEvents: 'none',
                    }} />
                <div className="relative z-10">
                    {/* Live pill */}
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-4 text-xs font-semibold"
                        style={{ background: 'rgba(255,255,255,0.18)', color: 'white', backdropFilter: 'blur(4px)' }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#38BDF8', display: 'inline-block', boxShadow: '0 0 8px rgba(0,212,255,0.8)', animation: 'live-pulse 2s infinite' }} />
                        Live Session Active
                    </div>
                    <h1 className="app-hero-title" style={{ fontFamily: '"Dubai","Sora",Inter,sans-serif', fontWeight: 800, fontSize: 'clamp(20px,5vw,32px)', color: 'white', lineHeight: 1.25, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <img src={flagUrl || '/assets/MYIMUN-EMBLEM-WHITE.png'} alt={displayCountry || 'MYIMUN'} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: flagUrl ? 'cover' : 'contain', padding: flagUrl ? 0 : 2, border: '2px solid rgba(255,255,255,0.4)', flexShrink: 0 }} />
                        {isAssigned ? `Ready to lead, ${displayCountry} Delegate?` : `Welcome, ${user?.name || 'Delegate'}!`}
                    </h1>
                    <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: 14, maxWidth: 460, lineHeight: 1.6, marginBottom: 22 }}>
                        {isAssigned
                            ? <>You are representing <strong style={{ color: 'white' }}>{displayCountry}</strong> in the <strong style={{ color: 'white' }}>{committee}</strong>. Complete your tasks and prepare for the upcoming session.</>
                            : application?.status === 'Approved'
                                ? <>Your <strong style={{ color: 'white' }}>{committee}</strong> seat is confirmed — the secretariat is finalizing your country assignment. Check back soon.</>
                                : application
                                    ? <>Your committee application is <strong style={{ color: 'white' }}>{application.status === 'Pending' ? 'awaiting secretariat review' : application.status.toLowerCase()}</strong>. You&apos;ll see your delegation here once it&apos;s approved and a country is assigned.</>
                                    : <>Apply to a committee to get started — once the secretariat approves your application and assigns a country, your delegation will appear here.</>}
                    </p>
                    <Link href="/dashboard/schedule" className="flex items-center gap-2 font-semibold text-sm transition-all w-fit"
                        style={{ background: 'white', color: '#0B1B3D', padding: '10px 22px', borderRadius: 8, textDecoration: 'none', display: 'inline-flex' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '0.92'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
                    >
                        View Agenda <ArrowRight size={14} />
                    </Link>
                </div>
            </div>

            {/* ── Announcements from the secretariat ── */}
            {announcements.length > 0 && (
                <div className="rounded-xl overflow-hidden" style={{ background: C.surface, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
                    {/* Header */}
                    <div className="flex items-center gap-3 px-5 py-4"
                        style={{ borderBottom: `1px solid ${C.border}`, background: 'linear-gradient(100deg, rgba(15, 94, 255,0.06), rgba(124,95,255,0.04))' }}>
                        <div style={{ width: 38, height: 38, borderRadius: 11, background: 'linear-gradient(135deg,#0B1B3D,#0f5eff)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(15, 94, 255,0.3)', flexShrink: 0 }}>
                            <Megaphone size={18} style={{ color: '#fff' }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="flex items-center gap-2">
                                <p style={{ fontFamily: '"Dubai","Sora",Inter,sans-serif', fontSize: 15.5, fontWeight: 700, color: C.text }}>Announcements</p>
                                <span style={{ width: 7, height: 7, borderRadius: '50%', background: C.green, display: 'inline-block', animation: 'live-pulse 2s infinite' }} />
                            </div>
                            <p style={{ fontSize: 12.5, color: C.textMuted }}>Latest updates from the secretariat</p>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: C.accent, background: `${C.accent}12`, padding: '3px 11px', borderRadius: 999, flexShrink: 0 }}>
                            {announcements.length}
                        </span>
                    </div>

                    {/* List */}
                    <div>
                        {announcements.slice(0, 5).map((a, idx, arr) => {
                            const urgent = a.level === 'urgent';
                            const accent = urgent ? C.amber : C.accent;
                            return (
                                <div key={a.id}
                                    style={{
                                        display: 'flex', alignItems: 'flex-start', gap: 13, padding: '15px 20px',
                                        borderBottom: idx < arr.length - 1 ? `1px solid ${C.border}` : 'none',
                                        borderLeft: `3px solid ${accent}`,
                                        background: urgent ? `${C.amber}08` : 'transparent',
                                    }}>
                                    <div style={{ width: 34, height: 34, borderRadius: 10, background: `${accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                                        {urgent ? <AlertTriangle size={16} style={{ color: accent }} /> : <Megaphone size={16} style={{ color: accent }} />}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ fontSize: 14, color: C.text, lineHeight: 1.55, marginBottom: 6, fontWeight: urgent ? 600 : 500 }}>{a.message}</p>
                                        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                                            {urgent && (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '2px 8px', borderRadius: 999, background: `${C.amber}18`, color: C.amber }}>
                                                    <AlertTriangle size={9} /> Urgent
                                                </span>
                                            )}
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: C.textMuted }}>
                                                <Clock size={11} /> {a.createdAt}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Status at a glance ── */}
            <div className="dash-stats">
                {STATS.map(stat => (
                    <Link key={stat.label} href={stat.href} className={`dash-stat dash-stat--${stat.tone}`}>
                        <span className="dash-stat__icon"><stat.icon size={19} /></span>
                        <span className="dash-stat__label">{stat.label}</span>
                        <b className="dash-stat__value">{stat.value}</b>
                        <span className="dash-stat__hint">{stat.hint}</span>
                    </Link>
                ))}
            </div>

            <div className="dash-grid">
                {/* Delegate pass */}
                <section className="dash-card dash-pass">
                    <div className="dash-pass__head">
                        <span className="dash-pass__tag">Delegate pass</span>
                        <span className="dash-pass__status" data-ready={isAssigned}>{isAssigned ? 'Assigned' : 'Pending'}</span>
                    </div>
                    <div className="dash-pass__avatar">
                        {flagUrl
                            ? <img src={flagUrl} alt={displayCountry} className="dash-pass__flag" />
                            : <img src="/assets/MYIMUN-EMBLEM-BLUE.png" alt="MYIMUN" />}
                    </div>
                    <h2 className="dash-pass__name">{displayCountry ?? 'Not Assigned Yet'}</h2>
                    <p className="dash-pass__sub">{committee ?? 'Awaiting committee approval'}</p>
                    <dl className="dash-pass__list">
                        <div><dt><UserRound size={15} /> Delegate</dt><dd>{user?.name || 'Honorable Delegate'}</dd></div>
                        <div><dt><BadgeCheck size={15} /> Role</dt><dd>Delegate</dd></div>
                        <div><dt><Hand size={15} /> Voting</dt><dd>{isAssigned ? 'Present' : 'Pending'}</dd></div>
                    </dl>
                    {isEligible && (
                        <BadgeDownloadButton className="dash-pass__badge" delegateName={certName} country={displayCountry}
                            flagUrl={flagUrl} committee={committee} committeeAbbr={approvedApp?.committeeAbbr}
                            eventDate={certDate} location={certLocation || undefined} edition={certEdition} registrationId={registration?.id} />
                    )}
                    <Link href="/dashboard/committee" className="dash-pass__cta">My Committee <ArrowRight size={15} /></Link>
                </section>

                {/* Priority tasks */}
                <section className="dash-card dash-tasks">
                    <header className="dash-tasks__head">
                        <div>
                            <h2>Priority Tasks</h2>
                            <p>{doneCount} of {TASKS.length} completed</p>
                        </div>
                        <div className="dash-ring" style={{ '--done': `${(doneCount / TASKS.length) * 360}deg` } as React.CSSProperties} aria-hidden="true">
                            <span>{Math.round((doneCount / TASKS.length) * 100)}%</span>
                        </div>
                    </header>
                    <ul>
                        {TASKS.map(task => {
                            const ps = PSTYLE[task.priority];
                            return (
                                <li key={task.id}>
                                    <Link href={task.href} className="dash-task" style={{ '--tone': ps.iconColor } as React.CSSProperties}>
                                        <span className="dash-task__icon">{task.done ? <CheckCircle size={19} /> : <task.icon size={19} />}</span>
                                        <span className="dash-task__body">
                                            <b>{task.title}</b>
                                            <span className="dash-task__meta"><em>{ps.label}</em> {task.due}</span>
                                        </span>
                                        <span className="dash-task__go"><ArrowRight size={15} /></span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            </div>

            {/* ── Acceptance Letter (when accepted) ── */}
            {isAccepted && (
                <div className="rounded-xl overflow-hidden"
                    style={{ background: C.surface, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] p-5 sm:p-6 lg:p-6" style={{ gap: 24, alignItems: 'center' }}>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                                    style={{ background: `${C.green}15`, color: C.green }}>
                                    <FileText size={18} />
                                </div>
                                <div>
                                    <p style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Acceptance Letter</p>
                                    <p style={{ fontSize: 12, color: C.textMuted }}>Official MYIMUN delegate acceptance letter</p>
                                </div>
                            </div>
                            <p style={{ fontSize: 13, color: C.textSec, lineHeight: 1.65, marginBottom: 18, maxWidth: 440 }}>
                                Your official acceptance letter confirming your participation in{' '}
                                <strong style={{ color: C.text }}>MYIMUN {letterEditionYear}</strong>.
                                Download it as a PDF for your records or visa application.
                            </p>
                            <AcceptanceLetterDownloadButton
                                delegateName={certName}
                                editionYear={letterEditionYear}
                                startDate={letterStart}
                                endDate={letterEnd}
                            />
                        </div>
                        <div className="hidden lg:block">
                            <AcceptanceLetterPreview
                                delegateName={certName}
                                editionYear={letterEditionYear}
                                startDate={letterStart}
                                endDate={letterEnd}
                                scale={0.24}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* ── Certificate of Participation ── */}
            <div className="rounded-xl overflow-hidden" style={{ position: 'relative', background: C.surface, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] p-5 sm:p-6 lg:p-6" inert={!isCertOpen}
                    style={{ gap: 24, alignItems: 'center', filter: isCertOpen ? 'none' : 'blur(3px)' }}>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                                style={{ background: `${C.purple}15`, color: C.purple }}>
                                <Award size={18} />
                            </div>
                            <div>
                                <p style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Certificate of Participation</p>
                                <p style={{ fontSize: 12, color: C.textMuted }}>Official MYIMUN delegate certificate</p>
                            </div>
                        </div>
                        <p style={{ fontSize: 13, color: C.textSec, lineHeight: 1.65, marginBottom: 18, maxWidth: 440 }}>
                            Download your personalized certificate as a high-resolution PDF. It is issued to{' '}
                            <strong style={{ color: C.text }}>{certName}</strong> for participation in MYIMUN {certDate}.
                        </p>
                        <CertificateDownloadButton
                            committee={committee}
                            country={displayCountry}
                            registrationId={registration?.id}
                            delegateName={certName}
                            eventDate={certDate}
                            location={certLocation}
                            signatory={certSignatory}
                            director={certDirector}
                            edition={certEdition}
                        />
                        {AWARD_TYPES.filter(type => myAwards.some(a => a.registrationId === registration?.id && a.type === type)).map(type => (
                            <div key={type} style={{ marginTop: 10 }}>
                                <CertificateDownloadButton label={`Download ${AWARDS[type].title} award`} type={type} registrationId={registration?.id}
                                    delegateName={certName} eventDate={certDate} location={certLocation} signatory={certSignatory}
                                    edition={certEdition} committee={committee} country={displayCountry} />
                            </div>
                        ))}
                    </div>
                    <div className="hidden lg:block">
                        <CertificatePreview
                            committee={committee}
                            country={displayCountry}
                            delegateName={certName}
                            eventDate={certDate}
                            location={certLocation}
                            signatory={certSignatory}
                            director={certDirector}
                            edition={certEdition}
                            scale={0.34}
                        />
                    </div>
                </div>

                {/* Lock overlay when not yet available */}
                {!isCertOpen && (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(1px)' }}>
                        <div style={{ padding: '6px 18px', borderRadius: 999, background: `${C.purple}18`, color: C.purple, fontSize: 13, fontWeight: 700, border: `1px solid ${C.purple}30` }}>
                            {!isEligible
                                ? 'Available once you are accepted and your payment is confirmed'
                                : `Available from ${activeEvent?.endDate
                                    ? new Date(activeEvent.endDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                                    : 'the last conference day'}`}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
