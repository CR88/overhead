// Plain names and shapes for the aircraft. Anything not listed falls back to the feed's own name.
const T = (shape, o) => Object.entries(o).map(([code, name]) => [code, { shape, name }])
export const TYPES = new Map([
  ...T('airliner', {
    A19N: 'Airbus A319neo', A20N: 'Airbus A320neo', A21N: 'Airbus A321neo', A318: 'Airbus A318', A319: 'Airbus A319', A320: 'Airbus A320', A321: 'Airbus A321',
    A332: 'Airbus A330-200', A333: 'Airbus A330-300', A338: 'Airbus A330-800', A339: 'Airbus A330-900', A343: 'Airbus A340-300', A346: 'Airbus A340-600', A359: 'Airbus A350-900', A35K: 'Airbus A350-1000', A388: 'Airbus A380',
    B734: 'Boeing 737-400', B737: 'Boeing 737-700', B738: 'Boeing 737-800', B739: 'Boeing 737-900', B38M: 'Boeing 737 MAX 8', B39M: 'Boeing 737 MAX 9', B744: 'Boeing 747-400', B748: 'Boeing 747-8', B752: 'Boeing 757-200', B763: 'Boeing 767-300', B764: 'Boeing 767-400', B772: 'Boeing 777-200', B77L: 'Boeing 777F', B77W: 'Boeing 777-300', B788: 'Boeing 787-8', B789: 'Boeing 787-9', B78X: 'Boeing 787-10',
    BCS1: 'Airbus A220-100', BCS3: 'Airbus A220-300', E170: 'Embraer 170', E75L: 'Embraer 175', E190: 'Embraer 190', E195: 'Embraer 195', E290: 'Embraer E190-E2', E295: 'Embraer E195-E2', E145: 'Embraer 145',
    MD11: 'McDonnell MD-11', P8: 'Boeing P-8 Poseidon', R135: 'Boeing RC-135', K35R: 'Boeing KC-135',
  }),
  ...T('prop', {
    AT43: 'ATR 42', AT45: 'ATR 42', AT46: 'ATR 42', AT72: 'ATR 72', AT75: 'ATR 72', AT76: 'ATR 72', DH8D: 'Dash 8 Q400', SF34: 'Saab 340', JS41: 'Jetstream 41', D228: 'Dornier 228', DHC6: 'DHC-6 Twin Otter', BN2P: 'BN-2 Islander',
    A400: 'Airbus A400M Atlas', C130: 'C-130 Hercules', C30J: 'C-130J Hercules', C17: 'C-17 Globemaster', C295: 'Airbus C295', CN35: 'CASA CN-235', C160: 'Transall C-160', V22: 'V-22 Osprey',
  }),
  ...T('jet', { HAWK: 'BAE Hawk', EUFI: 'Typhoon', F35: 'F-35 Lightning', F15: 'F-15 Eagle', F16: 'F-16 Falcon', F18S: 'F/A-18 Super Hornet', TOR: 'Tornado', RFAL: 'Rafale', L39: 'L-39 Albatros', HUNT: 'Hawker Hunter' }),
  ...T('heli', {
    H47: 'Chinook', EH10: 'Merlin', LYNX: 'Wildcat', AS32: 'Super Puma', AS3B: 'Super Puma', EC35: 'Airbus H135', EC45: 'Airbus H145', EC20: 'Airbus H120', EC30: 'Airbus H130', EC55: 'Airbus H155', EC75: 'Airbus H175', AS50: 'AS350 Squirrel', AS55: 'AS355 Squirrel', AS65: 'Dauphin', A109: 'Leonardo A109', A119: 'Leonardo A119', A139: 'Leonardo AW139', A169: 'Leonardo AW169', A189: 'Leonardo AW189',
    S92: 'Sikorsky S-92', S76: 'Sikorsky S-76', H60: 'Black Hawk', H64: 'Apache', NH90: 'NH90', R22: 'Robinson R22', R44: 'Robinson R44', R66: 'Robinson R66', B06: 'Bell JetRanger', B407: 'Bell 407', B429: 'Bell 429', B505: 'Bell 505', G2CA: 'Guimbal Cabri', EXPL: 'MD Explorer', GAZL: 'Gazelle', H500: 'MD 500', PUMA: 'Puma',
  }),
  ...T('bizjet', {
    C25A: 'Citation CJ2', C25B: 'Citation CJ3', C25C: 'Citation CJ4', C25M: 'Citation M2', C510: 'Citation Mustang', C525: 'CitationJet', C550: 'Citation II', C560: 'Citation V', C56X: 'Citation XLS', C680: 'Citation Sovereign', C68A: 'Citation Latitude', C700: 'Citation Longitude', C750: 'Citation X',
    E35L: 'Embraer Legacy', E50P: 'Embraer Phenom 100', E55P: 'Embraer Phenom 300', E545: 'Embraer Praetor 500', E550: 'Embraer Praetor 600', GLF4: 'Gulfstream IV', GLF5: 'Gulfstream V', GLF6: 'Gulfstream G650', GA5C: 'Gulfstream G500', GA6C: 'Gulfstream G600', G280: 'Gulfstream G280', GLEX: 'Bombardier Global', GL5T: 'Global 5000', GL7T: 'Global 7500', CL30: 'Challenger 300', CL35: 'Challenger 350', CL60: 'Challenger 600',
    F2TH: 'Falcon 2000', F900: 'Falcon 900', FA6X: 'Falcon 6X', FA7X: 'Falcon 7X', FA8X: 'Falcon 8X', FA50: 'Falcon 50', FA20: 'Falcon 20', H25B: 'Hawker 800', LJ35: 'Learjet 35', LJ45: 'Learjet 45', LJ60: 'Learjet 60', PC24: 'Pilatus PC-24', HDJT: 'HondaJet', BE40: 'Beechjet 400', PRM1: 'Beech Premier',
  }),
  ...T('high', { C150: 'Cessna 150', C152: 'Cessna 152', C172: 'Cessna 172', C72R: 'Cessna 172RG', C177: 'Cessna Cardinal', C182: 'Cessna 182', C206: 'Cessna 206', C208: 'Cessna Caravan', C210: 'Cessna 210', C42: 'Ikarus C42', PA18: 'Piper Super Cub', P06T: 'Tecnam P2006T', JAB4: 'Jabiru' }),
  ...T('light', {
    C310: 'Cessna 310', P28A: 'Piper PA-28', P28B: 'Piper PA-28', P28R: 'Piper Arrow', P28T: 'Piper Arrow', P32R: 'Piper Saratoga', PA24: 'Piper Comanche', PA32: 'Piper Cherokee Six', PA34: 'Piper Seneca', PA38: 'Piper Tomahawk', PA44: 'Piper Seminole', PA46: 'Piper Malibu', P46T: 'Piper Meridian',
    BE33: 'Beech Bonanza', BE35: 'Beech Bonanza', BE36: 'Beech Bonanza', BE58: 'Beech Baron', BE76: 'Beech Duchess', BE9L: 'Beech King Air 90', BE20: 'Beech King Air 200', B350: 'Beech King Air 350', PC12: 'Pilatus PC-12', TBM7: 'Daher TBM 700', TBM8: 'Daher TBM 850', TBM9: 'Daher TBM 900', DA40: 'Diamond DA40', DA42: 'Diamond DA42', DA62: 'Diamond DA62', DV20: 'Diamond Katana',
    SR20: 'Cirrus SR20', SR22: 'Cirrus SR22', S22T: 'Cirrus SR22T', G115: 'Grob Tutor', G120: 'Grob Prefect', TEX2: 'Texan T-6', TUCA: 'Tucano', AA5: 'Grumman AA-5', DR40: 'Robin DR400', R200: 'Robin R2000', RV4: 'Vans RV-4', RV6: 'Vans RV-6', RV7: 'Vans RV-7', RV8: 'Vans RV-8', RV9: 'Vans RV-9', RV10: 'Vans RV-10', RV12: 'Vans RV-12', EV97: 'EV-97 Eurostar', BDOG: 'Scottish Bulldog', DHC1: 'Chipmunk', SPIT: 'Spitfire', TB10: 'Socata Tobago', TB20: 'Socata Trinidad', TOBA: 'Socata Tobago', TRIN: 'Socata Trinidad', GYRO: 'Autogyro', EUPA: 'Europa',
  }),
  ...T('glider', { GLID: 'Glider', AS21: 'Schleicher ASK 21', DG1T: 'DG-1000', DUOD: 'Duo Discus', VENT: 'Ventus' }),
])

