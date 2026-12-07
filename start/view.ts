import edge from 'edge.js'
import { instanceName } from '#middleware/instance_header_middleware'

edge.global('isChristmasSeason', () => {
  const now = new Date()
  const month = now.getMonth()
  return month === 11 || (month === 0 && now.getDate() <= 6)
})

edge.global('azureInstance', process.env.WEBSITE_INSTANCE_ID ? instanceName : null)
