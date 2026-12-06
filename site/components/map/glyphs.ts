// 지도 위 작은 그림(24칸 선 그림). 네이버 지도 마커와 그린 지도가 같이 쓴다.
export const AMENITY_GLYPH = {
  /** 화장실: 문 하나 */
  toilet: "M7 20V5.5A1.5 1.5 0 0 1 8.5 4h7A1.5 1.5 0 0 1 17 5.5V20M5 20h14M14 12.5h.01",
  /** 급수대: 물방울 */
  water: "M12 4c3 4 5 6.5 5 9.2a5 5 0 0 1-10 0C7 10.5 9 8 12 4z",
  /** 야간 조명: 전구 */
  light: "M9.5 18h5M10.5 21h3M12 3.5a5.5 5.5 0 0 0-3.2 10V16h6.4v-2.5A5.5 5.5 0 0 0 12 3.5z",
} as const;
export const AMENITY_COLOR = { toilet: "#5c6b80", water: "#2c5bd6", light: "#a06b00" } as const;
export const AMENITY_LABEL = { toilet: "화장실", water: "급수대", light: "야간 조명" } as const;
export type AmenityId = keyof typeof AMENITY_GLYPH;
export const AMENITIES: readonly AmenityId[] = ["toilet", "water", "light"];
