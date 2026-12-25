// Private queue consumer: Vercel calls this at the moment a booked alarm should ring.
import { handleCallback } from '@vercel/queue'
import { getApi } from '../server/vercel.js'

export const POST = handleCallback(
  async (message) => {
    console.log('alarm', message.id, await getApi().fireAlarm(message))
  },
  { retry: (_error, { deliveryCount }) => (deliveryCount > 5 ? { acknowledge: true } : { afterSeconds: 10 * deliveryCount }) },
)
