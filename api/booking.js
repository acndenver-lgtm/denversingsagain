// Vercel serverless function — handles booking form submissions
// Sends email to bookDenverlive@gmail.com via nodemailer / SMTP

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, phone, eventType, venue, date, message, website } = req.body;

  // Honeypot check
  if (website) {
    return res.status(200).json({ ok: true }); // silently ignore bots
  }

  // Basic validation
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  const SMTP_HOST = process.env.SMTP_HOST;
  const SMTP_PORT = process.env.SMTP_PORT || 587;
  const SMTP_USER = process.env.SMTP_USER;
  const SMTP_PASS = process.env.SMTP_PASS;
  const TO_EMAIL  = process.env.BOOKING_EMAIL || 'bookDenverlive@gmail.com';

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    // No SMTP configured — log and return success so the UX still works
    console.log('BOOKING INQUIRY (no SMTP configured):', { name, email, phone, eventType, venue, date, message });
    return res.status(200).json({ ok: true });
  }

  try {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.default.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });

    await transporter.sendMail({
      from: `"DenverSings Website" <${SMTP_USER}>`,
      to: TO_EMAIL,
      replyTo: email,
      subject: `New Booking Inquiry — ${eventType || 'Event'} from ${name}`,
      html: `
        <div style="font-family:Arial,sans-serif; max-width:600px; margin:0 auto; background:#f9f9f9; padding:2rem; border-radius:8px;">
          <h2 style="color:#1a1a1a; margin-bottom:1.5rem; border-bottom:3px solid #c9993a; padding-bottom:0.75rem;">
            New Booking Inquiry — DenverSings
          </h2>
          <table style="width:100%; border-collapse:collapse;">
            <tr><td style="padding:0.5rem 0; font-weight:bold; color:#555; width:140px;">Name:</td><td style="padding:0.5rem 0; color:#1a1a1a;">${name}</td></tr>
            <tr><td style="padding:0.5rem 0; font-weight:bold; color:#555;">Email:</td><td style="padding:0.5rem 0; color:#1a1a1a;"><a href="mailto:${email}">${email}</a></td></tr>
            <tr><td style="padding:0.5rem 0; font-weight:bold; color:#555;">Phone:</td><td style="padding:0.5rem 0; color:#1a1a1a;">${phone || 'Not provided'}</td></tr>
            <tr><td style="padding:0.5rem 0; font-weight:bold; color:#555;">Event Type:</td><td style="padding:0.5rem 0; color:#1a1a1a;">${eventType || 'Not specified'}</td></tr>
            <tr><td style="padding:0.5rem 0; font-weight:bold; color:#555;">Venue:</td><td style="padding:0.5rem 0; color:#1a1a1a;">${venue || 'Not specified'}</td></tr>
            <tr><td style="padding:0.5rem 0; font-weight:bold; color:#555;">Date:</td><td style="padding:0.5rem 0; color:#1a1a1a;">${date || 'Not specified'}</td></tr>
          </table>
          <div style="margin-top:1.5rem; padding:1rem; background:#fff; border-left:4px solid #c9993a; border-radius:4px;">
            <p style="font-weight:bold; color:#555; margin-bottom:0.5rem;">Message:</p>
            <p style="color:#1a1a1a; line-height:1.6;">${message || 'No additional message'}</p>
          </div>
          <p style="margin-top:2rem; font-size:0.8rem; color:#999;">Submitted via denversingsagain.com booking form</p>
        </div>
      `,
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Email send error:', err);
    return res.status(500).json({ error: 'Failed to send email' });
  }
}
