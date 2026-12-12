import { Mail, MessageCircle } from 'lucide-react';

const PHONE_DISPLAY = '921 923 232';
const PHONE_E164 = '244921923232';
const EMAIL = 'appkwanzapay@gmail.com';
const WHATSAPP_URL = `https://wa.me/${PHONE_E164}?text=${encodeURIComponent(
  'Olá KwanzaPay, gostaria de saber mais sobre o gateway de pagamentos.',
)}`;
const MAILTO_URL = `mailto:${EMAIL}?subject=${encodeURIComponent('Contacto KwanzaPay')}`;

export default function PublicContact({ className = '' }) {
  return (
    <div className={`space-y-3 ${className}`}>
      <p className="text-sm font-medium text-white/90">Fale connosco</p>
      <div className="flex flex-wrap gap-3">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/85 transition hover:border-brand-light/40 hover:bg-white/10"
        >
          <MessageCircle size={16} className="text-brand-light" />
          WhatsApp {PHONE_DISPLAY}
        </a>
        <a
          href={MAILTO_URL}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/85 transition hover:border-brand-light/40 hover:bg-white/10"
        >
          <Mail size={16} className="text-brand-light" />
          {EMAIL}
        </a>
      </div>
    </div>
  );
}
