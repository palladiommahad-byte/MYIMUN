'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronUp, Feather, Flag, Globe, Landmark, MapPin, Plus, ScrollText, Users } from 'lucide-react';
import Link from 'next/link';
import { useConference } from '@/context/ConferenceContext';
import { phoneDigits, whatsappHref } from '@/lib/contactLinks';
import { COUNTRIES, type Country } from '@/lib/countries';

/* ════════════════════════════════════════════════════════════
   MYIMUN Landing Page — fully admin-controllable.
   Every section reads its copy/images from the `landingPage`
   context (editable in Admin → Landing Page). Styles live in
   src/styles/site.css (`site-` classes).
   ════════════════════════════════════════════════════════════ */

/* Placeholder photography used only when an admin image isn't set yet */
const IMG = {
    hero:         'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1600&q=80',
    whoWeAre:     'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1100&q=80',
    announcement: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80',
    getStarted:   'https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=1100&q=80',
};

/* Hero background video, used when Admin → Landing Page has no video set. */
const DEFAULT_HERO_VIDEO = 'https://www.youtube.com/watch?v=AFk7OW2Nggo';
/* The hero video starts here (seconds) and loops back here, not to 0:00. */
const HERO_VIDEO_START = 30;

/** Keeps a muted YouTube embed looping from `start` using the player's postMessage API
    (no extra script needed). YouTube's own loop=1 always restarts at 0:00. */
function useYoutubeLoopFrom(iframe: React.RefObject<HTMLIFrameElement | null>, enabled: boolean, start: number) {
    // True only while the player has been playing long enough for YouTube's own
    // play/pause icon and title to have faded. Until then the picture stays on top,
    // and if the browser blocks autoplay the video is simply never shown.
    const [clean, setClean] = useState(false);
    useEffect(() => {
        if (!enabled) return;
        const send = (func: string, args: unknown[] = []) =>
            iframe.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
        const restart = () => { send('seekTo', [start, true]); send('playVideo'); };
        let duration = 0;
        let reveal: ReturnType<typeof setTimeout> | undefined;
        const onState = (state: number) => {
            if (state === 1) { // playing
                reveal ??= setTimeout(() => setClean(true), 3500);
            } else if (state !== 3) { // anything but a short buffering: hide again
                clearTimeout(reveal);
                reveal = undefined;
                setClean(false);
            }
        };

        // Ask the player to start sending state/time events (retry until it answers).
        const listen = () => iframe.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'myimun-hero', channel: 'widget' }), '*');
        const retry = setInterval(listen, 500);

        const onMessage = (event: MessageEvent) => {
            if (event.source !== iframe.current?.contentWindow) return;
            let data: { event?: string; info?: unknown };
            try { data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data; } catch { return; }
            clearInterval(retry);
            if (data?.event === 'onStateChange' && typeof data.info === 'number') {
                onState(data.info);
                if (data.info === 0) restart(); // 0 = ended
            }
            if (data?.info && typeof data.info === 'object') {
                const info = data.info as { duration?: number; currentTime?: number; playerState?: number };
                if (info.duration) duration = info.duration;
                if (typeof info.playerState === 'number') onState(info.playerState);
                // Jump back just before the end so YouTube's end screen never shows.
                if (info.playerState === 0 || (duration && info.currentTime && info.currentTime >= duration - 0.8)) restart();
            }
        };
        window.addEventListener('message', onMessage);
        return () => {
            window.removeEventListener('message', onMessage);
            clearInterval(retry);
            clearTimeout(reveal);
            setClean(false);
        };
    }, [iframe, enabled, start]);
    return clean;
}

/* Default gallery photos (used until the admin uploads their own) */
const DEFAULT_GALLERY = [
    'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80',
];

/* ── helpers ── */
function youtubeId(url: string): string | null {
    if (!url) return null;
    const match = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? match[1] : null;
}

