import Link from 'next/link';
import { whatsappNumber } from '@/lib/whatsapp';
import HomeAnchorRecovery from './home-anchor-recovery';

const occasions = [
  { title: 'Dinner with friends', note: 'Find a bottle for the table.', href: '/shop?type=wine' },
  { title: 'A reason to celebrate', note: 'Find something special for the toast.', href: '/shop?q=champagne' },
  { title: 'Build your drinks cabinet', note: 'Browse spirits for your next pour.', href: '/shop?type=spirit' },
  { title: 'An alcohol-free moment', note: 'Explore drinks with 0% alcohol.', href: '/shop?abv=0-0' },
];
export default function HomeGuide({ demo }: { demo: boolean }) {
  const phone = whatsappNumber(process.env.WHATSAPP_NUMBER);
  const alternate = whatsappNumber(process.env.WHATSAPP_ALTERNATE_NUMBER);
  const chat = (number: string) => `https://wa.me/${number}?text=${encodeURIComponent('Hello Wyn City, I would like help choosing a bottle. Please share the available options and delivery details.')}`;
  return <>
    <HomeAnchorRecovery />
    <section id="occasions" className="ui-home-section" aria-labelledby="home-occasions-title">
      <div className="ui-home-heading"><div><p className="eyebrow ui-eyebrow">MAKE ROOM FOR A GOOD MOMENT</p><h2 id="home-occasions-title">A bottle for the occasion</h2></div></div>
      <div className="ui-home-occasions">{occasions.map((item, index) => <Link key={item.title} href={`${item.href}#collection`} className="ui-home-occasion"><span>0{index + 1}</span><h3>{item.title}</h3><p>{item.note}</p><span aria-hidden="true">Explore ↗</span></Link>)}</div>
    </section>
    <section id="ordering" className="ui-home-section ui-home-how" aria-labelledby="home-how-title">
      <div className="ui-home-heading"><div><p className="eyebrow ui-eyebrow">FROM BROWSING TO YOUR NEXT POUR</p><h2 id="home-how-title">Make it yours in three steps</h2></div></div>
      <ol>{[{ title: 'Find your bottle', text: 'Browse the collection or search by name, origin, flavour and size.' }, { title: 'Choose your size', text: 'Select an available size and quantity, then add it to your cart.' }, { title: 'Choose how to order', text: 'Continue to checkout, or send your product selection to us on WhatsApp.' }].map((step, index) => <li key={step.title}><span>0{index + 1}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
    </section>
    <section className="ui-home-section ui-home-contact" aria-labelledby="home-contact-title">
      <div><p className="eyebrow ui-eyebrow">A LITTLE HELP WITH YOUR NEXT BOTTLE</p><h2 id="home-contact-title">Let’s find your next favourite.</h2><p>Tell us what you enjoy and the occasion you have in mind. Ask about available bottles, sizes and delivery before you order.</p></div>
      <div className="ui-home-contact-actions">{!demo && phone ? <a href={chat(phone)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp ↗</a> : <Link href="/shop">Explore the collection ↗</Link>}{!demo && alternate && <a href={chat(alternate)} target="_blank" rel="noopener noreferrer">Alternate WhatsApp ↗</a>}<small>Final pricing and delivery details are confirmed when you order.</small></div>
    </section>
    <section id="faq" className="ui-home-section ui-home-faq" aria-labelledby="home-faq-title">
      <div><p className="eyebrow ui-eyebrow">BEFORE YOU ORDER</p><h2 id="home-faq-title">A few helpful answers</h2></div>
      <div>{[
        ['How do I choose a bottle size?', 'Open a product to see its available sizes and their prices. Choose a size before adding the bottle to your cart.'],
        ['Can I order through WhatsApp?', 'Use “Order from WhatsApp” on a product page. It opens a draft with your selected bottle, size and quantity. Send it to the store to confirm your order.'],
        ['How are delivery costs confirmed?', 'Checkout confirms delivery costs for the details you provide. For WhatsApp orders, ask the store to confirm delivery details and the final total before ordering.'],
        ['Who can order alcoholic drinks?', 'Alcoholic drinks are for adults aged 18 and over. Age confirmation is required at checkout. Please enjoy responsibly.'],
      ].map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
    </section>
  </>;
}
