import { NextResponse } from "next/server";
import { MongoClient, ObjectId, type Document } from "mongodb";

const mongo = globalThis as typeof globalThis & {
  newsMongoClient?: Promise<MongoClient>;
};

function connectNewsClient() {
  if (!mongo.newsMongoClient) {
    const uri = process.env.MONGO_URI;
    if (!uri) throw new Error("MONGO_URI is not defined in environment variables");

    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    mongo.newsMongoClient = client.connect().catch(async (error: unknown) => {
      mongo.newsMongoClient = undefined;
      await client.close().catch(() => {});
      throw error;
    });
  }
  return mongo.newsMongoClient;
}

interface NewsItem {
  _id: ObjectId;
  media: string | null;
  title: string;
  description: string;
  finetuned: string;
  published_at?: Date;
  timestamp: Date;
}

export async function GET(req: Request) {
  try {
    const dbClient = await connectNewsClient();
    const db = dbClient.db("newsapp");
    const collection = db.collection<NewsItem>("news_collection");
    const url = new URL(req.url);
    const before = url.searchParams.get("before");
    const page = Number(url.searchParams.get("page") ?? "1");
    const limit = 10;
    if (before !== null && !ObjectId.isValid(before)) {
      return NextResponse.json({ error: "Invalid news cursor" }, { status: 400 });
    }
    if (before === null && (!Number.isSafeInteger(page) || page < 1)) {
      return NextResponse.json({ error: "Invalid page number" }, { status: 400 });
    }
    const pipeline: Document[] = [
      { $match: { finetuned: "y" } },
      { $set: { feedDate: { $ifNull: ["$published_at", "$timestamp"] } } },
    ];

    if (before !== null) {
      const id = new ObjectId(before);
      const anchor = await collection.findOne({ _id: id }, { projection: { published_at: 1, timestamp: 1 } });
      if (!anchor) return NextResponse.json([]);

      const date = anchor.published_at ?? anchor.timestamp;
      pipeline.push({
        $match: {
          $or: [{ feedDate: { $lt: date } }, { feedDate: date, _id: { $lt: id } }],
        },
      });
    }

    pipeline.push({ $sort: { feedDate: -1, _id: -1 } });
    if (before === null && page > 1) pipeline.push({ $skip: (page - 1) * limit });
    pipeline.push({ $limit: limit }, { $unset: "feedDate" });

    const news = await collection.aggregate<NewsItem>(pipeline).toArray();

    return NextResponse.json(news);
  } catch (error) {
    console.error("Error fetching news:", error);
    return NextResponse.json(
      { error: "Failed to fetch news" },
      { status: 500 }
    );
  }
}
