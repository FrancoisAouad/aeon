"""
Helper utilities to ensure logging infrastructure is ready.
Call this before initializing the FastAPI app.
"""
import os
import json
import logging
from pathlib import Path
from typing import Optional


def ensure_log_directories(log_config_path: str = "logging.json") -> None:
    """
    Parse logging config and ensure all file handler directories exist.
    
    Args:
        log_config_path: Path to logging JSON config file
    """
    try:
        config_path = Path(log_config_path)
        if not config_path.exists():
            print(f"Warning: Logging config not found at {log_config_path}")
            return
        
        with open(config_path) as f:
            config = json.load(f)
        
        handlers = config.get("handlers", {})
        
        for handler_name, handler_config in handlers.items():
            handler_class = handler_config.get("class", "")
            
            if "FileHandler" in handler_class or "RotatingFileHandler" in handler_class:
                filename = handler_config.get("filename")
                
                if filename:
                    log_file = Path(filename)
                    log_dir = log_file.parent
                    
                    if not log_dir.exists():
                        log_dir.mkdir(parents=True, exist_ok=True)
                        print(f"✓ Created log directory: {log_dir}")
                    
                    if not os.access(log_dir, os.W_OK):
                        print(f"⚠ Warning: No write permission for {log_dir}")
        
        print("✓ Log directories validated")
        
    except Exception as e:
        print(f"Warning: Could not validate log directories: {e}")


def get_safe_logging_config(
    config_path: Optional[str] = None,
    fallback_to_console: bool = True
) -> dict:
    """
    Load logging config with automatic fallback to console-only if files fail.
    
    Args:
        config_path: Path to logging config JSON
        fallback_to_console: If True, fall back to console logging on error
    
    Returns:
        Dictionary config for logging.config.dictConfig()
    """
    if config_path:
        try:
            with open(config_path) as f:
                config = json.load(f)
            
            ensure_log_directories(config_path)
            
            return config
        except Exception as e:
            print(f"Warning: Failed to load logging config from {config_path}: {e}")
    
    if fallback_to_console:
        print("Using console-only logging configuration")
        return {
            "version": 1,
            "disable_existing_loggers": False,
            "formatters": {
                "standard": {
                    "format": "%(asctime)s [%(levelname)s] %(name)s - %(message)s",
                    "datefmt": "%Y-%m-%d %H:%M:%S"
                }
            },
            "handlers": {
                "console": {
                    "class": "logging.StreamHandler",
                    "level": "INFO",
                    "formatter": "standard",
                    "stream": "ext://sys.stdout"
                }
            },
            "loggers": {
                "uvicorn": {"handlers": ["console"], "level": "INFO", "propagate": False},
                "fastapi": {"handlers": ["console"], "level": "INFO", "propagate": False},
                "app": {"handlers": ["console"], "level": "DEBUG", "propagate": False}
            },
            "root": {
                "handlers": ["console"],
                "level": "INFO"
            }
        }
    
    raise ValueError("No valid logging configuration available")


def setup_logging_safe(
    config_path: str = "logging.json",
    environment: str = "production"
) -> None:
    """
    Safe logging setup with automatic directory creation and fallbacks.
    
    Args:
        config_path: Path to logging JSON config
        environment: Environment name (development/staging/production)
    """
    import logging.config
    
    ensure_log_directories(config_path)
    
    try:
        config = get_safe_logging_config(config_path, fallback_to_console=True)
        logging.config.dictConfig(config)
        
        logger = logging.getLogger(__name__)
        logger.info(f"Logging initialized successfully for {environment} environment")
        logger.info(f"Using config: {config_path}")
        
    except Exception as e:
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        logging.error(f"Failed to configure logging: {e}")
        logging.warning("Using basic logging configuration")


def quick_setup(environment: str = None) -> None:
    """
    One-line logging setup for main.py.
    
    Usage:
        from app.util.setup import quick_setup
        quick_setup()  # or quick_setup("production")
    
    Args:
        environment: Environment name (auto-detected if None)
    """
    if environment is None:
        environment = os.getenv("ENVIRONMENT", "development")
    
    config_files = ["logging-production.json", "logging.json"]
    
    for config_file in config_files:
        if Path(config_file).exists():
            try:
                setup_logging_safe(config_file, environment)
                return
            except Exception as e:
                print(f"Warning: Failed to use {config_file}: {e}")
                continue
    
    print("Using fallback console-only logging")
    import logging
    logging.basicConfig(
        level=logging.DEBUG if environment == "development" else logging.INFO,
        format='%(asctime)s [%(levelname)s] %(name)s - %(message)s'
    )