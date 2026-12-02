type Period = { id: string; name: string; period_type: string; amount: number; due_date: string | null };
type Tx = { type: string; amount: number; payer_id: string | null; dues_period_id: string | null; transaction_date: string };
type MemberRow = { id: string; full_name: string; status: string };

function formatCents(cents: number) {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
}

export default function DuesReport({ periods, transactions, members }: {
  periods: Period[];
  transactions: Tx[];
  members: MemberRow[];
}) {
  const activeMembers = members.filter((m) => m.status === 'active');
  const nameOf = new Map(members.map((m) => [m.id, m.full_name]));

  if (periods.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow border mt-8">
        <h2 className="text-xl font-bold mb-1">Dues Reconciliation</h2>
        <p className="text-sm text-gray-500">Create dues periods above to see who has paid, partially paid, or owes.</p>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div>
        <h2 className="text-xl font-bold">Dues Reconciliation</h2>
        <p className="text-sm text-gray-500">Every active member vs every dues period — collected, outstanding, and status.</p>
      </div>

      {periods.map((p) => {
        const expected = Number(p.amount);
        const paidByMember = new Map<string, { amount: number; date: string }>();
        for (const t of transactions) {
          if (t.dues_period_id === p.id && t.type === 'income' && t.payer_id) {
            const cur = paidByMember.get(t.payer_id);
            const amt = Number(t.amount);
            if (cur) {
              cur.amount += amt;
              if (t.transaction_date > cur.date) cur.date = t.transaction_date;
            } else {
              paidByMember.set(t.payer_id, { amount: amt, date: t.transaction_date });
            }
          }
        }

        const rows = activeMembers.map((m) => {
          const paid = paidByMember.get(m.id)?.amount ?? 0;
          const balance = expected - paid;
          const status = paid >= expected && expected > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
          return { member: m, paid, balance, status, date: paidByMember.get(m.id)?.date ?? null };
        }).sort((a, b) => a.status === b.status ? a.member.full_name.localeCompare(b.member.full_name) : a.status === 'Unpaid' ? -1 : b.status === 'Unpaid' ? 1 : a.status === 'Partial' ? -1 : 1);

        const collected = rows.reduce((s, r) => s + r.paid, 0);
        const outstanding = rows.reduce((s, r) => s + Math.max(r.balance, 0), 0);
        const fullyPaid = rows.filter((r) => r.status === 'Paid').length;

        return (
          <div key={p.id} className="bg-white rounded-lg shadow border overflow-hidden">
            <div className="px-4 py-3 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold">{p.name} <span className="text-sm font-normal text-gray-500">({p.period_type}{p.due_date ? `, due ${p.due_date}` : ''})</span></h3>
                <p className="text-xs text-gray-500">{formatCents(expected)} per member</p>
              </div>
              <div className="text-sm text-right">
                <p><span className="font-semibold text-green-700">{formatCents(collected)}</span> collected of {formatCents(expected * activeMembers.length)}</p>
                <p className="text-xs text-gray-500">{fullyPaid}/{rows.length} fully paid · {formatCents(outstanding)} outstanding</p>
              </div>
            </div>
            <div className="overflow-auto max-h-80">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50">
                  <tr className="border-b">
                    <th className="p-3">Member</th>
                    <th className="p-3 text-right">Paid</th>
                    <th className="p-3 text-right">Expected</th>
                    <th className="p-3 text-right">Balance</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Last payment</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.member.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{r.member.full_name}</td>
                      <td className="p-3 text-right">{r.paid > 0 ? formatCents(r.paid) : '—'}</td>
                      <td className="p-3 text-right text-gray-500">{formatCents(expected)}</td>
                      <td className={`p-3 text-right font-medium ${r.balance > 0 ? 'text-red-600' : 'text-green-700'}`}>{r.balance > 0 ? formatCents(r.balance) : '—'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          r.status === 'Paid' ? 'bg-green-100 text-green-800' :
                          r.status === 'Partial' ? 'bg-blue-100 text-blue-800' :
                          'bg-red-100 text-red-800'
                        }`}>{r.status}</span>
                      </td>
                      <td className="p-3 text-gray-500">{r.date ?? '—'}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr><td colSpan={6} className="p-6 text-center text-gray-500">No active members.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
