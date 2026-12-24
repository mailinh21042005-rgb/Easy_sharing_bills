import type { Prisma } from "../generated/prisma/client";

// A personal alert belongs to its subject. Group alerts require current membership.
export function reputationAlertScope(userId: string): Prisma.ReputationAlertWhereInput {
  return {
    recipient_user_id: userId,
    OR: [
      { group_id: null, subject_user_id: userId },
      { group: { members: { some: { user_id: userId } } } },
    ],
  };
}

export async function createReputationAlerts(
  tx: Prisma.TransactionClient,
  userId: string,
  score: number
) {
  const memberships = await tx.groupMember.findMany({
    where: { user_id: userId },
    select: {
      group: {
        select: {
          id: true,
          members: {
            where: { user_id: { not: userId } },
            select: { user_id: true },
          },
        },
      },
    },
  });

  const groupAlerts = memberships.flatMap(({ group }) =>
    group.members.map((member) => ({
      subject_user_id: userId,
      recipient_user_id: member.user_id,
      group_id: group.id,
      score,
    }))
  );

  await tx.reputationAlert.createMany({
    data: [
      {
        subject_user_id: userId,
        recipient_user_id: userId,
        group_id: null,
        score,
      },
      ...groupAlerts,
    ],
  });
}
