"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import styles from "./create.module.css";

const DEFAULT_CATEGORIES = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  "Mixed Doubles"
];

export default function CreateTournamentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    startDate: "",
    endDate: "",
    location: "",
    contactPhone: "",
    formatType: "Round Robin",
    matchDuration: "60",
    surfaceType: "Hard",
    numCourts: "4",
    registrationFee: "",
    registrationStart: "",
    registrationEnd: "",
    allowMultiCategory: false,
  });

  const [scoringRules, setScoringRules] = useState({
    setsToWin: "2",
    gamesPerSet: "6",
    tiebreakAt: "6",
    advantage: "Standard"
  });

  const [categories, setCategories] = useState<string[]>([]);
  const [showOtherCategory, setShowOtherCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleScoringChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setScoringRules(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleCategory = (cat: string) => {
    setCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const addCustomCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory.trim())) {
      setCategories(prev => [...prev, newCategory.trim()]);
      setNewCategory("");
      setShowOtherCategory(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (categories.length === 0) {
      setError("Please select at least one category.");
      setLoading(false);
      return;
    }

    try {
      const payload = {
        ...formData,
        allowMultiCategory: formData.allowMultiCategory,
        matchDuration: formData.matchDuration ? parseInt(formData.matchDuration) : undefined,
        numCourts: formData.numCourts ? parseInt(formData.numCourts) : undefined,
        registrationFee: formData.registrationFee ? parseInt(formData.registrationFee) : undefined,
        categories: categories.join(", "),
        scoringRules: JSON.stringify(scoringRules),
      };

      const res = await fetch("/api/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create tournament");
      }

      router.push(`/app/dashboards/tournaments/${data.tournament.id}`);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/app/dashboards/host" className={styles.backLink}>
          &larr; Back to Host Control Center
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className={styles.header}>
            <h1 className={styles.title}>Creation Wizard</h1>
            <p className={styles.subtitle}>Configure your tournament pipeline and provision courts.</p>
          </div>

          {error && (
            <div className={styles.errorBanner} role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Section 1: Basics */}
            <section>
              <h2 className={styles.sectionTitle}>
                <span className={styles.stepBadge}>1</span>
                Basic Information
              </h2>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>Tournament Name *</label>
                  <input required name="name" value={formData.name} onChange={handleChange} className={styles.input} placeholder="e.g. Summer Slam 2026" />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Location / Venue *</label>
                  <input required name="location" value={formData.location} onChange={handleChange} className={styles.input} placeholder="e.g. Central Park Tennis Center" />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Contact Phone *</label>
                  <input required name="contactPhone" value={formData.contactPhone} onChange={handleChange} className={styles.input} placeholder="+254 700 000 000" />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Surface Type *</label>
                  <select required name="surfaceType" value={formData.surfaceType} onChange={handleChange} className={styles.select}>
                    <option value="Hard">Hard Court</option>
                    <option value="Clay">Clay Court</option>
                    <option value="Grass">Grass Court</option>
                    <option value="Carpet">Carpet / Indoor</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Start Date *</label>
                  <input required type="date" name="startDate" value={formData.startDate} onChange={handleChange} className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>End Date *</label>
                  <input required type="date" name="endDate" value={formData.endDate} onChange={handleChange} className={styles.input} />
                </div>
              </div>
            </section>

            {/* Section 2: Registration & Categories */}
            <section>
              <h2 className={styles.sectionTitle}>
                <span className={styles.stepBadge}>2</span>
                Registration & Categories
              </h2>

              <div className={styles.categoriesGroup}>
                <label className={styles.label}>Categories *</label>
                <div className={styles.pillRow}>
                  {DEFAULT_CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`${styles.pill} ${categories.includes(cat) ? styles.pillActive : ''}`}
                    >
                      {cat}
                    </button>
                  ))}
                  {categories.filter(c => !DEFAULT_CATEGORIES.includes(c)).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`${styles.pill} ${styles.pillActive}`}
                    >
                      {cat}
                    </button>
                  ))}
                  {!showOtherCategory ? (
                    <button
                      type="button"
                      onClick={() => setShowOtherCategory(true)}
                      className={`${styles.pill} ${styles.pillDashed}`}
                    >
                      + Other
                    </button>
                  ) : (
                    <div className={styles.customCatRow}>
                      <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="Custom Category"
                        className={styles.customCatInput}
                        autoFocus
                      />
                      <button type="button" onClick={addCustomCategory} className={styles.inlineAction}>Add</button>
                      <button type="button" onClick={() => setShowOtherCategory(false)} className={styles.inlineCancel}>Cancel</button>
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  id="multiCat"
                  checked={formData.allowMultiCategory}
                  onChange={(e) => setFormData(p => ({ ...p, allowMultiCategory: e.target.checked }))}
                  className={styles.checkbox}
                />
                <label htmlFor="multiCat" className={styles.checkboxLabel}>
                  Allow Multi-Category Registration (Players can join multiple events)
                </label>
              </div>

              <div className={styles.grid3}>
                <div className={styles.field}>
                  <label className={styles.label}>Registration Start Date *</label>
                  <input required type="date" name="registrationStart" value={formData.registrationStart} onChange={handleChange} className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Registration End Date *</label>
                  <input required type="date" name="registrationEnd" value={formData.registrationEnd} onChange={handleChange} className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Registration Fee (amount) *</label>
                  <input required type="number" name="registrationFee" value={formData.registrationFee} onChange={handleChange} className={styles.input} placeholder="e.g. 50" min={0} />
                </div>
              </div>
            </section>

            {/* Section 3: Format & Scoring */}
            <section>
              <h2 className={styles.sectionTitle}>
                <span className={styles.stepBadge}>3</span>
                Format & Scoring Rules
              </h2>

              <div className={`${styles.grid2} ${styles.mb20}`}>
                <div className={styles.field}>
                  <label className={styles.label}>Format Type *</label>
                  <select required name="formatType" value={formData.formatType} onChange={handleChange} className={styles.select}>
                    <option value="Round Robin">Round Robin</option>
                    <option value="Knockout">Knockout</option>
                    <option value="Pool + Knockout">Pool + Knockout</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Match Duration (mins)</label>
                  <input type="number" name="matchDuration" value={formData.matchDuration} onChange={handleChange} className={styles.input} placeholder="Optional" />
                </div>
              </div>

              <div className={styles.scoringBox}>
                <h3 className={styles.scoringHeading}>Scoring Configurator</h3>
                <div className={styles.grid4}>
                  <div className={styles.field}>
                    <label className={styles.labelUpper}>Sets to Win Match</label>
                    <select name="setsToWin" value={scoringRules.setsToWin} onChange={handleScoringChange} className={styles.selectCompact}>
                      <option value="1">1 Set</option>
                      <option value="2">2 Sets (Best of 3)</option>
                      <option value="3">3 Sets (Best of 5)</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.labelUpper}>Games per Set</label>
                    <select name="gamesPerSet" value={scoringRules.gamesPerSet} onChange={handleScoringChange} className={styles.selectCompact}>
                      <option value="4">4 Games (Fast4)</option>
                      <option value="6">6 Games</option>
                      <option value="8">8 Games (Pro Set)</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.labelUpper}>Tiebreak At</label>
                    <select name="tiebreakAt" value={scoringRules.tiebreakAt} onChange={handleScoringChange} className={styles.selectCompact}>
                      <option value="3">3-3</option>
                      <option value="4">4-4</option>
                      <option value="5">5-5</option>
                      <option value="6">6-6</option>
                      <option value="8">8-8</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.labelUpper}>Advantage Rules</label>
                    <select name="advantage" value={scoringRules.advantage} onChange={handleScoringChange} className={styles.selectCompact}>
                      <option value="Standard">Standard (Ad)</option>
                      <option value="No-Ad">No-Ad</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            <div className={styles.footer}>
              <button type="submit" disabled={loading} className={styles.submitBtn}>
                {loading ? (
                  <>
                    <span className={styles.spinner} />
                    Creating...
                  </>
                ) : (
                  "Create & Provision Tournament"
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
