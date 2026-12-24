export const SEEK_JOB_FIELD_ORDER = [
  'images',
  'professionalHeadline',
  'bio',
  'skillsString',
  'phoneNumber',
  'expectedSalaryMin',
  'category',
  'seekJobType',
  'workMode',
  'preferredJobTypes',
  'region',
  'district',
  'location',
  'resumeFile',
  'educationList',
] as const;

export function validateSeekJobForm(
  formData: {
    professionalHeadline: string;
    bio?: string;
    category: string;
    seekJobType: string;
    preferredJobTypes?: string[];
    skillsString?: string;
    expectedSalaryMin?: string;
    region?: string;
    district?: string;
    location?: string;
    phoneNumber: string;
  },
  images: any[] = [],
  requireImage = false
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (requireImage && images.length === 0) {
    errors.images = 'Please upload a profile avatar or portrait photo.';
  }

  if (!formData.professionalHeadline?.trim()) {
    errors.professionalHeadline = 'Professional headline is required.';
  } else if (formData.professionalHeadline.trim().length < 5) {
    errors.professionalHeadline = 'Headline must be at least 5 characters.';
  }

  const phone = (formData.phoneNumber || '').trim();
  if (!phone) {
    errors.phoneNumber = 'Phone number is required.';
  } else if (!/^0\d{9}$/.test(phone)) {
    errors.phoneNumber = 'Enter a valid 10-digit Ghana phone number (e.g. 0244000000).';
  }

  const minSal =
    formData.expectedSalaryMin !== '' && formData.expectedSalaryMin != null
      ? Number(String(formData.expectedSalaryMin).replace(/,/g, ''))
      : null;
  if (minSal !== null && (Number.isNaN(minSal) || minSal < 0)) {
    errors.expectedSalaryMin = 'Enter a valid expected salary.';
  }

  if (!formData.category?.trim()) {
    errors.category = 'Please select a job category.';
  }

  if (!formData.seekJobType?.trim()) {
    errors.seekJobType = 'Please select a subcategory or role.';
  }

  return errors;
}
