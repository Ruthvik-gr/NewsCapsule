to run fastapi server
~fastapi dev main.py
uvicorn main:app --reload

to run pyhon script
~python main.py

running instructions
cd backend
.\Scripts\activate
uvicorn main:app --reload

/delete-news - to delete news
fetch-news - to fetch news and store in db without llm process
process-news - to process the fetched news

## Feed refresh

Set `RSS_EXTRA_URLS` to a comma-separated list of additional feeds and
`NEWS_REFRESH_MINUTES=60` to refresh them automatically while the backend runs.
When automatic refresh is enabled, the backend also checks the summary queue every minute.
Run the scheduler in one backend process.

- `GET /fetch-news/?pages=5` imports five pages from the primary RSS feed and the latest posts from each additional feed.
- `GET /process-news/?limit=20` summarizes up to 20 pending articles. If Groq rate-limits the request, the unfinished articles stay in MongoDB for the next batch.
