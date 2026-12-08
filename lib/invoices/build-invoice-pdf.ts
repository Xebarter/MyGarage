import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';

import { formatUgx } from '@/lib/format-ugx';
import { INVOICE_ISSUER, type AdminInvoice } from '@/lib/invoices/types';

/** Brand palette — emerald + ivory, aligned with MyGarage UI. */
const C = {
  ink: '#14241C',
  muted: '#5F6F66',
  soft: '#8A968E',
  line: '#E6E0D4',
  wash: '#F6F3EC',
  paper: '#FFFEFB',
  brand: '#0F7A66',
  brandDeep: '#0B5E4F',
  gold: '#B8956C',
  danger: '#C2410C',
  white: '#FFFFFF',
} as const;

const LOGO_CANDIDATES = [
  'web-app-manifest-192x192.png',
  'web-app-manifest-512x512.png',
] as const;

let cachedLogo: Buffer | null | undefined;

async function loadLogo(): Promise<Buffer | null> {
  if (cachedLogo !== undefined) return cachedLogo;
  for (const name of LOGO_CANDIDATES) {
    try {
      cachedLogo = await readFile(join(process.cwd(), 'public', name));
      return cachedLogo;
    } catch {
      // try next candidate
    }
  }
  cachedLogo = null;
  return null;
}

function titleFor(doc: AdminInvoice): string {
  return doc.documentType === 'receipt' ? 'Receipt' : 'Invoice';
}

function statusLabel(status: AdminInvoice['status']): string {
  return status.replace(/_/g, ' ');
}

function formatPaymentMethod(method: string): string {
  return method.replace(/_/g, ' ');
}

