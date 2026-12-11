import logging
import os
from datetime import datetime, timezone
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import feedparser
import requests
from bs4 import BeautifulSoup
from fastapi import APIRouter, Query
from starlette.concurrency import run_in_threadpool
from starlette.responses import StreamingResponse

from src.mongodb.database import news_collection
from src.mongodb.models import NewsModel

router = APIRouter()
logger = logging.getLogger(__name__)


def feed_urls(pages):
    primary = os.environ["RSS_URL"]
    yield primary
    parsed = urlsplit(primary)
    for page in range(2, pages + 1):
        params = dict(parse_qsl(parsed.query))
        params["paged"] = page
        yield urlunsplit(parsed._replace(query=urlencode(params)))
    yield from (url.strip() for url in os.getenv("RSS_EXTRA_URLS", "").split(",") if url.strip())


def read_feed(url):
    response = requests.get(url, timeout=15, headers={"User-Agent": "newscapsule/1.0"})
    response.raise_for_status()
    return feedparser.parse(response.content).entries


async def fetch_and_store_news(pages=1):
    """Import feed entries while preserving summaries for previously imported URLs."""
    imported = 0
    await news_collection.create_index(
        "source", unique=True, partialFilterExpression={"source": {"$type": "string"}}
    )

    for url in dict.fromkeys(feed_urls(pages)):
        try:
            entries = await run_in_threadpool(read_feed, url)
        except requests.RequestException as error:
            logger.warning("Could not read feed from %s (%s)", urlsplit(url).hostname, type(error).__name__)
            continue

        for entry in entries:
            source = entry.get("link", "").strip()
            title = entry.get("title", "").strip()
            if not title or not source.startswith(("http://", "https://")):
                continue

            publication = entry.get("published_parsed")
            published_at = datetime(*publication[:6], tzinfo=timezone.utc) if publication else None
            media = next(
                (item["url"] for field in ("media_content", "media_thumbnail")
                 for item in entry.get(field, []) if item.get("url")),
                None,
            )
            snippets = [item.get("value", "") for item in entry.get("content", [])]
            snippets.append(entry.get("summary", ""))
            description = max(
                (BeautifulSoup(snippet, "html.parser").get_text(" ", strip=True) for snippet in snippets),
                key=len,
            )
            article = NewsModel(
                title=title,
                source=source,
                description=description,
                media=media,
                timestamp=datetime.now(timezone.utc),
                finetuned="n",
            )
            fields = {"description": description}
            if published_at is not None:
                fields["published_at"] = published_at
            result = await news_collection.update_one(
                {"source": source},
                {"$setOnInsert": article.model_dump(exclude={"description"}), "$set": fields},
                upsert=True,
            )
            imported += int(result.upserted_id is not None)

    return imported


async def event_generator(pages):
    yield "News fetching started\n"
    imported = await fetch_and_store_news(pages)
    yield f"News fetching ended. Imported {imported} new articles.\n"


@router.get("/fetch-news/")
async def trigger_news_fetch(pages: int = Query(1, ge=1, le=5)):
    return StreamingResponse(event_generator(pages), media_type="text/event-stream")
