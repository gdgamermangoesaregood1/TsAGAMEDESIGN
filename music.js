export const LEVEL_CUES = { 0: 18.0, 1: 32.0, 2: 73.0 };

export class Soundtrack {
  constructor(audioFactory = null) {
    this.levelIndex = null;
    this.muted = false;
    this.disabled = false;
    this.pendingCue = null;
    this.audio = null;
    this.audioFactory = audioFactory;
  }

  _ensureAudio() {
    if (this.audio || this.disabled) return this.audio;
    try {
      const audio = this.audioFactory
        ? this.audioFactory()
        : new Audio("./audio/soundtrack.mp3");
      audio.loop = true;
      audio.volume = 0.55;
      audio.preload = "auto";
      audio.muted = this.muted;
      this.audio = audio;
    } catch {
      this.disabled = true;
    }
    return this.audio;
  }

  unlock() {
    const audio = this._ensureAudio();
    if (!audio) return;
    if (this.pendingCue !== null) {
      const cue = this.pendingCue;
      this.pendingCue = null;
      this._playFrom(cue);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.audio) {
      this.audio.muted = this.muted;
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _playFrom(cue) {
    const audio = this._ensureAudio();
    if (!audio) return;
    const seekAndPlay = () => {
      try {
        audio.currentTime = cue;
      } catch {
        // Seek will apply once metadata finishes loading.
      }
      const promise = audio.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          this.pendingCue = cue;
        });
      }
    };
    if (audio.readyState >= 1) {
      seekAndPlay();
    } else if (typeof audio.addEventListener === "function") {
      audio.addEventListener("loadedmetadata", seekAndPlay, { once: true });
      if (typeof audio.load === "function") audio.load();
    } else {
      seekAndPlay();
    }
  }

  update(levelIndex, scene) {
    if (this.disabled) return;
    if (scene === "intro") {
      if (this.audio && this.levelIndex !== null) {
        this.audio.pause();
      }
      this.pendingCue = null;
      this.levelIndex = null;
      return;
    }
    if (levelIndex === this.levelIndex) return;
    const cue = LEVEL_CUES[levelIndex];
    if (cue !== undefined) {
      this._playFrom(cue);
    }
    this.levelIndex = levelIndex;
  }
}
