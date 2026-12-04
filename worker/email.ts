interface EmailMessage {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Email-only notification service for BROS (no WhatsApp / no Telegram).
 * Uses Resend HTTP API when RESEND_API_KEY secret is configured via `wrangler secret put RESEND_API_KEY`.
 * Logs structured JSON events cleanly in Cloudflare Workers Logs when running without an API key.
 */
export async function sendEmailNotification(
  apiKey: string | undefined,
  fromAddress: string | undefined,
  msg: EmailMessage,
): Promise<void> {
  const from = fromAddress || 'BROS Siracusa <notifiche@brossiracusa.it>'

  if (!apiKey) {
    console.log(
      JSON.stringify({
        event: 'email_notification_queued_no_key',
        to: msg.to,
        subject: msg.subject,
      }),
    )
    return
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
    })

    if (!res.ok) {
      console.error(
        JSON.stringify({
          event: 'email_notification_failed',
          status: res.status,
          to: msg.to,
          subject: msg.subject,
        }),
      )
    } else {
      console.log(
        JSON.stringify({
          event: 'email_notification_sent',
          to: msg.to,
          subject: msg.subject,
        }),
      )
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'email_notification_error',
        to: msg.to,
        error: err instanceof Error ? err.message : String(err),
      }),
    )
  }
}

export async function notifyApprovedBrosByEmail(
  apiKey: string | undefined,
  fromAddress: string | undefined,
  broEmails: string[],
  payload: {
    taskId: string
    title: string
    neighborhood: string
    fixedPrice: number
    broNetPayout: number
    preferredSlot: string
    publicUrl: string
  },
): Promise<void> {
  const taskUrl = `${payload.publicUrl.replace(/\/$/, '')}/?annuncio=${encodeURIComponent(payload.taskId)}`
  const subject = `Nuovo annuncio a Siracusa (${payload.neighborhood}) · € ${payload.fixedPrice.toFixed(0)}`
  const text = [
    `Ciao Bro! È stato pubblicato un nuovo lavoro su BROS Siracusa.`,
    ``,
    `Annuncio: ${payload.title}`,
    `Zona: ${payload.neighborhood}, Siracusa`,
    `Quando: ${payload.preferredSlot}`,
    `Compenso netto per te: € ${payload.broNetPayout.toFixed(2)}`,
    ``,
    `Apri e candidati ora: ${taskUrl}`,
  ].join('\n')

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#18181B;">
      <p style="font-size:12px;font-weight:700;color:#E85D2A;text-transform:uppercase;">BROS · Siracusa</p>
      <h2 style="margin:6px 0 12px;">Nuovo lavoro disponibile a ${payload.neighborhood}</h2>
      <p style="margin:0 0 8px;"><strong>${payload.title}</strong></p>
      <p style="margin:0 0 16px;color:#52525B;">Quando: ${payload.preferredSlot} · Compenso netto: <strong style="color:#15803D;">€ ${payload.broNetPayout.toFixed(2)}</strong></p>
      <a href="${taskUrl}" style="display:inline-block;background:#E85D2A;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px;">Apri annuncio e candidati</a>
    </div>
  `

  await Promise.all(
    broEmails.map((email) => sendEmailNotification(apiKey, fromAddress, { to: email, subject, html, text })),
  )
}
