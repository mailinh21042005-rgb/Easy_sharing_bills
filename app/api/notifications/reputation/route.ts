import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { reputationAlertScope } from "@/lib/reputation-alerts";
import { requireReputationApiUser } from "@/lib/reputation-session";

const markReadSchema = z.object({
  id: z.number().int().positive().max(2147483647),
});

export async function GET(req: Request) {
  try {
    const session = await requireReputationApiUser(req);
    if (!session.ok) {
      return NextResponse.json({ error: session.error }, { status: session.status });
    }

    const alerts = await prisma.reputationAlert.findMany({
      where: reputationAlertScope(session.userId),
      select: {
        id: true,
        subject_user_id: true,
        score: true,
        created_at: true,
        read_at: true,
        subject: { select: { hodem: true, tenlot: true, ten: true } },
        group: { select: { name: true } },
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
    });

    return NextResponse.json(
      alerts.map((alert) => ({
        id: alert.id,
        isPersonal: alert.subject_user_id === session.userId && !alert.group,
        subjectName: [alert.subject.hodem, alert.subject.tenlot, alert.subject.ten]
          .filter(Boolean)
          .join(" "),
        groupName: alert.group?.name ?? null,
        score: alert.score,
        createdAt: alert.created_at.toISOString(),
        readAt: alert.read_at?.toISOString() ?? null,
      }))
    );
  } catch (error) {
    console.error("Lỗi tải cảnh báo uy tín:", error);
    return NextResponse.json(
      { error: "Không thể tải cảnh báo uy tín." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireReputationApiUser(req);
    if (!session.ok) {
      return NextResponse.json({ error: session.error }, { status: session.status });
    }

    const parsed = markReadSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Mã cảnh báo không hợp lệ." },
        { status: 400 }
      );
    }

    const where = { ...reputationAlertScope(session.userId), id: parsed.data.id };
    const updated = await prisma.reputationAlert.updateMany({
      where: { ...where, read_at: null },
      data: { read_at: new Date() },
    });

    if (updated.count === 0) {
      // An authorized already-read alert is an idempotent success.
      const existing = await prisma.reputationAlert.findFirst({
        where,
        select: { id: true },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "Không tìm thấy cảnh báo." },
          { status: 404 }
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Lỗi đánh dấu cảnh báo:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật cảnh báo." },
      { status: 500 }
    );
  }
}
