export interface StoreTimingInfo {
  closingSoonLabel: string | null;
  opensAtLabel: string;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = hRaw || 0;
  const m = mRaw || 0;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Computes live countdown when closing within 2 hours, and formatted opening time.
 */
export function getStoreTimingInfo(
  opensAt = '09:00',
  closesAt = '23:30',
  now: Date = new Date(),
): StoreTimingInfo {
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const closeMins = parseMinutes(closesAt);
  let minsUntilClose = closeMins - nowMins;
  if (minsUntilClose < 0) minsUntilClose += 24 * 60;

  let closingSoonLabel: string | null = null;
  if (minsUntilClose > 0 && minsUntilClose <= 120) {
    const hrs = Math.floor(minsUntilClose / 60);
    const mins = minsUntilClose % 60;
    closingSoonLabel =
      hrs > 0 ? `Closes in ${hrs}h ${mins}m` : `Closes in ${mins}m`;
  }

  return {
    closingSoonLabel,
    opensAtLabel: `Opens at ${formatTime12h(opensAt)}`,
  };
}
