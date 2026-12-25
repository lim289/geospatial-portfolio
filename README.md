# Forest geovisualisation and Earth observation prototypes

Portfolio demonstrations for Quyen Dinh Hieu. Field context and original workflow supplied by the applicant; the implementation and GEE execution were AI-assisted. The applicant should review and reproduce the workflow before presenting it as personal technical work.

## Run the unified viewer

Open index.html in a modern browser. No package installation or external JavaScript library is needed. The viewer and regional satellite classification appear on one page. Legacy landcover.html redirects to the regional section.

WebGL renders procedural foliage, tapered stems and branching with measured dimensions in the online demonstration; plan, profile, rotation, zoom, filters, tree picking and nearest-neighbour inspection are available. This repository contains 54 **synthetic** test stems, not actual project measurements. The online viewer separately uses all 72 primary stems of a single real plot, in a rotated local coordinate frame with anonymous stem IDs. The real workbook and actual local measurements are not included.

Schema: PLOT = {synthetic, trees}. For each tree: id, x [0,50] and y [0,24] in local metres, height h (m), diameter d (cm), crown width c (m), crown-base height base (m or null); species is optional. Crown shape, branching, and unmeasured crown-base heights are schematic. A level base represents the display footprint, not surveyed terrain. Geographic locations and original stem identifiers are withheld.

## Earth Engine experiment

Paste landcover_gee.js into Earth Engine Code Editor and run. Public rectangular region near Kim Hy, 2021 Sentinel-2 SR Harmonized plus ESA WorldCover v200. Six bands and NDVI, NDWI, NDBI; 100-tree Random Forest; western training area, eastern test area, approximately 2 km gap. Sample scale 20 m. 150 training and 80 test labels per class. classification.jpg is the actual map-rendered preview, not a georeferenced raster. confusion.csv contains observed GEE results (25 December 2026).

Overall agreement: 321/400 = 80.25%; Cohen's kappa 0.753125. Agreement with WorldCover labels is NOT independent field truth or area-weighted accuracy. Do not report as official project results.

## Tests

Run python3 tests.py and node --check main.js. The former checks schema, coordinate bounds, dimensions, fixture provenance and matrix arithmetic; the latter checks JS syntax. Browser interaction and WebGL should be checked separately.

No raw inventory workbook, project GPS coordinates, original stem IDs or actual field measurements are in this source distribution.
