# Asset Sources & Licensing Manifest — Aftab Oil Refinery 3D

All 3D geometry, PBR texture maps, shaders, and signage in this repository are **100% locally synthesized in TypeScript/GLSL/Canvas2D** with zero fragile third-party runtime asset URLs and zero restricted or copyrighted external models.

| Asset / Resource | Source / Module | License | Author / Origin | Modifications | Attribution Required |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Procedural PBR Material Maps (Albedo, OpenGL Normal, Roughness, Alpha) | `src/refinery/textures.ts`, `src/refinery/materials.ts` | Project License (Apache-2.0 / Self-authored) | Generated procedurally via deterministic Mulberry32 + fBM + Sobel normal filtering | Tuned for aluminum jacketing, welded API 650 tanks, structural steel, bar grating, concrete slabs, asphalt, gravel, ballast, corrugated steel, arid coastal terrain | No |
| Atmospheric Sky Dome GLSL Shader (Day / Golden Hour / Blue-Hour Night) | `src/refinery/shaders.ts` | Project License | Custom GLSL | Baked dynamically into Three.js `PMREMGenerator` for sky-accurate PBR metallic reflections | No |
| Volumetric Flare Flame & Floodlight Cone GLSL Shaders | `src/refinery/shaders.ts` | Project License | Custom GLSL | Black-body heat gradient with turbulent noise sway and wind shear | No |
| Tank ID Stencil Decals (`TK-401..412`) & Persian Signage (`پالایشگاه نفت آفتاب`, `اتاق کنترل مرکزی`) | `src/refinery/textures.ts`, `src/refinery/builders/buildSiteEnvironment.ts` | Project License | Canvas2D procedural typography | Auto-redrawn on `document.fonts.ready` for Vazirmatn/JetBrains Mono crispness | No |
| Contact AO & Soft fBM Steam Puff Textures | `src/refinery/textures.ts` | Project License | Canvas2D procedural synthesis | Radial grounding decals & camera-facing cooling tower steam billboards | No |
| Webfonts (`Vazirmatn`, `JetBrains Mono`) | Google Fonts CDN (`index.html`) | SIL Open Font License 1.1 | Saber Rastikerdar / JetBrains | Loaded via stylesheet link with system fallbacks | No |
| Industrial 3D Assemblies (8 complexes, pipe racks, locomotive, tankers, personnel, pylons) | `src/refinery/builders/**` | Project License | Procedural Three.js engineering builders | Designed using standard ASME/API/NFPA visual proportions as a representative visualization | No |

## Notes on Reference Fidelity
- Publicly documented characteristics of Aftab Oil Refining Company (Bandar Abbas) — including its atmospheric distillation core, tank farm, utility support, and external multi-kilometer pipeline corridor — informed high-level visual cues.
- Exact proprietary plot plans, coordinates, equipment dimensions, and live operational telemetry are **not** fabricated or claimed as exact replicas; this application is clearly presented as a representative industrial visualization digital twin.
