import type { NavLink } from '@/lib/config/navigation';

/**
 * The four places each role goes most, in the order the tabs show them. They
 * match the mobile app's tabs, so somebody who uses both finds the same things
 * in the same place. Everything else is under More.
 */
const PHONE_TABS: Record<string, string[]> = {
  admin: ['/admin/dashboard', 'group:admin-admissions', 'group:admin-people', '/admin/messages'],
  mentor: ['/mentor/dashboard', '/mentor/approvals', '/mentor/mentees', '/mentor/messages'],
  mentee: ['/mentee/dashboard', '/mentee/tasks', '/mentee/progress', '/mentee/messages'],
};

const keyOf = (link: NavLink) => link.preferenceKey ?? link.path;

/**
 * The tabs for the links this person can actually open. A missing one (no
 * permission, or a selection round) is filled from the rest of their menu, so
 * the bar never has a tab that leads nowhere or a gap where one was.
 */
export function phoneTabs(links: NavLink[], role: string): NavLink[] {
  // Groups arrive whole until permissions have loaded. Treating one as the link
  // it is about to become keeps the tabs from changing under somebody's thumb.
  const flat = links.map((link) => (link.children?.length
    ? { ...link, preferenceKey: link.path, path: link.children[0].path, activePaths: link.children.map((c) => c.path), children: undefined }
    : link));
  const wanted = (PHONE_TABS[role] ?? [])
    .map((path) => flat.find((link) => keyOf(link) === path))
    .filter((link): link is NavLink => Boolean(link));
  return [...wanted, ...flat.filter((link) => !wanted.includes(link))].slice(0, 4);
}
