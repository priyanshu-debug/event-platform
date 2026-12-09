const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === "true", // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendRegistrationEmail({
  to,
  participantName,
  eventTitle,
  eventDate,
  registrationId,
  ticketCategory,
}) {
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2>Registration Confirmed — ${eventTitle}</h2>
      <p>Hi ${participantName || "there"},</p>
      <p>Your registration has been confirmed. Here are your details:</p>
      <ul>
        <li><strong>Registration ID:</strong> ${registrationId}</li>
        <li><strong>Ticket Category:</strong> ${ticketCategory}</li>
        <li><strong>Event Date:</strong> ${eventDate}</li>
      </ul>
    </div>
  `;

  return transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: `Confirmed: ${eventTitle} (${registrationId})`,
    html,
  });
}

module.exports = { sendRegistrationEmail };