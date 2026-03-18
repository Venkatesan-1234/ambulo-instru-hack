/**
 * Web Audio API — siren synthesiser.
 * Creates a two-tone wailing siren sound using oscillators only (no audio files needed).
 */

let audioCtx = null;
let sirenNodes = null;

function getSirenCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

export function startSiren() {
  if (sirenNodes) return; // already running
  try {
    const ctx = getSirenCtx();

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.12, ctx.currentTime);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start();

    // Wail: cycle 600Hz → 900Hz → 600Hz every 0.8s
    const wail = () => {
      if (!sirenNodes) return;
      const now = ctx.currentTime;
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(900, now + 0.4);
      osc.frequency.linearRampToValueAtTime(600, now + 0.8);
      sirenNodes.timer = setTimeout(wail, 800);
    };

    sirenNodes = { osc, gainNode, timer: null };
    wail();
  } catch {
    // Browser may block AudioContext without user gesture — silently ignore
  }
}

export function stopSiren() {
  if (!sirenNodes) return;
  try {
    clearTimeout(sirenNodes.timer);
    sirenNodes.gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    sirenNodes.osc.stop(audioCtx.currentTime + 0.05);
  } catch {}
  sirenNodes = null;
}

export function isSirenPlaying() {
  return sirenNodes !== null;
}
