"use client";

import {
  Users,
  UserRound,
  Receipt,
  MessageCircle,
  Settings,
  Home,
  ArrowRight,
} from "pulsoicon-react";

const iconMap = {
  users: Users,
  groups: Users,
  bills: Receipt,
  messages: MessageCircle,
  admin: Settings,
  home: Home,
  arrow: ArrowRight,
};

export type AdminIconName = keyof typeof iconMap;

export default function AdminIcon({
  name,
  size = 22,
  className = "",
}: {
  name: AdminIconName;
  size?: number;
  className?: string;
}) {
  const Icon = iconMap[name];

  return <Icon size={size} className={className} />;
}