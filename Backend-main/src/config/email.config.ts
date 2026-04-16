import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

/**
 * Crea (o reutiliza) el transporter de Nodemailer.
 * Soporta Gmail SMTP y cualquier otro servidor SMTP.
 */
const getTransporter = (): nodemailer.Transporter | null => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    console.log('⚠️  SMTP_USER / SMTP_PASS no configurados. Los emails no se enviarán.');
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,            // true para 465, false para 587
      auth: { user, pass },
    });
    console.log('📧 Nodemailer (SMTP) inicializado correctamente');
  }

  return transporter;
};

export const emailConfig = {
  from: process.env.EMAIL_FROM || `SGPM <${process.env.SMTP_USER}>`,
  adminEmail: process.env.ADMIN_EMAIL || 'admin@usantoto.edu.co'
};

/**
 * Envía un email usando Nodemailer (SMTP / Gmail).
 * Retorna true si se envió correctamente, false si hubo error.
 */
export const sendEmail = async (options: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> => {
  const smtp = getTransporter();
  if (!smtp) {
    console.warn('📧 Email no enviado (SMTP no configurado):', options.subject);
    return false;
  }

  try {
    const info = await smtp.sendMail({
      from: emailConfig.from,
      to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    console.log('✅ Email enviado correctamente. ID:', info.messageId);
    return true;
  } catch (err) {
    console.error('❌ Excepción al enviar email:', err);
    return false;
  }
};
