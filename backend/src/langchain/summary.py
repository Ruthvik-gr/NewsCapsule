import os

import requests
from dotenv import load_dotenv
from langchain.chat_models import init_chat_model
from langchain_core.prompts import ChatPromptTemplate

from src.article_page import get_article_image, load_article_page

load_dotenv()

prompt = ChatPromptTemplate.from_messages(
    [
        ("system", "Summarize the news in up to 60 words. Use only facts in the source and return only the summary."),
        ("human", "{article}"),
    ]
)


def process_url(source_url, excerpt=""):
    """Return a summary and an image URL, using the RSS excerpt when necessary."""
    text = ""
    image = None
    try:
        soup, page_url = load_article_page(source_url)
        image = get_article_image(soup, page_url)
        article = soup.select_one("article") or soup.select_one("main") or soup
        text = " ".join(paragraph.get_text(" ", strip=True) for paragraph in article.find_all("p"))
    except requests.RequestException:
        if not excerpt.strip():
            raise

    text = text or excerpt
    if not text.strip():
        return None, image

    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
    options = {"model_kwargs": {"extra_body": {"reasoning_effort": "low"}}} if model.startswith("openai/gpt-oss-") else {}
    llm = init_chat_model(model, model_provider="groq", timeout=25, max_retries=0, **options)
    result = (prompt | llm).invoke({"article": text[:3000]}).content
    description = (result.strip() or None) if isinstance(result, str) else None
    return description, image
