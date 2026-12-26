const pi = Math.PI
const short = (n) => Number(n.toFixed(5))

export function viewLink({ x, z, feet, seat }, yaw, pitch) {
  const where = seat ? [seat.id] : [short(x), short(z), short(feet)]
  const heading = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  return '#view=' + [1, ...where, short(heading), short(pitch)].join(',')
}

export function readView(hash, seats) {
  if (hash === '#hall') return { x: 9.15, z: 25.4, feet: 0, yaw: -0.588, pitch: -0.037 }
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
