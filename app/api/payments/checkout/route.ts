import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { flutterwaveRequest } from '@/lib/flutterwave';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let pendingBookingId: string | null = null;
  let pendingPaymentId: string | null = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Sign in before booking.' }, { status: 401 });

    const input = await request.json();
    const tutorId = String(input.tutorId || '');
    const subjectId = String(input.subjectId || '');
    const startsAt = new Date(input.startsAt);
    if (!tutorId || !subjectId || Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) {
      return NextResponse.json({ error: 'Choose a valid tutor, subject and future lesson time.' }, { status: 400 });
    }

    const { data: bookingId, error: bookingError } = await supabase.rpc('create_paid_booking', {
      p_tutor_id: tutorId,
      p_subject_id: subjectId,
      p_starts_at: startsAt.toISOString(),
    });
    if (bookingError || !bookingId) return NextResponse.json({ error: bookingError?.message || 'Could not create booking.' }, { status: 400 });

    const admin = createAdminClient();
    pendingBookingId = bookingId;
    const [{ data: booking }, { data: customer }] = await Promise.all([
      admin.from('bookings').select('id,amount,student_currency,tutor_id').eq('id', bookingId).single(),
      admin.from('profiles').select('full_name,email').eq('id', user.id).single(),
    ]);
    if (!booking || !customer?.email) {
      await admin.from('bookings').update({ status: 'cancelled' }).eq('id', bookingId).eq('status', 'pending');
      return NextResponse.json({ error: 'Account profile is incomplete.' }, { status: 400 });
    }

    const txRef = `ZARA-${booking.id}-${randomUUID()}`;
    const { data: insertedPayment, error: paymentError } = await admin.from('payments').insert({
      booking_id: booking.id,
      amount: booking.amount,
      currency: booking.student_currency,
      academy_commission: booking.student_currency === 'XAF' ? Math.round(Number(booking.amount) * 0.2) : Math.round(Number(booking.amount) * 0.2 * 100) / 100,
      tutor_earnings: Number(booking.amount) - (booking.student_currency === 'XAF' ? Math.round(Number(booking.amount) * 0.2) : Math.round(Number(booking.amount) * 0.2 * 100) / 100),
      provider_reference: txRef,
      tx_ref: txRef,
      status: 'pending',
    }).select('id').single();
    if (paymentError) {
      await admin.from('bookings').update({ status: 'cancelled' }).eq('id', bookingId).eq('status', 'pending');
      return NextResponse.json({ error: 'Could not prepare payment.' }, { status: 500 });
    }
    pendingPaymentId = insertedPayment?.id || null;

    if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_SITE_URL) throw new Error('Production site URL is not configured.');
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const checkout = await flutterwaveRequest<{ data: { link: string } }>('/payments', {
      method: 'POST',
      body: JSON.stringify({
        tx_ref: txRef,
        amount: booking.amount,
        currency: booking.student_currency,
        redirect_url: `${origin}/payments/return`,
        customer: { email: customer.email, name: customer.full_name || 'Zara Academy student' },
        customizations: { title: 'Zara GCE Academy', description: '60-minute tutoring lesson' },
        meta: { booking_id: booking.id, platform: 'zara-gce-academy' },
        session_duration: 30,
        max_retry_attempt: 3,
      }),
    });
    return NextResponse.json({ checkoutUrl: checkout.data.link, bookingId: booking.id });
  } catch (error) {
    if (pendingBookingId) {
      try { const admin = createAdminClient(); if (pendingPaymentId) await admin.from('payments').update({ status: 'failed' }).eq('id', pendingPaymentId); await admin.from('bookings').update({ status: 'cancelled' }).eq('id', pendingBookingId).eq('status', 'pending'); } catch { /* retain original checkout error */ }
    }
    return NextResponse.json({ error: 'Secure checkout could not be started. Please try again or contact support.' }, { status: 500 });
  }
}
