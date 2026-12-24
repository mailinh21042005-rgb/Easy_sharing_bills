import { NextResponse } from "next/server";
import { dispatchDueBillReminders } from "@/lib/bill-notifications";

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json(
      { error: "Chưa cấu hình CRON_SECRET trong biến môi trường." },
      { status: 500 }
    );
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Không có quyền." }, { status: 401 });
  }

  try {
    const createdCount = await dispatchDueBillReminders();
    return NextResponse.json({ ok: true, createdCount });
  } catch (error) {
    console.error("Lỗi cron nhắc hạn hóa đơn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi quét nhắc hạn." },
      { status: 500 }
    );
  }
}