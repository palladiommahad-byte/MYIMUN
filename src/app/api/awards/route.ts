import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireUser, requirePage, hasPageAccess } from '@/lib/auth';
import { ok, fail, route } from '@/lib/api';
import { AWARD_TYPES, isCertificateEligible } from '@/lib/awards';

const schema = z.object({
    registrationId: z.number().int().positive(),
    type: z.enum(AWARD_TYPES),
    granted: z.boolean(),
});

/** GET — every award for staff, or the signed-in delegate's own. */
export const GET = route(async () => {
    const user = await requireUser();
    const select = { registrationId: true, type: true } as const;
    if (hasPageAccess(user, '/admin/certificates')) return ok(await prisma.award.findMany({ select }));

    const registration = await prisma.registration.findUnique({ where: { delegateId: user.id }, select: { id: true } });
    return ok(registration ? await prisma.award.findMany({ where: { registrationId: registration.id }, select }) : []);
});

/** POST — staff give an award to an accepted delegate, or take it back. */
export const POST = route(async (req: Request) => {
    await requirePage('/admin/certificates');
    const { registrationId, type, granted } = schema.parse(await req.json());

    if (!granted) {
        await prisma.award.deleteMany({ where: { registrationId, type } });
        return ok({ registrationId, type, granted });
    }
    const registration = await prisma.registration.findUnique({ where: { id: registrationId } });
    const refunds = registration ? await prisma.refundRequest.findMany({ where: { delegateId: registration.delegateId } }) : [];
    if (!registration || !isCertificateEligible(registration, refunds)) return fail('Awards are only for accepted delegates who have paid', 403);
    await prisma.award.upsert({
        where: { registrationId_type: { registrationId, type } },
        create: { registrationId, type },
        update: {},
    });
    return ok({ registrationId, type, granted });
});
