// Audio: procedural WebAudio — engine hum, skid, boost whoosh, countdown
// beeps and a finish fanfare. No sound files, no network.
// One job: make the race audible without any assets.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidSource = null;
  let skidGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
    // Engine: two detuned sawtooths through a low-pass filter.
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'square';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter);
    engineOsc2.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
    engineOsc2.start();
    // Skid: looped noise buffer.
    const len = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    skidSource = ctx.createBufferSource();
    skidSource.buffer = buffer;
    skidSource.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 1100;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    skidSource.connect(skidFilter);
    skidFilter.connect(skidGain);
    skidGain.connect(ctx.destination);
    skidSource.start();
    started = true;
  }

  function resume() {
    ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  function beep(freq, when, duration, volume = 0.16, type = 'sine') {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + when);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + duration + 0.05);
  }

  return {
    unlock() { resume(); },
    setMuted(m) {
      muted = m;
      if (engineGain) engineGain.gain.value = 0;
      if (skidGain) skidGain.gain.value = 0;
    },
    isMuted() { return muted; },
    // Called every frame while racing: engine pitch follows speed.
    update(speedPercent, offRoad, boosting, racing) {
      if (!started || muted || !ctx) return;
      const t = ctx.currentTime;
      const target = racing ? 0.05 + speedPercent * 0.075 : 0;
      engineGain.gain.setTargetAtTime(target, t, 0.08);
      engineOsc.frequency.setTargetAtTime(55 + speedPercent * 165 + (boosting ? 40 : 0), t, 0.06);
      engineOsc2.frequency.setTargetAtTime(28 + speedPercent * 82 + (boosting ? 20 : 0), t, 0.06);
      const skid = racing && (offRoad && speedPercent > 0.25 ? 0.06 : 0);
      skidGain.gain.setTargetAtTime(skid, t, 0.05);
    },
    countdown(final) {
      resume();
      beep(final ? 880 : 440, 0, final ? 0.5 : 0.18, 0.2, final ? 'triangle' : 'sine');
    },
    boost() {
      resume();
      if (!ctx || muted) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    },
    crash() {
      resume();
      beep(90, 0, 0.25, 0.25, 'square');
    },
    lap() {
      resume();
      beep(660, 0, 0.12, 0.15);
      beep(880, 0.12, 0.2, 0.15);
    },
    fanfare() {
      resume();
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => beep(freq, i * 0.14, 0.3, 0.18, 'triangle'));
    },
  };
}
