from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AdFusion AI SaaS"
    environment: str = "development"
    secret_key: str = "change-this-secret-key-before-production"
    access_token_expire_minutes: int = 60 * 24 * 7

    database_url: str = "sqlite:///./adfusion.db"
    backend_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:5173"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    max_upload_mb: int = 10
    free_credits: int = 10
    credits_per_generation: int = 1
    watermark_free_plan: bool = True

    hf_token: str = ""
    hf_model_id: str = "black-forest-labs/FLUX.1-schnell"
    hf_provider: str = "hf-inference"
    enable_hf_background: bool = False

    stripe_secret_key: str = ""
    stripe_price_starter: str = ""
    stripe_price_pro: str = ""
    stripe_webhook_secret: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    @property
    def cors_list(self) -> List[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @property
    def storage_dir(self) -> Path:
        path = Path(__file__).resolve().parent.parent / "storage"
        path.mkdir(exist_ok=True)
        (path / "uploads").mkdir(exist_ok=True)
        (path / "results").mkdir(exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
