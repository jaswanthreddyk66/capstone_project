import io
import os
import requests
from dotenv import load_dotenv

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(ROOT_DIR, ".env"))

API_KEY = os.getenv("ELEVENLABS_API_KEY", "").strip()
BASE_URL = "https://api.elevenlabs.io/v1"


def _headers():
    if not API_KEY:
        raise RuntimeError(
            "ELEVENLABS_API_KEY is missing. Copy .env.example to .env and add your key."
        )
    return {"xi-api-key": API_KEY, "Content-Type": "application/json"}


def get_available_voices():
    response = requests.get(
        f"{BASE_URL}/voices",
        headers=_headers(),
        timeout=30,
    )
    if not response.ok:
        raise RuntimeError(f"ElevenLabs voices request failed ({response.status_code}): {response.text[:300]}")
    data = response.json()
    return [
        {
            "voice_id": voice["voice_id"],
            "name": voice.get("name", "Unnamed voice"),
            "category": voice.get("category", "Voice"),
        }
        for voice in data.get("voices", [])
        if voice.get("voice_id")
    ]


def generate_voice(text: str, voice_id: str, speed: float = 1.0) -> bytes:
    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")
    if not voice_id:
        raise ValueError("Please select a voice.")
    try:
        speed = float(speed)
    except (TypeError, ValueError):
        raise ValueError("Speech speed must be a number.")
    if not 0.7 <= speed <= 1.2:
        raise ValueError("Speech speed must be between 0.7 and 1.2.")

    response = requests.post(
        f"{BASE_URL}/text-to-speech/{voice_id}",
        headers={**_headers(), "Accept": "audio/mpeg"},
        params={"output_format": "mp3_44100_128"},
        json={
            "text": text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {
                "speed": speed,
                "stability": 0.5,
                "similarity_boost": 0.75,
            },
        },
        timeout=120,
    )
    if not response.ok:
        detail = response.text[:500]
        raise RuntimeError(f"ElevenLabs generation failed ({response.status_code}): {detail}")
    return response.content


# ---------------------------------------------------------------------------
# Multi-language speech (Telugu, Hindi, Tamil, Kannada, Malayalam, English)
# Uses Google's text-to-speech through the gTTS package. No API key needed.
# ---------------------------------------------------------------------------
SUPPORTED_LANGUAGES = {"en", "te", "hi", "ta", "kn", "ml"}


def generate_language_voice(text: str, language: str) -> bytes:
    if language not in SUPPORTED_LANGUAGES:
        raise ValueError("Unsupported language.")
    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")
    try:
        from gtts import gTTS
    except ImportError:
        raise RuntimeError(
            "The gTTS package is not installed. Run: pip install -r requirements.txt"
        )
    buffer = io.BytesIO()
    gTTS(text=text, lang=language, slow=False).write_to_fp(buffer)
    return buffer.getvalue()
