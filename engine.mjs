export function preprocess(flux,m){
 const n=flux.length,mag=new Float64Array(n);
 // Compute half the real-input DFT and mirror its magnitude.
 for(let k=0;k<=Math.floor(n/2);k++){
  const angle=-2*Math.PI*k/n,cr=Math.cos(angle),ci=Math.sin(angle);let re=0,im=0,wr=1,wi=0;
  for(let j=0;j<n;j++){re+=flux[j]*wr;im+=flux[j]*wi;const nr=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=nr;}
  mag[k]=Math.hypot(re,im);if(k)mag[n-k]=mag[k];
 }
 const smooth=new Float64Array(n);
 for(let i=0;i<n;i++){
  const start=i<10?0:i>=n-10?n-21:i-10,row=i<10?i:i>=n-10?i-(n-21):10;
  for(let j=0;j<21;j++)smooth[i]+=m.smooth[row][j]*mag[start+j];
 }
 let norm=Math.hypot(...smooth);if(norm<10*Number.EPSILON)norm=1;
 return Array.from(smooth,(v,i)=>[(v/norm-m.center[i])/m.scale[i]]);
}
export function predict(flux,m){
 if(flux.length!==3197||!flux.every(Number.isFinite))throw Error('Provide exactly 3,197 finite brightness values.');
 let x=preprocess(flux,m);
 for(const l of m.layers){const c=l.config,w=l.weights;
  if(l.type==='InputLayer')continue;
  if(l.type==='Conv1D'){
   const pad=Math.floor(c.kernel_size[0]/2);
   x=x.map((_,i)=>Array.from({length:c.filters},(_,f)=>{
    let v=w[1][f];for(let k=0;k<c.kernel_size[0];k++){const src=x[i+k-pad];if(src)for(let ch=0;ch<src.length;ch++)v+=src[ch]*w[0][k][ch][f];}return Math.fround(Math.max(0,v));
   }));
  }else if(l.type==='MaxPooling1D'){
   const size=c.pool_size[0],stride=c.strides[0],count=Math.ceil(x.length/stride),left=Math.floor(Math.max(0,(count-1)*stride+size-x.length)/2);
   x=Array.from({length:count},(_,i)=>x[0].map((_,ch)=>{let v=-Infinity;for(let k=0;k<size;k++){const src=x[i*stride-left+k];if(src)v=Math.max(v,src[ch]);}return v;}));
  }else if(l.type==='Flatten')x=x.flat();
  else if(l.type==='Dense'){
   let y=w[1].map((b,j)=>{let v=b;for(let i=0;i<x.length;i++)v+=x[i]*w[0][i][j];return Math.fround(v);});
   if(c.activation==='softmax'){const mx=Math.max(...y);y=y.map(v=>Math.exp(v-mx));const sum=y.reduce((a,b)=>a+b,0);y=y.map(v=>Math.fround(v/sum));}
   else if(c.activation==='sigmoid')y=y.map(v=>1/(1+Math.exp(-v)));
   else throw Error('Unsupported dense activation');x=y;
  }else throw Error('Unsupported layer: '+l.type);
 }
 if(!Number.isFinite(x[0]))throw Error('These values exceed the supported numeric range. Check your input data.');
 return x[0];
}
export function parseLightCurve(text) {
 const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).filter(s => s.trim() && !s.trim().startsWith('#'));
 const delimiter = lines[0]?.includes(';') ? ';' : lines[0]?.includes('\t') ? '\t' : ',';
 const rows = lines.map(s => s.split(delimiter).map(v => v.trim().replace(/^"|"$/g, '')));
 const isNumber = v => v !== '' && Number.isFinite(Number(v));
 let headers = [];
 if (rows[0]?.some(v => v !== '' && !isNumber(v))) headers = rows.shift().map(v => v.toLowerCase());
 let values, time, timeLabel = 'Time (sample index)', fluxLabel = 'Flux (CSV units)';
 if (rows.length === 1) {
  values = rows[0];
  if (values.length === 3198 && (headers[0] === 'label' || ['1', '2'].includes(values[0]))) values = values.slice(1);
 } else if (rows.every(r => r.length === 1)) {
  values = rows.flat();
 } else {
  let fluxIndex = headers.findIndex(h => /^(flux|brightness|pdcsap_flux|sap_flux)(\b|[_ (\[])/.test(h) && !/err|uncert|quality/.test(h));
  let timeIndex = headers.findIndex(h => /^(time|timestamp|bjd|bkjd|jd|mjd)(\b|[_ (\[])/.test(h));
  if (!headers.length && rows.every(r => r.length === 2)) { timeIndex = 0; fluxIndex = 1; }
  if (fluxIndex < 0 || timeIndex < 0) throw Error('Use columns named time and flux, or upload a single row or column of flux values.');
  if (rows.some(r => !isNumber(r[timeIndex]) || !isNumber(r[fluxIndex]))) throw Error('The time or flux column has missing or non-numeric values.');
  const ordered = rows.map(r => [Number(r[timeIndex]), r[fluxIndex]]).sort((a, b) => a[0] - b[0]);
  time = ordered.map(r => r[0]); values = ordered.map(r => r[1]);
  const steps = time.slice(1).map((v, i) => v - time[i]);
  if (steps.some(v => v <= 0)) throw Error('Each flux measurement needs a unique time value.');
  const median = [...steps].sort((a,b) => a-b)[Math.floor(steps.length / 2)];
  if (steps.some(v => Math.abs(v - median) > Math.max(median * .05, 1e-8))) throw Error('This light curve has gaps or uneven time intervals. The model needs evenly spaced measurements.');
  const h = headers[timeIndex] || '';
  timeLabel = /bjd|bkjd|mjd|^jd$|days|\(d\)|\[d\]|_d$/.test(h) ? 'Time (days)' : /seconds|\(s\)|\[s\]|_s$/.test(h) ? 'Time (seconds)' : /hours|\(h\)|\[h\]|_h$/.test(h) ? 'Time (hours)' : 'Time (CSV units)';
 }
 if (!values?.length || values.some(v => !isNumber(v))) throw Error('The CSV contains missing or non-numeric flux values.');
 const flux = values.map(Number);
 if (flux.length !== 3197) throw Error(`This model needs 3,197 flux measurements. Your file has ${flux.length.toLocaleString()}.`);
 return { flux, time, timeLabel, fluxLabel };
}
export function parseCSV(text) { return parseLightCurve(text).flux; }
