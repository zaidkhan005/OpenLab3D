# Scientific References for Validation

Purpose: list authoritative sources and planned reference values for the
experiments that are candidates for the first release. Values are quoted from
standard textbooks/standard references; **they must be checked against the cited
edition before use in a validation record.**

## 1. General metrology and uncertainty

| Topic | Source |
| --- | --- |
| Measurement uncertainty – vocabulary and guidance | JCGM 100:2008, *Evaluation of measurement data – Guide to the expression of uncertainty in measurement* (GUM), BIPM. https://www.bipm.org/en/committees/jc/jcgm/publications |
| International vocabulary of metrology | JCGM 200:2012, BIPM |
| SI units and constants | BIPM SI brochure, 9th edition (2019): https://www.bipm.org/en/publications/si-brochure |
| CODATA fundamental constants | CODATA recommended values (latest adjustment), NIST: https://physics.nist.gov/cuu/Constants/ |
| Uncertainty propagation library | `uncertainties` (BSD-3): https://uncertainties.readthedocs.io/ |

## 2. Physics

### Simple harmonic motion (pilot)

- Governing equation: m x'' + c x' + k x = 0.
- Undamped period: T = 2π√(m/k).
- Damped angular frequency: ωd = √(ω0² − (c/2m)²); amplitude envelope e^(−ct/2m).
- Sources: standard university physics texts (Halliday, Resnick & Walker; Young &
  Freedman, *University Physics*); classical mechanics texts (Taylor, *Classical
  Mechanics*).

### Projectile motion (solver test case)

- No drag: range R = (v0² sin 2θ)/g, max height H = (v0² sin²θ)/(2g).
- Linear drag: numerical ODE reference with independent integrator.

### Collisions (physics-boundary test case)

- Elastic and inelastic 1D momentum and kinetic energy relations.

## 3. Chemistry

### Acid–base titration

- Equilibrium: Ka, Kb, Kw (Kw = 1.0 × 10⁻¹⁴ at 25 °C for dilute aqueous solutions).
- Reference pKa values: CRC Handbook of Chemistry and Physics; NIST critically
  selected stability constants / IUPAC data; Atkins, *Physical Chemistry* or
  standard analytical chemistry texts (Skoog, West, Holler & Crouch, *Fundamentals
  of Analytical Chemistry*).
- Strong acid–strong base equivalence: pH = 7.00 at 25 °C.
- Weak acid (monoprotic) half-equivalence: pH ≈ pKa (with activity/ionic-strength
  assumptions declared).
- Burette tolerance classes: ISO 385 (laboratory glassware – burettes) for Class A
  limits; state the exact table and value used.

### Calorimetry / kinetics (later)

- Energy balance: q = m c ΔT; Hess's law.
- Rate laws and integrated forms; Arrhenius equation.

## 4. Electricity

### Ohm's law and circuits

- Ohm's law: V = I R.
- Series: R_eq = ΣR_i; parallel: 1/R_eq = Σ(1/R_i).
- Voltage divider: V_out = V_in R2/(R1+R2).
- Independent reference solver: ngspice (BSD-3 with exceptions), or exact MNA
  solution by hand for linear circuits.
- Sources: standard physics texts; Sedra & Smith, *Microelectronic Circuits* (for
  more advanced circuits).

## 5. Optics

### Refraction and thin lenses

- Snell's law: n1 sin θ1 = n2 sin θ2.
- Critical angle: sin θc = n2/n1 (n1 > n2).
- Thin lens: 1/f = 1/u + 1/v; magnification m = v/u (sign conventions declared).
- Refractive indices: NIST/refractiveindex.info values or CRC Handbook; state
  wavelength and temperature (e.g., n_D at 589 nm, 20 °C).

### Microscope (later)

- Total magnification = objective × eyepiece; field of view from objective
  field number / magnification; thin-lens approximations for tube optics.

## 6. Data sources for molecules and materials

| Source | Licence | Use |
| --- | --- | --- |
| RCSB PDB | CC0 1.0 | Structures; attribution encouraged |
| PubChem | Per-source terms | Check before bundling any dataset |
| ChEMBL | CC BY-SA 3.0 | Bioactivity data; share-alike |
| Crystallography Open Database | Public domain | Crystal structures |
| Cambridge Structural Database | Restricted | Not usable |

## 7. Reference values for software verification (examples, to verify at use)

- Elementary charge e = 1.602176634×10⁻¹⁹ C (SI exact, 2019).
- Boltzmann constant k = 1.380649×10⁻²³ J/K (SI exact).
- Avogadro constant NA = 6.02214076×10²³ mol⁻¹ (SI exact).
- Standard gravity g = 9.80665 m/s² (conventional standard value).

These constants have defined values under the 2019 SI. Other values (for example
g locally, density of water, specific heat) depend on conditions and must be
declared with source and conditions in each experiment.

## 8. Status

No experiment in this repository has been validated. This file lists sources to
consult when validation plans are written (M4–M5).
