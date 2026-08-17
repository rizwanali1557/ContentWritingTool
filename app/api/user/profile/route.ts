import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const user = await User.findById(session.user.id).select(
      "-password"
    );

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        name: user.name ?? "",
        email: user.email,
        image: user.image ?? "",
        profession: user.profession ?? "",
        bio: user.bio ?? "",
        plan: user.plan ?? "free",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, image, profession, bio } = await req.json();

  if (image && image.length > 500_000) {
    return NextResponse.json(
      { error: "Image too large. Use a smaller photo (under 500KB)." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const user = await User.findByIdAndUpdate(
      session.user.id,
      {
        $set: {
          ...(name !== undefined && { name: name.trim() }),
          ...(image !== undefined && { image }),
          ...(profession !== undefined && { profession: profession.trim() }),
          ...(bio !== undefined && { bio: bio.trim() }),
        },
      },
      { new: true }
    ).select("-password");

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        name: user.name ?? "",
        email: user.email,
        image: user.image ?? "",
        profession: user.profession ?? "",
        bio: user.bio ?? "",
        plan: user.plan ?? "free",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
