// Approximate latitude and longitude of sample waypoints, not GPS tracks.
const baltoro = [
  ['Skardu',35.30,75.63], ['Shigar',35.42,75.74], ['Askole',35.682,75.818],
  ['Paiju',35.677,76.126], ['Urdukas',35.728,76.285], ['Goro II',35.74,76.40],
  ['Concordia',35.742,76.512]
]
const k2 = ['K2 Base Camp',35.835,76.515]
export const routes = {
  'k2-base-camp':[...baltoro,k2],
  'gondogoro-la':[...baltoro,k2,baltoro[6],['Ali Camp',35.665,76.512],['Gondogoro La',35.653,76.476],['Hushe',35.45,76.358]],
  'broad-peak':[...baltoro,['Broad Peak Base Camp',35.79,76.52]],
  'fairy-meadows':[['Raikot Bridge',35.493,74.592],['Tato',35.431,74.596],['Fairy Meadows',35.387,74.579],['Beyal Camp',35.353,74.577],['Glacier viewpoint',35.337,74.58]],
  'hunza-rakaposhi':[['Gilgit',35.92,74.31],['Rakaposhi viewpoint',36.239,74.488],['Karimabad',36.32,74.67],['Altit & Baltit',36.325,74.68],['Attabad Lake',36.346,74.849],['Hussaini',36.424,74.882],['Passu',36.466,74.894]],
  'skardu-deosai':[baltoro[0],['Katpana',35.319,75.58],baltoro[1],['Satpara Lake',35.23,75.64],['Deosai plains',35.013,75.435],['Sheosar Lake',34.991,75.237],baltoro[0]]
}
export const regionPins = [
 ['Hunza',36.325,74.68,'hunza-rakaposhi'],
 ['K2 Base Camp',35.835,76.515,'k2-base-camp'],
 ['Fairy Meadows',35.387,74.579,'fairy-meadows'],
 ['Skardu',35.30,75.63,'skardu-deosai'],
 ['Gondogoro La',35.653,76.476,'gondogoro-la'],
 ['Deosai',35.013,75.435,'skardu-deosai']
]
