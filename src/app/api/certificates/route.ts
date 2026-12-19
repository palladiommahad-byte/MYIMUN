import { randomInt } from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireUser, hasPageAccess } from '@/lib/auth';
import { ok, fail, route } from '@/lib/api';
import { AWARD_TYPES, certificateDate, isCertificateEligible } from '@/lib/awards';

const schema = z.object({
    registrationId: z.number().int().positive(),
    type: z.enum(['participation', ...AWARD_TYPES]).default('participation'),
});

/** No 0/O or 1/I, so a code can be typed from paper. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => 'MY-' + Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

/** Printed QR codes must keep working, so they use the public domain. */
function siteUrl() {
    const base = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL ||
        (process.env.DOMAIN ? `https://${process.env.DOMAIN}` : 'https://moroccanmun.org');
    return base.replace(/\/+$/, '');
}

/** POST — record what is about to be printed and return its verification link. */
export const POST = route(async (req: Request) => {
    const user = await requireUser();
    const { registrationId, type } = schema.parse(await req.json());

    const registration = await prisma.registration.findUnique({ where: { id: registrationId } });
    const allowed = registration && (registration.delegateId === user.id || hasPageAccess(user, '/admin/certificates'));
    if (!allowed) return fail('Registration not found', 404);
    const refunds = await prisma.refundRequest.findMany({ where: { delegateId: registration.delegateId } });
    if (!isCertificateEligible(registration, refunds)) return fail('Certificates are only for accepted delegates who have paid', 403);

    if (type !== 'participation') {
        const award = await prisma.award.findUnique({ where: { registrationId_type: { registrationId, type } } });
        if (!award) return fail('This delegate has not received that award', 403);
    }

    // Read from the database, never from the request, so nobody can choose what is verified.
    const event = await prisma.conferenceEvent.findFirst({ orderBy: { id: 'asc' } });
    const landing = await prisma.appSetting.findUnique({ where: { key: 'landing' } });
    const landingDate = (landing?.value as { conference?: { date?: string } } | null)?.conference?.date;
    const application = await prisma.committeeApplication.findUnique({ where: { delegateId: registration.delegateId } });
    const seat = application?.status === 'Approved' ? application : null;
    const committee = seat ? await prisma.committee.findUnique({ where: { abbr: seat.committeeAbbr } }) : null;

    const printed = {
        committee: committee?.name ?? seat?.committeeAbbr ?? null,
        country: seat?.assignedCountry ?? null,
        delegateName: registration.fullName,
        eventDate: certificateDate(event ?? undefined) || landingDate || 'September 15–18, 2025',
        location: event?.certLocation || 'Marrakech',
        edition: event?.certEditionNumber ?? null,
    };

    const certificate = await prisma.certificate.upsert({
        where: { registrationId_eventDate_type: { registrationId, eventDate: printed.eventDate, type } },
        create: { ...printed, registrationId, type, code: newCode() },
        update: printed,
    });
    return ok({ code: certificate.code, verifyUrl: `${siteUrl()}/verify/${certificate.code}` });
});