// Military types: drawing, name, role, and a short role for the wall. A role is what the type is for, never a guess at today's job.
const MIL = {
  A400: ['a400m', 'A400M Atlas', 'transport'], C17: ['c17', 'C-17 Globemaster', 'transport'], C130: ['transport', 'C-130 Hercules', 'transport'], C30J: ['transport', 'C-130J Hercules', 'transport'], V22: ['osprey', 'V-22 Osprey', 'tiltrotor transport', 'tiltrotor'],
  EH10: ['merlin', 'Merlin', 'helicopter'], H47: ['chinook', 'Chinook', 'heavy-lift helicopter', 'helicopter'], H64: ['apache', 'Apache', 'attack helicopter', 'attack heli'], H60: ['helicopter', 'Black Hawk', 'helicopter'], EC35: ['helicopter', 'Airbus H135', 'helicopter'], EC45: ['helicopter', 'Airbus H145', 'helicopter'], PUMA: ['helicopter', 'Puma', 'helicopter'], AS32: ['helicopter', 'Super Puma', 'helicopter'],
  EUFI: ['typhoon', 'Typhoon', 'fighter'], F35: ['f35', 'F-35 Lightning', 'fighter'], F15: ['jet', 'F-15 Eagle', 'fighter'], F16: ['jet', 'F-16 Falcon', 'fighter'], F18S: ['jet', 'F/A-18 Super Hornet', 'fighter'], RFAL: ['jet', 'Rafale', 'fighter'],
  HAWK: ['hawk', 'Hawk', 'jet trainer'], TEX2: ['texan', 'Texan T-6', 'trainer'], G115: ['tutor', 'Grob Tutor', 'trainer'], G120: ['light', 'Grob Prefect', 'trainer'],
  P8: ['poseidon', 'P-8 Poseidon', 'maritime patrol', 'patrol'], K35R: ['transport', 'KC-135', 'tanker'],
}
export function milType(code, flag, shape) {
  if (flag === 'UK' && code === 'A332') return { art: 'voyager', name: 'Voyager', role: 'tanker and transport', short: 'tanker' }
  if (flag === 'UK' && code === 'LYNX') return { art: 'wildcat', name: 'Wildcat', role: 'helicopter', short: 'helicopter' }
  const m = MIL[code]
  if (m) return { art: m[0], name: m[1], role: m[2], short: m[3] || m[2] }
  return { art: { heli: 'helicopter', jet: 'jet', light: 'light', high: 'high', glider: 'glider' }[shape] || 'transport', name: code === 'LYNX' ? 'Lynx' : null, role: null, short: null }
}

