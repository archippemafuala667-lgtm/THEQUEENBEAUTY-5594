import { useState } from "react";
import { MessageCircle, Mail, MapPin, Send } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { ImagePlaceholder } from "../components/image-placeholder";
import { useSocials } from "../queries/settings";
import { useSendContact } from "../queries/orders";

export default function AboutPage() {
  const { data: socials } = useSocials();
  const sendContact = useSendContact();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sent, setSent] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendContact.mutate(form, { onSuccess: () => setSent(true) });
  };

  return (
    <Layout>
      <Seo title="À propos & Contact" description="L'histoire de The Queen, notre mission, et comment nous contacter." />

      {/* About / story */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-8 py-14">
        <p className="text-xs uppercase tracking-widest mb-2" style={{ color: "var(--season-primary)" }}>Notre histoire</p>
        <h1 className="font-display text-3xl md:text-4xl mb-6 max-w-2xl" style={{ color: "var(--season-ink)" }}>
          The Queen est née d'une conviction simple : chaque femme mérite de se sentir reine, chaque jour.
        </h1>

        <div className="grid md:grid-cols-2 gap-10 items-start mt-10">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden">
            <ImagePlaceholder name="Fondatrice" iconClassName="w-14 h-14" />
          </div>
          <div className="space-y-5 text-sm text-[var(--season-ink)]/70 leading-relaxed">
            <p>
              Fondée à Kinshasa, The Queen réunit en un seul endroit les indispensables de la femme moderne :
              parfums signature, mode en pagne wax, maquillage, bijoux et pâtisseries artisanales — sélectionnés avec soin
              auprès de créateurs et artisans locaux comme Pamoja Taste et EXPUNRDC Mode.
            </p>
            <p>
              <strong style={{ color: "var(--season-ink)" }}>Notre mission :</strong> rendre le luxe accessible, célébrer
              la beauté africaine et offrir une expérience d'achat élégante, simple et chaleureuse — en ligne comme en personne.
            </p>
            <p>
              <strong style={{ color: "var(--season-ink)" }}>Nos valeurs :</strong> qualité, authenticité, et un service
              qui traite chaque cliente comme une reine.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-14">
          {["Fondatrice", "Équipe Mode", "Équipe Beauté", "Équipe Pâtisserie"].map((t) => (
            <div key={t}>
              <div className="aspect-square rounded-xl overflow-hidden mb-2">
                <ImagePlaceholder name={t} />
              </div>
              <p className="text-xs text-center text-[var(--season-ink)]/60">{t}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section className="bg-white border-t border-[var(--season-primary)]/15">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-14 grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="font-display text-2xl mb-4" style={{ color: "var(--season-ink)" }}>Contactez-nous</h2>
            <p className="text-sm text-[var(--season-ink)]/60 mb-6">
              Une question sur un produit, une commande spéciale, ou un partenariat ? Écrivez-nous.
            </p>

            <div className="space-y-3 text-sm mb-8">
              {socials?.whatsapp && (
                <a href={socials.whatsapp} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:opacity-70" style={{ color: "var(--season-ink)" }}>
                  <MessageCircle className="w-4 h-4" style={{ color: "var(--season-primary)" }} /> WhatsApp : +243 851 696 191
                </a>
              )}
              <p className="flex items-center gap-3" style={{ color: "var(--season-ink)" }}>
                <Mail className="w-4 h-4" style={{ color: "var(--season-primary)" }} /> contact@thequeen-boutique.com
              </p>
              <p className="flex items-center gap-3" style={{ color: "var(--season-ink)" }}>
                <MapPin className="w-4 h-4" style={{ color: "var(--season-primary)" }} /> Kinshasa, République Démocratique du Congo
              </p>
            </div>

            <div className="aspect-video rounded-xl overflow-hidden bg-[var(--season-primary-light)]/40 flex items-center justify-center border border-[var(--season-primary)]/20">
              <p className="text-xs text-[var(--season-ink)]/50">Carte Google Maps (à intégrer)</p>
            </div>
          </div>

          <div>
            {sent ? (
              <div className="p-6 rounded-xl border border-[var(--season-primary)]/30 bg-[var(--season-primary-light)]/20">
                <p className="font-display text-lg" style={{ color: "var(--season-ink)" }}>Merci pour votre message ✓</p>
                <p className="text-sm text-[var(--season-ink)]/60 mt-1">Nous vous répondrons très vite.</p>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                <input
                  required
                  aria-label="Nom complet"
                  placeholder="Nom complet"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none focus:border-[var(--season-primary)]"
                />
                <input
                  required
                  type="email"
                  aria-label="Email"
                  placeholder="Email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none focus:border-[var(--season-primary)]"
                />
                <input
                  aria-label="Téléphone"
                  placeholder="Téléphone (optionnel)"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none focus:border-[var(--season-primary)]"
                />
                <textarea
                  required
                  aria-label="Votre message"
                  placeholder="Votre message"
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none focus:border-[var(--season-primary)]"
                />
                <button
                  type="submit"
                  disabled={sendContact.isPending}
                  className="flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
                  style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
                >
                  <Send className="w-4 h-4" /> {sendContact.isPending ? "Envoi..." : "Envoyer le message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
