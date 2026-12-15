const API = 'https://api.flutterwave.com/v3';

export async function flutterwaveRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const secret = process.env.FLW_SECRET_KEY;
  if (!secret) throw new Error('Flutterwave server key is not configured.');
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  const body = await response.json();
  if (!response.ok || body.status === 'error') {
    throw new Error(body.message || 'Flutterwave request failed.');
  }
  return body as T;
}
