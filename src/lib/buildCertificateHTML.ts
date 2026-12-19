/**
 * MYIMUN participation certificate, 1200×849 (A4 landscape): blue chevron
 * header with gold bands, emblem medallion, two signatories and a QR code that
 * opens the public verification page. The official stamp, without a signature
 * (/assets/certificate/cachet.png), sits above the Director General only; signing is by hand.
 */

import { escapeHtml, toTitleCase } from './html';
import { buildAwardHTML } from './buildAwardHTML';
import type { CertificateType } from './awards';
import { CACHET, DIRECTOR, EMBLEM_BLUE, PRESIDENT, PRINT, SAMPLE_VERIFY_URL, SCRIPT, SERIF, TITLE, medallion, ordinal, qrImage } from './certificateArt';

export interface CertificateData {
    delegateName: string;
    eventDate: string;
    /** President of MYIMUN. */
    signatory?: string;
    /** Director General. */
    director?: string;
    /** City printed after the date (default "Marrakech"). */
    location?: string;
    edition?: number;
    /** Participation by default; an award uses the award design. */
    type?: CertificateType;
    committee?: string;
    country?: string;
    /** When set, downloading records the certificate and prints its real QR code. */
    registrationId?: number;
    verifyUrl?: string;
    code?: string;
}

const { cobalt, navy, name: nameBlue, gold, goldLight, ink, muted } = PRINT;

/* Header shapes: blue chevron, gold band, silver side wedges, gold frame. */
const BACKGROUND = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="849" viewBox="0 0 1200 849" style="position:absolute;left:0;top:0;">
  <defs>
    <linearGradient id="certBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${navy}"/><stop offset="1" stop-color="${cobalt}"/></linearGradient>
    <linearGradient id="certGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E39A12"/><stop offset="0.5" stop-color="${goldLight}"/><stop offset="1" stop-color="#E39A12"/></linearGradient>
    <linearGradient id="certSilver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C3CAD8"/><stop offset="1" stop-color="#F4F6FA"/></linearGradient>
  </defs>
  <path d="M16 170L430 344L16 500Z" fill="url(#certSilver)"/>
  <path d="M1184 170L770 344L1184 500Z" fill="url(#certSilver)"/>
  <path d="M16 16H1184V88L600 376L16 88Z" fill="url(#certBlue)"/>
  <path d="M16 106L600 394L1184 106V158L600 404L16 158Z" fill="url(#certGold)"/>
  <rect x="9" y="9" width="1182" height="831" fill="none" stroke="${gold}" stroke-width="4"/>
  <rect x="16" y="16" width="1168" height="817" fill="none" stroke="${gold}" stroke-width="1"/>
</svg>`;

export function buildCertificateHTML(data: CertificateData): string {
    if (data.type && data.type !== 'participation') return buildAwardHTML(data.type, data);
    const {
    delegateName,
    eventDate,
    signatory,
    director,
    location,
    edition,
    verifyUrl,
    code,
    committee,
    country,
    } = data;
    const name = toTitleCase(delegateName);
    const conference = `${edition != null ? `${ordinal(edition)} ` : ''}Moroccan Youth International Model UN`;

    const role = country ? ` while representing ${escapeHtml(country)}` : '';
    const where = committee ? `in the ${escapeHtml(committee)} ` : '';
    const body = (top: number, text: string) =>
        `<div data-fit="20.5" style="position:absolute;top:${top}px;left:100px;width:1000px;height:29px;line-height:29px;text-align:center;white-space:nowrap;overflow:hidden;font-size:20.5px;">${text}</div>`;

    const signature = (left: number, person: string, role: string) => `
      <div style="position:absolute;left:${left}px;top:764px;width:260px;height:2px;background:${ink};"></div>
      <div data-fit="20" style="position:absolute;left:${left}px;top:770px;width:260px;height:24px;line-height:24px;text-align:center;white-space:nowrap;overflow:hidden;font-weight:700;font-size:20px;color:${nameBlue};">${escapeHtml(person)}</div>
      <div style="position:absolute;left:${left}px;top:796px;width:260px;text-align:center;font-size:14px;font-weight:700;color:${ink};">${role}</div>`;

    return `
    <div class="cert" style="width:1200px;height:849px;position:relative;overflow:hidden;background:#FFFFFF;color:${ink};font-family:${SERIF};font-weight:600;">
      <img src="${EMBLEM_BLUE}" alt="" style="position:absolute;left:380px;top:380px;width:440px;height:440px;opacity:0.07;" />
      ${BACKGROUND}

      <div style="position:absolute;top:38px;left:0;width:1200px;padding-left:8px;text-align:center;font-family:${TITLE};font-weight:700;font-size:68px;line-height:80px;letter-spacing:8px;color:#FFFFFF;">CERTIFICATE</div>
      <div style="position:absolute;top:128px;left:0;width:1200px;padding-left:5px;text-align:center;font-weight:800;font-size:24px;line-height:30px;letter-spacing:5px;color:${goldLight};">OF PARTICIPATION</div>
      ${medallion(488, 186, 224)}

      <div style="position:absolute;top:426px;left:0;width:1200px;text-align:center;font-size:20px;letter-spacing:2px;color:${ink};">THIS CERTIFICATE IS PRESENTED TO</div>
      <div data-fit="58" style="position:absolute;top:452px;left:150px;width:900px;height:76px;line-height:76px;text-align:center;white-space:nowrap;overflow:hidden;font-family:${SCRIPT};font-weight:400;font-size:58px;color:${nameBlue};">${escapeHtml(name)}</div>
      <div style="position:absolute;top:531px;left:220px;width:760px;height:2px;background:${ink};"></div>

      ${body(542, `For showcasing outstanding negotiation and leadership skills${role}`)}
      ${body(571, `${where || 'during the Diplomatic Simulation of the United Nations '}at the ${conference}`)}
      <div style="position:absolute;top:610px;left:100px;width:1000px;text-align:center;font-size:19px;">Held in ${escapeHtml(location || 'Marrakech')}, <b style="color:${nameBlue};">${escapeHtml(eventDate)}</b></div>

      ${signature(94, signatory || PRESIDENT, 'President of MYIMUN')}
      <img src="${CACHET}" alt="Official stamp" style="position:absolute;left:918px;top:646px;width:116px;height:116px;" />
      ${signature(846, director || DIRECTOR, 'Director General')}

      ${qrImage(verifyUrl || SAMPLE_VERIFY_URL, 'position:absolute;left:541px;top:650px;width:118px;height:118px;')}
      <div style="position:absolute;top:778px;left:450px;width:300px;text-align:center;font-size:10px;font-weight:700;letter-spacing:3px;color:${cobalt};">SCAN TO VERIFY</div>
      <div style="position:absolute;top:795px;left:450px;width:300px;text-align:center;font-size:11px;font-weight:600;color:${muted};">${code ? `ID ${escapeHtml(code)}` : 'SAMPLE'}</div>
    </div>`;
}
