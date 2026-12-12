
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
import os
import time

# Load environment variables
load_dotenv()

# Create Flask application
app = Flask(__name__)

# Get Gemini API key
API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("GEMINI_API_KEY is missing from .env file")

# Initialize Gemini client
client = genai.Client(api_key=API_KEY)

# Gemini model
MODEL = "gemini-3.5-flash-lite"


# Home page
@app.route("/")
def index():
    return render_template("index.html")


# Chat API
@app.route("/chat", methods=["POST"])
def chat():

    data = request.get_json(silent=True) or {}
    user_message = data.get("message", "").strip()

    if not user_message:
        return jsonify({
            "error": "Message cannot be empty"
        }), 400

    # Try up to 3 times if Gemini is temporarily unavailable
    for attempt in range(3):

        try:
            response = client.models.generate_content(
                model=MODEL,
                contents=user_message
            )

            bot_reply = response.text

            if not bot_reply:
                return jsonify({
                    "error": "Gemini returned an empty response."
                }), 502

            return jsonify({
                "reply": bot_reply
            })

        except Exception as e:

            status_code = getattr(e, "status_code", None)

            # Retry temporary 503 errors
            if status_code == 503 and attempt < 2:
                app.logger.warning(
                    "Gemini is busy. Retrying attempt %s...",
                    attempt + 2
                )

                time.sleep(2 ** (attempt + 1))
                continue

            app.logger.exception("Gemini API request failed")

            if status_code == 503:
                return jsonify({
                    "error": "Gemini is temporarily busy. Please try again in a moment."
                }), 503

            return jsonify({
                "error": "Unable to generate a response. Please try again."
            }), 500


if __name__ == "__main__":
    app.run(debug=True)
