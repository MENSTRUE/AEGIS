"""AEGIS backend configuration loaded from environment variables or .env file."""
from __future__ import annotations

import os
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[2] / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Server
    aegis_host: str = "127.0.0.1"
    aegis_port: int = 8000

    # Ollama
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "qwen2.5:1.5b"
    ollama_temperature: float = 0.0
    ollama_num_ctx: int = 2048
    ollama_num_predict: int = 256
    ollama_timeout: float = 60.0

    # Security
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Database
    database_url: str = "sqlite+aiosqlite:///./aegis.db"
    database_path: str = "./aegis.db"


settings = Settings()
