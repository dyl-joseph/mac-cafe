const value = process.env.MAC_CAFE_PORT ?? '5174'
export const devPort = Number(value)
if (!/^\d+$/.test(value) || devPort < 1 || devPort > 65535)
  throw Error('MAC_CAFE_PORT must be an integer between 1 and 65535')

export const devUrl = `http://localhost:${devPort}/`
