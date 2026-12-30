import { city, type Look, type Pen } from '../kit';

const GLASS: Look = { color: 0x4f8f86, light: 0x3fae9a, power: 0.3, wash: 'down', windows: { color: 0xdff5e6, on: 0.55, size: [4, 4.2], power: 0.5 } };
const TRIM: Look = { color: 0x8fd6c0, light: 0xffe2a0, power: 1.1, wash: 'even' };

/** 臺北 101：底座、八節往外張開的斗，以及層層縮小的塔尖 */
function tower101(g: Pen) {
  g.box([64, 26, 64], [0, 0, 0], { color: 0x59707a, windows: { on: 0.6 } });
  g.cylinder(38, 27, 92, [0, 20, 0], GLASS, 4);
  let y = 112;
  for (let i = 0; i < 8; i++) {
    g.cylinder(25, 33, 29, [0, y, 0], GLASS, 4);
    g.cylinder(34.5, 34.5, 1.8, [0, y + 29, 0], TRIM, 4);
    for (const turn of [0, 90, 180, 270]) g.in({ turn }, (s) => s.box([5, 7, 2.5], [0, y + 20, 23.5], TRIM));
    y += 31;
  }
  g.cylinder(21, 17, 18, [0, y, 0], GLASS, 4);
  g.cylinder(13, 11, 16, [0, y + 18, 0], TRIM, 4);
  g.cylinder(8, 6, 14, [0, y + 34, 0], GLASS, 4);
  g.cylinder(3, 0.6, 42, [0, y + 48, 0], { color: 0xb8c8c8, light: 0xbfffe8, power: 1.4, wash: 'even' }, 8);
  g.lamps([[0, y + 92, 0]], 0xff3b2a, 9, true);
}

/** 圓山大飯店：紅柱長樓，上面兩層金黃屋簷 */
function grandHotel(g: Pen) {
  const wall: Look = { color: 0xa03a28, light: 0xff8a4a, power: 0.45, windows: { color: 0xffd28a, on: 0.75, size: [7, 7], power: 0.8 } };
  const roof: Look = { color: 0xd98a2b, light: 0xffa83a, power: 0.45, wash: 'even' };
  g.box([150, 12, 60], [0, 0, 0], { color: 0xb9b0a0, light: 0xffd9a0, power: 0.4 });
  g.box([124, 62, 40], [0, 12, 0], wall);
  for (let i = 0; i <= 12; i++) g.cylinder(1.6, 1.6, 62, [-61 + i * 10.2, 12, 22], { color: 0xc23a24, light: 0xff6a3a, power: 0.6 }, 6);
  g.eaves(146, 14, 62, [0, 74, 0], roof, { ridge: 0.8, lift: 5 });
  g.box([96, 14, 26], [0, 82, 0], wall);
  g.eaves(118, 24, 48, [0, 96, 0], roof, { ridge: 0.62, lift: 6 });
  g.box([74, 2.5, 2.5], [0, 119, 0], { color: 0xffc860, light: 0xffc860, power: 0.9, wash: 'even' });
}

export default city({
  sky: { horizon: 0x2c3c6e },
  echo: 'mountains',
  build(k) {
    k.land({ color: 0x2a3142 });
    k.hills({ r: 2300, height: 420, seed: 4, color: 0x26345f });
    k.hills({ from: 18, to: 80, r: 1500, height: 230, seed: 9, color: 0x22345a, lights: 60 }); // 陽明山方向
    k.at({ bearing: -5, r: 960, y: 5, scale: 1.12 }, tower101);
    k.at({ bearing: 31, r: 985, y: 22, scale: 1.6 }, grandHotel);
    k.blocks({ from: -95, to: 95, count: 95, r: [900, 1250], height: [26, 110], clear: [[-9, -1], [20, 42]], beacon: true });
    k.blocks({ from: -60, to: 20, count: 34, r: [1250, 1450], height: [70, 190], clear: [[-8, -2]], beacon: true });
    k.blocks({ from: 95, to: 265, count: 70, height: [22, 80] });
    k.trees({ from: 20, to: 42, count: 60, r: [885, 940], size: [12, 22] });
    k.trees({ count: 90 });
    k.quay();
  },
});
