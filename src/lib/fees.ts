import { TRADES, WARDS, type TradeType } from "./domain";

export interface FeeLine {
  labelKn: string;
  labelEn: string;
  amount: number;
}

export interface FeeResult {
  lines: FeeLine[];
  total: number;
}

/**
 * Licence fee computed from the (simplified) MCC schedule of rates:
 * trade-category base fee x zone multiplier x floor-area slab.
 * Kept in code rather than the database so the rate card is
 * reviewable and version-controlled.
 */
const ZONE_MULTIPLIER: Record<"A" | "B" | "C", number> = { A: 1.5, B: 1.2, C: 1.0 };

function areaMultiplier(areaSqft: number): { factor: number; kn: string; en: string } {
  if (areaSqft > 500)
    return { factor: 1.5, kn: `ಜಾಗ > 500 ಚ.ಅಡಿ (${areaSqft})`, en: `Area > 500 sqft (${areaSqft})` };
  if (areaSqft >= 200)
    return { factor: 1.25, kn: `ಜಾಗ 200–500 ಚ.ಅಡಿ (${areaSqft})`, en: `Area 200–500 sqft (${areaSqft})` };
  return { factor: 1.0, kn: `ಜಾಗ < 200 ಚ.ಅಡಿ (${areaSqft})`, en: `Area < 200 sqft (${areaSqft})` };
}

export function computeFee(tradeType: string, ward: string, areaSqft: number): FeeResult {
  const trade = TRADES[(tradeType as TradeType) ?? "KIRANA"] ?? TRADES.KIRANA;
  const zone = (WARDS[ward]?.zone ?? "C") as "A" | "B" | "C";
  const zoneMult = ZONE_MULTIPLIER[zone];
  const area = areaMultiplier(areaSqft || 0);

  const base = trade.baseFee;
  const zoneAmt = Math.round(base * zoneMult - base);
  const areaAmt = Math.round(base * zoneMult * area.factor - base * zoneMult);
  const total = base + zoneAmt + areaAmt;

  return {
    lines: [
      { labelKn: `ಮೂಲ ಶುಲ್ಕ — ${trade.kn}`, labelEn: `Base fee — ${trade.en}`, amount: base },
      {
        labelKn: `ವಲಯ ${zone} ಹೆಚ್ಚಳ (x${zoneMult})`,
        labelEn: `Zone ${zone} surcharge (x${zoneMult})`,
        amount: zoneAmt,
      },
      { labelKn: area.kn, labelEn: area.en, amount: areaAmt },
    ],
    total,
  };
}

export function zoneOf(ward: string): "A" | "B" | "C" {
  return (WARDS[ward]?.zone ?? "C") as "A" | "B" | "C";
}