function formatDateRange(start: string, end: string): string {
    const parse = (value: string) => {
        const date = new Date(`${value.slice(0, 10)}T12:00:00`);
        return Number.isNaN(date.getTime()) ? null : date;
    };
    const a = parse(start);
    if (!a) return '';
    const b = end ? parse(end) : null;
    const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric' });
    const month = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short' });
    if (!b || b.getTime() === a.getTime()) return `${day(a)} ${month(a)} ${a.getFullYear()}`;
    if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${day(a)}–${day(b)} ${month(a)} ${a.getFullYear()}`;
    return `${day(a)} ${month(a)} – ${day(b)} ${month(b)} ${b.getFullYear()}`;
}

/** "FREQUENTLY ASKED QUESTIONS" → "Frequently Asked Questions" (display only). */
function titleCase(text: string) {
    if (text !== text.toUpperCase()) return text;
    return text.toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase());
}

/** Colours the last word of a heading in the brand accent: "Frequently Asked *Questions*". */
function accentLastWord(text: string) {
    const i = text.trimEnd().lastIndexOf(' ');
    if (i < 0) return <span className="site-accent">{text}</span>;
    return <>{text.slice(0, i)} <span className="site-accent">{text.slice(i + 1)}</span></>;
}

/* Parse **bold** spans (admin-editable) into <strong> */
function renderBold(text: string) {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith('**') && part.endsWith('**')
            ? <strong key={i}>{part.slice(2, -2)}</strong>
            : <React.Fragment key={i}>{part}</React.Fragment>
    );
}

function Placeholder({ style }: { style?: React.CSSProperties }) {
    return (
        <div className="site-placeholder" aria-hidden style={style}>
            <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" />
        </div>
    );
}

function AdminImage({ src, fallback, loading, alt, style }: {
    src: string; fallback: string; loading: boolean; alt: string; style?: React.CSSProperties;
}) {
    const resolvedSrc = src || (!loading ? fallback : '');
    if (!resolvedSrc) return <Placeholder style={style} />;
    return <img src={resolvedSrc} alt={alt} loading="lazy" decoding="async" style={style} />;
}

const triggerRegister = () => document.getElementById('register-trigger')?.click();

function useAutoplayEnabled() {
    const [enabled, setEnabled] = useState(false);
    useEffect(() => {
        const media = window.matchMedia('(prefers-reduced-motion: no-preference)');
        const sync = () => setEnabled(media.matches);
        sync();
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
    }, []);
    return enabled;
}

/** True once the element has scrolled into view (stays true). */
function useInView<T extends Element>() {
    const ref = useRef<T>(null);
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const node = ref.current;
        if (!node || typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
        }, { rootMargin: '0px 0px -8% 0px' });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);
    return [ref, visible] as const;
}

/** CSS custom property used by `.site-stagger` children to offset their entrance. */
const stagger = (i: number) => ({ '--i': i } as React.CSSProperties);

/** Fades an element in the first time it scrolls into view. */
function Reveal({ children, className = '', delay = 0 }: {
    children: React.ReactNode; className?: string; delay?: number;
}) {
    const [ref, visible] = useInView<HTMLDivElement>();
    return (
        <div ref={ref} className={`site-reveal ${className}`} data-visible={visible} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
            {children}
        </div>
    );
}

/** Counts the number inside a stat ("+436" → "+0" … "+436") once it is visible.
    Non-numeric values ("Editions") are shown as-is. */
function CountUp({ value }: { value: string }) {
    const match = value.match(/^(\D*)(\d[\d,]*)(.*)$/);
    const target = match ? Number(match[2].replace(/,/g, '')) : NaN;
    const [ref, visible] = useInView<HTMLSpanElement>();
    const [shown, setShown] = useState<number | null>(null);

    useEffect(() => {
        if (!visible || Number.isNaN(target)) return;
        // Reduced motion: jump straight to the final number on the first frame.
        const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1600;
        let frame = 0;
        const start = performance.now();
        const step = (now: number) => {
            const t = duration ? Math.min(1, (now - start) / duration) : 1;
            setShown(Math.round(target * (1 - Math.pow(1 - t, 3))));
            if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [visible, target]);

    if (!match || Number.isNaN(target)) return <span>{value}</span>;
    return (
        <span ref={ref} aria-label={value}>
            {match[1]}{(shown ?? 0).toLocaleString('en-US')}{match[3]}
        </span>
    );
}

function Wave({ tint = false }: { tint?: boolean }) {
    return (
        <svg className={`site-wave${tint ? ' site-wave--tint' : ''}`} viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 70V38C240 6 480 -6 720 18s480 46 720 14v38H0Z" fill="currentColor" />
        </svg>
    );
}

/* ════ PAGE ════ */
export default function LandingPage() {
    return (
        <div>
            <Hero />
            <Ticker />
            <div className="site-zellige-strip" aria-hidden="true" />
            <WhoWeAre />
            <Partners />
            <RepresentedCountries />
            <EventAnnouncement />
            <UnStory />
            <GetStarted />
            <GallerySection />
            <FAQ />
            <ScrollToTop />
        </div>
    );
}

/* ════ HERO ════ */
/** Sizes the name so it is exactly as wide as the line under it, whatever the font or screen. */
function useMatchWidth() {
    const name = useRef<HTMLSpanElement>(null);
    const line = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const top = name.current, bottom = line.current;
        if (!top || !bottom || typeof ResizeObserver === 'undefined') return;
        const fit = () => {
            top.style.fontSize = '';
            if (!top.offsetWidth) return;
            top.style.fontSize = `${parseFloat(getComputedStyle(top).fontSize) * bottom.offsetWidth / top.offsetWidth}px`;
        };
        const observer = new ResizeObserver(fit); // the line changes size with the screen and when the font loads
        observer.observe(bottom);
        return () => observer.disconnect();
    }, []);
    return [name, line] as const;
}

function Hero() {
    const { landingPage, events, isPublicLoading } = useConference();
    const h = landingPage.hero;
    const slides = h.backgroundImages ?? [];
    const [index, setIndex] = useState(0);
    const autoplay = useAutoplayEnabled();

    const videoId = youtubeId(h.videoUrl) ?? youtubeId(DEFAULT_HERO_VIDEO);
    const showVideo = autoplay && !!videoId;
    const [nameRef, lineRef] = useMatchWidth();
    const videoRef = useRef<HTMLIFrameElement>(null);
    const videoReady = useYoutubeLoopFrom(videoRef, showVideo, HERO_VIDEO_START);
    const event = events.find(e => e.published) ?? events[0];
    const dateRange = event ? formatDateRange(event.startDate, event.endDate) : '';
    const place = event ? [event.city, event.country].filter(Boolean).join(', ') : '';
    const w = landingPage.whoWeAre;

    useEffect(() => {
        if (!autoplay || showVideo || slides.length < 2) return;
        const id = setInterval(() => setIndex(i => (i + 1) % slides.length), 5000);
        return () => clearInterval(id);
    }, [autoplay, showVideo, slides.length]);

    // Poster under the video (and the only background on phones / reduced motion).
    const poster = slides.length > 0 ? null : (h.imageUrl || (isPublicLoading ? '' : IMG.hero));

    return (
        <section className="site-hero">
            <div className="site-hero__media" aria-hidden="true">
                {slides.length > 0
                    ? slides.map((src, i) => (
                        <img key={src + i} src={src} alt="" decoding="async" style={{ opacity: i === index ? 1 : 0 }} />
                    ))
                    : poster && <img src={poster} alt="" decoding="async" fetchPriority="high" />}
                {showVideo && (
                    <iframe
                        ref={videoRef}
                        className="site-hero__video"
                        data-ready={videoReady}
                        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1&start=${HERO_VIDEO_START}`}
                        title="MYIMUN highlights"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        tabIndex={-1}
                    />
                )}
                <div className="site-hero__shade" />
            </div>

            <div className="site-shell site-hero__inner">
                <div>
                    <span className="site-hero__pill site-enter" style={{ '--d': '100ms' } as React.CSSProperties}>
                        <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" />
                        {landingPage.ticker.text}
                    </span>
                    <h1 className="site-display site-hero__title site-enter" style={{ '--d': '220ms' } as React.CSSProperties}>
                        <span ref={nameRef} className="site-accent site-hero__name">{h.headlineAccent}</span>{' '}
                        <span ref={lineRef} className="site-hero__rest">{h.headline}</span>
                    </h1>
                    <p className="site-hero__copy site-enter" style={{ '--d': '380ms' } as React.CSSProperties}>{h.subheadline}</p>
                    <div className="site-hero__actions site-enter" style={{ '--d': '520ms' } as React.CSSProperties}>
                        <button type="button" className="site-btn site-btn--primary" onClick={triggerRegister}>
                            {h.ctaPrimary} <ArrowRight size={18} />
                        </button>
                        <Link href="/login" className="site-btn site-btn--light">
                            {h.ctaSecondary === 'Discover More' ? 'Log In' : h.ctaSecondary}
                        </Link>
                    </div>
                    {!showVideo && slides.length > 1 && (
                        <div className="site-hero__dots">
                            {slides.map((_, i) => (
                                <button key={i} type="button" aria-label={`Show slide ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} />
                            ))}
                        </div>
                    )}
                </div>

                <div className="site-orbit">
                    <span className="site-orbit__ring site-orbit__ring--outer" aria-hidden="true"><i /></span>
                    <span className="site-orbit__ring site-orbit__ring--dashed" aria-hidden="true" />
                    {/* The Moroccan star — the green interlaced pentagram of the flag — behind the emblem.
                        Drawn as a wide green band with a thin dark line through it, so it reads as interlaced. */}
                    <span className="site-orbit__mstar" aria-hidden="true">
                        <svg viewBox="0 0 100 100" fill="none" strokeLinejoin="miter" strokeMiterlimit="10">
                            <polygon className="site-orbit__mstar-band" pathLength={1}
                                points="50,2 78.21,88.83 4.35,35.17 95.65,35.17 21.79,88.83" />
                            <polygon className="site-orbit__mstar-line" pathLength={1}
                                points="50,2 78.21,88.83 4.35,35.17 95.65,35.17 21.79,88.83" />
                        </svg>
                    </span>
                    <span className="site-orbit__ring site-orbit__ring--inner" aria-hidden="true"><i /></span>
                    <span className="site-orbit__pulse" aria-hidden="true" />
                    <div className="site-orbit__core">
                        <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="MYIMUN emblem" />
                    </div>

                    {/* Location + dates come from the published event (Admin → Events).
                        Until one exists, the same slots show the Who We Are stats. */}
                    <div className="site-orbit__card site-orbit__card--top">
                        {place ? (
                            <>
                                <span className="site-icon-badge site-icon-badge--soft"><MapPin size={20} /></span>
                                <div><small>Location</small><b>{place}</b></div>
                            </>
                        ) : (
                            <>
                                <span className="site-icon-badge site-icon-badge--soft"><Users size={20} /></span>
                                <div><small>{w.stat2Label}</small><b><CountUp value={`${w.stat2Prefix}${w.stat2Value}`} /></b></div>
                            </>
                        )}
                    </div>
                    <div className="site-orbit__card site-orbit__card--bottom">
                        {dateRange ? (
                            <>
                                <span className="site-icon-badge site-icon-badge--soft"><CalendarDays size={20} /></span>
                                <div><small>Dates</small><b>{dateRange}</b></div>
                            </>
                        ) : (
                            <>
                                <span className="site-icon-badge site-icon-badge--soft"><CalendarDays size={20} /></span>
                                <div><small>{w.stat1Label}</small><b>{w.stat1Prefix} {w.stat1Value}</b></div>
                            </>
                        )}
                    </div>
                </div>
            </div>
            <span className="site-hero__scroll" aria-hidden="true" />
        </section>
    );
}

/* ════ MARQUEE TICKER ════ */
function Ticker() {
    const { landingPage } = useConference();
    const phrase = landingPage.ticker.text;
    const items = Array.from({ length: 8 }, (_, i) => i);
    const row = (
        <span className="site-ticker__item">
            {items.map(i => (
                <React.Fragment key={i}>
                    <span className="site-star" />
                    {phrase}
                </React.Fragment>
            ))}
        </span>
    );
    return (
        <div className="site-ticker" aria-label={phrase}>
            <div className="ticker-track" aria-hidden="true">{row}{row}</div>
        </div>
    );
}

/* ════ WHO WE ARE ════ */
function WhoWeAre() {
    const { landingPage, isPublicLoading } = useConference();
    const w = landingPage.whoWeAre;
    return (
        <section className="site-section">
            <div className="site-glow" style={{ top: -120, right: -160 }} />
            <div className="site-shell site-split">
                <Reveal className="site-photo site-arch">
                    <AdminImage src={w.image} fallback={IMG.whoWeAre} loading={isPublicLoading} alt="MYIMUN delegates at conference table" style={{ aspectRatio: '4 / 4.6' }} />
                    <div className="site-photo__badge site-photo__badge--emblem" aria-hidden="true">
                        <img src="/assets/MYIMUN-EMBLEM-BLUE.png" alt="" />
                    </div>
                </Reveal>
                <Reveal delay={120}>
                    <span className="site-eyebrow">{w.tag}</span>
                    <h2 className="site-h2" style={{ marginTop: 14 }}>
                        <span className="site-accent">{w.headingAccent}</span>{' '}{w.heading}
                    </h2>

                    <StatsRow w={w} />

                    <p className="site-lead" style={{ maxWidth: 520 }}>{w.body}</p>
                    <button type="button" className="site-btn site-btn--primary" style={{ marginTop: 32 }} onClick={triggerRegister}>
                        {w.cta} <ArrowRight size={18} />
                    </button>
                </Reveal>
            </div>
        </section>
    );
}

function StatsRow({ w }: { w: ReturnType<typeof useConference>['landingPage']['whoWeAre'] }) {
    const [ref, visible] = useInView<HTMLDivElement>();
    return (
        <div ref={ref} className="site-stats site-stagger" data-visible={visible}>
            <div className="site-stat" style={stagger(1)}>
                <span className="site-icon-badge site-icon-badge--soft"><CalendarDays size={22} /></span>
                <div>
                    <div className="site-stat__value">{w.stat1Prefix && <small>{w.stat1Prefix}</small>}<CountUp value={w.stat1Value} /></div>
                    <span className="site-stat__label">{w.stat1Label}</span>
                </div>
            </div>
            <div className="site-stat" style={stagger(2)}>
                <span className="site-icon-badge site-icon-badge--soft"><Users size={22} /></span>
                <div>
                    <div className="site-stat__value">{w.stat2Prefix && <small>{w.stat2Prefix}</small>}<CountUp value={w.stat2Value} /></div>
                    <span className="site-stat__label">{w.stat2Label}</span>
                </div>
            </div>
        </div>
    );
}

/* ════ PARTNER LOGOS ════ */
function Partners() {
    const { landingPage } = useConference();
    const p = landingPage.partners;
    const [ref, visible] = useInView<HTMLDivElement>();
    return (
        <section className="site-partners">
            <div className="site-shell">
                <p className="site-partners__label"><span className="site-eyebrow">{p.heading}</span></p>
                <div ref={ref} className="site-partners__row site-stagger" data-visible={visible}>
                    {p.logos.map((logo, i) => (
                        <div key={i} className="site-partners__item" style={stagger(i)}>
                            {logo.image
                                ? <img src={logo.image} alt={logo.name} loading="lazy" decoding="async" />
                                : <span>{logo.name}</span>}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ════ REPRESENTED COUNTRIES (two flag rows drifting in opposite directions) ════ */
const EXCLUDED_COUNTRY_CODES = new Set(['IL', 'DZ']);
const HOST_COUNTRY_CODE = 'MA';
/* Headline figure shown under the flags (counts up when the card scrolls into view). */
const REPRESENTED_COUNTRIES_COUNT = '100+';
const FLAG_POOL = COUNTRIES.filter(c => !EXCLUDED_COUNTRY_CODES.has(c.code) && c.code !== HOST_COUNTRY_CODE);
const HOST_COUNTRY = COUNTRIES.find(c => c.code === HOST_COUNTRY_CODE) ?? { name: 'Morocco', code: HOST_COUNTRY_CODE };

/** Two random rows of flags, each with Morocco placed in it. Server render uses the list order;
    the shuffle happens after mount so hydration stays consistent. */
function useFlagRows(perRow: number): [Country[], Country[]] {
    const build = (pool: Country[]): [Country[], Country[]] => {
        const a = pool.slice(0, perRow - 1);
        const b = pool.slice(perRow - 1, perRow * 2 - 2);
        a.splice(Math.floor(a.length / 3), 0, HOST_COUNTRY);
        b.splice(Math.floor((b.length * 2) / 3), 0, HOST_COUNTRY);
        return [a, b];
    };
    const [rows, setRows] = useState<[Country[], Country[]]>(() => build(FLAG_POOL));
    useEffect(() => {
        const shuffled = [...FLAG_POOL];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        const frame = requestAnimationFrame(() => setRows(build(shuffled)));
        return () => cancelAnimationFrame(frame);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return rows;
}

function FlagRow({ countries, reverse }: { countries: Country[]; reverse?: boolean }) {
    // Rendered twice back-to-back so the marquee loops seamlessly.
    const flags = (copy: number) => countries.map((c, i) => (
        <span key={`${copy}-${c.code}-${i}`}
            className={`site-flag${c.code === HOST_COUNTRY_CODE ? ' site-flag--host' : ''}`}
            title={c.name}
            aria-hidden={copy === 1 ? true : undefined}>
            <img src={`https://flagcdn.com/${c.code.toLowerCase()}.svg`} alt={copy === 0 ? c.name : ''} loading="lazy" decoding="async" />
        </span>
    ));
    return (
        <div className="site-flags__row">
            <div className={`site-flags__track${reverse ? ' site-flags__track--reverse' : ''}`}>
                {flags(0)}{flags(1)}
            </div>
        </div>
    );
}

function RepresentedCountries() {
    const [rowA, rowB] = useFlagRows(16);
    return (
        <section className="site-section site-countries">
            <div className="site-shell">
                <Reveal className="site-countries__card site-dark">
                    <div className="site-countries__head">
                        <img className="site-countries__logo" src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="MYIMUN" />
                        <h2 className="site-h3">Represented Countries</h2>
                    </div>

                    <div className="site-flags">
                        <FlagRow countries={rowA} />
                        <FlagRow countries={rowB} reverse />
                    </div>

                    <div className="site-countries__count">
                        <b><CountUp value={REPRESENTED_COUNTRIES_COUNT} /></b>
                        <span>countries</span>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

/* ════ COUNTDOWN (site style) ════ */
function parseTarget(target: string): number {
    const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/.test(target);
    const hasTime = /T\d{2}:\d{2}/.test(target);
    const withTime = hasTime ? target : `${target}T00:00`;
    const withSeconds = /T\d{2}:\d{2}$/.test(withTime) ? `${withTime}:00` : withTime;
    return new Date(hasTimezone ? withSeconds : `${withSeconds}+01:00`).getTime(); // Morocco time
}

function SiteCountdown({ target, end }: { target: string; end?: string }) {
    const [ms, setMs] = useState<number | null>(null);
    const [ended, setEnded] = useState(false);
    useEffect(() => {
        const tick = () => {
            setMs(Math.max(0, parseTarget(target) - Date.now()));
            // Over once the last day has passed.
            setEnded(Date.now() >= parseTarget((end || target).slice(0, 10)) + 86400000);
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [target, end]);
    if (ms === null) return null;
    if (ended) {
        return <div className="site-countdown"><span className="site-countdown__live site-countdown__live--ended"><i />This edition has ended. See you at the next one!</span></div>;
    }
    if (ms <= 0) {
        return <div className="site-countdown"><span className="site-countdown__live"><i />We&apos;re live — the conference has started!</span></div>;
    }
    const days = Math.floor(ms / 86400000);
    const units = [
        { value: days, label: days === 1 ? 'Day' : 'Days' },
        { value: Math.floor((ms % 86400000) / 3600000), label: 'Hrs' },
        { value: Math.floor((ms % 3600000) / 60000), label: 'Min' },
        { value: Math.floor((ms % 60000) / 1000), label: 'Sec' },
    ];
    return (
        <div className="site-countdown">
            <p className="site-countdown__label">Conference begins in</p>
            <div className="site-countdown__grid" role="timer">
                {units.map(u => (
                    <div key={u.label} className="site-countdown__cell">
                        {/* keyed by value so the drop-in animation replays on every change */}
                        <b key={u.value} data-tick>{String(u.value).padStart(2, '0')}</b>
                        <span>{u.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Bullets({ items }: { items: string[] }) {
    const [ref, visible] = useInView<HTMLUListElement>();
    return (
        <ul ref={ref} className="site-bullets site-stagger" data-visible={visible}>
            {items.map((item, i) => (
                <li key={i} style={stagger(i)}><CheckCircle2 size={19} />{item}</li>
            ))}
        </ul>
    );
}

/* ════ EVENT ANNOUNCEMENT (DARK) ════ */
function EventAnnouncement() {
    const { landingPage, events, isPublicLoading } = useConference();
    const a = landingPage.announcement;
    // Countdown is tied to the actual conference start date (Admin → Events).
    const upcomingEvent = events.find(e => e.published) ?? events[0];
    return (
        <section className="site-section site-section--dark site-dark site-zellige" style={{ paddingBottom: 160 }}>
            <div className="site-shell site-announce">
                <Reveal>
                    <span className="site-eyebrow">{a.tag}</span>
                    <h2 className="site-h2" style={{ marginTop: 14 }}>{a.heading}</h2>

                    {upcomingEvent?.startDate && <SiteCountdown target={upcomingEvent.startDate} end={upcomingEvent.endDate} />}

                    <h3 className="site-announce__sub">{a.subheading}</h3>
                    <div className="site-announce__copy">
                        {a.paragraphs.map((para, i) => <p key={i}>{renderBold(para)}</p>)}
                    </div>

                    <Bullets items={a.bullets} />

                    <button type="button" className="site-btn site-btn--primary" onClick={triggerRegister}>
                        {a.cta} <ArrowRight size={18} />
                    </button>
                </Reveal>

                <Reveal className="site-photo site-arch site-announce__media" delay={150}>
                    <AdminImage src={a.image} fallback={IMG.announcement} loading={isPublicLoading} alt="MYIMUN conference room" />
                </Reveal>
            </div>
            <Wave />
        </section>
    );
}

/* ════ THE STORY OF THE UNITED NATIONS ════ */
/* UN General Assembly photo (public/assets/un-story.webp). If the file is missing, a branded placeholder shows instead. */
const UN_STORY_IMAGE = '/assets/un-story.webp';

const UN_MILESTONES = [
    { year: '1942', icon: Feather, title: 'A name is born', body: 'On 1 January, 26 nations sign the “Declaration by United Nations”, a name coined by U.S. President Franklin D. Roosevelt.' },
    { year: '1945', icon: ScrollText, title: 'The Charter is signed', body: 'On 26 June in San Francisco, 50 countries sign the UN Charter. The UN officially comes into existence on 24 October — celebrated every year as UN Day.' },
    { year: '1946', icon: Landmark, title: 'The first General Assembly', body: 'On 10 January, delegates of 51 nations meet in London for the very first session of the General Assembly.' },
    { year: '1956', icon: Flag, title: 'Morocco joins', body: 'On 12 November, the same year it regained its independence, Morocco becomes a Member State of the United Nations.' },
    { year: 'Today', icon: Globe, title: 'One world, one table', body: '193 Member States work together on peace and security, human rights, development and climate — from UN Headquarters in New York.' },
];

const UN_FACTS = [
    { value: '1945', label: 'Founded', icon: CalendarDays },
    { value: '51', label: 'Founding members', icon: Users },
    { value: '193', label: 'Member States', icon: Globe },
    { value: '6', label: 'Principal organs', icon: Landmark },
];

/** Shows the UN story photo if one has been added; otherwise a branded placeholder. */
function UnStoryImage() {
    const ref = useRef<HTMLImageElement>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        // Catches a missing file even if the error fired before React hydrated.
        const img = ref.current;
        if (img && img.complete && img.naturalWidth === 0) {
            const frame = requestAnimationFrame(() => setFailed(true));
            return () => cancelAnimationFrame(frame);
        }
    }, []);
    if (failed) {
        return (
            <div className="site-placeholder site-un__placeholder" aria-hidden="true">
                <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" />
            </div>
        );
    }
    return <img ref={ref} src={UN_STORY_IMAGE} alt="The United Nations General Assembly" onError={() => setFailed(true)} />;
}

function UnStory() {
    const [listRef, listVisible] = useInView<HTMLOListElement>();
    const [factsRef, factsVisible] = useInView<HTMLDivElement>();
    return (
        <section className="site-section site-un">
            <div className="site-glow" style={{ top: 40, left: -240 }} />
            <div className="site-shell">
                <div className="site-split site-un__intro">
                    <Reveal className="site-photo site-arch site-un__media">
                        <UnStoryImage />
                        <div className="site-un__badge">
                            <img src="/assets/un-emblem.png" alt="United Nations emblem" />
                        </div>
                    </Reveal>
                    <Reveal delay={120}>
                        <span className="site-eyebrow">The Story of the United Nations</span>
                        <h2 className="site-h2" style={{ marginTop: 14 }}>
                            Born from war, built for <span className="site-accent">peace</span>
                        </h2>
                        <p className="site-lead" style={{ marginTop: 20 }}>
                            In 1945, after the Second World War, the nations of the world came together with one promise
                            written into the opening line of the UN Charter: “to save succeeding generations from the scourge of war.”
                        </p>
                        <p className="site-lead" style={{ marginTop: 14 }}>
                            Eight decades later, the United Nations is where countries negotiate, compromise and act together.
                            At MYIMUN, you step into those same seats — and learn how diplomacy really works.
                        </p>
                        <div ref={factsRef} className="site-un__facts site-stagger" data-visible={factsVisible}>
                            {UN_FACTS.map((f, i) => (
                                <div key={f.label} className="site-un__fact" style={stagger(i)}>
                                    <f.icon size={22} aria-hidden="true" />
                                    <b>{f.value === '1945' ? f.value : <CountUp value={f.value} />}</b>
                                    <span>{f.label}</span>
                                </div>
                            ))}
                        </div>
                    </Reveal>
                </div>

                <ol ref={listRef} className="site-un__timeline site-stagger" data-visible={listVisible}>
                    {UN_MILESTONES.map((m, i) => (
                        <li key={m.year} className={`site-un__step${m.year === '1956' ? ' site-un__step--morocco' : ''}${m.year === 'Today' ? ' site-un__step--now' : ''}`} style={stagger(i)}>
                            <span className="site-un__node" aria-hidden="true" />
                            <div className="site-un__card">
                                <span className="site-un__icon" aria-hidden="true"><m.icon size={20} /></span>
                                <span className="site-un__year">{m.year}</span>
                                <h3>{m.title}</h3>
                                <p>{m.body}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

/* ════ GET STARTED TODAY ════ */
function GetStarted() {
    const { landingPage, isPublicLoading, conferenceSettings } = useConference();
    const g = landingPage.getStarted;
    const whatsappPhone = conferenceSettings.whatsappSupportPhone;
    const waLink = whatsappHref(whatsappPhone, 'Hello MYIMUN Secretariat, I would like more information about registration.');
    return (
        <section className="site-section site-section--tint" style={{ paddingTop: 72 }}>
            <Reveal className="site-shell">
                <div className="site-cta">
                    <div className="site-cta__media">
                        <AdminImage src={g.image} fallback={IMG.getStarted} loading={isPublicLoading} alt="MYIMUN delegates with country flags" />
                    </div>
                    <div className="site-cta__body">
                        <img className="site-cta__emblem" src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" aria-hidden="true" />
                        <span className="site-eyebrow">{g.tag}</span>
                        <h2 className="site-h2">{g.heading}</h2>
                        <div className="site-cta__actions">
                            <button type="button" className="site-btn site-btn--primary" onClick={triggerRegister}>
                                {g.cta} <ArrowRight size={18} />
                            </button>
                            {conferenceSettings.whatsappSupportEnabled && phoneDigits(whatsappPhone) && (
                                <a className="site-cta__contact" href={waLink} target="_blank" rel="noopener noreferrer">
                                    <span>{g.contactLabel}</span>
                                    <span>{whatsappPhone}</span>
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </Reveal>
        </section>
    );
}

/* ════ GALLERY (bento grid + full-screen viewer) ════ */
const GALLERY_TITLE = 'Where It All Began';
/** One large feature photo + a 2×2 block; a bottom row of four once there are 9+ photos.
    When there are more photos than tiles, one tile at a time cross-fades to an unseen photo. */
function GallerySection() {
    const { landingPage, events, isPublicLoading } = useConference();
    const g = landingPage.gallery;
    const w = landingPage.whoWeAre;
    const images = (g.images && g.images.length > 0) ? g.images : (isPublicLoading ? [] : DEFAULT_GALLERY);
    const N = images.length;
    const slots = N >= 9 ? 9 : Math.min(N, 5);
    const [swapped, setSwapped] = useState<Record<number, number>>({});
    const [viewer, setViewer] = useState<number | null>(null);
    const [paused, setPaused] = useState(false);
    const tick = useRef(0);
    const [ref, visible] = useInView<HTMLDivElement>();

    const imageFor = (slot: number) => (swapped[slot] ?? slot) % Math.max(N, 1);

    // Rotate photos through the tiles (only when there are spare photos, and not for reduced motion).
    useEffect(() => {
        if (!visible || paused || viewer !== null || N <= slots) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const id = setInterval(() => {
            setSwapped(current => {
                const slot = tick.current++ % slots;
                const onScreen = new Set(Array.from({ length: slots }, (_, s) => (current[s] ?? s) % N));
                let next = ((current[slot] ?? slot) + 1) % N;
                for (let tries = 0; tries < N && onScreen.has(next); tries++) next = (next + 1) % N;
                return { ...current, [slot]: next };
            });
        }, 3200);
        return () => clearInterval(id);
    }, [visible, paused, viewer, N, slots]);

    const event = events.find(e => e.published) ?? events[0];
    const pill = event ? [[event.city, event.country].filter(Boolean).join(', '), event.edition].filter(Boolean).join(' · ') : '';

    const tile = (slot: number, variant: 'feature' | 'small' | 'bottom') => {
        const index = imageFor(slot);
        return (
            <button key={slot} type="button"
                className={`site-bento__tile site-bento__tile--${variant}`}
                style={stagger(slot)}
                onClick={() => setViewer(index)}
                aria-label={`Open photo ${index + 1} of ${N}`}>
                {/* keyed by image so a swapped photo fades in */}
                <img key={index} src={images[index]} alt="" loading="lazy" decoding="async" />
                {variant === 'feature' && (
                    <span className="site-bento__overlay">
                        <span className="site-bento__pill">
                            <img src="/assets/MYIMUN-EMBLEM-BLUE.png" alt="" />
                            {pill || 'MYIMUN'}
                        </span>
                        <span className="site-bento__title">
                            <span className="site-accent">{w.headingAccent}</span> {w.heading}
                        </span>
                    </span>
                )}
            </button>
        );
    };

    return (
        <section className="site-section site-section--dark site-dark site-zellige site-gallery" style={{ paddingBottom: 150 }}>
                <Reveal className="site-shell site-head site-head--center">
                    {g.eyebrow && <span className="site-eyebrow">{g.eyebrow}</span>}
                    <h2 className="site-h2">{accentLastWord(GALLERY_TITLE)}</h2>
                    <span className="site-ornament" aria-hidden="true"><i /></span>
                </Reveal>

            <div className="site-shell">
                {N === 0 ? (
                    <div className="site-bento__empty"><Placeholder style={{ height: 420, borderRadius: 24 }} /></div>
                ) : (
                    <div ref={ref} className="site-bento site-stagger" data-visible={visible}
                        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
                        <div className="site-bento__top">
                            {tile(0, 'feature')}
                            {Array.from({ length: Math.max(0, Math.min(slots, 5) - 1) }, (_, i) => tile(i + 1, 'small'))}
                        </div>
                        {slots === 9 && (
                            <div className="site-bento__bottom">
                                {[5, 6, 7, 8].map(s => tile(s, 'bottom'))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {viewer !== null && N > 0 && (
                <GalleryViewer images={images} index={viewer} onIndex={setViewer} onClose={() => setViewer(null)} />
            )}
            <Wave tint />
        </section>
    );
}

/** Full-screen photo viewer: arrows, keyboard (← → Esc) and swipe. */
function GalleryViewer({ images, index, onIndex, onClose }: {
    images: string[]; index: number; onIndex: (i: number) => void; onClose: () => void;
}) {
    const N = images.length;
    const go = (dir: number) => onIndex((index + dir + N) % N);
    const touchX = useRef<number | null>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight') onIndex((index + 1) % N);
            if (e.key === 'ArrowLeft') onIndex((index - 1 + N) % N);
        };
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
    }, [index, N, onClose, onIndex]);

    return (
        <div className="site-viewer" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={onClose}
            onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={e => {
                const start = touchX.current; touchX.current = null;
                if (start === null) return;
                const dx = e.changedTouches[0].clientX - start;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            }}>
            <img key={index} className="site-viewer__img" src={images[index]} alt={`Photo ${index + 1} of ${N}`} onClick={e => e.stopPropagation()} />
            <button type="button" className="site-viewer__close" onClick={onClose} aria-label="Close"><Plus size={22} style={{ transform: 'rotate(45deg)' }} /></button>
            {N > 1 && (
                <>
                    <button type="button" className="site-viewer__nav site-viewer__nav--prev" onClick={e => { e.stopPropagation(); go(-1); }} aria-label="Previous photo"><ArrowLeft size={20} /></button>
                    <button type="button" className="site-viewer__nav site-viewer__nav--next" onClick={e => { e.stopPropagation(); go(1); }} aria-label="Next photo"><ArrowRight size={20} /></button>
                </>
            )}
            <span className="site-viewer__count">{String(index + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}</span>
        </div>
    );
}

/* ════ FAQ ════ */
function FAQItem({ question, answer, style }: { question: string; answer: string; style?: React.CSSProperties }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="site-faq__item" data-open={open} style={style}>
            <button type="button" className="site-faq__q" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                {question}
                <span className="site-faq__icon"><Plus size={18} /></span>
            </button>
            {/* Always rendered so the height can animate; hidden from assistive tech while closed. */}
            <div className="site-faq__panel" aria-hidden={!open} inert={!open}>
                <div><p className="site-faq__a">{answer}</p></div>
            </div>
        </div>
    );
}

function FAQColumn({ items, offset }: { items: { question: string; answer: string }[]; offset: number }) {
    const [ref, visible] = useInView<HTMLDivElement>();
    return (
        <div ref={ref} className="site-faq__col site-stagger" data-visible={visible}>
            {items.map((it, i) => <FAQItem key={i} question={it.question} answer={it.answer} style={stagger(i + offset)} />)}
        </div>
    );
}

function FAQ() {
    const { landingPage } = useConference();
    const f = landingPage.faq;
    const mid = Math.ceil(f.items.length / 2);
    const columns = [f.items.slice(0, mid), f.items.slice(mid)];
    return (
        <section className="site-section site-section--tint site-zellige site-zellige--light">
            <div className="site-glow" style={{ bottom: -200, left: -220 }} />
            <div className="site-shell">
                <Reveal className="site-head site-head--center">
                    <span className="site-eyebrow">FAQ</span>
                    <h2 className="site-h2">{accentLastWord(titleCase(f.tag))}</h2>
                    <span className="site-ornament" aria-hidden="true"><i /></span>
                </Reveal>
                <div className="site-faq">
                    {columns.map((items, c) => <FAQColumn key={c} items={items} offset={c} />)}
                </div>
            </div>
        </section>
    );
}

/* ════ GLOBAL — Scroll to top ════ */
function ScrollToTop() {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const onScroll = () => setVisible(window.scrollY > 400);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    if (!visible) return null;
    return (
        <button type="button" className="site-top-btn" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Scroll to top">
            <ChevronUp size={20} />
        </button>
    );
}
