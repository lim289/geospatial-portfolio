# Forest geovisualisation and Earth observation prototypes

Portfolio demonstrations for Quyen Dinh Hieu. Field context and original workflow supplied by the applicant; this implementation and GEE execution were AI-assisted. The applicant should review and independently reproduce before presenting it as personal technical work.

[Live 3D explorer](https://quyen-dinh-hieu-kim-hy-3d.kh-ng-gian-l-2774.chatgpt.site/) · [Sentinel-2 classification](https://quyen-dinh-hieu-kim-hy-3d.kh-ng-gian-l-2774.chatgpt.site/landcover.html) · [Offline source bundle](https://quyen-dinh-hieu-kim-hy-3d.kh-ng-gian-l-2774.chatgpt.site/source.zip)

## Run the viewer
Open index.html in a modern browser (no package installation). The repository has 67 **synthetic** test trees across three example plots; none are project measurements. The online viewer separately has anonymised examples made from real primary-tree records. Rotate by dragging, zoom, switch plan/profile, filter by height and select trees; nearest-neighbour results describe the displayed layout, not field positions.

Schema: each plot is {alias,totalRecords,trees}. A tree has anonymous id, x [0,50] and y [0,24] in local metres, height h in metres, diameter d in centimetres, crown width c in metres or null, and crown-base height b in metres or null. Missing crown dimensions use schematic estimates. Project GPS, names, plot IDs, species, source paths and raw workbooks are not distributed.

## Run the Earth Engine example
Paste landcover_gee.js into the Earth Engine Code Editor and click Run. Public rectangular window near Kim Hy, 2021 Sentinel-2 SR Harmonized plus ESA WorldCover v200. Six bands and NDVI, NDWI, NDBI; 100-tree Random Forest, western training region, eastern test region, approximately 2 km gap. Sample scale 20 m. 150 train and 80 test labels per class. The [live classified map preview](https://quyen-dinh-hieu-kim-hy-3d.kh-ng-gian-l-2774.chatgpt.site/landcover.html) is an actual rendered map preview, not a georeferenced raster. confusion.csv contains observed GEE results (25 December 2026).

Overall agreement: 321/400 = 80.25%; Cohen's kappa 0.753125. Agreement with satellite-derived WorldCover labels is NOT independent ground-truth or area-weighted accuracy. Do not report as official project results.

## Tests
Run `python3 tests.py` with the Python standard library. Checks sample schema, boundaries, unique anonymous tree IDs, expected counts and confusion matrix arithmetic. Run `node --check main.js` and `node --check landcover_gee.js` for JavaScript syntax. Browser interactions are tested separately.

No confidential project location, personal contact data or source workbook is included. 
