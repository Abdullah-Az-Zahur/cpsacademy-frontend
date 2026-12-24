import nodemailer from "nodemailer";

type AdminNotification = {
  subject: string;
  text: string;
};

export async function sendAdminNotification({ subject, text }: AdminNotification) {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const recipient = process.env.ADMIN_EMAIL;
  if (!user || !pass || !recipient) {
    throw new Error("Missing EMAIL_USER, EMAIL_PASS, or ADMIN_EMAIL configuration");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"CPS Academy" <${user}>`,
    to: recipient,
    subject,
    text,
  });
}
