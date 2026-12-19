const tau = 2 * Math.PI
const noise = () => 2 * Math.random() - 1
const vary = (n) => 1 + n * noise()

function buffer(ctx, duration, channels = 1) {
  return ctx.createBuffer(channels, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate)
}

function gain(ctx, target, level) {
  const node = ctx.createGain()
  node.gain.value = level
  node.connect(target)
  return node
}

// Sparse first reflections from the floor and walls, then a short diffuse tail.
function room(ctx, master) {
  const ir = buffer(ctx, 0.82, 2)
  for (let channel = 0; channel < 2; channel++) {
    const data = ir.getChannelData(channel)
    const rate = ir.sampleRate
    for (const [ms, amplitude] of [
      [7, 0.14],
      [16, -0.108],
      [24, 0.095],
      [38, 0.068],
      [55, -0.051],
    ]) {
      data[Math.round((ms * vary(0.09) * rate) / 1000)] = amplitude
    }
    let smooth = 0
    for (let i = Math.ceil(0.025 * rate); i < data.length; i++) {
      smooth += 0.47 * (noise() - smooth)
      data[i] += smooth * (0.016 * Math.sqrt(48000 / rate)) * Math.exp(-i / (0.121 * rate))
    }
  }
  const send = ctx.createConvolver()
  send.normalize = false
  send.buffer = ir
  send.connect(master)
  return send
}

function breeze(ctx, master) {
  // Independent air streams with slightly different speeds and vent resonances.
  const loop = buffer(ctx, 7.4)
  const samples = loop.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = noise()
  for (const side of [-1, 1]) {
    const air = ctx.createBufferSource()
    air.buffer = loop
    air.loop = true
    air.playbackRate.value = 1 + 0.062 * side
    const pan = ctx.createStereoPanner()
    pan.pan.value = 0.76 * side
    pan.connect(master)
    const stream = gain(ctx, pan, 1)
    const flutter = ctx.createOscillator()
    flutter.frequency.value = 0.081 + side * 0.023
    flutter.connect(gain(ctx, stream.gain, 0.11))
    flutter.start()
    for (const [frequency, level] of [
      [107, 0.079],
      [365, 0.013],
      [1180, 0.002],
    ]) {
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = frequency * vary(0.13)
      band.Q.value = 0.92
      air.connect(band).connect(gain(ctx, stream, level))
    }
    air.start(0, side > 0 ? 3.2 : 0)
    const fan = ctx.createOscillator()
    fan.frequency.value = side > 0 ? 118.3 : 59.4
    fan.connect(gain(ctx, stream, 0.0019))
    fan.start()
  }
}

// Build a fresh short sample per step. Two impacts for heel and toe,
// with sole friction and a little ringing only on the hardwood.
function footfall(ctx, wood, run) {
  const out = buffer(ctx, 0.48)
  const data = out.getChannelData(0)
  const pitch = vary(0.092)
  const weight = vary(0.16) * (run ? 1.25 : 1)
  const toe = (run ? 0.058 : 0.097) * vary(0.19)
  const rate = out.sampleRate
  const low = 1 - Math.exp((-tau * 195) / rate)
  const mid = 1 - Math.exp((-tau * 810) / rate)
  const high = 1 - Math.exp((-tau * (wood ? 3400 : 2200)) / rate)
  let body = 0,
    sole = 0,
    grain = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const u = Math.max(0, t - toe)
    const heel = (1 - Math.exp(-t * (wood ? 480 : 198))) * Math.exp(-23 * t)
    const ball = (1 - Math.exp(-u * 160)) * Math.exp(-29 * u)
    const pressure = heel + 0.58 * ball
    const n = noise()
    body += low * (n - body)
    sole += mid * (n - sole)
    grain += high * (n - grain)
    const thud =
      0.102 * Math.sin(tau * pitch * (64 * t + 0.52 * (1 - Math.exp(-43 * t)))) * heel +
      0.046 * Math.sin(tau * pitch * 59 * u) * ball
    const ring = wood
      ? (0.059 * Math.sin(tau * pitch * 137 * t) + 0.026 * Math.sin(tau * pitch * 322 * t)) *
        pressure *
        Math.exp(-5 * t)
      : 0
    const scrape =
      (grain - sole) * (0.041 * Math.exp(-((t - toe) ** 2) / 0.004) + (wood ? 0.135 : 0.048) * pressure)
    const clothing = (sole - body) * 0.041 * Math.exp(-((t - 0.18) ** 2) / 0.011)
    data[i] = weight * (thud + ring + scrape + clothing + pressure * (0.91 * body + 0.23 * sole))
  }
  return out
}

// Soft, irregular phrases beyond the glass. Each note has an independent
// pitch contour, vibrato and envelope to avoid a recognizable loop.
function birds(ctx) {
  const out = buffer(ctx, 1.7)
  const data = out.getChannelData(0)
  const base = 1930 * vary(0.32)
  let start = 0
  const count = 2 + Math.floor(Math.random() * 4)
  for (let note = 0; note < count; note++) {
    const duration = 0.118 * vary(0.42)
    const frequency = base * vary(0.13)
    const sweep = 0.28 * noise()
    let phase = 0
    for (let i = 0; i < duration * out.sampleRate; i++) {
      const t = i / out.sampleRate
      const u = t / duration
      phase +=
        ((tau * frequency) / out.sampleRate) *
        (1 + sweep * u + 0.19 * Math.sin(Math.PI * u) + 0.029 * Math.sin(tau * 32 * t))
      data[start + i] =
        0.0054 *
        Math.sin(Math.PI * u) ** 2 *
        (Math.sin(phase) + 0.068 * Math.sin(phase * 2) + 0.041 * noise())
    }
    start += Math.floor(out.sampleRate * (duration + 0.1 * vary(0.61)))
  }
  return out
}

export function audio(button) {
  let ctx,
    master,
    echo,
    timer,
    enabled = false,
    side = 1
  const Audio = window.AudioContext || window.webkitAudioContext
  function update() {
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? 'Mute sound' : 'Enable sound'
    button.setAttribute('aria-label', button.title)
  }
  update()
  function play(sample, pan, send) {
    const source = ctx.createBufferSource()
    const spatial = ctx.createStereoPanner()
    source.buffer = sample
    spatial.pan.value = pan
    source.connect(spatial).connect(master)
    source.connect(gain(ctx, echo, send))
    source.start()
  }
  function chirp() {
    if (!enabled || document.hidden) return
    play(birds(ctx), 0.6 * noise(), 1.55)
    timer = setTimeout(chirp, 11000 + Math.random() * 19000)
  }
  function sync() {
    clearTimeout(timer)
    update()
    if (!ctx) return
    const audible = enabled && !document.hidden
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, audible ? 0.13 : 0.009)
    if (audible) {
      ctx.resume().catch(() => {
        enabled = false
        sync()
      })
      timer = setTimeout(chirp, 4100 + Math.random() * 6200)
    } else {
      timer = setTimeout(() => ctx.suspend(), 100)
    }
  }
  if (!Audio) {
    button.disabled = true
    return () => {}
  }
  button.addEventListener('click', () => {
    if (!ctx) {
      ctx = new Audio()
      master = gain(ctx, ctx.destination, 0)
      echo = room(ctx, master)
      breeze(ctx, master)
    }
    enabled = !enabled
    sync()
  })
  document.addEventListener('visibilitychange', sync)
  return (wooden, running) => {
    if (!enabled || document.hidden || ctx.state !== 'running') return
    side *= -1
    play(footfall(ctx, wooden, running), 0.16 * side, 0.79)
  }
}
