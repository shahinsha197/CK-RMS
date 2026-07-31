"""
Railway startup script — reads PORT from environment variable directly in Python.
This avoids shell variable expansion issues with $PORT in start commands.
"""
import os
import uvicorn

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"Starting CK RMS backend on port {port}")
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, log_level="info")
