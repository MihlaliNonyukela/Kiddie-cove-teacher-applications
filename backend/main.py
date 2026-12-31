from fastapi import Depends, FastAPI, HTTPException

from auth import require_reviewer
from database import (
    delete_application, invite_application, list_applications,
    prepare_database, save_application,
)

from typing import Literal

from uuid import UUID


from pydantic import (
    BaseModel, ConfigDict, EmailStr, Field,
    StrictBool, field_validator,
)

app = FastAPI(title="Kiddie Cove Teacher Applications")
prepare_database()


class ApplicationInput(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    submissionId: UUID


    name: str = Field(min_length=1, max_length=120)
    phone: str = Field(
        min_length=1,
        max_length=32,
        pattern=r"^\+?[0-9 ().-]+$",
    )
    email: EmailStr | None = Field(default=None, max_length=254)
    experience: str = Field(min_length=1, max_length=1000)
    play: str = Field(min_length=1, max_length=1000)
    support: str = Field(min_length=1, max_length=1000)
    questionSet: Literal["classroom"]
    consent: StrictBool

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value: str) -> str:
        digits = "".join(char for char in value if char.isdigit())
        if not 7 <= len(digits) <= 15:
            raise ValueError("Phone number must contain 7 to 15 digits.")
        return value

    @field_validator("email", mode="before")
    @classmethod
    def allow_blank_email(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("consent")
    @classmethod
    def require_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Consent is required.")
        return value


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/applications/validate")
def validate_application(application: ApplicationInput):
    return {"valid": True}



@app.post("/applications", status_code=201)
def create_application(application: ApplicationInput):
    application_id = save_application(application.model_dump(mode="json"))
    return {
        "id": application_id,
        "message": "Application saved",
    }

@app.get("/reviewer/check")
def check_reviewer(username: str = Depends(require_reviewer)):
    return {"reviewer": username}



@app.get("/applications")
def get_applications(username: str = Depends(require_reviewer)):
    return {"applications": list_applications()}



@app.delete("/applications/{application_id}", status_code=204)
def remove_application(
    application_id: UUID,
    username: str = Depends(require_reviewer),
):
    if not delete_application(str(application_id)):
        raise HTTPException(status_code=404, detail="Application not found.")




@app.put("/applications/{application_id}/invite", status_code=204)
def invite_applicant(
    application_id: UUID,
    username: str = Depends(require_reviewer),
):
    if not invite_application(str(application_id)):
        raise HTTPException(status_code=404, detail="Application not found.")