# OpenLab 3D

OpenLab 3D is a free, open-source, offline-first virtual laboratory: a first-person 3D
application for learning and doing science through realistic apparatus, working
instruments, real measurements, and domain-specific scientific solvers.

**Project state:** foundation phase. No application code exists yet. The documents in
this repository define the vision, requirements, architecture, research evidence,
proposed decisions, roadmap, and risks.

## Repository map

| Path | Purpose |
| --- | --- |
| [PROJECT_BIBLE.md](PROJECT_BIBLE.md) | Vision, principles, product structure, scope boundaries |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Structured requirements with status labels |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Master architecture and links to detailed designs |
| [ROADMAP.md](ROADMAP.md) | Phased plan, milestones, exit criteria (no dates) |
| [DEVELOPMENT_RULES.md](DEVELOPMENT_RULES.md) | Engineering and evidence rules |
| [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) | Progress log |
| [DECISIONS.md](DECISIONS.md) | Decision log and ADR index |
| [RISK_REGISTER.md](RISK_REGISTER.md) | Risks and mitigations |
| [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) | Known gaps and shortcuts |
| [docs/architecture/](docs/architecture/) | Detailed architecture designs |
| [docs/specifications/](docs/specifications/) | Draft format and protocol specifications |
| [docs/scientific-validation/](docs/scientific-validation/) | Validation policy and experiment evaluation |
| [docs/testing/](docs/testing/) | Test strategy |
| [docs/licensing/](docs/licensing/) | Licence audit and inclusion policy |
| [docs/research/](docs/research/) | Research index and research method notes |
| [docs/decisions/](docs/decisions/) | Architecture Decision Records |
| [research/technology-comparisons/](research/technology-comparisons/) | Evidence-based technology research |
| [research/integration-registry/](research/integration-registry/) | Integration Registry |
| [research/scientific-references/](research/scientific-references/) | Scientific sources for validation |
| [research/benchmark-methodology/](research/benchmark-methodology/) | Tracking benchmark plan (not yet executed) |
| [experiments/](experiments/), [assets/](assets/), [src/](src/), [tests/](tests/) | Reserved for future work; currently empty |

## Licence

The repository is licensed under the Mozilla Public License 2.0 (see [LICENSE](LICENSE)).
Content and asset licensing is proposed but not final (see [ADR-0001](docs/decisions/ADR-0001-licence.md)).

## Evidence labels

Documents use four labels. Do not treat one as another.

- **Verified** – checked against an official source (URL given).
- **Research finding** – a result reported by a cited source; not re-tested by this project.
- **Assumption** – an engineering assumption, not yet tested.
- **Pending validation** – a claim that requires measurement or scientific validation.

Performance targets and proposed decisions are **not** results. This project has no
measured benchmark results and no validated experiments yet.
