"""Serve the Clueless Closet Next.js front end on Modal.

Deploy from the repo root (the folder with package.json):
    modal deploy modal_frontend.py
"""
import subprocess

import modal

# Public URL of the backend API. NEXT_PUBLIC_ values are baked in at build time.
API_URL = "https://rgollapa105--clueless-closet-api-fastapi-app.us-east.modal.run"

image = (
    modal.Image.from_registry("node:22-slim", add_python="3.11")
    .env({"NEXT_PUBLIC_API_URL": API_URL, "NEXT_TELEMETRY_DISABLED": "1"})
    .add_local_dir(
        ".",
        remote_path="/app",
        copy=True,
        ignore=[
            "**/node_modules",
            "**/.next",
            "**/.git",
            "**/.env*",
            "eda",
            "data",
            "design",
            "**/__pycache__",
        ],
    )
    .run_commands("cd /app && (npm ci || npm install) && npm run build")
)

app = modal.App("clueless-closet-frontend", image=image)


@app.function()
@modal.concurrent(max_inputs=100)
@modal.web_server(3000, startup_timeout=120)
def web():
    subprocess.Popen("npm start -- -H 0.0.0.0 -p 3000", shell=True, cwd="/app")
