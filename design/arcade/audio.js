// 气象岛音效。首次手势调用 unlock，所有音符都使用一次性声源。
const fx = (() => {
  let ctx, bus, enabled = true, touched = false
  const voices = new Set()
  const last = new Map()
  const gaps = {tick: .047, heat: .085, pick: .034, point: .055, streak: .12, win: .45}
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  const steps = [60, 62, 64, 67, 69, 72, 74, 76, 79]

  function unlock() {
    touched = true
    if (!enabled) return false
    try {
      if (!ctx || !bus || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return false
        ctx = new Audio()
        bus = ctx.createGain()
        bus.gain.value = .16
        bus.connect(ctx.destination)
        last.clear()
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        ctx.resume()?.catch(() => {})
      }
      return true
    } catch { return false }
  }

  function enable(on) {
    enabled = !!on
    if (enabled) return touched && unlock()
    last.clear()
    // 丢弃所有排队的音符，避免重新开声后听到上一轮的结算音。
    if (ctx) for (const voice of voices) {
      try {
        const now = ctx.currentTime
        voice.gain.cancelScheduledValues(now)
        voice.gain.setTargetAtTime(0, now, .002)
        voice.osc.stop(now + .012)
      } catch {}
    }
    voices.clear()
    return false
  }

  // note / end 是 MIDI 音高。轻微的滑音模拟木槌敲击，方波只用于短促的像素音头。
  function tone(t, note, len, volume = .45, type = 'triangle', end = note) {
    if (voices.size >= 28) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    const gain = amp.gain
    const voice = {osc, gain}
    osc.type = type
    osc.frequency.setValueAtTime(hz(note), t)
    if (end !== note) osc.frequency.exponentialRampToValueAtTime(hz(end), t + len * .8)
    gain.setValueAtTime(0, t)
    gain.linearRampToValueAtTime(volume, t + .004)
    gain.exponentialRampToValueAtTime(.0001, t + len)
    osc.connect(amp)
    amp.connect(bus)
    osc.onended = () => {
      voices.delete(voice)
      osc.disconnect()
      amp.disconnect()
    }
    osc.start(t)
    osc.stop(t + len + .005)
    voices.add(voice)
  }

  function bell(t, note, strength = 1) {
    tone(t, note, .265, .50 * strength)
    tone(t, note + 12, .11, .18 * strength, 'sine')
    tone(t, note + 19, .046, .046 * strength, 'square')
  }

  function play(name, value = 0) {
    if (!enabled || !touched || !ctx || !bus || ctx.state === 'closed') return
    try {
      const t = ctx.currentTime + .005
      if (t - (last.get(name) ?? -1) < (gaps[name] ?? .028)) return
      last.set(name, t)
      const step = steps[Math.min(steps.length - 1, Math.max(0, Math.floor(+value || 0)))]
      const notes = (seq, beat, vol) => seq.forEach((n, i) => bell(t + beat * i, n, vol))
      switch (name) {
        case 'pick':
          tone(t, 64, .085, .44, 'triangle', 72)
          tone(t, 79, .038, .065, 'square')
          break
        case 'snap':
          tone(t, 58, .085, .55, 'sine', 46)
          tone(t + .018, 79, .085, .3)
          break
        case 'tick':
          tone(t, 84, .035, .18, 'triangle', 79)
          break
        case 'heat':
          tone(t, step - 5, .125, .36, 'triangle', step)
          tone(t + .015, step + 12, .09, .13, 'sine')
          break
        case 'ready': notes([72, 76, 79], .064, .83); break
        case 'launch':
          tone(t, 48, .19, .40, 'triangle', 74)
          tone(t + .065, 67, .17, .23, 'sine', 86)
          break
        case 'catch':
          tone(t, 64, .082, .46, 'sine', 48)
          bell(t + .026, step + 5, .77)
          break
        case 'point': notes([step + 7, step + 12], .066, .78); break
        case 'miss':
          tone(t, 64, .14, .40, 'triangle', 60)
          tone(t + .093, 57, .26, .46, 'triangle', 50)
          break
        case 'streak': notes([step, step + 7, step + 12], .059, .86); break
        case 'win':
          notes([67, 72, 76, 79, 81, 84], .091, .9)
          tone(t, 48, .34, .36, 'sine')
          tone(t + .27, 55, .29, .39, 'sine')
          tone(t + .455, 60, .49, .44, 'sine')
          break
        case 'reset': notes([72, 67, 60], .063, .64); break
      }
    } catch { /* 无音频设备时游戏继续 */ }
  }

  return {unlock, enable, play}
})()
