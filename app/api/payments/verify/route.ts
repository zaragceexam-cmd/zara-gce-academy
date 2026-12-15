import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { flutterwaveRequest } from '@/lib/flutterwave';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { transactionId } = await request.json();
  if (!transactionId || !/^\d+$/.test(String(transactionId))) return NextResponse.json({ error: 'Invalid transaction.' }, { status: 400 });
  try {
    const result = await flutterwaveRequest<{ data: { id: number; tx_ref: string; status: string; amount: number; currency: string } }>(`/transactions/${transactionId}/verify`);
    const tx = result.data;
    const admin = createAdminClient();
    const { data: payment } = await admin.from('payments').select('id,booking_id,amount,currency,tx_ref').eq('tx_ref', tx.tx_ref).single();
    if (!payment) return NextResponse.json({ error: 'Payment reference not found.' }, { status: 404 });
    const { data: booking } = await admin.from('bookings').select('student_id').eq('id', payment.booking_id).single();
    if (booking?.student_id !== user.id) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    if (tx.status !== 'successful' || tx.currency !== payment.currency || Number(tx.amount) !== Number(payment.amount)) {
      return NextResponse.json({ status: 'not_confirmed' }, { status: 409 });
    }
    const { error: paymentUpdateError } = await admin.from('payments').update({ status: 'paid', provider_transaction_id: String(tx.id) }).eq('id', payment.id).neq('status', 'paid');
    if (paymentUpdateError) throw paymentUpdateError;
    const { error: bookingUpdateError } = await admin.from('bookings').update({ status: 'confirmed' }).eq('id', payment.booking_id).eq('status', 'pending');
    if (bookingUpdateError) throw bookingUpdateError;
    return NextResponse.json({ status: 'paid', bookingId: payment.booking_id });
  } catch {
    return NextResponse.json({ error: 'Unable to verify payment.' }, { status: 502 });
  }
}
