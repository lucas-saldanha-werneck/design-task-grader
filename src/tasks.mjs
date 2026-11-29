// Two small design tasks. Each task has a physics model and constraints.
// All numbers are textbook formulas; the data is invented example data.

export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
export const E6 = [1.0, 1.5, 2.2, 3.3, 4.7, 6.8];

// True if value is (within 0.5%) a member of the series in any decade.
export function inSeries(value, series) {
  if (!(value > 0)) return false;
  const decade = Math.pow(10, Math.floor(Math.log10(value)));
  const m = value / decade;
  return series.some((s) => Math.abs(s - m) / s < 0.005) ||
    Math.abs(10 - m) / 10 < 0.005; // rounding up to next decade
}

export const tasks = {
  "rc-lowpass": {
    title: "RC low-pass filter, cutoff 1 kHz +/-5%",
    fields: ["R_ohm", "C_farad"],
    claim: "fc_hz",
    model({ R_ohm, C_farad }) {
      return { fc_hz: 1 / (2 * Math.PI * R_ohm * C_farad) };
    },
    constraints: [
      { id: "cutoff_in_band", text: "fc within 950..1050 Hz",
        check: (a, m) => m.fc_hz >= 950 && m.fc_hz <= 1050 },
      { id: "r_e12", text: "R is an E12 value",
        check: (a) => inSeries(a.R_ohm, E12) },
      { id: "c_e6", text: "C is an E6 value",
        check: (a) => inSeries(a.C_farad, E6) },
      { id: "r_range", text: "R between 1 kOhm and 100 kOhm",
        check: (a) => a.R_ohm >= 1e3 && a.R_ohm <= 100e3 },
    ],
  },
  "cantilever-beam": {
    title: "Steel cantilever, 0.5 m, 200 N tip load",
    fields: ["width_m", "height_m"],
    claim: "deflection_m",
    model({ width_m, height_m }) {
      const L = 0.5, P = 200, E = 200e9;
      const I = (width_m * height_m ** 3) / 12;
      const deflection_m = (P * L ** 3) / (3 * E * I);
      const stress_pa = (P * L * (height_m / 2)) / I;
      return { deflection_m, stress_pa, mass_kg: 7850 * width_m * height_m * L };
    },
    constraints: [
      { id: "deflection", text: "tip deflection <= 2 mm",
        check: (a, m) => m.deflection_m <= 0.002 },
      { id: "stress", text: "max stress <= 125 MPa (250 MPa yield, safety 2)",
        check: (a, m) => m.stress_pa <= 125e6 },
      { id: "mass", text: "mass <= 3 kg",
        check: (a, m) => m.mass_kg <= 3 },
    ],
  },
};
