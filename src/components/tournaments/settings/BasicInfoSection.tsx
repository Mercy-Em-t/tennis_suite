import React from 'react';
import { Field, Section, inputStyle, selectStyle } from './SettingsPrimitives';

interface BasicInfoSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  form: Record<string, string>;
  setField: (
    key: string
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  contactEmailType: 'default' | 'custom';
  onContactEmailTypeChange: (next: 'default' | 'custom') => void;
  hostEmail?: string;
}

export function BasicInfoSection({
  isOpen,
  onToggle,
  form,
  setField,
  contactEmailType,
  onContactEmailTypeChange,
  hostEmail,
}: BasicInfoSectionProps) {
  return (
    <Section
      title="Basic Information"
      color="#58a6ff"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <Field label="Tournament Name *">
        <input
          style={inputStyle}
          value={form.name ?? ''}
          onChange={setField('name')}
          placeholder="e.g. Summer Open 2026"
          required
        />
      </Field>
      <Field label="Location / Venue *">
        <input
          style={inputStyle}
          value={form.location ?? ''}
          onChange={setField('location')}
          placeholder="e.g. Ace Arena, Nairobi"
          required
        />
      </Field>
      <Field label="Tournament Start *">
        <input
          style={inputStyle}
          type="datetime-local"
          value={form.startDate ?? ''}
          onChange={setField('startDate')}
          required
        />
      </Field>
      <Field label="Tournament End *">
        <input
          style={inputStyle}
          type="datetime-local"
          value={form.endDate ?? ''}
          onChange={setField('endDate')}
          required
        />
      </Field>
      <Field label="Contact Email *">
        <select
          style={{ ...selectStyle, marginBottom: '8px' }}
          value={contactEmailType}
          onChange={(e) => onContactEmailTypeChange(e.target.value as 'default' | 'custom')}
        >
          <option value="default">Default Host Email ({hostEmail})</option>
          <option value="custom">Custom Email...</option>
        </select>
        {contactEmailType === 'custom' && (
          <input
            style={inputStyle}
            type="email"
            value={form.contactEmail ?? ''}
            onChange={setField('contactEmail')}
            placeholder="organiser@tennis.com"
            required
          />
        )}
      </Field>
      <Field label="Contact Phone *">
        <input
          style={inputStyle}
          value={form.contactPhone ?? ''}
          onChange={setField('contactPhone')}
          placeholder="+254 700 000 000"
          required
        />
      </Field>
    </Section>
  );
}
