export type EnquiryProduct = 'spartan' | 'vtnam' | 'ethereal' | 'legacy';

const SOURCE_TO_PRODUCT: Record<string, Exclude<EnquiryProduct, 'legacy'>> = {
  'spartan-capital-landing': 'spartan',
  'spartan-capital-landing:vtnam-sports': 'vtnam',
  'spartan-capital-landing:ethereal-ai': 'ethereal',
  'ai-deal-assistant:investors': 'spartan',
  'ai-deal-assistant:vtnam': 'vtnam',
  'ai-deal-assistant:ethereal': 'ethereal',
  // Historical investor_enquiries records came from the original VTNAM site
  // before opportunity-specific source tags were introduced.
  'direct': 'vtnam',
  'mail.google.com': 'vtnam',
  'www.linkedin.com': 'vtnam',
};

export function classifyEnquirySource(source?: string | null): EnquiryProduct {
  const normalized = source?.trim().toLowerCase() || '';
  return SOURCE_TO_PRODUCT[normalized] || 'legacy';
}