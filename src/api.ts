import type { Booking, BookingInput } from '../shared/booking.ts';
import { parseBookings, isBooking } from '../shared/booking.ts';

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function request(path: string, options?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('Нет связи с сервером.');
  }
  const text = await response.text();
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* ignore */ }
  if (!response.ok) {
    const error = typeof body === 'object' && body !== null && 'error' in body ? body.error : null;
    const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code : 'HTTP';
    const message = typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
      ? error.message : `Ошибка HTTP ${response.status}.`;
    throw new ApiError(response.status, code, message);
  }
  return body;
}

export async function getBookings(): Promise<Booking[]> {
  return parseBookings(await request('/api/bookings'));
}

export async function createBooking(input: BookingInput): Promise<Booking> {
  const data = await request('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!isBooking(data)) throw new Error('Сервер вернул неверные данные.');
  return data;
}

export async function cancelBooking(id: string): Promise<Booking> {
  const data = await request(`/api/bookings/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'cancelled' })
  });
  if (!isBooking(data)) throw new Error('Сервер вернул неверные данные.');
  return data;
}