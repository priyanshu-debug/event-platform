const nodemailer = require("nodemailer");

const createTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendRegistrationConfirmation = async ({
  to,
  participantName,
  eventTitle,
  registrationId,
  ticketCategoryName,
  startDate,
  venueOrLink,
  mode,
  contactEmail,
}) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[Mailer skipped - SMTP not configured] Confirmation for ${to} (${registrationId})`);
    return false;
  }

  const formattedDate = new Date(startDate).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; color: #0f172a;">
      <h2 style="margin-top: 0;">Registration Confirmed!</h2>
      <p>Hi <strong>${participantName}</strong>,</p>
      <p>Your registration for <strong>${eventTitle}</strong> has been confirmed.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
        <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${registrationId}</p>
        <p style="margin: 4px 0;"><strong>Ticket Tier:</strong> ${ticketCategoryName}</p>
        <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${formattedDate}</p>
        <p style="margin: 4px 0;"><strong>Mode:</strong> ${mode.toUpperCase()}</p>
        <p style="margin: 4px 0;"><strong>Venue / Link:</strong> ${venueOrLink}</p>
      </div>
      <p style="font-size: 13px; color: #475569;">For any queries, contact the organizer at ${contactEmail}.</p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"Event Platform" <${process.env.SMTP_USER}>`,
    to,
    subject: `Confirmed: ${eventTitle} (${registrationId})`,
    html,
  });

  return true;
};

module.exports = { sendRegistrationConfirmation };