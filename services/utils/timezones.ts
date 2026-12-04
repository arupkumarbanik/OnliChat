/**
 * Comprehensive IANA Timezone Database Utility
 * Uses Intl.supportedValuesOf('timeZone') available in Node.js 18+ and modern browsers.
 * Formats labels such as "India Standard Time (Asia/Kolkata)" or "Eastern Time (America/New_York)".
 */

export interface TimezoneOption {
  value: string; // IANA Timezone ID e.g. "Asia/Kolkata"
  label: string; // Display label e.g. "India Standard Time (Asia/Kolkata)"
  offsetMinutes: number; // For sorting by UTC offset
}

// Fallback list of major IANA timezones in case runtime environment lacks Intl.supportedValuesOf
const FALLBACK_IANA_TIMEZONES = [
  'Africa/Cairo',
  'Africa/Casablanca',
  'Africa/Johannesburg',
  'Africa/Lagos',
  'Africa/Nairobi',
  'America/Anchorage',
  'America/Argentina/Buenos_Aires',
  'America/Bogota',
  'America/Chicago',
  'America/Denver',
  'America/Halifax',
  'America/Los_Angeles',
  'America/Mexico_City',
  'America/New_York',
  'America/Phoenix',
  'America/Santiago',
  'America/Sao_Paulo',
  'America/Toronto',
  'America/Vancouver',
  'Asia/Bangkok',
  'Asia/Colombo',
  'Asia/Dhaka',
  'Asia/Dubai',
  'Asia/Hong_Kong',
  'Asia/Jakarta',
  'Asia/Jerusalem',
  'Asia/Karachi',
  'Asia/Kathmandu',
  'Asia/Kolkata',
  'Asia/Kuala_Lumpur',
  'Asia/Manila',
  'Asia/Riyadh',
  'Asia/Seoul',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Taipei',
  'Asia/Tokyo',
  'Asia/Yangon',
  'Atlantic/Reykjavik',
  'Australia/Adelaide',
  'Australia/Brisbane',
  'Australia/Melbourne',
  'Australia/Perth',
  'Australia/Sydney',
  'Europe/Amsterdam',
  'Europe/Athens',
  'Europe/Berlin',
  'Europe/Brussels',
  'Europe/Bucharest',
  'Europe/Budapest',
  'Europe/Copenhagen',
  'Europe/Dublin',
  'Europe/Helsinki',
  'Europe/Istanbul',
  'Europe/Kyiv',
  'Europe/Lisbon',
  'Europe/London',
  'Europe/Madrid',
  'Europe/Moscow',
  'Europe/Oslo',
  'Europe/Paris',
  'Europe/Prague',
  'Europe/Rome',
  'Europe/Stockholm',
  'Europe/Vienna',
  'Europe/Warsaw',
  'Europe/Zurich',
  'Pacific/Auckland',
  'Pacific/Fiji',
  'Pacific/Honolulu',
  'Pacific/Port_Moresby',
  'UTC',
];

/**
 * Normalizes legacy or non-standard timezone strings into valid IANA IDs.
 */
export function normalizeTimezone(tz?: string): string {
  if (!tz || typeof tz !== 'string') return 'UTC';
  const trimmed = tz.trim();

  // Legacy format mapping
  if (trimmed.includes('Eastern Time') || trimmed === 'UTC-05:00 Eastern Time') return 'America/New_York';
  if (trimmed.includes('Central Time')) return 'America/Chicago';
  if (trimmed.includes('Mountain Time')) return 'America/Denver';
  if (trimmed.includes('Pacific Time')) return 'America/Los_Angeles';
  if (trimmed.includes('India Standard Time')) return 'Asia/Kolkata';

  // Check if valid IANA timezone
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return trimmed;
  } catch {
    return 'UTC';
  }
}

/**
 * Returns formatted human-readable label for an IANA timezone ID.
 * Example: "India Standard Time (Asia/Kolkata)" or "Eastern Time (America/New_York)"
 */
export function formatTimezoneLabel(tzId: string): string {
  try {
    const now = new Date();
    // Long name (e.g., "India Standard Time", "Eastern Daylight Time")
    const longName = new Intl.DateTimeFormat('en-US', {
      timeZone: tzId,
      timeZoneName: 'long',
    }).formatToParts(now).find((p) => p.type === 'timeZoneName')?.value;

    if (longName && longName !== tzId && !longName.startsWith('GMT')) {
      return `${longName} (${tzId})`;
    }

    return tzId;
  } catch {
    return tzId;
  }
}

let cachedTimezones: TimezoneOption[] | null = null;

/**
 * Returns the complete list of all supported IANA timezones available to the runtime,
 * sorted alphabetically by IANA ID.
 */
export function getAllTimezones(): TimezoneOption[] {
  if (cachedTimezones) return cachedTimezones;

  let rawList: string[] = [];
  try {
    if (typeof Intl !== 'undefined' && typeof (Intl as any).supportedValuesOf === 'function') {
      rawList = [...(Intl as any).supportedValuesOf('timeZone')];
    }
  } catch (e) {
    // Fallback if unsupported
  }

  if (!rawList || rawList.length === 0) {
    rawList = [...FALLBACK_IANA_TIMEZONES];
  }

  // Ensure UTC and popular modern IANA IDs like Asia/Kolkata are present
  const requiredZones = ['UTC', 'Asia/Kolkata', 'Europe/Kyiv'];
  for (const zone of requiredZones) {
    if (!rawList.includes(zone)) {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: zone });
        rawList.push(zone);
      } catch {}
    }
  }

  const now = new Date();

  const options: TimezoneOption[] = rawList.map((tzId) => {
    let offsetMinutes = 0;
    try {
      const utcDate = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(now.toLocaleString('en-US', { timeZone: tzId }));
      offsetMinutes = Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
    } catch {
      offsetMinutes = 0;
    }

    return {
      value: tzId,
      label: formatTimezoneLabel(tzId),
      offsetMinutes,
    };
  });

  options.sort((a, b) => a.value.localeCompare(b.value));

  cachedTimezones = options;
  return options;
}
