from fastapi import APIRouter

from app.api.v1.endpoints.rag import router as rag_router

routers = APIRouter()

router_list = [
    rag_router
]

for router in router_list:
    routers.include_router(router)