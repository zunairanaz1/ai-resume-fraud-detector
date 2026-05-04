"""
database.py — Persistence layer (MongoDB primary, SQLite fallback)
==================================================================
Set MONGODB_URI env var to enable MongoDB.
Falls back to SQLite (results.db) automatically.
"""

import os
import json
import sqlite3
import logging
from datetime import datetime
from typing import Optional

from models import AnalysisResult

logger = logging.getLogger("fraud-detector.db")

SQLITE_PATH = "results.db"
MONGODB_URI = os.getenv("MONGODB_URI", "")


# ─── SQLite backend ────────────────────────────────────────────────────────────

class SQLiteManager:
    def __init__(self, db_path: str = SQLITE_PATH):
        self.db_path = db_path
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS analyses (
                    job_id    TEXT PRIMARY KEY,
                    filename  TEXT,
                    timestamp TEXT,
                    data      TEXT
                )
            """)
            conn.commit()
        logger.info("SQLite DB ready at %s", self.db_path)

    async def save_result(self, job_id: str, result: AnalysisResult):
        try:
            with sqlite3.connect(self.db_path) as conn:
                conn.execute(
                    "INSERT OR REPLACE INTO analyses VALUES (?,?,?,?)",
                    (job_id, result.filename, result.timestamp,
                     result.model_dump_json()),
                )
                conn.commit()
            logger.info("Saved result %s to SQLite", job_id)
        except Exception as exc:
            logger.error("SQLite save error: %s", exc)

    async def get_result(self, job_id: str) -> Optional[AnalysisResult]:
        try:
            with sqlite3.connect(self.db_path) as conn:
                row = conn.execute(
                    "SELECT data FROM analyses WHERE job_id=?", (job_id,)
                ).fetchone()
            if row:
                return AnalysisResult.model_validate_json(row[0])
        except Exception as exc:
            logger.error("SQLite get error: %s", exc)
        return None

    async def list_results(self, limit: int = 20, skip: int = 0):
        try:
            with sqlite3.connect(self.db_path) as conn:
                rows = conn.execute(
                    "SELECT data FROM analyses ORDER BY timestamp DESC LIMIT ? OFFSET ?",
                    (limit, skip),
                ).fetchall()
            return [AnalysisResult.model_validate_json(r[0]) for r in rows]
        except Exception as exc:
            logger.error("SQLite list error: %s", exc)
            return []


# ─── MongoDB backend ───────────────────────────────────────────────────────────

class MongoManager:
    def __init__(self, uri: str):
        try:
            from pymongo import MongoClient
            self.client = MongoClient(uri, serverSelectionTimeoutMS=3000)
            self.col = self.client["fraud_detector"]["analyses"]
            # Test connection
            self.client.server_info()
            logger.info("Connected to MongoDB.")
        except Exception as exc:
            logger.warning("MongoDB unavailable (%s), using SQLite fallback.", exc)
            raise

    async def save_result(self, job_id: str, result: AnalysisResult):
        try:
            doc = json.loads(result.model_dump_json())
            doc["_id"] = job_id
            self.col.replace_one({"_id": job_id}, doc, upsert=True)
        except Exception as exc:
            logger.error("MongoDB save error: %s", exc)

    async def get_result(self, job_id: str) -> Optional[AnalysisResult]:
        try:
            doc = self.col.find_one({"_id": job_id}, {"_id": 0})
            if doc:
                return AnalysisResult(**doc)
        except Exception as exc:
            logger.error("MongoDB get error: %s", exc)
        return None

    async def list_results(self, limit: int = 20, skip: int = 0):
        try:
            docs = list(
                self.col.find({}, {"_id": 0})
                .sort("timestamp", -1)
                .skip(skip)
                .limit(limit)
            )
            return [AnalysisResult(**d) for d in docs]
        except Exception as exc:
            logger.error("MongoDB list error: %s", exc)
            return []


# ─── Auto-select backend ───────────────────────────────────────────────────────

def _create_manager():
    if MONGODB_URI:
        try:
            return MongoManager(MONGODB_URI)
        except Exception:
            pass
    return SQLiteManager()


db_manager = _create_manager()
