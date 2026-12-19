'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, useRef, useMemo, useCallback } from 'react';
import { useAuth } from '@/auth/AuthContext';

/* ── Types ── */
export interface Committee {
    id: number;
    name: string;
    abbr: string;
    delegates: number;
    topics: number;
    director: string;
    topicList: string[];
    logoUrl?: string;
    visible: boolean;
    applicationState: 'open' | 'closed' | 'comingSoon';
    approvedDelegates?: number;
}

export interface PositionPaper {
    id: number;
    delegateId: string;
    delegateName: string;
    committee: string;
    country: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    submittedAt: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
}

export interface OpeningSpeech {
    id: number;
    delegateId: string;
    delegateName: string;
    committee: string;
    country: string;
    speech: string;
    submittedAt: string;
}

export interface CommitteeApplication {
    id: number;
    delegateId: string;
    delegateName: string;
    country: string;
    committeeAbbr: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    appliedAt: string;
    whyThisCommittee: string;
    preferredCountry: string;
    whyShouldWePickYou: string;
    assignedCountry?: string;
}

export interface EventAgendaItem {
    id: number; time: string; title: string; description: string; location: string;
    type: 'plenary' | 'committee' | 'break' | 'ceremony' | 'social' | 'other';
}
export interface EventDay { id: number; label: string; date: string; items: EventAgendaItem[]; }
export interface EventHotel {
    name: string; address: string; stars: number; phone: string; website: string;
    imageUrl: string; description: string; checkIn: string; checkOut: string;
    pricePerNight: string; bookingNote: string;
}
export interface ConferenceEvent {
    id: number; title: string; subtitle: string; edition: string;
    startDate: string; endDate: string; venue: string; address: string;
    city: string; country: string; description: string; guidelines: string[];
    bannerUrl: string; guideImageUrl: string; galleryUrls: string[];
    hotel: EventHotel | null; agenda: EventDay[];
    published: boolean; registrationDeadline: string; capacity: number; createdAt: string;
    certEditionNumber?: number;
    certDateDisplay?: string;
    certLocation?: string;
    certSignatory?: string;
    certDirector?: string;
    letterEditionYear?: string;
}

export interface ScheduleEvent {
    id: number;
    day: string;
    date: string;
    time: string;
    title: string;
    location: string;
    type: string;
    description: string;
}

/** Window event fired when the staff email inbox changed (new mail, or read state). */
export const EMAIL_UPDATED_EVENT = 'myimun:email-updated';

export interface ChatMessage {
    id: number;
    text: string;
    sender: 'delegate' | 'admin';
    senderId: string | null;
    senderName: string;
    time: string;
}

export interface ChatMember {
    delegateId: string;
    name: string;
    email: string;
    country: string;
}

export interface Conversation {
    id: number;
    type: 'direct' | 'group';
    /** Group chat name (empty for direct chats). */
    title: string;
    members: ChatMember[];
    delegateId: string;
    delegateName: string;
    delegateEmail: string;
    delegateCountry: string;
    subject: string;
    category: string;
    createdAt: string;
    lastMessageAt: string;
    /** lastMessageAt as epoch ms, for sorting chats by recent activity. */
    lastActivity: number;
    messages: ChatMessage[];
    adminUnread: number;
    delegateUnread: number;
}

/// Notification center entry — `audience: 'staff'` rows are shared across every
/// admin/secretary/manager account; `audience: 'delegate'` rows are private to one delegate.
export interface AppNotification {
    id: number;
    audience: 'staff' | 'delegate';
    recipientId: string | null;
    type: string;
    title: string;
    message: string;
    link: string | null;
    read: boolean;
    createdAt: string;
}

export interface PasswordResetRequest {
    id: number;
    email: string;
    phone: string;
    userId: string | null;
    delegateName: string | null;
    status: 'pending' | 'resolved' | 'dismissed';
    createdAt: string;
    resolvedAt: string | null;
}

export interface Announcement {
    id: number;
    message: string;
    audience: 'all' | 'paid' | 'unpaid';
    level: 'info' | 'urgent';
    createdAt: string;
}

export interface Registration {
    id: number;
    delegateId: string;
    // Personal info
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    age: number;
    parentApproval: boolean;
    heardFrom: string;
    // Experience
    firstTimeMun: boolean;       // first time participating in any MUN?
    attendedMyimunBefore: boolean; // participated in MYIMUN before?
    motivation: string;          // self-introduction & why they want to participate
    // ID document (passport / ID card for hotel reservation) — file lives in IndexedDB
    idDocName?: string;
    idDocSize?: number;
    idDocType?: string;
    idDocKey?: string;           // IndexedDB key to fetch the raw file
    // Participation type
    type: 'Individual' | 'Group';
    groupName?: string;
    groupSize?: number;
    institution?: string;
    packageId?: number;
    packageName?: string;
    // Status
    status: 'Pending' | 'Accepted' | 'Declined';
    declineReason?: string;
    submittedAt: string;
    // Payment
    paymentStatus: 'Unpaid' | 'Paid';
    // The delegate's account status (staff-only visibility) — 'inactive' means suspended platform-wide.
    accountStatus: 'active' | 'inactive';
}

export interface PaymentSubmission {
    id: number;
    delegateId: string;
    senderName: string;       // who actually paid (may be a parent)
    participantName: string;  // the delegate the payment is for
    amount: number;
    method: string;           // Bank Transfer, Credit Card, PayPal, Cash, Other
    bankId?: string;
    bankName?: string;
    packageId?: number;
    packageName?: string;
    // Receipt file lives in IndexedDB
    receiptName: string;
    receiptSize: number;
    receiptType: string;
    receiptKey: string;
    status: 'Pending' | 'Approved' | 'Declined';
    visibleToStaff: boolean;
    declineReason?: string;
    submittedAt: string;
}

export type RefundStatus = 'Pending' | 'Approved' | 'Declined' | 'Refunded';

export interface RefundRequest {
    id: number;
    delegateId: string;
    delegateName: string;
    paymentId: number | null;
    amount: number;
    packageName: string | null;
    reason: string;
    status: RefundStatus;
    declineReason: string | null;
    scheduledDate: string | null; // YYYY-MM-DD
    reviewedBy: string | null;
    reviewedAt: string | null;
    refundedAt: string | null;
    createdAt: string;
}

export type RefundReviewAction =
    | { action: 'approve'; scheduledDate?: string }
    | { action: 'decline'; declineReason: string }
    | { action: 'schedule'; scheduledDate: string }
    | { action: 'markRefunded' };

export interface BankAccount {
    id: string;
    bankName: string;
    accountName: string;
    accountNumber: string;
    iban: string;
    swift: string;
    logoKey?: string;
}

export interface PaymentSettings {
    fee: number;
    currency: string;        // e.g. "USD", "$"
    bankName: string;
    accountName: string;
    accountNumber: string;
    iban: string;
    swift: string;
    paypalEmail: string;
    instructions: string;    // free-text additional notes / other methods
    banks: BankAccount[];
}

export function resolvePaymentSettings(saved: Partial<PaymentSettings> | null | undefined): PaymentSettings {
    const legacyBank = saved?.bankName?.trim() || saved?.accountName?.trim() || saved?.accountNumber?.trim() || saved?.iban?.trim() || saved?.swift?.trim()
        ? [{
            id: 'legacy-bank', bankName: saved?.bankName ?? '', accountName: saved?.accountName ?? '',
            accountNumber: saved?.accountNumber ?? '', iban: saved?.iban ?? '', swift: saved?.swift ?? '',
        }]
        : [];
    const banks = Array.isArray(saved?.banks) ? saved.banks : legacyBank;
    const primary = banks[0];
    return {
        fee: 0, currency: 'USD', paypalEmail: '', instructions: '', ...saved, banks,
        bankName: primary?.bankName ?? saved?.bankName ?? '', accountName: primary?.accountName ?? saved?.accountName ?? '',
        accountNumber: primary?.accountNumber ?? saved?.accountNumber ?? '', iban: primary?.iban ?? saved?.iban ?? '', swift: primary?.swift ?? saved?.swift ?? '',
    };
}

