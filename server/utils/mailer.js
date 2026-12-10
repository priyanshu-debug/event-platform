const nodemailer = require("nodemailer");

const createTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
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
}) => {
  const transporter = createTransporter();
  if (!transporter) {
    return false;
  }

  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;
  const formattedDate = startDate ? new Date(startDate).toLocaleString() : "TBD";

  const textBody = [
    `Hi ${participantName},`,
    "",
    `Your registration for "${eventTitle}" is confirmed.`,
    `Registration ID: ${registrationId}`,
    `Ticket Tier: ${ticketCategoryName}`,
    `Date & Time: ${formattedDate}`,
    `Venue / Link: ${venueOrLink}`,
    "",
    "Keep your Registration ID handy for check-in or status lookup.",
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #0f172a;">
      <h2>Registration Confirmed — ${eventTitle}</h2>
      <p>Hi <strong>${participantName}</strong>,</p>
      <p>Your registration has been confirmed. Here are your pass details:</p>
      <ul>
        <li><strong>Registration ID:</strong> ${registrationId}</li>
        <li><strong>Ticket Tier:</strong> ${ticketCategoryName}</li>
        <li><strong>Date &amp; Time:</strong> ${formattedDate}</li>
        <li><strong>Venue / Link:</strong> ${venueOrLink}</li>
      </ul>
      <p style="font-size: 13px; color: #475569;">
        Keep your Registration ID handy for check-in or viewing your pass status.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject: `Confirmed: ${eventTitle} (${registrationId})`,
    text: textBody,
    html: htmlBody,
  });

  return true;
};

module.exports = {
  sendRegistrationConfirmation,
};