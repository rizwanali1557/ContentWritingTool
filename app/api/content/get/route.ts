import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import mongoose from "mongoose";
import Content from "@/models/Content";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Content id is required" }, { status: 400 });
  }

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid content id" }, { status: 400 });
  }

  try {
    await connectDB();
    const doc = await Content.findOne({
      _id: id,
      userId: session.user.id,
    }).lean();

    if (!doc || Array.isArray(doc)) {
      return NextResponse.json({ error: "Content not found" }, { status: 404 });
    }

    const content = doc as unknown as {
      _id: unknown;
      userId: unknown;
      createdAt?: Date;
      [key: string]: unknown;
    };

    return NextResponse.json({
      content: {
        ...content,
        _id: String(content._id),
        userId: String(content.userId),
        createdAt: content.createdAt?.toISOString?.() ?? content.createdAt,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load content" }, { status: 500 });
  }
}
