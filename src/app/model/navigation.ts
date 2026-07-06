import {
  Headphones,
  Settings,
  UserCircle,
  type LucideIcon,
} from "lucide-react";
import type { UserSummary } from "../../entities/user/model/types";

export type WebMenuId = "listening" | "profile" | "settings";

export type WebMenu = {
  id: WebMenuId;
  label: string;
  subtitle: string;
  icon: LucideIcon;
  children?: string[];
};

export const WEB_HEADER_MENUS: WebMenu[] = [
  {
    id: "listening",
    label: "듣기 자료",
    subtitle: "화자별 음성 · 스크립트",
    icon: Headphones,
  },
  {
    id: "settings",
    label: "설정",
    subtitle: "계정 · 앱 환경",
    icon: Settings,
  },
];

export const PROFILE_MENU: WebMenu = {
  id: "profile",
  label: "프로필",
  subtitle: "내 계정 · 권한 정보",
  icon: UserCircle,
};

export function canAccessMenu(user: UserSummary | null, menu: WebMenuId) {
  return user !== null && [...WEB_HEADER_MENUS, PROFILE_MENU].some((item) => item.id === menu);
}
