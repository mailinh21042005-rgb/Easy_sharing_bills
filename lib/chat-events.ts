export interface RealtimeChatMessage {
  id: number;
  group_id: number;
  user_id: string;
  sender: string;
  text: string;
  created_at: string;
  avatar: string | null;
}

export interface GroupSubscriber {
  userId: string;
  onMessage: (msg: RealtimeChatMessage) => void;
  onRemoved: (reason: string) => void;
}

const globalForChatEvents = globalThis as unknown as {
  __groupChatSubscribers?: Map<number, Set<GroupSubscriber>>;
};

const subscribersMap =
  globalForChatEvents.__groupChatSubscribers ??
  new Map<number, Set<GroupSubscriber>>();

if (!globalForChatEvents.__groupChatSubscribers) {
  globalForChatEvents.__groupChatSubscribers = subscribersMap;
}

export function subscribeGroupEvents(
  groupId: number,
  subscriber: GroupSubscriber
) {
  let groupSubscribers = subscribersMap.get(groupId);
  if (!groupSubscribers) {
    groupSubscribers = new Set();
    subscribersMap.set(groupId, groupSubscribers);
  }
  groupSubscribers.add(subscriber);

  return () => {
    const current = subscribersMap.get(groupId);
    if (!current) return;
    current.delete(subscriber);
    if (current.size === 0) {
      subscribersMap.delete(groupId);
    }
  };
}

export function emitGroupMessage(
  groupId: number,
  message: RealtimeChatMessage
) {
  const groupSubscribers = subscribersMap.get(groupId);
  if (!groupSubscribers) return;

  for (const subscriber of groupSubscribers) {
    try {
      subscriber.onMessage(message);
    } catch {
      // Bỏ qua kết nối đã đóng
    }
  }
}

export function emitUserRemovedFromGroup(
  groupId: number,
  targetUserId: string,
  reason = "Bạn đã bị xóa khỏi nhóm."
) {
  const groupSubscribers = subscribersMap.get(groupId);
  if (!groupSubscribers) return;

  for (const subscriber of groupSubscribers) {
    if (subscriber.userId === String(targetUserId)) {
      try {
        subscriber.onRemoved(reason);
      } catch {
        // Bỏ qua kết nối đã đóng
      }
    }
  }
}