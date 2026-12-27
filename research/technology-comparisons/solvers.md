# Technology Comparison: Scientific Solvers and Analysis Libraries

Research date: 2026-12-23. Desk research from repositories, licences, PyPI and
conda-forge pages. **No solver was installed, timed, or validated.** Runtime
footprint comments are engineering judgement unless a size is stated.

## 1. Principle

There is no single universal scientific solver. OpenLab uses domain-specific
models behind a common interface (ADR-0007), in three tiers:

- **Tier 0 – Core models (in-app):** TS/Rust modules for classical experiments
  with validated fixed-step numeric methods (equilibrium calculations, ODE
  integrators, ray tracing, linear circuits). Small, fast, offline, fully testable.
- **Tier 1 – Scientific Python tier (bundled sidecar):** a pinned local Python
  runtime with the general scientific stack (NumPy, SciPy, SymPy, uncertainties,
  lmfit, etc.) and selected permissively licensed domain libraries that have
  reliable wheels for all three targets.
- **Tier 2 – Optional domain solver sidecars:** large native solvers installed on
  demand from the Library, launched as child processes over the solver protocol.
  Never in the base installer.

## 2. Chemistry and molecular science

| Tool | Licence (verified) | Version seen | Python/API | Platform notes | Offline | Tier / status |
| --- | --- | --- | --- | --- | --- | --- |
| RDKit | BSD-3-Clause | 2026.09.3 | C++ core, Python bindings, JS wrappers for parts | conda-forge recommended; macOS arm64/x64 and Windows documented, exact artifacts to verify | Yes | Tier 1 candidate (Evaluating) |
| Open Babel | GPL-2.0 | 3.2.1 | C++ CLI + Python bindings | Windows 64-bit and macOS binaries documented; arm64 not verified | Yes | Tier 2 sidecar (Evaluating; GPL boundary) |
| OpenMM | MIT/LGPL mixed per component | 8.6.1 | C++ with Python/C/Fortran | conda-forge: Windows x64, macOS x64, arm64 | Yes | Tier 2 (Evaluating) |
| GROMACS | LGPL-2.1-or-later | 2026.3 (conda-forge) | C/C++; Python tooling separate | conda-forge: macOS Intel + Apple Silicon; no Windows conda package seen | Yes | Tier 2 (Discovered) |
| LAMMPS | GPL-2.0 | stable 30Sep2026 | C++ + Python module | Official Windows x64 and macOS multi-arch builds; conda macOS/Linux | Yes | Tier 2 (Discovered) |
| Psi4 | LGPL-3.0 | v1.11 | C++ with Python (pybind11) | conda-forge primary; Windows/arm64 artifacts not verified | Yes | Tier 2 (Discovered) |
| Cantera | BSD-3-Clause | not verified | C++ with Python | conda-forge docs list Windows x64 and macOS arm64; Intel macOS not in cited list | Yes | Tier 1/2 candidate (Evaluating) |
| ASE | LGPL-3.0 | 3.30.0 | Python orchestration | Needs NumPy/SciPy/Matplotlib; invokes a separate calculator | Yes | Tier 1 with a calculator backend (Evaluating) |

## 3. Physics and engineering

| Tool | Licence (verified) | Version seen | Platform notes | Packaging | Tier / status |
| --- | --- | --- | --- | --- | --- |
| FEniCSx / DOLFINx | LGPL-3.0 | 0.12.0 | conda on Linux/macOS; Windows wheels experimental without PETSc; official guidance WSL2 on Windows | Large native + MPI/PETSc | Tier 2 (Evaluating) |
| Elmer FEM | mixed GPL-2.0 / LGPL-2.1 per policy | not verified | Native suite; build matrix not verified | Large | Tier 2 (Discovered) |
| CalculiX | GPL-2.0 | 2.24 (conda-forge) | Native FE executable; Windows/macOS arch matrix not verified | Medium native | Tier 2 (Discovered) |
| OpenFOAM | GPL-3.0 (OpenCFD distribution) | v2612 | Linux-centric; macOS/Windows via Docker | Very large | Tier 2 / not for first release (Rejected for bundled use) |
| Gmsh | GPL-2.0-or-later with linking exception | 5.0.0 | Official Windows, macOS Intel, macOS ARM | Native app/SDK | Tier 2 sidecar (Evaluating); also a build-time meshing tool |
| ngspice | BSD-3-Clause with listed exceptions (KLU LGPL-2, osdi MPL-2.0, tclspice LGPL-2, xspice table GPL-2+) | 47 (2026-08-11) | Official Windows binaries; macOS via Homebrew | Medium native | Tier 2 candidate (Evaluating) |
| Xyce | GPL-3.0 | 7.10 | Windows and Mac installers reported; CPU arch not verified | Native | Tier 2 (Discovered) |
| Project Chrono | BSD-3-Clause | not verified | Win64 prebuilt; PyChrono via conda; macOS arm64 not verified | Native | Tier 2 (Evaluating) |

