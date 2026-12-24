import { describe, it, expect } from 'vitest';
import {
  groupTeamsByCategory,
  validateRosterRows,
  getMissingLaunchFields,
} from '../rosterImport';

describe('rosterImport domain helpers', () => {
  describe('groupTeamsByCategory', () => {
    it('groups multi-category teams and safely falls back to Open on empty/corrupt JSON', () => {
      const grouped = groupTeamsByCategory([
        { id: '1', franchiseName: 'A', categories: '["Singles","Doubles"]' },
        { id: '2', franchiseName: 'B', categories: '[]' },
        { id: '3', franchiseName: 'C', categories: '{not-valid-json' },
      ]);

      expect(grouped['Singles']).toHaveLength(1);
      expect(grouped['Doubles']).toHaveLength(1);
      expect(grouped['Open']).toHaveLength(2);
    });
  });

  describe('validateRosterRows', () => {
    it('marks valid rows as Valid and flags missing fields, duplicates, and existing entries', () => {
      const existing = [
        {
          franchiseName: 'Existing Club',
          players: [{ email: 'taken@example.com' }],
        },
      ];

      const preview = validateRosterRows(
        [
          {
            'Team Name': 'Alpha Squad',
            'Player 1 Name': 'Alice',
            'Player 1 Email': 'alice@example.com',
            'Category': 'Mixed',
          },
          {
            'Team Name': '',
            'Player 1 Name': 'Bob',
            'Player 1 Email': '',
          },
          {
            'Team Name': 'alpha squad',
            'Player 1 Name': 'Carol',
            'Player 1 Email': 'alice@example.com',
          },
          {
            'Team Name': 'Existing Club',
            'Player 1 Name': 'Dave',
            'Player 1 Email': 'dave@example.com',
            'Player 2 Name': 'Eve',
            'Player 2 Email': 'taken@example.com',
          },
        ],
        existing
      );

      expect(preview[0].status).toBe('Valid');
      expect(preview[0].category).toBe('Mixed');

      expect(preview[1].status).toBe('Invalid');
      expect(preview[1].errors).toEqual(
        expect.arrayContaining(['Missing Team Name', 'Missing Player 1 Email'])
      );

      expect(preview[2].status).toBe('Invalid');
      expect(preview[2].errors).toEqual(
        expect.arrayContaining([
          'Duplicate Team Name in this CSV',
          'Duplicate Player 1 in this CSV',
        ])
      );

      expect(preview[3].status).toBe('Invalid');
      expect(preview[3].errors).toEqual(
        expect.arrayContaining([
          'Team Name already registered',
          'Player 2 already registered',
        ])
      );
    });
  });

  describe('getMissingLaunchFields', () => {
    it('returns empty array when all mandatory launch fields are present', () => {
      expect(
        getMissingLaunchFields({
          startDate: '2026-08-01',
          endDate: '2026-08-05',
          location: 'Nairobi Club',
          contactEmail: 'host@example.com',
        })
      ).toEqual([]);
    });

    it('lists every missing mandatory launch field', () => {
      expect(getMissingLaunchFields({ startDate: '2026-08-01' })).toEqual([
        'End Date',
        'Location',
        'Contact Email',
      ]);
    });
  });
});
