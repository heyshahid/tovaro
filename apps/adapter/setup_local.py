"""Generate paired local test credentials once. Never overwrite existing settings."""
from pathlib import Path
from secrets import token_urlsafe


def main():
    adapter = Path(__file__).resolve().parent
    api = adapter.parent / "api"
    if any((folder / ".env").exists() for folder in (api, adapter)):
        raise SystemExit("A local .env already exists. See README.md for manual setup.")
    common = {name: token_urlsafe(32) for name in (
        "DELIVERY_TOKEN", "VERIFY_TOKEN", "AD_SOURCE_TOKEN", "EVENT_SECRET"
    )}
    common["LIVE_SENDING_ENABLED"] = "false"
    base = "http://127.0.0.1:8010"
    settings = {
        api: dict(APP_ENV="development", LOCAL_ADAPTER="true",
                  DATABASE_URL="sqlite:///./studio-preview.db",
                  DELIVERY_URL=base + "/delivery", VERIFY_URL=base + "/verify",
                  AD_SOURCE_URL=base + "/ad-source"),
        adapter: dict(TOVARO_API_URL="http://127.0.0.1:8000",
                      ENABLE_SIMULATION="true", STUB_ACCEPT_DELIVERY="true",
                      STUB_DELIVERABLE="false", STUB_ACTIVE_ADS="0",
                      STUB_TRAFFIC="", ADAPTER_DB="adapter.db"),
    }
    for folder, values in settings.items():
        with (folder / ".env").open("x", encoding="utf-8") as file:
            for key, value in (common | values).items():
                file.write(f"{key}={value}\n")
    print("Created paired local .env files. Live sending is disabled.")


if __name__ == "__main__":
    main()
