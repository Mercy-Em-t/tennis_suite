import { describe, it, expect } from 'vitest';
import {
  normalizeRole,
  isDashboardAllowed,
  resolveFallbackPath,
} from '../rbac';

describe('middleware RBAC helpers', () => {
  describe('normalizeRole', () => {
    it('lowercases, trims, and defaults missing values to player', () => {
      expect(normalizeRole('HOST')).toBe('host');
      expect(normalizeRole('  Referee  ')).toBe('referee');
      expect(normalizeRole(undefined)).toBe('player');
      expect(normalizeRole(null)).toBe('player');
      expect(normalizeRole('')).toBe('player');
    });
  });

  describe('isDashboardAllowed', () => {
    it('restricts player strictly to player dashboard', () => {
      expect(isDashboardAllowed('PLAYER', 'player')).toBe(true);
      expect(isDashboardAllowed(undefined, 'player')).toBe(true);
      expect(isDashboardAllowed('PLAYER', 'host')).toBe(false);
      expect(isDashboardAllowed('PLAYER', 'tournaments')).toBe(false);
      expect(isDashboardAllowed('PLAYER', 'referee')).toBe(false);
      expect(isDashboardAllowed('PLAYER', 'admin')).toBe(false);
      expect(isDashboardAllowed('PLAYER', 'director')).toBe(false);
    });

    it('restricts tournaments dashboard to organizer/ops roles only', () => {
      for (const role of ['admin', 'host', 'director', 'delegate', 'manager']) {
        expect(isDashboardAllowed(role, 'tournaments')).toBe(true);
      }
      for (const role of [
        'player',
        'referee',
        'umpire',
        'marshall',
        'broadcaster',
        'monitor',
      ]) {
        expect(isDashboardAllowed(role, 'tournaments')).toBe(false);
      }
    });

    it('enforces role-specific dashboard access matrix', () => {
      expect(isDashboardAllowed('admin', 'anything')).toBe(true);
      expect(isDashboardAllowed('host', 'host')).toBe(true);
      expect(isDashboardAllowed('host', 'player')).toBe(true);
      expect(isDashboardAllowed('host', 'director')).toBe(false);

      expect(isDashboardAllowed('referee', 'referee')).toBe(true);
      expect(isDashboardAllowed('referee', 'umpire')).toBe(true);
      expect(isDashboardAllowed('referee', 'player')).toBe(true);
      expect(isDashboardAllowed('umpire', 'host')).toBe(false);

      expect(isDashboardAllowed('marshall', 'marshall')).toBe(true);
      expect(isDashboardAllowed('marshall', 'marshal')).toBe(true);
      expect(isDashboardAllowed('marshal', 'marshal')).toBe(true);
      expect(isDashboardAllowed('marshall', 'player')).toBe(true);
      expect(isDashboardAllowed('marshall', 'host')).toBe(false);
      expect(isDashboardAllowed('marshal', 'host')).toBe(false);

      expect(isDashboardAllowed('director', 'director')).toBe(true);
      expect(isDashboardAllowed('director', 'delegate')).toBe(true);
      expect(isDashboardAllowed('director', 'player')).toBe(true);
      expect(isDashboardAllowed('delegate', 'host')).toBe(false);

      expect(isDashboardAllowed('broadcast', 'broadcaster')).toBe(true);
      expect(isDashboardAllowed('network', 'broadcast')).toBe(true);
      expect(isDashboardAllowed('broadcaster', 'player')).toBe(true);
      expect(isDashboardAllowed('broadcaster', 'host')).toBe(false);

      expect(isDashboardAllowed('monitor', 'monitor')).toBe(true);
      expect(isDashboardAllowed('monitor', 'player')).toBe(true);
      expect(isDashboardAllowed('monitor', 'host')).toBe(false);

      expect(isDashboardAllowed('manager', 'manager')).toBe(true);
      expect(isDashboardAllowed('manager', 'player')).toBe(false);

      expect(isDashboardAllowed('unknown_role', 'player')).toBe(false);
      expect(isDashboardAllowed('player', '')).toBe(true);
    });
  });

  describe('resolveFallbackPath', () => {
    it('maps special roles to canonical routes', () => {
      expect(resolveFallbackPath('referee')).toBe('/referee');
      expect(resolveFallbackPath('REFEREE')).toBe('/referee');
      expect(resolveFallbackPath('broadcast')).toBe('/app/dashboards/broadcaster');
      expect(resolveFallbackPath('network')).toBe('/app/dashboards/broadcaster');
      expect(resolveFallbackPath('marshall')).toBe('/app/dashboards/marshal');
      expect(resolveFallbackPath('marshal')).toBe('/app/dashboards/marshal');
      expect(resolveFallbackPath('player')).toBe('/app/dashboards/player');
      expect(resolveFallbackPath('host')).toBe('/app/dashboards/host');
    });
  });
});
