from typing import TypeVar, Type, Any, Dict, Callable
import threading
import functools

C = TypeVar('C')

_instances: Dict[Type[Any], Any] = {}
_lock = threading.Lock()


def singleton(cls: Type[C]) -> Callable[..., C]:
    """
    Thread-safe decorator that ensures only one instance of the decorated class exists.

    Args:
        cls: The class to be decorated (e.g., AppCreator).

    Returns:
        A function (getinstance) that returns the single instance of the class.
    """
    @functools.wraps(cls)
    def getinstance(*args: Any, **kwargs: Any) -> C:
        """
        Retrieves or creates the single instance of the class.
        """
        if cls not in _instances:
            with _lock:
                if cls not in _instances:
                    _instances[cls] = cls(*args, **kwargs)
        
        return _instances[cls]

    return getinstance