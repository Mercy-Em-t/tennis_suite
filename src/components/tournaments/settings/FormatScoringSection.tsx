import React from 'react';
import { ScoringRulesConfig } from '@/lib/tournaments/settingsForm';
import { Field, Section, inputStyle, selectStyle } from './SettingsPrimitives';

interface FormatScoringSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  form: Record<string, string>;
  setField: (
    key: string
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  scoringRules: ScoringRulesConfig;
  onScoringChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

export function FormatScoringSection({
  isOpen,
  onToggle,
  form,
  setField,
  scoringRules,
  onScoringChange,
}: FormatScoringSectionProps) {
  return (
    <Section
      title="Format & Scoring Rules"
      color="#3fb950"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <Field label="Format Type *">
        <select
          style={selectStyle}
          value={form.formatType ?? ''}
          onChange={setField('formatType')}
          required
        >
          <option value="Round Robin">Round Robin</option>
          <option value="Knockout">Knockout</option>
          <option value="Pool + Knockout">Pool + Knockout</option>
        </select>
      </Field>

      <Field label="Surface Type *">
        <select
          style={selectStyle}
          value={form.surfaceType ?? ''}
          onChange={setField('surfaceType')}
          required
        >
          <option value="">Select surface...</option>
          <option value="Hard">Hard Court</option>
          <option value="Clay">Clay</option>
          <option value="Grass">Grass</option>
          <option value="Carpet">Carpet / Indoor</option>
        </select>
      </Field>

      <Field label="Match Duration (minutes)" hint="Max time per match before tiebreak">
        <input
          style={inputStyle}
          type="number"
          value={form.matchDuration ?? ''}
          onChange={setField('matchDuration')}
          placeholder="Optional"
        />
      </Field>

      <div
        style={{
          gridColumn: '1 / -1',
          background: '#0d1117',
          border: '1px solid rgba(255,255,255,0.05)',
          borderRadius: '10px',
          padding: '24px',
          marginTop: '12px',
        }}
      >
        <h3
          style={{
            margin: '0 0 16px 0',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#c9d1d9',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          Scoring Configurator
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
          }}
        >
          <Field label="Sets to Win">
            <select
              name="setsToWin"
              value={scoringRules.setsToWin}
              onChange={onScoringChange}
              style={selectStyle}
            >
              <option value="1">1 Set</option>
              <option value="2">2 Sets (Best of 3)</option>
              <option value="3">3 Sets (Best of 5)</option>
            </select>
          </Field>
          <Field label="Games per Set">
            <select
              name="gamesPerSet"
              value={scoringRules.gamesPerSet}
              onChange={onScoringChange}
              style={selectStyle}
            >
              <option value="4">4 Games (Fast4)</option>
              <option value="6">6 Games</option>
              <option value="8">8 Games (Pro Set)</option>
            </select>
          </Field>
          <Field label="Tiebreak At">
            <select
              name="tiebreakAt"
              value={scoringRules.tiebreakAt}
              onChange={onScoringChange}
              style={selectStyle}
            >
              <option value="3">3-3</option>
              <option value="4">4-4</option>
              <option value="5">5-5</option>
              <option value="6">6-6</option>
              <option value="8">8-8</option>
            </select>
          </Field>
          <Field label="Advantage Rules">
            <select
              name="advantage"
              value={scoringRules.advantage}
              onChange={onScoringChange}
              style={selectStyle}
            >
              <option value="Standard">Standard (Ad)</option>
              <option value="No-Ad">No-Ad</option>
            </select>
          </Field>
        </div>
      </div>
    </Section>
  );
}