// Who flies it, only where the register or the callsign's own operator code says so
const OPS = [[/royal air force/i, 'RAF'], [/royal navy/i, 'Royal Navy'], [/army air corps/i, 'Army'], [/ministry of defence/i, 'UK military'], [/united states air force/i, 'US Air Force'], [/united states navy/i, 'US Navy'], [/united states marine/i, 'US Marines'], [/united states army/i, 'US Army']]
const FORCE = /\b(air force|navy|army|marines?|air corps|luftwaffe|arm[eé]e|aeronautica|defen[cs]e|military|nato)\b/i
export function milOperator(owner, cs) {
  const known = OPS.find(([re]) => re.test(owner || ''))
  if (known && known[1] !== 'UK military') return known[1]
  const code = { RRR: 'RAF', NVY: 'Royal Navy', AAC: 'Army' }[/^[A-Z]{3}\d/.test(cs) ? cs.slice(0, 3) : '']
  return code || (known ? known[1] : FORCE.test(owner || '') ? owner : null)
}
export const milOwner = owner => OPS.some(([re]) => re.test(owner || ''))

// Country from the aircraft's 24-bit address block
const BLOCKS = [['UK', 0x400000, 0x43ffff], ['US', 0xa00000, 0xafffff], ['FR', 0x380000, 0x3bffff], ['DE', 0x3c0000, 0x3fffff], ['IT', 0x300000, 0x33ffff], ['ES', 0x340000, 0x37ffff], ['BE', 0x448000, 0x44ffff], ['DK', 0x458000, 0x45ffff]]
export const flagOf = hex => { const n = parseInt(hex, 16); return BLOCKS.find(([, a, b]) => n >= a && n <= b)?.[0] ?? null }

