/**
 * BigNum: Lightweight mantissa-exponent arithmetic supporting values far beyond
 * standard IEEE-754 64-bit float limits (1.79e308) for infinite stage scaling.
 * Mirrors scripts/BigNumber.gd in the exported Godot 4.3+ project.
 */

export interface BigNum {
  m: number; // mantissa in [1, 10) or 0
  e: number; // base-10 integer exponent
}

const SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
  'Ud',
  'Dd',
  'Td',
];

export function bnNormalize(m: number, e: number): BigNum {
  if (!Number.isFinite(m) || m === 0 || !Number.isFinite(e)) {
    return { m: 0, e: 0 };
  }
  const sign = m < 0 ? -1 : 1;
  let absM = Math.abs(m);
  let exp = Math.floor(e);
  const frac = e - exp;

  // Normalize mantissa into [1, 10) BEFORE applying fractional exponent to avoid 1e308 float overflow
  const preShift = Math.floor(Math.log10(absM));
  if (preShift !== 0 && Number.isFinite(preShift)) {
    absM /= Math.pow(10, preShift);
    exp += preShift;
  }
  if (frac !== 0) {
    absM *= Math.pow(10, frac);
  }
  if (!Number.isFinite(absM) || absM === 0) {
    return { m: 0, e: 0 };
  }
  const postShift = Math.floor(Math.log10(absM));
  if (postShift !== 0 && Number.isFinite(postShift)) {
    absM /= Math.pow(10, postShift);
    exp += postShift;
  }
  if (absM >= 10) {
    absM /= 10;
    exp += 1;
  } else if (absM < 1 && absM > 0) {
    absM *= 10;
    exp -= 1;
  }
  return { m: sign * absM, e: exp };
}

export function bnFromNumber(n: number): BigNum {
  if (!Number.isFinite(n) || n === 0) return { m: 0, e: 0 };
  return bnNormalize(n, 0);
}

export function bnToNumber(a: BigNum): number {
  if (!a || a.m === 0 || !Number.isFinite(a.m) || !Number.isFinite(a.e)) return 0;
  if (a.e > 305) return a.m > 0 ? 1e305 : -1e305;
  if (a.e < -305) return 0;
  return a.m * Math.pow(10, a.e);
}

export function bnAdd(a: BigNum, b: BigNum): BigNum {
  if (!a || a.m === 0) return b ? { ...b } : { m: 0, e: 0 };
  if (!b || b.m === 0) return { ...a };
  const diff = a.e - b.e;
  if (diff > 15) return { ...a };
  if (diff < -15) return { ...b };
  if (diff >= 0) {
    const sumM = a.m + b.m * Math.pow(10, -diff);
    if (Math.abs(sumM) < 1e-12) return { m: 0, e: 0 };
    return bnNormalize(sumM, a.e);
  }
  const sumM = b.m + a.m * Math.pow(10, diff);
  if (Math.abs(sumM) < 1e-12) return { m: 0, e: 0 };
  return bnNormalize(sumM, b.e);
}

export function bnSub(a: BigNum, b: BigNum): BigNum {
  if (!b || b.m === 0) return a ? { ...a } : { m: 0, e: 0 };
  return bnAdd(a, { m: -b.m, e: b.e });
}

export function bnMul(a: BigNum, b: BigNum): BigNum {
  if (a.m === 0 || b.m === 0) return { m: 0, e: 0 };
  return bnNormalize(a.m * b.m, a.e + b.e);
}

export function bnMulNum(a: BigNum, n: number): BigNum {
  if (a.m === 0 || n === 0) return { m: 0, e: 0 };
  return bnNormalize(a.m * n, a.e);
}

export function bnDiv(a: BigNum, b: BigNum): BigNum {
  if (a.m === 0 || b.m === 0) return { m: 0, e: 0 };
  return bnNormalize(a.m / b.m, a.e - b.e);
}

export function bnPow(base: number, exp: number): BigNum {
  if (base <= 0) return { m: 0, e: 0 };
  if (exp === 0) return { m: 1, e: 0 };
  const log10Val = exp * Math.log10(base);
  const e = Math.floor(log10Val);
  const m = Math.pow(10, log10Val - e);
  return bnNormalize(m, e);
}

export function bnCmp(a: BigNum, b: BigNum): number {
  if (a.m === 0 && b.m === 0) return 0;
  if (a.m >= 0 && b.m < 0) return 1;
  if (a.m < 0 && b.m >= 0) return -1;
  const sign = a.m >= 0 ? 1 : -1;
  if (a.e !== b.e) return a.e > b.e ? sign : -sign;
  if (Math.abs(a.m - b.m) < 1e-9) return 0;
  return a.m > b.m ? 1 : -1;
}

export function bnGte(a: BigNum, b: BigNum): boolean {
  return bnCmp(a, b) >= 0;
}

export function bnRatio(a: BigNum, b: BigNum): number {
  if (b.m === 0) return 0;
  const res = bnDiv(a, b);
  return Math.max(0, Math.min(1, bnToNumber(res)));
}

export function bnFloor(a: BigNum): BigNum {
  if (a.m === 0) return { m: 0, e: 0 };
  if (a.e >= 15) return { ...a };
  return bnFromNumber(Math.floor(bnToNumber(a)));
}

export function bnFormat(a: BigNum, decimals = 2): string {
  if (!a || a.m === 0) return '0';
  const sign = a.m < 0 ? '-' : '';
  const absA = { m: Math.abs(a.m), e: a.e };
  if (absA.e < 3) {
    const val = bnToNumber(absA);
    if (val >= 100) return `${sign}${Math.round(val)}`;
    if (val >= 10) return `${sign}${Number.isInteger(val) ? val : val.toFixed(1)}`;
    return `${sign}${Math.abs(val - Math.round(val)) < 0.01 ? Math.round(val) : val.toFixed(1)}`;
  }
  const tier = Math.floor(absA.e / 3);
  if (tier < SUFFIXES.length) {
    const scaled = absA.m * Math.pow(10, absA.e - tier * 3);
    return `${sign}${scaled.toFixed(decimals)}${SUFFIXES[tier]}`;
  }
  return `${sign}${absA.m.toFixed(decimals)}e${absA.e}`;
}
