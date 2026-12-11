function z(v,n='value'){if(!v||typeof v!=='object'||!Number.isFinite(v.re)||!Number.isFinite(v.im))throw new TypeError(n+' must have finite re and im components');return {re:v.re,im:v.im};}
function out(re,im){if(!Number.isFinite(re)||!Number.isFinite(im))throw new RangeError('Complex operation exceeded finite numeric range');return Object.freeze({re,im});}
export function complexNumber(re=0,im=0){return out(re,im);}
export function complexAdd(a,b){a=z(a,'left');b=z(b,'right');return out(a.re+b.re,a.im+b.im);}
export function complexMultiply(a,b){a=z(a,'left');b=z(b,'right');return out(a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re);}
export function complexDivide(a,b){a=z(a,'left');b=z(b,'right');if(b.re===0&&b.im===0)throw new RangeError('Division by zero complex number');let re,im;if(Math.abs(b.re)>=Math.abs(b.im)){const r=b.im/b.re,d=b.re+b.im*r;re=(a.re+a.im*r)/d;im=(a.im-a.re*r)/d;}else{const r=b.re/b.im,d=b.im+b.re*r;re=(a.re*r+a.im)/d;im=(a.im*r-a.re)/d;}return out(re,im);}
export function complexMagnitude(v){v=z(v);const n=Math.hypot(v.re,v.im);if(!Number.isFinite(n))throw new RangeError('Complex magnitude exceeded finite numeric range');return n;}
export function complexConjugate(v){v=z(v);return out(v.re,-v.im);}
