import type { LucideIcon } from 'lucide-react';
import {
  ClipboardCheck,
  Clapperboard,
  Image,
  KeyRound,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react';

export interface NavItem {
  /** Permission required to see this item; undefined = available to every signed-in user. */
  permission?: string;
  href: string;
  icon: LucideIcon;
  labelKey:
    | 'navDashboard'
    | 'navCredentials'
    | 'navAssets'
    | 'navProjects'
    | 'navModeration'
    | 'navUsers'
    | 'navRoles'
    | 'navAuditLogs';
  group: 'workspace' | 'platform';
}

/**
 * Single source of truth for sidebar items, gated by live RBAC permissions.
 * Only implemented sections appear here; unimplemented modules are left out
 * until their backend and UI are actually delivered.
 */
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', icon: LayoutDashboard, labelKey: 'navDashboard', group: 'workspace' },
  { href: '/workspace/credentials', icon: KeyRound, labelKey: 'navCredentials', permission: 'credential:manage', group: 'workspace' },
  { href: '/workspace/assets', icon: Image, labelKey: 'navAssets', permission: 'asset:read', group: 'workspace' },
  { href: '/workspace/projects', icon: Clapperboard, labelKey: 'navProjects', permission: 'project:read', group: 'workspace' },
  { href: '/moderation', icon: ClipboardCheck, labelKey: 'navModeration', permission: 'moderation:read', group: 'platform' },
  { href: '/admin/users', icon: Users, labelKey: 'navUsers', permission: 'admin:users:read', group: 'platform' },
  { href: '/admin/roles', icon: ShieldCheck, labelKey: 'navRoles', permission: 'admin:permissions:write', group: 'platform' },
  { href: '/admin/logs', icon: ScrollText, labelKey: 'navAuditLogs', permission: 'admin:logs:read', group: 'platform' },
];

export function visibleNavItems(permissions: readonly string[]): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.permission || permissions.includes(item.permission));
}
