"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface NewsItem {
    _id: string;
    media: string | null;
    title: string;
    summary: string;
}

export default function FeedPage() {
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const requestInFlight = useRef(false);
    const cursor = useRef<string | null | undefined>(undefined);
    const sentinel = useRef<HTMLDivElement>(null);

    const fetchNews = useCallback(async () => {
        if (requestInFlight.current || cursor.current === null) return;

        requestInFlight.current = true;
        setLoading(true);
        setLoadFailed(false);

        try {
            const query = cursor.current
                ? `?before=${encodeURIComponent(cursor.current)}`
                : "";
            const response = await fetch(`/api/news${query}`);
            if (!response.ok) throw new Error("Failed to load news");

            const items: NewsItem[] = await response.json();
            const nextCursor = items.at(-1)?._id ?? null;
            if (nextCursor === null || nextCursor === cursor.current) {
                cursor.current = null;
                setHasMore(false);
                return;
            }

            cursor.current = nextCursor;
            setNews((previous) => {
                const seen = new Set(previous.map((item) => item._id));
                const newItems: NewsItem[] = [];
                for (const item of items) {
                    if (seen.has(item._id)) continue;
                    seen.add(item._id);
                    newItems.push(item);
                }
                return [...previous, ...newItems];
            });
        } catch {
            setLoadFailed(true);
        } finally {
            requestInFlight.current = false;
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchNews();
    }, [fetchNews]);

    useEffect(() => {
        if (loading || loadFailed || !hasMore || news.length === 0 || !sentinel.current) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) void fetchNews();
        }, { rootMargin: "200px" });

        observer.observe(sentinel.current);
        return () => observer.disconnect();
    }, [fetchNews, hasMore, loadFailed, loading, news.length]);

    return (
        <main className="flex min-h-screen flex-col items-center bg-[#022439] px-4 pb-4 pt-24">
            <div className="w-full max-w-md space-y-4">
                {news.map((item) => (
                    <article key={item._id} className="rounded-2xl bg-white p-4 text-black shadow-lg">
                        {item.media && (
                            <img
                                src={item.media}
                                alt=""
                                className="h-48 w-full rounded-lg object-cover"
                                loading="lazy"
                            />
                        )}
                        <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                        <p className="mt-1 text-sm text-gray-700">{item.summary}</p>
                    </article>
                ))}

                {hasMore && <div ref={sentinel} aria-hidden="true" className="h-px" />}

                {loading && (
                    <div role="status" className="flex justify-center py-6">
                        <span className="sr-only">Loading news</span>
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-500" />
                    </div>
                )}
                {loadFailed && (
                    <div className="py-4 text-center text-white">
                        <p>Couldn’t load the news.</p>
                        <button type="button" className="mt-2 underline" onClick={() => void fetchNews()}>
                            Try again
                        </button>
                    </div>
                )}
                {!hasMore && (
                    <p className="rounded-2xl bg-slate-900 py-2 text-center text-sm font-semibold text-white">
                        {news.length ? "You've seen it all" : "No summaries yet"}
                    </p>
                )}
            </div>
        </main>
    );
}
