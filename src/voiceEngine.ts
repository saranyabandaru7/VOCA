export interface VoiceEngine {
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string) => void;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionEvent {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

const browserWindow = window as SpeechWindow;

let recognition: SpeechRecognitionInstance | null = null;
let audioStream: MediaStream | null = null;
let audioContext: AudioContext | null = null;
let animationFrame = 0;

export function createVoiceEngine(
  onText: (text: string) => void,
  onListeningChange: (listening: boolean) => void,
  onVoiceLevel: (level: number) => void
): VoiceEngine {
  const Recognition =
    browserWindow.SpeechRecognition ||
    browserWindow.webkitSpeechRecognition;

  async function startAudioMeter() {
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      if (!recognition) {
        audioStream.getTracks().forEach((track) => track.stop());
        audioStream = null;
        return;
      }

      audioContext = new AudioContext();

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;

      const microphone =
        audioContext.createMediaStreamSource(audioStream);

      microphone.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);

      const measureVolume = () => {
        if (!recognition) return;

        analyser.getByteTimeDomainData(data);

        let sum = 0;

        for (const value of data) {
          const normalized = (value - 128) / 128;
          sum += normalized * normalized;
        }

        const rms = Math.sqrt(sum / data.length);

        const level =
          rms < 0.015 ? 0 : Math.min(1, (rms - 0.015) * 10);

        onVoiceLevel(level);

        animationFrame = requestAnimationFrame(measureVolume);
      };

      measureVolume();
    } catch (error) {
      console.warn("Audio visualizer unavailable:", error);
    }
  }

  function stopAudioMeter() {
    cancelAnimationFrame(animationFrame);

    audioStream?.getTracks().forEach((track) => track.stop());
    audioStream = null;

    if (audioContext) {
      void audioContext.close();
      audioContext = null;
    }

    onVoiceLevel(0);
  }

  function startListening() {
    if (!Recognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (recognition) return;

    recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const results = Array.from(event.results);

      const finalTranscript = results
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript)
        .join(" ");

      if (finalTranscript.trim()) {
        onText(finalTranscript.trim());
      }
    };

    recognition.onerror = (event) => {
      console.error("Voice error:", event.error);
      stopAudioMeter();
      onListeningChange(false);
    };

    recognition.onend = () => {
      recognition = null;
      stopAudioMeter();
      onListeningChange(false);
    };

    try {
      recognition.start();
      onListeningChange(true);
      void startAudioMeter();
    } catch (error) {
      console.error("Could not start microphone:", error);
      recognition = null;
      stopAudioMeter();
      onListeningChange(false);
    }
  }

  function stopListening() {
    if (recognition) {
      recognition.stop();
    } else {
      stopAudioMeter();
    }
  }

  function speak(text: string) {
    window.speechSynthesis.cancel();

    const message = new SpeechSynthesisUtterance(text);
    message.lang = "en-IN";
    message.rate = 0.95;
    message.pitch = 1;

    window.speechSynthesis.speak(message);
  }

  return { startListening, stopListening, speak };
}