function formatPaidAt(date: Date): string {
  try {
    return date.toLocaleString('en-UG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return date.toISOString();
  }
}

function ensureSpace(doc: PDFKit.PDFDocument, y: number, needed: number): number {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (y + needed <= bottom) return y;
  doc.addPage();
  return doc.page.margins.top;
}

export async function buildInvoicePdf(invoice: AdminInvoice): Promise<Buffer> {
  const logo = await loadLogo();

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: {
        Title: `${titleFor(invoice)} ${invoice.documentNumber ?? 'Draft'}`,
        Author: INVOICE_ISSUER.name,
        Subject: `${titleFor(invoice)} for ${invoice.customerName || 'customer'}`,
        Creator: INVOICE_ISSUER.name,
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const pageWidth = right - left;
    const topBarH = 5;

    // Top brand bar
    doc.save();
    doc.rect(0, 0, doc.page.width, topBarH).fill(C.brand);
    doc.restore();

    // Soft header wash
    doc.save();
    doc.rect(0, topBarH, doc.page.width, 118).fill(C.wash);
    doc.restore();

    const headerTop = topBarH + 22;
    const logoSize = 44;

    if (logo) {
      doc.image(logo, left, headerTop, {
        width: logoSize,
        height: logoSize,
      });
    } else {
      doc.save();
      doc.roundedRect(left, headerTop, logoSize, logoSize, 8).fill(C.ink);
      doc
        .fillColor(C.white)
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('MG', left, headerTop + 14, { width: logoSize, align: 'center' });
      doc.restore();
    }

    const brandX = left + logoSize + 14;
    doc
      .fillColor(C.ink)
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(INVOICE_ISSUER.name, brandX, headerTop + 2, { characterSpacing: 0.2 });
    doc
      .fillColor(C.muted)
      .font('Helvetica')
      .fontSize(9)
      .text(INVOICE_ISSUER.address, brandX, headerTop + 24);
    doc.text(INVOICE_ISSUER.email, brandX, headerTop + 36);
    if (INVOICE_ISSUER.phone) {
      doc.text(INVOICE_ISSUER.phone, brandX, headerTop + 48);
    }

    const metaWidth = 210;
    const metaX = right - metaWidth;
    doc
      .fillColor(C.brandDeep)
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(titleFor(invoice).toUpperCase(), metaX, headerTop - 2, {
        width: metaWidth,
        align: 'right',
        characterSpacing: 1.4,
      });
    doc
      .fillColor(C.ink)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(invoice.documentNumber ?? 'DRAFT', metaX, headerTop + 28, {
        width: metaWidth,
        align: 'right',
      });
    doc
      .fillColor(C.soft)
      .font('Helvetica')
      .fontSize(9)
      .text(statusLabel(invoice.status).toUpperCase(), metaX, headerTop + 46, {
        width: metaWidth,
        align: 'right',
        characterSpacing: 0.8,
      });

    // Gold accent under header
    doc
      .moveTo(left, topBarH + 118)
      .lineTo(right, topBarH + 118)
      .strokeColor(C.gold)
      .lineWidth(1)
      .stroke();

    let y = topBarH + 140;

    // Bill to + dates
    const colGap = 24;
    const colW = (pageWidth - colGap) / 2;

    doc
      .fillColor(C.soft)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('BILL TO', left, y, { characterSpacing: 1.2 });
    doc
      .fillColor(C.soft)
      .text('DETAILS', left + colW + colGap, y, { characterSpacing: 1.2 });

    y += 14;
    doc
      .fillColor(C.ink)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(invoice.customerName || '—', left, y, { width: colW });

    const detailRows: Array<[string, string]> = [];
    if (invoice.issueDate) detailRows.push(['Issue date', invoice.issueDate]);
    if (invoice.dueDate) detailRows.push(['Due date', invoice.dueDate]);
    detailRows.push(['Currency', 'UGX']);
    if (invoice.linkedInvoiceId) {
      detailRows.push(['Linked invoice', invoice.linkedInvoiceId.slice(0, 12) + '…']);
    }

    let detailY = y;
    for (const [label, value] of detailRows) {
      doc
        .fillColor(C.soft)
        .font('Helvetica')
        .fontSize(8.5)
        .text(label, left + colW + colGap, detailY, { width: 72 });
      doc
        .fillColor(C.ink)
        .font('Helvetica')
        .fontSize(9)
        .text(value, left + colW + colGap + 76, detailY, {
          width: colW - 76,
          align: 'right',
        });
      detailY += 14;
    }

    y += 16;
    doc.fillColor(C.muted).font('Helvetica').fontSize(9);
    if (invoice.customerEmail) {
      doc.text(invoice.customerEmail, left, y, { width: colW });
      y += 12;
    }
    if (invoice.customerPhone) {
      doc.text(invoice.customerPhone, left, y, { width: colW });
      y += 12;
    }
    if (invoice.customerAddress) {
      const h = doc.heightOfString(invoice.customerAddress, { width: colW });
      doc.text(invoice.customerAddress, left, y, { width: colW });
      y += h + 4;
    }

    y = Math.max(y, detailY) + 18;

    // Line items table
    const cols = {
      desc: left,
      qty: left + pageWidth * 0.52,
      unit: left + pageWidth * 0.62,
      disc: left + pageWidth * 0.75,
      total: left + pageWidth * 0.86,
    };
    const widths = {
      desc: pageWidth * 0.5,
      qty: pageWidth * 0.08,
      unit: pageWidth * 0.11,
      disc: pageWidth * 0.09,
      total: pageWidth * 0.14,
    };

    const drawTableHeader = (atY: number) => {
      doc.save();
      doc.roundedRect(left, atY, pageWidth, 26, 4).fill(C.ink);
      doc.restore();
      const textY = atY + 8;
      doc.fillColor(C.white).font('Helvetica-Bold').fontSize(8);
      doc.text('DESCRIPTION', cols.desc + 10, textY, {
        width: widths.desc - 10,
        characterSpacing: 0.8,
      });
      doc.text('QTY', cols.qty, textY, { width: widths.qty, align: 'right' });
      doc.text('UNIT', cols.unit, textY, { width: widths.unit, align: 'right' });
      doc.text('DISC.', cols.disc, textY, { width: widths.disc, align: 'right' });
      doc.text('TOTAL', cols.total, textY, { width: widths.total - 4, align: 'right' });
      return atY + 34;
    };

    y = drawTableHeader(y);

    invoice.lines.forEach((line, index) => {
      const desc = line.description || '—';
      const sku = line.sku ? `SKU ${line.sku}` : '';
      const descBlock = sku ? `${desc}\n${sku}` : desc;
      const descHeight = doc.heightOfString(descBlock, {
        width: widths.desc - 14,
        lineGap: 2,
      });
      const rowH = Math.max(28, descHeight + 14);

      y = ensureSpace(doc, y, rowH + 8);
      if (y === doc.page.margins.top) {
        y = drawTableHeader(y);
      }

      if (index % 2 === 1) {
        doc.save();
        doc.rect(left, y - 4, pageWidth, rowH).fill(C.wash);
        doc.restore();
      }

      doc
        .fillColor(C.ink)
        .font('Helvetica')
        .fontSize(9.5)
        .text(desc, cols.desc + 10, y, { width: widths.desc - 14 });
      if (sku) {
        doc
          .fillColor(C.soft)
          .font('Helvetica')
          .fontSize(8)
          .text(sku, cols.desc + 10, y + doc.heightOfString(desc, { width: widths.desc - 14 }) + 2, {
            width: widths.desc - 14,
          });
      }

      const numY = y;
      doc.fillColor(C.ink).font('Helvetica').fontSize(9);
      doc.text(String(line.quantity), cols.qty, numY, { width: widths.qty, align: 'right' });
      doc.text(formatUgx(line.unitAmount), cols.unit, numY, {
        width: widths.unit,
        align: 'right',
      });
      doc.text(
        line.lineDiscountAmount > 0 ? formatUgx(line.lineDiscountAmount) : '—',
        cols.disc,
        numY,
        { width: widths.disc, align: 'right' },
      );
      doc
        .font('Helvetica-Bold')
        .text(formatUgx(line.lineTotalAmount), cols.total, numY, {
          width: widths.total - 4,
          align: 'right',
        });

      y += rowH;
    });

    // Divider
    y += 6;
    doc
      .moveTo(left, y)
      .lineTo(right, y)
      .strokeColor(C.line)
      .lineWidth(0.8)
      .stroke();
    y += 16;

    // Totals panel
    const totalsW = 230;
    const totalsX = right - totalsW;
    y = ensureSpace(doc, y, 120);

    const writeTotalRow = (
      label: string,
      value: string,
      opts?: { emphasize?: boolean; muted?: boolean },
    ) => {
      if (opts?.emphasize) {
        doc.save();
        doc.roundedRect(totalsX - 10, y - 6, totalsW + 10, 28, 5).fill(C.brand);
        doc.restore();
        doc
          .fillColor(C.white)
          .font('Helvetica-Bold')
          .fontSize(10)
          .text(label, totalsX, y + 2, { width: totalsW * 0.4 });
        doc.text(value, totalsX + totalsW * 0.35, y + 2, {
          width: totalsW * 0.65 - 4,
          align: 'right',
        });
        y += 34;
        return;
      }

      doc
        .fillColor(opts?.muted ? C.soft : C.muted)
        .font('Helvetica')
        .fontSize(9.5)
        .text(label, totalsX, y, { width: totalsW * 0.4 });
      doc
        .fillColor(C.ink)
        .font('Helvetica')
        .fontSize(9.5)
        .text(value, totalsX + totalsW * 0.35, y, {
          width: totalsW * 0.65 - 4,
          align: 'right',
        });
      y += 16;
    };

    writeTotalRow('Subtotal', formatUgx(invoice.subtotalAmount));
    if (invoice.discountAmount > 0) {
      writeTotalRow('Discount', `− ${formatUgx(invoice.discountAmount)}`, { muted: true });
    }
    if (invoice.taxAmount > 0) {
      writeTotalRow('Tax', formatUgx(invoice.taxAmount));
    }
    writeTotalRow('Total', formatUgx(invoice.totalAmount), { emphasize: true });

    // Payment + notes
    const hasPayment = Boolean(
      invoice.paymentMethod || invoice.paymentReference || invoice.paidAt,
    );
    if (hasPayment || invoice.notes) {
      y = ensureSpace(doc, y + 8, 80);
      y += 8;

      if (hasPayment) {
        doc
          .fillColor(C.soft)
          .font('Helvetica-Bold')
          .fontSize(8)
          .text('PAYMENT', left, y, { characterSpacing: 1.2 });
        y += 14;
        doc.fillColor(C.ink).font('Helvetica').fontSize(9.5);
        if (invoice.paymentMethod) {
          doc.text(`Method  ·  ${formatPaymentMethod(invoice.paymentMethod)}`, left, y, {
            width: pageWidth * 0.55,
          });
          y += 13;
        }
        if (invoice.paymentReference) {
          doc.text(`Reference  ·  ${invoice.paymentReference}`, left, y, {
            width: pageWidth * 0.55,
          });
          y += 13;
        }
        if (invoice.paidAt) {
          doc
            .fillColor(C.muted)
            .text(`Paid  ·  ${formatPaidAt(invoice.paidAt)}`, left, y, {
              width: pageWidth * 0.55,
            });
          y += 13;
        }
        y += 8;
      }

      if (invoice.notes) {
        y = ensureSpace(doc, y, 60);
        doc
          .fillColor(C.soft)
          .font('Helvetica-Bold')
          .fontSize(8)
          .text('NOTES', left, y, { characterSpacing: 1.2 });
        y += 14;
        doc
          .fillColor(C.muted)
          .font('Helvetica')
          .fontSize(9.5)
          .text(invoice.notes, left, y, { width: pageWidth, lineGap: 2 });
        y += doc.heightOfString(invoice.notes, { width: pageWidth, lineGap: 2 }) + 8;
      }
    }

    // Footer — keep clear of body content
    const footerY = doc.page.height - 52;
    if (y > footerY - 12) {
      doc.addPage();
    }
    doc
      .moveTo(left, footerY)
      .lineTo(right, footerY)
      .strokeColor(C.line)
      .lineWidth(0.7)
      .stroke();
    doc
      .fillColor(C.brandDeep)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('Thank you for your business', left, footerY + 12);
    doc
      .fillColor(C.soft)
      .font('Helvetica')
      .fontSize(8)
      .text(
        `${INVOICE_ISSUER.name}  ·  ${INVOICE_ISSUER.email}  ·  ${INVOICE_ISSUER.address}`,
        left,
        footerY + 26,
        { width: pageWidth, align: 'left' },
      );

    if (invoice.status === 'void') {
      doc.save();
      doc.rotate(-28, { origin: [doc.page.width / 2, doc.page.height / 2] });
      doc
        .font('Helvetica-Bold')
        .fontSize(84)
        .fillColor(C.danger)
        .opacity(0.12)
        .text('VOID', doc.page.width / 2 - 120, doc.page.height / 2 - 40, {
          characterSpacing: 8,
        });
      doc.restore();
    }

    doc.end();
  });
}
