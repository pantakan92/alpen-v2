/**
 * Real timetable for every leg of the trip, checked against the Swiss timetable (transport.opendata.ch) on 22 Dec 2026; days 1 and 6 again on 26 Dec.
 * It is shipped with the app so that intermediate stops, platforms and the next services are available with no signal.
 * Platforms can still change on the day: the station board always wins.
 */
export const TIMETABLE_CHECKED = '26 ธ.ค. 2026'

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
  'd1-tb': [
    { line: 'IC 81', pl: '4', plTo: '7', stops: [['Zürich Flughafen', '08:46'], ['Zürich HB', '09:02'], ['Bern', '09:58']] },
  ],
  'd1-ti': [
    { line: 'IC 61', pl: '7', plTo: '5', stops: [['Bern', '10:34'], ['Thun', '10:54'], ['Spiez', '11:05'], ['Interlaken West', '11:23'], ['Interlaken Ost', '11:28']] },
  ],
  'd1-tl': [
    { line: 'R 62', pl: '2A', plTo: '2', stops: [['Interlaken Ost', '11:34'], ['Matten', '11:37'], ['Wilderswil', '11:40'], ['Zweilütschinen', '11:47'], ['Lauterbrunnen', '11:56']] },
  ],
  'd1-blm': [
    { line: 'กระเช้า', pl: '', plTo: '', stops: [['Lauterbrunnen BLM', '12:06'], ['Grütschalp', '12:10']] },
    { line: 'R 66', pl: '1', plTo: '1', stops: [['Grütschalp', '12:13'], ['Winteregg', '12:18'], ['Mürren BLM', '12:24']] },
  ],
  'd1-down': [
    { line: 'R 66', pl: '1', plTo: '1', stops: [['Mürren BLM', '14:58'], ['Winteregg', '15:04'], ['Grütschalp', '15:09']] },
    { line: 'กระเช้า', pl: '', plTo: '', stops: [['Grütschalp', '15:13'], ['Lauterbrunnen BLM', '15:17']] },
  ],
  'd1-home': [
    { line: 'R 62', pl: '2', plTo: '2A', stops: [['Lauterbrunnen', '16:31'], ['Zweilütschinen', '16:41'], ['Wilderswil', '16:47'], ['Matten', '16:49'], ['Interlaken Ost', '16:54']] },
    { line: 'ICE', pl: '5', plTo: '5', stops: [['Interlaken Ost', '16:59'], ['Interlaken West', '17:04'], ['Spiez', '17:23'], ['Thun', '17:34'], ['Bern', '17:56']] },
  ],
  'd2-t1': [
    { line: 'IC 8', pl: '6', plTo: '7', stops: [['Bern', '07:07'], ['Thun', '07:27'], ['Spiez', '07:38'], ['Visp', '08:04']] },
  ],
  'd2-t2': [
    { line: 'R 41', pl: '3', plTo: '5', stops: [['Visp', '08:09'], ['Stalden-Saas', '08:19'], ['Kalpetran', '08:26'], ['St. Niklaus', '08:36'], ['Herbriggen', '08:46'], ['Randa', '08:55'], ['Täsch', '08:59'], ['Zermatt', '09:14']] },
  ],
  'd2-t3': [
    { line: 'GGB', pl: '', plTo: '', stops: [['Zermatt GGB', '10:00'], ['Gornergrat', '10:29']] },
  ],
  'd2-t6': [
    { line: 'R 42', pl: '5', plTo: '3', stops: [['Zermatt', '18:03'], ['Täsch', '18:18'], ['Randa', '18:25'], ['Herbriggen', '18:33'], ['St. Niklaus', '18:45'], ['Kalpetran', '18:56'], ['Stalden-Saas', '19:05'], ['Visp', '19:17']] },
    { line: 'IC 6', pl: '4', plTo: '4', stops: [['Visp', '19:27'], ['Spiez', '19:53']] },
    { line: 'IC 61', pl: '1', plTo: '1', stops: [['Spiez', '20:05'], ['Interlaken West', '20:22']] },
  ],
  'd3-t1': [
    { line: 'ICE', pl: '5', plTo: '10', stops: [['Bern', '07:04'], ['Olten', '07:33'], ['Liestal', '07:49'], ['Basel SBB', '08:00']] },
  ],
  'd3-t2': [
    { line: 'TER', pl: '31', plTo: '', stops: [['Basel SBB', '08:51'], ['Saint-Louis', '09:00'], ['Mulhouse', '09:15'], ['Colmar', '09:34']] },
  ],
  'd3-t3': [
    { line: 'TER', pl: '', plTo: '31', stops: [['Colmar', '18:23'], ['Mulhouse', '18:46'], ['Saint-Louis', '19:01'], ['Basel SBB', '19:08']] },
    { line: 'IC 6', pl: '7', plTo: '7', stops: [['Basel SBB', '19:30'], ['Olten', '19:58'], ['Bern', '20:26']] },
  ],
  'd4-t0': [
    { line: 'IC 61', pl: '6', plTo: '1', stops: [['Bern', '08:34'], ['Thun', '08:54'], ['Spiez', '09:04']] },
  ],
  'd4-t1': [
    { line: 'RE 1', pl: '3', plTo: '1', stops: [['Spiez', '10:12'], ['Mülenen', '10:17'], ['Reichenbach', '10:19'], ['Frutigen', '10:25'], ['Kandersteg', '10:41']] },
  ],
  'd4-home': [
    { line: 'RE 1', pl: '2', plTo: '9', stops: [['Kandersteg', '14:14'], ['Frutigen', '14:30'], ['Reichenbach', '14:34'], ['Mülenen', '14:35'], ['Spiez', '14:50'], ['Thun', '14:59'], ['Münsingen', '15:08'], ['Bern', '15:22']] },
  ],
  'd5-t0': [
    { line: 'IC 81', pl: '1', plTo: '5', stops: [['Interlaken West', '08:53'], ['Interlaken Ost', '08:59']] },
  ],
  'd5-t1': [
    { line: 'R 61', pl: '2B', plTo: '2', stops: [['Interlaken Ost', '09:04'], ['Matten', '09:07'], ['Wilderswil', '09:10'], ['Zweilütschinen', '09:18'], ['Lütschental', '09:22'], ['Burglauenen', '09:27'], ['Schwendi', '09:31'], ['Grindelwald Terminal', '09:35'], ['Grindelwald', '09:40']] },
  ],
  'd5-t2': [
    { line: 'WAB 64', pl: '3', plTo: '11', stops: [['Grindelwald', '11:15'], ['Grindelwald Grund', '11:23'], ['Brandegg', '11:30'], ['Alpiglen', '11:35'], ['Kleine Scheidegg', '11:47']] },
  ],
  'd5-t4': [
    { line: 'WAB 63', pl: '2', plTo: '3', stops: [['Wengen', '15:11'], ['Wengwald', '15:13'], ['Lauterbrunnen', '15:25']] },
    { line: 'R 62', pl: '2', plTo: '2A', stops: [['Lauterbrunnen', '15:31'], ['Zweilütschinen', '15:41'], ['Wilderswil', '15:47'], ['Matten', '15:49'], ['Interlaken Ost', '15:54']] },
  ],
  'd6-b1': [
    { line: 'B 103', pl: 'D', plTo: '', stops: [['Interlaken West', '08:57'], ['Iseltwald, Dorfplatz', '09:21']] },
  ],
  'd6-b2': [
    { line: 'B 103', pl: '', plTo: 'B', stops: [['Iseltwald, Dorfplatz', '10:50'], ['Interlaken Ost', '11:04']] },
  ],
  'd6-t1': [
    { line: 'R 62', pl: '2A', plTo: '2', stops: [['Interlaken Ost', '11:34'], ['Matten', '11:37'], ['Wilderswil', '11:40'], ['Zweilütschinen', '11:47'], ['Lauterbrunnen', '11:56']] },
  ],
  'd6-bus': [
    { line: 'B 142', pl: '', plTo: '', stops: [['Lauterbrunnen, Bahnhof', '12:05'], ['Isenfluh, Dorf', '12:17']] },
  ],
  'd6-t3': [
    { line: 'B 142', pl: '', plTo: '', stops: [['Isenfluh, Dorf', '15:13'], ['Lauterbrunnen, Bahnhof', '15:25']] },
    { line: 'R 62', pl: '2', plTo: '2', stops: [['Lauterbrunnen', '15:31'], ['Zweilütschinen', '15:41'], ['Wilderswil', '15:46']] },
    { line: 'B 105', pl: 'A', plTo: 'E', stops: [['Wilderswil', '15:51'], ['Interlaken West', '16:01']] },
  ],
  'd7-w0': [
    { line: 'IC 61', pl: '1', plTo: '', stops: [['Interlaken West', '09:23'], ['Interlaken Ost', '09:28']] },
  ],
  'd7-lie': [
    { line: 'Luzern–Interlaken Express', pl: '4', plTo: '13', stops: [['Interlaken Ost', '10:04'], ['Brienz', '10:21'], ['Meiringen', '10:35'], ['Brünig-Hasliberg', '10:50'], ['Lungern', '11:03'], ['Kaiserstuhl OW', '11:09'], ['Giswil', '11:18'], ['Sachseln', '11:28'], ['Sarnen', '11:32'], ['Luzern', '11:55']] },
  ],
  'd7-zh': [
    { line: 'IR 70', pl: '6', plTo: '11', stops: [['Luzern', '14:09'], ['Zug', '14:28'], ['Zürich HB', '14:51']] },
  ],
  'd7-tram': [
    { line: 'Tram 4', pl: '', plTo: '', stops: [['Zürich, Helmhaus', '15:46'], ['Zürich, Central', '15:49']] },
  ],
  'd7-air': [
    { line: 'S 2', pl: '34', plTo: '3', stops: [['Zürich HB', '16:14'], ['Zürich Oerlikon', '16:18'], ['Zürich Flughafen', '16:24']] },
  ],
  'd2-t4': [{ line: 'GGB', pl: '', plTo: '', stops: [['Gornergrat', '12:43'], ['Riffelberg', '12:58']] }],
  'd2-t5': [{ line: 'GGB', pl: '', plTo: '', stops: [['Riffelberg', '13:46'], ['Zermatt GGB', '14:15']] }],
  'd5-t3': [{ line: 'WAB 63', pl: '4', plTo: '2', stops: [['Kleine Scheidegg', '13:14'], ['Wengen', '13:38']] }],
}

