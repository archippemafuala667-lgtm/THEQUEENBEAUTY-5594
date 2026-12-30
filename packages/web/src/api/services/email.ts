import { Resend } from "resend";

// Transactional email service. Real delivery requires RESEND_API_KEY (root .env).
// Without it, we log the link to the server console instead of failing sign-up/reset —
// this keeps the app usable in "test mode" and is reported to the user as a missing config.
const resendKey = process.env.RESEND_API_KEY;
const resend = resendKey ? new Resend(resendKey) : null;
// Must be an address on a domain verified in Resend (or "onboarding@resend.dev" for tests only).
const FROM = (process.env as Record<string, string | undefined>).EMAIL_FROM || "The Queen <noreply@thequeen-boutique.com>";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function send({ to, subject, html }: SendEmailOptions) {
  if (!resend) {
    console.log(`\n[email:test-mode] RESEND_API_KEY missing — would send to ${to}`);
    console.log(`[email:test-mode] Subject: ${subject}`);
    // Links/tokens are only printed outside production — never leak them into prod logs.
    if ((process.env as Record<string, string | undefined>).NODE_ENV !== "production") console.log(`[email:test-mode] HTML:\n${html}\n`);
    return { testMode: true };
  }
  try {
    const { error } = await resend.emails.send({ from: FROM, to, subject, html });
    if (error) {
      console.error("[email] Resend error:", error);
      return { testMode: true, error: String(error) };
    }
    return { testMode: false };
  } catch (e) {
    console.error("[email] send failed:", e);
    return { testMode: true, error: String(e) };
  }
}

function shell(title: string, bodyHtml: string, ctaLabel: string, ctaUrl: string) {
  return `
  <div style="background:#F7F2EA;padding:32px 0;font-family:Georgia,serif;">
    <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E7D9BE;border-radius:16px;overflow:hidden;">
      <div style="background:#15100E;padding:24px 32px;">
        <span style="color:#E9C776;font-size:22px;letter-spacing:0.06em;">The <b>Queen</b></span>
      </div>
      <div style="padding:32px;color:#231A16;">
        <h1 style="font-size:20px;margin:0 0 16px;">${title}</h1>
        <p style="font-size:14px;line-height:1.6;color:#4B3B32;">${bodyHtml}</p>
        <a href="${ctaUrl}" style="display:inline-block;margin-top:20px;background:#B3202D;color:#FFF8EF;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px;">${ctaLabel}</a>
        <p style="font-size:12px;color:#8A7A6C;margin-top:24px;">Si le bouton ne fonctionne pas, copiez ce lien : <br/>${ctaUrl}</p>
      </div>
    </div>
  </div>`;
}

export async function sendVerificationEmail(to: string, url: string) {
  return send({
    to,
    subject: "Confirmez votre e-mail — The Queen",
    html: shell(
      "Bienvenue chez The Queen 👑",
      "Confirmez votre adresse e-mail pour activer toutes les fonctionnalités de votre compte (commandes, favoris, notifications).",
      "Confirmer mon e-mail",
      url,
    ),
  });
}

export async function sendPasswordResetEmail(to: string, url: string) {
  return send({
    to,
    subject: "Réinitialisez votre mot de passe — The Queen",
    html: shell(
      "Réinitialisation du mot de passe",
      "Une demande de réinitialisation de mot de passe a été reçue pour ce compte. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.",
      "Choisir un nouveau mot de passe",
      url,
    ),
  });
}

export async function sendOrderConfirmationEmail(to: string, orderNumber: string, total: string) {
  return send({
    to,
    subject: `Commande #${orderNumber} reçue — en attente de vérification du paiement`,
    html: shell(
      "Merci pour votre commande !",
      `Votre commande #${orderNumber} d'un montant de ${total} a bien été reçue. Nous vérifions votre transfert Mobile Money : vous serez prévenue dès que le paiement est confirmé. Aucune action supplémentaire n'est nécessaire.`,
      "Suivre ma commande",
      `${process.env.WEBSITE_URL ?? ""}/compte`,
    ),
  });
}

export async function sendPaymentDecisionEmail(to: string, orderNumber: string, confirmed: boolean, reason?: string) {
  const safeReason = (reason ?? "").replace(/[<>&"]/g, "");
  return send({
    to,
    subject: confirmed ? `Paiement confirmé — commande #${orderNumber}` : `Paiement non confirmé — commande #${orderNumber}`,
    html: shell(
      confirmed ? "Paiement confirmé" : "Paiement non confirmé",
      confirmed
        ? `Nous avons bien reçu votre paiement Mobile Money pour la commande #${orderNumber}. Nous préparons votre commande.`
        : `Nous n'avons pas pu confirmer votre paiement pour la commande #${orderNumber}.${safeReason ? ` Motif : ${safeReason}.` : ""} Contactez-nous sur WhatsApp avec votre numéro de commande si vous pensez qu'il s'agit d'une erreur.`,
      "Mon compte",
      `${process.env.WEBSITE_URL ?? ""}/compte`,
    ),
  });
}
