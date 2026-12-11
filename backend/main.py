import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from src.mongodb.database import connect_db
from src.routes.fetchnews import fetch_and_store_news, router as news_router
from src.routes.deleteoldnews import router as deleteoldnews 
from src.routes.process_news import process_unprocessed_news, router as processrouter


@asynccontextmanager
async def lifespan(_app):
    interval = int(os.getenv("NEWS_REFRESH_MINUTES", "0"))
    if interval <= 0:
        yield
        return

    scheduler = AsyncIOScheduler(timezone=timezone.utc)
    scheduler.add_job(
        fetch_and_store_news, "interval", minutes=interval, next_run_time=datetime.now(timezone.utc)
    )
    scheduler.add_job(process_unprocessed_news, "interval", minutes=1)
    scheduler.start()
    try:
        yield
    finally:
        scheduler.shutdown(wait=False)

app = FastAPI(
    title="News Agent app",
    summary="A Simple application to get the rss feed and fine tune it withh llm's and show a short.",
    lifespan=lifespan,
)


@app.get("/")
async def root():
    return {"message": "Hello from FastAPI on Vercel!"}


@app.get("/testdb")
async def root():
    try:
        return await connect_db()  # Attempt to connect to the database
    except Exception as e:
        # If connection fails, catch the error and return a helpful message
        return {"error": f"Failed to connect to MongoDB: {str(e)}"}


# Include the news routes
app.include_router(news_router)
app.include_router(processrouter)
app.include_router(deleteoldnews)
