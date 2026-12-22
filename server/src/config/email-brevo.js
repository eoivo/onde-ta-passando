/**
 * Envio de e-mails transacionais via Brevo REST API (HTTPS porta 443).
 * Funciona no Render Free sem bloqueio de portas SMTP e aceita remetente Gmail verificado.
 */

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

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
  const frontendUrl = (
    process.env.FRONTEND_URL || "https://onde-ta-passando.vercel.app"
  ).replace(/\/$/, "");
  const resetUrl = `${frontendUrl}/redefinir-senha/${resetToken}`;

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style="margin:0;padding:24px;background-color:#0a0a0a;font-family:Inter,Arial,sans-serif;color:#e5e5e5;">
        <div style="max-width:560px;margin:0 auto;background-color:#121215;border:1px solid #26262a;border-radius:16px;padding:32px;">
          <div style="text-align:center;margin-bottom:28px;">
            <span style="font-size:22px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#ffffff;">
              ONDE TÁ <span style="color:#dc2626;">PASSANDO?</span>
            </span>
          </div>

          <h2 style="margin:0 0 12px 0;font-size:20px;color:#ffffff;">Redefinição de senha</h2>
          <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#a3a3a3;">
            Recebemos uma solicitação para redefinir a senha da sua conta no <strong style="color:#ffffff;">Onde Tá Passando?</strong>.
          </p>

          <div style="text-align:center;margin:28px 0;">
            <a href="${resetUrl}" style="display:inline-block;padding:12px 28px;background-color:#dc2626;color:#ffffff;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:600;">
              Redefinir senha
            </a>
          </div>

          <p style="margin:0 0 8px 0;font-size:12px;color:#737373;">
            Ou copie e cole este link no navegador:
          </p>
          <p style="margin:0 0 20px 0;font-size:12px;color:#a3a3a3;word-break:break-all;">
            ${resetUrl}
          </p>

          <div style="background-color:#1a1a1f;border-left:3px solid #dc2626;border-radius:8px;padding:14px 16px;font-size:12px;color:#a3a3a3;line-height:1.6;">
            <strong style="color:#ffffff;">Importante:</strong><br />
            • Este link expira em <strong style="color:#ffffff;">10 minutos</strong>.<br />
            • Se você não solicitou esta redefinição, basta ignorar este e-mail.
          </div>

          <div style="text-align:center;margin-top:28px;padding-top:16px;border-top:1px solid #26262a;font-size:11px;color:#525252;">
            Este é um e-mail automático, por favor não responda.<br />
            &copy; ${new Date().getFullYear()} Onde Tá Passando?
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Redefinição de Senha - Onde Tá Passando?

Recebemos uma solicitação para redefinir a senha da sua conta.

Acesse o link abaixo para criar uma nova senha:
${resetUrl}

Este link expira em 10 minutos.
Se você não solicitou esta redefinição, ignore este e-mail.`;

  return sendEmail({
    to: email,
    subject: "Redefinição de Senha - Onde Tá Passando?",
    html,
    text,
  });
};

const sendWelcomeEmail = async (email, name) => {
  const frontendUrl = (
    process.env.FRONTEND_URL || "https://onde-ta-passando.vercel.app"
  ).replace(/\/$/, "");

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style="margin:0;padding:24px;background-color:#0a0a0a;font-family:Inter,Arial,sans-serif;color:#e5e5e5;">
        <div style="max-width:560px;margin:0 auto;background-color:#121215;border:1px solid #26262a;border-radius:16px;padding:32px;">
          <div style="text-align:center;margin-bottom:28px;">
            <span style="font-size:22px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#ffffff;">
              ONDE TÁ <span style="color:#dc2626;">PASSANDO?</span>
            </span>
          </div>

          <h2 style="margin:0 0 12px 0;font-size:20px;color:#ffffff;">Bem-vindo, ${name}!</h2>
          <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#a3a3a3;">
            Sua conta foi criada com sucesso no <strong style="color:#ffffff;">Onde Tá Passando?</strong>.
          </p>

          <div style="background-color:#1a1a1f;border-radius:10px;padding:16px 18px;margin:20px 0;font-size:13px;color:#d4d4d4;line-height:1.7;">
            <strong style="color:#ffffff;">O que você pode fazer agora:</strong><br />
            • Descobrir em quais streamings seus filmes e séries estão disponíveis<br />
            • Salvar obras em Favoritos, Quero Ver e Assistidos<br />
            • Explorar obras parecidas na Sintonia<br />
            • Conversar com a assistente Murphy sobre qualquer título
          </div>

          <div style="text-align:center;margin:28px 0;">
            <a href="${frontendUrl}" style="display:inline-block;padding:12px 28px;background-color:#dc2626;color:#ffffff;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:600;">
              Começar a explorar
            </a>
          </div>

          <div style="text-align:center;margin-top:28px;padding-top:16px;border-top:1px solid #26262a;font-size:11px;color:#525252;">
            Este é um e-mail automático, por favor não responda.<br />
            &copy; ${new Date().getFullYear()} Onde Tá Passando?
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Bem-vindo ao Onde Tá Passando?, ${name}!

Sua conta foi criada com sucesso.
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

