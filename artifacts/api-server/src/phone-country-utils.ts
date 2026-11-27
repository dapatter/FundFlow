import { parsePhoneNumber, CountryCode } from 'libphonenumber-js';
import geoip from 'geoip-lite';

// Map country codes to full country names
const COUNTRY_NAMES: Record<string, string> = {
  'AU': 'Australia',
  'US': 'United States',
  'GB': 'United Kingdom',
  'CN': 'China',
  'VN': 'Vietnam',
  'JP': 'Japan',
  'KR': 'South Korea',
  'RU': 'Russia',
  'ES': 'Spain',
  'IT': 'Italy',
  'PT': 'Portugal',
  'FR': 'France',
  'DE': 'Germany',
  'CA': 'Canada',
  'NZ': 'New Zealand',
  'SG': 'Singapore',
  'MY': 'Malaysia',
  'TH': 'Thailand',
  'PH': 'Philippines',
  'ID': 'Indonesia',
  'IN': 'India',
  'HK': 'Hong Kong',
  'TW': 'Taiwan',
  'MX': 'Mexico',
  'BR': 'Brazil',
  'AR': 'Argentina',
  'ZA': 'South Africa',
  'AE': 'United Arab Emirates',
  'SA': 'Saudi Arabia',
  'IL': 'Israel',
  'TR': 'Turkey',
  'PL': 'Poland',
  'NL': 'Netherlands',
  'BE': 'Belgium',
  'CH': 'Switzerland',
  'AT': 'Austria',
  'SE': 'Sweden',
  'NO': 'Norway',
  'DK': 'Denmark',
  'FI': 'Finland',
  'IE': 'Ireland',
  'CZ': 'Czech Republic',
  'GR': 'Greece',
  'HU': 'Hungary',
  'RO': 'Romania',
  'BG': 'Bulgaria',
};

export interface CountryInfo {
  country: string;
  countryCode: string;
}

/**
 * Extract country information from a phone number
 * @param phoneNumber - Phone number with country code (e.g., +61412345678)
 * @returns Country name and ISO country code, or null if unable to parse
 */
export function getCountryFromPhone(phoneNumber: string | null | undefined): CountryInfo | null {
  if (!phoneNumber) return null;
  
  try {
    const parsed = parsePhoneNumber(phoneNumber);
    if (parsed && parsed.country) {
      const countryCode = parsed.country;
      const countryName = COUNTRY_NAMES[countryCode] || countryCode;
      return {
        country: countryName,
        countryCode: countryCode,
      };
    }
  } catch (error) {
    // Phone number parsing failed, try to extract from format
    // Common formats: +61..., +1..., +44..., etc.
    const match = phoneNumber.match(/^\+(\d{1,3})/);
    if (match) {
      const dialCode = match[1];
      // Map common dial codes
      const dialCodeMap: Record<string, CountryInfo> = {
        '61': { country: 'Australia', countryCode: 'AU' },
        '1': { country: 'United States', countryCode: 'US' },
        '44': { country: 'United Kingdom', countryCode: 'GB' },
        '86': { country: 'China', countryCode: 'CN' },
        '84': { country: 'Vietnam', countryCode: 'VN' },
        '81': { country: 'Japan', countryCode: 'JP' },
        '82': { country: 'South Korea', countryCode: 'KR' },
        '7': { country: 'Russia', countryCode: 'RU' },
        '34': { country: 'Spain', countryCode: 'ES' },
        '39': { country: 'Italy', countryCode: 'IT' },
        '351': { country: 'Portugal', countryCode: 'PT' },
        '33': { country: 'France', countryCode: 'FR' },
        '49': { country: 'Germany', countryCode: 'DE' },
        '64': { country: 'New Zealand', countryCode: 'NZ' },
        '65': { country: 'Singapore', countryCode: 'SG' },
        '60': { country: 'Malaysia', countryCode: 'MY' },
        '66': { country: 'Thailand', countryCode: 'TH' },
        '63': { country: 'Philippines', countryCode: 'PH' },
        '62': { country: 'Indonesia', countryCode: 'ID' },
        '91': { country: 'India', countryCode: 'IN' },
        '852': { country: 'Hong Kong', countryCode: 'HK' },
        '886': { country: 'Taiwan', countryCode: 'TW' },
      };
      
      return dialCodeMap[dialCode] || null;
    }
  }
  
  return null;
}

/**
 * Extract country information from an IP address
 * @param ipAddress - IP address (e.g., "203.123.45.67")
 * @returns Country name and ISO country code, or null if unable to resolve
 */
export function getCountryFromIP(ipAddress: string | null | undefined): CountryInfo | null {
  if (!ipAddress) return null;
  
  try {
    // Skip localhost and private IPs
    if (ipAddress === '127.0.0.1' || 
        ipAddress === '::1' || 
        ipAddress.startsWith('192.168.') || 
        ipAddress.startsWith('10.') ||
        ipAddress.startsWith('172.')) {
      return null;
    }
    
    const geo = geoip.lookup(ipAddress);
    if (geo && geo.country) {
      const countryCode = geo.country;
      const countryName = COUNTRY_NAMES[countryCode] || countryCode;
      return {
        country: countryName,
        countryCode: countryCode,
      };
    }
  } catch (error) {
    console.error('Error looking up IP geolocation:', error);
  }
  
  return null;
}

/**
 * Auto-detect country from multiple sources (priority order: existing, phone, IP)
 * @param data - Object with existing country, phone numbers, and IP address
 * @returns Country information or null
 */
export function autoDetectCountry(data: {
  existingCountry?: string | null;
  existingCountryCode?: string | null;
  phone?: string | null;
  mobile?: string | null;
  ipAddress?: string | null;
}): CountryInfo | null {
  // 1. If country already exists, keep it
  if (data.existingCountry && data.existingCountryCode) {
    return {
      country: data.existingCountry,
      countryCode: data.existingCountryCode,
    };
  }
  
  // 2. Try to extract from phone numbers
  const phoneNumber = data.mobile || data.phone;
  if (phoneNumber) {
    const phoneCountry = getCountryFromPhone(phoneNumber);
    if (phoneCountry) {
      return phoneCountry;
    }
  }
  
  // 3. Fall back to IP geolocation
  if (data.ipAddress) {
    const ipCountry = getCountryFromIP(data.ipAddress);
    if (ipCountry) {
      return ipCountry;
    }
  }
  
  return null;
}

/**
 * Get list of all unique countries from contacts
 * @param contacts - Array of contacts with country information
 * @returns Sorted array of unique country names
 */
export function getUniqueCountries(contacts: Array<{ country?: string | null }>): string[] {
  const countries = new Set<string>();
  
  for (const contact of contacts) {
    if (contact.country) {
      countries.add(contact.country);
    }
  }
  
  return Array.from(countries).sort();
}
