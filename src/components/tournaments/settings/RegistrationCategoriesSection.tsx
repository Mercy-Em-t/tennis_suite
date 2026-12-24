import React, { useState } from 'react';
import { DEFAULT_CATEGORIES } from '@/lib/tournaments/settingsForm';
import { Field, Section, inputStyle, selectStyle } from './SettingsPrimitives';

interface RegistrationCategoriesSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  form: Record<string, string>;
  setField: (
    key: string
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  categories: string[];
  onToggleCategory: (cat: string) => void;
  onAddCustomCategory: (cat: string) => void;
}

export function RegistrationCategoriesSection({
  isOpen,
  onToggle,
  form,
  setField,
  categories,
  onToggleCategory,
  onAddCustomCategory,
}: RegistrationCategoriesSectionProps) {
  const [showOtherCategory, setShowOtherCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  const handleAdd = () => {
    const trimmed = newCategory.trim();
    if (trimmed) {
      onAddCustomCategory(trimmed);
      setNewCategory('');
      setShowOtherCategory(false);
    }
  };

  return (
    <Section
      title="Registration & Categories"
      color="#d29922"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <div style={{ gridColumn: '1 / -1', marginBottom: '16px' }}>
        <label
          style={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#8b949e',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            marginBottom: '8px',
            display: 'block',
          }}
        >
          Categories *
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {DEFAULT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onToggleCategory(cat)}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '0.85rem',
                fontWeight: 500,
                border: '1px solid',
                cursor: 'pointer',
                background: categories.includes(cat) ? '#1f6feb' : '#0d1117',
                borderColor: categories.includes(cat) ? '#58a6ff' : 'rgba(255,255,255,0.1)',
                color: categories.includes(cat) ? '#fff' : '#8b949e',
              }}
            >
              {cat}
            </button>
          ))}
          {categories
            .filter((c) => !(DEFAULT_CATEGORIES as readonly string[]).includes(c))
            .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(cat)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  border: '1px solid #58a6ff',
                  cursor: 'pointer',
                  background: '#1f6feb',
                  color: '#fff',
                }}
              >
                {cat}
              </button>
            ))}
          {!showOtherCategory ? (
            <button
              type="button"
              onClick={() => setShowOtherCategory(true)}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '0.85rem',
                fontWeight: 500,
                border: '1px dashed rgba(255,255,255,0.2)',
                cursor: 'pointer',
                background: '#0d1117',
                color: '#8b949e',
              }}
            >
              + Other
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Custom Category"
                style={{ ...inputStyle, width: '150px', padding: '6px 12px', borderRadius: '20px' }}
                autoFocus
              />
              <button
                type="button"
                onClick={handleAdd}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#58a6ff',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setShowOtherCategory(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#8b949e',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <Field label="Allow Multi-Category Registration *">
        <select
          style={selectStyle}
          value={form.allowMultiCategory ?? 'false'}
          onChange={setField('allowMultiCategory')}
        >
          <option value="false">No (Single Category Only)</option>
          <option value="true">Yes (Multiple Categories Allowed)</option>
        </select>
      </Field>

      <Field label="Registration Fee *">
        <input
          style={inputStyle}
          type="number"
          value={form.registrationFee ?? ''}
          onChange={setField('registrationFee')}
          placeholder="e.g. 50"
          min={0}
          required
        />
      </Field>

      <Field label="Registration Start Date & Time *">
        <input
          style={inputStyle}
          type="datetime-local"
          value={form.registrationStart ?? ''}
          onChange={setField('registrationStart')}
          required
        />
      </Field>

      <Field label="Registration End Date & Time *">
        <input
          style={inputStyle}
          type="datetime-local"
          value={form.registrationEnd ?? ''}
          onChange={setField('registrationEnd')}
          required
        />
      </Field>

      <Field label="Max Teams" hint="Leave blank for unlimited">
        <input
          style={inputStyle}
          type="number"
          value={form.maxTeams ?? ''}
          onChange={setField('maxTeams')}
          placeholder="32"
          min={2}
          max={512}
        />
      </Field>
    </Section>
  );
}
