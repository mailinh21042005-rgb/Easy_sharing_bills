export interface RealtimeChatMessage {
  id: number;
  group_id: number;
  user_id: string;
  sender: string;
  text: string;
  created_at: string;
  avatar: string | null;
}

type MessageListener = (msg: RealtimeChatMessage) => void;

const globalForChatEvents = globalThis as unknown as {
  __groupChatListeners?: Map<number, Set<MessageListener>>;
};

const listenersMap =
  globalForChatEvents.__groupChatListeners ??
  new Map<number, Set<MessageListener>>();

if (!globalForChatEvents.__groupChatListeners) {
  globalForChatEvents.__groupChatListeners = listenersMap;
}

export function subscribeGroupMessages(
  groupId: number,
  listener: MessageListener
) {
  let groupListeners = listenersMap.get(groupId);
  if (!groupListeners) {
    groupListeners = new Set();
    listenersMap.set(groupId, groupListeners);
  }
  groupListeners.add(listener);

  return () => {
    const current = listenersMap.get(groupId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      listenersMap.delete(groupId);
    }
  };
}

export function emitGroupMessage(
  groupId: number,
  message: RealtimeChatMessage
) {
  const groupListeners = listenersMap.get(groupId);
  if (!groupListeners) return;

  for (const listener of groupListeners) {
    try {
      listener(message);
    } catch {
      // Bỏ qua listener đã đóng
    }
  }
}