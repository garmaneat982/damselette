
import mimetypes
import os
from flask import Flask, jsonify, render_template, request, send_from_directory

mimetypes.add_type("application/javascript", ".js")

app = Flask(__name__)

# Change this to whatever password you want her to use
SECRET_PASSWORD = "michiko"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    if data.get("password") == SECRET_PASSWORD:
        return jsonify({"success": True})
    return (
        jsonify({"success": False, "message": "Wrong password, try again."}),
        401,
    )


def parse_lrc(filename):
    lrc_path = os.path.join(BASE_DIR, filename)
    if not os.path.exists(lrc_path):
        print(f"[LRC DEBUG] File NOT found: {lrc_path}")
        return jsonify([])

    parsed = []
    with open(lrc_path, "r", encoding="utf-8-sig", errors="replace") as f:
        for line in f:
            line = line.strip()
            if line.startswith("[") and "]" in line:
                timestamp, text = line.split("]", 1)
                timestamp = timestamp.lstrip("[")
                try:
                    mins, secs = timestamp.split(":")
                    total_seconds = int(mins) * 60 + float(secs)
                    if text.strip():
                        parsed.append({"time": total_seconds, "text": text.strip()})
                except ValueError:
                    continue
    print(f"[LRC DEBUG] Loaded {len(parsed)} lines from {filename}")
    return jsonify(sorted(parsed, key=lambda x: x["time"]))


@app.route("/lyrics")
def get_lyrics():
    return parse_lrc("missingpicece_lyrics.lrc")


@app.route("/fairytale_lyrics")
def get_fairytale_lyrics():
    return parse_lrc("fairytalelyrics.lrc")


@app.route("/missing piece.mp3")
def song():
    return send_from_directory(BASE_DIR, "missing piece.mp3")


@app.route("/fairytale.mp3")
def fairytale_song():
    return send_from_directory(BASE_DIR, "fairytale.mp3")


@app.route("/photo.jpg")
def photo():
    return send_from_directory(BASE_DIR, "photo.jpg")


if __name__ == "__main__": 
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True, use_reloader=False)