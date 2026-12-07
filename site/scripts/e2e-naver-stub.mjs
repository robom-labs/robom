// e2e 용 가짜 네이버 지도 JS v3(바깥 네트워크 없이 네이버 쪽 코드 길을 돌려 본다). 열쇠를 넣고 빌드한 결과에서만 쓴다.
// WebMap 이 부르는 부분(Map·LatLng·Marker·Polyline·Event 등)만 흉내 내고, 그린 선·마커는 window.__fakeNaver 에 모아 둔다.
// 타일은 그리지 않는다. 진짜 네이버 지도 화면은 열쇠 빌드에서 scripts/map-shots-naver.mjs 로 따로 찍어 눈으로 본다.
const FAKE_NAVER = String.raw`(() => {
  const rec = (window.__fakeNaver = { polylines: [], markers: [] });
  const listeners = new Map();
  const fire = (target, type) => (listeners.get(target)?.[type] ?? []).slice().forEach((fn) => fn());
  const Event = {
    addListener(target, type, fn) { if (!listeners.has(target)) listeners.set(target, {}); (listeners.get(target)[type] ??= []).push(fn); return { target, type, fn }; },
    removeListener(handle) { const list = listeners.get(handle?.target)?.[handle.type]; const at = list ? list.indexOf(handle.fn) : -1; if (at >= 0) list.splice(at, 1); },
  };
  class LatLng { constructor(lat, lng) { this._lat = lat; this._lng = lng; } lat() { return this._lat; } lng() { return this._lng; } }
  class LatLngBounds { constructor(sw, ne) { this.sw = sw; this.ne = ne; } extend() { return this; } getSW() { return this.sw; } getNE() { return this.ne; } }
  class Point { constructor(x, y) { this.x = x; this.y = y; } }
  const R = Math.PI / 180;
  class FakeMap {
    constructor(el, options) { this.el = el; this.c = options.center; this.z = options.zoom; this.idle(); }
    size() { return { w: this.el.clientWidth || 800, h: this.el.clientHeight || 600 }; }
    idle() { clearTimeout(this.t); this.t = setTimeout(() => fire(this, "idle"), 40); }
    getZoom() { return this.z; }
    setZoom(z) { this.z = Math.max(6, Math.min(19, Math.round(z))); fire(this, "zoom_changed"); this.idle(); }
    zoomBy(d) { this.setZoom(this.z + d); }
    getCenter() { return this.c; }
    setCenter(c) { this.c = c; this.idle(); }
    panTo(c) { this.setCenter(c); }
    panBy() { this.idle(); }
    fitBounds(b) { const sw = b.getSW(), ne = b.getNE(); this.c = new LatLng((sw.lat() + ne.lat()) / 2, (sw.lng() + ne.lng()) / 2); this.setZoom(12); }
    getBounds() {
      const { w, h } = this.size();
      const per = (156543.03392 * Math.cos(this.c.lat() * R)) / 2 ** this.z;
      const dLat = ((h / 2) * per) / 110540, dLng = ((w / 2) * per) / (111320 * Math.cos(this.c.lat() * R));
      return new LatLngBounds(new LatLng(this.c.lat() - dLat, this.c.lng() - dLng), new LatLng(this.c.lat() + dLat, this.c.lng() + dLng));
    }
    getProjection() { const { w, h } = this.size(); return { fromCoordToOffset: () => ({ x: w / 2, y: h / 2 }), fromOffsetToCoord: () => this.c }; }
    getElement() { return this.el; }
    setOptions() {}
    setMapTypeId() {}
    destroy() {}
  }
  class Marker {
    constructor(o) { this.o = o; this.map = o.map; rec.markers.push(this); }
    setMap(m) { this.map = m; } setIcon(i) { this.o.icon = i; } setZIndex() {} setPosition(p) { this.o.position = p; }
  }
  class Polyline { constructor(o) { this.o = o; this.map = o.map; rec.polylines.push(this); } setMap(m) { this.map = m; } }
  class BicycleLayer { setMap() {} }
  window.naver = { maps: { Map: FakeMap, LatLng, LatLngBounds, Point, Marker, Polyline, Event, BicycleLayer, MapTypeId: { NORMAL: "normal", SATELLITE: "satellite", HYBRID: "hybrid", TERRAIN: "terrain" } } };
})();`;

/** 이 창(context)에서 네이버 지도 스크립트 대신 가짜를 준다. */
export async function stubNaverMaps(context) {
  await context.route(/oapi\.map\.naver\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: FAKE_NAVER }));
}

/** 지금 지도에 올라가 있는 코스 선(흰 테두리 선은 빼고)·출발·1km 표시. */
export function fakeNaverDrawn(page) {
  return page.evaluate(() => {
    const rec = window.__fakeNaver;
    if (!rec) return null;
    const lines = rec.polylines.filter((line) => line.map && line.o.strokeColor !== "#ffffff" && line.o.strokeOpacity > 0.5).map((line) => ({ color: line.o.strokeColor, weight: line.o.strokeWeight, path: line.o.path.map((p) => [p.lat(), p.lng()]) }));
    const html = rec.markers.filter((marker) => marker.map).map((marker) => marker.o.icon?.content ?? "");
    return { lines, starts: html.filter((h) => h.includes("wmap-start")).length, ticks: html.filter((h) => h.includes("wmap-km")).length };
  });
}
