/** Awards a delegate can receive on top of the participation certificate. */
export const AWARDS = {
    best_delegate: {
        title: 'Best Delegate', short: 'Delegate', medal: 'DELEGATE',
        praise: 'For exceptional diplomacy, leadership and negotiation in committee',
    },
    best_position_paper: {
        title: 'Best Position Paper', short: 'Paper', medal: 'PAPER',
        praise: 'For outstanding research and a clear, well-argued policy position',
    },
    best_opening_speech: {
        title: 'Best Opening Speech', short: 'Speech', medal: 'SPEECH',
        praise: 'For a compelling and confident opening address to the committee',
    },
} as const;

export type AwardType = keyof typeof AWARDS;
export const AWARD_TYPES = Object.keys(AWARDS) as [AwardType, ...AwardType[]];
export type CertificateType = 'participation' | AwardType;

export interface AwardRecord { registrationId: number; type: AwardType }

/**
 * Certificates, awards and badges are only for accepted delegates who have paid
 * and have not been refunded. Used by the server and by both portals.
 */
export function isCertificateEligible(
    registration: { status: string; paymentStatus: string; delegateId?: string },
    refunds: { id: number; delegateId?: string; status: string }[],
): boolean {
    if (registration.status !== 'Accepted' || registration.paymentStatus !== 'Paid') return false;
    // Only the newest refund request counts.
    const latest = refunds
        .filter(r => r.delegateId === registration.delegateId)
        .sort((a, b) => b.id - a.id)[0];
    return latest?.status !== 'Approved' && latest?.status !== 'Refunded';
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * The date printed on certificates and badges, taken from the conference's
 * start and end dates: "October 19–22, 2026". The older free-text
 * certDateDisplay is only used for an event that has no start date.
 */
export function certificateDate(event?: { startDate?: string; endDate?: string; certDateDisplay?: string | null }): string {
    const parse = (value?: string) => {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
        return match && { year: Number(match[1]), month: MONTHS[Number(match[2]) - 1], day: Number(match[3]) };
    };
    const start = parse(event?.startDate);
    if (!start) return event?.certDateDisplay || '';
    const end = parse(event?.endDate);
    const first = `${start.month} ${start.day}`;
    if (!end || event?.endDate === event?.startDate) return `${first}, ${start.year}`;
    if (end.year !== start.year) return `${first}, ${start.year} – ${end.month} ${end.day}, ${end.year}`;
    if (end.month !== start.month) return `${first} – ${end.month} ${end.day}, ${end.year}`;
    return `${first}–${end.day}, ${end.year}`;
}
