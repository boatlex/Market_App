import { ServiceProvider } from '../../types';

export const SERVICE_FIELD_ORDER = [
  'images',
  'businessName',
  'serviceType',
  'description',
  'rate',
  'basis',
  'region',
  'district',
  'location',
  'phoneNumber',
  'whatsappNumber',
  'availabilityStatus',
] as const;

export function validateServiceForm(
  formData: Partial<ServiceProvider>,
  images: any[] = [],
  requireImage = false
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (requireImage && images.length === 0) {
    errors.images = 'Please upload a company banner or job image.';
  }

  if (!formData.businessName?.trim()) {
    errors.businessName = 'Business name is required.';
  } else if (formData.businessName.trim().length < 3) {
    errors.businessName = 'Business name must be at least 3 characters.';
  }

  if (!formData.serviceType?.trim()) {
    errors.serviceType = 'Please select your service category.';
  }

  if (!formData.description?.trim()) {
    errors.description = 'A description of your service is required.';
  } else if (formData.description.trim().length < 20) {
    errors.description = 'Please write at least 20 characters describing your service.';
  }

  const basis = formData.pricing?.basis;
  if (!basis) {
    errors.basis = 'Please select a pricing basis.';
  }

  if (basis !== 'contact for quote') {
    const rate = Number(formData.pricing?.rate);
    if (!rate || rate <= 0) {
      errors.rate = 'Enter a valid rate greater than 0 GHS.';
    }
  }

  if (!formData.region?.trim()) {
    errors.region = 'Please select your operational region.';
  }

  if (!formData.district?.trim()) {
    errors.district = 'Please select your district or city.';
  }

  if (!formData.location?.trim()) {
    errors.location = 'Please provide a landmark or street location.';
  }

  const phone = (formData.phoneNumber || '').trim();
  if (!phone) {
    errors.phoneNumber = 'Business phone number is required.';
  } else if (!/^0\d{9}$/.test(phone)) {
    errors.phoneNumber = 'Enter a valid 10-digit Ghana phone number (e.g. 0244000000).';
  }

  const whatsapp = (formData.whatsappNumber || '').trim();
  if (whatsapp && !/^0\d{9}$/.test(whatsapp)) {
    errors.whatsappNumber = 'WhatsApp number must be 10 digits (e.g. 0244000000).';
  }

  if (!formData.availabilityStatus?.trim()) {
    errors.availabilityStatus = 'Please select your availability status.';
  }

  return errors;
}
