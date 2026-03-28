from typing import Any, Dict, Type, List, Optional
from sqlalchemy.sql.expression import and_, ClauseElement, BinaryExpression
from sqlalchemy.ext.declarative import DeclarativeMeta
import inspect

SQLALCHEMY_QUERY_MAPPER: Dict[str, str] = {
    "eq": "__eq__",
    "ne": "__ne__",
    "lt": "__lt__",
    "lte": "__le__",
    "gt": "__gt__",
    "gte": "__ge__",
    "like": "like",
    "ilike": "ilike",
}

def dict_to_sqlalchemy_filter_options(
    model_class: Type[DeclarativeMeta], 
    search_option_dict: Dict[str, Any]
) -> Optional[BinaryExpression]:
    """
    Converts a dictionary of search options into a single combined SQLAlchemy 
    BinaryExpression (a sequence of clauses connected by AND).

    Args:
        model_class: The SQLAlchemy declarative model class (e.g., User).
        search_option_dict: The dictionary of query parameters (e.g., {'name': 'John', 'email__eq': 'j@e.com'}).

    Returns:
        A combined BinaryExpression via and_() or None if no filters are found.
    """
    sql_alchemy_filter_options: List[ClauseElement] = []
    filter_dict = search_option_dict.copy()
    keys_to_remove: Set[str] = set()
    
    for key, value in filter_dict.items():
        if "__" in key:
            continue
            
        attr = getattr(model_class, key, None)
        if attr is None or value is None:
            continue
            
        if isinstance(value, (int, float)):
            sql_alchemy_filter_options.append(attr == value)
        elif isinstance(value, str):
            sql_alchemy_filter_options.append(attr.ilike(f"%{value}%"))
        elif isinstance(value, bool):
            sql_alchemy_filter_options.append(attr.is_(value))
        
        keys_to_remove.add(key)

    for key in keys_to_remove:
        filter_dict.pop(key)
        
    for custom_option, value in filter_dict.items():
        if "__" not in custom_option or value is None:
            continue
            
        try:
            key, command = custom_option.split("__", 1)
        except ValueError:
            continue

        attr = getattr(model_class, key, None)
        if attr is None:
            continue
            
        if command == "in":
            if isinstance(value, str):
                in_list = [item.strip() for item in value.split(',')]
            elif isinstance(value, List):
                in_list = value
            else:
                continue
            sql_alchemy_filter_options.append(attr.in_(in_list))
            
        elif command == "isnull":
            is_null = str(value).lower() in ('true', '1')
            if is_null:
                sql_alchemy_filter_options.append(attr.is_(None))
            else:
                sql_alchemy_filter_options.append(attr.is_not(None))
                
        elif command in SQLALCHEMY_QUERY_MAPPER:
            sql_method = SQLALCHEMY_QUERY_MAPPER[command]
            
            if hasattr(attr, sql_method):
                sql_alchemy_filter_options.append(getattr(attr, sql_method)(value))
        
    if not sql_alchemy_filter_options:
        return None 

    return and_(*sql_alchemy_filter_options)