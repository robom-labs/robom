// 네이버 지도 길찾기 링크(웹·앱 모두 열림). 도착지만 정하고 출발지는 네이버 지도가 내 위치로 정한다.
// 네이버 지도 주소는 좌표를 웹 메르카토르(EPSG:3857) 미터 값으로 받는다. Directions API(유료)는 쓰지 않는다.
const R = 6378137;

export function toWebMercator(lat: number, lng: number) {
  const x = (lng * Math.PI * R) / 180;
  const y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) * R;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export function naverRouteUrl(place: { name: string; lat: number; lng: number }) {
  const { x, y } = toWebMercator(place.lat, place.lng);
  return `https://map.naver.com/p/directions/-/${x},${y},${encodeURIComponent(place.name)},,/-/walk`;
}
