import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isLowReputation } from "@/lib/reputation";
import { reputationAlertScope } from "@/lib/reputation-alerts";
import { requireReputationApiUser } from "@/lib/reputation-session";

export async function GET(req: Request) {
  try {
    const session = await requireReputationApiUser(req);
    if (!session.ok) {
      return NextResponse.json({ error: session.error }, { status: session.status });
    }

    const [user, unreadAlertsCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { reputation_score: true },
      }),
      prisma.reputationAlert.count({
        where: {
          ...reputationAlertScope(session.userId),
          read_at: null,
        },
      }),
    ]);

    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy người dùng." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      score: user.reputation_score,
      isLow: isLowReputation(user.reputation_score),
      unreadAlertsCount,
    });
  } catch (error) {
    console.error("Lỗi tải điểm uy tín:", error);
    return NextResponse.json(
      { error: "Không thể tải điểm uy tín." },
      { status: 500 }
    );
  }
}