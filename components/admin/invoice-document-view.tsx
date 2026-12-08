'use client';

import Image from 'next/image';

import { formatUgx } from '@/lib/format-ugx';
import { INVOICE_ISSUER } from '@/lib/invoices/types';
import { cn } from '@/lib/utils';

export type InvoiceDocumentViewModel = {
  documentType: 'invoice' | 'receipt';
  documentNumber: string | null;
  status: 'draft' | 'issued' | 'paid' | 'void';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  issueDate: string | null;
  dueDate: string | null;
  paidAt: string | null;
  paymentMethod: string | null;
  paymentReference: string;
  notes: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  linkedInvoiceId?: string | null;
  lines: Array<{
    description: string;
    sku: string | null;
    quantity: number;
    unitAmount: number;
    lineDiscountAmount: number;
    lineTotalAmount: number;
  }>;
};

type Props = {
  doc: InvoiceDocumentViewModel;
  className?: string;
};

function formatPaidAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function InvoiceDocumentView({ doc, className }: Props) {
  const title = doc.documentType === 'receipt' ? 'Receipt' : 'Invoice';

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-2xl border border-[#E6E0D4] bg-[#FFFEFB] text-[#14241C]',
        'shadow-[0_24px_60px_rgba(20,36,28,0.08)] print:shadow-none',
        className,
      )}
    >
      <div className="h-[5px] w-full bg-[#0F7A66]" />

      {doc.status === 'void' ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        >
          <span className="-rotate-12 text-7xl font-black tracking-[0.28em] text-[#C2410C]/15">
            VOID
          </span>
        </div>
      ) : null}

      <div className="bg-[#F6F3EC]/90 px-6 pb-6 pt-7 md:px-10 md:pb-7 md:pt-8">
        <header className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#14241C] shadow-sm ring-1 ring-black/10">
              <Image
                src="/web-app-manifest-192x192.png"
                alt={`${INVOICE_ISSUER.name} logo`}
                width={44}
                height={44}
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight text-[#14241C]">
                {INVOICE_ISSUER.name}
              </p>
              <p className="mt-1 text-[13px] text-[#5F6F66]">{INVOICE_ISSUER.address}</p>
              <p className="text-[13px] text-[#5F6F66]">{INVOICE_ISSUER.email}</p>
              {INVOICE_ISSUER.phone ? (
                <p className="text-[13px] text-[#5F6F66]">{INVOICE_ISSUER.phone}</p>
              ) : null}
            </div>
          </div>

          <div className="md:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0B5E4F]">
              {title}
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#14241C]">
              {doc.documentNumber ?? 'Draft'}
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#8A968E]">
              {doc.status}
            </p>
          </div>
        </header>
      </div>

      <div className="h-px w-full bg-[#B8956C]/70" />

      <div className="space-y-8 px-6 py-7 md:px-10 md:py-9">
        <section className="grid gap-8 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A968E]">
              Bill to
            </p>
            <p className="mt-2 text-base font-semibold text-[#14241C]">
              {doc.customerName || '—'}
            </p>
            {doc.customerEmail ? (
              <p className="mt-1 text-sm text-[#5F6F66]">{doc.customerEmail}</p>
            ) : null}
            {doc.customerPhone ? (
              <p className="text-sm text-[#5F6F66]">{doc.customerPhone}</p>
            ) : null}
            {doc.customerAddress ? (
              <p className="mt-1 whitespace-pre-wrap text-sm text-[#5F6F66]">
                {doc.customerAddress}
              </p>
            ) : null}
          </div>

          <div className="space-y-2.5 sm:justify-self-end sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A968E]">
              Details
            </p>
            {doc.issueDate ? (
              <div className="flex justify-between gap-8 text-sm sm:justify-end">
                <span className="text-[#8A968E]">Issue date</span>
                <span className="tabular-nums text-[#14241C]">{doc.issueDate}</span>
              </div>
            ) : null}
            {doc.dueDate ? (
              <div className="flex justify-between gap-8 text-sm sm:justify-end">
                <span className="text-[#8A968E]">Due date</span>
                <span className="tabular-nums text-[#14241C]">{doc.dueDate}</span>
              </div>
            ) : null}
            <div className="flex justify-between gap-8 text-sm sm:justify-end">
              <span className="text-[#8A968E]">Currency</span>
              <span className="text-[#14241C]">UGX</span>
            </div>
          </div>
        </section>

        <div className="overflow-x-auto rounded-xl ring-1 ring-[#E6E0D4]">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="bg-[#14241C] text-left text-[11px] uppercase tracking-[0.14em] text-white">
                <th className="px-4 py-3 font-medium first:rounded-tl-xl">Description</th>
                <th className="px-3 py-3 text-right font-medium">Qty</th>
                <th className="px-3 py-3 text-right font-medium">Unit</th>
                <th className="px-4 py-3 text-right font-medium last:rounded-tr-xl">Total</th>
              </tr>
            </thead>
            <tbody>
              {doc.lines.map((line, index) => (
                <tr
                  key={`${line.description}-${index}`}
                  className={cn(
                    'align-top border-t border-[#E6E0D4]/80',
                    index % 2 === 1 ? 'bg-[#F6F3EC]/70' : 'bg-transparent',
                  )}
                >
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[#14241C]">{line.description}</p>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-[#8A968E]">
                      {line.sku ? <span>SKU {line.sku}</span> : null}
                      {line.lineDiscountAmount > 0 ? (
                        <span>Disc. {formatUgx(line.lineDiscountAmount)}</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-[#5F6F66]">
                    {line.quantity}
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-[#5F6F66]">
                    {formatUgx(line.unitAmount)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#14241C]">
                    {formatUgx(line.lineTotalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="ml-auto w-full max-w-xs space-y-2.5 text-sm">
          <div className="flex justify-between gap-6 text-[#5F6F66]">
            <span>Subtotal</span>
            <span className="tabular-nums text-[#14241C]">{formatUgx(doc.subtotalAmount)}</span>
          </div>
          {doc.discountAmount > 0 ? (
            <div className="flex justify-between gap-6 text-[#8A968E]">
              <span>Discount</span>
              <span className="tabular-nums text-[#14241C]">
                − {formatUgx(doc.discountAmount)}
              </span>
            </div>
          ) : null}
          {doc.taxAmount > 0 ? (
            <div className="flex justify-between gap-6 text-[#5F6F66]">
              <span>Tax</span>
              <span className="tabular-nums text-[#14241C]">{formatUgx(doc.taxAmount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between gap-6 rounded-lg bg-[#0F7A66] px-3.5 py-3 text-[15px] font-semibold text-white">
            <span>Total</span>
            <span className="tabular-nums">{formatUgx(doc.totalAmount)}</span>
          </div>
        </section>

        {(doc.paymentMethod || doc.paymentReference || doc.paidAt) && (
          <section className="border-t border-[#E6E0D4] pt-6 text-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A968E]">
              Payment
            </p>
            {doc.paymentMethod ? (
              <p className="mt-2 capitalize text-[#14241C]">
                {doc.paymentMethod.replace(/_/g, ' ')}
              </p>
            ) : null}
            {doc.paymentReference ? (
              <p className="text-[#5F6F66]">Ref: {doc.paymentReference}</p>
            ) : null}
            {doc.paidAt ? (
              <p className="text-[#8A968E]">Paid {formatPaidAt(doc.paidAt)}</p>
            ) : null}
          </section>
        )}

        {doc.notes ? (
          <section className="border-t border-[#E6E0D4] pt-6 text-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A968E]">
              Notes
            </p>
            <p className="mt-2 whitespace-pre-wrap text-[#5F6F66]">{doc.notes}</p>
          </section>
        ) : null}

        <footer className="border-t border-[#E6E0D4] pt-5">
          <p className="text-sm font-semibold text-[#0B5E4F]">Thank you for your business</p>
          <p className="mt-1 text-xs text-[#8A968E]">
            {INVOICE_ISSUER.name} · {INVOICE_ISSUER.email} · {INVOICE_ISSUER.address}
          </p>
        </footer>
      </div>
    </article>
  );
}
