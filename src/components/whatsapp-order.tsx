import type { Offer, Variant } from '@/lib/types';
import { whatsappOrderLink } from '@/lib/whatsapp';

export default function WhatsAppOrder({ offer, variant, quantity, contact, demo }: {
  offer: Offer; variant?: Variant; quantity: number;
  contact: { phone: string; alternatePhone?: string; siteUrl: string }; demo: boolean;
}) {
  const href = demo ? null : whatsappOrderLink({ ...contact, offer, variant, quantity });
  const alternate = demo || !contact.alternatePhone ? null : whatsappOrderLink({ ...contact, phone: contact.alternatePhone, offer, variant, quantity });
  const content = <>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.2A8 8 0 1 1 20 11.5Z" />
      <path d="M8.5 7.5c-.5 3.5 2 6 5.5 6.5l1-2-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2Z" />
    </svg>
    <span>Order from WhatsApp</span><span aria-hidden="true">↗</span>
  </>;
  return <div className="detail-whatsapp">
    {href ? <a className="ui-whatsapp-order" href={href} target="_blank" rel="noopener noreferrer" aria-label="Order from WhatsApp (opens in a new tab)">{content}</a>
      : <button className="ui-whatsapp-order" type="button" disabled>{content}</button>}
    <p className="ui-whatsapp-hint">{demo ? 'WhatsApp ordering is disabled in design preview.' : href ? 'Opens WhatsApp with your selection. Send the message to confirm your order.' : 'WhatsApp ordering is currently unavailable.'}</p>
    {alternate && <a className="ui-whatsapp-alternate" href={alternate} target="_blank" rel="noopener noreferrer">Try our alternate WhatsApp <span aria-hidden="true">↗</span></a>}
  </div>;
}
