import { createClient } from '@/lib/supabase/server';

export const formatCents = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

export interface FinancialSummary {
  total_income: number;
  total_expenditure: number;
  current_balance: number;
}

export async function getFinancialSummary(): Promise<FinancialSummary | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('financial_summary').select('*').single();
  if (error) return null;
  return data as FinancialSummary;
}

export async function getTransactions(payerId?: string) {
  const supabase = await createClient();
  let query = supabase
    .from('transactions')
    .select('id, type, category, amount, description, transaction_date, payer_id, dues_period_id, recorded_by, created_at')
    .order('transaction_date', { ascending: false });
  if (payerId) query = query.eq('payer_id', payerId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export interface DuesPeriod {
  id: string; name: string; period_type: 'semester' | 'year';
  amount: number; due_date: string | null; active: boolean; created_at: string;
}

export async function getDuesPeriods(): Promise<DuesPeriod[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('dues_periods')
    .select('*')
    .eq('active', true)
    .order('due_date', { ascending: false, nullsFirst: false });
  if (error) return [];
  return (data ?? []) as DuesPeriod[];
}

export async function getMemberNames(ids: (string | null)[]) {
  const supabase = await createClient();
  const unique = Array.from(new Set(ids.filter((x): x is string => !!x)));
  if (unique.length === 0) return new Map<string, string>();
  const { data } = await supabase.from('members').select('id, full_name').in('id', unique);
  return new Map((data ?? []).map((m: any) => [m.id, m.full_name]));
}
