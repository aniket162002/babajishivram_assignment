export const COMMON_TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST / UTC+5:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'New York (EST/EDT)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST/PDT)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Berlin / Paris (CET/CEST)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST / UTC+4:00)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT / UTC+8:00)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST / UTC+9:00)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
];

export function detectBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}

export function getTimeZoneOptions(currentTz) {
  if (!currentTz || COMMON_TIMEZONES.some((t) => t.value === currentTz)) {
    return COMMON_TIMEZONES;
  }
  return [{ value: currentTz, label: `${currentTz} (Detected)` }, ...COMMON_TIMEZONES];
}