Note on circuits: for high-school/undergraduate DC and AC circuits, Tier 0
modified nodal analysis (linear/nonlinear small circuits) is sufficient and
validatable; ngspice becomes interesting for semiconductor devices and transient
models.

## 4. Biology

| Tool | Licence (verified) | Version seen | Platform notes | Tier / status |
| --- | --- | --- | --- | --- |
| COPASI | Artistic-2.0 (one LGPL SOBOL component noted) | 4.45+ | Official Windows and macOS arm/Intel installers | Tier 2 (Evaluating) |
| COBRApy | Repo states dual GPL/LGPL v2+ (not independently verified) | 0.32.x | Python; wheel tags for targets not verified | Under investigation |
| Biopython | Biopython License Agreement (BSD-3-like, some files dual) | current | Wheels for Windows x64 and macOS arm64 | Tier 1 candidate (Evaluating) |
| NEURON | PyPI labels "Other/Proprietary"; repo licence not verified | current wheels | Windows wheels (Python 3.11+), macOS arm64 wheels exist | Under investigation – do not redistribute until licence is clear (OQ-11) |
| Brian2 | CeCILL-2.1 | current | Python; generated C++ code, compiler needs per platform | Tier 1/2 (Evaluating) |
| CellProfiler | BSD-3-Clause | 4.2.9 stable / active dev | Official macOS (Intel, Rosetta) and Windows builds; native arm64 bundle not established | Tier 2 (Deferred) |
| napari | BSD-3-Clause (reported; licence file not fetched) | current | Bundles for Win x64, macOS arm64/Intel | Tier 2 (Deferred) |

## 5. Mathematics, numerics, analysis

| Library | Licence (verified) | Notes | Tier |
| --- | --- | --- | --- |
| SymPy | BSD-3-Clause | Pure Python; symbolic work can grow in memory | Tier 1 |
| NumPy | BSD-3-Clause | Windows x64 and macOS arm64 wheels exist; bundles OpenBLAS (own licence) | Tier 1 |
| SciPy | BSD-3-Clause | Windows and macOS arm64 wheels | Tier 1 |
| Matplotlib | PSF-based / BSD-compatible | Wheels incl. macOS arm64; server-side plotting for reports | Tier 1 (optional) |
| Plotly.js | MIT | Browser plotting; bundle locally, no CDN | Frontend |
| Plotly.py | MIT | Pure Python; emits data for Plotly.js | Tier 1 (optional) |
| SageMath | GPL-2.0-or-later | No supported Windows binary (WSL); very large | Rejected for bundling (Tier 2 only if ever needed) |
| uncertainties | Revised BSD (BSD-3) | Pure Python; uncertainty propagation | Tier 1 |
| LMFit | BSD-3-Clause | Needs NumPy/SciPy; curve fitting with parameter uncertainties | Tier 1 |
| scipy.optimize.curve_fit | BSD-3-Clause (SciPy) | No extra package | Tier 1 |

## 6. Local storage

| Option | Licence | Notes | Decision |
| --- | --- | --- | --- |
| SQLite | Public domain | Embedded, single file, WAL, mature; Python stdlib `sqlite3` | **Proposed primary store** (ADR-0009) |
| DuckDB | MIT | Embedded analytical DB; Windows x64 and macOS x64/arm64 wheels; ~16 MB compressed wheel example | Optional separate analytical store for large datasets, later |

## 7. Python embedding options

| Option | Licence | Note |
| --- | --- | --- |
| python-build-standalone | MPL-2.0 | Redistributable CPython builds for Windows and macOS (multiple architectures); base for a bundled runtime |
| uv | MIT OR Apache-2.0 | Locks environments (tool only, not shipped as runtime dependency) |
| PyO3 | MIT OR Apache-2.0 | Embed Python in Rust; still need to ship Python runtime and libraries |
| PyInstaller | GPL with bootloader exception | Freeze a Python app per platform; GPL exception must be kept in notices |
| CPython embeddable zip | PSF licence | Windows-only minimal runtime |

