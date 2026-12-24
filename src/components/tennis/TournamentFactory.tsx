'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './TournamentFactory.module.css';
import {
  INITIAL_FACTORY_FORM,
  TournamentFactoryFormData,
  calculateHourlyCapacity,
  validateFactoryStep,
} from '@/lib/tournaments/factoryValidation';
import {
  StepBranding,
  StepIdentity,
  StepInfrastructure,
  StepStructure,
} from './factory/FactorySteps';
import { FactorySuccessView } from './factory/FactorySuccessView';
import { CustomCategoryModal } from './factory/CustomCategoryModal';

interface TournamentFactoryProps {
  onClose: () => void;
}

export default function TournamentFactory({ onClose }: TournamentFactoryProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [createdTournamentId, setCreatedTournamentId] = useState<string | null>(null);
  const [formData, setFormData] = useState<TournamentFactoryFormData>({
    ...INITIAL_FACTORY_FORM,
  });

  const validateStep = (currentStep: number): boolean => {
    const newErrors = validateFactoryStep(currentStep, formData, selectedCategories);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setErrors({});
      setStep((s) => Math.min(s + 1, 4));
    }
  };

  const handlePrev = () => {
    setErrors({});
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const addCategory = (val: string) => {
    if (!selectedCategories.includes(val)) {
      const updated = [...selectedCategories, val];
      setSelectedCategories(updated);
      setFormData((prev) => ({ ...prev, categories: updated.join(', ') }));
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.categories;
        return copy;
      });
    }
  };

  const handleCategorySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!val) return;
    if (val === '__custom__') {
      setShowCustomModal(true);
      e.target.value = '';
      return;
    }
    addCategory(val);
    e.target.value = '';
  };

  const handleRemoveCategory = (catToRemove: string) => {
    const updated = selectedCategories.filter((c) => c !== catToRemove);
    setSelectedCategories(updated);
    setFormData((prev) => ({ ...prev, categories: updated.join(', ') }));
  };

  const handleAddCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customCategoryName.trim();
    if (name) {
      addCategory(name);
      setCustomCategoryName('');
      setShowCustomModal(false);
    }
  };

  const handleLaunch = async () => {
    if (!validateStep(step)) return;
    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess(false);

    try {
      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setSubmitSuccess(true);
        setCreatedTournamentId(data.tournament.id);
        setFormData({ ...INITIAL_FACTORY_FORM });
        setSelectedCategories([]);
        setErrors({});
        setIsSubmitting(false);
      } else {
        setSubmitError(data.error || 'Failed to provision tournament');
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      setSubmitError('An error occurred during provisioning');
      setIsSubmitting(false);
    }
  };

  const capacity = calculateHourlyCapacity(formData.numCourts, formData.matchDuration);

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>Tournament Factory</h2>
          <div className={styles.steps}>
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`${styles.stepIndicator} ${step === s ? styles.active : ''} ${step > s ? styles.completed : ''}`}
              />
            ))}
          </div>
        </div>

        <div className={styles.content}>
          {submitSuccess ? (
            <FactorySuccessView
              onManageTournament={() => {
                onClose();
                router.push(`/app/dashboards/tournaments/${createdTournamentId}`);
              }}
              onViewPublicProfile={() => {
                onClose();
                router.push(`/tournaments/${createdTournamentId}/profile`);
              }}
            />
          ) : (
            <>
              {submitError && <div className={styles.errorBanner}>❌ {submitError}</div>}

              {step === 1 && (
                <StepIdentity formData={formData} errors={errors} onChange={handleChange} />
              )}
              {step === 2 && (
                <StepStructure
                  formData={formData}
                  errors={errors}
                  onChange={handleChange}
                  selectedCategories={selectedCategories}
                  onCategorySelect={handleCategorySelect}
                  onRemoveCategory={handleRemoveCategory}
                />
              )}
              {step === 3 && (
                <StepInfrastructure
                  formData={formData}
                  errors={errors}
                  onChange={handleChange}
                  capacity={capacity}
                />
              )}
              {step === 4 && <StepBranding formData={formData} onChange={handleChange} />}
            </>
          )}
        </div>

        {!submitSuccess && (
          <div className={styles.footer}>
            <button
              className={styles.cancelBtn}
              onClick={step === 1 ? onClose : handlePrev}
              disabled={isSubmitting}
            >
              {step === 1 ? 'Cancel' : 'Back'}
            </button>

            {step < 4 ? (
              <button className={styles.nextBtn} onClick={handleNext}>
                Next
              </button>
            ) : (
              <button
                className={styles.launchBtn}
                onClick={handleLaunch}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      justifyContent: 'center',
                    }}
                  >
                    <svg
                      className="animate-spin"
                      style={{ animation: 'spin 1s linear infinite' }}
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    Provisioning...
                  </span>
                ) : (
                  'Launch Tournament'
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {showCustomModal && (
        <CustomCategoryModal
          value={customCategoryName}
          onChange={setCustomCategoryName}
          onCancel={() => {
            setShowCustomModal(false);
            setCustomCategoryName('');
          }}
          onSubmit={handleAddCustomCategory}
        />
      )}
    </div>
  );
}
