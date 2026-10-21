// Sends a sample "order confirmed" email through Resend to check your setup.
// Run: node --env-file=.env scripts/test-email.mjs you@example.com
//
// Uses RESEND_API_KEY and EMAIL_FROM from .env. Nothing is written to the
// database.

const to = process.argv[2];
const key = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM || "Nails Insanity <orders@nailsinsanity.com>";

if (!to) {
  console.error("Usage: node --env-file=.env scripts/test-email.mjs you@example.com");
  process.exit(1);
}
if (!key) {
  console.error("❌ RESEND_API_KEY is not set in .env");
  process.exit(1);
}

const res = await fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    from,
    to: [to],
    subject: "Test email from Nails Insanity ✨",
    html: "<p>If you can read this, order emails are set up correctly. 💅</p>",
    text: "If you can read this, order emails are set up correctly.",
  }),
});
const body = await res.text();
if (res.ok) console.log(`✅ Sent from ${from} to ${to}. Check the inbox (and spam folder).`);
else console.error(`❌ Resend said ${res.status}: ${body}`);
