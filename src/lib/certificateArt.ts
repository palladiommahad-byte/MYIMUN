/**
 * Shared brand pieces for printed items (certificate and delegate badge).
 * Everything is drawn with HTML and inline SVG so it stays sharp in the PDF.
 * The SVGs contain no text: html2canvas rasterises them without web fonts.
 */

import qrcode from 'qrcode-generator';

export const PRINT = {
    cobalt: '#1B4FE0',
    navy: '#0B2A6B',
    name: '#23408E',
    gold: '#E8A91F',
    goldLight: '#FFD15C',
    ink: '#1F2937',
    muted: '#6B7280',
};

export const TITLE = "'Cinzel', Georgia, serif";
export const SERIF = "'Cormorant Garamond', Georgia, serif";
export const SANS = "'Montserrat', Arial, sans-serif";
export const SCRIPT = "'Great Vibes', cursive";
export const EMBLEM_BLUE = '/assets/MYIMUN-EMBLEM-BLUE.png';
export const EMBLEM_WHITE = '/assets/MYIMUN-EMBLEM-WHITE.png';

/** The official stamp, left unsigned. */
export const CACHET = '/assets/certificate/cachet.png';
export const PRESIDENT = 'Mustapha Ait Mbark';
export const DIRECTOR = 'Amine Lbazraoui';

/** Shown in previews, before a real code has been issued. */
export const SAMPLE_VERIFY_URL = 'https://moroccanmun.org/verify/SAMPLE';

/** 1 → "1st", 6 → "6th", 22 → "22nd". */
export function ordinal(n: number): string {
    const tens = n % 100;
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
    return `${n}${suffix}`;
}

export function qrImage(url: string, style: string): string {
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    return `<img data-qr="${url}" src="${qr.createDataURL(16, 0)}" alt="Verification QR code" style="${style}" />`;
}

/** Gold-ringed blue disc with the white emblem. */
export function medallion(left: number, top: number, size: number): string {
    const disc = (inset: number, background: string) =>
        `<div style="position:absolute;left:${left + inset}px;top:${top + inset}px;width:${size - inset * 2}px;height:${size - inset * 2}px;border-radius:${size}px;background:${background};"></div>`;
    const ring = Math.round(size * 0.05);
    const logo = Math.round(size * 0.74);
    return `${disc(0, PRINT.gold)}${disc(ring, '#FFFFFF')}${disc(ring * 2, `linear-gradient(160deg, ${PRINT.cobalt}, ${PRINT.navy})`)}
      <img src="${EMBLEM_WHITE}" alt="" style="position:absolute;left:${left + (size - logo) / 2}px;top:${top + (size - logo) / 2}px;width:${logo}px;height:${logo}px;" />`;
}

/**
 * Wait for the brand fonts, then shrink every [data-fit] line until it fits its
 * box. Call after the HTML is in the DOM.
 */
export async function fitPrintText(container: HTMLElement): Promise<void> {
    try {
        await Promise.all([
            document.fonts.load(`400 40px ${SCRIPT}`),
            document.fonts.load(`700 40px ${TITLE}`),
            ...[500, 600, 700].map(w => document.fonts.load(`${w} 20px ${SERIF}`)),
            ...[500, 600, 700, 800].map(w => document.fonts.load(`${w} 16px ${SANS}`)),
        ]);
        await document.fonts.ready;
    } catch { /* fonts API unavailable */ }

    container.querySelectorAll<HTMLElement>('[data-fit]').forEach(el => {
        let size = Number(el.dataset.fit);
        el.style.fontSize = `${size}px`;
        while (el.scrollWidth > el.clientWidth && size > 12) {
            size -= 1;
            el.style.fontSize = `${size}px`;
        }
    });
}
