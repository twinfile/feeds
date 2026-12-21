const MARINE = /Marine|Small Craft|Gale |High Surf|Coastal Flood|Lakeshore Flood|Rip Current|Beach Hazard|Tsunami|Hazardous Seas|Freezing Spray|Brisk Wind|Low Water|^(?:Storm Warning|Storm Watch)$/;

export function isMarineAlert(event) {
  return MARINE.test(event ?? '');
}

/** NWS product family used to split the live alert tiles. */
export function alertBucket(event) {
  const name = event ?? '';
  if (/Watch$/i.test(name)) return 'watch';
  if (/Warning$/i.test(name)) return 'warning';
  return 'advisory';
}

export function alertKind(event) {
  const name = event ?? '';
  if (isMarineAlert(name)) return 'marine';
  if (/Red Flag|Fire Weather|Fire Warning/.test(name)) return 'fire';
  if (/Flood/.test(name)) return 'flood';
  if (/Tornado|Severe Thunderstorm/.test(name)) return 'severe';
  if (/Winter|Blizzard|Ice Storm|Lake Effect|Snow|Freeze|Frost|Wind Chill|Cold Weather|Extreme Cold/.test(name)) return 'winter';
  if (/Wind/.test(name)) return 'wind';
  return 'other';
}

export function alertsOfKind(rows, kind) {
  return (rows ?? []).filter((row) => alertKind(row.event) === kind);
}

export function alertsInBucket(rows, bucket, { marine = false } = {}) {
  return (rows ?? []).filter((row) => {
    const sea = isMarineAlert(row.event);
    if (marine) return sea;
    if (sea) return false;
    return alertBucket(row.event) === bucket;
  });
}
