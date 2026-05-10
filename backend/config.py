from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    openai_api_key: str = "your_key_here"
    openai_model: str = "gpt-4o"
    whisper_model: str = "base"
    log_level: str = "INFO"
    max_file_size_mb: int = 50
    audit_log_path: str = "./logs/audit.log"
    anonymisation_salt: str = "change_this_in_production"

    class Config:
        env_file = ".env"


settings = Settings()
