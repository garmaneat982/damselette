import os
from flask import Flask, jsonify, render_template, request, send_from_directory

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


@app.route("/lyrics")
def get_lyrics():
    lrc_path = os.path.join(BASE_DIR, "lyrics.lrc")
    if not os.path.exists(lrc_path):
        return jsonify([])

    parsed = []
    with open(lrc_path, "r", encoding="utf-8") as f:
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
    return jsonify(sorted(parsed, key=lambda x: x["time"]))

@app.route("/song.mp3")
def song():
  return send_from_directory(BASE_DIR, "song.mp3")


if __name__ == "__main__":
  port = int(os.environ.get("PORT", 5000))
  app.run(host="0.0.0.0", port=port, debug=True, use_reloader=False)