// Short wall name and one LED-friendly colour for the airlines often seen over the UK
const A = { RYR: ['Ryanair', 'f7c31c'], RUK: ['Ryanair UK', 'f7c31c'], EZY: ['easyJet', 'ff7a1a'], EJU: ['easyJet', 'ff7a1a'], EZS: ['easyJet', 'ff7a1a'], BAW: ['British Airways', '4f8dff'], SHT: ['British Airways', '4f8dff'], CFE: ['BA Cityflyer', '4f8dff'], EFW: ['BA Euroflyer', '4f8dff'], EIN: ['Aer Lingus', '2fd08a'], EAI: ['Aer Lingus Reg.', '2fd08a'], EUK: ['Aer Lingus UK', '2fd08a'], EXS: ['Jet2', 'ff4b5c'], TOM: ['TUI', '5cc8ff'], LOG: ['Loganair', 'ff5a5a'], VIR: ['Virgin Atlantic', 'ff3f5f'], AUR: ['Aurigny', 'ffd23f'], BEE: ['Flybe', 'b68cff'], WUK: ['Wizz Air UK', 'f05ad0'], WZZ: ['Wizz Air', 'f05ad0'], WMT: ['Wizz Air', 'f05ad0'],
  AAL: ['American', '7fb2ff'], DAL: ['Delta', 'ff5a6a'], UAL: ['United', '5f93ff'], JBU: ['JetBlue', '4fa3ff'], ACA: ['Air Canada', 'ff4a4a'], TSC: ['Air Transat', '5cc8ff'], WJA: ['WestJet', '35d0c0'], ICE: ['Icelandair', 'ffcc33'], KLM: ['KLM', '43b8ff'], AFR: ['Air France', '7f9cff'], DLH: ['Lufthansa', 'ffbe2e'], SWR: ['Swiss', 'ff4a4a'], AUA: ['Austrian', 'ff4a4a'], BEL: ['Brussels', '6f9cff'], IBE: ['Iberia', 'ff5340'], IBS: ['Iberia Express', 'ff5340'], VLG: ['Vueling', 'ffd21f'], TAP: ['TAP Portugal', '3fd07a'], SAS: ['SAS', '7f9cff'], NOZ: ['Norwegian', 'ff5a5a'], NAX: ['Norwegian', 'ff5a5a'], FIN: ['Finnair', '7f9cff'], TRA: ['Transavia', '3fd07a'], EWG: ['Eurowings', 'e05aa8'], CFG: ['Condor', 'ffc83f'], THY: ['Turkish', 'ff4a4a'], UAE: ['Emirates', 'ff5a5a'], QTR: ['Qatar Airways', 'd0507f'], ETD: ['Etihad', 'e0b25a'], SIA: ['Singapore', 'ffc04a'], FDX: ['FedEx', 'ff7a2a'], UPS: ['UPS', 'ffb52e'], BCS: ['DHL', 'ffd21f'], DHK: ['DHL', 'ffd21f'], VJT: ['VistaJet', 'ff5a5a'], VJH: ['VistaJet', 'ff5a5a'], NJE: ['NetJets', 'c0c8e0'] }
