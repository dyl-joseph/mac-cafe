const pi = Math.PI
const short = (n) => Number(n.toFixed(5))
const destinations = {
  '#hall': { x: 9.15, z: 25.4, feet: 0, yaw: -0.588, pitch: -0.037 },
  '#smitty': { x: 6.1, z: 30.75, feet: 0, yaw: 1.65, pitch: -0.081 },
  '#mail': { x: 7.23, z: 15.12, feet: 0, yaw: 1.526, pitch: -0.045 },
  '#foyer': { x: 9.8, z: 26.64, feet: 0, yaw: 2.74, pitch: -0.04 },
}

export function isDestination(hash) {
  return hash === '#cafe' || Object.hasOwn(destinations, hash)
}

export function viewLink({ x, z, feet, seat }, yaw, pitch) {
  const where = seat ? [seat.id] : [short(x), short(z), short(feet)]
  const heading = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  return '#view=' + [1, ...where, short(heading), short(pitch)].join(',')
}

export function readView(hash, seats) {
  if (Object.hasOwn(destinations, hash)) return destinations[hash]
  if (!hash.startsWith('#view=1,') || hash.length > 100) return
  const parts = hash.slice(8).split(',')
  if (parts.length !== 3 && parts.length !== 5) return
  const seat = parts.length === 3 ? seats.get(parts.shift()) : null
  if (seat === undefined || parts.some((s) => !/^-?\d+(\.\d+)?$/.test(s))) return
  const numbers = parts.map(Number)
  const pitch = numbers.pop(),
    yaw = numbers.pop()
  if (Math.abs(yaw) > pi + 0.00001 || Math.abs(pitch) > 1.42) return
  if (seat) return { seat, yaw, pitch }
  const [x, z, feet] = numbers
  return { x, z, feet, yaw, pitch }
}
