export type UserRole = 'admin' | 'staff';
export type UserStatus = 'active' | 'inactive';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

export interface CompanySettings {
  id: number;
  company_name: string;
  registration_no: string;
  email: string;
  phone: string;
  address: string;
  default_currency: string;
  default_tax_rate: number;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  created_by: string | null;
  created_at: string;
}

export type DocumentType = 'quotation' | 'invoice';
export type DocumentStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'unpaid'
  | 'partial'
  | 'paid'
  | 'overdue';

export interface DocumentItem {
  id?: string;
  document_id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  sort_order?: number;
}

export interface InvoiceDocument {
  id: string;
  type: DocumentType;
  doc_number: string;
  client_id: string;
  status: DocumentStatus;
  issue_date: string;
  due_date: string | null;
  currency: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  notes: string;
  converted_from_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  items?: DocumentItem[];
}

export type PaymentMethod = 'bank_transfer' | 'cash' | 'card' | 'ewallet' | 'cheque';

export interface PaymentRecord {
  id: string;
  receipt_number: string;
  invoice_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  reference_no: string;
  notes: string;
  recorded_by: string | null;
  created_at: string;
  invoice?: InvoiceDocument;
}
