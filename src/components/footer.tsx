import Link from 'next/link';
import { brand } from '@/config/brand';
import { whatsappNumber } from '@/lib/whatsapp';

const collection = [
  ['All drinks', '/shop'],
  ['Wine', '/shop?type=wine#collection'],
  ['Spirits', '/shop?type=spirit#collection'],
  ['Champagne', '/shop?q=champagne#collection'],
  ['Alcohol-free', '/shop?abv=0-0#collection'],
] as const;

export default function Footer({ demo }: { demo: boolean }) {
  const contacts = demo ? [] : [process.env.WHATSAPP_NUMBER, process.env.WHATSAPP_ALTERNATE_NUMBER]
    .map(whatsappNumber).filter((phone): phone is string => Boolean(phone));
  const phones = [...new Set(contacts)];
  const chat = (phone: string) => `https://wa.me/${phone}?text=${encodeURIComponent('Hello Wyn City, I would like help with your collection, availability and delivery details.')}`;
  return <footer className="footer ui-store-footer" aria-label="Store information">
    <div className="ui-footer-inner">
      <div className="ui-footer-invitation">
        <div><p className="ui-footer-eyebrow">YOUR NEXT GOOD MOMENT</p><h2>Find a bottle.<br />Make it an occasion.</h2></div>
        <Link className="ui-footer-cta" href="/shop">Browse all drinks <span aria-hidden="true">↗</span></Link>
      </div>
      <div className="ui-footer-columns">
        <div className="ui-footer-story">
          <Link href="/" className="ui-footer-logo" aria-label="Wyn City home"><span aria-hidden="true">W</span>{brand.name}</Link>
          <p>{brand.introduction}</p>
          <span className="ui-footer-tagline">Good company. Great bottles.</span>
        </div>
        <nav aria-label="Footer collection"><h3>The collection</h3><ul>{collection.map(([label, href]) => <li key={label}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul></nav>
        <nav aria-label="Footer help"><h3>A little guidance</h3><ul>
          <li><a href="/#occasions">Shop by occasion</a></li>
          <li><a href="/#ordering">How to order</a></li>
          <li><a href="/#faq">Frequently asked questions</a></li>
        </ul></nav>
        <div className="ui-footer-contact"><h3>Let’s talk bottles</h3><p>Ask about sizes, availability or delivery. We’re here to help you choose.</p>
          {phones.length ? <><a className="ui-footer-chat" href={chat(phones[0])} target="_blank" rel="noopener noreferrer">Message our team <span aria-hidden="true">↗</span></a>
            <ul>{phones.map((phone, index) => <li key={phone}><a href={`tel:+${phone}`} aria-label={`Call ${index ? 'alternate ' : ''}Wyn City number +${phone}`}>+{phone}</a></li>)}</ul>
            {phones[1] && <a className="ui-footer-alternate" href={chat(phones[1])} target="_blank" rel="noopener noreferrer">Message our alternate number ↗</a>}</>
            : <a className="ui-footer-chat" href="/#faq">Find ordering answers <span aria-hidden="true">↗</span></a>}
        </div>
      </div>
      <div className="ui-footer-bottom"><small>© {new Date().getFullYear()} {brand.name}</small><p>Please enjoy responsibly. Alcohol is for adults aged 18 and over.</p><a href="#main">Back to top <span aria-hidden="true">↑</span></a></div>
    </div>
  </footer>;
}
