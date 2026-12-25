import { DEFAULT_CATEGORIES } from './settingsForm';

export const PREDEFINED_CATEGORIES = DEFAULT_CATEGORIES;

export interface TournamentFactoryFormData {
  name: string;
  sportType: string;
  startDate: string;
  endDate: string;
  location: string;
  contactEmail: string;
  contactPhone: string;
  formatType: string;
  matchDuration: string;
  scoringRules: string;
  categories: string;
  numCourts: string;
  surfaceType: string;
  logoUrl: string;
  sponsorUrl: string;
}

export const INITIAL_FACTORY_FORM: TournamentFactoryFormData = {
  name: '',
  sportType: 'TENNIS',
  startDate: '',
  endDate: '',
  location: '',
  contactEmail: '',
  contactPhone: '',
  formatType: 'Round Robin',
  matchDuration: '60',
  scoringRules: '{"setsToWin":2,"gamesPerSet":6,"tiebreakAt":6,"advantage":"Standard"}',
  categories: '',
  numCourts: '1',
  surfaceType: 'Hard',
  logoUrl: '',
  sponsorUrl: '',
};

export function validateFactoryStep(
  currentStep: number,
  formData: TournamentFactoryFormData,
  selectedCategories: string[]
): Record<string, string> {
  const newErrors: Record<string, string> = {};

  if (currentStep === 1) {
    if (!formData.name.trim()) newErrors.name = 'Tournament name is required';
    if (!formData.startDate) newErrors.startDate = 'Start date is required';
    if (!formData.endDate) newErrors.endDate = 'End date is required';
    if (!formData.location.trim()) newErrors.location = 'Location/Venue is required';
    if (!formData.contactEmail.trim()) {
      newErrors.contactEmail = 'Contact email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail.trim())) {
      newErrors.contactEmail = 'Please enter a valid contact email';
    }
    if (!formData.contactPhone.trim()) newErrors.contactPhone = 'Contact phone is required';
    if (
      formData.startDate &&
      formData.endDate &&
      new Date(formData.endDate) < new Date(formData.startDate)
    ) {
      newErrors.endDate = 'End date cannot be before start date';
    }
  }

  if (currentStep === 2) {
    if (!formData.formatType.trim()) newErrors.formatType = 'Format type is required';
    if (selectedCategories.length === 0) {
      newErrors.categories = 'At least one category is required';
    }
    if (formData.matchDuration) {
      const duration = parseInt(formData.matchDuration, 10);
      if (isNaN(duration) || duration <= 0) {
        newErrors.matchDuration = 'Match duration must be a positive number';
      }
    }
    if (!formData.scoringRules) newErrors.scoringRules = 'Scoring rules are required';
  }

  if (currentStep === 3) {
    const courts = parseInt(formData.numCourts, 10);
    if (isNaN(courts) || courts <= 0) {
      newErrors.numCourts = 'Number of courts must be at least 1';
    }
    if (!formData.surfaceType.trim()) newErrors.surfaceType = 'Surface type is required';
  }

  return newErrors;
}

export function calculateHourlyCapacity(
  numCourts: string,
  matchDuration: string
): number {
  const courts = parseInt(numCourts, 10);
  const duration = parseInt(matchDuration, 10) || 60;
  if (isNaN(courts) || courts <= 0 || isNaN(duration) || duration <= 0) {
    return 0;
  }
  const capacity = Math.floor((courts * 2) / (duration / 60));
  return isNaN(capacity) || !isFinite(capacity) ? 0 : capacity;
}
