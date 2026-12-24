'use client';

import React, { useState, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import {
  DEFAULT_SCORING_RULES,
  ScoringRulesConfig,
  buildInitialSettingsForm,
  buildSettingsPatchPayload,
  parseCategoryCsv,
  parseScoringRules,
} from '@/lib/tournaments/settingsForm';
import { BasicInfoSection } from '@/components/tournaments/settings/BasicInfoSection';
import { RegistrationCategoriesSection } from '@/components/tournaments/settings/RegistrationCategoriesSection';
import { FormatScoringSection } from '@/components/tournaments/settings/FormatScoringSection';
import { BrandingSection } from '@/components/tournaments/settings/BrandingSection';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export default function TournamentSettings({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { data, error, isLoading, mutate } = useSWR(
    `/api/tournaments/${resolvedParams.id}`,
    fetcher
  );

  const [form, setForm] = useState<Record<string, string>>({});
  const [contactEmailType, setContactEmailType] = useState<'default' | 'custom'>('default');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeSection, setActiveSection] = useState<string>('Basic Information');
  const [categories, setCategories] = useState<string[]>([]);
  const [scoringRules, setScoringRules] = useState<ScoringRulesConfig>({
    ...DEFAULT_SCORING_RULES,
  });

  useEffect(() => {
    if (data?.tournament) {
      const t = data.tournament;
      const isDefaultEmail = !t.contactEmail || t.contactEmail === t.host?.email;
      setContactEmailType(isDefaultEmail ? 'default' : 'custom');
      setScoringRules(parseScoringRules(t.scoringRules));
      if (t.categories) {
        setCategories(parseCategoryCsv(t.categories));
      }
      setForm(buildInitialSettingsForm(t));
    }
  }, [data]);

  const setField =
    (key: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleScoringChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setScoringRules((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleCategory = (cat: string) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const addCustomCategory = (cat: string) => {
    setCategories((prev) => (prev.includes(cat) ? prev : [...prev, cat]));
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    setErrorMsg('');
    try {
      const payload = buildSettingsPatchPayload({
        form,
        contactEmailType,
        hostEmail: data?.tournament?.host?.email,
        scoringRules,
        categories,
      });

      const res = await fetch(`/api/tournaments/${resolvedParams.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to save settings');
      }

      await mutate();
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err: any) {
      setSaveStatus('error');
      setErrorMsg(err.message ?? 'Unknown error');
    }
  };

  const backPath = `/app/dashboards/tournaments/${resolvedParams.id}`;

  if (isLoading)
    return (
      <div style={{ padding: '48px', color: '#8b949e', background: '#0d1117', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
        Loading settings...
      </div>
    );

  if (error || !data?.tournament)
    return (
      <div style={{ padding: '48px', color: '#f85149', background: '#0d1117', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
        Failed to load tournament data.
      </div>
    );

  const t = data.tournament;
  const saveBg =
    saveStatus === 'saved' ? '#238636' : saveStatus === 'error' ? '#b91c1c' : '#1f6feb';

  return (
    <div style={{ padding: '40px 48px', color: '#f0f6fc', background: '#0d1117', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ marginBottom: '32px' }}>
        <button
          onClick={() => router.push(backPath)}
          style={{ background: 'none', border: 'none', color: '#8b949e', cursor: 'pointer', fontSize: '0.875rem', padding: 0, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          ← Back to {t.name}
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 900, margin: '0 0 4px', color: '#fff', letterSpacing: '-0.02em' }}>
              Tournament Settings
            </h1>
            <p style={{ color: '#8b949e', margin: 0, fontSize: '0.9rem' }}>
              {t.name} &mdash; <code style={{ color: '#58a6ff', fontSize: '0.8rem' }}>{t.slug || t.id}</code>
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
            <button
              onClick={handleSave}
              disabled={saveStatus === 'saving'}
              style={{
                background: saveBg,
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 24px',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: saveStatus === 'saving' ? 'not-allowed' : 'pointer',
                opacity: saveStatus === 'saving' ? 0.7 : 1,
                transition: 'all 0.2s ease',
                minWidth: '140px',
              }}
            >
              {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? '✓ Saved' : saveStatus === 'error' ? '✗ Error' : 'Save Changes'}
            </button>
            {saveStatus === 'error' && <span style={{ fontSize: '0.75rem', color: '#f85149' }}>{errorMsg}</span>}
            {saveStatus === 'saved' && <span style={{ fontSize: '0.75rem', color: '#3fb950' }}>All changes saved successfully</span>}
          </div>
        </div>
      </div>

      <BasicInfoSection
        isOpen={activeSection === 'Basic Information'}
        onToggle={() => setActiveSection('Basic Information')}
        form={form}
        setField={setField}
        contactEmailType={contactEmailType}
        onContactEmailTypeChange={setContactEmailType}
        hostEmail={t.host?.email}
      />

      <RegistrationCategoriesSection
        isOpen={activeSection === 'Registration & Categories'}
        onToggle={() => setActiveSection('Registration & Categories')}
        form={form}
        setField={setField}
        categories={categories}
        onToggleCategory={toggleCategory}
        onAddCustomCategory={addCustomCategory}
      />

      <FormatScoringSection
        isOpen={activeSection === 'Format & Scoring Rules'}
        onToggle={() => setActiveSection('Format & Scoring Rules')}
        form={form}
        setField={setField}
        scoringRules={scoringRules}
        onScoringChange={handleScoringChange}
      />

      <BrandingSection
        isOpen={activeSection === 'Branding'}
        onToggle={() => setActiveSection('Branding')}
        form={form}
        setField={setField}
        onLogoUploaded={(url) => setForm((p) => ({ ...p, logoUrl: url }))}
      />

      <div
        style={{
          position: 'sticky',
          bottom: 0,
          background: 'rgba(13,17,23,0.95)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          padding: '16px 0',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
          marginTop: '32px',
        }}
      >
        <button
          onClick={() => router.push(backPath)}
          style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: '#8b949e', borderRadius: '7px', padding: '9px 20px', fontSize: '0.875rem', cursor: 'pointer' }}
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saveStatus === 'saving'}
          style={{
            background: saveBg,
            color: '#fff',
            border: 'none',
            borderRadius: '7px',
            padding: '9px 24px',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: saveStatus === 'saving' ? 'not-allowed' : 'pointer',
            opacity: saveStatus === 'saving' ? 0.7 : 1,
            minWidth: '120px',
          }}
        >
          {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? '✓ Saved' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
