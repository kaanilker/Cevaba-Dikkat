from typing import Literal
from pydantic import BaseModel, Field


ImportanceLabel = Literal["az önemli", "önemli", "çok önemli"]


class AssessmentCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    topic: str = Field(min_length=2, max_length=100)
    question: str = Field(min_length=5, max_length=2000)
    correct_answer: str = Field(min_length=5, max_length=5000)


class TermCreate(BaseModel):
    text: str = Field(min_length=1, max_length=160)
    importance_label: ImportanceLabel


class AnswerCreate(BaseModel):
    student_name: str = Field(min_length=1, max_length=100)
    answer: str = Field(min_length=1, max_length=5000)


class AnswersCreate(BaseModel):
    answers: list[AnswerCreate] = Field(min_length=1, max_length=100)
