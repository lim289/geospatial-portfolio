// Public regional demonstration, not a project boundary or field validation.
// Created with AI-assisted implementation for Quyen Dinh Hieu's review.
var aoi = ee.Geometry.Rectangle([105.88,22.09,106.12,22.32],null,false);
var start='2021-02-01', end='2022-01-01';
var bands=['B2','B3','B4','B8','B11','B12'];
var s2=ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(aoi).filterDate(start,end)
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',80))
  .map(function(im){
    var scl=im.select('SCL');
    var clear=scl.eq(4).or(scl.eq(5)).or(scl.eq(6)).or(scl.eq(7));
    return im.select(bands).updateMask(clear).multiply(0.0001);
  });
var composite=s2.median().clip(aoi);
var predictors=composite.addBands([
  composite.normalizedDifference(['B8','B4']).rename('NDVI'),
  composite.normalizedDifference(['B3','B8']).rename('NDWI'),
  composite.normalizedDifference(['B11','B8']).rename('NDBI')
]);
var inputs=bands.concat(['NDVI','NDWI','NDBI']);
var ref=ee.ImageCollection('ESA/WorldCover/v200').first().select('Map')
  .remap([10,20,30,40,50,60,70,80,90,95,100],
         [0,1,1,2,3,1,1,4,1,0,1]).rename('label').toByte();
// Independent spatial partition; the central strip is excluded from both samples.
var trainZone=ee.Geometry.Rectangle([105.88,22.09,105.99,22.32],null,false);
var testZone=ee.Geometry.Rectangle([106.01,22.09,106.12,22.32],null,false);
var stack=predictors.addBands(ref);
function sample(region,n,seed) {
  return stack.stratifiedSample({
    numPoints:n,classBand:'label',region:region,scale:20,
    projection:ee.Projection('EPSG:32648'),seed:seed,geometries:false,tileScale:4
  });
}
var train=sample(trainZone,150,17);
var test=sample(testZone,80,23);
var rf=ee.Classifier.smileRandomForest({numberOfTrees:100,seed:17})
  .train({features:train,classProperty:'label',inputProperties:inputs});
var map= predictors.classify(rf).clip(aoi);
var assessment=test.classify(rf);
var matrix=assessment.errorMatrix('label','classification',[0,1,2,3,4]);
print('Training class counts',train.aggregate_histogram('label'));
print('Held-out class counts',test.aggregate_histogram('label'));
print('Confusion matrix (WorldCover reference rows, RF prediction columns)',matrix.array());
print('Overall agreement',matrix.accuracy());
print('Kappa',matrix.kappa());
print('Producer agreement by class',matrix.producersAccuracy());
print('User agreement by class',matrix.consumersAccuracy());
var pal=['1f6544','c4c27d','e2a44d','a65d57','4286a3'];
Map.centerObject(aoi,11);
Map.addLayer(composite,{bands:['B4','B3','B2'],min:0.02,max:0.28},'Sentinel-2 composite',false);
Map.addLayer(ref.clip(aoi),{min:0,max:4,palette:pal},'WorldCover reference',false);
Map.addLayer(map,{min:0,max:4,palette:pal},'Random forest classification');
Map.addLayer(ee.Image().byte().paint(testZone,1,2),{palette:['f5b942']},'Held-out eastern zone',false);
