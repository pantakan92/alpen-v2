/**
 * Real timetable for every leg of the trip, checked against the Swiss timetable (transport.opendata.ch) on 22 Dec 2026.
 * It is shipped with the app so that intermediate stops, platforms and the next services are available with no signal.
 * Platforms can still change on the day: the station board always wins.
 */
export const TIMETABLE_CHECKED = '22 ธ.ค. 2026'

export interface RideLeg {
  line: string
  /** departure platform ('' = not published) */
  pl: string
  /** arrival platform */
  plTo: string
  /** [station, HH:MM]; the last entry is the arrival */
  stops: [string, string][]
}

/** event id → the vehicles of the planned connection, in order */
export const RIDES: Record<string, RideLeg[]> = {
  'd1-t1': [
    { line: 'IC 8', pl: '4', plTo: '6', stops: [['Zürich Flughafen', '09:46'], ['Zürich HB', '10:02'], ['Bern', '10:58']] },
  ],
  'd1-t2': [
    { line: 'RE 2', pl: '2F–H', plTo: '2', stops: [['Bern', '11:39'], ['Düdingen', '11:57'], ['Fribourg', '12:04'], ['Romont', '12:21'], ['Bulle', '12:40']] },
    { line: 'S 50', pl: '4', plTo: '2', stops: [['Bulle', '12:50'], ['La Tour-de-Trême', '12:53'], ['Le Pâquier-Montbarry', '12:55'], ['Gruyères (gare)', '12:57']] },
    { line: 'B 260', pl: 'A', plTo: '', stops: [['Gruyères, gare', '13:16'], ['Gruyères, ville', '13:19']] },
  ],
  'd1-t3': [
    { line: 'B 260', pl: '', plTo: 'A', stops: [['Gruyères, ville', '16:20'], ['Gruyères, gare', '16:23']] },
    { line: 'B 263', pl: 'B', plTo: '', stops: [['Gruyères, gare', '16:28'], ['Le Pâquier, village', '16:31'], ['La Tour-de-Trême', '16:34'], ['Bulle, gare routière', '16:44']] },
    { line: 'RE 3', pl: '3', plTo: '2', stops: [['Bulle', '16:49'], ['Romont', '17:07']] },
    { line: 'IR 15', pl: '2', plTo: '10', stops: [['Romont', '17:14'], ['Fribourg', '17:33'], ['Bern', '17:56']] },
  ],
  'd2-t1': [
    { line: 'IC 8', pl: '6', plTo: '7', stops: [['Bern', '07:07'], ['Thun', '07:27'], ['Spiez', '07:38'], ['Visp', '08:04']] },
  ],
  'd2-t2': [
    { line: 'R 41', pl: '3', plTo: '5', stops: [['Visp', '08:09'], ['Stalden-Saas', '08:19'], ['Kalpetran', '08:26'], ['St. Niklaus', '08:36'], ['Herbriggen', '08:46'], ['Randa', '08:55'], ['Täsch', '08:59'], ['Zermatt', '09:14']] },
  ],
  'd2-t3': [
    { line: 'GGB', pl: '', plTo: '', stops: [['Zermatt GGB', '09:36'], ['Gornergrat', '10:05']] },
  ],
  'd2-t6': [
    { line: 'R 42', pl: '5', plTo: '3', stops: [['Zermatt', '18:03'], ['Täsch', '18:18'], ['Randa', '18:25'], ['Herbriggen', '18:33'], ['St. Niklaus', '18:45'], ['Kalpetran', '18:56'], ['Stalden-Saas', '19:05'], ['Visp', '19:17']] },
    { line: 'IC 6', pl: '4', plTo: '4', stops: [['Visp', '19:27'], ['Spiez', '19:54'], ['Thun', '20:04'], ['Bern', '20:25']] },
  ],
  'd3-t1': [
    { line: 'ICE', pl: '5', plTo: '10', stops: [['Bern', '07:04'], ['Olten', '07:33'], ['Liestal', '07:49'], ['Basel SBB', '08:00']] },
  ],
  'd3-t2': [
    { line: 'TER', pl: '31', plTo: '', stops: [['Basel SBB', '08:51'], ['Saint-Louis', '09:00'], ['Mulhouse', '09:15'], ['Colmar', '09:34']] },
  ],
  'd3-t3': [
    { line: 'TER', pl: '', plTo: '31', stops: [['Colmar', '19:23'], ['Mulhouse', '19:46'], ['Saint-Louis', '20:01'], ['Basel SBB', '20:08']] },
    { line: 'IC 6', pl: '8', plTo: '7', stops: [['Basel SBB', '20:30'], ['Olten', '20:58'], ['Bern', '21:26']] },
  ],
  'd4-t1': [
    { line: 'IC 81', pl: '8', plTo: '1', stops: [['Bern', '08:04'], ['Thun', '08:24'], ['Spiez', '08:34']] },
  ],
  'd4-t2': [
    { line: 'RE 1', pl: '3', plTo: '1', stops: [['Spiez', '09:12'], ['Mülenen', '09:17'], ['Reichenbach', '09:19'], ['Frutigen', '09:25'], ['Kandersteg', '09:41']] },
  ],
  'd4-bus2': [
    { line: 'B 230', pl: '', plTo: 'A', stops: [['Blausee BE', '18:08'], ['Kandergrund, Post', '18:12'], ['Frutigen, Rybrügg', '18:16'], ['Frutigen, Bahnhof', '18:25']] },
    { line: 'RE 1', pl: '1', plTo: '5', stops: [['Frutigen', '18:30'], ['Reichenbach', '18:34'], ['Mülenen', '18:35'], ['Spiez', '18:44']] },
  ],
  'd4-t3': [
    { line: 'RE 9', pl: '2', plTo: '1', stops: [['Spiez', '19:06'], ['Interlaken West', '19:21']] },
  ],
  'd5-t0': [
    { line: 'IC 61', pl: '1', plTo: '5', stops: [['Interlaken West', '07:53'], ['Interlaken Ost', '07:59']] },
  ],
  'd6-t0': [
    { line: 'IC 61', pl: '1', plTo: '5', stops: [['Interlaken West', '07:23'], ['Interlaken Ost', '07:28']] },
  ],
  'd5-t1': [
    { line: 'R 61', pl: '2B', plTo: '2', stops: [['Interlaken Ost', '08:04'], ['Matten', '08:07'], ['Wilderswil', '08:10'], ['Zweilütschinen', '08:18'], ['Lütschental', '08:22'], ['Burglauenen', '08:27'], ['Schwendi', '08:31'], ['Grindelwald Terminal', '08:35'], ['Grindelwald', '08:40']] },
  ],
  'd5-t2': [
    { line: 'WAB 64', pl: '3', plTo: '11', stops: [['Grindelwald', '10:45'], ['Grindelwald Grund', '10:53'], ['Brandegg', '11:00'], ['Alpiglen', '11:05'], ['Kleine Scheidegg', '11:17']] },
  ],
  'd5-t4': [
    { line: 'WAB 63', pl: '2', plTo: '3', stops: [['Wengen', '15:41'], ['Wengwald', '15:43'], ['Lauterbrunnen', '15:55']] },
    { line: 'R 62', pl: '2', plTo: '2A', stops: [['Lauterbrunnen', '16:01'], ['Zweilütschinen', '16:11'], ['Wilderswil', '16:17'], ['Matten', '16:19'], ['Interlaken Ost', '16:24']] },
  ],
  'd6-t1': [
    { line: 'R 62', pl: '2A', plTo: '2', stops: [['Interlaken Ost', '08:04'], ['Matten', '08:07'], ['Wilderswil', '08:10'], ['Zweilütschinen', '08:17'], ['Lauterbrunnen', '08:26']] },
  ],
  'd6-blm': [
    { line: 'กระเช้า', pl: '', plTo: '', stops: [['Lauterbrunnen BLM', '09:51'], ['Grütschalp', '09:55']] },
    { line: 'R 66', pl: '1', plTo: '1', stops: [['Grütschalp', '09:58'], ['Winteregg', '10:03'], ['Mürren BLM', '10:09']] },
  ],
  'd6-t2': [
    { line: 'R 66', pl: '1', plTo: '1', stops: [['Mürren BLM', '13:58'], ['Winteregg', '14:04'], ['Grütschalp', '14:09']] },
    { line: 'กระเช้า', pl: '', plTo: '', stops: [['Grütschalp', '14:13'], ['Lauterbrunnen BLM', '14:17']] },
    { line: 'R 62', pl: '2', plTo: '2A', stops: [['Lauterbrunnen', '14:31'], ['Zweilütschinen', '14:41'], ['Wilderswil', '14:47'], ['Matten', '14:49'], ['Interlaken Ost', '14:54']] },
  ],
  'd6-t3': [
    { line: 'PE 82', pl: '4', plTo: '14', stops: [['Interlaken Ost', '16:04'], ['Brienz', '16:25'], ['Meiringen', '16:41'], ['Brünig-Hasliberg', '16:51'], ['Lungern', '17:04'], ['Kaiserstuhl OW', '17:10'], ['Giswil', '17:21'], ['Sachseln', '17:29'], ['Sarnen', '17:35'], ['Luzern', '17:55']] },
  ],
  'd7-t1': [
    { line: 'IR 32', pl: '2', plTo: '6', stops: [['Luzern', '08:39'], ['Luzern Verkehrshaus', '08:46'], ['Meggen Zentrum', '08:51'], ['Küssnacht am Rigi', '09:00'], ['Arth-Goldau', '09:11']] },
  ],
  'd7-t2': [
    { line: 'Rigi R81', pl: '11/12', plTo: '', stops: [['Arth-Goldau RB', '09:55'], ['Goldau A4', '09:57'], ['Kräbel', '10:03'], ['Fruttli', '10:12'], ['Rigi Klösterli', '10:20'], ['Rigi First', '10:24'], ['Rigi Staffel', '10:29'], ['Rigi Kulm', '10:34']] },
  ],
  'd7-t3': [
    { line: 'Rigi R81', pl: '2', plTo: '11/12', stops: [['Rigi Kulm', '11:48'], ['Rigi Staffel', '11:53'], ['Rigi First', '11:57'], ['Rigi Klösterli', '12:04'], ['Fruttli', '12:12'], ['Kräbel', '12:22'], ['Goldau A4', '12:32'], ['Arth-Goldau RB', '12:35']] },
  ],
  'd7-t4': [
    { line: 'IR 32', pl: '6', plTo: '3', stops: [['Arth-Goldau', '12:49'], ['Küssnacht am Rigi', '13:01'], ['Meggen Zentrum', '13:07'], ['Luzern Verkehrshaus', '13:13'], ['Luzern', '13:21']] },
  ],
  'd7-t5': [
    { line: 'IR 70', pl: '6', plTo: '1', stops: [['Luzern', '14:09'], ['Zug', '14:29'], ['Zürich HB', '15:08'], ['Zürich Oerlikon', '15:15'], ['Zürich Flughafen', '15:21']] },
  ],
  'd2-t4': [{ line: 'GGB', pl: '', plTo: '', stops: [['Gornergrat', '12:19'], ['Riffelberg', '12:34']] }],
  'd2-t5': [{ line: 'GGB', pl: '', plTo: '', stops: [['Riffelberg', '13:22'], ['Zermatt GGB', '13:51']] }],
  'd4-bus1': [{ line: 'B 230', pl: '', plTo: '', stops: [['Kandersteg, Bahnhof', '14:58'], ['Blausee BE', '15:08']] }],
  'd5-t3': [{ line: 'WAB 63', pl: '4', plTo: '2', stops: [['Kleine Scheidegg', '13:14'], ['Wengen', '13:38']] }],
}

