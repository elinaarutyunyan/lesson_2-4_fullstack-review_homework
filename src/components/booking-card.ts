import type { Booking } from '../../shared/booking.ts';
import { SLOT_LABELS } from '../../shared/slots.ts';

export class BookingCard extends HTMLElement {
  private heading = document.createElement('h2');
  private detail = document.createElement('p');
  private button = document.createElement('button');
  private bookingId = '';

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
    this.button.type = 'button';
    this.button.textContent = 'Обновить данные';
    root.append(style, this.heading, this.detail, this.button);
  }

  set booking(value: Booking) {
    this.bookingId = value.id;
    this.heading.textContent = value.name;
    const slotLabel = SLOT_LABELS[value.slot];
    const statusLabel = value.status === 'cancelled' ? 'Отменена' : value.status;
    this.detail.textContent = `${slotLabel} · ${value.seats} участн. Статус: ${statusLabel}`;
  }

  private handleRefresh = () => {
    this.dispatchEvent(new CustomEvent('booking-refresh', {
      detail: { id: this.bookingId },
      bubbles: true,
    }));
  };

  connectedCallback() {
    this.button.addEventListener('click', this.handleRefresh);
  }

  disconnectedCallback() {
    this.button.removeEventListener('click', this.handleRefresh);
  }
}

customElements.define('booking-card', BookingCard);