interface TelegramAlertPayload {
  taskId: string
  title: string
  city: string
  neighborhood: string
  fixedPrice: number
  broNetPayout: number
  preferredSlot: string
  publicUrl: string
}

/**
 * Optional zero-cost Bro notification via Telegram Bot API.
 * Only executes if TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID secrets are set via `wrangler secret put`.
 */
export async function sendTelegramNewTaskAlert(
  token: string | undefined,
  chatId: string | undefined,
  payload: TelegramAlertPayload,
): Promise<void> {
  if (!token || !chatId) return

  const taskUrl = `${payload.publicUrl.replace(/\/$/, '')}/?annuncio=${encodeURIComponent(payload.taskId)}`
  const text = [
    `Nuovo lavoro BROS · ${payload.city} (${payload.neighborhood})`,
    `${payload.title}`,
    `Prezzo fisso: € ${payload.fixedPrice.toFixed(2)} (Netto Bro: € ${payload.broNetPayout.toFixed(2)})`,
    `Quando: ${payload.preferredSlot}`,
    `Candidati ora: ${taskUrl}`,
  ].join('\n')

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: false,
      }),
    })
    if (!res.ok) {
      console.error(
        JSON.stringify({
          event: 'telegram_alert_failed',
          status: res.status,
          taskId: payload.taskId,
        }),
      )
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'telegram_alert_error',
        taskId: payload.taskId,
        error: err instanceof Error ? err.message : String(err),
      }),
    )
  }
}