**Proposed packaging shape:** a per-platform, pinned Python runtime launched as a
sidecar by the Rust core. No pip/network at runtime. Installer size, startup time,
and memory are unknown and will be measured in M1-07.

## 8. Licence grouping (for the distribution decision)

- **Permissive (easy to bundle):** RDKit, Cantera, ngspice, Biopython, COPASI,
  NumPy, SciPy, SymPy, LMFit, uncertainties, Matplotlib, Plotly, DuckDB, SQLite,
  Project Chrono, ngspice (with its listed exceptions).
- **Weak copyleft (bundle as separate process or with relink/notice care):**
  OpenMM (mixed), GROMACS (LGPL), Psi4 (LGPL), DOLFINx (LGPL), ASE (LGPL),
  Gmsh (GPL with linking exception), Brian2 (CeCILL-2.1).
- **Strong copyleft (sidecar only, with source offer):** Open Babel (GPL-2),
  LAMMPS (GPL-2), CalculiX (GPL-2), OpenFOAM (GPL-3), Xyce (GPL-3),
  SageMath (GPL), Elmer (mixed GPL/LGPL).
- **Unclear (do not ship):** NEURON (until licence verified); COBRApy (dual
  GPL/LGPL – treat as copyleft until verified).

See docs/licensing/licence-policy.md.

## Sources

- RDKit: https://github.com/rdkit/rdkit/blob/master/license.txt , https://www.rdkit.org/docs/Install.html
- Open Babel: https://github.com/openbabel/openbabel , https://openbabel.org/docs/Introduction/faq.html
- OpenMM: https://github.com/openmm/openmm/blob/master/docs-source/licenses/Licenses.txt , https://api.anaconda.org/package/conda-forge/openmm
- GROMACS: https://github.com/conda-forge/gromacs-feedstock , https://api.anaconda.org/package/conda-forge/gromacs
- LAMMPS: https://docs.lammps.org/Intro_opensource.html , https://github.com/lammps/lammps/releases/tag/stable_30Sep2026
- Psi4: https://github.com/psi4/psi4 ; Cantera: https://github.com/Cantera/cantera/blob/main/doc/sphinx/install/conda.md
- ASE: https://docs.ase-lib.org/development/licenseinfo.html , https://pypi.org/project/ase/
- DOLFINx: https://github.com/FEniCS/dolfinx/releases/tag/v0.12.0 ; Elmer: https://github.com/ElmerCSC/elmerfem/blob/devel/license_texts/ElmerLicensePolicy.md
- CalculiX: https://github.com/Dhondtguido/CalculiX ; OpenFOAM: http://www.openfoam.com/current-release , https://gitlab.com/openfoam/core/openfoam/-/blob/OpenFOAM-v2606/LICENSE.md
- Gmsh: https://www.gmsh.info/ , https://gmsh.info/LICENSE.txt
- ngspice: https://github.com/ngspice/ngspice/blob/master/COPYING , https://ngspice.sourceforge.io/news.html
- Xyce: https://github.com/Xyce/Xyce ; Chrono: https://github.com/projectchrono/chrono
- COPASI: https://github.com/copasi/COPASI ; COBRApy: https://github.com/opencobra/cobrapy
- Biopython: https://github.com/biopython/biopython/blob/master/LICENSE.rst ; NEURON: https://pypi.org/project/neuron/
- Brian2: https://github.com/brian-team/brian2/blob/master/LICENSE ; CellProfiler: https://github.com/CellProfiler/CellProfiler/blob/main/LICENSE
- napari: https://github.com/napari/napari ; SymPy: https://github.com/sympy/sympy/blob/master/LICENSE
- NumPy/SciPy: https://pypi.org/project/numpy/ , https://pypi.org/project/scipy/
- Matplotlib: https://github.com/matplotlib/matplotlib/blob/main/doc/project/license.rst
- Plotly.js: https://github.com/plotly/plotly.js/blob/main/LICENSE ; Plotly.py: https://github.com/plotly/plotly.py/blob/main/LICENSE.txt
- SageMath: https://www.sagemath.org/download-windows.html ; uncertainties: https://github.com/lmfit/uncertainties ; LMFit: https://lmfit.github.io/lmfit-py/installation.html
- SQLite: https://www.sqlite.org/copyright.html ; DuckDB: https://github.com/duckdb/duckdb/blob/main/LICENSE
- python-build-standalone: https://github.com/astral-sh/python-build-standalone ; uv: https://github.com/astral-sh/uv ; PyO3: https://github.com/PyO3/pyo3 ; PyInstaller: https://github.com/pyinstaller/pyinstaller