export interface ConferenceSettings {
    registrationOpen: boolean;
    allowPaperUploads: boolean;
    publicSchedule: boolean;
    maintenanceMode: boolean;
    secretaryAccess: boolean;
    managerAccess: boolean;
    whatsappSupportEnabled: boolean;
    whatsappSupportPhone: string;
    /** Public website maintenance (see src/lib/siteMaintenance.ts). */
    siteMaintenance: boolean;
    siteMaintenanceUntil: string;
    siteMaintenanceMessage: string;
}

export interface ConferencePackage {
    id: number;
    name: string;
    price: number;
    currency: string;
    description: string;
    features: string[];
    emoji: string;
    logoUrl?: string;
    badge: string;
    hidden: boolean;
    color: string;
}

/* ── Landing page types ── */
export interface LandingHero {
    badge: string; headline: string; headlineAccent: string;
    subheadline: string; ctaPrimary: string; ctaSecondary: string;
    videoUrl: string; imageUrl: string;
    backgroundImages: string[]; // slideshow — cycles behind the hero when no video is set
    socialProofText: string; socialProofSub: string;
}
export interface LandingStat { value: number; suffix: string; label: string; }
export interface LandingAbout {
    eyebrow: string; title: string; titleAccent: string;
    body1: string; body2: string; tags: string[]; photo: string;
    testimonialName: string; testimonialRole: string;
}
export interface LandingConference {
    badge: string; eyebrow: string; title: string; body: string;
    date: string; location: string; delegates: string;
    checklist: string[]; ctaLabel: string; photo: string;
}
export interface LandingGallery { eyebrow: string; title: string; images: string[]; }
export interface LandingCommitteePhoto { committeeId: number; photo: string; }
export interface LandingTestimonial { name: string; role: string; quote: string; initials: string; }
export interface LandingCta { headline: string; subtext: string; ctaPrimary: string; ctaSecondary: string; }

/* ── New landing sections (the live redesigned landing page) ── */
export interface LandingTicker { text: string; }
export interface LandingWhoWeAre {
    tag: string; headingAccent: string; heading: string;
    stat1Prefix: string; stat1Value: string; stat1Label: string;
    stat2Prefix: string; stat2Value: string; stat2Label: string;
    body: string; cta: string; image: string;
}
export interface LandingPartner { name: string; image: string; }
export interface LandingPartners { heading: string; logos: LandingPartner[]; }
export interface LandingAnnouncement {
    tag: string; heading: string; subheading: string;
    paragraphs: string[]; bullets: string[]; cta: string; image: string;
}
export interface LandingGetStarted {
    tag: string; heading: string; cta: string; contactLabel: string; phone: string; image: string;
}
export interface LandingFaqItem { question: string; answer: string; }
export interface LandingFaq { tag: string; items: LandingFaqItem[]; }

export interface LandingFooterData {
    tagline: string; email: string; location: string;
    phone: string; whatsappPhone: string; hours: string; copyright: string;
    facebookUrl: string; youtubeUrl: string; instagramUrl: string;
}
export interface LandingPageData {
    hero: LandingHero;
    ticker: LandingTicker;
    whoWeAre: LandingWhoWeAre;
    partners: LandingPartners;
    announcement: LandingAnnouncement;
    getStarted: LandingGetStarted;
    faq: LandingFaq;
    // legacy sections (kept for the certificate date fallback + backwards compat)
    stats: [LandingStat, LandingStat, LandingStat, LandingStat];
    about: LandingAbout;
    conference: LandingConference;
    gallery: LandingGallery;
    committeePhotos: LandingCommitteePhoto[];
    testimonials: [LandingTestimonial, LandingTestimonial, LandingTestimonial];
    cta: LandingCta;
    footerData: LandingFooterData;
}

export const DEFAULT_LANDING: LandingPageData = {
    hero: {
        badge: 'Registration Open 2025',
        headline: 'Model United Nations',
        headlineAccent: 'MYIMUN',
        subheadline: 'MYIMUN is an international platform where youth simulate UN debates, represent countries, and develop diplomacy and leadership skills. Based in Morocco.',
        ctaPrimary: 'Register Now', ctaSecondary: 'Log In',
        videoUrl: '', imageUrl: '',
        backgroundImages: ['/assets/site/hero-1.jpg', '/assets/site/hero-2.jpg', '/assets/site/hero-3.jpg', '/assets/site/hero-4.jpg'],
        socialProofText: '500+ Delegates', socialProofSub: 'from 50+ countries',
    },
    ticker: { text: "Registration is Closed. We'll be back soon." },
    whoWeAre: {
        tag: 'WHO WE ARE',
        headingAccent: 'MYIMUN:',
        heading: 'high-level debate, cultural exchange, and leadership growth.',
        stat1Prefix: '6th', stat1Value: 'Editions', stat1Label: 'And More',
        stat2Prefix: '', stat2Value: '+436', stat2Label: 'Participants',
        body: "Be part of Morocco's leading Model United Nations experience. Debate global issues, build leadership skills, and connect with passionate youth from across the world.",
        cta: 'Register Now', image: '/assets/site/who-we-are.jpg',
    },
    partners: {
        heading: 'In Strategic Partnership With',
        logos: [
            { name: 'AL AKHAWAYN UNIVERSITY', image: '/assets/partners/al-akhawayn.png' },
            { name: 'ENCG CASABLANCA', image: '/assets/partners/encg-casablanca.png' },
            { name: 'MUN ENCG', image: '/assets/partners/mun-encg.png' },
            { name: 'AUI MUN', image: '/assets/partners/aui-mun.png' },
        ],
    },
    announcement: {
        tag: "REGISTRATION IS CLOSED. WE'LL BE BACK SOON.",
        heading: 'MYIMUN Marrakech 2025 — Official Event Announcement',
        subheading: 'About the Conference',
        paragraphs: [
            'We are thrilled to announce the next edition of the **Moroccan Youth International Model UN** will take place in the vibrant city of **Marrakech October 2025**!',
            'Join passionate youth leaders, aspiring diplomats, and changemakers from around the world for four days of intense debate, cultural exchange, and unforgettable experiences.',
            "Whether you're a seasoned MUN participant or attending for the first time — MYIMUN is the place to challenge yourself, speak up, and shape tomorrow's global dialogue.",
        ],
        bullets: [
            'Opening & Closing Ceremonies',
            'Gala Night & Cultural Exchange',
            'Public Speaking & Diplomacy Workshops',
            'Guided Cultural Tour of Marrakech',
            'International Committees',
            'Diplomatic Dinner',
        ],
        cta: 'Register Now', image: '/assets/site/announcement.jpg',
    },
    getStarted: {
        tag: 'GET STARTED TODAY',
        heading: 'Join us in Marrakech where youth lead, voices matter, and the world listens.',
        cta: 'Register Now', contactLabel: 'Message us:', phone: '+212 681 537 480', image: '/assets/site/get-started.jpg',
    },
    faq: {
        tag: 'FREQUENTLY ASKED QUESTIONS',
        items: [
            { question: 'What Is MYIMUN?', answer: 'MYIMUN is the Moroccan Youth International Model UN — a youth conference where participants simulate UN committees, debate global issues, and develop diplomacy and leadership skills.' },
            { question: 'What Is Included In The Participation Fee?', answer: 'The fee includes access to all committee sessions, conference materials, networking events, and select meals during the conference days.' },
            { question: 'Who Can Participate In MYIMUN?', answer: 'Students and young people passionate about international affairs, public speaking, and diplomacy are welcome, regardless of prior MUN experience.' },
            { question: 'Can I Attend If I Live In Another City Or Country?', answer: 'Absolutely — MYIMUN welcomes delegates from across Morocco and around the world. Accommodation options are available for travelling participants.' },
            { question: 'How Can I Participate?', answer: 'Register through our online platform, complete your application, and once accepted, secure your spot by completing the participation fee.' },
            { question: 'Do I Need Previous Experience To Participate?', answer: 'No prior experience is required. We provide workshops and study materials to help first-time delegates feel confident and prepared.' },
            { question: 'Why Do Participants Need To Pay A Fee?', answer: 'The fee covers conference logistics, materials, venue, meals, and the activities that make the MYIMUN experience possible.' },
            { question: 'Can I Cancel My Registration?', answer: 'Cancellation policies are outlined during registration. Please contact our team directly for any cancellation or refund requests.' },
            { question: 'How Do I Prepare For MYIMUN?', answer: 'Once assigned a committee and country, research your topics, prepare a position paper, and review the provided study guides ahead of the conference.' },
            { question: 'Will I Receive A Certificate?', answer: 'Yes — all participants receive an official certificate of participation, and outstanding delegates are recognized with awards.' },
        ],
    },
    stats: [
        { value: 500, suffix: '+', label: 'Delegates' },
        { value: 50,  suffix: '+', label: 'Countries'  },
        { value: 12,  suffix: '',  label: 'Committees' },
        { value: 10,  suffix: '',  label: 'Awards'     },
    ],
    about: {
        eyebrow: 'About MYIMUN', title: 'What is', titleAccent: 'Model United Nations?',
        body1: 'Model United Nations (MUN) is an educational simulation where students learn about diplomacy, international relations, and the United Nations. Participants represent countries and work together to solve real-world problems.',
        body2: 'MYIMUN 2025 brings together the brightest young minds from across the globe in a premium conference experience designed to challenge, inspire, and connect.',
        tags: ['Global Issues', 'Public Speaking', 'Diplomacy', 'Leadership'],
        photo: '', testimonialName: 'Aminata Diop', testimonialRole: 'Best Delegate 2024 · Senegal',
    },
    conference: {
        badge: '⚡ Limited Spots Available', eyebrow: 'MYIMUN 2025 — Casablanca',
        title: 'Official Conference Announcement',
        body: 'MYIMUN 2025 is set to be our most ambitious edition yet — bringing together delegates from over 50 countries for four days of intensive debate, cultural exchange, and unforgettable experiences in the heart of Morocco.',
        date: 'September 15–18, 2025', location: 'Casablanca, Morocco', delegates: '500+ Delegates',
        checklist: ['Opening & Closing Ceremonies', 'Public Speaking Workshops', 'Live Hague Simulation', 'Cultural Exchange Evening', 'Diplomatic Dinners', 'Guided Tour of the Medina'],
        ctaLabel: 'Register Now', photo: '',
    },
    gallery: { eyebrow: 'Gallery', title: 'Moments from MYIMUN', images: ['/assets/site/gallery-1.jpg', '/assets/site/gallery-2.jpg', '/assets/site/gallery-3.jpg', '/assets/site/gallery-4.jpg', '/assets/site/gallery-5.jpg', '/assets/site/gallery-6.jpg', '/assets/site/gallery-7.jpg'] },
    committeePhotos: [],
    testimonials: [
        { name: 'Sarah Johnson',  role: 'Delegate 2024 · UK',      quote: 'The most immersive MUN experience I have ever had. World-class organization and incredible debates that challenged me every step of the way.', initials: 'SJ' },
        { name: 'David Khoury',   role: 'Delegate 2024 · Lebanon', quote: 'Incredible debates, amazing social events, and a team that genuinely cares about every delegate. I made connections for life at MYIMUN.', initials: 'DK' },
        { name: 'Maria González', role: 'Chair 2024 · Spain',      quote: 'As a chair, I was blown away by the delegate quality and seamless logistics. MYIMUN sets the bar for what MUN should be.', initials: 'MG' },
    ],
    cta: {
        headline: 'Ready to Lead?',
        subtext: 'Secure your spot at MYIMUN 2025 — the most anticipated conference of the year. Limited places available.',
        ctaPrimary: 'Register Now', ctaSecondary: 'Learn More',
    },
    footerData: {
        tagline: 'Moroccan Youth International Model UN — shaping the next generation of global leaders.',
        email: 'info@myimun.org', location: 'Casablanca, Morocco',
        phone: '+212 681 537 480', whatsappPhone: '+212 681 537 480', hours: 'Monday to Friday: 9 am – 6 pm',
        copyright: '© 2025 MYIMUN  |  All Rights Reserved',
        facebookUrl: '', youtubeUrl: '', instagramUrl: '',
    },
};

