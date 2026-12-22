/** Metres above sea level for every place the group passes, used by the day profile and the altitude hints. */
export const ALT: Record<string, number> = {
  'Zürich Flughafen': 432, 'Zürich HB': 408, 'Zürich Oerlikon': 442, Bern: 540, Düdingen: 596, Fribourg: 629, Romont: 707, Bulle: 771,
  'La Tour-de-Trême': 746, 'Le Pâquier-Montbarry': 743, 'Gruyères (gare)': 744, 'Gruyères, gare': 744, 'Gruyères, ville': 800, 'Le Pâquier, village': 760, 'Bulle, gare routière': 771,
  Thun: 560, Spiez: 628, Visp: 650, 'Stalden-Saas': 799, Kalpetran: 897, 'St. Niklaus': 1127, Herbriggen: 1251, Randa: 1407, Täsch: 1438, Zermatt: 1605, 'Zermatt GGB': 1605,
  Gornergrat: 3089, Riffelberg: 2582, Olten: 396, Liestal: 327, 'Basel SBB': 276, 'Saint-Louis': 250, Mulhouse: 240, Colmar: 194, Eguisheim: 210,
  Mülenen: 690, Reichenbach: 706, Frutigen: 780, 'Frutigen, Bahnhof': 780, 'Frutigen, Rybrügg': 790, 'Kandergrund, Post': 860, Kandersteg: 1176, 'Kandersteg, Bahnhof': 1176, 'Blausee BE': 887,
  'Interlaken West': 563, 'Interlaken Ost': 567, Matten: 570, Wilderswil: 584, Zweilütschinen: 652, Lütschental: 714, Burglauenen: 896, Schwendi: 928, 'Grindelwald Terminal': 943, Grindelwald: 1034, 'Grindelwald Grund': 944,
  Brandegg: 1332, Alpiglen: 1616, 'Kleine Scheidegg': 2061, Wengen: 1274, Wengwald: 1182, Lauterbrunnen: 796, 'Lauterbrunnen BLM': 796, Grütschalp: 1486, Winteregg: 1578, 'Mürren BLM': 1638,
  Brienz: 566, Meiringen: 595, 'Brünig-Hasliberg': 1002, Lungern: 752, 'Kaiserstuhl OW': 698, Giswil: 485, Sachseln: 472, Sarnen: 473, Luzern: 435, 'Luzern Verkehrshaus': 437, 'Meggen Zentrum': 470,
  'Küssnacht am Rigi': 455, 'Arth-Goldau': 510, 'Arth-Goldau RB': 510, 'Goldau A4': 560, Kräbel: 762, Fruttli: 1152, 'Rigi Klösterli': 1315, 'Rigi First': 1438, 'Rigi Staffel': 1603, 'Rigi Kulm': 1752, Zug: 425,
}
/** Highest point reached during a visit, where it differs from the station. */
export const PEAK: Record<string, number> = {
  'd1-gruyeres': 830, 'd2-gornergrat': 3089, 'd2-riedweg': 1650, 'd4-lift': 1680, 'd4-lake': 1578, 'd6-allmendhubel': 1907, 'd7-rigi': 1797, 'd3-eguisheim': 210,
}
