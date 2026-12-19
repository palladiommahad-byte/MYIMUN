/**
 * Client-side certificate PDF generation using html2canvas + jsPDF.
 * No server-side PDF library required — the certificate template from
 * buildCertificateHTML is rendered in a hidden DOM node, captured to a
 * canvas, then exported as a landscape A4 PDF.
 */

import { buildCertificateHTML, CertificateData } from './buildCertificateHTML';
import { buildBadgeHTML, BadgeData } from './buildBadgeHTML';
import { fitPrintText } from './certificateArt';
import { AWARDS } from './awards';

/** Record what is about to be printed, so its QR code verifies. */
async function withVerification<T extends { registrationId?: number; type?: CertificateData['type'] }>(data: T): Promise<T & { code?: string; verifyUrl?: string }> {
    if (!data.registrationId) return data;
    const response = await fetch('/api/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationId: data.registrationId, type: data.type }),
    });
    const body = await response.json();
    if (!response.ok || !body.ok) throw new Error(body.error || 'Could not create the verification code');
    return { ...data, ...body.data };
}

/** Mount printable HTML in a hidden container and capture it to a canvas. */
async function captureCanvas(html: string, width: number, height: number, scale = 2): Promise<HTMLCanvasElement> {
    const html2canvas = (await import('html2canvas')).default;

    const container = document.createElement('div');
    container.style.cssText =
        `position:fixed;top:-9999px;left:-9999px;width:${width}px;height:${height}px;z-index:-1;background:white;`;
    document.body.appendChild(container);
    container.innerHTML = html;

    // Wait for fonts, then for every element PNG to fully decode.
    try { await document.fonts.ready; } catch { /* fonts API unavailable */ }
    const imgs = Array.from(container.querySelectorAll('img'));
    await Promise.all(imgs.map(img => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise<void>(res => {
            img.onload = () => res();
            img.onerror = () => res(); // don't block on a missing asset
        });
    }));
    await fitPrintText(container);
    await new Promise(r => setTimeout(r, 250));

    // html2canvas measures the text baseline with an inline <img>. Tailwind makes
    // images block-level, which pushes all text down, so undo that while capturing.
    const baselineFix = document.createElement('style');
    baselineFix.textContent = 'body > div > img { display: inline-block !important; }';
    document.head.appendChild(baselineFix);

    try {
        return await html2canvas(container.firstElementChild as HTMLElement, {
            scale,
            useCORS: true,
            allowTaint: false,
            backgroundColor: '#FFFFFF',
            width,
            height,
            logging: false,
        });
    } finally {
        document.body.removeChild(container);
        baselineFix.remove();
    }
}

/** 1200 px × 3 across 297 mm of A4 is just over 300 dpi. */
const PRINT_SCALE = 3;

function certificateFileName({ delegateName, type }: CertificateData) {
    const kind = type && type !== 'participation' ? AWARDS[type].title : 'Certificate';
    return `MYIMUN-${kind}-${delegateName}.pdf`.replace(/\s+/g, '-');
}

async function canvasToPdf(canvas: HTMLCanvasElement) {
    const jsPDF = (await import('jspdf')).default;
    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    pdf.addImage(imgData, 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
    return pdf;
}

/** Generate and immediately download a single certificate PDF. */
export async function generateCertificatePDF(data: CertificateData & { filename?: string }): Promise<void> {
    const canvas = await captureCanvas(buildCertificateHTML(await withVerification(data)), 1200, 849, PRINT_SCALE);
    const pdf = await canvasToPdf(canvas);
    const filename = data.filename || certificateFileName(data);
    pdf.save(filename);
}

/** One badge as an A6 PDF. */
export async function generateBadgePDF(data: BadgeData): Promise<void> {
    const jsPDF = (await import('jspdf')).default;
    const canvas = await captureCanvas(buildBadgeHTML(await withVerification(data)), 630, 888);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a6' });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.97), 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
    pdf.save(`MYIMUN-Badge-${data.delegateName.replace(/\s+/g, '-')}.pdf`);
}

/** Every badge on A4 sheets, four to a page, ready to print and cut. */
export async function generateBadgeSheetPDF(entries: BadgeData[], onProgress?: (done: number, total: number) => void): Promise<void> {
    const jsPDF = (await import('jspdf')).default;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const width = 100, height = 100 * (888 / 630), gap = 3;
    const left = (210 - width * 2 - gap) / 2, top = (297 - height * 2 - gap) / 2;
    for (let i = 0; i < entries.length; i++) {
        if (i > 0 && i % 4 === 0) pdf.addPage();
        const canvas = await captureCanvas(buildBadgeHTML(await withVerification(entries[i])), 630, 888);
        const x = left + (i % 2) * (width + gap), y = top + Math.floor((i % 4) / 2) * (height + gap);
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', x, y, width, height);
        pdf.setDrawColor(190);
        pdf.rect(x, y, width, height);
        onProgress?.(i + 1, entries.length);
    }
    pdf.save(`MYIMUN-Badges-${new Date().toISOString().split('T')[0]}.pdf`);
}

/** Generate a single certificate PDF and return it as a Blob (for zipping). */
export async function generateCertificatePDFBlob(data: CertificateData): Promise<Blob> {
    const canvas = await captureCanvas(buildCertificateHTML(await withVerification(data)), 1200, 849, PRINT_SCALE);
    const pdf = await canvasToPdf(canvas);
    return pdf.output('blob');
}

export interface BulkCertificateEntry extends CertificateData {
    /** Optional per-file name override. */
    filename?: string;
}

/**
 * Generate certificates for many delegates and download them as a single ZIP.
 * onProgress reports (done, total) after each PDF so the UI can show a counter.
 */
export async function bulkDownloadCertificates(
    entries: BulkCertificateEntry[],
    onProgress?: (done: number, total: number) => void,
): Promise<void> {
    const JSZip = (await import('jszip')).default;
    const { saveAs } = await import('file-saver');

    const zip = new JSZip();
    const folder = zip.folder('MYIMUN-Certificates')!;

    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const blob = await generateCertificatePDFBlob(entry);
        const filename = entry.filename || certificateFileName(entry);
        folder.file(filename, blob);
        onProgress?.(i + 1, entries.length);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    saveAs(zipBlob, `MYIMUN-Certificates-${new Date().toISOString().split('T')[0]}.zip`);
}