/**
 * Browsers that saved landing-page state before the hero redesign have a `hero`
 * object with no `backgroundImages` field — that's the version marker. Treat
 * that as stale and adopt the fresh hero defaults instead of merging onto it,
 * so the new copy/layout actually shows up without the admin re-typing everything.
 * Any other saved landing-page section (about, gallery, etc.) is left untouched.
 */
function resolveLandingPage(saved: Partial<LandingPageData> | undefined): LandingPageData {
    if (!saved) return DEFAULT_LANDING;
    const heroIsStale = !saved.hero || !Array.isArray(saved.hero.backgroundImages);
    return {
        ...DEFAULT_LANDING,
        ...saved,
        hero:         heroIsStale ? DEFAULT_LANDING.hero : { ...DEFAULT_LANDING.hero, ...saved.hero },
        // New redesigned sections — merge each onto defaults so older saved state gains them.
        ticker:       { ...DEFAULT_LANDING.ticker,       ...saved.ticker },
        whoWeAre:     { ...DEFAULT_LANDING.whoWeAre,     ...saved.whoWeAre },
        partners:     {
            ...DEFAULT_LANDING.partners, ...saved.partners,
            ...(saved.partners?.logos?.some(l => l.name?.trim() || l.image) ? {} : { logos: DEFAULT_LANDING.partners.logos }),
        },
        announcement: { ...DEFAULT_LANDING.announcement, ...saved.announcement },
        getStarted:   { ...DEFAULT_LANDING.getStarted,   ...saved.getStarted },
        faq:          { ...DEFAULT_LANDING.faq,          ...saved.faq },
        footerData:   { ...DEFAULT_LANDING.footerData,   ...saved.footerData },
    };
}

