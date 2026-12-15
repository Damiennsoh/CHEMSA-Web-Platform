import { createClient } from '@/lib/supabase/server';

export const formatCents = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

export interface FinancialSummary {
  total_income: number;
  total_expenditure: number;
  current_balance: number;
}

export async function getFinancialSummary(): Promise<FinancialSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('financial_summary').select('*').single();
  if (error) throw error;
  if (!data) throw new Error('Financial summary returned no data');
  return data as FinancialSummary;
}

export async function getAllTransactions() {
  const supabase = await createClient();
  const pageSize = 1000;
  const transactions = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;

    transactions.push(...(data ?? []));
    if (!data || data.length < pageSize) return transactions;
  }
}

export async function getTransactions(payerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select('id, type, category, amount, description, transaction_date, payer_id, dues_period_id, recorded_by, created_at')
    .eq('payer_id', payerId)
    .order('transaction_date', { ascending: false });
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
