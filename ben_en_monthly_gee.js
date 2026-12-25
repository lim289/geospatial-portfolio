// Public template: import or draw your own geometry named geometry in Earth Engine.
// The project ROI is withheld; results will differ for other regions.
var roi = geometry;
var collection = 'COPERNICUS/S2_SR_HARMONIZED';
var minObs = 3;
var crs = 'EPSG:32648';
var grid = 10;

// Mask cloud, shadow, cirrus, snow and unclassified pixels. Keep only SCL
// vegetation, non-vegetated and water classes. B4/B8 are 10 m; SCL is 20 m.
function maskAndNDVI(image) {
  var scl = image.select('SCL');
  var mask = scl.eq(4).or(scl.eq(5)).or(scl.eq(6));
  var sr = image.select(['B2','B3','B4','B8'])
    .multiply(0.0001).updateMask(mask);
  var red = sr.select('B4');
  var nir = sr.select('B8');
  var sum = nir.add(red);
  var ndvi = nir.subtract(red).divide(sum)
    .updateMask(sum.gt(0)).rename('NDVI');
  return sr.addBands(ndvi).copyProperties(image, ['system:time_start']);
}





// Monthly sensitivity: common observation footprint, not annual independent means.
function monthlyPair(month) {
  var startA=ee.Date.fromYMD(2025, month, 1);
  var startB=ee.Date.fromYMD(2026, month, 1);
  function monthNDVI(start) {
    var c=ee.ImageCollection(collection).filterBounds(roi)
      .filterDate(start,start.advance(1,'month'))
      .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',80)).map(maskAndNDVI).select('NDVI');
    return c.median().clip(roi);
  }
  var a=monthNDVI(startA), b=monthNDVI(startB);
  var common=a.mask().unmask(0,false).and(b.mask().unmask(0,false)).clip(roi).rename('coverage');
  var a2=a.updateMask(common).rename('a');
  var b2=b.updateMask(common).rename('b');
  var d=b2.subtract(a2).rename('delta');
  var means=ee.Image.cat([a2,b2,d,common]).reduceRegion({reducer:ee.Reducer.mean(),geometry:roi,crs:'EPSG:32648',scale:30,maxPixels:1e8,tileScale:4});
  return ee.Dictionary(means).set('month',month);
}
ee.List([2,3,4]).map(monthlyPair).evaluate(function(result,error) {
  print('MONTHLY_COMMON_30M',error || JSON.stringify(result));
});

