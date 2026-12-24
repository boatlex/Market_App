export const JOB_FIELD_ORDER = [
  'images',
  'companyName',
  'title',
  'description',
  'phoneNumber',
  'emailForApplications',
  'category',
  'jobType',
  'workMode',
  'salaryMin',
  'salaryMax',
  'region',
  'district',
  'location',
  'responsibilities',
  'requirements',
  'benefits',
  'applicationDeadline',
] as const;

export function validateJobForm(
  formData: any,
  images: any[] = [],
  requireImage = false
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (requireImage && images.length === 0) {
    errors.images = 'Please upload a company banner or job image.';
  }

  if (!formData.companyName?.trim()) {
    errors.companyName = 'Company name is required.';
  }

  if (!formData.title?.trim()) {
    errors.title = 'Job position title is required.';
  }

  if (!formData.description?.trim()) {
    errors.description = 'Core job description is required.';
  } else if (formData.description.trim().length < 20) {
    errors.description = 'Please write at least 20 characters for the job description.';
  }

  const phone = (formData.phoneNumber || '').trim();
  if (phone && !/^0\d{9}$/.test(phone)) {
    errors.phoneNumber = 'Enter a valid 10-digit Ghana phone number (e.g. 0244000000).';
  }

  const email = (formData.emailForApplications || '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.emailForApplications = 'Enter a valid email address.';
  }

  if (!formData.category?.trim()) {
    errors.category = 'Please select a job category.';
  }

  if (!formData.jobType?.trim()) {
    errors.jobType = 'Please select an employment type.';
  }

  if (!formData.workMode?.trim()) {
    errors.workMode = 'Please select a work mode.';
  }

  const minSal = formData.salaryMin !== '' && formData.salaryMin != null ? Number(formData.salaryMin) : null;
  const maxSal = formData.salaryMax !== '' && formData.salaryMax != null ? Number(formData.salaryMax) : null;
  if (minSal !== null && maxSal !== null && minSal > 0 && maxSal > 0 && minSal > maxSal) {
    errors.salaryMax = 'Max salary must be greater than or equal to min salary.';
  }

  if (!formData.region?.trim()) {
    errors.region = 'Please select a region.';
  }

  if (!formData.district?.trim()) {
    errors.district = 'Please select a district.';
  }

  if (!formData.location?.trim()) {
    errors.location = 'Specific location or landmark is required.';
  }

  return errors;
}