/* Legacy fixtures below are retained only for source-history compatibility. They are not used by production initialization. */
/* Removed demo event, settings, and pricing fixtures. */
/*
const SEED_EVENTS: ConferenceEvent[] = [{
    id: 1, title: 'MYIMUN 2026', subtitle: 'Model United Nations Conference', edition: '12th Annual Edition',
    startDate: '2026-09-15', endDate: '2026-09-18',
    venue: 'Royal Hotel Conference Center', address: '12 Boulevard Mohammed V', city: 'Casablanca', country: 'Morocco',
    description: 'MYIMUN 2026 is the 12th annual edition of our prestigious Model United Nations conference. Bringing together over 300 delegates from across the globe to engage in high-level diplomatic simulations, debate pressing international issues, and forge lifelong connections.\n\nThis year\'s theme focuses on "Global Resilience: Building a Sustainable Future Together." Delegates will explore the most critical challenges facing our world — from climate action and economic inequality to cybersecurity and public health — and draft concrete resolutions to address them.',
    guidelines: [
        'All delegates must carry their official delegate badge at all times during the conference.',
        'Formal Western business attire or national formal dress is required for all committee sessions and ceremonies.',
        'Mobile phones must be set to silent mode during all committee sessions and formal events.',
        'Delegates are expected to maintain decorum and respect all persons at all times.',
        'All position papers must be submitted no later than two weeks before the conference starts.',
        'Delegates must attend all scheduled sessions — three or more unexcused absences may result in disqualification from awards.',
        'Photography and video recording are not permitted during formal voting procedures.',
        'All conference materials and resources remain the intellectual property of MYIMUN.',
        'Delegate accommodation bookings must be made through the official hotel partner using the provided promo code.',
        'Any violations of the code of conduct will result in immediate disqualification.',
    ],
    bannerUrl: '', galleryUrls: [],
    hotel: {
        name: 'Royal Atlantic Hotel', address: '14 Avenue des FAR, Casablanca 20000', stars: 5,
        phone: '+212 522 000 000', website: 'www.royalatlantic.ma', imageUrl: '',
        description: 'Our official conference hotel offers luxurious 5-star accommodation steps away from the main venue. Delegates enjoy exclusive conference rates, complimentary buffet breakfast, high-speed Wi-Fi, and full access to hotel amenities including rooftop pool, state-of-the-art fitness center, and wellness spa.',
        checkIn: '14:00', checkOut: '12:00', pricePerNight: '$120 / night',
        bookingNote: 'Use code MYIMUN2026 when booking online or by phone to receive the exclusive delegate rate. Rooms are limited — we strongly advise booking early to secure your preferred room type.',
    },
    agenda: [
        { id: 1, label: 'Day 1', date: '2026-09-15', items: [
            { id: 1, time: '09:00', title: 'Delegate Registration & Welcome', description: 'Pick up your badge, welcome pack, and connect with fellow delegates.', location: 'Main Lobby', type: 'ceremony' },
            { id: 2, time: '11:00', title: 'Opening Ceremony', description: 'Official opening with keynote speeches from the Secretary-General and distinguished guests.', location: 'Grand Ballroom', type: 'ceremony' },
            { id: 3, time: '13:00', title: 'Lunch Break', description: 'Buffet lunch provided for all registered delegates.', location: 'Hotel Restaurant', type: 'break' },
            { id: 4, time: '14:30', title: 'First Committee Session', description: 'Delegates deliver opening speeches and introduce their national positions on agenda items.', location: 'Committee Rooms', type: 'committee' },
            { id: 5, time: '18:00', title: 'Welcome Networking Reception', description: 'Meet delegates and secretariat staff over light refreshments on the rooftop.', location: 'Rooftop Terrace', type: 'social' },
        ]},
        { id: 2, label: 'Day 2', date: '2026-09-16', items: [
            { id: 6, time: '09:00', title: 'Morning Committee Sessions', description: 'Moderated caucuses, formal debate, and amendment procedures.', location: 'Committee Rooms', type: 'committee' },
            { id: 7, time: '12:30', title: 'Lunch Break', description: '', location: 'Hotel Restaurant', type: 'break' },
            { id: 8, time: '14:00', title: 'Afternoon Committee Sessions', description: 'Unmoderated caucuses and collaborative working paper drafting.', location: 'Committee Rooms', type: 'committee' },
            { id: 9, time: '19:30', title: 'Delegate Gala Dinner', description: 'Black-tie formal dinner featuring live music and cultural performances.', location: 'Grand Ballroom', type: 'social' },
        ]},
        { id: 3, label: 'Day 3', date: '2026-09-17', items: [
            { id: 10, time: '09:00', title: 'Committee Sessions & Voting', description: 'Final debate rounds, amendments, and formal voting procedures on all resolutions.', location: 'Committee Rooms', type: 'committee' },
            { id: 11, time: '12:30', title: 'Lunch Break', description: '', location: 'Hotel Restaurant', type: 'break' },
            { id: 12, time: '14:00', title: 'City Cultural Tour', description: 'Guided tour of the Old Medina and Hassan II Mosque — one of the world\'s largest mosques.', location: 'City Center', type: 'social' },
            { id: 13, time: '18:00', title: 'Plenary Session', description: 'All delegates reconvene to review and formally adopt committee resolutions.', location: 'Grand Ballroom', type: 'plenary' },
        ]},
        { id: 4, label: 'Day 4', date: '2026-09-18', items: [
            { id: 14, time: '10:00', title: 'Closing Ceremony', description: 'Award presentations, Best Delegate recognition, and farewell addresses from the Secretariat.', location: 'Grand Ballroom', type: 'ceremony' },
            { id: 15, time: '12:00', title: 'Farewell Lunch', description: 'Final meal together before delegates depart.', location: 'Hotel Restaurant', type: 'break' },
            { id: 16, time: '14:00', title: 'Delegate Check-out & Departure', description: 'Hotel check-out and farewell.', location: 'Main Lobby', type: 'other' },
        ]},
    ],
    published: true, registrationDeadline: '2026-08-15', capacity: 300, createdAt: '2026-01-01',
    certEditionNumber: 8,
    certDateDisplay: 'September 15–18, 2026',
    certLocation: 'Marrakech',
    certSignatory: 'Mustapha Ait Mbark',
    letterEditionYear: '8th Annual Edition 2026',
}];

const SEED_CONFERENCE_SETTINGS: ConferenceSettings = {
    registrationOpen: true,
    allowPaperUploads: true,
    publicSchedule: true,
    maintenanceMode: false,
    secretaryAccess: true,
    managerAccess: true,
    whatsappSupportEnabled: true,
    whatsappSupportPhone: '+212 681 537 480',
    siteMaintenance: false,
    siteMaintenanceUntil: '',
    siteMaintenanceMessage: '',
};

const SEED_PAYMENT_SETTINGS: PaymentSettings = {
    fee: 150,
    currency: 'USD',
    bankName: 'MYIMUN Bank',
    accountName: 'MYIMUN Events Ltd.',
    accountNumber: '0001234567',
    iban: 'MA00 1234 5678 9012 3456',
    swift: 'MYIMMAMC',
    paypalEmail: 'payments@myimun.org',
    instructions: 'Please include your full name as the transfer reference. After paying, upload your receipt below for verification.',
    banks: [{ id: 'myimun-bank', bankName: 'MYIMUN Bank', accountName: 'MYIMUN Events Ltd.', accountNumber: '0001234567', iban: 'MA00 1234 5678 9012 3456', swift: 'MYIMMAMC' }],
};

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
*/

/* ── localStorage helpers ── */
const STORE_KEY = 'myimun_conference_v1';

interface StoredState {
    committees: Committee[];
    papers: PositionPaper[];
    applications: CommitteeApplication[];
    waitingCounts: Record<string, number>;
    scheduleEvents: ScheduleEvent[];
    conversations: Conversation[];
    registrations: Registration[];
    payments: PaymentSubmission[];
    paymentSettings: PaymentSettings;
    packages: ConferencePackage[];
    events: ConferenceEvent[];
    landingPage: LandingPageData;
    conferenceSettings: ConferenceSettings;
}

function readStorage(): StoredState | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(STORE_KEY);
        return raw ? (JSON.parse(raw) as StoredState) : null;
    } catch { return null; }
}

function stripBlobs(state: StoredState): StoredState {
    const lp = state.landingPage ?? DEFAULT_LANDING;
    return {
        ...state,
        papers: state.papers.map(p =>
            p.fileUrl.startsWith('data:') ? { ...p, fileUrl: '' } : p
        ),
        events: state.events.map(ev => ({
            ...ev,
            bannerUrl: ev.bannerUrl.startsWith('data:') ? '' : ev.bannerUrl,
            guideImageUrl: ev.guideImageUrl?.startsWith('data:') ? '' : (ev.guideImageUrl ?? ''),
            galleryUrls: ev.galleryUrls.filter(u => !u.startsWith('data:')),
            hotel: ev.hotel && ev.hotel.imageUrl.startsWith('data:')
                ? { ...ev.hotel, imageUrl: '' }
                : ev.hotel,
        })),
        landingPage: {
            ...lp,
            hero: { ...lp.hero, imageUrl: lp.hero.imageUrl.startsWith('data:') ? '' : lp.hero.imageUrl },
            about: { ...lp.about, photo: lp.about.photo.startsWith('data:') ? '' : lp.about.photo },
            conference: { ...lp.conference, photo: lp.conference.photo.startsWith('data:') ? '' : lp.conference.photo },
            gallery: { ...lp.gallery, images: lp.gallery.images.filter(u => !u.startsWith('data:')) },
            committeePhotos: lp.committeePhotos.map(cp =>
                cp.photo.startsWith('data:') ? { ...cp, photo: '' } : cp
            ),
        },
    };
}

function writeStorage(state: StoredState) {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
        // Quota exceeded — strip heavy base64 blobs (PDFs, event images) and retry
        // so critical small data (registrations, payments, applications) still persists.
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(stripBlobs(state)));
        } catch { /* give up */ }
    }
}

function initWaiting(committees: Committee[], existing: Record<string, number> = {}): Record<string, number> {
    const result = { ...existing };
    committees.forEach(c => {
        if (!(c.abbr in result)) result[c.abbr] = 0;
    });
    return result;
}

