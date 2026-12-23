# AgroEdge Vision

Offline-first agricultural spectral vision, heuristic foliar disease classification, and FAO-56 Penman-Monteith irrigation calculation library — plus an optional zero-dependency Python field hub daemon serving a static PWA (`public/`).

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

## Install & Verify

Requires Node.js >= 20.

```bash
npm install
npm run build
npm test
```

## Public API

All exports come from `@n1khy/agro-edge-vision` (`dist/index.js` / `dist/index.d.ts`):

### SpectralIndexEngine

Visible-spectrum vegetation indices for normalized RGB pixels (`[0, 1]`) and RGBA `Uint8ClampedArray` canopy buffers.

```ts
import { SpectralIndexEngine } from '@n1khy/agro-edge-vision';

// Single normalized RGB pixel
const px = SpectralIndexEngine.computePixelIndices(0.2, 0.6, 0.1);
// { vari, exg, ngrdi, gli }

// Whole RGBA canopy image buffer
const rgba = new Uint8ClampedArray([
  178, 178, 25, 255,
  178, 178, 25, 255,
  178, 178, 25, 255,
  178, 178, 25, 255,
]);
const summary = SpectralIndexEngine.analyzeCanopyBuffer(rgba, 2, 2);
// { vari, exg, ngrdi, gli, canopyCoverFraction, vegetationHealthScore, nitrogenStressAlert }
```

Indices computed:
- **VARI**: `(G - R) / (G + R - B)`
- **ExG**: `2G - R - B`
- **NGRDI**: `(G - R) / (G + R)`
- **GLI**: `(2G - R - B) / (2G + R + B)`

Also exports `EPSILON_GUARD` (`1e-6`), `GLI_COEFF_GREEN` (`2.0`), and the `SpectralAnalysisResult` interface.

### FoliarDiseaseClassifier

Rule-based heuristic classifier over patch color means and lesion ratios. Returns one of `HEALTHY`, `LEAF_RUST`, `EARLY_BLIGHT`, `POWDERY_MILDEW`, or `CHLOROSIS` with confidence, severity estimate, treatment suggestions, and watering advice.

```ts
import { FoliarDiseaseClassifier } from '@n1khy/agro-edge-vision';

const diagnosis = FoliarDiseaseClassifier.diagnosePatch(
  0.65, // meanR
  0.35, // meanG
  0.15, // meanB
  0.05, // chloroticRatio
  0.02, // necroticRatio
  0.08  // pustuleRatio
);
// { primaryDiagnosis, confidence, severityFraction, organicTreatment, chemicalTreatment, recommendedWaterScheduleAdjustment }
```

Also exports `CropDiseaseType` and `DiseaseDiagnosis`.

### Fao56IrrigationEngine

Implements the FAO-56 Penman-Monteith reference evapotranspiration equation (`ET_0`, mm/day) and gross crop water requirement calculation.

$$\mathrm{ET}_0 = \frac{0.408 \Delta (R_n - G) + \gamma \frac{900}{T + 273} u_2 (e_s - e_a)}{\Delta + \gamma (1 + 0.34 u_2)}$$

```ts
import { Fao56IrrigationEngine } from '@n1khy/agro-edge-vision';

const et0 = Fao56IrrigationEngine.calculateET0({
  temperatureC: 25.0,
  relativeHumidityPercent: 50.0,
  windSpeedMps: 2.0,
  solarRadiationMjM2Day: 22.0,
});

const water = Fao56IrrigationEngine.calculateCropWaterRequirement(
  et0,
  1.15, // crop coefficient Kc
  1000, // field area in m²
  0.85  // irrigation efficiency (default: 0.85)
);
// { referenceEt0Mm, cropEtcMm, grossWaterDepthMm, dailyVolumeLiters, litersPerHectare }
```

Static helper methods also exported on `Fao56IrrigationEngine`:
- `calculatePsychrometricConstant(pressureKpa = 101.3)`
- `calculateSlopeVaporPressure(temperatureC)`
- `calculateSaturationVaporPressure(temperatureC)`
- `calculateActualVaporPressure(temperatureC, rhPercent)`

Also exports the `WeatherData` interface.

### OfflineFieldDatabase

Minimal browser `IndexedDB` wrapper (`AgroEdgeLocalDB` / `field_inspections` store) for persisting field log entries offline. Throws if `indexedDB` is unavailable (e.g., in Node.js without a polyfill).

```ts
import { OfflineFieldDatabase, type FieldLogEntry } from '@n1khy/agro-edge-vision';

const entry: FieldLogEntry = {
  id: 'zone-a-001',
  timestampIso: new Date().toISOString(),
  fieldName: 'Zone Alpha',
  cropType: 'Tomato',
  healthScore: 84,
  diseaseDiagnosis: 'HEALTHY',
  waterRequirementLiters: 6765,
  syncedToCloud: false,
};

await OfflineFieldDatabase.saveInspection(entry);
const all = await OfflineFieldDatabase.getAllInspections();
```

## Optional Local Field Hub

Starts a zero-dependency Python 3 HTTP + SQLite server (`server/daemon.py`) serving the static PWA in `public/` on `http://localhost:8080` (configurable via `PORT`):

```bash
npm start
```

Endpoints exposed by `server/daemon.py`:
- `GET /api/health`
- `GET /api/scans`
- `POST /api/scans/record`
- `GET /api/irrigation/history`
- `POST /api/irrigation/calculate`

## License

Licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE).
