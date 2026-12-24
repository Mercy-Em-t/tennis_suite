import React, { useState } from 'react';
import { Field, Section, inputStyle } from './SettingsPrimitives';

interface BrandingSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  form: Record<string, string>;
  setField: (
    key: string
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onLogoUploaded: (url: string) => void;
}

export function BrandingSection({
  isOpen,
  onToggle,
  form,
  setField,
  onLogoUploaded,
}: BrandingSectionProps) {
  const [uploadingFlyer, setUploadingFlyer] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFlyer(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        onLogoUploaded(data.url);
      } else {
        alert('Upload failed: ' + data.error);
      }
    } catch {
      alert('Upload error');
    } finally {
      setUploadingFlyer(false);
    }
  };

  return (
    <Section title="Branding" color="#bc8cff" isOpen={isOpen} onToggle={onToggle}>
      <Field label="Tournament Flyer / Logo URL" hint="Upload flyer image or paste public URL">
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            style={inputStyle}
            value={form.logoUrl ?? ''}
            onChange={setField('logoUrl')}
            placeholder="https://..."
          />
          <label
            style={{
              background: '#21262d',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#c9d1d9',
              borderRadius: '6px',
              padding: '10px 14px',
              cursor: uploadingFlyer ? 'wait' : 'pointer',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              minWidth: '80px',
              justifyContent: 'center',
            }}
          >
            {uploadingFlyer ? '...' : 'Upload'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              disabled={uploadingFlyer}
              onChange={handleFileChange}
            />
          </label>
        </div>
        {form.logoUrl && (
          <div
            style={{
              marginTop: '12px',
              background: '#000',
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.05)',
              display: 'inline-block',
            }}
          >
            <img
              src={form.logoUrl}
              alt="Preview"
              style={{
                maxWidth: '200px',
                maxHeight: '200px',
                borderRadius: '4px',
                objectFit: 'contain',
              }}
            />
          </div>
        )}
      </Field>
      <Field label="Sponsor URL" hint="Link to primary sponsor page">
        <input
          style={inputStyle}
          value={form.sponsorUrl ?? ''}
          onChange={setField('sponsorUrl')}
          placeholder="https://..."
        />
      </Field>
    </Section>
  );
}
