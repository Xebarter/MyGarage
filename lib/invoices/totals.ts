import type { AdminInvoiceLineInput } from '@/lib/invoices/types';

export type ComputedInvoiceLine = {
  description: string;
  productId: string | null;
  sku: string | null;
  quantity: number;
  unitAmount: number;
  lineDiscountAmount: number;
  lineTotalAmount: number;
  sortOrder: number;
};

export type ComputedInvoiceTotals = {
  lines: ComputedInvoiceLine[];
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
};

function roundMoney(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

function roundQty(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
}

export function computeInvoiceTotals(
  lines: AdminInvoiceLineInput[],
  headerDiscount = 0,
  headerTax = 0,
): ComputedInvoiceTotals {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error('At least one line item is required');
  }

  const computedLines: ComputedInvoiceLine[] = lines.map((line, index) => {
    const description = String(line.description ?? '').trim();
    if (!description) throw new Error(`Line ${index + 1}: description is required`);

    const quantity = roundQty(Number(line.quantity));
    if (!(quantity > 0)) throw new Error(`Line ${index + 1}: quantity must be greater than 0`);

    const unitAmount = roundMoney(Number(line.unitAmount));
    if (unitAmount < 0) throw new Error(`Line ${index + 1}: unit amount cannot be negative`);

    const lineDiscountAmount = roundMoney(Number(line.lineDiscountAmount ?? 0));
    if (lineDiscountAmount < 0) throw new Error(`Line ${index + 1}: discount cannot be negative`);

    const gross = roundMoney(quantity * unitAmount);
    if (lineDiscountAmount > gross) {
      throw new Error(`Line ${index + 1}: discount cannot exceed line total`);
    }

    return {
      description,
      productId: line.productId?.trim() ? line.productId.trim() : null,
      sku: line.sku?.trim() ? line.sku.trim() : null,
      quantity,
      unitAmount,
      lineDiscountAmount,
      lineTotalAmount: roundMoney(gross - lineDiscountAmount),
      sortOrder: index,
    };
  });

  const subtotalAmount = roundMoney(
    computedLines.reduce((sum, line) => sum + line.lineTotalAmount, 0),
  );
  const discountAmount = roundMoney(Number(headerDiscount) || 0);
  const taxAmount = roundMoney(Number(headerTax) || 0);

  if (discountAmount < 0) throw new Error('Document discount cannot be negative');
  if (taxAmount < 0) throw new Error('Tax cannot be negative');
  if (discountAmount > subtotalAmount) throw new Error('Document discount cannot exceed subtotal');

  const totalAmount = roundMoney(Math.max(0, subtotalAmount - discountAmount + taxAmount));

  return {
    lines: computedLines,
    subtotalAmount,
    discountAmount,
    taxAmount,
    totalAmount,
  };
}
