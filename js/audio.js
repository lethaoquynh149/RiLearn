// Audio engine retained from original RiLearn; playback remains opt-in.
let bgmEnabled = false, sfxEnabled = true, audioCtx = null, bgmInterval = null, bgmStep = 0;
    function ensureAudioContext() {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) audioCtx = new AudioContextClass();
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    }

    const MELODY_NOTES = [
      523.25, 659.25, 783.99, 659.25,
      587.33, 698.46, 880.00, 698.46,
      493.88, 587.33, 783.99, 587.33,
      523.25, 659.25, 783.99, 1046.50
    ];

    function playBgmNote() {
      if (!bgmEnabled || !audioCtx) return;
      const now = audioCtx.currentTime;
      const freq = MELODY_NOTES[bgmStep % MELODY_NOTES.length];
      bgmStep++;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.032, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    }

    function toggleBGM() {
      ensureAudioContext();
      bgmEnabled = !bgmEnabled;
      const icon = document.getElementById("bgmIcon");
      const label = document.getElementById("bgmLabel");
      const btn = document.getElementById("bgmToggleBtn");

      if (bgmEnabled) {
        icon.textContent = "🎶";
        label.textContent = "Nhạc: Bật";
        btn.setAttribute("aria-pressed", "true");
        if (!bgmInterval) {
          playBgmNote();
          bgmInterval = setInterval(playBgmNote, 480);
        }
      } else {
        icon.textContent = "🎵";
        label.textContent = "Nhạc: Tắt";
        btn.setAttribute("aria-pressed", "false");
        if (bgmInterval) {
          clearInterval(bgmInterval);
          bgmInterval = null;
        }
      }
    }

    function toggleSFX() {
      sfxEnabled = !sfxEnabled;
      document.getElementById("sfxToggleBtn").setAttribute("aria-pressed", String(sfxEnabled));
      const icon = document.getElementById("sfxIcon");
      const label = document.getElementById("sfxLabel");
      if (sfxEnabled) {
        icon.textContent = "🔊";
        label.textContent = "Âm: Bật";
      } else {
        icon.textContent = "🔇";
        label.textContent = "Âm: Tắt";
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      }
    }

    function playSFX(type) {
      if (!sfxEnabled) return;
      ensureAudioContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "correct") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (type === "wrong") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(160, now + 0.25);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === "tick") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.06);
      }
    }

    // PDF character labels are often ALL CAPS or mixed small caps (JaMES).
    // Change only known character names, not acronyms (UK, US, TV, etc.),
    // or the displayed text, saved answers, and vocabulary keys.
    const SPEECH_NAMES = new Set('amy anna alan ben dave david dan emily gary james jane jessica joe judy julia karen kate laura lisa maria martin mike nicky patrick paul rachel sally sam sarah sophie steve sue tanya tina tom'.split(' '));
    function speechText(text) {
      return String(text ?? '').normalize('NFC').replace(/\b[A-Za-z]{2,20}\b/g, word => {
        const lower = word.toLowerCase();
        return SPEECH_NAMES.has(lower) && word !== lower ? lower[0].toUpperCase() + lower.slice(1) : word;
      });
    }

    // ==================== SPEECH SYNTHESIS (UK / US) ====================
    function speakText(text, lang = "en-US") {
      if (!sfxEnabled || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(speechText(text));
        utter.lang = lang;
        utter.rate = 0.92;
        utter.pitch = 1.02;

        const voices = window.speechSynthesis.getVoices();
        let matched = voices.find(v => v.lang === lang);
        if (!matched) {
          const prefix = lang.split("-")[0];
          matched = voices.find(v => v.lang.startsWith(lang)) || voices.find(v => v.lang.startsWith(prefix));
        }
        if (matched) utter.voice = matched;
        window.speechSynthesis.speak(utter);
      } catch (e) {
        console.warn("Speech error:", e);
      }
    }

