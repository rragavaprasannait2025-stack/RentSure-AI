"""Local development entry point for the RentSure AI Flask backend."""

import os
from app import create_app
from app.utils.seed import seed_vehicles_if_empty

app = create_app()

if os.getenv("FLASK_ENV", "development").lower() == "development":
    with app.app_context():
        seed_vehicles_if_empty()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "1") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