/** When days 2 and 3 are swapped, Colmar falls on a Sunday and the trains differ. */
export const RIDES_SWAPPED: Record<string, RideLeg[]> = {
  'd3-t1': [{ line: 'IC 61', pl: '4', plTo: '', stops: [['Bern', '07:33'], ['Basel SBB', '08:29']] }],
  'd3-t2': [{ line: 'TER', pl: '31', plTo: '', stops: [['Basel SBB', '09:21'], ['Colmar', '10:04']] }],
}

/** [departure, arrival, line, platform] */
export type Service = [string, string, string, string]

/** event id → services before and after the planned one on the same day */
export const SERVICES: Record<string, Service[]> = {
  'd1-t1': [['09:46', '10:58', 'IC 8', '4'], ['10:09', '11:28', 'IC 1', '3'], ['10:15', '11:28', 'IR 75 + IC 1', '4'], ['10:46', '11:58', 'IC 81', '4']],
  'd1-t2': [['11:39', '13:19', 'RE 2 + S 50 + B 260', '2F–H'], ['12:04', '13:37', 'IR 15 + RE 3 + B 263 + B 260', '8'], ['12:39', '14:19', 'RE 2 + S 50 + B 260', '2F–H']],
  'd1-t3': [['16:20', '17:56', 'B 260 + B 263 + RE 3 + IR 15', ''], ['16:48', '18:21', 'เดินลงสถานี 10 นาที + S 50 + RE 2', ''], ['17:20', '18:56', 'B 260 + B 263 + RE 3 + IR 15', ''], ['17:48', '19:21', 'เดินลงสถานี 10 นาที + R + RE 2', ''], ['18:20', '19:56', 'B 260 + B 263 + RE 3 + IR 15', '']],
  'd2-t1': [['07:07', '08:04', 'IC 8', '6'], ['07:34', '08:31', 'EC', '8'], ['08:07', '09:04', 'IC 6', '6'], ['09:07', '10:04', 'IC 8', '6']],
  'd2-t2': [['08:09', '09:14', 'R 41', '3'], ['08:36', '09:47', 'R 42', '3'], ['09:09', '10:14', 'R 41', '3'], ['09:36', '10:47', 'R 42', '3']],
  'd2-t3': [['09:12', '09:41', 'GGB', ''], ['09:36', '10:05', 'GGB', ''], ['10:00', '10:29', 'GGB', ''], ['10:24', '10:53', 'GGB', ''], ['10:48', '11:17', 'GGB', ''], ['11:12', '11:45', 'GGB', ''], ['11:36', '12:09', 'GGB', ''], ['12:00', '12:33', 'GGB', '']],
  'd2-t4': [['10:43', '10:58', 'GGB', ''], ['11:07', '11:22', 'GGB', ''], ['11:31', '11:46', 'GGB', ''], ['11:55', '12:10', 'GGB', ''], ['12:19', '12:34', 'GGB', ''], ['12:43', '12:58', 'GGB', ''], ['13:07', '13:22', 'GGB', ''], ['13:31', '13:46', 'GGB', ''], ['13:55', '14:10', 'GGB', '']],
  'd2-t5': [['12:58', '13:27', 'GGB', ''], ['13:22', '13:51', 'GGB', ''], ['13:46', '14:15', 'GGB', ''], ['14:10', '14:39', 'GGB', '']],
  'd2-t6': [['17:33', '19:53', 'R 42 + IC 8', '5'], ['18:03', '20:25', 'R 42 + IC 6', '5'], ['18:33', '20:53', 'R 42 + IC 6', '5'], ['19:03', '21:23', 'R 42 + IC', '5'], ['20:03', '22:25', 'R 42 + IC 6', '5'], ['20:33', '23:58', 'R 42 + IC', '5']],
  'd3-t1': [['07:04', '08:00', 'ICE', '5'], ['07:33', '08:29', 'IC 61', '4'], ['07:36', '08:44', 'IR 16 + IR 27', '12'], ['08:04', '09:00', 'IC 6', '5']],
  'd3-t2': [['08:21', '09:04', 'TER', '31'], ['08:51', '09:34', 'TER', '31'], ['09:21', '10:04', 'TER', '31'], ['10:38', '11:34', 'TER (ต่อรถ)', '35'], ['11:21', '12:05', 'TER', '31']],
  'd3-t3': [['18:23', '20:26', 'TER + IC 6', ''], ['19:23', '21:26', 'TER + IC 6', ''], ['19:53', '21:56', 'TER + IC 61', '']],
  'd4-t1': [['08:04', '08:34', 'IC 81', '8'], ['08:07', '08:37', 'IC 6', '6'], ['08:34', '09:04', 'IC 61', '6'], ['08:39', '09:10', 'RE 1', '9']],
  'd4-t2': [['09:12', '09:41', 'RE 1', '3'], ['10:12', '10:41', 'RE 1', '3'], ['11:12', '11:41', 'RE 1', '3'], ['12:12', '12:41', 'RE 1', '2']],
  'd4-bus1': [['14:58', '15:08', 'B 230', ''], ['15:58', '16:08', 'B 230', ''], ['16:58', '17:08', 'B 230', ''], ['17:58', '18:08', 'B 230', '']],
  'd4-bus2': [['17:08', '17:44', 'B 230 + RE 1', ''], ['18:08', '18:44', 'B 230 + RE 1', ''], ['19:08', '19:44', 'B 230 + RE 1', ''], ['20:08', '20:44', 'B 230 + RE 1', ''], ['21:08', '21:44', 'B 230 + RE 1', '']],
  'd4-t3': [['19:06', '19:21', 'RE 9', '2'], ['19:35', '19:53', 'IC 61', '1'], ['20:05', '20:22', 'IC 61', '1']],
  'd5-t0': [['07:23', '07:28', 'IC 61', '1'], ['07:53', '07:59', 'IC 61', '1'], ['08:22', '08:26', 'RE 9', '1']],
  'd5-t1': [['07:34', '08:10', 'R 61', '2B'], ['08:04', '08:40', 'R 61', '2B'], ['08:34', '09:10', 'R 61', '2B'], ['09:04', '09:40', 'R 61', '2B']],
  'd5-t2': [['10:15', '10:47', 'WAB 64', '3'], ['10:45', '11:17', 'WAB 64', '3'], ['11:15', '11:47', 'WAB 64', '3'], ['11:45', '12:17', 'WAB 64', '3'], ['12:15', '12:47', 'WAB 64', '3']],
  'd5-t3': [['12:44', '13:08', 'WAB 63', '4'], ['13:14', '13:38', 'WAB 63', '4'], ['13:44', '14:08', 'WAB 63', '4'], ['14:14', '14:38', 'WAB 63', '4'], ['14:44', '15:08', 'WAB 63', '4']],
  'd5-t4': [['15:11', '15:54', 'WAB 63 + R 62', '2'], ['15:41', '16:24', 'WAB 63 + R 62', '2'], ['16:11', '16:54', 'WAB 63 + R 62', '2'], ['16:41', '17:24', 'WAB 63 + R 62', '2'], ['17:11', '17:54', 'WAB 63 + R 62', '2']],
  'd6-t0': [['07:23', '07:28', 'IC 61', '1'], ['07:27', '07:46', 'B 103', 'D'], ['07:53', '07:59', 'IC 61', '1']],
  'd6-t1': [['08:04', '08:26', 'R 62', '2A'], ['08:34', '08:56', 'R 62', '2A'], ['09:04', '09:26', 'R 62', '2A'], ['09:34', '09:56', 'R 62', '2A']],
  'd6-blm': [['09:36', '09:54', 'กระเช้า + R 66', ''], ['09:51', '10:09', 'กระเช้า + R 66', ''], ['10:06', '10:24', 'กระเช้า + R 66', ''], ['10:21', '10:39', 'กระเช้า + R 66', ''], ['10:36', '10:54', 'กระเช้า + R 66', '']],
  'd6-t2': [['13:28', '14:24', 'R 66 + กระเช้า + R 62', '1'], ['13:58', '14:54', 'R 66 + กระเช้า + R 62', '1'], ['14:28', '15:24', 'R 66 + กระเช้า + R 62', '1'], ['14:58', '15:54', 'R 66 + กระเช้า + R 62', '1']],
  'd6-t3': [['15:04', '16:55', 'PE 82', '4'], ['16:04', '17:55', 'PE 82', '4'], ['17:04', '18:55', 'PE 82', '4'], ['18:04', '19:55', 'PE 82', '4'], ['19:04', '20:55', 'PE 82', '4']],
  'd7-t1': [['08:18', '08:45', 'IC 21', '7'], ['08:39', '09:11', 'IR 32', '2'], ['09:06', '09:38', 'S 3', '11'], ['09:18', '09:45', 'IR 26', '7'], ['09:39', '10:11', 'IR 32', '3']],
  'd7-t2': [['09:55', '10:34', 'Rigi R81', '11/12'], ['10:55', '11:34', 'Rigi R81', '11/12'], ['11:55', '12:34', 'Rigi R81', '11/12']],
  'd7-t3': [['11:48', '12:35', 'Rigi R81', '2'], ['12:48', '13:35', 'Rigi R81', '2'], ['13:48', '14:35', 'Rigi R81', '2'], ['14:48', '15:35', 'Rigi R81', '2']],
  'd7-t4': [['12:49', '13:21', 'IR 32', '6'], ['13:15', '13:41', 'EC', '5'], ['13:20', '13:53', 'S 3', '8'], ['13:49', '14:21', 'IR 32', '6'], ['14:15', '14:41', 'IR 26', '5']],
  'd7-t5': [['13:35', '14:44', 'IR 75', '5'], ['14:09', '15:21', 'IR 70', '6'], ['14:35', '15:44', 'IR 75', '5'], ['15:09', '16:21', 'IR 70', '7']],
}

export const SERVICES_SWAPPED: Record<string, Service[]> = {
  'd3-t1': [['07:04', '08:00', 'ICE', '5'], ['07:33', '08:29', 'IC 61', '4'], ['07:36', '08:44', 'IR 16 + IR 27', '12']],
  'd3-t2': [['08:21', '09:04', 'TER', '31'], ['09:21', '10:04', 'TER', '31'], ['09:49', '11:04', 'รถราง 3 + TER', ''], ['10:38', '12:02', 'TER (ต่อรถ)', '33'], ['12:21', '13:04', 'TER', '31']],
  'd3-t3': [['18:23', '20:26', 'TER + IC 6', ''], ['19:23', '21:26', 'TER + IC 6', ''], ['19:53', '21:56', 'TER + IC 61', ''], ['20:23', '22:26', 'TER + IC 6', '']],
}
