import { city, type Look, type Pen } from '../kit';

const STONE: Look = { color: 0xa8937a, light: 0xffc27a, power: 0.45 };
const TILE: Look = { color: 0xb5552e, light: 0xff8a45, power: 0.35, wash: 'even' };

/** 東門城（迎曦門）：石砌城座、拱門，上面是兩層燕尾屋頂的城樓 */
function eastGate(g: Pen) {
  g.arcade(128, 44, 62, 1, [0, 0, 0], STONE, { open: 0.2, rise: 0.62 });
  g.box([26, 27, 2], [0, 0, -20], { color: 0x6a4020, light: 0xffb060, power: 1, wash: 'even' }); // 門洞裡透出的燈光
  g.box([132, 4, 66], [0, 44, 0], STONE);
  for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 0.6) g.box([6.5, 6, 3], [-60 + i * 10.9, 48, 31], STONE);
  const hall: Look = { color: 0x9c2f22, light: 0xff9a50, power: 0.6, windows: { color: 0xffcf80, on: 0.9, size: [8, 14], power: 0.7 } };
  g.box([78, 20, 32], [0, 48, 0], hall);
  for (let i = 0; i <= 7; i++) for (const z of [-21, 21]) g.cylinder(1.5, 1.5, 20, [-45 + i * 12.9, 48, z], { color: 0xc23a26, light: 0xff6a3a, power: 0.7 }, 6);
  g.eaves(108, 11, 58, [0, 68, 0], TILE, { ridge: 0.76, lift: 5 });
  g.box([64, 13, 22], [0, 76, 0], hall);
  g.eaves(88, 20, 42, [0, 89, 0], TILE, { ridge: 0.72, lift: 6 });
  // 屋脊兩端往上翹的燕尾
  g.tube([[-40, 116, 0], [-30, 109, 0], [0, 107.5, 0], [30, 109, 0], [40, 116, 0]], 1.5, { color: 0xffd08a, light: 0xffc060, power: 1, wash: 'even' }, { smooth: true });
}

/** 新竹車站：陡斜的屋頂、中央鐘塔與銅綠色尖頂 */
function station(g: Pen) {
  const wall: Look = { color: 0xc9bda5, light: 0xffd6a0, power: 0.45, windows: { on: 0.9, size: [9, 13], power: 0.9 } };
  const roof: Look = { color: 0x4d5560, light: 0x8fa0c0, power: 0.12, wash: 'even' };
  g.box([150, 24, 34], [0, 0, 0], wall);
  g.gable(156, 22, 42, [0, 24, 0], roof);
  for (const x of [-48, 48]) {
    g.box([30, 28, 40], [x, 0, 0], wall);
    g.in({ at: [x, 28, 0], turn: 90 }, (s) => s.gable(44, 24, 34, [0, 0, 0], roof));
  }
  g.box([26, 54, 26], [0, 0, 6], { ...wall, windows: undefined });
  g.cylinder(7, 7, 1.5, [0, 0, 0], roof, 16);
  g.in({ at: [0, 42, 19.4], lean: 90 }, (s) => s.cylinder(7.5, 7.5, 1, [0, 0, 0], { color: 0xffffff, light: 0xfff0c8, power: 1.3, wash: 'even' }, 20));
  g.cylinder(16, 13, 6, [0, 54, 6], roof, 4);
  g.cylinder(12, 0, 26, [0, 60, 6], { color: 0x5f9a86, light: 0x7fd0b0, power: 0.4 }, 4);
}

export default city({
  echo: 'mountains',
  build(k) {
    k.land();
    k.hills({ r: 2200, height: 330, seed: 14, color: 0x23315c });
    k.at({ bearing: -4, r: 970, y: 5, scale: 2.1 }, eastGate);
    k.at({ bearing: 32, r: 960, y: 5, scale: 1.5 }, station);
    // 科學園區的廠房：低矮、方正，整排亮著白光
    k.blocks({ from: -62, to: -20, count: 14, r: [940, 1120], height: [34, 60], width: [60, 100], colors: [0xaab4c4, 0x8e9ab0], windows: { color: 0xd8ecff, on: 0.75, size: [9, 6], power: 0.7 } });
    k.blocks({ from: -100, to: 100, count: 90, r: [960, 1300], height: [22, 95], clear: [[-15, 7], [22, 42], [-62, -20]], beacon: true });
    k.blocks({ from: 100, to: 260, count: 60, height: [18, 60] });
    k.trees({ from: -16, to: 8, count: 34, r: [880, 895], size: [11, 18], clear: [[-7, -1]] });
    k.trees({ count: 90, clear: [[-14, 6]] });
    k.quay();
  },
});
