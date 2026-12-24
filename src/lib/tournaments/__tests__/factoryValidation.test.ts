import { describe, it, expect } from 'vitest';
import {
  INITIAL_FACTORY_FORM,
  validateFactoryStep,
  calculateHourlyCapacity,
} from '../factoryValidation';

describe('factoryValidation', () => {
  describe('validateFactoryStep', () => {
    it('flags missing required fields and invalid date order on step 1', () => {
      const emptyErrors = validateFactoryStep(1, INITIAL_FACTORY_FORM, []);
      expect(Object.keys(emptyErrors)).toEqual([
        'name',
        'startDate',
        'endDate',
        'location',
        'contactEmail',
        'contactPhone',
      ]);

      const dateErrors = validateFactoryStep(
        1,
        {
          ...INITIAL_FACTORY_FORM,
          name: 'Open',
          startDate: '2026-08-10T10:00',
          endDate: '2026-08-09T10:00',
          location: 'Nairobi',
          contactEmail: 'host@example.com',
          contactPhone: '+254700000000',
        },
        []
      );
      expect(dateErrors).toEqual({
        endDate: 'End date cannot be before start date',
      });
    });

    it('validates categories and match duration on step 2', () => {
      const errors = validateFactoryStep(
        2,
        { ...INITIAL_FACTORY_FORM, matchDuration: '-10' },
        []
      );
      expect(errors.categories).toBeDefined();
      expect(errors.matchDuration).toBeDefined();

      const ok = validateFactoryStep(2, INITIAL_FACTORY_FORM, ["Men's Singles"]);
      expect(ok).toEqual({});
    });

    it('validates courts and surface on step 3 and passes step 4', () => {
      const errors = validateFactoryStep(
        3,
        { ...INITIAL_FACTORY_FORM, numCourts: '0', surfaceType: '' },
        []
      );
      expect(errors.numCourts).toBeDefined();
      expect(errors.surfaceType).toBeDefined();

      expect(validateFactoryStep(4, INITIAL_FACTORY_FORM, [])).toEqual({});
    });
  });

  describe('calculateHourlyCapacity', () => {
    it('computes simultaneous players/hr and handles invalid values safely', () => {
      expect(calculateHourlyCapacity('4', '60')).toBe(8);
      expect(calculateHourlyCapacity('4', '30')).toBe(16);
      expect(calculateHourlyCapacity('0', '60')).toBe(0);
      expect(calculateHourlyCapacity('abc', '60')).toBe(0);
      expect(calculateHourlyCapacity('2', '0')).toBe(4);
      expect(calculateHourlyCapacity('2', '-15')).toBe(0);
    });
  });
});
