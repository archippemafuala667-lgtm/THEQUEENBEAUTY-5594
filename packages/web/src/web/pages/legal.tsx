import { Layout } from "../components/layout";
import { Seo } from "../components/seo";

const CONTENT: Record<string, { title: string; body: string[] }> = {
  mentions: {
    title: "Mentions légales",
    body: [
      "The Queen est une boutique en ligne exploitée depuis Kinshasa, République Démocratique du Congo.",
      "Directrice de la publication : Fondatrice de The Queen. Contact : contact@thequeen-boutique.com.",
      "Hébergement : plateforme Runable. Ce contenu est un exemple fourni avec la maquette — à personnaliser avec vos informations légales réelles (numéro RCCM, identifiant fiscal, adresse du siège, etc.).",
    ],
  },
  confidentialite: {
    title: "Politique de confidentialité",
    body: [
      "The Queen collecte uniquement les données nécessaires au traitement de vos commandes : nom, email, téléphone, adresse de livraison.",
      "Ces données ne sont jamais vendues à des tiers et sont utilisées uniquement pour vous contacter au sujet de votre commande ou de notre newsletter (si vous y êtes inscrite).",
      "Vous pouvez demander la suppression de vos données à tout moment en nous contactant à contact@thequeen-boutique.com.",
      "Ce texte est un exemple — à faire valider par un professionnel du droit avant mise en production.",
    ],
  },
  cgv: {
    title: "Conditions générales de vente",
    body: [
      "Les prix affichés sont en Dollars américains (USD) ou Francs congolais (FC), toutes taxes comprises sauf indication contraire.",
      "Les commandes sont confirmées par email après vérification manuelle de votre paiement Mobile Money.",
      "Les délais de livraison varient selon la zone géographique et sont communiqués lors de la commande.",
      "Les retours sont acceptés sous 7 jours pour les articles non utilisés et dans leur emballage d'origine (hors produits alimentaires et cosmétiques ouverts).",
      "Ce texte est un exemple — à adapter et faire valider juridiquement avant mise en production.",
    ],
  },
};

export function LegalPage({ slug }: { slug: string }) {
  const content = CONTENT[slug] ?? CONTENT.mentions;

  return (
    <Layout>
      <Seo title={content.title} description={content.title} />
      <div className="max-w-[800px] mx-auto px-4 md:px-8 py-16">
        <h1 className="font-display text-3xl mb-8" style={{ color: "var(--season-ink)" }}>{content.title}</h1>
        <div className="space-y-4 text-sm text-[var(--season-ink)]/70 leading-relaxed">
          {content.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </Layout>
  );
}
