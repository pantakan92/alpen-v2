/** Summits and viewpoints for the named panorama. Positions and heights: Wikidata, read 22 Dec 2026. */
export const PEAKS: Record<string, [lat: number, lng: number, m: number]> = {
  Matterhorn: [45.97639, 7.65861, 4478], 'Dent Blanche': [46.03417, 7.61194, 4357], 'Ober Gabelhorn': [46.03833, 7.66778, 4063], Zinalrothorn: [46.06472, 7.69, 4221], Weisshorn: [46.10167, 7.71611, 4505],
  Täschhorn: [46.08361, 7.85722, 4491], Dom: [46.09391, 7.85886, 4546], Rimpfischhorn: [46.02306, 7.88389, 4199], Strahlhorn: [46.01322, 7.90175, 4190], 'Monte Rosa · Dufourspitze': [45.93692, 7.86676, 4634],
  Lyskamm: [45.9225, 7.83556, 4532], Castor: [45.92086, 7.79333, 4225], Pollux: [45.93333, 7.78333, 4089], Breithorn: [45.94111, 7.74722, 4160],
  Eiger: [46.57761, 8.00529, 3967], Mönch: [46.55833, 7.99722, 4110], Jungfrau: [46.53694, 7.9625, 4158], Silberhorn: [46.54222, 7.94889, 3690], Wetterhorn: [46.63875, 8.11553, 3690], Schreckhorn: [46.58993, 8.11816, 4078], Lauberhorn: [46.59247, 7.94794, 2472],
  Gletscherhorn: [46.51278, 7.96778, 3982], Ebnefluh: [46.50797, 7.9536, 3961], Mittaghorn: [46.49825, 7.93261, 3893], Grosshorn: [46.48692, 7.91025, 3754], 'Lauterbrunner Breithorn': [46.47842, 7.87658, 3780], Tschingelhorn: [46.47869, 7.84819, 3555], Gspaltenhorn: [46.51139, 7.82778, 3436],
  Finsteraarhorn: [46.53736, 8.12609, 4274], Titlis: [46.77194, 8.43778, 3238], Tödi: [46.81111, 8.91472, 3612], Säntis: [47.24917, 9.34333, 2501], 'Grosser Mythen': [47.02992, 8.68878, 1898], Glärnisch: [46.99861, 8.99861, 2915], Bristen: [46.7369, 8.68135, 3073], Stanserhorn: [46.92972, 8.34028, 1898], Pilatus: [46.9794, 8.2525, 2128],
  Blüemlisalphorn: [46.48894, 7.77214, 3660], Oeschinenhorn: [46.48389, 7.76694, 3486], Fründenhorn: [46.47694, 7.7575, 3368], Doldenhorn: [46.46861, 7.735, 3638],
}
export interface View { id: string; name: string; cid: number; lat: number; lng: number; m: number; from: number; to: number; hour: string; peaks: string[]; tip: string }
export const VIEWS: View[] = [
  { id: 'gornergrat', name: 'Gornergrat', cid: 2, lat: 45.9834, lng: 7.785, m: 3100, from: 60, to: 372, hour: '11:20', tip: 'หันหลังให้โรงแรมจะเจอธารน้ำแข็ง Monte Rosa อยู่ซ้าย Matterhorn อยู่ขวาสุดแยกตัวโดด ๆ',
    peaks: ['Strahlhorn', 'Rimpfischhorn', 'Monte Rosa · Dufourspitze', 'Lyskamm', 'Castor', 'Pollux', 'Breithorn', 'Matterhorn', 'Dent Blanche', 'Ober Gabelhorn', 'Zinalrothorn', 'Weisshorn'] },
  { id: 'scheidegg', name: 'Kleine Scheidegg', cid: 5, lat: 46.58544, lng: 7.96191, m: 2065, from: 45, to: 235, hour: '11:30', tip: 'เรียงจากซ้ายไปขวา ยักษ์ พระ หญิงสาว พระยืนกันยักษ์ไว้ให้หญิงสาว',
    peaks: ['Wetterhorn', 'Eiger', 'Mönch', 'Jungfrau', 'Silberhorn'] },
  { id: 'allmendhubel', name: 'Allmendhubel', cid: 6, lat: 46.56423, lng: 7.88909, m: 1907, from: 50, to: 225, hour: '11:10', tip: 'สามยอดดังอยู่ซ้าย แนวผาน้ำแข็งยาวต่อไปทางขวาจนสุดหุบ Lauterbrunnen',
    peaks: ['Eiger', 'Mönch', 'Jungfrau', 'Gletscherhorn', 'Ebnefluh', 'Mittaghorn', 'Grosshorn', 'Lauterbrunner Breithorn', 'Tschingelhorn', 'Gspaltenhorn'] },
  { id: 'oeschinensee', name: 'Oeschinensee', cid: 4, lat: 46.49754, lng: 7.71404, m: 1580, from: 60, to: 200, hour: '11:40', tip: 'ผาที่ล้อมน้ำคือกลุ่ม Blüemlisalp ยอดหลักอยู่ลึกเข้าไปเหนือน้ำ',
    peaks: ['Blüemlisalphorn', 'Oeschinenhorn', 'Fründenhorn', 'Doldenhorn'] },
  { id: 'rigi', name: 'Rigi Kulm', cid: 7, lat: 47.05682, lng: 8.48506, m: 1797, from: 60, to: 250, hour: '11:00', tip: 'วันฟ้าใสเห็นตั้งแต่ Säntis ทางตะวันออกถึง Eiger Mönch Jungfrau ทางใต้ ยอดใกล้ที่ดูเหมือนฟันคือ Mythen',
    peaks: ['Säntis', 'Glärnisch', 'Grosser Mythen', 'Tödi', 'Bristen', 'Titlis', 'Finsteraarhorn', 'Eiger', 'Jungfrau', 'Stanserhorn', 'Pilatus'] },
]
