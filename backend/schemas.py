from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    field_validator,
    HttpUrl
)


# Original Item schemas

class ItemBase(BaseModel):
    name: str
    description: str | None = None

    @field_validator("name")
    @classmethod
    def name_must_not_be_empty(cls, value: str) -> str:
        if not value.strip():
            raise ValueError(
                "Item cannot be empty,please provide a valid item name"
            )
        return value


class ItemCreate(ItemBase):
    pass


class Item(ItemBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


# SoundSpace collection schemas

class CollectionBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def name_must_not_be_empty(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Collection name cannot be empty")

        return value


class CollectionCreate(CollectionBase):
    pass


class Collection(CollectionBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


# SoundSpace saved sound schemas

class CollectionSoundBase(BaseModel):
    freesound_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=255)
    username: str = Field(min_length=1, max_length=255)
    duration: float = Field(ge=0, allow_inf_nan=False)
    preview_url: str = Field(min_length=1, max_length=2048)
    license: str = Field(min_length=1, max_length=2048)
    source_url: str = Field(min_length=1, max_length=2048)

    @field_validator("name", "username")
    @classmethod
    def text_must_not_be_empty(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Sound information cannot be empty")

        return value

    @field_validator("preview_url", "license", "source_url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        value = value.strip()
        HttpUrl(value)

        return value


class CollectionSoundCreate(CollectionSoundBase):
    pass


class CollectionSound(CollectionSoundBase):
    id: int
    collection_id: int

    model_config = ConfigDict(from_attributes=True)