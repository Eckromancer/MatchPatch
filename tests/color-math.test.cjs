const {test}=require('node:test');
const assert=require('node:assert/strict');
const {rgbToLab,deltaE00}=require('../color-math.js');
// Selected published numerical reference vectors, including hue-wrap and zero-chroma cases.
// Sharma, Wu & Dalal: https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/dataNprograms/ciede2000testdata.txt
const vectors=`
50 2.6772 -79.7751 50 0 -82.7485 2.0425
50 3.1571 -77.2803 50 0 -82.7485 2.8615
50 2.8361 -74.0200 50 0 -82.7485 3.4412
50 -1.3802 -84.2814 50 0 -82.7485 1.0000
50 -1.1848 -84.8006 50 0 -82.7485 1.0000
50 -.9009 -85.5211 50 0 -82.7485 1.0000
50 0 0 50 -1 2 2.3669
50 -1 2 50 0 0 2.3669
50 2.4900 -.0010 50 -2.4900 .0009 7.1792
50 2.4900 -.0010 50 -2.4900 .0010 7.1792
50 2.4900 -.0010 50 -2.4900 .0011 7.2195
50 2.4900 -.0010 50 -2.4900 .0012 7.2195
50 -.0010 2.4900 50 .0009 -2.4900 4.8045
50 -.0010 2.4900 50 .0010 -2.4900 4.8045
50 -.0010 2.4900 50 .0011 -2.4900 4.7461
50 2.5 0 50 0 -2.5 4.3065
60.2574 -34.0099 36.2677 60.4626 -34.1751 39.4387 1.2644
63.0109 -31.0961 -5.8663 62.8187 -29.7946 -4.0864 1.2630
61.2901 3.7196 -5.3901 61.4292 2.2480 -4.9620 1.8731
35.0831 -44.1164 3.7933 35.0232 -40.0716 1.5901 1.8645
22.7233 20.0904 -46.6940 23.0331 14.9730 -42.5619 2.0373
36.4612 47.8580 18.3852 36.2715 50.5065 21.2231 1.4146
90.8027 -2.0831 1.4410 91.1528 -1.6435 .0447 1.4441
90.9257 -.5406 -.9208 88.6381 -.8985 -.7239 1.5381
6.7747 -.2908 -2.4247 5.8714 -.0985 -2.2286 .6377
2.0776 .0795 -1.1350 .9033 -.0636 -.5514 .9082
`.trim().split('\n').map(row=>row.trim().split(/\s+/).map(Number));
test('CIEDE2000 agrees with 26 published reference vectors within rounding precision',()=>{
  for(const [i,row] of vectors.entries()){
    const a=row.slice(0,3),b=row.slice(3,6),expected=row[6];
    assert.ok(Math.abs(deltaE00(a,b)-expected)<=.00005,`Vector ${i+1}: ${deltaE00(a,b)} vs ${expected}`);
    assert.ok(Math.abs(deltaE00(a,b)-deltaE00(b,a))<1e-10);
    assert.equal(deltaE00(a,a),0);
  }
});
test('sRGB transfer and D65 matrix map black, white and primary red correctly',()=>{
  assert.deepEqual(rgbToLab({r:0,g:0,b:0}),[0,0,0]);
  const white=rgbToLab({r:255,g:255,b:255});assert.ok(Math.abs(white[0]-100)<.001);assert.ok(Math.abs(white[1])<.001);assert.ok(Math.abs(white[2])<.001);
  const red=rgbToLab({r:255,g:0,b:0});[53.2408,80.0925,67.2032].forEach((v,i)=>assert.ok(Math.abs(red[i]-v)<.001));
});
