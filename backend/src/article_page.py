from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup


def load_article_page(source_url):
    response = requests.get(
        source_url, headers={"User-Agent": "newscapsule/1.0"}, timeout=15
    )
    response.raise_for_status()
    return BeautifulSoup(response.content, "html.parser"), response.url


def get_article_image(page, page_url):
    for selector in (
        'meta[property="og:image:secure_url"]',
        'meta[property="og:image"]',
        'meta[name="twitter:image"], meta[property="twitter:image"]',
    ):
        tag = page.select_one(selector)
        content = tag.get("content", "").strip() if tag else ""
        if content:
            image_url = urljoin(page_url, content)
            parsed = urlsplit(image_url)
            if parsed.scheme in {"http", "https"} and parsed.netloc:
                return image_url
    return None
