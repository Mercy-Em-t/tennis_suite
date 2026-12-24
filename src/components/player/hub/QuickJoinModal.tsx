import React from 'react';
import { motion } from 'framer-motion';
import { DynamicButton } from '@/components/ui/DynamicButton';
import { DEFAULT_CATEGORIES } from '@/lib/tournaments/settingsForm';
import { UpcomingTournamentItem } from '@/lib/player/hubHelpers';

export interface QuickJoinFormState {
  teamName: string;
  categories: string[];
}

interface QuickJoinModalProps {
  tournament: UpcomingTournamentItem;
  form: QuickJoinFormState;
  onChange: (next: QuickJoinFormState) => void;
  onClose: () => void;
}

export function QuickJoinModal({
  tournament,
  form,
  onChange,
  onClose,
}: QuickJoinModalProps) {
  const availableCategories = tournament.categories
    ? tournament.categories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
    : [...DEFAULT_CATEGORIES];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.8)',
        backdropFilter: 'blur(5px)',
      }}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          background: '#161b22',
          border: '1px solid #30363d',
          borderRadius: '12px',
          padding: '32px',
          width: '100%',
          maxWidth: '400px',
        }}
      >
        <h2
          style={{
            fontSize: '1.5rem',
            color: '#fff',
            marginBottom: '8px',
            marginTop: 0,
          }}
        >
          Join Tournament
        </h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
          Registering for {tournament.name}
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label
              style={{
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              Team / Franchise Name
            </label>
            <input
              type="text"
              value={form.teamName}
              onChange={(e) => onChange({ ...form, teamName: e.target.value })}
              style={{
                background: '#0d1117',
                border: '1px solid #30363d',
                color: '#fff',
                padding: '12px',
                borderRadius: '6px',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label
              style={{
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              Select Categories{' '}
              {tournament.allowMultiCategory ? '(Max 3)' : '(Choose 1)'}
            </label>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                background: 'rgba(255,255,255,0.02)',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #30363d',
              }}
            >
              {availableCategories.map((cat) => {
                const disabled = tournament.allowMultiCategory
                  ? form.categories.length >= 3 && !form.categories.includes(cat)
                  : false;

                return (
                  <label
                    key={cat}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: disabled ? 'not-allowed' : 'pointer',
                      opacity: disabled ? 0.5 : 1,
                    }}
                  >
                    <input
                      type={tournament.allowMultiCategory ? 'checkbox' : 'radio'}
                      name="quick-join-category"
                      checked={form.categories.includes(cat)}
                      onChange={() => {
                        if (!tournament.allowMultiCategory) {
                          onChange({ ...form, categories: [cat] });
                        } else {
                          const isSelected = form.categories.includes(cat);
                          let newCats: string[];
                          if (isSelected) {
                            newCats = form.categories.filter((c) => c !== cat);
                          } else {
                            if (form.categories.length >= 3) return;
                            newCats = [...form.categories, cat];
                          }
                          onChange({ ...form, categories: newCats });
                        }
                      }}
                      disabled={disabled}
                      style={{
                        width: '16px',
                        height: '16px',
                        accentColor: 'var(--primary)',
                      }}
                    />
                    <span style={{ color: '#fff', fontSize: '0.9rem' }}>{cat}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <DynamicButton variant="secondary" onClick={onClose}>
            Cancel
          </DynamicButton>
          <DynamicButton
            variant="primary"
            disabled={!form.teamName || form.categories.length === 0}
            onClick={() => {
              const categoriesJson = JSON.stringify(form.categories);
              window.location.href = `/checkout?t=${tournament.id}&f=${encodeURIComponent(form.teamName)}&c=${encodeURIComponent(categoriesJson)}&src=app`;
            }}
          >
            Continue to Checkout
          </DynamicButton>
        </div>
      </motion.div>
    </div>
  );
}
