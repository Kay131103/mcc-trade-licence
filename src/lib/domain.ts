/**
 * Domain vocabulary for the MCC trade licence workflow.
 * Every list carries its Kannada form so the UI can switch languages
 * without touching the data layer.
 */

export type TradeType = "FISH" | "MEAT" | "HOTEL" | "BAR" | "KIRANA" | "FRUIT";

export const TRADES: Record<
  TradeType,
  { kn: string; en: string; baseFee: number; food: boolean }
> = {
  FISH: { kn: "ಮೀನು ಮಾರಾಟ ಅಂಗಡಿ", en: "Fish vending shop", baseFee: 1000, food: true },
  MEAT: { kn: "ಮಾಂಸ / ಕೋಳಿ ಅಂಗಡಿ", en: "Meat / chicken shop", baseFee: 1500, food: true },
  HOTEL: { kn: "ಹೋಟೆಲ್ / ತಿಂಡಿಗೃಹ", en: "Hotel / tiffin room", baseFee: 2500, food: true },
  BAR: { kn: "ಬಾರ್ ಮತ್ತು ರೆಸ್ಟೋರೆಂಟ್", en: "Bar & restaurant", baseFee: 6000, food: true },
  KIRANA: { kn: "ಸಣ್ಣ ಮಳಿಗೆ / ಪೇಪರ್", en: "Kirana / general store", baseFee: 800, food: false },
  FRUIT: { kn: "ಹಣ್ಣು-ತರಕಾರಿ ಅಂಗಡಿ", en: "Fruit & vegetable shop", baseFee: 500, food: false },
};

export type WardZone = "A" | "B" | "C";

export interface WardInfo {
  zone: WardZone;
  kn: string;
  en: string;
}

/** Wards/areas of Mangaluru City Corporation, grouped by licence zone. */
export const WARDS: Record<string, WardInfo> = {
  HAMPANKATTA: { zone: "A", kn: "ಹಂಪಂಕಟ್ಟೆ", en: "Hampankatta" },
  CAR_STREET: { zone: "A", kn: "ಕಾರ್ ಸ್ಟ್ರೀಟ್", en: "Car Street" },
  MANGALADEVI: { zone: "A", kn: "ಮಂಗಳಾದೇವಿ", en: "Mangaladevi" },
  KADRI: { zone: "B", kn: "ಕದ್ರಿ", en: "Kadri" },
  BEJAI: { zone: "B", kn: "ಬೆಜೈ", en: "Bejai" },
  KANKANADY: { zone: "B", kn: "ಕಂಕನಾಡಿ", en: "Kankanady" },
  YEYYADI: { zone: "B", kn: "ಯೆಯ್ಯಾಡಿ", en: "Yeyyadi" },
  BOKKAPATNA: { zone: "C", kn: "ಬೊಕ್ಕಪಟ್ಟಣ", en: "Bokkapatna" },
  SURATHKAL: { zone: "C", kn: "ಸುರತ್ಕಲ್", en: "Surathkal" },
  THOKKOTTU: { zone: "C", kn: "ತೊಕ್ಕೋಟ್ಟು", en: "Thokkottu" },
};

export type DocKey = "PROPERTY_DOC" | "TENANT_NOC" | "FSSAI" | "GST_CERT" | "ID_PROOF" | "PHOTO";

export interface DocInfo {
  kn: string;
  en: string;
  requiredForFoodOnly?: boolean;
}

export const DOCS: Record<DocKey, DocInfo> = {
  PROPERTY_DOC: { kn: "ಆಸ್ತಿ ತೆರಿಗೆ ಪಾವತಿ ರಸೀದಿ", en: "Property tax payment receipt" },
  TENANT_NOC: { kn: "ಮಾಲೀಕರ NOC / ಬಾಡಿಗೆ ಒಪ್ಪಂದ", en: "Owner NOC / rent agreement" },
  FSSAI: { kn: "FSSAI ಪ್ರಮಾಣಪತ್ರ", en: "FSSAI food safety certificate", requiredForFoodOnly: true },
  GST_CERT: { kn: "GST ನೋಂದಣಿ ಪ್ರಮಾಣಪತ್ರ", en: "GST registration certificate" },
  ID_PROOF: { kn: "ಆಧಾರ್ / ಮತದಾರ ಚೀಟಿ", en: "Aadhaar / voter ID" },
  PHOTO: { kn: "ಅಂಗಡಿಯ ಫೋಟೊ", en: "Photograph of the shop" },
};

export type InspectionKey =
  | "PREMISES_SUITABLE"
  | "HYGIENE"
  | "WASTE_DISPOSAL"
  | "WATER_SOURCE"
  | "FIRE_SAFETY"
  | "SIGNAGE";

export interface InspectionItemInfo {
  kn: string;
  en: string;
  foodOnly?: boolean;
}

export const INSPECTION_ITEMS: Record<InspectionKey, InspectionItemInfo> = {
  PREMISES_SUITABLE: { kn: "ಅಂಗಡಿ ಜಾಗ ವ್ಯಾಪಾರಕ್ಕೆ ಸೂಕ್ತ", en: "Premises suitable for the trade" },
  HYGIENE: { kn: "ಸ್ವಚ್ಛತೆ / ಕೈ ತೊಳೆಯುವ ವ್ಯವಸ್ಥೆ", en: "Hygiene / hand-wash facility", foodOnly: true },
  WASTE_DISPOSAL: { kn: "ತ್ಯಾಜ್ಯ ವಿಲೇವಾರಿ ವ್ಯವಸ್ಥೆ", en: "Waste disposal arrangement" },
  WATER_SOURCE: { kn: "ಸ್ವಚ್ಛ ನೀರಿನ ಸೌಲಭ್ಯ", en: "Clean water source", foodOnly: true },
  FIRE_SAFETY: { kn: "ಅಗ್ನಿ ಸುರಕ್ಷತಾ ಕ್ರಮ", en: "Fire safety measure" },
  SIGNAGE: { kn: "ಫಲಕ / ಹೆಸರ ಬೋರ್ಡ್", en: "Signage / name board" },
};

export const DOC_KEYS = Object.keys(DOCS) as DocKey[];
export const INSPECTION_KEYS = Object.keys(INSPECTION_ITEMS) as InspectionKey[];
export const TRADE_KEYS = Object.keys(TRADES) as TradeType[];
export const WARD_KEYS = Object.keys(WARDS) as string[];

export function isFood(tradeType: string): boolean {
  return (TRADES[tradeType as TradeType] ?? TRADES.KIRANA).food;
}
