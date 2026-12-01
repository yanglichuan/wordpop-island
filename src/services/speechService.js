const ACCENT_LOCALE_MAP = Object.freeze({
  us: 'en-US',
  uk: 'en-GB',
});

const NORMAL_SPEECH_RATE = 0.94;
const SLOW_SPEECH_RATE = 0.68;

/**
 * Wraps Web Speech API for clear US/UK English pronunciation of words and example sentences.
 */
export class SpeechService {
  constructor() {
    this.accent = 'us';
    this.isSlowMode = false;
    this.cachedVoices = [];
    this.initVoiceLoader();
  }

  /** @returns {boolean} */
  get isSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  initVoiceLoader() {
    if (!this.isSupported) {
      return;
    }
    const refreshVoices = () => {
      this.cachedVoices = window.speechSynthesis.getVoices() || [];
    };
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
  }

  /** @param {'us' | 'uk'} nextAccent */
  setAccent(nextAccent) {
    if (nextAccent in ACCENT_LOCALE_MAP) {
      this.accent = nextAccent;
    }
  }

  /** @param {boolean} shouldSpeakSlowly */
  setSlowMode(shouldSpeakSlowly) {
    this.isSlowMode = Boolean(shouldSpeakSlowly);
  }

  /**
   * Speak an English word or sentence.
   * @param {string} text
   * @param {{ isSlow?: boolean, onEnd?: () => void }} [options]
   * @returns {boolean}
   */
  speak(text, options = {}) {
    if (!this.isSupported || typeof text !== 'string' || !text.trim()) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.trim());
      const locale = ACCENT_LOCALE_MAP[this.accent];
      utterance.lang = locale;
      utterance.rate = (options.isSlow ?? this.isSlowMode) ? SLOW_SPEECH_RATE : NORMAL_SPEECH_RATE;
      utterance.pitch = 1.04;

      const preferredVoice = this.pickBestVoice(locale);
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      if (typeof options.onEnd === 'function') {
        utterance.onend = options.onEnd;
      }
      window.speechSynthesis.speak(utterance);
      return true;
    } catch (error) {
      console.error('[SpeechService] Speech playback failed:', error);
      return false;
    }
  }

  /** @param {string} locale */
  pickBestVoice(locale) {
    const voices = this.cachedVoices.length ? this.cachedVoices : window.speechSynthesis.getVoices();
    const exactMatch = voices.find((voice) => voice.lang === locale && !voice.name.includes('Compact'));
    if (exactMatch) {
      return exactMatch;
    }
    return voices.find((voice) => voice.lang.startsWith(locale.slice(0, 2))) || null;
  }
}
