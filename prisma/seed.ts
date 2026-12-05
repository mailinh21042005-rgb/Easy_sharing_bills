import 'dotenv/config';
import { prisma } from '../lib/prisma';
import {
  CHAT_MESSAGES,
  FRIENDS,
  GROUP_MEMBERS,
  GROUPS,
  ROLES,
  USERS,
} from './seed-data';

async function main() {
  const existingUsers = await prisma.user.findMany({
    where: {
      OR: [
        { username: { in: USERS.map((u) => u.username) } },
        { email: { in: USERS.map((u) => u.email) } },
      ],
    },
    select: { id: true },
  });
  const existingUserIds = existingUsers.map((u) => u.id);

  if (existingUserIds.length > 0) {
    await prisma.chatMessage.deleteMany({
      where: { user_id: { in: existingUserIds } },
    });
    await prisma.groupMember.deleteMany({
      where: { user_id: { in: existingUserIds } },
    });
    await prisma.friend.deleteMany({
      where: {
        OR: [
          { user_id: { in: existingUserIds } },
          { friend_id: { in: existingUserIds } },
        ],
      },
    });
    await prisma.group.deleteMany({
      where: { created_by: { in: existingUserIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: existingUserIds } },
    });
  }

  const roleMap = new Map<string, number>();
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { role_name: r.role_name },
      update: {},
      create: r,
    });
    roleMap.set(role.role_name, role.id);
  }

  const createdUsers = await prisma.user.createManyAndReturn({
    data: USERS.map(({ roleName, ...u }) => ({
      ...u,
      name: [u.hodem, u.tenlot, u.ten].filter(Boolean).join(' '),
      role_id: roleMap.get(roleName)!,
    })),
  });
  const userMap = new Map(createdUsers.map((u) => [u.username, u.id]));

  const createdGroups = await prisma.group.createManyAndReturn({
    data: GROUPS.map(({ creatorUsername, ...g }) => ({
      ...g,
      created_by: userMap.get(creatorUsername)!,
    })),
  });
  const groupMap = new Map(createdGroups.map((g) => [g.name, g.id]));

  await prisma.groupMember.createMany({
    data: GROUP_MEMBERS.map(({ groupName, username, ...m }) => ({
      ...m,
      group_id: groupMap.get(groupName)!,
      user_id: userMap.get(username)!,
    })),
  });

  await prisma.friend.createMany({
    data: FRIENDS.map(({ username, friendUsername, ...f }) => ({
      ...f,
      user_id: userMap.get(username)!,
      friend_id: userMap.get(friendUsername)!,
    })),
  });

  await prisma.chatMessage.createMany({
    data: CHAT_MESSAGES.map(({ groupName, username, ...c }) => ({
      ...c,
      group_id: groupMap.get(groupName)!,
      user_id: userMap.get(username)!,
    })),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());