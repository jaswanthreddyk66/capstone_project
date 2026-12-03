# VoiceOver AI — Capstone starter project

A local Flask + ElevenLabs text-to-speech web application. The frontend is served by Flask, so you do **not** need Live Server or CORS configuration.

## Requirements
- Windows 10/11
- Python 3.10 or newer
- Internet connection
- An ElevenLabs account with API access/available usage

## Setup (Windows PowerShell)

Open this project folder in VS Code, then run:

```powershell
py -m venv venv
.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `.env` and replace the placeholder with your own ElevenLabs API key:

```env
ELEVENLABS_API_KEY=your_real_private_api_key
```

Keep `.env private. Do not send it to anyone or commit it to GitHub.

## Run

From the project root (`capstone`):

```powershell
.\venv\Scripts\python.exe backend/app.py
```

Open this in your browser:

http://127.0.0.1:5000

Keep the terminal running while using the app. Press Ctrl+C to stop the server.

## Health check
http://127.0.0.1:5000/api/health

## Languages
Telugu, Hindi, Tamil, Kannada, Malayalam and English are spoken in the selected language through Google text-to-speech (gTTS, no key needed, internet required). English uses ElevenLabs when an API key is set. The server must be running for non-English speech.

## Features
- Live voice list fetched from the configured ElevenLabs account
- Text-to-speech generation using `eleven_multilingual_v2`
- Speech speed setting
- MP3 playback and download
- Recent generation history stored in the current browser's local storage

## Important notes
- The project cannot generate audio until you add a valid API key and your account has access/usage.
- Voice names and availability come from the API account; no sample voice IDs are hardcoded.
- History metadata is saved in the browser. Audio files are saved locally in `generated_audio/`.
- This is a local educational prototype, not a production deployment. Before public deployment, add authentication, authorization, request throttling, secure file retention, and appropriate privacy controls.
- The API key is only read by the Python backend. Never put it in frontend JavaScript.
