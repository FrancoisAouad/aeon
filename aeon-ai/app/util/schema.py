from typing import Any, Optional, Dict, List, Type, Set
from pydantic import BaseModel
from pydantic._internal._model_construction import ModelMetaclass as PydanticV2ModelMetaclass

class AllOptional(PydanticV2ModelMetaclass):
    """
    Metaclass that automatically makes all fields in inheriting Pydantic models Optional.

    This is primarily used for generating dynamic schemas like Upsert or Find schemas 
    where every field in the base model is allowed to be omitted.
    """
    def __new__(
        cls, 
        name: str, 
        bases: tuple[Type[Any], ...], 
        namespaces: Dict[str, Any], 
        **kwargs: Any
    ):
        annotations: Dict[str, Any] = namespaces.get('__annotations__', {})

        for base in bases:
            if issubclass(base, BaseModel):
                if hasattr(base, 'model_fields'):
                    for field_name, field in base.model_fields.items():
                        if field_name not in annotations and field_name not in namespaces:
                            annotations[field_name] = field.annotation
                            
        for field_name, field_type in annotations.items():
            if not field_name.startswith("__"):
                annotations[field_name] = Optional[field_type]
        
        namespaces["__annotations__"] = annotations
        
        return super().__new__(cls, name, bases, namespaces, **kwargs)