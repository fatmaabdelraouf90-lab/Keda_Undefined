import { Info, Mail, MapPin, Phone } from 'lucide-react';
import { useState } from 'react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const info = [
  [MapPin, 'Address', '12 Health Street, Cairo, Egypt'],
  [Phone, 'Phone', '+20 2 1234 5678'],
  [Mail, 'Email', 'hello@medicare.example'],
];

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  // لا يوجد endpoint للتواصل في الباك حاليًا
  const submit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 lg:grid-cols-2 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-terracotta">Contact us</p>
        <h1 className="mt-3 text-4xl font-extrabold text-charcoal">
          We’re here to <span className="text-forest">help.</span>
        </h1>
        <p className="muted mt-4 max-w-md">
          Have a question about appointments or hospital services? Reach out to our team using the details
          below.
        </p>
        <div className="mt-9 space-y-5">
          {info.map(([Icon, title, value]) => (
            <div className="flex items-center gap-4" key={title}>
              <span className="rounded-xl bg-[#eaf1e9] p-3 text-forest">
                <Icon />
              </span>
              <div>
                <p className="text-sm font-bold">{title}</p>
                <p className="text-sm text-[#78817b]">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form className="soft-card space-y-5 p-7" onSubmit={submit}>
        <h2 className="text-xl font-bold">Send us a message</h2>

        <div className="flex items-start gap-2 rounded-xl bg-[#fff7e8] p-3 text-sm text-[#8a6a2f]">
          <Info size={16} className="mt-0.5 shrink-0" />
          <span>Online messages are not available yet. Please call or email us instead.</span>
        </div>

        <Input label="Your name" placeholder="Enter your name" required />
        <Input label="Email address" type="email" placeholder="you@example.com" required />
        <div>
          <label className="field-label">Message</label>
          <textarea className="input-base min-h-32 resize-y" placeholder="How can we help?" required />
        </div>

        {submitted && (
          <p className="rounded-xl bg-[#fff7e8] p-3 text-sm text-[#8a6a2f]">
            Your message was not sent, because online messages are not available yet.
          </p>
        )}

        <Button type="submit" className="w-full">
          Send message
        </Button>
      </form>
    </div>
  );
}