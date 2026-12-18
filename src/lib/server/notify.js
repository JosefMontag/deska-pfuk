export async function notifyAdmin(env, { subject, text }) {
  if (!env) return;

  const tasks = [];

  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
    tasks.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(3000),
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: env.RESEND_FROM || 'Vytesáno do kamene <onboarding@resend.dev>',
          to: [env.NOTIFY_EMAIL],
          subject,
          text
        })
      }).catch((err) => console.error('Resend notify failed:', err))
    );
  }

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        signal: AbortSignal.timeout(3000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: `${subject}\n\n${text}`
        })
      }).catch((err) => console.error('Telegram notify failed:', err))
    );
  }

  if (tasks.length) {
    await Promise.allSettled(tasks);
  }
}
