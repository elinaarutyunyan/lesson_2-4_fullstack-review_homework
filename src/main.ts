import './style.css';
import logoUrl from './workshop.svg';
import type { Booking, BookingInput, Slot } from '../shared/booking.ts';
import { SLOT_CAPACITY } from '../shared/slots.ts';
import { getFreeSeats } from '../shared/availability.ts';
import { getBookings, createBooking, cancelBooking, ApiError } from './api.ts';
import { BookingCard } from './components/booking-card.ts';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Проверьте index.html: не найден ${selector}`);
  return element;
}

const logo = find<HTMLImageElement>('#logo');
const form = find<HTMLFormElement>('#form');
const submitBtn = find<HTMLButtonElement>('#submit');
const refresh = find<HTMLButtonElement>('#refresh');
const message = find<HTMLParagraphElement>('#message');
const list = find<HTMLDivElement>('#list');
const freeMorning = find<HTMLSpanElement>('#free-morning');
const freeEvening = find<HTMLSpanElement>('#free-evening');

logo.src = logoUrl;
find<HTMLSpanElement>('#capacity-morning').textContent = String(SLOT_CAPACITY.morning);
find<HTMLSpanElement>('#capacity-evening').textContent = String(SLOT_CAPACITY.evening);

let bookings: Booking[] = [];
let busy = false;

function reason(error: unknown): string {
  return error instanceof Error ? error.message : 'Неизвестная ошибка.';
}

function show(text: string, isError = false): void {
  message.textContent = text;
  message.classList.toggle('error', isError);
}

function render(): void {
  list.replaceChildren();
  for (const booking of bookings) {
    const card = new BookingCard();
    card.booking = booking;
    list.append(card);
  }
  freeMorning.textContent = String(getFreeSeats(bookings, 'morning'));
  freeEvening.textContent = String(getFreeSeats(bookings, 'evening'));
}

function setBusy(value: boolean): void {
  busy = value;
  refresh.disabled = value;
  submitBtn.disabled = value;
}

async function loadBookings(): Promise<void> {
  if (busy) return;
  setBusy(true);
  show('Загружаем заявки…');
  try {
    bookings = await getBookings();
    render();
    show(`Заявок: ${bookings.length}.`);
  } catch (error) {
    show(`Не удалось обновить список. ${reason(error)} Показаны последние полученные данные.`, true);
  } finally {
    setBusy(false);
  }
}

async function submitBooking(): Promise<void> {
  const formData = new FormData(form);
  const name = formData.get('name');
  const seatsRaw = formData.get('seats');
  const slotRaw = formData.get('slot');

  if (typeof name !== 'string' || name.trim() === '') {
    show('Укажите имя.', true);
    return;
  }
  
  const seats = Number(seatsRaw);
  if (!Number.isInteger(seats) || seats < 1 || seats > 4) {
    show('Мест от 1 до 4.', true);
    return;
  }
  
  if (slotRaw !== 'morning' && slotRaw !== 'evening') {
    show('Выберите сеанс.', true);
    return;
  }

  const slot = slotRaw as Slot;
  
  const free = getFreeSeats(bookings, slot);
  if (seats > free) {
    show(`Недостаточно мест. Свободно: ${free}.`, true);
    return;
  }

  const input: BookingInput = { name: name.trim(), seats, slot };

  setBusy(true);
  show('Отправляем...');
  try {
    await createBooking(input);
    bookings = await getBookings();
    render();
    form.reset();
    show('Заявка создана.');
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      show('Места закончились (устаревшие данные). Обновляем список...', true);
      bookings = await getBookings();
      render();
    } else {
      show(`Ошибка: ${reason(error)}`, true);
    }
  } finally {
    setBusy(false);
  }
}

async function cancel(id: string): Promise<void> {
  if (busy) return;
  setBusy(true);
  show('Отменяем...');
  try {
    await cancelBooking(id);
    bookings = await getBookings();
    render();
    show('Заявка отменена.');
  } catch (error) {
    show(`Ошибка отмены: ${reason(error)}`, true);
  } finally {
    setBusy(false);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!busy) void submitBooking();
});

list.addEventListener('booking-refresh', () => { void loadBookings(); });

list.addEventListener('booking-cancel', (event) => {
  if (event instanceof CustomEvent && typeof event.detail?.id === 'string') {
    void cancel(event.detail.id);
  }
});

refresh.addEventListener('click', () => { void loadBookings(); });

void loadBookings();