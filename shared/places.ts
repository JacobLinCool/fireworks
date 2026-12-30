/** 可以選的城市與地區：[緯度, 經度]。順序就是選單的順序 */
export const REGIONS = {
  taiwan: {
    taipei: [25.03, 121.56],
    newtaipei: [25.17, 121.44],
    keelung: [25.13, 121.74],
    taoyuan: [24.99, 121.3],
    hsinchu: [24.8, 120.97],
    yilan: [24.76, 121.75],
    miaoli: [24.56, 120.82],
    taichung: [24.15, 120.67],
    changhua: [24.08, 120.54],
    nantou: [23.91, 120.68],
    yunlin: [23.71, 120.54],
    chiayi: [23.48, 120.45],
    tainan: [22.99, 120.2],
    kaohsiung: [22.63, 120.3],
    pingtung: [22.67, 120.49],
    hualien: [23.98, 121.6],
    taitung: [22.76, 121.14],
    penghu: [23.57, 119.58],
    kinmen: [24.44, 118.32],
    matsu: [26.16, 119.95],
  },
  asia: {
    tokyo: [35.68, 139.77],
    osaka: [34.69, 135.5],
    kyoto: [35.01, 135.77],
    seoul: [37.57, 126.98],
    busan: [35.18, 129.08],
    hongkong: [22.3, 114.17],
    macau: [22.19, 113.54],
    shanghai: [31.23, 121.47],
    beijing: [39.9, 116.4],
    singapore: [1.29, 103.85],
    bangkok: [13.75, 100.5],
    kualalumpur: [3.14, 101.69],
    agra: [27.18, 78.02],
    dubai: [25.2, 55.27],
    istanbul: [41.01, 28.98],
  },
  europe: {
    paris: [48.86, 2.35],
    london: [51.51, -0.13],
    rome: [41.9, 12.5],
    venice: [45.44, 12.33],
    barcelona: [41.39, 2.17],
    lisbon: [38.72, -9.14],
    amsterdam: [52.37, 4.9],
    berlin: [52.52, 13.4],
    prague: [50.08, 14.44],
    budapest: [47.5, 19.04],
    athens: [37.98, 23.73],
    moscow: [55.75, 37.62],
    edinburgh: [55.95, -3.19],
    cologne: [50.94, 6.96],
  },
  americas: {
    newyork: [40.71, -74.01],
    sanfrancisco: [37.77, -122.42],
    seattle: [47.61, -122.33],
    chicago: [41.88, -87.63],
    lasvegas: [36.17, -115.14],
    toronto: [43.65, -79.38],
    rio: [-22.91, -43.17],
    vancouver: [49.28, -123.12],
    washington: [38.9, -77.04],
  },
  oceania: {
    sydney: [-33.87, 151.21],
    melbourne: [-37.81, 144.96],
    brisbane: [-27.47, 153.03],
    auckland: [-36.85, 174.76],
    cairo: [30.04, 31.24],
    capetown: [-33.92, 18.42],
  },
} as const satisfies Record<string, Record<string, readonly [number, number]>>;

export type Region = keyof typeof REGIONS;
type KeysOf<T> = T extends unknown ? keyof T : never;
export type CityId = KeysOf<(typeof REGIONS)[Region]>;
/** lake 是沒有地標的湖邊，也是預設場景 */
export type PlaceId = CityId | 'lake';

export const CITIES = Object.assign({}, ...Object.values(REGIONS)) as Record<CityId, readonly [number, number]>;
export const isPlace = (v: unknown): v is PlaceId => v === 'lake' || (typeof v === 'string' && Object.hasOwn(CITIES, v));

/** 離這個座標最近的城市（球面距離） */
export function nearestCity(latitude: number, longitude: number): CityId {
  const rad = Math.PI / 180;
  const closeness = ([lat, lon]: readonly [number, number]) =>
    Math.sin(lat * rad) * Math.sin(latitude * rad) + Math.cos(lat * rad) * Math.cos(latitude * rad) * Math.cos((lon - longitude) * rad);
  return (Object.keys(CITIES) as CityId[]).reduce((best, id) => (closeness(CITIES[id]) > closeness(CITIES[best]) ? id : best));
}
