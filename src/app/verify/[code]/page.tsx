import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { toTitleCase } from '@/lib/html';
import { ordinal } from '@/lib/certificateArt';
import { AWARDS, AwardType, isCertificateEligible } from '@/lib/awards';
import styles from './verify.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Certificate verification | MYIMUN',
    robots: { index: false, follow: false },
};

/** Public page opened by the QR code on certificates and badges. */
export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
    const code = (await params).code.trim().toUpperCase();
    const certificate = await prisma.certificate.findUnique({ where: { code } });
    const registration = certificate
        ? await prisma.registration.findUnique({ where: { id: certificate.registrationId } })
        : null;
    const award = certificate && certificate.type !== 'participation' ? AWARDS[certificate.type as AwardType] : undefined;
    const stillAwarded = !certificate || certificate.type === 'participation' || !!(await prisma.award.findUnique({
        where: { registrationId_type: { registrationId: certificate.registrationId, type: certificate.type } },
    }));
    const refunds = registration ? await prisma.refundRequest.findMany({ where: { delegateId: registration.delegateId } }) : [];
    // A certificate stops verifying if the registration is declined, unpaid or refunded, or the award is removed.
    const valid = !!certificate && stillAwarded && (!registration || isCertificateEligible(registration, refunds));

    return (
        <main className={styles.page}>
            <section className={styles.card}>
                <header className={styles.head}>
                    <img src="/assets/MYIMUN-EMBLEM-WHITE.png" alt="" />
                    <p>Moroccan Youth International Model UN</p>
                </header>

                <div className={valid ? styles.ok : styles.bad}>
                    {valid ? '✓ Verified' : certificate ? '✕ No longer valid' : '✕ Not found'}
                </div>

                {valid && certificate ? (
                    <>
                        <p className={styles.lead}>This document was issued by MYIMUN to</p>
                        <h1>{toTitleCase(certificate.delegateName)}</h1>
                        <dl>
                            {award ? <div><dt>Award</dt><dd>{award.title}</dd></div> : <div><dt>Role</dt><dd>Delegate</dd></div>}
                            {certificate.committee && <div><dt>Committee</dt><dd>{certificate.committee}</dd></div>}
                            {certificate.country && <div><dt>Representing</dt><dd>{certificate.country}</dd></div>}
                            {certificate.edition != null && <div><dt>Edition</dt><dd>{ordinal(certificate.edition)}</dd></div>}
                            <div><dt>Date</dt><dd>{certificate.eventDate}</dd></div>
                            <div><dt>Location</dt><dd>{certificate.location}</dd></div>
                            <div><dt>ID</dt><dd>{certificate.code}</dd></div>
                        </dl>
                    </>
                ) : (
                    <p className={styles.lead}>
                        {certificate
                            ? 'This certificate has been withdrawn by the organizers.'
                            : 'No certificate matches this code. Check the code, or contact the organizers.'}
                    </p>
                )}

                <Link href="/" className={styles.home}>Visit MYIMUN</Link>
            </section>
        </main>
    );
}
