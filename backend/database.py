import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "data" / "applications.sqlite3"


def prepare_database() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    with closing(sqlite3.connect(DB_PATH)) as connection:
        with connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS applications (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    phone TEXT NOT NULL,
                    email TEXT,
                    experience TEXT NOT NULL,
                    play TEXT NOT NULL,
                    support TEXT NOT NULL,
                    question_set TEXT NOT NULL,
                    consent INTEGER NOT NULL CHECK (consent = 1),
                    consent_at TEXT NOT NULL,
                    invited_at TEXT
                )
            """)

            # Databases made before invitations existed need the new column.
            columns = [
                row[1]
                for row in connection.execute("PRAGMA table_info(applications)")
            ]
            if "invited_at" not in columns:
                connection.execute(
                    "ALTER TABLE applications ADD COLUMN invited_at TEXT"
                )


def save_application(data: dict) -> str:
    record = {
        **data,
        "id": data["submissionId"],
        "consent_at": datetime.now(timezone.utc).isoformat(),
    }

    with closing(sqlite3.connect(DB_PATH)) as connection:
        with connection:
            connection.execute("""
                INSERT INTO applications (
                    id, name, phone, email,
                    experience, play, support,
                    question_set, consent, consent_at
                )
                VALUES (
                    :id, :name, :phone, :email,
                    :experience, :play, :support,
                    :questionSet, :consent, :consent_at
                )
                ON CONFLICT (id) DO NOTHING
            """, record)

    return record["id"]


def list_applications() -> list[dict]:
    with closing(sqlite3.connect(DB_PATH)) as connection:
        connection.row_factory = sqlite3.Row
        rows = connection.execute("""
            SELECT id, name, phone, email,
                   experience, play, support,
                   question_set, consent_at, invited_at
            FROM applications
            ORDER BY consent_at DESC
        """).fetchall()

    return [dict(row) for row in rows]


def invite_application(application_id: str) -> bool:
    # COALESCE keeps the first invitation date if the button is clicked twice.
    with closing(sqlite3.connect(DB_PATH)) as connection:
        with connection:
            cursor = connection.execute(
                """
                UPDATE applications
                SET invited_at = COALESCE(invited_at, ?)
                WHERE id = ?
                """,
                (datetime.now(timezone.utc).isoformat(), application_id),
            )

    return cursor.rowcount == 1


def delete_application(application_id: str) -> bool:
    with closing(sqlite3.connect(DB_PATH)) as connection:
        with connection:
            cursor = connection.execute(
                "DELETE FROM applications WHERE id = ?",
                (application_id,),
            )

    return cursor.rowcount == 1