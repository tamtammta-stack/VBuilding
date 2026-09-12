/**
 * The invoice rules the screen applies in more than one place, as plain functions: the table, the
 * detail dialog and the page all have to agree on when an invoice may still be paid or cancelled.
 *
 * The numbers mirror `InvoiceStatus` and `PaymentMethod` in VBuilding.Domain.
 */

const CANCELLED_STATUS = 9;

/** Most residents pay by transfer, so the payment form offers that before cash. */
export const DEFAULT_PAYMENT_METHOD = 1;

/** Evaluated once at import: the screen is not open long enough for the year to roll over. */
export const CURRENT_YEAR = new Date().getFullYear();
export const CURRENT_MONTH = new Date().getMonth() + 1;

export const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

/** The years offered by the period filters, newest first. */
export function recentYears(count) {
  return Array.from({ length: count }, (_, index) => CURRENT_YEAR - index);
}

function isCancelled(invoice) {
  return invoice?.status === CANCELLED_STATUS;
}

/** Money can only be collected while some is still owed and the invoice is alive. */
export function canRecordPayment(invoice) {
  return Boolean(invoice) && invoice.outstanding > 0 && !isCancelled(invoice);
}

/** The backend refuses to cancel an invoice that has received money; the UI hides the button. */
export function canCancelInvoice(invoice) {
  return Boolean(invoice) && !isCancelled(invoice) && invoice.paidAmount === 0;
}

/** Invoices are billed per calendar month, so a period reads `MM/YYYY`. */
export function formatPeriod(month, year) {
  return `${String(month ?? 0).padStart(2, '0')}/${year ?? ''}`;
}

/** Zero-padded month label used by every month dropdown on the screen. */
export function monthLabel(month) {
  return String(month).padStart(2, '0');
}
