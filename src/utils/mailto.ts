/**
 * Native `mailto:` draft composition.
 *
 * This opens the visitor's own email app with a prefilled draft — it does
 * NOT send anything, and the portfolio never claims delivery. The visitor
 * reviews the draft and presses send in their email app.
 *
 * Encoding uses encodeURIComponent (RFC 6068): spaces become %20 (a literal
 * `+` would not decode as a space in every mail client the way form
 * encoding does), and newlines are preserved as %0A.
 */
export interface MailtoDraft {
  to: string;
  subject: string;
  body: string;
}

export function buildMailtoUrl(draft: MailtoDraft): string {
  const to = draft.to.trim();
  const subject = draft.subject.replace(/\r\n|\r|\n/g, ' ').trim();
  const body = draft.body.replace(/\r\n|\r|\n/g, '\n');
  const params = [
    `subject=${encodeURIComponent(subject)}`,
    `body=${encodeURIComponent(body)}`,
  ].join('&');
  return `mailto:${to}?${params}`;
}
