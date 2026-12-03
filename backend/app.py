import os
import re
import uuid
from flask import Flask, jsonify, request, send_from_directory
from dotenv import load_dotenv
from voice import get_available_voices, generate_voice, generate_language_voice

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# index.html / style.css / script.js live in the project root (or in ./frontend if present)
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
if not os.path.exists(os.path.join(FRONTEND_DIR, "index.html")):
    FRONTEND_DIR = ROOT_DIR
AUDIO_DIR = os.path.join(ROOT_DIR, "generated_audio")
os.makedirs(AUDIO_DIR, exist_ok=True)
load_dotenv(os.path.join(ROOT_DIR, ".env"))

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024  # JSON request limit


@app.after_request
def add_cors_headers(response):
    # Lets the page also work when opened with VS Code Live Server (port 5500)
    origin = request.headers.get("Origin", "")
    if origin.startswith(("http://127.0.0.1:", "http://localhost:")):
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response


@app.route("/api/<path:_any>", methods=["OPTIONS"])
def preflight(_any):
    return ("", 204)


@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/<path:asset>")
def frontend_asset(asset):
    if asset not in {"style.css", "script.js"}:
        return jsonify({"error": "Not found"}), 404
    return send_from_directory(FRONTEND_DIR, asset)


@app.get("/api/health")
def health():
    return jsonify({"status": "healthy", "project": "VoiceOver AI"})


@app.get("/api/voices")
def voices():
    try:
        return jsonify({"success": True, "voices": get_available_voices()})
    except Exception as exc:
        app.logger.exception("Unable to load voices")
        return jsonify({"success": False, "error": str(exc)}), 502


@app.post("/api/generate")
def generate():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    voice_id = data.get("voice_id", "")
    speed = data.get("speed", 1.0)
    language = data.get("language", "en")

    if not isinstance(text, str) or not text.strip():
        return jsonify({"success": False, "error": "Please enter your script."}), 400
    if len(text) > 5000:
        return jsonify({"success": False, "error": "Maximum 5,000 characters allowed."}), 400
    if not isinstance(language, str):
        language = "en"
    if not isinstance(voice_id, str):
        voice_id = ""

    try:
        if language != "en" or not voice_id.strip() or not os.getenv("ELEVENLABS_API_KEY", "").strip():
            # Telugu / Hindi / Tamil / Kannada / Malayalam (and English without an API key)
            audio_bytes = generate_language_voice(text, language)
        else:
            try:
                audio_bytes = generate_voice(text, voice_id, speed)
            except ValueError:
                raise
            except Exception:
                app.logger.exception("ElevenLabs failed, falling back to gTTS")
                audio_bytes = generate_language_voice(text, language)
        filename = f"{uuid.uuid4().hex}.mp3"
        with open(os.path.join(AUDIO_DIR, filename), "wb") as audio_file:
            audio_file.write(audio_bytes)
        return jsonify({
            "success": True,
            "filename": filename,
            "audio_url": f"/api/audio/{filename}",
        })
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 400
    except Exception as exc:
        app.logger.exception("Voice generation failed")
        return jsonify({"success": False, "error": str(exc)}), 502


def valid_audio_name(filename):
    return bool(re.fullmatch(r"[a-f0-9]{32}\.mp3", filename))


@app.get("/api/audio/<filename>")
def audio(filename):
    if not valid_audio_name(filename):
        return jsonify({"error": "Invalid audio filename"}), 400
    return send_from_directory(AUDIO_DIR, filename, mimetype="audio/mpeg", as_attachment=False)


@app.get("/api/download/<filename>")
def download(filename):
    if not valid_audio_name(filename):
        return jsonify({"error": "Invalid audio filename"}), 400
    return send_from_directory(AUDIO_DIR, filename, mimetype="audio/mpeg", as_attachment=True)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
