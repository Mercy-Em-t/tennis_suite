import React from 'react';
import styles from '../TournamentFactory.module.css';
import {
  PREDEFINED_CATEGORIES,
  TournamentFactoryFormData,
} from '@/lib/tournaments/factoryValidation';

interface BaseStepProps {
  formData: TournamentFactoryFormData;
  errors: Record<string, string>;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

export function StepIdentity({ formData, errors, onChange }: BaseStepProps) {
  return (
    <div>
      <h3 className={styles.stepTitle}>1. Identity</h3>
      <div className={styles.formGroup}>
        <label>
          Tournament Name <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <input
          className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
          name="name"
          value={formData.name}
          onChange={onChange}
          placeholder="e.g. Summer Slam 2026"
        />
        {errors.name && <span className={styles.errorText}>{errors.name}</span>}
      </div>
      <div className={styles.formGroup}>
        <label>
          Sport Type <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <select
          className={styles.input}
          name="sportType"
          value={formData.sportType}
          onChange={onChange}
        >
          <option value="TENNIS" style={{ color: '#000' }}>Tennis</option>
          <option value="PADEL" style={{ color: '#000' }}>Padel</option>
          <option value="BADMINTON" style={{ color: '#000' }}>Badminton</option>
          <option value="PICKLEBALL" style={{ color: '#000' }}>Pickleball</option>
          <option value="SQUASH" style={{ color: '#000' }}>Squash</option>
          <option value="SOCCER" style={{ color: '#000' }}>Soccer</option>
        </select>
      </div>
      <div className={styles.row}>
        <div className={styles.formGroup}>
          <label>
            Start Date &amp; Time <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            className={`${styles.input} ${errors.startDate ? styles.inputError : ''}`}
            type="datetime-local"
            name="startDate"
            value={formData.startDate}
            onChange={onChange}
          />
          {errors.startDate && <span className={styles.errorText}>{errors.startDate}</span>}
        </div>
        <div className={styles.formGroup}>
          <label>
            End Date &amp; Time <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            className={`${styles.input} ${errors.endDate ? styles.inputError : ''}`}
            type="datetime-local"
            name="endDate"
            value={formData.endDate}
            onChange={onChange}
          />
          {errors.endDate && <span className={styles.errorText}>{errors.endDate}</span>}
        </div>
      </div>
      <div className={styles.formGroup}>
        <label>
          Location / Venue Name <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <input
          className={`${styles.input} ${errors.location ? styles.inputError : ''}`}
          name="location"
          value={formData.location}
          onChange={onChange}
          placeholder="e.g. Central Park Tennis Center"
        />
        {errors.location && <span className={styles.errorText}>{errors.location}</span>}
      </div>
      <div className={styles.row}>
        <div className={styles.formGroup}>
          <label>
            Contact Email <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            className={`${styles.input} ${errors.contactEmail ? styles.inputError : ''}`}
            type="email"
            name="contactEmail"
            value={formData.contactEmail}
            onChange={onChange}
            placeholder="organiser@tennis.com"
          />
          {errors.contactEmail && (
            <span className={styles.errorText}>{errors.contactEmail}</span>
          )}
        </div>
        <div className={styles.formGroup}>
          <label>
            Contact Phone <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            className={`${styles.input} ${errors.contactPhone ? styles.inputError : ''}`}
            type="tel"
            name="contactPhone"
            value={formData.contactPhone}
            onChange={onChange}
            placeholder="+254 700 000 000"
          />
          {errors.contactPhone && (
            <span className={styles.errorText}>{errors.contactPhone}</span>
          )}
        </div>
      </div>
    </div>
  );
}

interface StepStructureProps extends BaseStepProps {
  selectedCategories: string[];
  onCategorySelect: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onRemoveCategory: (cat: string) => void;
}

export function StepStructure({
  formData,
  errors,
  onChange,
  selectedCategories,
  onCategorySelect,
  onRemoveCategory,
}: StepStructureProps) {
  return (
    <div>
      <h3 className={styles.stepTitle}>2. Structure</h3>
      <div className={styles.formGroup}>
        <label>
          Format Type <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <select
          className={styles.input}
          name="formatType"
          value={formData.formatType}
          onChange={onChange}
        >
          <option value="Round Robin" style={{ color: '#000' }}>Round Robin</option>
          <option value="Knockout" style={{ color: '#000' }}>Knockout</option>
          <option value="Pool + Knockout" style={{ color: '#000' }}>Pool + Knockout</option>
        </select>
      </div>
      <div className={styles.formGroup}>
        <label>
          Categories (Select to add) <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <select
          className={`${styles.input} ${errors.categories ? styles.inputError : ''}`}
          onChange={onCategorySelect}
          defaultValue=""
        >
          <option value="" disabled style={{ color: '#000' }}>
            -- Select a Category --
          </option>
          {PREDEFINED_CATEGORIES.map((cat) => (
            <option
              key={cat}
              value={cat}
              disabled={selectedCategories.includes(cat)}
              style={{ color: '#000' }}
            >
              {cat} {selectedCategories.includes(cat) ? '(Added)' : ''}
            </option>
          ))}
          <option value="__custom__" style={{ color: '#3b82f6', fontWeight: 'bold' }}>
            + Create Custom Category...
          </option>
        </select>
        {errors.categories && (
          <span className={styles.errorText}>{errors.categories}</span>
        )}

        {selectedCategories.length > 0 && (
          <div className={styles.badgeContainer}>
            {selectedCategories.map((cat) => (
              <span key={cat} className={styles.badge}>
                {cat}
                <button
                  type="button"
                  className={styles.removeBadgeBtn}
                  onClick={() => onRemoveCategory(cat)}
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className={styles.row}>
        <div className={styles.formGroup}>
          <label>Match Duration (minutes, optional)</label>
          <input
            className={`${styles.input} ${errors.matchDuration ? styles.inputError : ''}`}
            type="number"
            name="matchDuration"
            value={formData.matchDuration}
            onChange={onChange}
          />
          {errors.matchDuration && (
            <span className={styles.errorText}>{errors.matchDuration}</span>
          )}
        </div>
        <div className={styles.formGroup}>
          <label>
            Scoring Rules <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            className={styles.input}
            name="scoringRules"
            value={formData.scoringRules}
            onChange={onChange}
          >
            <option
              value='{"setsToWin":2,"gamesPerSet":6,"tiebreakAt":6,"advantage":"Standard"}'
              style={{ color: '#000' }}
            >
              Standard (Best of 3, Ad)
            </option>
            <option
              value='{"setsToWin":2,"gamesPerSet":6,"tiebreakAt":6,"advantage":"No-Ad"}'
              style={{ color: '#000' }}
            >
              Fast (Best of 3, No-Ad)
            </option>
            <option
              value='{"setsToWin":1,"gamesPerSet":8,"tiebreakAt":8,"advantage":"Standard"}'
              style={{ color: '#000' }}
            >
              Pro Set (8 Games)
            </option>
          </select>
        </div>
      </div>
    </div>
  );
}

interface StepInfrastructureProps extends BaseStepProps {
  capacity: number;
}

export function StepInfrastructure({
  formData,
  errors,
  onChange,
  capacity,
}: StepInfrastructureProps) {
  return (
    <div>
      <h3 className={styles.stepTitle}>3. Infrastructure</h3>
      <div className={styles.row}>
        <div className={styles.formGroup}>
          <label>
            Number of Courts <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            className={`${styles.input} ${errors.numCourts ? styles.inputError : ''}`}
            type="number"
            min="1"
            name="numCourts"
            value={formData.numCourts}
            onChange={onChange}
          />
          {errors.numCourts && (
            <span className={styles.errorText}>{errors.numCourts}</span>
          )}
        </div>
        <div className={styles.formGroup}>
          <label>
            Surface Type <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            className={styles.input}
            name="surfaceType"
            value={formData.surfaceType}
            onChange={onChange}
          >
            <option value="Hard">Hard Court</option>
            <option value="Clay">Clay</option>
            <option value="Grass">Grass</option>
          </select>
        </div>
      </div>
      <div className={styles.capacityPreview}>
        <span>Simultaneous Match Capacity</span>
        <strong>{capacity} players/hr</strong>
      </div>
    </div>
  );
}

export function StepBranding({
  formData,
  onChange,
}: Pick<BaseStepProps, 'formData' | 'onChange'>) {
  return (
    <div>
      <h3 className={styles.stepTitle}>4. Branding</h3>
      <div className={styles.formGroup}>
        <label>Logo URL (Optional)</label>
        <input
          className={styles.input}
          name="logoUrl"
          value={formData.logoUrl}
          onChange={onChange}
          placeholder="https://..."
        />
      </div>
      <div className={styles.formGroup}>
        <label>Sponsor URL (Optional)</label>
        <input
          className={styles.input}
          name="sponsorUrl"
          value={formData.sponsorUrl}
          onChange={onChange}
          placeholder="https://..."
        />
      </div>
    </div>
  );
}
