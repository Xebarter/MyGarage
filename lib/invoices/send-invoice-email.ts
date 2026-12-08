import { Resend } from 'resend';

import { formatUgx } from '@/lib/format-ugx';
import { buildInvoicePdf } from '@/lib/invoices/build-invoice-pdf';
import { INVOICE_ISSUER, type AdminInvoice } from '@/lib/invoices/types';

function fromAddress(): string {
  const configured = process.env.INVOICE_FROM_EMAIL?.trim();
  if (configured) return configured;
  return 'MyGarage Invoices <onboarding@resend.dev>';
}

export async function sendInvoiceEmail(
  invoice: AdminInvoice,
  toOverride?: string,
): Promise<{ to: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured');
  }

  const to = (toOverride?.trim() || invoice.customerEmail.trim()).toLowerCase();
  if (!to || !to.includes('@')) {
    throw new Error('A valid customer email is required to send this document');
  }

  const pdf = await buildInvoicePdf(invoice);
  const label = invoice.documentType === 'receipt' ? 'Receipt' : 'Invoice';
  const number = invoice.documentNumber ?? 'DRAFT';
  const subject = `${label} ${number} from ${INVOICE_ISSUER.name}`;

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: fromAddress(),
    to: [to],
    subject,
    html: `
      <div style="font-family: Georgia, 'Times New Roman', serif; color: #14241C; line-height: 1.55; max-width: 560px;">
        <div style="height:4px;background:#0F7A66;border-radius:2px;margin-bottom:20px;"></div>
        <p style="margin:0 0 4px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#0B5E4F;font-family:Arial,sans-serif;">${INVOICE_ISSUER.name}</p>
        <p style="margin:0 0 18px;font-size:22px;font-weight:700;">${label} ${number}</p>
        <p style="font-family:Arial,sans-serif;font-size:15px;">Hello ${invoice.customerName || 'there'},</p>
        <p style="font-family:Arial,sans-serif;font-size:15px;">Please find your ${label.toLowerCase()} attached as a PDF.</p>
        <p style="font-family:Arial,sans-serif;font-size:15px;background:#F6F3EC;padding:12px 14px;border-radius:8px;"><strong>Total due:</strong> ${formatUgx(invoice.totalAmount)}</p>
        <p style="font-family:Arial,sans-serif;font-size:14px;color:#5F6F66;">Questions? Reply to this email or contact ${INVOICE_ISSUER.email}.</p>
        <p style="font-family:Arial,sans-serif;color:#8A968E;font-size:12px;margin-top:28px;border-top:1px solid #E6E0D4;padding-top:14px;">${INVOICE_ISSUER.name} · ${INVOICE_ISSUER.address}</p>
      </div>
    `,
    attachments: [
      {
        filename: `${(invoice.documentNumber ?? invoice.id).replace(/[^\w.-]+/g, '_')}.pdf`,
        content: pdf,
      },
    ],
  });

  if (error) {
    throw new Error(error.message || 'Failed to send email via Resend');
  }

  return { to };
}
