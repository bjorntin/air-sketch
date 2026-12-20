let context;
export const audio = {
  enabled: true,
  unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !this.enabled) return;
    try {
      context ??= new Audio();
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch {
      // Sound is optional on devices with restricted audio.
    }
  },
  play(event) {
    if (!this.enabled) return;
    if (event === 'success' || event === 'down') {
      try { navigator.vibrate?.(event === 'success' ? 30 : 8); } catch {}
    }
    if (context?.state !== 'running') return;
    const notes = { down: [740], up: [480], tick: [960], success: [523, 659, 784, 1047] };
    const duration = event === 'success' ? 0.24 : event === 'tick' ? 0.1 : 0.055;
    notes[event].forEach((frequency, index) => {
      const tone = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.075;
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      tone.connect(gain).connect(context.destination);
      tone.start(start);
      tone.stop(start + duration);
    });
  },
};
