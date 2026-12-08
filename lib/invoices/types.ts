export const ADMIN_INVOICE_DOCUMENT_TYPES = ['invoice', 'receipt'] as const;
export type AdminInvoiceDocumentType = (typeof ADMIN_INVOICE_DOCUMENT_TYPES)[number];

export const ADMIN_INVOICE_STATUSES = ['draft', 'issued', 'paid', 'void'] as const;
export type AdminInvoiceStatus = (typeof ADMIN_INVOICE_STATUSES)[number];

export const ADMIN_INVOICE_PAYMENT_METHODS = [
  'cash',
  'mobile_money',
  'bank_transfer',
  'card',
  'other',
] as const;
export type AdminInvoicePaymentMethod = (typeof ADMIN_INVOICE_PAYMENT_METHODS)[number];

export function isAdminInvoiceDocumentType(value: string): value is AdminInvoiceDocumentType {
  return (ADMIN_INVOICE_DOCUMENT_TYPES as readonly string[]).includes(value);
}

export function isAdminInvoiceStatus(value: string): value is AdminInvoiceStatus {
  return (ADMIN_INVOICE_STATUSES as readonly string[]).includes(value);
}

export function isAdminInvoicePaymentMethod(value: string): value is AdminInvoicePaymentMethod {
  return (ADMIN_INVOICE_PAYMENT_METHODS as readonly string[]).includes(value);
}

export type AdminInvoiceLineItem = {
  id: string;
  invoiceId: string;
  sortOrder: number;
  productId: string | null;
  description: string;
  sku: string | null;
  quantity: number;
  unitAmount: number;
  lineDiscountAmount: number;
  lineTotalAmount: number;
  createdAt: Date;
};

export type AdminInvoice = {
  id: string;
  documentType: AdminInvoiceDocumentType;
  documentNumber: string | null;
  status: AdminInvoiceStatus;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: 'UGX';
  issueDate: string | null;
  dueDate: string | null;
  paidAt: Date | null;
  paymentMethod: AdminInvoicePaymentMethod | null;
  paymentReference: string;
  notes: string;
  internalNotes: string;
  linkedInvoiceId: string | null;
  emailedAt: Date | null;
  emailTo: string;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, unknown>;
  lines: AdminInvoiceLineItem[];
};

export type AdminInvoiceLineInput = {
  id?: string;
  productId?: string | null;
  description: string;
  sku?: string | null;
  quantity: number;
  unitAmount: number;
  lineDiscountAmount?: number;
};

export type AdminInvoiceUpsertInput = {
  documentType: AdminInvoiceDocumentType;
  customerId?: string | null;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  discountAmount?: number;
  taxAmount?: number;
  issueDate?: string | null;
  dueDate?: string | null;
  paymentMethod?: AdminInvoicePaymentMethod | null;
  paymentReference?: string;
  notes?: string;
  internalNotes?: string;
  lines: AdminInvoiceLineInput[];
};

export type AdminInvoiceListFilters = {
  documentType?: AdminInvoiceDocumentType | 'all';
  status?: AdminInvoiceStatus | 'all';
  search?: string;
  from?: string | null;
  to?: string | null;
  limit?: number;
  offset?: number;
};

export type AdminInvoiceStats = {
  total: number;
  draft: number;
  issued: number;
  paid: number;
  void: number;
  draftTotal: number;
  issuedTotal: number;
  paidTotal: number;
};

export const INVOICE_ISSUER = {
  name: 'MyGarage',
  email: 'support@mygarage.ug',
  address: 'Kampala, Uganda',
  phone: '',
} as const;
