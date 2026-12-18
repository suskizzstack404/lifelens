# 3D anatomy model attribution

`lifelens-body.glb` is an adapted version of **BodyParts3D**.

> BodyParts3D, © The Database Center for Life Science, licensed under
> [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

- Database: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html
- Release used: BodyParts3D 4.0 (`isa_BP3D_4.0_obj_99`). The database operator's
  README for this release (dated 2025/02/27) states that it is licensed under CC BY 4.0.
  (Releases before 4.0 were CC BY-SA 2.1 Japan; they are not used here.)
- Publication: Mitsuhashi N. et al. (2009), *BodyParts3D: 3D structure database for
  anatomical concepts*, Nucleic Acids Research. https://doi.org/10.1093/nar/gkn613
- Packaged geometry obtained from the open-source viewer https://github.com/ashemag/human-atlas
  (application code MIT; anatomy data CC BY 4.0).

## Changes made by LifeLens AI

Selected structures only (skeleton, bronchial tree and trachea, heart and great vessels,
major abdominal organs, brain, and the skin surface), merged into six layers, and
further simplified with meshoptimizer to about 316,000 triangles. Colours and materials
are applied at render time. Nothing in this model is derived from any real patient.

BodyParts3D is an adult male reference anatomy. It does not represent every body type,
and it is an illustration only — not a clinical or diagnostic tool.
