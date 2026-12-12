from pydantic import BaseModel,Field, ConfigDict, field_validator

# Base schema with common attributes
class ItemBase(BaseModel):
    name: str
    description: str | None = None

    @field_validator("name")
    @classmethod
    def name_must_not_be_empty(cls, value: str) -> str:
        if not value.strip():
            raise ValueError('Item cannot be empty,please provide a valid item name')
        return value


# Schema for creating a new item
class ItemCreate(ItemBase):
    pass

# Schema for reading/returning an item (includes id)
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
       