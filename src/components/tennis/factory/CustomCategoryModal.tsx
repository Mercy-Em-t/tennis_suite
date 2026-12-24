import React from 'react';
import styles from '../TournamentFactory.module.css';

interface CustomCategoryModalProps {
  value: string;
  onChange: (next: string) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CustomCategoryModal({
  value,
  onChange,
  onCancel,
  onSubmit,
}: CustomCategoryModalProps) {
  return (
    <div className={styles.customModalOverlay}>
      <div className={styles.customModal}>
        <h3
          style={{
            color: '#fff',
            fontSize: '1.1rem',
            marginBottom: '1rem',
            fontWeight: 600,
          }}
        >
          Create Custom Category
        </h3>
        <form onSubmit={onSubmit}>
          <div className={styles.formGroup}>
            <input
              className={styles.input}
              type="text"
              placeholder="e.g. Mixed 45+ Doubles"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              autoFocus
              required
            />
          </div>
          <div className={styles.customModalButtons}>
            <button type="button" className={styles.cancelBtn} onClick={onCancel}>
              Cancel
            </button>
            <button
              type="submit"
              className={styles.launchBtn}
              style={{
                background: '#3b82f6',
                color: '#fff',
                padding: '0.5rem 1rem',
              }}
            >
              Add Category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
