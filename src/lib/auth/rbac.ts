export const ORGANIZER_ROLES = new Set([
  'admin',
  'host',
  'director',
  'delegate',
  'manager',
]);

export function normalizeRole(role?: string | null): string {
  return (role?.trim() || 'player').toLowerCase();
}

export function isDashboardAllowed(
  rawRole: string | null | undefined,
  requestedDashboard: string
): boolean {
  const role = normalizeRole(rawRole);
  const dash = requestedDashboard.trim().toLowerCase();

  if (!dash) return true;
  if (dash === 'tournaments') return ORGANIZER_ROLES.has(role);
  if (role === 'admin') return true;
  if (role === 'host') return dash === 'host' || dash === 'player' || dash === 'validation';
  if (role === 'player') return dash === 'player';
  if (role === 'referee' || role === 'umpire') {
    return dash === 'referee' || dash === 'player' || dash === 'umpire';
  }
  if (role === 'marshall' || role === 'marshal') return dash === 'marshal' || dash === 'marshall' || dash === 'player';
  if (role === 'director' || role === 'delegate') {
    return dash === 'director' || dash === 'player' || dash === 'delegate';
  }
  if (role === 'broadcast' || role === 'broadcaster' || role === 'network') {
    return (
      dash === 'broadcast' ||
      dash === 'broadcaster' ||
      dash === 'network' ||
      dash === 'player'
    );
  }
  if (role === 'monitor') return dash === 'monitor' || dash === 'player';
  if (role === 'manager') return dash === 'manager';
  return false;
}

export function resolveFallbackPath(rawRole: string | null | undefined): string {
  const role = normalizeRole(rawRole);
  if (role === 'referee') return '/referee';
  if (role === 'marshall' || role === 'marshal') return '/app/dashboards/marshal';
  if (role === 'broadcast' || role === 'network') {
    return '/app/dashboards/broadcaster';
  }
  return `/app/dashboards/${role}`;
}
