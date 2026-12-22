/**
 * Envio de e-mails transacionais via Brevo REST API (HTTPS porta 443).
 * Funciona no Render Free sem bloqueio de portas SMTP e aceita remetente Gmail verificado.
 */

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "https://onde-ta-passando.vercel.app").replace(
    /\/$/,
    ""
  );

const buildLayout = ({ eyebrow, title, bodyHtml, frontendUrl }) => `
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />
  </head>
  <body style="margin:0;padding:28px 16px;background-color:#09090b;font-family:Inter,-apple-system,BlinkMacSystemFont,Arial,sans-serif;color:#e4e4e7;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#111114;border:1px solid #232329;border-top:2px solid #dc2626;border-radius:14px;overflow:hidden;">
      <tr>
        <td style="padding:26px 28px 20px 28px;border-bottom:1px solid #1e1e24;">
          <table role="presentation" cellspacing="0" cellpadding="0">
            <tr>
              <td style="vertical-align:middle;padding-right:10px;">
                <img src="${frontendUrl}/images/logos/icon.png" alt="Onde Tá Passando?" width="28" height="28" style="display:block;border-radius:6px;" />
              </td>
              <td style="vertical-align:middle;">
                <span style="font-family:'Bebas Neue',Inter,Arial,sans-serif;font-size:21px;font-weight:700;letter-spacing:1.2px;color:#ffffff;line-height:1;">
                  ONDE TÁ <span style="color:#dc2626;">PASSANDO?</span>
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#dc2626;">
            ${eyebrow}
          </p>
          <h2 style="margin:0 0 14px 0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.02em;line-height:1.25;">
            ${title}
          </h2>
          ${bodyHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:18px 28px;border-top:1px solid #1e1e24;background-color:#0d0d10;">
          <p style="margin:0;font-size:11px;color:#52525b;line-height:1.6;">
            Onde Tá Passando? &bull; Descubra onde assistir filmes e séries no Brasil.<br />
            E-mail automático &bull; Dúvidas: <span style="color:#71717a;">ondetapassando@gmail.com</span>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

const sendEmail = async ({ to, subject, html, text }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    throw new Error("BREVO_API_KEY não configurada");
  }

  const senderEmail =
    process.env.BREVO_FROM_EMAIL ||
    process.env.SMTP_USER ||
    "ondetapassando@gmail.com";
  const senderName = process.env.BREVO_FROM_NAME || "Onde Tá Passando?";

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      replyTo: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Erro ao enviar email via Brevo (${response.status}):`, errorBody);
    throw new Error(`Brevo API error: ${response.status}`);
  }

  const data = await response.json();
  console.log(`Email enviado via Brevo (messageId: ${data.messageId}) - Para: ${to}`);
  return true;
};

const sendPasswordResetEmail = async (email, resetToken) => {
  const frontendUrl = getFrontendUrl();
  const resetUrl = `${frontendUrl}/redefinir-senha/${resetToken}`;

  const bodyHtml = `
    <p style="margin:0 0 24px 0;font-size:14px;line-height:1.65;color:#a1a1aa;">
      Recebemos uma solicitação para criar uma nova senha na sua conta. Clique no botão abaixo para continuar.
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;">
      <tr>
        <td>
          <a href="${resetUrl}" style="display:inline-block;padding:12px 26px;background-color:#ffffff;color:#09090b;text-decoration:none;border-radius:9999px;font-size:13px;font-weight:700;letter-spacing:-0.01em;">
            Criar nova senha &rarr;
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 18px 0;font-size:12px;line-height:1.6;color:#71717a;">
      Por segurança, este link é válido por <strong style="color:#d4d4d8;">10 minutos</strong>. Se você não fez esta solicitação, ignore este e-mail — sua senha atual continua intacta.
    </p>
    <div style="background-color:#0b0b0e;border:1px solid #1f1f25;border-radius:8px;padding:12px 14px;">
      <p style="margin:0 0 4px 0;font-size:11px;color:#71717a;">Problemas com o botão? Copie o link abaixo:</p>
      <p style="margin:0;font-size:11px;color:#a1a1aa;word-break:break-all;font-family:monospace;">
        <a href="${resetUrl}" style="color:#a1a1aa;text-decoration:none;">${resetUrl}</a>
      </p>
    </div>
  `;

  const html = buildLayout({
    eyebrow: "Segurança da conta",
    title: "Redefina sua senha",
    bodyHtml,
    frontendUrl,
  });

  const text = `Redefinição de Senha - Onde Tá Passando?

Recebemos uma solicitação para criar uma nova senha na sua conta.

Acesse o link abaixo para continuar:
${resetUrl}

Este link é válido por 10 minutos. Se você não fez esta solicitação, ignore este e-mail.`;

  return sendEmail({
    to: email,
    subject: "Redefinição de Senha - Onde Tá Passando?",
    html,
    text,
  });
};

const sendWelcomeEmail = async (email, name) => {
  const frontendUrl = getFrontendUrl();

  const bodyHtml = `
    <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#a1a1aa;">
      Sua conta está pronta. Agora você pode organizar tudo o que assiste e descobrir onde cada título está disponível nos streamings do Brasil.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 26px 0;border-top:1px solid #1f1f25;">
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #1f1f25;">
          <span style="font-size:11px;font-weight:700;color:#dc2626;margin-right:8px;">01</span>
          <span style="font-size:13px;color:#e4e4e7;font-weight:600;">Listas pessoais</span>
          <span style="display:block;font-size:12px;color:#71717a;margin-top:2px;padding-left:24px;">Salve filmes e séries em Favoritos, Quero Ver e Assistidos.</span>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #1f1f25;">
          <span style="font-size:11px;font-weight:700;color:#dc2626;margin-right:8px;">02</span>
          <span style="font-size:13px;color:#e4e4e7;font-weight:600;">Sintonia</span>
          <span style="display:block;font-size:12px;color:#71717a;margin-top:2px;padding-left:24px;">Encontre novas obras com o mesmo clima dos títulos que você ama.</span>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #1f1f25;">
          <span style="font-size:11px;font-weight:700;color:#dc2626;margin-right:8px;">03</span>
          <span style="font-size:13px;color:#e4e4e7;font-weight:600;">Assistente Murphy</span>
          <span style="display:block;font-size:12px;color:#71717a;margin-top:2px;padding-left:24px;">Tire dúvidas e peça recomendações direto na página de cada obra.</span>
        </td>
      </tr>
    </table>
    <table role="presentation" cellspacing="0" cellpadding="0">
      <tr>
        <td>
          <a href="${frontendUrl}" style="display:inline-block;padding:12px 26px;background-color:#ffffff;color:#09090b;text-decoration:none;border-radius:9999px;font-size:13px;font-weight:700;">
            Explorar catálogo &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = buildLayout({
    eyebrow: "Conta criada",
    title: `Bem-vindo, ${name}.`,
    bodyHtml,
    frontendUrl,
  });

  const text = `Bem-vindo ao Onde Tá Passando?, ${name}.

Sua conta está pronta. Agora você pode salvar suas listas pessoais, descobrir obras na Sintonia e conversar com a assistente Murphy.

Acesse: ${frontendUrl}`;

  try {
    return await sendEmail({
      to: email,
      subject: "Bem-vindo ao Onde Tá Passando?",
      html,
      text,
    });
  } catch (error) {
    console.error("Erro ao enviar email de boas-vindas:", error);
    return false;
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail,
};
