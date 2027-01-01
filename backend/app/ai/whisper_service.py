
import gc
import os
import re
import subprocess
import tempfile
import wave
import threading

import numpy as np


# Resolve the FFmpeg executable lazily to avoid startup import overhead.
_ffmpeg_exe = None
_ffmpeg_lock = threading.Lock()


def _get_ffmpeg_exe() -> str:
    global _ffmpeg_exe

    if _ffmpeg_exe is None:
        with _ffmpeg_lock:
            if _ffmpeg_exe is None:
                import imageio_ffmpeg

                _ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()

    return _ffmpeg_exe


# Load Whisper model only when transcription is requested.
# Default to "tiny" for lower RAM usage; override with WHISPER_MODEL env var.
WHISPER_MODEL_NAME = os.getenv("WHISPER_MODEL", "tiny").strip() or "tiny"
model = None
_model_lock = threading.Lock()
_infer_lock = threading.Lock()


def get_whisper_model():
    """Load Whisper once, when first needed, in a thread-safe manner."""

    global model

    if model is None:
        with _model_lock:
            if model is None:
                import whisper  # lazy import: avoids loading torch at FastAPI startup

                model = whisper.load_model(WHISPER_MODEL_NAME)

    return model


FILLER_WORDS = [
    "um", "uh", "erm", "ah", "like",
    "you know", "actually", "basically", "so"
]


def extract_audio(source_path: str) -> str:
    """Extract 16 kHz mono WAV audio from a browser recording."""

    if not os.path.isfile(source_path):
        raise FileNotFoundError(
            f"Recording not found: {source_path}"
        )

    temp_audio = tempfile.NamedTemporaryFile(
        suffix=".wav",
        delete=False
    )

    audio_path = temp_audio.name
    temp_audio.close()

    try:
        subprocess.run(
            [
                _get_ffmpeg_exe(),
                "-hide_banner",
                "-loglevel", "error",
                "-nostdin",
                "-i", source_path,
                "-vn",
                "-ar", "16000",
                "-ac", "1",
                "-c:a", "pcm_s16le",
                "-y",
                audio_path,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            check=True,
        )

        return audio_path

    except (subprocess.CalledProcessError, FileNotFoundError) as exc:
        if os.path.exists(audio_path):
            os.remove(audio_path)

        error_detail = (
            exc.stderr.decode(errors="replace")
            if isinstance(exc, subprocess.CalledProcessError)
            and exc.stderr
            else str(exc)
        )

        raise RuntimeError(
            f"Audio extraction failed: {error_detail}"
        ) from exc


def count_filler_words(text: str) -> int:
    """Count filler words without matching partial words."""

    text = text.lower()
    count = 0

    for phrase in FILLER_WORDS:
        pattern = r"\b" + re.escape(phrase) + r"\b"
        count += len(re.findall(pattern, text))

    return count


def calculate_wpm(text: str, duration: float) -> float:
    words = len(text.split())

    return (
        words / (duration / 60)
        if duration > 0 else 0.0
    )


def detect_pauses(audio_path: str) -> tuple[int, float, float]:
    """Placeholder pause detection."""

    return (0, 0.0, 0.0)


def generate_report(recording_path: str) -> dict:
    """Transcribe a browser recording and calculate speech metrics."""

    audio_path = None
    raw_audio = None
    audio = None

    try:
        # Convert browser recording into 16 kHz mono WAV.
        audio_path = extract_audio(recording_path)

        # Read WAV directly instead of invoking FFmpeg through Whisper.
        with wave.open(audio_path, "rb") as wf:
            sample_rate = wf.getframerate()
            channels = wf.getnchannels()
            sample_width = wf.getsampwidth()
            frames = wf.getnframes()

            raw_audio = wf.readframes(frames)

        if sample_rate != 16000 or channels != 1 or sample_width != 2:
            raise ValueError(
                "Expected 16 kHz, mono, 16-bit PCM WAV audio."
            )

        # Convert PCM audio into normalized float32 samples and release raw bytes.
        audio = (
            np.frombuffer(raw_audio, dtype=np.int16)
            .astype(np.float32) / 32768.0
        )
        raw_audio = None

        duration = len(audio) / sample_rate

        # Load Whisper lazily and serialize inference to bound peak RAM.
        with _infer_lock:
            result = get_whisper_model().transcribe(
                audio,
                language="en",
                fp16=False,
                verbose=False,
            )

        transcript = (
            result.get("text") or ""
        ).strip()

        word_count = len(transcript.split())
        filler_count = count_filler_words(transcript)

        pause_count, total_pause, average_pause = detect_pauses(
            audio_path
        )

        return {
            "transcript": transcript,
            "duration": round(duration, 2),
            "word_count": word_count,
            "wpm": round(
                calculate_wpm(transcript, duration), 2
            ),
            "filler_words": filler_count,
            "pause_count": pause_count,
            "total_pause_duration": round(total_pause, 2),
            "average_pause": round(average_pause, 2),
            "transcription_model": f"whisper-{WHISPER_MODEL_NAME}",
        }

    finally:
        # Release temporary audio buffers and remove the temp WAV file.
        raw_audio = None
        audio = None
        if audio_path and os.path.exists(audio_path):
            os.remove(audio_path)
        gc.collect()