function nowStr() {
    return new Date().toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/* ── Context type ── */
interface ConferenceCtx {
    isPublicLoading: boolean;
    isUserDataLoading: boolean;

    committees: Committee[];
    addCommittee:    (c: Omit<Committee, 'id'>) => void;
    updateCommittee: (id: number, patch: Partial<Committee>) => void;
    deleteCommittee: (id: number) => void;

    papers: PositionPaper[];
    submitPaper:       (p: Omit<PositionPaper, 'id' | 'status' | 'submittedAt'>) => void;
    updatePaperStatus: (id: number, status: 'Approved' | 'Rejected') => void;
    getPapersForDelegate: (delegateId: string) => PositionPaper[];

    openingSpeeches: OpeningSpeech[];
    submitOpeningSpeech: (speech: string) => Promise<void>;

    applications: CommitteeApplication[];
    applyToCommittee:           (delegateId: string, delegateName: string, country: string, committeeAbbr: string, whyThisCommittee: string, preferredCountry: string, whyShouldWePickYou: string) => void;
    updateApplicationStatus:    (id: number, status: 'Approved' | 'Rejected') => void;
    withdrawApplication:        (id: number) => void;
    reassignApplication:        (id: number, newCommitteeAbbr: string) => void;
    assignCountryToDelegate:    (appId: number, country: string) => void;
    getApplicationForDelegate:   (delegateId: string) => CommitteeApplication | undefined;
    getApplicationsForCommittee: (abbr: string) => CommitteeApplication[];

    waitingCounts: Record<string, number>;

    scheduleEvents: ScheduleEvent[];
    addScheduleEvent:    (e: Omit<ScheduleEvent, 'id'>) => void;
    updateScheduleEvent: (id: number, patch: Partial<Omit<ScheduleEvent, 'id'>>) => void;
    deleteScheduleEvent: (id: number) => void;

    conversations: Conversation[];
    /** Staff: open (or create) the one direct chat with a delegate, optionally sending a message. */
    openDirectChat:     (delegateId: string, text?: string) => Promise<Conversation>;
    /** Staff: create a group chat with the given delegates. */
    createGroupChat:    (title: string, memberIds: string[], text?: string) => Promise<Conversation>;
    /** Delegate: message the secretariat in their direct chat. */
    messageSecretariat: (text: string) => Promise<Conversation>;
    sendChatMessage:    (conversationId: number, text: string) => Promise<void>;
    markRead:           (conversationId: number) => void;
    renameGroupChat:    (conversationId: number, title: string) => Promise<void>;
    addGroupMembers:    (conversationId: number, memberIds: string[]) => Promise<void>;
    removeGroupMember:  (conversationId: number, delegateId: string) => Promise<void>;
    deleteConversation: (conversationId: number) => Promise<void>;

    notifications: AppNotification[];
    markNotificationRead:     (id: number) => void;
    markAllNotificationsRead: () => void;
    refreshNotifications:     () => void;

    passwordResetRequests: PasswordResetRequest[];
    refreshAccountsData:   () => void;

    announcements: Announcement[];
    sendBroadcast:     (message: string, audience: 'all' | 'paid' | 'unpaid', level: 'info' | 'urgent') => Promise<void>;
    deleteAnnouncement: (id: number) => Promise<void>;

    registrations: Registration[];
    submitRegistration:       (data: Omit<Registration, 'id' | 'status' | 'submittedAt' | 'paymentStatus' | 'declineReason'>) => void;
    updateRegistrationStatus: (id: number, status: 'Accepted' | 'Declined', declineReason?: string) => void;
    markRegistrationPaid:     (id: number) => void;
    getRegistrationForDelegate: (delegateId: string) => Registration | undefined;

    payments: PaymentSubmission[];
    submitPayment:        (data: Omit<PaymentSubmission, 'id' | 'status' | 'submittedAt' | 'visibleToStaff' | 'declineReason'>) => void;
    updatePaymentStatus:  (id: number, status: 'Approved' | 'Declined', declineReason?: string) => void;
    updatePaymentStaffVisibility: (id: number, visible: boolean) => void;
    getPaymentForDelegate: (delegateId: string) => PaymentSubmission | undefined;

    refunds: RefundRequest[];
    requestRefund: (reason: string) => Promise<void>;
    reviewRefund:  (id: number, review: RefundReviewAction) => Promise<void>;
    getRefundForDelegate: (delegateId: string) => RefundRequest | undefined;

    paymentSettings: PaymentSettings;
    updatePaymentSettings: (patch: Partial<PaymentSettings>) => void;

    packages: ConferencePackage[];
    addPackage:    (p: Omit<ConferencePackage, 'id'>) => void;
    updatePackage: (id: number, patch: Partial<ConferencePackage>) => void;
    deletePackage: (id: number) => void;

    deleteDelegate: (delegateId: string) => void;
    suspendDelegate: (delegateId: string, suspended: boolean) => Promise<void>;

    events: ConferenceEvent[];
    addEvent:    (e: Omit<ConferenceEvent, 'id' | 'createdAt'>) => void;
    updateEvent: (id: number, patch: Partial<ConferenceEvent>) => void;
    deleteEvent: (id: number) => void;

    landingPage: LandingPageData;
    updateLandingPage: (patch: Partial<LandingPageData>) => void;

    conferenceSettings: ConferenceSettings;
    updateConferenceSettings: (patch: Partial<ConferenceSettings>) => void;
}

const ConferenceContext = createContext<ConferenceCtx | undefined>(undefined);

export const ConferenceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user } = useAuth();

    // Production starts empty. The API is the single source of truth.
    const [committees,     setCommittees]     = useState<Committee[]>([]);
    const [papers,         setPapers]         = useState<PositionPaper[]>([]);
    const [openingSpeeches, setOpeningSpeeches] = useState<OpeningSpeech[]>([]);
    const [applications,   setApplications]   = useState<CommitteeApplication[]>([]);
    const [waitingCounts,  setWaitingCounts]  = useState<Record<string, number>>({});
    const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([]);
    const [conversations,  setConversations]  = useState<Conversation[]>([]);
    const [notifications,  setNotifications]  = useState<AppNotification[]>([]);
    const [passwordResetRequests, setPasswordResetRequests] = useState<PasswordResetRequest[]>([]);
    const [announcements,  setAnnouncements]  = useState<Announcement[]>([]);
    const [registrations,  setRegistrations]  = useState<Registration[]>([]);
    const [payments,       setPayments]       = useState<PaymentSubmission[]>([]);
    const [refunds,        setRefunds]        = useState<RefundRequest[]>([]);
    const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(() => resolvePaymentSettings(null));
    const [packages,       setPackages]       = useState<ConferencePackage[]>([]);
    const [events,         setEvents]         = useState<ConferenceEvent[]>([]);
    const [landingPage,    setLandingPage]    = useState<LandingPageData>(DEFAULT_LANDING);
    const [conferenceSettings, setConferenceSettings] = useState<ConferenceSettings>({ registrationOpen: false, allowPaperUploads: false, publicSchedule: false, maintenanceMode: false, secretaryAccess: false, managerAccess: false, whatsappSupportEnabled: true, whatsappSupportPhone: '+212 681 537 480', siteMaintenance: false, siteMaintenanceUntil: '', siteMaintenanceMessage: '' });
    const [isPublicLoading, setIsPublicLoading] = useState(true);
    const [isUserDataLoading, setIsUserDataLoading] = useState(true);

    /* ── Mappers: server record → client shape ── */
    const fmt = (iso: string) => { try { return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; } };
    const mapCommittee = (r: any): Committee => ({ id: r.id, name: r.name, abbr: r.abbr, delegates: r.capacity, topics: r.topics, director: r.director, topicList: r.topicList ?? [], logoUrl: r.logoUrl ?? undefined, visible: r.visible ?? true, applicationState: r.applicationState ?? 'open', approvedDelegates: r.approvedDelegates ?? 0 });
    const mapPaper = (r: any): PositionPaper => ({ id: r.id, delegateId: r.delegateId, delegateName: r.delegateName, committee: r.committee, country: r.country, status: r.status, submittedAt: fmt(r.submittedAt), fileName: r.fileName, fileUrl: r.fileKey ? `/api/files/${r.fileKey}` : '', fileSize: r.fileSize ?? 0 });
    const mapOpeningSpeech = (r: any): OpeningSpeech => ({ id: r.id, delegateId: r.delegateId, delegateName: r.delegateName, committee: r.committee, country: r.country, speech: r.speech, submittedAt: fmt(r.submittedAt) });
    const mapReg = (r: any): Registration => ({ ...r, submittedAt: fmt(r.submittedAt) });
    const mapPay = (r: any): PaymentSubmission => ({ ...r, visibleToStaff: r.visibleToStaff ?? false, submittedAt: fmt(r.submittedAt) });
    const mapApp = (r: any): CommitteeApplication => ({ ...r, appliedAt: fmt(r.appliedAt) });
    const mapRefund = (r: any): RefundRequest => ({
        ...r,
        createdAt: fmt(r.createdAt),
        reviewedAt: r.reviewedAt ? fmt(r.reviewedAt) : null,
        refundedAt: r.refundedAt ? fmt(r.refundedAt) : null,
    });
    const mapNotification = (r: any): AppNotification => ({ ...r, createdAt: fmt(r.createdAt) });
    const mapResetReq = (r: any): PasswordResetRequest => ({ ...r, createdAt: fmt(r.createdAt), resolvedAt: r.resolvedAt ? fmt(r.resolvedAt) : null });
    const mapAnnouncement = (r: any): Announcement => ({ id: r.id, message: r.message, audience: r.audience, level: r.level, createdAt: fmt(r.createdAt) });
    const mapConvo = (r: any): Conversation => ({
        id: r.id, type: r.type === 'group' ? 'group' : 'direct', title: r.title ?? '', members: r.members ?? [],
        delegateId: r.delegateId, delegateName: r.delegateName, delegateEmail: r.delegateEmail,
        delegateCountry: r.delegateCountry, subject: r.subject, category: r.category,
        createdAt: fmt(r.createdAt), lastMessageAt: fmt(r.lastMessageAt), lastActivity: new Date(r.lastMessageAt).getTime() || 0,
        adminUnread: r.adminUnread, delegateUnread: r.delegateUnread,
        messages: (r.messages ?? []).map((m: any) => ({ id: m.id, text: m.text, sender: m.sender, senderId: m.senderId ?? null, senderName: m.senderName ?? '', time: fmt(m.createdAt) })),
    });

    const applyCommittees = useCallback((rows: any[]) => {
        setCommittees(rows.map(mapCommittee));
        setWaitingCounts(Object.fromEntries(rows.map((r: any) => [r.abbr, r.waiting ?? 0])));
     
    }, []);

    /* ── Fetch helpers ── */
    const getData = async (url: string) => {
        try { const res = await fetch(url, { cache: 'no-store' }); if (!res.ok) return null; const j = await res.json(); return j?.ok ? j.data : null; } catch { return null; }
    };
    const send = async (method: string, url: string, body?: unknown) => {
        const res = await fetch(url, {
            method,
            headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || j?.ok === false) throw new Error(j?.error || 'Request failed');
        return j.data;
    };
    const refreshCommittees = useCallback(async () => { const c = await getData('/api/committees'); if (c) applyCommittees(c); }, [applyCommittees]);

    /* ── Initial load: public config always; per-user data when signed in ── */
    const loadPublic = useCallback(async () => {
        setIsPublicLoading(true);
        await Promise.allSettled([
            getData('/api/committees').then(c => { if (c !== null) applyCommittees(c); }),
            getData('/api/events').then(e => { if (e !== null) setEvents(e); }),
            getData('/api/packages').then(pk => { if (pk !== null) setPackages(pk); }),
            getData('/api/schedule').then(sc => { if (sc !== null) setScheduleEvents(sc); }),
            getData('/api/settings/conference').then(conf => {
                if (conf !== null) setConferenceSettings({ registrationOpen: false, allowPaperUploads: false, publicSchedule: false, maintenanceMode: false, secretaryAccess: false, managerAccess: false, whatsappSupportEnabled: true, whatsappSupportPhone: '+212 681 537 480', siteMaintenance: false, siteMaintenanceUntil: '', siteMaintenanceMessage: '', ...conf });
            }),
            getData('/api/settings/landing').then(land => { if (land !== null) setLandingPage(resolveLandingPage(land)); }),
        ]);
        setIsPublicLoading(false);
    }, [applyCommittees]);

    useEffect(() => {
        const id = setTimeout(() => { void loadPublic(); }, 0);
        return () => clearTimeout(id);
    }, [loadPublic]);

    // A newly signed-in staff member needs the full committee list, including hidden drafts.
    useEffect(() => {
        if (!user?.id) return;
        const id = setTimeout(() => { void refreshCommittees(); }, 0);
        return () => clearTimeout(id);
    }, [user?.id, refreshCommittees]);

    /* ── Refetch every per-user data domain at once. Used on login and again
       whenever the SSE stream below tells us something changed on the
       other side (admin <-> delegate), so the UI updates instantly instead
       of waiting for a manual page reload. ── */
    const refreshAll = useCallback(async () => {
        await Promise.allSettled([
            getData('/api/registrations').then(r => { if (r !== null) setRegistrations(r.map(mapReg)); }),
            getData('/api/payments').then(p => { if (p !== null) setPayments(p.map(mapPay)); }),
            getData('/api/refunds').then(rf => { if (rf !== null) setRefunds(rf.map(mapRefund)); }),
            getData('/api/papers').then(pa => { if (pa !== null) setPapers(pa.map(mapPaper)); }),
            getData('/api/opening-speeches').then(sp => { if (sp !== null) setOpeningSpeeches(sp.map(mapOpeningSpeech)); }),
            getData('/api/applications').then(ap => { if (ap !== null) setApplications(ap.map(mapApp)); }),
            getData('/api/conversations').then(cv => { if (cv !== null) setConversations(cv.map(mapConvo)); }),
            getData('/api/notifications').then(nf => { if (nf !== null) setNotifications(nf.map(mapNotification)); }),
            getData('/api/password-reset').then(pr => { if (pr !== null) setPasswordResetRequests(pr.map(mapResetReq)); }),
            getData('/api/announcements').then(an => { if (an !== null) setAnnouncements(an.map(mapAnnouncement)); }),
            getData('/api/settings/payment').then(pay => {
                if (pay !== null) setPaymentSettings(resolvePaymentSettings(pay));
            }),
        ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const sendBroadcast = async (message: string, audience: 'all' | 'paid' | 'unpaid', level: 'info' | 'urgent') => {
        const row = await send('POST', '/api/announcements', { message, audience, level });
        setAnnouncements(prev => [mapAnnouncement(row), ...prev]);
    };
    const deleteAnnouncement = async (id: number) => {
        setAnnouncements(prev => prev.filter(a => a.id !== id));
        await send('DELETE', `/api/announcements/${id}`).catch(() => {});
    };

    /** Re-fetch only the password-reset feed (used by the Accounts page after an action). */
    const refreshAccountsData = useCallback(async () => {
        const pr = await getData('/api/password-reset');
        if (pr) setPasswordResetRequests(pr.map(mapResetReq));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        let alive = true;
        let id: ReturnType<typeof setTimeout> | undefined;
        if (!user) {
            id = setTimeout(() => {
                if (!alive) return;
                setRegistrations([]); setPayments([]); setRefunds([]); setPapers([]); setOpeningSpeeches([]); setApplications([]); setConversations([]); setNotifications([]); setPasswordResetRequests([]); setAnnouncements([]);
                setIsUserDataLoading(false);
            }, 0);
            return () => { alive = false; if (id) clearTimeout(id); };
        }
        id = setTimeout(() => {
            if (!alive) return;
            setIsUserDataLoading(true);
            (async () => {
                await refreshAll();
                if (alive) setIsUserDataLoading(false);
            })();
        }, 0);
        return () => { alive = false; if (id) clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    /* ── Live updates: subscribe to the SSE stream so the instant a delegate
       or staff action fires a notification on the other side, that side
       refetches and the UI reflects it with no manual refresh. Falls back
       to a slow safety-net poll in case the stream is blocked (proxy/extension). ── */
    const refreshNotifications = useCallback(async () => {
        const nf = await getData('/api/notifications');
        if (nf) setNotifications(nf.map(mapNotification));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!user) return;
        const es = new EventSource('/api/notifications/stream');
        es.onmessage = (e) => {
            if (e.data === 'update') { refreshAll(); refreshCommittees(); }
            else if (e.data === 'messages') {
                void getData('/api/conversations').then(cv => { if (cv !== null) setConversations(cv.map(mapConvo)); });
            }
            // Email lives outside this context; the sidebar badge and Email page listen for this.
            else if (e.data === 'email') window.dispatchEvent(new Event(EMAIL_UPDATED_EVENT));
        };
        return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    useEffect(() => {
        if (!user) return;
        const id = setInterval(refreshAll, 60000);
        return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const markNotificationRead = async (id: number) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        await send('PATCH', `/api/notifications/${id}`, {}).catch(() => {});
    };
    const markAllNotificationsRead = async () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        await send('PATCH', '/api/notifications', { action: 'markAllRead' }).catch(() => {});
    };

    // Debounced save for the landing page (the editor mutates it on every keystroke).
    const landingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const saveLanding = (value: LandingPageData) => {
        clearTimeout(landingTimer.current);
        landingTimer.current = setTimeout(() => { send('PUT', '/api/settings/landing', value).catch(() => {}); }, 600);
    };

    /* ── Committees ── */
    const addCommittee = async (c: Omit<Committee, 'id'>) => {
        await send('POST', '/api/committees', { name: c.name, abbr: c.abbr, capacity: c.delegates, topics: c.topics, director: c.director, topicList: c.topicList, logoUrl: c.logoUrl, visible: c.visible, applicationState: c.applicationState });
        await refreshCommittees();
    };
    const updateCommittee = async (id: number, patch: Partial<Committee>) => {
        const body: Record<string, unknown> = { ...patch };
        if ('delegates' in patch) { body.capacity = patch.delegates; delete body.delegates; }
        await send('PATCH', `/api/committees/${id}`, body);
        await refreshCommittees();
    };
    const deleteCommittee = async (id: number) => {
        await send('DELETE', `/api/committees/${id}`);
        await refreshCommittees();
    };

    /* ── Papers ── */
    const submitPaper = async (p: Omit<PositionPaper, 'id' | 'status' | 'submittedAt'>) => {
        const fileKey = p.fileUrl?.startsWith('/api/files/') ? p.fileUrl.slice('/api/files/'.length) : undefined;
        const row = await send('POST', '/api/papers', { delegateName: p.delegateName, committee: p.committee, country: p.country, fileName: p.fileName, fileKey, fileSize: p.fileSize });
        const mapped = mapPaper(row);
        setPapers(prev => {
            const idx = prev.findIndex(x => x.delegateId === mapped.delegateId && x.committee === mapped.committee);
            if (idx >= 0) { const u = [...prev]; u[idx] = mapped; return u; }
            return [...prev, mapped];
        });
    };
    const updatePaperStatus = async (id: number, status: 'Approved' | 'Rejected') => {
        const row = await send('PATCH', `/api/papers/${id}`, { status });
        setPapers(prev => prev.map(p => p.id === id ? mapPaper(row) : p));
    };
    const getPapersForDelegate = (delegateId: string) =>
        papers.filter(p => p.delegateId === delegateId);

    const submitOpeningSpeech = async (speech: string) => {
        const row = await send('POST', '/api/opening-speeches', { speech });
        const mapped = mapOpeningSpeech(row);
        setOpeningSpeeches(prev => {
            const idx = prev.findIndex(item => item.delegateId === mapped.delegateId && item.committee === mapped.committee);
            if (idx >= 0) { const next = [...prev]; next[idx] = mapped; return next; }
            return [...prev, mapped];
        });
    };

    /* ── Applications ── */
    const applyToCommittee = async (_delegateId: string, delegateName: string, country: string, committeeAbbr: string, whyThisCommittee: string, preferredCountry: string, whyShouldWePickYou: string) => {
        const row = await send('POST', '/api/applications', { delegateName, country, committeeAbbr, whyThisCommittee, preferredCountry, whyShouldWePickYou });
        const mapped = mapApp(row);
        setApplications(prev => {
            const idx = prev.findIndex(a => a.delegateId === mapped.delegateId);
            if (idx >= 0) { const u = [...prev]; u[idx] = mapped; return u; }
            return [...prev, mapped];
        });
    };
    const assignCountryToDelegate = async (appId: number, country: string) => {
        const row = await send('PATCH', `/api/applications/${appId}`, { action: 'assignCountry', country });
        setApplications(prev => prev.map(a => a.id === appId ? mapApp(row) : a));
    };
    const updateApplicationStatus = async (id: number, status: 'Approved' | 'Rejected') => {
        const row = await send('PATCH', `/api/applications/${id}`, { action: status === 'Approved' ? 'approve' : 'reject' });
        setApplications(prev => prev.map(a => a.id === id ? mapApp(row) : a));
        if (status === 'Approved') await refreshCommittees();
    };
    const withdrawApplication = async (id: number) => {
        const row = await send('PATCH', `/api/applications/${id}`, { action: 'withdraw' });
        setApplications(prev => prev.map(a => a.id === id ? mapApp(row) : a));
    };
    const reassignApplication = async (id: number, newCommitteeAbbr: string) => {
        const row = await send('PATCH', `/api/applications/${id}`, { action: 'reassign', committeeAbbr: newCommitteeAbbr });
        setApplications(prev => prev.map(a => a.id === id ? mapApp(row) : a));
        await refreshCommittees();
    };
    const getApplicationForDelegate = (delegateId: string) =>
        applications.find(a => a.delegateId === delegateId);
    const getApplicationsForCommittee = (abbr: string) =>
        applications.filter(a => a.committeeAbbr === abbr);

    /* ── Schedule ── */
    const addScheduleEvent = async (e: Omit<ScheduleEvent, 'id'>) => {
        const row = await send('POST', '/api/schedule', e);
        setScheduleEvents(prev => [...prev, row]);
    };
    const updateScheduleEvent = async (id: number, patch: Partial<Omit<ScheduleEvent, 'id'>>) => {
        const row = await send('PATCH', `/api/schedule/${id}`, patch);
        setScheduleEvents(prev => prev.map(e => e.id === id ? row : e));
    };
    const deleteScheduleEvent = async (id: number) => {
        await send('DELETE', `/api/schedule/${id}`);
        setScheduleEvents(prev => prev.filter(e => e.id !== id));
    };

    /* ── Conversations / Chat ── */
    const upsertConversation = (row: any) => {
        const mapped = mapConvo(row);
        setConversations(prev => [mapped, ...prev.filter(c => c.id !== mapped.id)]);
        return mapped;
    };
    const replaceConversation = (row: any) => {
        setConversations(prev => prev.map(c => c.id === row.id ? mapConvo(row) : c));
    };
    const openDirectChat = async (delegateId: string, text?: string) =>
        upsertConversation(await send('POST', '/api/conversations', { type: 'direct', delegateId, text }));
    const createGroupChat = async (title: string, memberIds: string[], text?: string) =>
        upsertConversation(await send('POST', '/api/conversations', { type: 'group', title, memberIds, text }));
    const messageSecretariat = async (text: string) =>
        upsertConversation(await send('POST', '/api/conversations', { text }));
    const sendChatMessage = async (conversationId: number, text: string) => {
        replaceConversation(await send('PATCH', `/api/conversations/${conversationId}`, { action: 'message', text }));
    };
    const markRead = async (conversationId: number) => {
        replaceConversation(await send('PATCH', `/api/conversations/${conversationId}`, { action: 'markRead' }));
    };
    const renameGroupChat = async (conversationId: number, title: string) => {
        replaceConversation(await send('PATCH', `/api/conversations/${conversationId}`, { action: 'rename', title }));
    };
    const addGroupMembers = async (conversationId: number, memberIds: string[]) => {
        replaceConversation(await send('PATCH', `/api/conversations/${conversationId}`, { action: 'addMembers', memberIds }));
    };
    const removeGroupMember = async (conversationId: number, delegateId: string) => {
        replaceConversation(await send('PATCH', `/api/conversations/${conversationId}`, { action: 'removeMember', delegateId }));
    };
    const deleteConversation = async (conversationId: number) => {
        await send('DELETE', `/api/conversations/${conversationId}`);
        setConversations(prev => prev.filter(c => c.id !== conversationId));
    };

    /* ── Registrations ── */
    const submitRegistration = async (data: Omit<Registration, 'id' | 'status' | 'submittedAt' | 'paymentStatus' | 'declineReason'>) => {
        const { delegateId: _ignore, ...payload } = data as Registration;
        const row = await send('POST', '/api/registrations', payload);
        const mapped = mapReg(row);
        setRegistrations(prev => {
            const idx = prev.findIndex(r => r.delegateId === mapped.delegateId);
            if (idx >= 0) { const u = [...prev]; u[idx] = mapped; return u; }
            return [...prev, mapped];
        });
    };
    const updateRegistrationStatus = async (id: number, status: 'Accepted' | 'Declined', declineReason?: string) => {
        const row = await send('PATCH', `/api/registrations/${id}`, status === 'Accepted' ? { action: 'accept' } : { action: 'decline', declineReason });
        setRegistrations(prev => prev.map(r => r.id === id ? mapReg(row) : r));
    };
    const markRegistrationPaid = async (id: number) => {
        const row = await send('PATCH', `/api/registrations/${id}`, { action: 'markPaid' });
        setRegistrations(prev => prev.map(r => r.id === id ? mapReg(row) : r));
    };
    const getRegistrationForDelegate = (delegateId: string) =>
        registrations.find(r => r.delegateId === delegateId);

    /* ── Payments ── */
    const submitPayment = async (data: Omit<PaymentSubmission, 'id' | 'status' | 'submittedAt' | 'visibleToStaff' | 'declineReason'>) => {
        const { delegateId: _ignore, ...payload } = data as PaymentSubmission;
        const row = await send('POST', '/api/payments', payload);
        const mapped = mapPay(row);
        setPayments(prev => {
            const idx = prev.findIndex(p => p.delegateId === mapped.delegateId);
            if (idx >= 0) { const u = [...prev]; u[idx] = mapped; return u; }
            return [mapped, ...prev];
        });
    };
    const updatePaymentStatus = async (id: number, status: 'Approved' | 'Declined', declineReason?: string) => {
        const pay = payments.find(p => p.id === id);
        const row = await send('PATCH', `/api/payments/${id}`, status === 'Approved' ? { action: 'approve' } : { action: 'decline', declineReason });
        setPayments(prev => prev.map(p => p.id === id ? mapPay(row) : p));
        if (pay) {
            const newStatus: 'Paid' | 'Unpaid' = status === 'Approved' ? 'Paid' : 'Unpaid';
            setRegistrations(prev => prev.map(r => r.delegateId === pay.delegateId ? { ...r, paymentStatus: newStatus } : r));
        }
    };
    const updatePaymentStaffVisibility = async (id: number, visible: boolean) => {
        const row = await send('PATCH', `/api/payments/${id}`, { action: 'setStaffVisible', visible });
        setPayments(prev => prev.map(p => p.id === id ? mapPay(row) : p));
    };
    const getPaymentForDelegate = (delegateId: string) =>
        payments.find(p => p.delegateId === delegateId);

    /* ── Refunds ── */
    const upsertRefund = (row: any) => {
        const mapped = mapRefund(row);
        setRefunds(prev => prev.some(r => r.id === mapped.id)
            ? prev.map(r => r.id === mapped.id ? mapped : r)
            : [mapped, ...prev]);
    };
    const requestRefund = async (reason: string) => {
        upsertRefund(await send('POST', '/api/refunds', { reason }));
    };
    const reviewRefund = async (id: number, review: RefundReviewAction) => {
        upsertRefund(await send('PATCH', `/api/refunds/${id}`, review));
    };
    /** The delegate's most recent refund request (rows arrive newest first). */
    const getRefundForDelegate = (delegateId: string) =>
        refunds.filter(r => r.delegateId === delegateId).sort((a, b) => b.id - a.id)[0];

    const updatePaymentSettings = async (patch: Partial<PaymentSettings>) => {
        const next = resolvePaymentSettings({ ...paymentSettings, ...patch });
        setPaymentSettings(next);
        await send('PUT', '/api/settings/payment', next).catch(() => {});
    };

    /* ── Packages ── */
    const addPackage = async (p: Omit<ConferencePackage, 'id'>) => {
        const row = await send('POST', '/api/packages', p);
        setPackages(prev => [...prev, row]);
    };
    const updatePackage = async (id: number, patch: Partial<ConferencePackage>) => {
        const row = await send('PATCH', `/api/packages/${id}`, patch);
        setPackages(prev => prev.map(p => p.id === id ? row : p));
    };
    const deletePackage = async (id: number) => {
        await send('DELETE', `/api/packages/${id}`);
        setPackages(prev => prev.filter(p => p.id !== id));
    };

    /* ── Events ── */
    const addEvent = async (e: Omit<ConferenceEvent, 'id' | 'createdAt'>) => {
        const row = await send('POST', '/api/events', e);
        setEvents(prev => [...prev, row]);
    };
    const updateEvent = async (id: number, patch: Partial<ConferenceEvent>) => {
        const row = await send('PATCH', `/api/events/${id}`, patch);
        setEvents(prev => prev.map(e => e.id === id ? row : e));
    };
    const deleteEvent = async (id: number) => {
        await send('DELETE', `/api/events/${id}`);
        setEvents(prev => prev.filter(e => e.id !== id));
    };

    const updateLandingPage = (patch: Partial<LandingPageData>) =>
        setLandingPage(prev => { const next = { ...prev, ...patch }; saveLanding(next); return next; });

    const updateConferenceSettings = async (patch: Partial<ConferenceSettings>) => {
        const next = { ...conferenceSettings, ...patch };
        setConferenceSettings(next);
        await send('PUT', '/api/settings/conference', next).catch(() => {});
    };

    const deleteDelegate = async (delegateId: string) => {
        await send('DELETE', `/api/delegates/${delegateId}`).catch(() => {});
        setRegistrations(prev => prev.filter(r => r.delegateId !== delegateId));
        setPayments(prev => prev.filter(p => p.delegateId !== delegateId));
        setRefunds(prev => prev.filter(r => r.delegateId !== delegateId));
        setConversations(prev => prev.filter(c => c.delegateId !== delegateId));
        setApplications(prev => prev.filter(a => a.delegateId !== delegateId));
        setPapers(prev => prev.filter(p => p.delegateId !== delegateId));
        setOpeningSpeeches(prev => prev.filter(speech => speech.delegateId !== delegateId));
    };

    /** Suspend/reactivate a delegate's account — blocks them from every authenticated route immediately. */
    const suspendDelegate = async (delegateId: string, suspended: boolean) => {
        await send('PATCH', `/api/delegates/${delegateId}`, { status: suspended ? 'inactive' : 'active' });
        setRegistrations(prev => prev.map(r => r.delegateId === delegateId ? { ...r, accountStatus: suspended ? 'inactive' : 'active' } : r));
    };

    const ctxValue = useMemo(() => ({
        isPublicLoading, isUserDataLoading,
        committees, addCommittee, updateCommittee, deleteCommittee,
        papers, submitPaper, updatePaperStatus, getPapersForDelegate,
        openingSpeeches, submitOpeningSpeech,
        applications, applyToCommittee, updateApplicationStatus, withdrawApplication, reassignApplication, assignCountryToDelegate,
        getApplicationForDelegate, getApplicationsForCommittee,
        waitingCounts,
        scheduleEvents, addScheduleEvent, updateScheduleEvent, deleteScheduleEvent,
        conversations, openDirectChat, createGroupChat, messageSecretariat, sendChatMessage, markRead,
        renameGroupChat, addGroupMembers, removeGroupMember, deleteConversation,
        notifications, markNotificationRead, markAllNotificationsRead, refreshNotifications,
        passwordResetRequests, refreshAccountsData,
        announcements, sendBroadcast, deleteAnnouncement,
        registrations, submitRegistration, updateRegistrationStatus, markRegistrationPaid, getRegistrationForDelegate,
        payments, submitPayment, updatePaymentStatus, updatePaymentStaffVisibility, getPaymentForDelegate,
        refunds, requestRefund, reviewRefund, getRefundForDelegate,
        paymentSettings, updatePaymentSettings,
        packages, addPackage, updatePackage, deletePackage,
        events, addEvent, updateEvent, deleteEvent,
        landingPage, updateLandingPage,
        deleteDelegate, suspendDelegate,
        conferenceSettings, updateConferenceSettings,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [isPublicLoading, isUserDataLoading, committees, papers, openingSpeeches, applications, waitingCounts, scheduleEvents, conversations, notifications,
         passwordResetRequests, announcements, registrations, payments, refunds, paymentSettings, packages, events, landingPage, conferenceSettings]);

    return (
        <ConferenceContext.Provider value={ctxValue}>
            {children}
        </ConferenceContext.Provider>
    );
};

export const useConference = () => {
    const ctx = useContext(ConferenceContext);
    if (!ctx) throw new Error('useConference must be used within ConferenceProvider');
    return ctx;
};
