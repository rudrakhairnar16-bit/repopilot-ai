"""Entry point: `python -m analyzer` starts the FastAPI service on port 8000."""

import uvicorn

from analyzer.app import app

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
