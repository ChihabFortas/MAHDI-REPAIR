/* Reference values for the diagnosis page: what a healthy phone reads, so the technician can compare at a glance.
   Sources: common bench practice for smartphone board repair (lab power supply at battery voltage with a current limit,
   diode-mode short checks with the red probe on ground), Li-ion battery limits and USB charging norms.
   Values are guides, not a schematic: always confirm against the model's boardview / schematic when available. */
export const REF = {
  vbat:   {min: 3.4,  max: 4.45, unit: 'V', note: 'Healthy Li-ion: 3.4–4.45 V. Below 3.0 V = deeply discharged; 0 V = protection tripped or dead cell.'},
  usbA:   {min: 0.3,  max: 3,    unit: 'A', note: 'USB meter while charging a low battery: about 0.3–3 A (5 V; 9 V on fast charge). 0 A = not charging.'},
  psuOff: {min: 0,    max: 0.01, unit: 'A', note: 'Lab supply set to 4.0–4.2 V with a 2–3 A limit, phone off: about 0 A. Several tens of mA or more while off = leak or short.'},
  psuOn:  {min: 0.02, max: 0.8,  unit: 'A', note: 'Pressing Power: current climbs in steps (power chip → CPU/RAM → screen) then moves while booting.'},
  health: {min: 80,   max: 100,  unit: '%', note: 'Battery health under 80 % = worn (replacement advised).'},
  cycles: {min: 0,    max: 800,  unit: '',  note: 'Charge cycles: batteries are rated about 500 (older phones) to 1000 cycles (recent ones) before 80 %.'}
};
/* rows of the "No power" measurement table: test point, what to expect, range */
export const MEAS = [
  {p: 'VBAT', exp: '3.4–4.45 V (battery / supply voltage)', min: 3.4, max: 4.45, unit: 'V'},
  {p: 'VCC_MAIN / VSYS', exp: '≈ VBAT (3.4–4.45 V)', min: 3.4, max: 4.45, unit: 'V'},
  {p: 'VBUS', exp: '4.75–5.25 V with a charger (9 V on fast charge)', min: 4.75, max: 5.25, unit: 'V'},
  {p: 'PWRKEY', exp: '1.8 V or ≈ VBAT, drops to 0 when pressed', min: 1.7, max: 4.45, unit: 'V'},
  {p: '1.8 V rail (VDD_1V8)', exp: '1.71–1.89 V', min: 1.71, max: 1.89, unit: 'V'},
  {p: 'Diode VBAT → GND', exp: 'Diode mode, red probe on GND: about 0.25–0.75. 0.000–0.005 = short', min: 0.25, max: 0.75, unit: ''},
  {p: 'Diode VBUS → GND', exp: 'Diode mode, red probe on GND: about 0.30–0.80. 0.000–0.005 = short', min: 0.30, max: 0.80, unit: ''}
];
/* what each current pattern on the lab supply usually means */
export const CURVE = {
  zero:  '0 A, no reaction: the phone does not see the Power button. Check the power button / flex, the fuse or filter on the main line, then the power chip (PMIC).',
  fixed: 'Low current that stays fixed (a few tens of mA): the power chip starts but the CPU does not run. Look for a missing voltage, clock (crystal) or CPU / memory fault.',
  loop:  'Rises then drops back again and again: the phone restarts by itself. Often a sensor or flex cable, storage, or software (try without the flexes connected).',
  stuck: 'Rises then stays at one value: stuck while starting. Often storage (eMMC/UFS) or software: check if the PC sees it (COM / BROM / EDL).',
  short: 'High current as soon as it is connected: short circuit on the main line. Find it with the thermal camera or rosin, diode mode 0.000–0.005 confirms it. Often a single capacitor.',
  normal:'Normal start: current climbs in steps, moves while booting, then settles at the lock screen. The fault is elsewhere (screen, flex, software).'
};
export const inRange = (v, r) => {if (v === '' || v == null || isNaN(+v) || !r || r.min == null) return null; const x = +v; return x >= r.min && x <= r.max};
