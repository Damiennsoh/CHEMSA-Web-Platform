create or replace view public.financial_summary as
select
  coalesce(sum(case when type = 'income' then amount else 0 end), 0)::bigint as total_income,
  coalesce(sum(case when type = 'expenditure' then amount else 0 end), 0)::bigint as total_expenditure,
  coalesce(sum(case when type = 'income' then amount else -amount end), 0)::bigint as current_balance
from public.transactions
where public.is_officer();

grant select on public.financial_summary to authenticated;
