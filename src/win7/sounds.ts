import { WIN7_SOUNDS, Win7SoundKey } from './assets';

class Win7SoundManager {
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
      const audio = new Audio(WIN7_SOUNDS[key]);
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
