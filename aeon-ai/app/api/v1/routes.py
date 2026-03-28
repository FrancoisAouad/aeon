from fastapi import APIRouter

from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.user import router as user_router
from app.api.v1.endpoints.rag import router as rag_router

routers = APIRouter()

router_list = [
    auth_router, 
    user_router,
    rag_router
]

for router in router_list:
    routers.include_router(router)