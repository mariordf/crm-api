from flask import Flask, jsonify, request
from flask_cors import CORS
import os

app = Flask(__name__)
CORS(app)

@app.route("/ping")
def ping():
    return jsonify(ok=True, msg="API Python main.py funcionando!")

@app.route("/")
def home():
    return jsonify(status="online", version="main.py")

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3000))
    app.run(host="0.0.0.0", port=port)
