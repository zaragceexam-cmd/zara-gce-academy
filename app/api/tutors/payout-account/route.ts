import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'tutor') return NextResponse.json({ error: 'Tutor account required.' }, { status: 403 });
  const input = await request.json();
  const provider = input.provider;
  const accountNumber = String(input.accountNumber || '').replace(/\s/g, '');
  const beneficiaryName = String(input.beneficiaryName || '').trim();
  if (!['MTN', 'ORANGE'].includes(provider) || !/^2376\d{8}$/.test(accountNumber) || !beneficiaryName) {
    return NextResponse.json({ error: "Enter the beneficiary's Cameroon number in international format (2376XXXXXXXX) and registered name." }, { status: 400 });
  }
  const { error } = await supabase.from('tutor_payout_accounts').upsert({
    tutor_id: user.id, provider, account_number: accountNumber, beneficiary_name: beneficiaryName, country: 'CM',
  }, { onConflict: 'tutor_id' });
  if (error) return NextResponse.json({ error: 'Could not save payout details.' }, { status: 400 });
  return NextResponse.json({ saved: true });
}
