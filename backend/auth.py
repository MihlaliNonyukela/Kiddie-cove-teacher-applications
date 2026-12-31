import os
import secrets

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBasic, HTTPBasicCredentials

security = HTTPBasic()


def require_reviewer(
    credentials: HTTPBasicCredentials = Depends(security),
) -> str:
    expected_password = os.environ.get("REVIEWER_PASSWORD")

    if not expected_password:
        raise HTTPException(
            status_code=503,
            detail="Reviewer login has not been configured.",
        )

    username_ok = secrets.compare_digest(
        credentials.username.encode("utf-8"),
        b"reviewer",
    )
    password_ok = secrets.compare_digest(
        credentials.password.encode("utf-8"),
        expected_password.encode("utf-8"),
    )

    if not (username_ok and password_ok):
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password.",
            headers={"WWW-Authenticate": "Basic"},
        )

    return "reviewer"