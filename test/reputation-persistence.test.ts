import "dotenv/config";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { confirmBillPayment } from "../lib/bill-payment";

const testUrl = process.env.REPUTATION_TEST_DATABASE_URL;
const cases = [
  { label: "100 to 95; duplicate participant rows", score: 100, expected: 95, offset: -3600000, paid: false, debt: 50000, rows: 2 },
  { label: "55 to 50", score: 55, expected: 50, offset: -3600000, paid: false, debt: 50000, rows: 1 },
  { label: "50 to 45; alert all groups and self", score: 50, expected: 45, offset: -3600000, paid: false, debt: 50000, rows: 1 },
  { label: "45 to 40; no duplicate alert", score: 45, expected: 40, offset: -3600000, paid: false, debt: 50000, rows: 1 },
  { label: "on time", score: 100, expected: 100, offset: 3600000, paid: false, debt: 50000, rows: 1 },
  { label: "no deadline", score: 100, expected: 100, offset: null, paid: false, debt: 50000, rows: 1 },
  { label: "historical paid row without timestamp", score: 100, expected: 100, offset: -3600000, paid: true, debt: 50000, rows: 1 },
  { label: "zero debt", score: 100, expected: 100, offset: -3600000, paid: false, debt: 0, rows: 1 },
];

describe.skipIf(!testUrl)("Reputation integration (private database)", () => {
  it.each(cases)("$label", async ({ score, expected, offset, paid, debt, rows }) => {
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: testUrl! }),
    });
    const token = randomUUID().slice(0, 12);
    const roleName = `rep-test-${token}`;
    const names = [`owner-${token}`, `payer-${token}`, `other-${token}`];

    try {
      const role = await db.role.create({ data: { role_name: roleName } });
      const makeUser = (username: string, reputation_score: number) =>
        db.user.create({
          data: {
            hodem: "Test", ten: "User", username,
            email: `${username}@example.invalid`,
            password_hash: "test-only", role_id: role.id, reputation_score,
          },
        });
      const owner = await makeUser(names[0], 100);
      const payer = await makeUser(names[1], score);
      const outsider = await makeUser(names[2], 100);

      const groups = [];
      for (const name of ["Test group A", "Test group B"]) {
        const group = await db.group.create({
          data: {
            name, created_by: owner.id,
            members: { create: [
              { user_id: owner.id },
              { user_id: payer.id },
            ] },
          },
        });
        groups.push(group.id);
      }
      const bill = await db.bill.create({
        data: {
          title: "Test reputation",
          grand_total: 100000,
          created_by: owner.id,
          due_date: offset === null ? null : new Date(Date.now() + offset),
        },
      });
      await db.billParticipant.createMany({
        data: Array.from({ length: rows }, () => ({
          bill_id: bill.id,
          user_id: payer.id,
          name: "Payer",
          total_owed: debt,
          is_paid: paid,
        })),
      });
      await db.billParticipant.create({
        data: {
          bill_id: bill.id, user_id: owner.id, name: "Owner",
          total_owed: 50000, is_paid: false,
        },
      });
      expect(await confirmBillPayment(db, bill.id, owner.id)).toEqual({ found: true });
      expect((await db.user.findUniqueOrThrow({ where: { id: owner.id } })).reputation_score).toBe(100);

      await db.notification.create({
        data: {
          user_id: payer.id, bill_id: bill.id, type: "BILL_CREATED",
          title: "Test", message: "Test", is_read: false,
        },
      });

      expect(await confirmBillPayment(db, bill.id, outsider.id)).toEqual({ found: false });
      const results = await Promise.all([
        confirmBillPayment(db, bill.id, payer.id),
        confirmBillPayment(db, bill.id, payer.id),
      ]);
      expect(results.every((result) => result.found)).toBe(true);

      const after = await db.billParticipant.findMany({
        where: { bill_id: bill.id, user_id: payer.id },
        orderBy: { id: "asc" },
      });
      expect(after.every((row) => row.is_paid)).toBe(true);
      expect(after.every((row) => paid ? row.paid_at === null : row.paid_at !== null)).toBe(true);
      expect(after.filter((row) => row.late_penalty_applied_at)).toHaveLength(expected < score ? 1 : 0);

      await confirmBillPayment(db, bill.id, payer.id);
      const repeated = await db.billParticipant.findMany({
        where: { bill_id: bill.id, user_id: payer.id },
        orderBy: { id: "asc" },
      });
      expect(repeated.map((row) => row.paid_at)).toEqual(after.map((row) => row.paid_at));

      const updated = await db.user.findUniqueOrThrow({ where: { id: payer.id } });
      expect(updated.reputation_score).toBe(expected);
      expect(await db.notification.count({
        where: { bill_id: bill.id, user_id: payer.id, is_read: false },
      })).toBe(0);

      const alerts = await db.reputationAlert.findMany({
        where: { subject_user_id: payer.id },
        select: { recipient_user_id: true, group_id: true, score: true },
      });
      if (score >= 50 && expected < 50) {
        expect(alerts).toHaveLength(3);
        expect(alerts).toEqual(expect.arrayContaining([
          { recipient_user_id: payer.id, group_id: null, score: expected },
          ...groups.map((group_id) => ({ recipient_user_id: owner.id, group_id, score: expected })),
        ]));
      } else {
        expect(alerts).toHaveLength(0);
      }
    } finally {
      try {
        await db.bill.deleteMany({ where: { creator: { username: names[0] } } });
        await db.group.deleteMany({ where: { creator: { username: names[0] } } });
        await db.user.deleteMany({ where: { username: { in: names } } });
        await db.role.deleteMany({ where: { role_name: roleName } });
      } finally {
        await db.$disconnect();
      }
    }
  }, 60000);
});
