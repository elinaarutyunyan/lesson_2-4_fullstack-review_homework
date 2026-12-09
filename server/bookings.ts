import type { Booking, BookingInput, Slot } from '../shared/booking.ts';
import { store } from './store.ts';
import { HttpError } from './http.ts';
import { getFreeSeats } from '../shared/availability.ts';

export async function listBookings(url: URL): Promise<Booking[]> {
  const slots = url.searchParams.getAll('slot');
  if (slots.length > 1) {
    throw new HttpError(400, 'INVALID_FILTER', 'Можно указать только один сеанс.');
  }
  const slot = slots[0];
  if (slot !== undefined && slot !== 'morning' && slot !== 'evening') {
    throw new HttpError(400, 'INVALID_FILTER', 'Неверный сеанс в фильтре.');
  }

  const all = await store.list();
  if (!slot) return all;
  return all.filter((b) => b.slot === slot);
}

export async function createBooking(body: unknown): Promise<Booking> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Тело должно быть объектом.');
  }
  const input = body as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const seats = input.seats;
  const slot = input.slot;

  if (name.length === 0) throw new HttpError(400, 'INVALID_INPUT', 'Имя обязательно.');
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1 || seats > 4) {
    throw new HttpError(400, 'INVALID_INPUT', 'Мест от 1 до 4.');
  }
  if (slot !== 'morning' && slot !== 'evening') {
    throw new HttpError(400, 'INVALID_INPUT', 'Неверный сеанс.');
  }

  return store.edit((draft) => {
    const free = getFreeSeats(draft, slot);
    if (seats > free) {
      throw new HttpError(409, 'NOT_ENOUGH_SEATS', 'Недостаточно свободных мест.');
    }
    const newBooking: Booking = {
      id: crypto.randomUUID(),
      name,
      seats,
      slot,
      status: 'new',
      source: 'web'
    };
    draft.push(newBooking);
    return newBooking;
  });
}

export async function cancelBooking(id: string, body: unknown): Promise<Booking> {
  if (typeof body !== 'object' || body === null || Array.isArray(body) || body['status'] !== 'cancelled') {
    throw new HttpError(400, 'INVALID_CANCEL', 'Требуется {"status":"cancelled"}.');
  }

  return store.edit((draft) => {
    const booking = draft.find((b) => b.id === id);
    if (!booking) throw new HttpError(404, 'NOT_FOUND', 'Заявка не найдена.');
    booking.status = 'cancelled';
    return booking;
  });
}