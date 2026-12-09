import type { Booking } from '../../shared/booking.ts';
import { SLOT_LABELS } from '../../shared/slots.ts';

export class BookingCard extends HTMLElement {
  private heading = document.createElement('h2');
  private detail = document.createElement('p');
  private btnRefresh = document.createElement('button');
  private btnCancel = document.createElement('button');
  private bookingId = '';
  private currentBooking: Booking | null = null;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display:block; padding:20px; background:white; border:1px solid #cad4db; border-radius:8px; }
      h2 { margin:0 0 10px; font: bold 22px Arial, sans-serif; }
      p { margin:0 0 14px; }
      button { font:inherit; border:1px solid #185b76; color:#185b76; background:white; border-radius:6px; padding:8px 12px; cursor:pointer; margin-right:8px; }
      button:focus-visible { outline:3px solid #d39220; outline-offset:3px; }
      button:disabled { opacity:.5; cursor:default; }
    `;
    this.btnRefresh.type = 'button';
    this.btnRefresh.textContent = 'Обновить данные';
    this.btnCancel.type = 'button';
    this.btnCancel.textContent = 'Отменить';
    root.append(style, this.heading, this.detail, this.btnRefresh, this.btnCancel);
  }

  set booking(value: Booking) {
    this.currentBooking = value;
    this.bookingId = value.id;
    this.heading.textContent = value.name;
    const slotLabel = SLOT_LABELS[value.slot];
    const statusLabel = value.status === 'cancelled' ? 'Отменена' : value.status;
    this.detail.textContent = `${slotLabel} · ${value.seats} участн. Статус: ${statusLabel}`;
    this.btnCancel.disabled = value.status === 'cancelled';
  }

  private handleRefresh = () => {
    this.dispatchEvent(new CustomEvent('booking-refresh', { detail: { id: this.bookingId }, bubbles: true }));
  };

  private handleCancel = () => {
    this.dispatchEvent(new CustomEvent('booking-cancel', { detail: { id: this.bookingId }, bubbles: true }));
  };

  connectedCallback() {
    this.btnRefresh.addEventListener('click', this.handleRefresh);
    this.btnCancel.addEventListener('click', this.handleCancel);
  }

  disconnectedCallback() {
    this.btnRefresh.removeEventListener('click', this.handleRefresh);
    this.btnCancel.removeEventListener('click', this.handleCancel);
  }
}

customElements.define('booking-card', BookingCard);