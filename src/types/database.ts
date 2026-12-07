export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type StaffRole = 'secretaria' | 'portaria';
export type BillingMode = 'one_time' | 'monthly';
export type PaymentMethod = 'PIX' | 'BOLETO' | 'CREDIT_CARD';
export type AttendanceMethod = 'participant_qr' | 'event_qr' | 'manual';

export interface Activity {
  id: string;
  slug: string;
  title: string;
  short_title: string;
  badge: string;
  subtitle: string | null;
  description: string;
  target_audience: string;
  schedule_summary: string;
  location: string;
  included_items: string[];
  cohort_year: number;
  billing_mode: BillingMode;
  amount_cents: number;
  installments_count: number;
  due_days_after_registration: number;
  first_due_date: string | null;
  monthly_due_day: number | null;
  material_fee_enabled: boolean;
  material_fee_label: string;
  material_fee_cents: number | null;
  material_fee_due_date: string | null;
  material_fee_note: string | null;
  is_active: boolean;
  accepting_registrations: boolean;
  requires_cpf_allowlist: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ActivitySession {
  id: string;
  activity_id: string;
  cohort_year: number;
  sequence_number: number;
  title: string;
  session_date: string;
  starts_at: string;
  ends_at: string | null;
  location: string;
  notes: string | null;
  self_checkin_open: boolean;
  self_checkin_token: string;
  self_checkin_opened_at: string | null;
  self_checkin_closed_at: string | null;
  self_checkin_updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Registration {
  id: string;
  registration_seq: number;
  registration_code: string;
  public_token: string;
  qr_token: string;
  activity_id: string;
  cohort_year: number;
  full_name: string;
  cpf_digits: string;
  email: string;
  phone: string;
  is_iccla_member: boolean;
  congregation: 'jupiara' | 'sapucai' | null;
  origin_church: string | null;
  notes: string | null;
  preferred_payment_method: PaymentMethod;
  status: 'pending_payment' | 'active' | 'completed' | 'cancelled';
  financial_status: 'pending' | 'paid' | 'partial' | 'overdue' | 'refunded';
  asaas_customer_id: string | null;
  asaas_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckinCard {
  registration_id: string;
  activity_id: string;
  cohort_year: number;
  registration_code: string;
  qr_token: string;
  participant_name: string;
  is_iccla_member: boolean;
  congregation: 'jupiara' | 'sapucai' | null;
  registration_status: string;
  payment_confirmed: boolean;
  updated_at: string;
}

export interface PaymentRecord {
  id: string;
  registration_id: string;
  activity_id: string;
  idempotency_key: string;
  charge_kind: 'enrollment' | 'monthly' | 'material';
  installment_number: number;
  total_installments: number;
  description: string;
  amount_cents: number;
  due_date: string;
  billing_type: 'PIX' | 'BOLETO' | 'CREDIT_CARD' | 'UNDEFINED';
  status: 'scheduled' | 'pending' | 'paid' | 'overdue' | 'refunded' | 'cancelled';
  asaas_payment_id: string | null;
  asaas_subscription_id: string | null;
  invoice_url: string | null;
  bank_slip_url: string | null;
  boleto_digitable_line: string | null;
  pix_qr_code_base64: string | null;
  pix_copy_paste: string | null;
  pix_expiration_date: string | null;
  paid_at: string | null;
  last_webhook_event: string | null;
  raw_gateway_payload: Json | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  id: string;
  session_id: string;
  registration_id: string;
  activity_id: string;
  checked_in_at: string;
  method: AttendanceMethod;
  recorded_by: string | null;
  recorded_by_name: string | null;
}

export interface StaffProfile {
  user_id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityAllowedCpf {
  id: string;
  activity_id: string;
  cohort_year: number;
  cpf_digits: string;
  participant_name: string | null;
  notes: string | null;
  added_by: string | null;
  created_at: string;
}