export const AIRLINES = new Map(Object.entries(A).map(([k, [name, colour]]) => [k, { name, colour: '#' + colour }]))

// Emergency services fly under their own callsigns
export const RESCUE = [[/^(HLE|HELIMED)/, 'Air ambulance'], [/^(UKP|POLICE)/, 'Police'], [/^(SRG|RESCUE|COASTGUARD)/, 'Coastguard']]
export const RESCUE_OWNER = [[/air ambulance|helimed/i, 'Air ambulance'], [/\bpolice\b/i, 'Police'], [/coast ?guard/i, 'Coastguard']]

// Places people know by another name than the airport's own town
export const PLACES = { LHR: 'Heathrow', LGW: 'Gatwick', STN: 'Stansted', LTN: 'Luton', LCY: 'London City', TFS: 'Tenerife', TFN: 'Tenerife', ACE: 'Lanzarote', FUE: 'Fuerteventura', LPA: 'Gran Canaria', PMI: 'Majorca', IBZ: 'Ibiza', MAH: 'Menorca', BHD: 'Belfast City', BFS: 'Belfast', JFK: 'New York', LGA: 'New York', EWR: 'Newark', ORD: 'Chicago', IAD: 'Washington', MCO: 'Orlando', CDG: 'Paris', ORY: 'Paris Orly', BVA: 'Beauvais', FNC: 'Madeira', NQY: 'Newquay', GCI: 'Guernsey', JER: 'Jersey', ACI: 'Alderney', BOD: 'Bordeaux', EXT: 'Exeter', ISC: 'Isles of Scilly', EMA: 'East Midlands', BHX: 'Birmingham', CFU: 'Corfu', LIS: 'Lisbon', OPO: 'Porto', SVQ: 'Seville', GVA: 'Geneva', FCO: 'Rome', CIA: 'Rome', MXP: 'Milan', LIN: 'Milan', BGY: 'Bergamo', MUC: 'Munich', ZRH: 'Zurich', PRG: 'Prague', CPH: 'Copenhagen', VIE: 'Vienna', WAW: 'Warsaw', WMI: 'Warsaw' }

const HELI = /^(H\d|EC\d|A1[0-8]9|B4[0-3]\d|R[246][246]$|MI\d|KA\d|S6|S7)/
export function shapeOf(code, cat, alt, gs, airline) {
  const known = TYPES.get(code)
  if (known) return known.shape
  if (cat === 'A7' || HELI.test(code)) return 'heli'
  if (cat === 'B1') return 'glider'
  if (cat === 'A6') return 'jet'
  if (['A3', 'A4', 'A5'].includes(cat) || airline) return 'airliner'
  if (['A1', 'B4'].includes(cat)) return 'light'
  if ((gs ?? 0) > 260 || (alt ?? 0) > 27000) return cat === 'A2' ? 'bizjet' : 'airliner'
  return 'light'
}

// Backup only: the main feeds flag military aircraft themselves
const MIL_HEX = [['43c000', '43cfff'], ['ae0000', 'afffff'], ['adf7c8', 'adffff'], ['3aa000', '3affff'], ['3b7000', '3bffff'], ['3ea000', '3ebfff'], ['3f4000', '3fbfff'], ['44f000', '44ffff'], ['480000', '480fff']]
export const milHex = hex => MIL_HEX.some(([a, b]) => hex >= a && hex <= b)
