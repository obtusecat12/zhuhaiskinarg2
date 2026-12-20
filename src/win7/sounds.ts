import { WIN7_SOUNDS, Win7SoundKey } from './assets';

class Win7SoundManager {
  // Keep one reusable player per cue. The accelerator can release idle buffers.
  private players = new Map<Win7SoundKey, HTMLAudioElement>();

  freeIdlePlayers() {
    let count = 0;
    for (const [key, player] of this.players) {
      if (!player.paused && !player.ended) continue;
      player.removeAttribute('src');
      player.load();
      this.players.delete(key);
      count++;
    }
    return count;
  }

  private volume = 0.5;
  private muted = false;
  private enabled = true;

  setVolume(vol0to100: number) {
    this.volume = Math.max(0, Math.min(1, vol0to100 / 100));
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  play(key: Win7SoundKey) {
    if (!this.enabled || this.muted || this.volume <= 0) return;
    try {
      const stored = this.players.get(key);
      const audio = stored?.paused ? stored : new Audio(WIN7_SOUNDS[key]);
      if (!stored) this.players.set(key, audio);
      if (audio.ended) audio.currentTime = 0;
      audio.volume = this.volume * 0.45;
      audio.play().catch(() => {
        // Ignore browser autoplay policy errors before user gesture
      });
    } catch {
      // Ignore audio errors
    }
  }
}

export const win7Sound = new Win7SoundManager();
