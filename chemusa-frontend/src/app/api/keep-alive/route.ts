import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
export async function GET() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('members').select('id', { count: 'exact', head: true }).limit(1);
    if (error) return NextResponse.json({ status: "error", message: error.message }, { status: 500 });
    return NextResponse.json({ status: "success", message: "Database kept alive" });
  } catch (e) {
    return NextResponse.json({ status: "error", message: "Internal server error" }, { status: 500 });
  }
}
