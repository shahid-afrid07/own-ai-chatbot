from pydantic import BaseModel, Field


class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=20_000)
    model: str = Field(min_length=1, max_length=200)


class ChatCreated(BaseModel):
    id: str
    title: str
    created_at: str


class ChatSummary(ChatCreated):
    pass


class MessageResponse(BaseModel):
    id: str
    role: str
    content: str
    created_at: str
    sources: list[dict] = Field(default_factory=list)
