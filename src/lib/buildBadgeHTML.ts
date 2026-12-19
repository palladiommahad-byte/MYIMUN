/**
 * MYIMUN delegate badge, 630×888 (A6 portrait, 105×148 mm), in the same style
 * as the certificate: blue chevron, gold band, emblem medallion and a QR code
 * that opens the public verification page.
 */

import { escapeHtml, toTitleCase } from './html';
import { PRINT, SAMPLE_VERIFY_URL, SANS, SCRIPT, TITLE, medallion, ordinal, qrImage } from './certificateArt';

export interface BadgeData {
    delegateName: string;
    /** Represented country (after committee approval). */
    country?: string;
    flagUrl?: string;
    committee?: string;
    committeeAbbr?: string;
    eventDate?: string;
    location?: string;
    edition?: number;
    /** When set, downloading records the badge and prints its real QR code. */
    registrationId?: number;
    verifyUrl?: string;
    code?: string;
}

const { cobalt, navy, name: nameBlue, gold, goldLight, ink, muted } = PRINT;

const BACKGROUND = `<svg xmlns="http://www.w3.org/2000/svg" width="630" height="888" viewBox="0 0 630 888" style="position:absolute;left:0;top:0;">
  <defs>
    <linearGradient id="badgeBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${navy}"/><stop offset="1" stop-color="${cobalt}"/></linearGradient>
    <linearGradient id="badgeGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E39A12"/><stop offset="0.5" stop-color="${goldLight}"/><stop offset="1" stop-color="#E39A12"/></linearGradient>
    <linearGradient id="badgeSilver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C3CAD8"/><stop offset="1" stop-color="#F4F6FA"/></linearGradient>
  </defs>
  <path d="M0 208L170 274L0 370Z" fill="url(#badgeSilver)"/>
  <path d="M630 208L460 274L630 370Z" fill="url(#badgeSilver)"/>
  <path d="M0 0H630V150L315 300L0 150Z" fill="url(#badgeBlue)"/>
  <path d="M0 162L315 312L630 162V198L315 320L0 198Z" fill="url(#badgeGold)"/>
  <rect x="0" y="744" width="630" height="8" fill="url(#badgeGold)"/>
  <rect x="0" y="752" width="630" height="84" fill="url(#badgeBlue)"/>
</svg>`;

export function buildBadgeHTML({ delegateName, country, flagUrl, committee, committeeAbbr, eventDate, location, edition, verifyUrl, code }: BadgeData): string {
    const name = toTitleCase(delegateName);
    const where = [eventDate, location || 'Marrakech'].filter(Boolean).join(' · ');
    const seat = committee
        ? [committeeAbbr && committeeAbbr !== committee ? committeeAbbr : '', committee].filter(Boolean).join(' · ')
        : '';
    const line = (top: number, size: number, style: string, text: string) =>
        `<div data-fit="${size}" style="position:absolute;top:${top}px;left:35px;width:560px;height:${Math.round(size * 1.4)}px;line-height:${Math.round(size * 1.4)}px;text-align:center;white-space:nowrap;overflow:hidden;font-size:${size}px;${style}">${text}</div>`;

    return `
    <div class="badge" style="width:630px;height:888px;position:relative;overflow:hidden;background:#FFFFFF;font-family:${SANS};color:${ink};">
      ${BACKGROUND}
      <div style="position:absolute;top:22px;left:255px;width:120px;height:18px;border-radius:10px;background:#FFFFFF;"></div>
      <div style="position:absolute;top:52px;left:0;width:630px;padding-left:4px;text-align:center;font-family:${TITLE};font-weight:700;font-size:54px;line-height:64px;letter-spacing:8px;color:#FFFFFF;">MYIMUN</div>
      <div style="position:absolute;top:118px;left:0;width:630px;padding-left:4px;text-align:center;font-weight:800;font-size:15px;line-height:20px;letter-spacing:4px;color:${goldLight};">MODEL UNITED NATIONS</div>
      ${medallion(227, 176, 176)}

      ${line(352, 50, `font-family:${SCRIPT};color:${nameBlue};`, escapeHtml(name))}
      <div style="position:absolute;top:425px;left:70px;width:490px;height:2px;background:${ink};"></div>

      ${country ? `
      ${flagUrl ? `<img src="${escapeHtml(flagUrl)}" alt="" crossorigin="anonymous" style="position:absolute;top:436px;left:283px;width:64px;height:43px;border:1px solid #E5E7EB;" />` : ''}
      ${line(flagUrl ? 484 : 450, 28, 'font-weight:700;', escapeHtml(country))}`
        : `<div style="position:absolute;top:468px;left:0;width:630px;text-align:center;font-size:14px;font-weight:600;letter-spacing:3px;color:${muted};">DELEGATION TO BE ASSIGNED</div>`}
      ${seat ? line(528, 18, `font-weight:700;color:${cobalt};`, escapeHtml(seat)) : ''}

      ${qrImage(verifyUrl || SAMPLE_VERIFY_URL, 'position:absolute;left:250px;top:568px;width:130px;height:130px;')}
      <div style="position:absolute;top:707px;left:0;width:630px;padding-left:2px;text-align:center;font-size:10px;font-weight:700;letter-spacing:3px;color:${cobalt};">SCAN TO VERIFY</div>
      <div style="position:absolute;top:723px;left:0;width:630px;text-align:center;font-size:11px;font-weight:600;color:${muted};">${code ? escapeHtml(code) : 'SAMPLE'}</div>

      <div style="position:absolute;top:771px;left:0;width:630px;padding-left:9px;text-align:center;color:#FFFFFF;font-size:36px;line-height:46px;font-weight:800;letter-spacing:9px;">DELEGATE</div>
      ${line(843, 13, 'font-weight:700;', escapeHtml(where))}
      <div style="position:absolute;top:864px;left:0;width:630px;text-align:center;font-size:10px;font-weight:700;letter-spacing:3px;color:${gold};">${edition != null ? `${ordinal(edition).toUpperCase()} EDITION` : 'ONE WORLD, ONE FUTURE'}</div>
    </div>`;
}
