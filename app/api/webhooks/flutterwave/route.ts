import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { flutterwaveRequest } from '@/lib/flutterwave';

export const runtime = 'nodejs';

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  const secretHash = process.env.FLW_SECRET_HASH;
  const signature = request.headers.get('verif-hash') || '';
  if (!secretHash || !safeEqual(signature, secretHash)) return new NextResponse('Unauthorized', { status: 401 });
  const payload = await request.json();
  const admin = createAdminClient();
  try {
    // Outgoing transfer events have a `transfer` object. Re-query Flutterwave before updating ledger.
    const transferEvent = payload?.transfer || (payload?.['event.type'] === 'Transfer' ? payload : null);
    if (transferEvent?.id) {
      const verifiedTransfer = await flutterwaveRequest<{ data: { id: number; reference: string; status: string } }>(`/transfers/${transferEvent.id}`);
      const transfer = verifiedTransfer.data;
      const nextStatus = String(transfer.status).toUpperCase() === 'SUCCESSFUL' ? 'successful' :
        ['FAILED', 'REVERSED'].includes(String(transfer.status).toUpperCase()) ? 'failed' : 'processing';
      const { error: payoutUpdateError } = await admin.from('tutor_payouts').update({ status: nextStatus }).eq('provider_reference', transfer.reference);
      if (payoutUpdateError) throw payoutUpdateError;
      return NextResponse.json({ received: true });
    }
    const data = payload?.data;
    if (!data?.id || !data?.tx_ref) return NextResponse.json({ received: true });
    const verified = await flutterwaveRequest<{ data: { id: number; tx_ref: string; status: string; amount: number; currency: string } }>(`/transactions/${data.id}/verify`);
    const tx = verified.data;
    const { data: payment } = await admin.from('payments').select('id,booking_id,amount,currency,tx_ref').eq('tx_ref', tx.tx_ref).maybeSingle();
    if (!payment || payment.tx_ref !== tx.tx_ref) return NextResponse.json({ received: true });
    if (tx.status === 'successful' && tx.currency === payment.currency && Number(tx.amount) === Number(payment.amount)) {
      const { error: paymentUpdateError } = await admin.from('payments').update({ status: 'paid', provider_transaction_id: String(tx.id) }).eq('id', payment.id).neq('status', 'paid');
      if (paymentUpdateError) throw paymentUpdateError;
      const { error: bookingUpdateError } = await admin.from('bookings').update({ status: 'confirmed' }).eq('id', payment.booking_id).eq('status', 'pending');
      if (bookingUpdateError) throw bookingUpdateError;
    } else if (['failed','cancelled'].includes(String(tx.status).toLowerCase())) {
      const { error: paymentUpdateError } = await admin.from('payments').update({ status: 'failed' }).eq('id', payment.id).eq('status', 'pending');
      if (paymentUpdateError) throw paymentUpdateError;
      const { error: bookingUpdateError } = await admin.from('bookings').update({ status: 'cancelled' }).eq('id', payment.booking_id).eq('status', 'pending');
      if (bookingUpdateError) throw bookingUpdateError;
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Verification failed; provider should retry.' }, { status: 500 });
  }
}
