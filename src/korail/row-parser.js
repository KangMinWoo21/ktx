const TIME_PATTERN = /\b([01]\d|2[0-3]):([0-5]\d)\b/;
const TRAIN_PATTERN = /\b(KTX|KTX-산천|ITX|새마을|무궁화)\s*-?\s*(\d+)?/;

export function parseCandidateFromText(rawText) {
  const normalized = String(rawText ?? "").replace(/\s+/g, " ").trim();
  const timeMatch = TIME_PATTERN.exec(normalized);
  if (!timeMatch) {
    return null;
  }

  const trainMatch = TRAIN_PATTERN.exec(normalized);
  const trainType = trainMatch?.[1] ?? "UNKNOWN";
  const trainNumber = trainMatch?.[2] ?? "UNKNOWN";
  const departureTime = timeMatch[0];

  return {
    id: `${trainType}-${trainNumber}-${departureTime}`,
    trainType,
    trainNumber,
    departureTime,
    hasWaitlist: normalized.includes("예약대기"),
    rawText: normalized
  };
}