/** When days 2 and 3 are swapped, Colmar falls on a Sunday and the trains differ. */
export const RIDES_SWAPPED: Record<string, RideLeg[]> = {
  'd3-t1': [{ line: 'IC 6', pl: '5', plTo: '10', stops: [['Bern', '08:04'], ['Basel SBB', '09:00']] }],
  'd3-t2': [{ line: 'TER', pl: '31', plTo: '', stops: [['Basel SBB', '09:21'], ['Colmar', '10:04']] }],
}

/** [departure, arrival, line, platform] */
export type Service = [string, string, string, string]

/** event id → services before and after the planned one on the same day */
export const SERVICES: Record<string, Service[]> = {
  'd1-tb': [['08:46', '09:58', 'IC 81', '4'], ['08:49', '10:24', 'IC 5 + IR', '3'], ['09:09', '10:28', 'IC 1', '']],
  'd1-ti': [['10:04', '10:59', 'IC 81', '7'], ['10:34', '11:28', 'IC 61', '7'], ['11:04', '11:59', 'IC 61', '7'], ['11:07', '12:26', 'IC 8 + RE 9', '6'], ['12:04', '12:59', 'IC 81', '7'], ['12:34', '13:28', 'IC 61', '7']],
  'd1-tl': [['11:04', '11:26', 'R 62', '2A'], ['11:34', '11:56', 'R 62', '2A'], ['12:04', '12:26', 'R 62', '2A'], ['12:34', '12:56', 'R 62', '2A'], ['13:04', '13:26', 'R 62', '2A'], ['13:34', '13:56', 'R 62', '2A']],
  'd1-blm': [['11:51', '12:09', 'กระเช้า + R 66', ''], ['12:06', '12:24', 'กระเช้า + R 66', ''], ['12:21', '12:39', 'กระเช้า + R 66', ''], ['12:36', '12:54', 'กระเช้า + R 66', ''], ['12:51', '13:09', 'กระเช้า + R 66', ''], ['13:06', '13:24', 'กระเช้า + R 66', ''], ['13:21', '13:39', 'กระเช้า + R 66', ''], ['13:36', '13:54', 'กระเช้า + R 66', '']],
  'd1-down': [['14:28', '14:47', 'R 66 + กระเช้า', ''], ['14:43', '15:02', 'R 66 + กระเช้า', ''], ['14:58', '15:17', 'R 66 + กระเช้า', ''], ['15:13', '15:32', 'R 66 + กระเช้า', ''], ['15:28', '15:47', 'R 66 + กระเช้า', '']],
  'd1-home': [['16:01', '17:25', 'R 62 + IC 61', '2'], ['16:31', '17:56', 'R 62 + ICE', '2'], ['17:01', '18:25', 'R 62 + RE 9 + IC', '2'], ['17:31', '18:56', 'R 62 + IC 81', '2'], ['18:01', '19:25', 'R 62 + IC 61', '2'], ['18:31', '19:56', 'R 62 + IC', '2']],
  'd2-t1': [['07:07', '08:04', 'IC 8', '6'], ['07:34', '08:31', 'EC', '8'], ['08:07', '09:04', 'IC 6', '6'], ['09:07', '10:04', 'IC 8', '6']],
  'd2-t2': [['08:09', '09:14', 'R 41', '3'], ['08:36', '09:47', 'R 42', '3'], ['09:09', '10:14', 'R 41', '3'], ['09:36', '10:47', 'R 42', '3']],
  'd2-t3': [['09:12', '09:41', 'GGB', ''], ['09:36', '10:05', 'GGB', ''], ['10:00', '10:29', 'GGB', ''], ['10:24', '10:53', 'GGB', ''], ['10:48', '11:17', 'GGB', ''], ['11:12', '11:45', 'GGB', ''], ['11:36', '12:09', 'GGB', ''], ['12:00', '12:33', 'GGB', '']],
  'd2-t4': [['10:43', '10:58', 'GGB', ''], ['11:07', '11:22', 'GGB', ''], ['11:31', '11:46', 'GGB', ''], ['11:55', '12:10', 'GGB', ''], ['12:19', '12:34', 'GGB', ''], ['12:43', '12:58', 'GGB', ''], ['13:07', '13:22', 'GGB', ''], ['13:31', '13:46', 'GGB', ''], ['13:55', '14:10', 'GGB', '']],
  'd2-t5': [['12:58', '13:27', 'GGB', ''], ['13:22', '13:51', 'GGB', ''], ['13:46', '14:15', 'GGB', ''], ['14:10', '14:39', 'GGB', '']],
  'd2-t6': [['16:33', '18:53', 'R + IC 6 + IC 81', '5'], ['17:33', '19:53', 'R + IC 8 + IC 61', '5'], ['18:03', '20:22', 'R 42 + IC 6 + IC 61', '5'], ['18:33', '20:53', 'R + IC 6 + IC 81', '5'], ['19:03', '21:25', 'R + EC + RE 9', '5'], ['20:03', '22:32', 'R + IC 6 + บัส 60', '5']],
  'd3-t1': [['07:04', '08:00', 'ICE', '5'], ['07:33', '08:29', 'IC 61', '4'], ['07:36', '08:44', 'IR 16 + IR 27', '12'], ['08:04', '09:00', 'IC 6', '5']],
  'd3-t2': [['08:21', '09:04', 'TER', '31'], ['08:51', '09:34', 'TER', '31'], ['09:21', '10:04', 'TER', '31'], ['10:38', '11:34', 'TER (ต่อรถ)', '35'], ['11:21', '12:05', 'TER', '31']],
  'd3-t3': [['18:23', '20:26', 'TER + IC 6', ''], ['19:23', '21:26', 'TER + IC 6', ''], ['19:53', '21:56', 'TER + IC 61', '']],
  'd4-t0': [['08:04', '08:34', 'IC 81', '8'], ['08:07', '08:37', 'IC 6', '6'], ['08:34', '09:04', 'IC 61', '6'], ['08:39', '09:10', 'RE 1', '9'], ['09:04', '09:34', 'ICE', '7']],
  'd4-t1': [['09:12', '09:41', 'RE 1', '3'], ['10:12', '10:41', 'RE 1', '3'], ['11:12', '11:41', 'RE 1', '3'], ['12:12', '12:41', 'RE 1', '2']],
  'd4-home': [['13:14', '14:22', 'RE 1', '2'], ['14:14', '15:22', 'RE 1', '2'], ['15:14', '16:22', 'RE 1', '2'], ['16:14', '17:22', 'RE 1', '2']],
  'd5-t0': [['08:22', '08:26', 'RE 9', '1'], ['08:53', '08:59', 'IC 81', '1'], ['09:23', '09:28', 'IC 61', '1'], ['09:53', '09:59', 'ICE', '1']],
  'd5-t1': [['08:34', '09:10', 'R 61', '2B'], ['09:04', '09:40', 'R 61', '2B'], ['09:34', '10:10', 'R 61', '2B'], ['10:04', '10:40', 'R 61', '2B']],
  'd5-t2': [['10:15', '10:47', 'WAB 64', '3'], ['10:45', '11:17', 'WAB 64', '3'], ['11:15', '11:47', 'WAB 64', '3'], ['11:45', '12:17', 'WAB 64', '3'], ['12:15', '12:47', 'WAB 64', '3']],
  'd5-t3': [['12:14', '12:38', 'WAB 63', '4'], ['12:44', '13:08', 'WAB 63', '4'], ['13:14', '13:38', 'WAB 63', '4'], ['13:44', '14:08', 'WAB 63', '4'], ['14:14', '14:38', 'WAB 63', '4']],
  'd5-t4': [['14:11', '14:54', 'WAB 63 + R 62', '2'], ['14:41', '15:24', 'WAB 63 + R 62', '2'], ['15:11', '15:54', 'WAB 63 + R 62', '2'], ['15:41', '16:24', 'WAB 63 + R 62', '2'], ['16:11', '16:54', 'WAB 63 + R 62', '2']],
  'd6-b1': [['08:57', '09:21', 'B 103', 'D'], ['09:27', '09:51', 'B 103', 'D'], ['09:57', '10:26', 'B 103', 'D'], ['10:27', '10:50', 'B 103 ต่อคันที่ Ost', 'D']],
  'd6-b2': [['10:29', '10:47', 'B 103', ''], ['10:50', '11:04', 'B 103', ''], ['11:25', '11:47', 'B 103', ''], ['11:50', '12:04', 'B 103', ''], ['12:29', '12:47', 'B 103', ''], ['12:57', '13:12', 'B 103', ''], ['13:25', '13:47', 'B 103', ''], ['14:29', '14:47', 'B 103', '']],
  'd6-t1': [['11:34', '11:56', 'R 62', '2A'], ['12:34', '12:56', 'R 62', '2A'], ['13:04', '13:26', 'R 62', '2A'], ['13:34', '13:56', 'R 62', '2A'], ['14:04', '14:26', 'R 62', '2A']],
  'd6-bus': [['10:35', '10:47', 'B 142', ''], ['12:05', '12:17', 'B 142', ''], ['13:35', '13:47', 'B 142', ''], ['15:35', '15:47', 'B 142', '']],
  'd6-t3': [['15:13', '16:01', 'B 142 + R 62 + B 105', ''], ['16:13', '17:01', 'B 142 + R 62 + B 105', ''], ['17:13', '18:01', 'B 142 + R 62 + B 105', '']],
  'd7-w0': [['08:22', '08:26', 'RE 9', '1'], ['08:44', '08:48', 'RE 8', '2'], ['08:53', '08:59', 'IC 81', '1'], ['09:23', '09:28', 'IC 61', '1'], ['09:27', '09:46', 'B 103', 'D'], ['09:53', '09:59', 'ICE', '1']],
  'd7-lie': [['08:04', '09:55', 'Luzern–Interlaken Express', '4'], ['09:04', '10:55', 'Luzern–Interlaken Express', '4'], ['10:04', '11:55', 'Luzern–Interlaken Express', '4'], ['11:04', '12:55', 'Luzern–Interlaken Express', '4'], ['12:04', '13:55', 'Luzern–Interlaken Express', '4']],
  'd7-zh': [['13:09', '13:51', 'IR 70', '6'], ['13:35', '14:25', 'IR 75', '5'], ['14:09', '14:51', 'IR 70', '6'], ['14:35', '15:25', 'IR 75', '5']],
  'd7-tram': [['15:36', '15:39', 'Tram 4', ''], ['15:40', '15:43', 'Tram 15', ''], ['15:46', '15:49', 'Tram 4', ''], ['15:50', '15:53', 'Tram 15', '']],
  'd7-air': [['15:34', '15:44', 'IR 75', '10'], ['15:44', '15:54', 'รถไปสนามบิน', '33'], ['16:02', '16:11', 'IC 5', '33'], ['16:04', '16:14', 'IC 81', '34'], ['16:14', '16:24', 'S 2', '34'], ['16:16', '16:29', 'S 16', '41/42'], ['16:32', '16:41', 'IC 5', '34'], ['16:34', '16:44', 'IR 75', '9'], ['17:02', '17:11', 'IC 5', '33'], ['17:14', '17:24', 'S 2', '34']],
}

export const SERVICES_SWAPPED: Record<string, Service[]> = {
  'd3-t1': [['07:04', '08:00', 'ICE', '5'], ['07:33', '08:29', 'IC 61', '4'], ['07:36', '08:44', 'IR 16 + IR 27', '12'], ['08:04', '09:00', 'IC 6', '5'], ['08:33', '09:29', 'IC 6', '4']],
  'd3-t2': [['08:21', '09:04', 'TER', '31'], ['09:21', '10:04', 'TER', '31'], ['09:49', '11:04', 'รถราง 3 + TER', ''], ['10:38', '12:02', 'TER (ต่อรถ)', '33'], ['12:21', '13:04', 'TER', '31']],
  'd3-t3': [['17:23', '19:26', 'TER + IC 6', ''], ['18:23', '20:26', 'TER + IC 6', ''], ['19:23', '21:26', 'TER + IC 6', ''], ['19:53', '21:56', 'TER + IC 61', ''], ['20:23', '22:26', 'TER + IC 6', '']],
}
