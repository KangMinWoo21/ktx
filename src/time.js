const HM_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseHm(value) {
  if (typeof value !== "string") {
    throw new Error("Invalid HH:mm time");
  }

  const match = HM_PATTERN.exec(value);
  if (!match) {
    throw new Error("Invalid HH:mm time");
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function isTimeInRange(value, from, to) {
  const minutes = parseHm(value);
  return minutes >= parseHm(from) && minutes <= parseHm(to);
}
