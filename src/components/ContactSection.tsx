import { useState, type FormEvent } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { business, isPlaceholder, telHref } from '../config/business';
import { DemoTag, Reveal, SectionHead, Val } from './ui';
import { openWhatsApp } from '../lib/whatsapp';
import { toast, useShop } from '../store/useStore';

const interests = ['Bathroom', 'Kitchen', 'Bedroom', 'Living room', 'Outdoor / elevation', 'Commercial project'];

export default function ContactSection() {
  const customer = useShop((s) => s.customer);
  const setCustomer = useShop((s) => s.setCustomer);
  const [f, setF] = useState({ name: customer.name, phone: customer.phone, email: '', interest: 'Bathroom', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mapLoaded, setMapLoaded] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Please enter your name';
    if (!/^[+\d][\d\s-]{7,}$/.test(f.phone.trim())) e.phone = 'Please enter a valid phone number';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Please check the email address';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const body = () => `Hello ${business.name},\n\nName: ${f.name}\nPhone: ${f.phone}${f.email ? `\nEmail: ${f.email}` : ''}\nInterested in: ${f.interest}\n\n${f.message || 'Please get in touch with tile options and pricing.'}`;

  const viaWhatsApp = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return toast('Please complete the highlighted fields', 'error');
    setCustomer({ name: f.name, phone: f.phone });
    openWhatsApp(body());
    toast('WhatsApp opened — review and press send', 'success');
  };
  const viaEmail = () => {
    if (!validate()) return toast('Please complete the highlighted fields', 'error');
    setCustomer({ name: f.name, phone: f.phone });
    const to = business.email.startsWith('[') ? '' : business.email;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent('Tile enquiry — ' + f.interest)}&body=${encodeURIComponent(body())}`;
  };

  const field = (k: keyof typeof f, label: string, type = 'text', ph = '') => (
    <div>
      <label className="label" htmlFor={`c-${k}`}>{label}</label>
      <input id={`c-${k}`} type={type} maxLength={k === 'email' ? 120 : k === 'phone' ? 20 : 80} value={f[k]} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={`field ${errors[k] ? '!border-[#a04a3a]' : ''}`} aria-invalid={!!errors[k]} />
      {errors[k] && <p className="mt-1 text-xs text-[#a04a3a]">{errors[k]}</p>}
    </div>
  );

  return (
    <section id="contact" className="scroll-mt-20 bg-paper py-24 sm:py-32">
      <div className="container-x">
        <SectionHead eyebrow="Contact & Showroom" title={<>Walk the showroom. <em className="text-taupe">Touch the surfaces.</em></>} intro="Every tile in this catalogue is on display at our showroom. Send us your room plan or your Tile Studio report and our team will help you finalise quantities and pricing." />
        <div id="showroom" className="mt-14 grid scroll-mt-24 gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <form onSubmit={viaWhatsApp} className="border hairline bg-ivory p-6 sm:p-8" noValidate>
              <p className="font-serif text-2xl">Send an enquiry</p>
              <p className="mt-1 text-sm text-taupe">No sign-up needed. You review the message before it is sent.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {field('name', 'Your name', 'text', 'Full name')}
                {field('phone', 'Phone', 'tel', '+91')}
              </div>
              <div className="mt-4">{field('email', 'Email (optional)', 'email', 'you@example.com')}</div>
              <div className="mt-4">
                <p className="label">I'm planning</p>
                <div className="flex flex-wrap gap-1.5">
                  {interests.map((i) => (
                    <button type="button" key={i} onClick={() => setF({ ...f, interest: i })} className={`chip ${f.interest === i ? 'chip-on' : ''}`} aria-pressed={f.interest === i}>{i}</button>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <label className="label" htmlFor="c-msg">Message</label>
                <textarea id="c-msg" rows={4} maxLength={1000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="field resize-none" placeholder="Room size, tiles you liked, timeline…" />
              </div>
              <div className={`mt-6 grid gap-2 ${isPlaceholder(business.email) ? '' : 'sm:grid-cols-2'}`}>
                <button type="submit" className="btn-copper"><MessageCircle size={16} /> Send on WhatsApp</button>
                {!isPlaceholder(business.email) && <button type="button" onClick={viaEmail} className="btn-ghost"><Send size={15} /> Send by email</button>}
              </div>
            </form>
          </Reveal>
          <Reveal delay={0.1} className="grid gap-px bg-charcoal/10 sm:grid-cols-2 lg:col-span-7">
            <div className="bg-paper p-6 sm:p-8 sm:pt-0 lg:pt-0">
              <ul className="space-y-6 text-[15px]">
                <li className="flex gap-4"><MapPin className="mt-0.5 shrink-0 text-copper" size={20} /><div><p className="label">Showroom</p><p className="font-medium">{business.legalName}</p><Val v={business.address.line1} /><br /><Val v={business.address.line2} />, <Val v={business.address.state} /></div></li>
                <li className="flex gap-4"><Phone className="mt-0.5 shrink-0 text-copper" size={20} /><div><p className="label">Call</p><a className="link-u" href={telHref}>{business.phone}</a></div></li>
                <li className="flex gap-4"><MessageCircle className="mt-0.5 shrink-0 text-copper" size={20} /><div><p className="label">WhatsApp</p><button className="link-u" onClick={() => openWhatsApp(`Hello ${business.name}, I'd like help choosing tiles.`)}>Start a chat</button></div></li>
                {!isPlaceholder(business.email) && <li className="flex gap-4"><Mail className="mt-0.5 shrink-0 text-copper" size={20} /><div><p className="label">Email</p><a className="link-u break-all" href={`mailto:${business.email}`}>{business.email}</a></div></li>}
                <li className="flex gap-4"><Clock className="mt-0.5 shrink-0 text-copper" size={20} /><div><p className="label">Opening hours</p>{business.hours.map((h) => <p key={h.days}>{h.days}: <Val v={h.time} /></p>)}</div></li>
              </ul>
            </div>
            <div className="relative min-h-[320px] bg-sand/40">
              {!mapLoaded && <div className="skeleton absolute inset-0" />}
              <iframe title="SAARAN Ceramics location map" src={business.mapsEmbedUrl} onLoad={() => setMapLoaded(true)} className="absolute inset-0 h-full w-full grayscale-[35%]" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" />
              {!business.mapIsConfirmed && <span className="absolute left-3 top-3"><DemoTag>Map pin to be confirmed</DemoTag></span>}
              <a href={business.mapsLink} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm absolute bottom-3 right-3">Open in Maps</a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
