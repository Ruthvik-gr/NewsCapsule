import asyncio
import logging
import os
from datetime import datetime, timedelta, timezone
from time import monotonic

from fastapi import APIRouter, HTTPException, Query
from groq import RateLimitError
from starlette.concurrency import run_in_threadpool
from starlette.responses import StreamingResponse

from src.langchain.summary import process_url
from src.mongodb.database import news_collection

router = APIRouter()
logger = logging.getLogger(__name__)
processing = asyncio.Lock()
resume_after = 0.0


async def process_unprocessed_news(limit=20):
    """Process a bounded batch while keeping unfinished articles in MongoDB."""
    global resume_after
    if processing.locked() or monotonic() < resume_after or not os.getenv("GROQ_API_KEY"):
        return 0

    async with processing:
        now = datetime.now(timezone.utc)
        pending = {
            "finetuned": "n",
            "$or": [
                {"summary_retry_at": {"$exists": False}},
                {"summary_retry_at": {"$lte": now}},
            ],
        }
        articles = await news_collection.find(pending).sort(
            [("published_at", -1), ("_id", -1)]
        ).limit(limit).to_list(length=limit)
        completed = 0

        for article in articles:
            identity = {"_id": article["_id"], "finetuned": "n"}
            try:
                summary, image = await run_in_threadpool(
                    process_url, article["source"], article.get("description", "")
                )
                if not summary:
                    raise ValueError("No article text or summary")
                updates = {"summary": summary, "finetuned": "y"}
                if image and not article.get("media"):
                    updates["media"] = image
                result = await news_collection.update_one(
                    identity, {"$set": updates, "$unset": {"summary_retry_at": ""}}
                )
                completed += result.modified_count
            except RateLimitError as error:
                try:
                    delay = float(error.response.headers.get("retry-after", "60"))
                except ValueError:
                    delay = 60
                resume_after = monotonic() + max(1, delay)
                logger.warning("Groq rate limit reached. Remaining articles will be retried.")
                break
            except Exception as error:
                logger.warning("Could not process article %s (%s)", article["_id"], type(error).__name__)
                await news_collection.update_one(
                    identity,
                    {"$set": {"summary_retry_at": datetime.now(timezone.utc) + timedelta(minutes=15)}},
                )

        return completed


async def event_generator(limit):
    yield "News process started\n"
    completed = await process_unprocessed_news(limit)
    yield f"News process ended. Summarized {completed} articles.\n"


@router.get("/process-news/")
async def trigger_news_fetch(limit: int = Query(20, ge=1, le=50)):
    if not os.getenv("GROQ_API_KEY"):
        raise HTTPException(status_code=503, detail="Groq API key is not configured")
    return StreamingResponse(event_generator(limit), media_type="text/event-stream")
