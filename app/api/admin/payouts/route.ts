import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { flutterwaveRequest } from '@/lib/flutterwave';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const session = await createClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: actor } = await session.from('profiles').select('role').eq('id', user.id).single();
  if (actor?.role !== 'admin') return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  const { bookingId } = await request.json();
  if (!bookingId) return NextResponse.json({ error: 'Booking ID is required.' }, { status: 400 });

  const admin = createAdminClient();
  const { data: booking } = await admin.from('bookings').select('id,tutor_id,status').eq('id', bookingId).single();
  if (!booking || booking.status !== 'completed') return NextResponse.json({ error: 'Only completed lessons can be paid out.' }, { status: 400 });
  const [{ data: payment }, { data: account }] = await Promise.all([
    admin.from('payments').select('tutor_earnings,currency,status').eq('booking_id', bookingId).eq('status', 'paid').single(),
    admin.from('tutor_payout_accounts').select('provider,account_number,beneficiary_name,country').eq('tutor_id', booking.tutor_id).single(),
  ]);
  if (!payment || !account) return NextResponse.json({ error: 'A paid lesson and tutor payout account are required.' }, { status: 400 });
  if (payment.currency !== 'XAF' || account.country !== 'CM') return NextResponse.json({ error: 'This first payout integration supports Cameroon XAF accounts only.' }, { status: 400 });
  const reference = `ZARA-PAYOUT-${bookingId}`;
  const { data: existing } = await admin.from('tutor_payouts').select('id').eq('booking_id', bookingId).maybeSingle();
  if (existing) return NextResponse.json({ error: 'A payout has already been initiated for this lesson.' }, { status: 409 });
  const { data: payout, error: insertError } = await admin.from('tutor_payouts').insert({
    booking_id: bookingId, tutor_id: booking.tutor_id, amount: Math.round(Number(payment.tutor_earnings)),
    currency: 'XAF', provider_reference: reference, status: 'processing',
  }).select('id').single();
  if (insertError || !payout) return NextResponse.json({ error: 'Could not reserve this payout.' }, { status: 500 });
  try {
    const transfer = await flutterwaveRequest<{ data: { id: number } }>('/transfers', {
      method: 'POST',
      body: JSON.stringify({
        account_bank: account.provider === 'MTN' ? 'MTN' : 'ORANGEMONEY',
        account_number: account.account_number,
        amount: Math.round(Number(payment.tutor_earnings)),
        currency: 'XAF',
        beneficiary_name: account.beneficiary_name,
        reference,
        narration: 'Zara GCE Academy tutor lesson payout',
        meta: [{ metaname: 'booking_id', metavalue: bookingId }],
      }),
    });
    await admin.from('tutor_payouts').update({ provider_transfer_id: String(transfer.data.id), status: 'processing' }).eq('id', payout.id);
    return NextResponse.json({ status: 'processing', payoutId: payout.id, providerTransferId: transfer.data.id });
  } catch (error) {
    await admin.from('tutor_payouts').update({ status: 'failed', failure_reason: error instanceof Error ? error.message : 'Provider error' }).eq('id', payout.id);
    return NextResponse.json({ error: 'Payout failed at provider. Review the payout record before retrying.' }, { status: 502 });
  }
}
