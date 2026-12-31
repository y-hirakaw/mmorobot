(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var bl={gaId:`G-K0HG63CJRV`,host:`y-hirakaw.github.io`,minutes:[1,3,10,30]},Tr=`mmorobot.track`,yl=window,e=()=>{try{return localStorage.getItem(Tr)}catch{return null}},i=e()?e()!==`off`:navigator.globalPrivacyControl!==!0,a=null,o=new Set,s=()=>!!bl.gaId&&location.hostname===bl.host,c=()=>i;function l(){if(a||!i||!s())return;yl.dataLayer=yl.dataLayer??[],a=function(){yl.dataLayer.push(arguments)},a(`js`,new Date),a(`config`,bl.gaId,{allow_google_signals:!1,allow_ad_personalization_signals:!1});let e=document.createElement(`script`);e.async=!0,e.src=`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(bl.gaId)}`,document.head.append(e)}function u(e,t={}){i&&a?.(`event`,e,t)}function d(e,t={}){o.has(e)||(o.add(e),u(e,t))}var f=0;l(),addEventListener(`error`,e=>d(`js_error`,{message:String(e.message).slice(0,90)})),addEventListener(`click`,e=>{let t=e.target.closest?.(`a[data-feedback]`)?.dataset.feedback;t&&u(`feedback_${t}`)},!0);var p=1e3,m=1001,h=1002,g=1003,_=1004,v=1005,y=1006,b=1007,x=1008,S=1009,C=1010,w=1011,T=1012,E=1013,D=1014,O=1015,ee=1016,k=1017,A=1018,te=1020,ne=35902,re=35899,j=1021,ie=1022,ae=1023,oe=1026,se=1027,ce=1028,le=1029,ue=1030,de=1031,fe=1033,pe=33776,me=33777,he=33778,ge=33779,_e=35840,ve=35841,ye=35842,be=35843,xe=36196,Se=37492,Ce=37496,we=37488,Te=37489,Ee=37490,et=37491,tt=37808,nt=37809,rt=37810,it=37811,at=37812,ot=37813,st=37814,ct=37815,lt=37816,ut=37817,dt=37818,ft=37819,pt=37820,M=37821,mt=36492,ht=36494,gt=36495,N=36283,_t=36284,vt=36285,yt=36286,bt=2300,xt=2301,St=2302,Ct=2303,wt=2400,Tt=2401,Et=2402,en=3200,tn=`srgb`,nn=`srgb-linear`,rn=`linear`,an=`srgb`,on=7680,sn=35044,cn=35048,ln=2e3;function un(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}var dn={};function fn(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function pn(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function P(...e){e=pn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function F(...e){e=pn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function mn(...e){let t=e.join(` `);t in dn||(dn[t]=!0,P(...e))}var hn={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},gn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},_n=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),vn=1234567,yn=Math.PI/180,bn=180/Math.PI;function xn(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(_n[e&255]+_n[e>>8&255]+_n[e>>16&255]+_n[e>>24&255]+`-`+_n[t&255]+_n[t>>8&255]+`-`+_n[t>>16&15|64]+_n[t>>24&255]+`-`+_n[n&63|128]+_n[n>>8&255]+`-`+_n[n>>16&255]+_n[n>>24&255]+_n[r&255]+_n[r>>8&255]+_n[r>>16&255]+_n[r>>24&255]).toLowerCase()}function Sn(e,t,n){return Math.max(t,Math.min(n,e))}function Cn(e,t){return(e%t+t)%t}function wn(e,t,n){return(1-n)*e+n*t}function Tn(e){return 2**Math.floor(Math.log2(e))}function En(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function er(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=En(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function tr(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=En(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var nr={DEG2RAD:yn,RAD2DEG:bn,generateUUID:xn,clamp:Sn,euclideanModulo:Cn,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:wn,damp:function(e,t,n,r){return wn(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(Cn(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(vn=e);let t=vn+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*yn},radToDeg:function(e){return e*bn},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:Tn,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:P(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:tr,denormalize:er},I=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Sn(this.x,e.x,t.x),this.y=Sn(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Sn(this.x,e,t),this.y=Sn(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Sn(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Sn(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},rr=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:P(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0):(this._x=0,this._y=-e.z,this._z=e.y)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x),this._w=n,this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Sn(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},L=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ar.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ar.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Sn(this.x,e.x,t.x),this.y=Sn(this.y,e.y,t.y),this.z=Sn(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Sn(this.x,e,t),this.y=Sn(this.y,e,t),this.z=Sn(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Sn(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ir.copy(this).projectOnVector(e),this.sub(ir)}reflect(e){return this.sub(ir.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Sn(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ir=new L,ar=new rr,or=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return mn(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(sr.makeScale(e,t)),this}rotate(e){return mn(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(sr.makeRotation(-e)),this}translate(e,t){return mn(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(sr.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},sr=new or,cr=new or().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),lr=new or().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),ur=function(){let e={enabled:!0,workingColorSpace:nn,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=dr(e.r),e.g=dr(e.g),e.b=dr(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=fr(e.r),e.g=fr(e.g),e.b=fr(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?rn:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[nn]:{primaries:t,whitePoint:r,transfer:rn,toXYZ:cr,fromXYZ:lr,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:tn},outputColorSpaceConfig:{drawingBufferColorSpace:tn}},[tn]:{primaries:t,whitePoint:r,transfer:an,toXYZ:cr,fromXYZ:lr,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:tn}}}),e}();function dr(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function fr(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var pr,mr=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{pr===void 0&&(pr=un(`canvas`)),pr.width=e.width,pr.height=e.height;let t=pr.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=pr}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=un(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=dr(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(dr(t[e]/255)*255):t[e]=dr(t[e]);return{data:t,width:e.width,height:e.height}}return P(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},hr=0,gr=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:hr++}),this.uuid=xn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(_r(r[t].image)):e.push(_r(r[t]))}else e=_r(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function _r(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?mr.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(P(`Texture: Unable to serialize Texture.`),{})}var vr=0,yr=new L,br=class e extends gn{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=m,i=m,a=y,o=x,s=ae,c=S,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:vr++}),this.uuid=xn(),this.name=``,this.source=new gr(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new I(0,0),this.repeat=new I(1,1),this.center=new I(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new or,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(yr).x}get height(){return this.source.getSize(yr).y}get depth(){return this.source.getSize(yr).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){P(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?P(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case p:e.x-=Math.floor(e.x);break;case m:e.x=e.x<0?0:1;break;case h:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case p:e.y-=Math.floor(e.y);break;case m:e.y=e.y<0?0:1;break;case h:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};br.DEFAULT_IMAGE=null,br.DEFAULT_MAPPING=300,br.DEFAULT_ANISOTROPY=1;var xr=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=Sn(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=e.elements,o=a[0],s=a[4],c=a[8],l=a[1],u=a[5],d=a[9],f=a[2],p=a[6],m=a[10];if(Math.abs(s-l)<.01&&Math.abs(c-f)<.01&&Math.abs(d-p)<.01){if(Math.abs(s+l)<.1&&Math.abs(c+f)<.1&&Math.abs(d+p)<.1&&Math.abs(o+u+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let e=(o+1)/2,a=(u+1)/2,h=(m+1)/2,g=(s+l)/4,_=(c+f)/4,v=(d+p)/4;return e>a&&e>h?e<.01?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=g/n,i=_/n):a>h?a<.01?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(a),n=g/r,i=v/r):h<.01?(r=n=.707106781,i=0):(i=Math.sqrt(h),n=_/i,r=v/i),this.set(n,r,i,t),this}let h=Math.sqrt((p-d)*(p-d)+(c-f)*(c-f)+(l-s)*(l-s));return Math.abs(h)<.001&&(h=1),this.x=(p-d)/h,this.y=(c-f)/h,this.z=(l-s)/h,this.w=Math.acos((o+u+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Sn(this.x,e.x,t.x),this.y=Sn(this.y,e.y,t.y),this.z=Sn(this.z,e.z,t.z),this.w=Sn(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Sn(this.x,e,t),this.y=Sn(this.y,e,t),this.z=Sn(this.z,e,t),this.w=Sn(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Sn(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Sr=class extends gn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:y,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new xr(0,0,e,t),this.scissorTest=!1,this.viewport=new xr(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new br({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:y,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new gr(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},Cr=class extends Sr{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},wr=class extends br{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=g,this.minFilter=g,this.wrapR=m,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},t=class extends br{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=g,this.minFilter=g,this.wrapR=m,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},Er=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1)):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2)),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/ei.setFromMatrixColumn(e,0).length(),i=1/ei.setFromMatrixColumn(e,1).length(),a=1/ei.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(ni,e,ri)}lookAt(e,t,n){let r=this.elements;return oi.subVectors(e,t),oi.lengthSq()===0&&(oi.z=1),oi.normalize(),ii.crossVectors(n,oi),ii.lengthSq()===0&&(Math.abs(n.z)===1?oi.x+=1e-4:oi.z+=1e-4,oi.normalize(),ii.crossVectors(n,oi)),ii.normalize(),ai.crossVectors(oi,ii),r[0]=ii.x,r[4]=ai.x,r[8]=oi.x,r[1]=ii.y,r[5]=ai.y,r[9]=oi.y,r[2]=ii.z,r[6]=ai.z,r[10]=oi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],ee=r[2],k=r[6],A=r[10],te=r[14],ne=r[3],re=r[7],j=r[11],ie=r[15];return i[0]=a*x+o*T+s*ee+c*ne,i[4]=a*S+o*E+s*k+c*re,i[8]=a*C+o*D+s*A+c*j,i[12]=a*w+o*O+s*te+c*ie,i[1]=l*x+u*T+d*ee+f*ne,i[5]=l*S+u*E+d*k+f*re,i[9]=l*C+u*D+d*A+f*j,i[13]=l*w+u*O+d*te+f*ie,i[2]=p*x+m*T+h*ee+g*ne,i[6]=p*S+m*E+h*k+g*re,i[10]=p*C+m*D+h*A+g*j,i[14]=p*w+m*O+h*te+g*ie,i[3]=_*x+v*T+y*ee+b*ne,i[7]=_*S+v*E+y*k+b*re,i[11]=_*C+v*D+y*A+b*j,i[15]=_*w+v*O+y*te+b*ie,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,ee=_*O-v*D+y*E+b*T-x*w+S*C;if(ee===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let k=1/ee;return e[0]=(o*O-s*D+c*E)*k,e[1]=(r*D-n*O-i*E)*k,e[2]=(m*S-h*x+g*b)*k,e[3]=(d*x-u*S-f*b)*k,e[4]=(s*T-a*O-c*w)*k,e[5]=(t*O-r*T+i*w)*k,e[6]=(h*y-p*S-g*v)*k,e[7]=(l*S-d*y+f*v)*k,e[8]=(a*D-o*T+c*C)*k,e[9]=(n*T-t*D-i*C)*k,e[10]=(p*x-m*y+g*_)*k,e[11]=(u*y-l*x-f*_)*k,e[12]=(o*w-a*E-s*C)*k,e[13]=(t*E-n*w+r*C)*k,e[14]=(m*v-p*b-h*_)*k,e[15]=(l*b-u*v+d*_)*k,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=ei.set(r[0],r[1],r[2]).length(),o=ei.set(r[4],r[5],r[6]).length(),s=ei.set(r[8],r[9],r[10]).length();i<0&&(a=-a),ti.copy(this);let c=1/a,l=1/o,u=1/s;return ti.elements[0]*=c,ti.elements[1]*=c,ti.elements[2]*=c,ti.elements[4]*=l,ti.elements[5]*=l,ti.elements[6]*=l,ti.elements[8]*=u,ti.elements[9]*=u,ti.elements[10]*=u,t.setFromRotationMatrix(ti),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=ln,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=ln,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},ei=new L,ti=new Er,ni=new L(0,0,0),ri=new L(1,1,1),ii=new L,ai=new L,oi=new L,si=new Er,ci=new rr,li=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(Sn(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-Sn(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(Sn(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-Sn(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(Sn(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-Sn(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:P(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return si.makeRotationFromQuaternion(e),this.setFromRotationMatrix(si,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return ci.setFromEuler(this),this.setFromQuaternion(ci,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};li.DEFAULT_ORDER=`XYZ`;var ui=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},di=0,fi=new L,pi=new rr,mi=new Er,hi=new L,gi=new L,_i=new L,vi=new rr,yi=new L(1,0,0),bi=new L(0,1,0),xi=new L(0,0,1),Si={type:`added`},Ci={type:`removed`},wi={type:`childadded`,child:null},Ti={type:`childremoved`,child:null},Ei=!0,ea=!0,ta=class e extends gn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:di++}),this.uuid=xn(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new L,n=new li,r=new rr,i=new L(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Er},normalMatrix:{value:new or}}),this.matrix=new Er,this.matrixWorld=new Er,this.matrixAutoUpdate=Ei,this.matrixWorldAutoUpdate=ea,this.matrixWorldNeedsUpdate=!1,this.layers=new ui,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return pi.setFromAxisAngle(e,t),this.quaternion.multiply(pi),this}rotateOnWorldAxis(e,t){return pi.setFromAxisAngle(e,t),this.quaternion.premultiply(pi),this}rotateX(e){return this.rotateOnAxis(yi,e)}rotateY(e){return this.rotateOnAxis(bi,e)}rotateZ(e){return this.rotateOnAxis(xi,e)}translateOnAxis(e,t){return fi.copy(e).applyQuaternion(this.quaternion),this.position.add(fi.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(yi,e)}translateY(e){return this.translateOnAxis(bi,e)}translateZ(e){return this.translateOnAxis(xi,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(mi.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?hi.copy(e):hi.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),gi.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?mi.lookAt(gi,hi,this.up):mi.lookAt(hi,gi,this.up),this.quaternion.setFromRotationMatrix(mi),r&&(mi.extractRotation(r.matrixWorld),pi.setFromRotationMatrix(mi),this.quaternion.premultiply(pi.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?F(`Object3D.add: object can't be added as a child of itself.`,e):e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Si),wi.child=e,this.dispatchEvent(wi),wi.child=null):F(`Object3D.add: object not an instance of THREE.Object3D.`,e),this}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Ci),Ti.child=e,this.dispatchEvent(Ti),Ti.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),mi.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),mi.multiply(e.parent.matrixWorld)),e.applyMatrix4(mi),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Si),wi.child=e,this.dispatchEvent(wi),wi.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(gi,e,_i),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(gi,vi,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return mn(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),Ei}static set DEFAULT_MATRIX_AUTO_UPDATE(e){mn(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),Ei=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return mn(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),ea}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){mn(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),ea=e}};ta.DEFAULT_UP=new L(0,1,0);var na=class extends ta{constructor(){super(),this.isGroup=!0,this.type=`Group`}},ra={type:`move`},ia=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new na,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new na,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new L,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new L),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new na,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new L,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new L,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(ra)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new na;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},aa={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},oa={h:0,s:0,l:0},sa={h:0,s:0,l:0};function ca(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var R=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){return t===void 0&&n===void 0?e&&e.isColor?this.copy(e):typeof e==`number`?this.setHex(e):typeof e==`string`&&this.setStyle(e):this.setRGB(e,t,n),this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=tn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ur.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=ur.workingColorSpace){return this.r=e,this.g=t,this.b=n,ur.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=ur.workingColorSpace){if(e=Cn(e,1),t=Sn(t,0,1),n=Sn(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=ca(i,r,e+1/3),this.g=ca(i,r,e),this.b=ca(i,r,e-1/3)}return ur.colorSpaceToWorking(this,r),this}setStyle(e,t=tn){function n(t){t!==void 0&&parseFloat(t)<1&&P(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:P(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);P(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=tn){let n=aa[e.toLowerCase()];return n===void 0?P(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=dr(e.r),this.g=dr(e.g),this.b=dr(e.b),this}copyLinearToSRGB(e){return this.r=fr(e.r),this.g=fr(e.g),this.b=fr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=tn){return ur.workingToColorSpace(la.copy(this),e),Math.round(Sn(la.r*255,0,255))*65536+Math.round(Sn(la.g*255,0,255))*256+Math.round(Sn(la.b*255,0,255))}getHexString(e=tn){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ur.workingColorSpace){ur.workingToColorSpace(la.copy(this),t);let n=la.r,r=la.g,i=la.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=ur.workingColorSpace){return ur.workingToColorSpace(la.copy(this),t),e.r=la.r,e.g=la.g,e.b=la.b,e}getStyle(e=tn){ur.workingToColorSpace(la.copy(this),e);let t=la.r,n=la.g,r=la.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(oa),this.setHSL(oa.h+e,oa.s+t,oa.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(oa),e.getHSL(sa),oa.s===0&&(oa.h=sa.h),sa.s===0&&(sa.h=oa.h);let n=wn(oa.h,sa.h,t),r=wn(oa.s,sa.s,t),i=wn(oa.l,sa.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},la=new R;R.NAMES=aa;var ua=class e{constructor(e,t=1,n=1e3){this.isFog=!0,this.name=``,this.color=new R(e),this.near=t,this.far=n}clone(){return new e(this.color,this.near,this.far)}toJSON(){return{type:`Fog`,name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},da=class extends ta{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new li,this.environmentIntensity=1,this.environmentRotation=new li,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},fa=new L,pa=new L,ma=new L,ha=new L,ga=new L,_a=new L,va=new L,ya=new L,ba=new L,xa=new L,Sa=new xr,Ca=new xr,wa=new xr,Ta=class e{constructor(e=new L,t=new L,n=new L){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),fa.subVectors(e,t),r.cross(fa);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){fa.subVectors(r,t),pa.subVectors(n,t),ma.subVectors(e,t);let a=fa.dot(fa),o=fa.dot(pa),s=fa.dot(ma),c=pa.dot(pa),l=pa.dot(ma),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,ha)!==null&&ha.x>=0&&ha.y>=0&&ha.x+ha.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,ha)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,ha.x),s.addScaledVector(a,ha.y),s.addScaledVector(o,ha.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return Sa.setScalar(0),Ca.setScalar(0),wa.setScalar(0),Sa.fromBufferAttribute(e,t),Ca.fromBufferAttribute(e,n),wa.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Sa,i.x),a.addScaledVector(Ca,i.y),a.addScaledVector(wa,i.z),a}static isFrontFacing(e,t,n,r){return fa.subVectors(n,t),pa.subVectors(e,t),fa.cross(pa).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return fa.subVectors(this.c,this.b),pa.subVectors(this.a,this.b),fa.cross(pa).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;ga.subVectors(r,n),_a.subVectors(i,n),ya.subVectors(e,n);let s=ga.dot(ya),c=_a.dot(ya);if(s<=0&&c<=0)return t.copy(n);ba.subVectors(e,r);let l=ga.dot(ba),u=_a.dot(ba);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(ga,a);xa.subVectors(e,i);let f=ga.dot(xa),p=_a.dot(xa);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(_a,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return va.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(va,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(ga,a).addScaledVector(_a,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Ea=class{constructor(e=new L(1/0,1/0,1/0),t=new L(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(to.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(to.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=to.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,to):to.fromBufferAttribute(r,t),to.applyMatrix4(e.matrixWorld),this.expandByPoint(to);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),no.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),no.copy(e.boundingBox)),no.applyMatrix4(e.matrixWorld),this.union(no)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,to),to.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(lo),uo.subVectors(this.max,lo),ro.subVectors(e.a,lo),io.subVectors(e.b,lo),ao.subVectors(e.c,lo),!ho(mo,ro,io,ao,uo)))return!1;oo.subVectors(io,ro),so.subVectors(ao,io),co.subVectors(ro,ao);let t=[0,-oo.z,oo.y,0,-so.z,so.y,0,-co.z,co.y,oo.z,0,-oo.x,so.z,0,-so.x,co.z,0,-co.x,-oo.y,oo.x,0,-so.y,so.x,0,-co.y,co.x,0];return ho(t,ro,io,ao,uo)?(fo.crossVectors(oo,so),t=[fo.x,fo.y,fo.z],ho(t,ro,io,ao,uo)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,to).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(to).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(eo[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),eo[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),eo[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),eo[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),eo[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),eo[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),eo[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),eo[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(eo)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},eo=[new L,new L,new L,new L,new L,new L,new L,new L],to=new L,no=new Ea,ro=new L,io=new L,ao=new L,oo=new L,so=new L,co=new L,lo=new L,uo=new L,fo=new L,po=new L,mo=[1,0,0,0,1,0,0,0,1];function ho(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){po.fromArray(e,a);let o=i.x*Math.abs(po.x)+i.y*Math.abs(po.y)+i.z*Math.abs(po.z),s=t.dot(po),c=n.dot(po),l=r.dot(po);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var go=new L,_o=new I,vo=0,yo=class extends gn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:vo++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=sn,this.updateRanges=[],this.gpuType=O,this.version=0,this._normalizationScale=e===void 0?void 0:En(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)_o.fromBufferAttribute(this,t),_o.applyMatrix3(e),this.setXY(t,_o.x,_o.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)go.fromBufferAttribute(this,t),go.applyMatrix3(e),this.setXYZ(t,go.x,go.y,go.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)go.fromBufferAttribute(this,t),go.applyMatrix4(e),this.setXYZ(t,go.x,go.y,go.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)go.fromBufferAttribute(this,t),go.applyNormalMatrix(e),this.setXYZ(t,go.x,go.y,go.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)go.fromBufferAttribute(this,t),go.transformDirection(e),this.setXYZ(t,go.x,go.y,go.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?er(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?tr(e,this.array):Math.round(e*t)}},bo=class extends yo{constructor(e,t,n){super(new Uint16Array(e),t,n)}},xo=class extends yo{constructor(e,t,n){super(new Uint32Array(e),t,n)}},So=class extends yo{constructor(e,t,n){super(new Float32Array(e),t,n)}},Co=new Ea,wo=new L,To=new L,Eo=class{constructor(e=new L,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Co.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?e.makeEmpty():(e.set(this.center,this.center),e.expandByScalar(this.radius)),e}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;wo.subVectors(e,this.center);let t=wo.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(wo,n/e),this.radius+=n}return this}union(e){return e.isEmpty()||(this.isEmpty()?this.copy(e):this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(To.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(wo.copy(e.center).add(To)),this.expandByPoint(wo.copy(e.center).sub(To)))),this}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},es=0,ts=new Er,ns=new ta,rs=new L,is=new Ea,as=new Ea,os=new L,ss=new L,cs=new L,ls=class e extends gn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:es++}),this.uuid=xn(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(function(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}(e)?xo:bo)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new or().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return ts.makeRotationFromQuaternion(e),this.applyMatrix4(ts),this}rotateX(e){return ts.makeRotationX(e),this.applyMatrix4(ts),this}rotateY(e){return ts.makeRotationY(e),this.applyMatrix4(ts),this}rotateZ(e){return ts.makeRotationZ(e),this.applyMatrix4(ts),this}translate(e,t,n){return ts.makeTranslation(e,t,n),this.applyMatrix4(ts),this}scale(e,t,n){return ts.makeScale(e,t,n),this.applyMatrix4(ts),this}lookAt(e){return ns.lookAt(e),ns.updateMatrix(),this.applyMatrix4(ns.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(rs).negate(),this.translate(rs.x,rs.y,rs.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new So(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&P(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ea);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)F(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new L(-1/0,-1/0,-1/0),new L(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];is.setFromBufferAttribute(n),this.morphTargetsRelative?(ss.addVectors(this.boundingBox.min,is.min),cs.addVectors(this.boundingBox.max,is.max),this.boundingBox.expandByPoint(ss),this.boundingBox.expandByPoint(cs)):(this.boundingBox.expandByPoint(is.min),this.boundingBox.expandByPoint(is.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&F(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Eo);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)F(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new L,1/0);else if(e){let n=this.boundingSphere.center;if(is.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];as.setFromBufferAttribute(n),this.morphTargetsRelative?(ss.addVectors(is.min,as.min),cs.addVectors(is.max,as.max),is.expandByPoint(ss),is.expandByPoint(cs)):(is.expandByPoint(as.min),is.expandByPoint(as.max))}is.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)os.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(os));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)os.fromBufferAttribute(a,t),o&&(rs.fromBufferAttribute(e,t),os.add(rs)),r=Math.max(r,n.distanceToSquared(os))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&F(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){F(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new yo(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new L,s[e]=new L;let l=new L,u=new L,d=new L,f=new I,p=new I,m=new I,h=new L,g=new L;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new L,b=new L,x=new L,S=new L;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new yo(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new L,i=new L,a=new L,o=new L,s=new L,c=new L,l=new L,u=new L;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)os.fromBufferAttribute(e,t),os.normalize(),e.setXYZ(t,os.x,os.y,os.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new yo(a,r,i)}if(this.index===null)return P(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},us=new L,ds=new L,fs=new or,ps=class{constructor(e=new L(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=us.subVectors(n,t).cross(ds.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(us),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||fs.getNormalMatrix(e),r=this.coplanarPoint(us).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},ms=0,hs=class extends gn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:ms++}),this.uuid=xn(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new R(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=on,this.stencilZFail=on,this.stencilZPass=on,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){P(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?P(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new R().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new ps().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new I().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new I().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},gs=new L,_s=new L,vs=new L,ys=new L,bs=class{constructor(e=new L,t=new L(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,gs)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=gs.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(gs.copy(this.origin).addScaledVector(this.direction,t),gs.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){_s.copy(e).add(t).multiplyScalar(.5),vs.copy(t).sub(e).normalize(),ys.copy(this.origin).sub(_s);let i=e.distanceTo(t)*.5,a=-this.direction.dot(vs),o=ys.dot(this.direction),s=-ys.dot(vs),c=ys.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(_s).addScaledVector(vs,d),f}intersectSphere(e,t){if(e.radius<0)return null;gs.subVectors(e.center,this.origin);let n=gs.dot(this.direction),r=gs.dot(gs)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,gs)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,ee,k,A,te,ne;if(y>=b&&y>=x?(w=s,D=u,k=p,ne=g,s>=0?(S=c,C=l,T=d,E=f,O=m,ee=h,A=_,te=v):(S=l,C=c,T=f,E=d,O=h,ee=m,A=v,te=_)):b>=x?(w=c,D=d,k=m,ne=_,c>=0?(S=l,C=s,T=f,E=u,O=h,ee=p,A=v,te=g):(S=s,C=l,T=u,E=f,O=p,ee=h,A=g,te=v)):(w=l,D=f,k=h,ne=v,l>=0?(S=s,C=c,T=u,E=d,O=p,ee=m,A=g,te=_):(S=c,C=s,T=d,E=u,O=m,ee=p,A=_,te=g)),w===0)return null;let re=S/w,j=C/w,ie=1/w,ae=T-re*D,oe=E-j*D,se=O-re*k,ce=ee-j*k,le=A-re*ne,ue=te-j*ne,de=le*ce-ue*se,fe=ae*ue-oe*le,pe=se*oe-ce*ae;if(r){if(de<0||fe<0||pe<0)return null}else if((de<0||fe<0||pe<0)&&(de>0||fe>0||pe>0))return null;let me=de+fe+pe;if(me===0)return null;let he=ie*(de*D+fe*k+pe*ne);return(me>0?he<0:he>0)?null:this.at(he/me,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},xs=class extends hs{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new R(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new li,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Ss=new Er,Cs=new bs,ws=new Eo,Ts=new L,Es=new L,ec=new L,tc=new L,nc=new L,rc=new L,ic=new L,ac=new I,oc=new I,sc=new I,cc=new xr,lc=new xr,uc=new L,dc=new L,fc=class extends ta{constructor(e=new ls,t=new xs){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){lc.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(cc.fromBufferAttribute(a[e],t),o?lc.addScaledVector(cc,r):lc.addScaledVector(cc.sub(n),r))}n.add(lc)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ws.copy(n.boundingSphere),ws.applyMatrix4(i),Cs.copy(e.ray).recast(e.near),ws.containsPoint(Cs.origin)===!1&&(Cs.intersectSphere(ws,Ts)===null||Cs.origin.distanceToSquared(Ts)>(e.far-e.near)**2)||(Ss.copy(i).invert(),Cs.copy(e.ray).applyMatrix4(Ss),(n.boundingBox===null||Cs.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,Cs)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=pc(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=pc(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=pc(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=pc(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function pc(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,Es),e.getVertexAttribute(`position`,c,ec),e.getVertexAttribute(`position`,l,tc);let u=function(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;dc.copy(s),dc.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(dc);return c<n.near||c>n.far?null:{distance:c,point:dc.clone(),object:e}}(e,t,n,r,Es,ec,tc,uc);if(u){let t=new L;Ta.getBarycoord(uc,Es,ec,tc,t),i&&(e.getVertexAttribute(`uv`,s,ac),e.getVertexAttribute(`uv`,c,oc),e.getVertexAttribute(`uv`,l,sc),u.uv=new I().addScaledVector(ac,t.x).addScaledVector(oc,t.y).addScaledVector(sc,t.z)),a&&(e.getVertexAttribute(`uv1`,s,ac),e.getVertexAttribute(`uv1`,c,oc),e.getVertexAttribute(`uv1`,l,sc),u.uv1=new I().addScaledVector(ac,t.x).addScaledVector(oc,t.y).addScaledVector(sc,t.z)),o&&(e.getVertexAttribute(`normal`,s,nc),e.getVertexAttribute(`normal`,c,rc),e.getVertexAttribute(`normal`,l,ic),u.normal=new L().addScaledVector(nc,t.x).addScaledVector(rc,t.y).addScaledVector(ic,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new L,materialIndex:0};Ta.getNormal(Es,ec,tc,n.normal),u.face=n,u.barycoord=t}return u}var mc=class extends br{constructor(e=null,t=1,n=1,r,i,a,o,s,c=g,l=g,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},hc=class extends yo{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},gc=new Er,_c=new Er,vc=[],yc=new Ea,bc=new Er,xc=new fc,Sc=new Eo,Cc=class extends fc{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new hc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,bc)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Ea),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,gc),yc.copy(e.boundingBox).applyMatrix4(gc),this.boundingBox.union(yc)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Eo),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,gc),Sc.copy(e.boundingSphere).applyMatrix4(gc),this.boundingSphere.union(Sc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(xc.geometry=this.geometry,xc.material=this.material,xc.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Sc.copy(this.boundingSphere),Sc.applyMatrix4(n),e.ray.intersectsSphere(Sc)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,gc),_c.multiplyMatrices(n,gc),xc.matrixWorld=_c,xc.raycast(e,vc);for(let e=0,n=vc.length;e<n;e++){let n=vc[e];n.instanceId=i,n.object=this,t.push(n)}vc.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new hc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new mc(new Float32Array(r*this.count),r,this.count,ce,O));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},wc=new Eo,Tc=new I(.5,.5),Ec=new L,el=class{constructor(e=new ps,t=new ps,n=new ps,r=new ps,i=new ps,a=new ps){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=ln,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),wc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),wc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(wc)}intersectsSprite(e){return wc.center.set(0,0,0),wc.radius=.7071067811865476+Tc.distanceTo(e.center),wc.applyMatrix4(e.matrixWorld),this.intersectsSphere(wc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(Ec.x=r.normal.x>0?e.max.x:e.min.x,Ec.y=r.normal.y>0?e.max.y:e.min.y,Ec.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Ec)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},tl=new Er,nl=class e{constructor(){this.coordinateSystem=ln,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];tl.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new el),n[e].setFromProjectionMatrix(tl,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new el),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},rl=class extends hs{constructor(e){super(),this.isPointsMaterial=!0,this.type=`PointsMaterial`,this.color=new R(0xffffff),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},il=new Er,al=new bs,ol=new Eo,sl=new L,cl=class extends ta{constructor(e=new ls,t=new rl){super(),this.isPoints=!0,this.type=`Points`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ol.copy(n.boundingSphere),ol.applyMatrix4(r),ol.radius+=i,e.ray.intersectsSphere(ol)===!1)return;il.copy(r).invert(),al.copy(e.ray).applyMatrix4(il);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=n.index,l=n.attributes.position;if(c!==null){let n=Math.max(0,a.start),i=Math.min(c.count,a.start+a.count);for(let a=n,o=i;a<o;a++){let n=c.getX(a);sl.fromBufferAttribute(l,n),ll(sl,n,s,r,e,t,this)}}else{let n=Math.max(0,a.start),i=Math.min(l.count,a.start+a.count);for(let a=n,o=i;a<o;a++)sl.fromBufferAttribute(l,a),ll(sl,a,s,r,e,t,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function ll(e,t,n,r,i,a,o){let s=al.distanceSqToPoint(e);if(s<n){let n=new L;al.closestPointToPoint(e,n),n.applyMatrix4(r);let c=i.ray.origin.distanceTo(n);if(c<i.near||c>i.far)return;a.push({distance:c,distanceToRay:Math.sqrt(s),point:n,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var ul=class extends br{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},dl=class extends br{constructor(e,t,n=D,r,i,a,o=g,s=g,c,l=oe,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new gr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},fl=class extends dl{constructor(e,t=D,n=301,r,i,a=g,o=g,s,c=oe){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},pl=class extends br{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},ml=class e extends ls{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new So(c,3)),this.setAttribute(`normal`,new So(l,3)),this.setAttribute(`uv`,new So(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new L;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},hl=class e extends ls{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new L,l=new I;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new So(a,3)),this.setAttribute(`normal`,new So(o,3)),this.setAttribute(`uv`,new So(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},gl=class e extends ls{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new L,_=new L,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new So(u,3)),this.setAttribute(`normal`,new So(d,3)),this.setAttribute(`uv`,new So(f,2));function _(n){let i=p,a=new I,m=new L,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},_l=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){P(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=e-1e-4,r=e+1e-4;n<0&&(n=0),r>1&&(r=1);let i=this.getPoint(n),a=this.getPoint(r),o=t||(i.isVector2?new I:new L);return o.copy(a).sub(i).normalize(),o}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new L,r=[],i=[],a=[],o=new L,s=new Er;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new L)}i[0]=new L,a[0]=new L;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(Sn(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(Sn(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},vl=class extends _l{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new I){let n=Math.PI*2,r=this.aEndAngle-this.aStartAngle,i=Math.abs(r)<2**-52;for(;r<0;)r+=n;for(;r>n;)r-=n;r<2**-52&&(r=i?0:n),this.aClockwise===!0&&!i&&(r===n?r=-n:r-=n);let a=this.aStartAngle+e*r,o=this.aX+this.xRadius*Math.cos(a),s=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=o-this.aX,r=s-this.aY;o=n*e-r*t+this.aX,s=n*t+r*e+this.aY}return t.set(o,s)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},n=class extends vl{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function r(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var xl=new L,Sl=new L,Cl=new r,wl=new r,Tl=new r,El=class extends _l{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new L){let n=this.points,r=n.length,i=(r-+!this.closed)*e,a=Math.floor(i),o=i-a,s,c;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:o===0&&a===r-1&&(a=r-2,o=1),this.closed||a>0?s=n[(a-1)%r]:(Sl.subVectors(n[0],n[1]).add(n[0]),s=Sl);let l=n[a%r],u=n[(a+1)%r];if(this.closed||a+2<r?c=n[(a+2)%r]:(xl.subVectors(n[r-1],n[r-2]).add(n[r-1]),c=xl),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=s.distanceToSquared(l)**+e,n=l.distanceToSquared(u)**+e,r=u.distanceToSquared(c)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),Cl.initNonuniformCatmullRom(s.x,l.x,u.x,c.x,t,n,r),wl.initNonuniformCatmullRom(s.y,l.y,u.y,c.y,t,n,r),Tl.initNonuniformCatmullRom(s.z,l.z,u.z,c.z,t,n,r)}else this.curveType===`catmullrom`&&(Cl.initCatmullRom(s.x,l.x,u.x,c.x,this.tension),wl.initCatmullRom(s.y,l.y,u.y,c.y,this.tension),Tl.initCatmullRom(s.z,l.z,u.z,c.z,this.tension));return t.set(Cl.calc(o),wl.calc(o),Tl.calc(o)),t}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new L().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function eu(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function tu(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+2*(1-e)*e*n+e*e*r}function nu(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+3*(1-e)*e*e*r+e*e*e*i}var ru=class extends _l{constructor(e=new I,t=new I,n=new I,r=new I){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new I){let n=this.v0,r=this.v1,i=this.v2,a=this.v3;return t.set(nu(e,n.x,r.x,i.x,a.x),nu(e,n.y,r.y,i.y,a.y)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},iu=class extends _l{constructor(e=new L,t=new L,n=new L,r=new L){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new L){let n=this.v0,r=this.v1,i=this.v2,a=this.v3;return t.set(nu(e,n.x,r.x,i.x,a.x),nu(e,n.y,r.y,i.y,a.y),nu(e,n.z,r.z,i.z,a.z)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},au=class extends _l{constructor(e=new I,t=new I){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new I){return e===1?t.copy(this.v2):(t.copy(this.v2).sub(this.v1),t.multiplyScalar(e).add(this.v1)),t}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new I){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ou=class extends _l{constructor(e=new L,t=new L){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new L){return e===1?t.copy(this.v2):(t.copy(this.v2).sub(this.v1),t.multiplyScalar(e).add(this.v1)),t}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new L){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},su=class extends _l{constructor(e=new I,t=new I,n=new I){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new I){let n=this.v0,r=this.v1,i=this.v2;return t.set(tu(e,n.x,r.x,i.x),tu(e,n.y,r.y,i.y)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},cu=class extends _l{constructor(e=new L,t=new L,n=new L){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new L){let n=this.v0,r=this.v1,i=this.v2;return t.set(tu(e,n.x,r.x,i.x),tu(e,n.y,r.y,i.y),tu(e,n.z,r.z,i.z)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},lu=class extends _l{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new I){let n=this.points,r=(n.length-1)*e,i=Math.floor(r),a=r-i,o=n[i===0?i:i-1],s=n[i],c=n[i>n.length-2?n.length-1:i+1],l=n[i>n.length-3?n.length-1:i+2];return t.set(eu(a,o.x,s.x,c.x,l.x),eu(a,o.y,s.y,c.y,l.y)),t}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new I().fromArray(n))}return this}},uu=Object.freeze({__proto__:null,ArcCurve:n,CatmullRomCurve3:El,CubicBezierCurve:ru,CubicBezierCurve3:iu,EllipseCurve:vl,LineCurve:au,LineCurve3:ou,QuadraticBezierCurve:su,QuadraticBezierCurve3:cu,SplineCurve:lu}),du=class extends _l{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new uu[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new uu[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},fu=class extends du{constructor(e){super(),this.type=`Path`,this.currentPoint=new I,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new au(this.currentPoint.clone(),new I(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new su(this.currentPoint.clone(),new I(e,t),new I(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new ru(this.currentPoint.clone(),new I(e,t),new I(n,r),new I(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new lu([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new vl(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},pu=class extends fu{constructor(e){super(e),this.uuid=xn(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new fu().fromJSON(n))}return this}};function mu(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=hu(e,0,i,n,!0),o=[],s,c,l;if(!a||a.next===a.prev)return o;if(r&&(a=function(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=hu(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(Eu(o))}i.sort(Su);for(let e=0;e<i.length;e++)n=Cu(i[e],n);return n}(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return _u(a,o,n,s,c,l,0),o}function hu(e,t,n,r,i){let a;if(i===function(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=ud(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=ud(i/r|0,e[i],e[i+1],a);return a&&id(a,a.next)&&(dd(a),a=a.next),a}function gu(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(id(n,n.next)||rd(n.prev,n,n.next)===0)){if(dd(n),(n=t=n.prev)===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function _u(e,t,n,r,i,a,o){if(!e)return;!o&&a&&function(e,t,n,r){let i=e;do i.z===0&&(i.z=Tu(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,function(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}(i)}(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?yu(e,r,i,a):vu(e))t.push(c.i,e.i,l.i),dd(e),e=l.next,s=l.next;else if((e=l)===s){o?o===1?(e=bu(gu(e),t),_u(e,t,n,r,i,a,2)):o===2&&xu(e,t,n,r,i,a):_u(gu(e),t,n,r,i,a,1);break}}}function vu(e){let t=e.prev,n=e.next;if(rd(t,e,n)>=0)return!1;let r=t.x,i=e.x,a=n.x,o=t.y,s=e.y,c=n.y,l=Math.min(r,i,a),u=Math.min(o,s,c),d=Math.max(r,i,a),f=Math.max(o,s,c),p=n.next;for(;p!==t;){if(p.x>=l&&p.x<=d&&p.y>=u&&p.y<=f&&td(r,o,i,s,a,c,p.x,p.y)&&rd(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function yu(e,t,n,r){let i=e.prev,a=e.next;if(rd(i,e,a)>=0)return!1;let o=i.x,s=e.x,c=a.x,l=i.y,u=e.y,d=a.y,f=Math.min(o,s,c),p=Math.min(l,u,d),m=Math.max(o,s,c),h=Math.max(l,u,d),g=Tu(f,p,t,n,r),_=Tu(m,h,t,n,r),v=e.prevZ,y=e.nextZ;for(;v&&v.z>=g&&y&&y.z<=_;){if(v.x>=f&&v.x<=m&&v.y>=p&&v.y<=h&&v!==i&&v!==a&&td(o,l,s,u,c,d,v.x,v.y)&&rd(v.prev,v,v.next)>=0||(v=v.prevZ,y.x>=f&&y.x<=m&&y.y>=p&&y.y<=h&&y!==i&&y!==a&&td(o,l,s,u,c,d,y.x,y.y)&&rd(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;v&&v.z>=g;){if(v.x>=f&&v.x<=m&&v.y>=p&&v.y<=h&&v!==i&&v!==a&&td(o,l,s,u,c,d,v.x,v.y)&&rd(v.prev,v,v.next)>=0)return!1;v=v.prevZ}for(;y&&y.z<=_;){if(y.x>=f&&y.x<=m&&y.y>=p&&y.y<=h&&y!==i&&y!==a&&td(o,l,s,u,c,d,y.x,y.y)&&rd(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function bu(e,t){let n=e;do{let r=n.prev,i=n.next.next;!id(r,i)&&ad(r,n,n.next,i)&&cd(r,i)&&cd(i,r)&&(t.push(r.i,n.i,i.i),dd(n),dd(n.next),n=e=i),n=n.next}while(n!==e);return gu(n)}function xu(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&nd(o,e)){let s=ld(o,e);o=gu(o,o.next),s=gu(s,s.next),_u(o,t,n,r,i,a,0),_u(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function Su(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y)===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x)),n}function Cu(e,t){let n=function(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(id(e,n))return n;do{if(id(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&ed(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);cd(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&wu(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}(e,t);if(!n)return t;let r=ld(n,e);return gu(r,r.next),gu(n,n.next)}function wu(e,t){return rd(e.prev,e,t.prev)<0&&rd(t.next,e,e.next)<0}function Tu(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function Eu(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function ed(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function td(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&ed(e,t,n,r,i,a,o,s)}function nd(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!function(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&ad(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}(e,t)&&(cd(e,t)&&cd(t,e)&&function(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}(e,t)&&(rd(e.prev,e,t.prev)||rd(e,t.prev,t))||id(e,t)&&rd(e.prev,e,e.next)>0&&rd(t.prev,t,t.next)>0)}function rd(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function id(e,t){return e.x===t.x&&e.y===t.y}function ad(e,t,n,r){let i=sd(rd(e,t,n)),a=sd(rd(e,t,r)),o=sd(rd(n,r,e)),s=sd(rd(n,r,t));return!!(i!==a&&o!==s||i===0&&od(e,n,t)||a===0&&od(e,r,t)||o===0&&od(n,e,r)||s===0&&od(n,t,r))}function od(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function sd(e){return e>0?1:e<0?-1:0}function cd(e,t){return rd(e.prev,e,e.next)<0?rd(e,t,e.next)>=0&&rd(e,e.prev,t)>=0:rd(e,t,e.prev)<0||rd(e,e.next,t)<0}function ld(e,t){let n=fd(e.i,e.x,e.y),r=fd(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function ud(e,t,n,r){let i=fd(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function dd(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function fd(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}var pd=class{static triangulate(e,t,n=2){return mu(e,t,n)}},md=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];hd(e),gd(n,e);let a=e.length;t.forEach(hd);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,gd(n,t[e]);let o=pd.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function hd(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function gd(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var _d=class e extends ls{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new So(p,3)),this.setAttribute(`normal`,new So(m,3)),this.setAttribute(`uv`,new So(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},vd=class e extends ls{constructor(e=.5,t=1,n=32,r=1,i=0,a=Math.PI*2){super(),this.type=`RingGeometry`,this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:r,thetaStart:i,thetaLength:a},n=Math.max(3,n),r=Math.max(1,r);let o=[],s=[],c=[],l=[],u=e,d=(t-e)/r,f=new L,p=new I;for(let e=0;e<=r;e++){for(let e=0;e<=n;e++){let r=i+e/n*a;f.x=u*Math.cos(r),f.y=u*Math.sin(r),s.push(f.x,f.y,f.z),c.push(0,0,1),p.x=(f.x/t+1)/2,p.y=(f.y/t+1)/2,l.push(p.x,p.y)}u+=d}for(let e=0;e<r;e++){let t=e*(n+1);for(let e=0;e<n;e++){let r=e+t,i=r+n+1,a=r+n+2,s=r+1;o.push(r,i,s),o.push(i,a,s)}}this.setIndex(o),this.setAttribute(`position`,new So(s,3)),this.setAttribute(`normal`,new So(c,3)),this.setAttribute(`uv`,new So(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}},yd=class e extends ls{constructor(e=new pu([new I(0,.5),new I(-.5,-.5),new I(.5,-.5)]),t=12){super(),this.type=`ShapeGeometry`,this.parameters={shapes:e,curveSegments:t};let n=[],r=[],i=[],a=[],o=0,s=0;if(Array.isArray(e)===!1)c(e);else for(let t=0;t<e.length;t++)c(e[t]),this.addGroup(o,s,t),o+=s,s=0;this.setIndex(n),this.setAttribute(`position`,new So(r,3)),this.setAttribute(`normal`,new So(i,3)),this.setAttribute(`uv`,new So(a,2));function c(e){let o=r.length/3,c=e.extractPoints(t),l=c.shape,u=c.holes;md.isClockWise(l)===!1&&(l=l.reverse());for(let e=0,t=u.length;e<t;e++){let t=u[e];md.isClockWise(t)===!0&&(u[e]=t.reverse())}let d=md.triangulateShape(l,u);for(let e=0,t=u.length;e<t;e++){let t=u[e];l=l.concat(t)}for(let e=0,t=l.length;e<t;e++){let t=l[e];r.push(t.x,t.y,0),i.push(0,0,1),a.push(t.x,t.y)}for(let e=0,t=d.length;e<t;e++){let t=d[e],r=t[0]+o,i=t[1]+o,a=t[2]+o;n.push(r,i,a),s+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return function(e,t){if(t.shapes=[],Array.isArray(e))for(let n=0,r=e.length;n<r;n++){let r=e[n];t.shapes.push(r.uuid)}else t.shapes.push(e.uuid);return t}(this.parameters.shapes,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}return new e(r,t.curveSegments)}},bd=class e extends ls{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new L,d=new L,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new So(p,3)),this.setAttribute(`normal`,new So(m,3)),this.setAttribute(`uv`,new So(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},xd=class e extends ls{constructor(e=1,t=.4,n=12,r=48,i=Math.PI*2,a=0,o=Math.PI*2){super(),this.type=`TorusGeometry`,this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:r,arc:i,thetaStart:a,thetaLength:o},n=Math.floor(n),r=Math.floor(r);let s=[],c=[],l=[],u=[],d=new L,f=new L,p=new L;for(let s=0;s<=n;s++){let m=a+s/n*o;for(let a=0;a<=r;a++){let o=a/r*i;f.x=(e+t*Math.cos(m))*Math.cos(o),f.y=(e+t*Math.cos(m))*Math.sin(o),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(o),d.y=e*Math.sin(o),p.subVectors(f,d).normalize(),l.push(p.x,p.y,p.z),u.push(a/r),u.push(s/n)}}for(let e=1;e<=n;e++)for(let t=1;t<=r;t++){let n=(r+1)*e+t-1,i=(r+1)*(e-1)+t-1,a=(r+1)*(e-1)+t,o=(r+1)*e+t;s.push(n,i,o),s.push(i,a,o)}this.setIndex(s),this.setAttribute(`position`,new So(c,3)),this.setAttribute(`normal`,new So(l,3)),this.setAttribute(`uv`,new So(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}};function Sd(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(wd(i))i.isRenderTargetTexture?(P(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(wd(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Cd(e){let t={};for(let n=0;n<e.length;n++){let r=Sd(e[n]);for(let e in r)t[e]=r[e]}return t}function wd(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function Td(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ur.workingColorSpace}var Ed={clone:Sd,merge:Cd},ef=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,tf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,nf=class extends hs{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=ef,this.fragmentShader=tf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Sd(e.uniforms),this.uniformsGroups=function(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new R().setHex(r.value);break;case`v2`:this.uniforms[n].value=new I().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new L().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new xr().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new or().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new Er().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},rf=class extends nf{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},af=class extends hs{constructor(e){super(),this.isMeshToonMaterial=!0,this.defines={TOON:``},this.type=`MeshToonMaterial`,this.color=new R(0xffffff),this.map=null,this.gradientMap=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new R(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new I(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.alphaMap=null,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.gradientMap=e.gradientMap,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.alphaMap=e.alphaMap,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},of=class extends hs{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=en,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},sf=class extends hs{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function cf(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function lf(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var uf=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},df=class extends uf{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:wt,endingEnd:wt}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case Tt:i=e,o=2*t-n;break;case Et:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case Tt:a=e,s=2*n-t;break;case Et:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},ff=class extends uf{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},pf=class extends uf{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},mf=class extends uf{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=_f(n,t,g,y,r);i[p]=hf(x,o,_,b,m)}return i}};function hf(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function gf(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function _f(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=hf(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=gf(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var vf=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=cf(t,this.TimeBufferType),this.values=cf(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:cf(e.times,Array),values:cf(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),lf(e.settings)&&(n.settings={inTangents:cf(e.settings.inTangents,Array),outTangents:cf(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new pf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new ff(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new df(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new mf(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case bt:t=this.InterpolantFactoryMethodDiscrete;break;case xt:t=this.InterpolantFactoryMethodLinear;break;case St:t=this.InterpolantFactoryMethodSmooth;break;case Ct:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return P(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return bt;case this.InterpolantFactoryMethodLinear:return xt;case this.InterpolantFactoryMethodSmooth:return St;case this.InterpolantFactoryMethodBezier:return Ct}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;lf(this.settings)&&(yf(this.settings.inTangents,e),yf(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;lf(this.settings)&&(bf(this.settings.inTangents,e),bf(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(F(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(F(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){F(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){F(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&ArrayBuffer.isView(r)&&!(r instanceof DataView))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){F(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===St,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,lf(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function yf(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function bf(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}vf.prototype.ValueTypeName=``,vf.prototype.TimeBufferType=Float32Array,vf.prototype.ValueBufferType=Float32Array,vf.prototype.DefaultInterpolation=xt;var xf=class extends vf{constructor(e,t,n){super(e,t,n)}};xf.prototype.ValueTypeName=`bool`,xf.prototype.ValueBufferType=Array,xf.prototype.DefaultInterpolation=bt,xf.prototype.InterpolantFactoryMethodLinear=void 0,xf.prototype.InterpolantFactoryMethodSmooth=void 0;var Sf=class extends vf{constructor(e,t,n,r){super(e,t,n,r)}};Sf.prototype.ValueTypeName=`color`;var Cf=class extends vf{constructor(e,t,n,r){super(e,t,n,r)}};Cf.prototype.ValueTypeName=`number`;var wf=class extends uf{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)rr.slerpFlat(i,0,a,c-o,a,c,s);return i}},Tf=class extends vf{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new wf(this.times,this.values,this.getValueSize(),e)}};Tf.prototype.ValueTypeName=`quaternion`,Tf.prototype.InterpolantFactoryMethodSmooth=void 0;var Ef=class extends vf{constructor(e,t,n){super(e,t,n)}};Ef.prototype.ValueTypeName=`string`,Ef.prototype.ValueBufferType=Array,Ef.prototype.DefaultInterpolation=bt,Ef.prototype.InterpolantFactoryMethodLinear=void 0,Ef.prototype.InterpolantFactoryMethodSmooth=void 0;var ep=class extends vf{constructor(e,t,n,r){super(e,t,n,r)}};ep.prototype.ValueTypeName=`vector`;var tp=class extends ta{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new R(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},np=class extends tp{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(ta.DEFAULT_UP),this.updateMatrix(),this.groundColor=new R(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},rp=new Er,ip=new L,ap=new L,op=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new I(512,512),this.mapType=S,this.map=null,this.mapPass=null,this.matrix=new Er,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new el,this._frameExtents=new I(1,1),this._viewportCount=1,this._viewports=[new xr(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;ip.setFromMatrixPosition(e.matrixWorld),t.position.copy(ip),ap.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(ap),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){rp.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(rp,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(rp)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},sp=new L,cp=new rr,lp=new L,up=class extends ta{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new Er,this.projectionMatrix=new Er,this.projectionMatrixInverse=new Er,this.coordinateSystem=ln,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(sp,cp,lp),lp.x===1&&lp.y===1&&lp.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(sp,cp,lp.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(sp,cp,lp),lp.x===1&&lp.y===1&&lp.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(sp,cp,lp.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},dp=new L,fp=new I,pp=new I,mp=class extends up{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=bn*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(yn*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return bn*2*Math.atan(Math.tan(yn*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){dp.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(dp.x,dp.y).multiplyScalar(-e/dp.z),dp.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(dp.x,dp.y).multiplyScalar(-e/dp.z)}getViewSize(e,t){return this.getViewBounds(e,fp,pp),t.subVectors(pp,fp)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(yn*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},hp=class extends op{constructor(){super(new mp(90,1,.5,500)),this.isPointLightShadow=!0}},gp=class extends tp{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new hp}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},_p=class extends up{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},vp=class extends op{constructor(){super(new _p(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},yp=class extends tp{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(ta.DEFAULT_UP),this.updateMatrix(),this.target=new ta,this.shadow=new vp}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},bp=-90,xp=1,Sp=class extends ta{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new mp(bp,xp,e,t);r.layers=this.layers,this.add(r);let i=new mp(bp,xp,e,t);i.layers=this.layers,this.add(i);let a=new mp(bp,xp,e,t);a.layers=this.layers,this.add(a);let o=new mp(bp,xp,e,t);o.layers=this.layers,this.add(o);let s=new mp(bp,xp,e,t);s.layers=this.layers,this.add(s);let c=new mp(bp,xp,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},Cp=class extends mp{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},wp=RegExp(`[\\[\\]\\.:\\/]`,`g`),Tp=`[^\\[\\]\\.:\\/]`,Ep=`((?:WC+[\\/:])*)`.replace(`WC`,Tp),em=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,Tp),tm=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,Tp),nm=RegExp(`^`+Ep+`([^\\[\\]:\\/]+)?`+em+tm+`$`),rm=[`material`,`materials`,`bones`,`map`],im=[`__proto__`,`constructor`,`prototype`],am=class{constructor(e,t,n){let r=n||om.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},om=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(wp,``)}static parseTrackName(e){let t=nm.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);rm.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){P(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(im.includes(r)||im.includes(n.objectIndex)||im.includes(i)||im.includes(a)){F(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){F(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){F(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){F(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){F(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){F(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){F(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){F(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){F(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){F(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){F(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){F(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};om.Composite=am,om.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},om.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},om.prototype.GetterByBindingType=[om.prototype._getValue_direct,om.prototype._getValue_array,om.prototype._getValue_arrayElement,om.prototype._getValue_toArray],om.prototype.SetterByBindingTypeAndVersioning=[[om.prototype._setValue_direct,om.prototype._setValue_direct_setNeedsUpdate,om.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[om.prototype._setValue_array,om.prototype._setValue_array_setNeedsUpdate,om.prototype._setValue_array_setMatrixWorldNeedsUpdate],[om.prototype._setValue_arrayElement,om.prototype._setValue_arrayElement_setNeedsUpdate,om.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[om.prototype._setValue_fromArray,om.prototype._setValue_fromArray_setNeedsUpdate,om.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var sm=new Er,cm=class{constructor(e,t,n=0,r=1/0){this.ray=new bs(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new ui,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):F(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return sm.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(sm),this}intersectObject(e,t=!0,n=[]){return um(e,this,n,t),n.sort(lm),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)um(e[r],this,n,t);return n.sort(lm),n}};function lm(e,t){return e.distance-t.distance}function um(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)um(r[e],t,n,!0)}}function dm(e,t,n,r){let i=function(e){switch(e){case S:case C:return{byteLength:1,components:1};case T:case w:case ee:return{byteLength:2,components:1};case k:case A:return{byteLength:2,components:4};case D:case E:case O:return{byteLength:4,components:1};case ne:case re:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}(r);switch(n){case j:return e*t;case ce:case le:return e*t/i.components*i.byteLength;case ue:case de:return e*t*2/i.components*i.byteLength;case ie:return e*t*3/i.components*i.byteLength;case ae:case fe:return e*t*4/i.components*i.byteLength;case pe:case me:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case he:case ge:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ve:case be:return Math.max(e,16)*Math.max(t,8)/4;case _e:case ye:return Math.max(e,8)*Math.max(t,8)/2;case xe:case Se:case we:case Te:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Ce:case Ee:case et:case tt:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case nt:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case rt:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case it:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case at:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ot:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case st:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case ct:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case lt:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case ut:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case dt:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case ft:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case pt:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case M:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case mt:case ht:case gt:return Math.ceil(e/4)*Math.ceil(t/4)*16;case N:case _t:return Math.ceil(e/4)*Math.ceil(t/4)*8;case vt:case yt:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}}),typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?P(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function fm(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function pm(e){let t=new WeakMap;function n(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(r,i){if(r.isInterleavedBufferAttribute&&(r=r.data),r.isGLBufferAttribute){let e=t.get(r);(!e||e.version<r.version)&&t.set(r,{buffer:r.buffer,type:r.type,bytesPerElement:r.elementSize,version:r.version});return}let a=t.get(r);if(a===void 0)t.set(r,function(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}(r,i));else if(a.version<r.version){if(a.size!==r.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);(function(t,r,i){let a=r.array,o=r.updateRanges;if(e.bindBuffer(i,t),o.length===0)e.bufferSubData(i,0,a);else{o.sort(n);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(i,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}r.clearUpdateRanges()}r.onUploadCallback()})(a.buffer,r,i),a.version=r.version}}}}var mm={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},hm=class extends Cr{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new ul(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new ml(5,5,5),i=new nf({name:`CubemapFromEquirect`,uniforms:Sd(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new fc(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=y),new Sp(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},gm=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new Sp(1,10,null),this._boxMesh=new fc(new ml(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=bm(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=ym(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=bm(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ym(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function _m(e,t,n){return new hm(e,{minFilter:x,generateMipmaps:t,type:ee,colorSpace:nn,depthBuffer:n})}function vm(e,t,n){return new nf({name:e,uniforms:t,vertexShader:mm.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function ym(e){return vm(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function bm(e){return vm(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var xm=256,Sm=256,Cm=512,wm=class{constructor(e){this._cubeMapGenerator=new gm(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(Tn(6/i),16),xm),o=Math.min(2*a,Sm),s=2/o,c=2/a,l=Math.max(Math.sqrt(Math.max(i*i-c*c/3-s*s/6,0)),.25*c);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=_m(a,!1,!1),n.texture.minFilter=y);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=vm(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`));let d=this._blurMaterial.uniforms;return d.envMap.value=u.texture,d.falloff.value=-.5/(l*l),d.level.value=Math.log2(u.width/o),d.sourceSize.value=o,d.radius.value=a>16?Math.ceil(4*l/s):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(Tn(n),Sm),Cm);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=_m(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}},z={common:{diffuse:{value:new R(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new or},alphaMap:{value:null},alphaMapTransform:{value:new or},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new or}},envmap:{envMap:{value:null},envMapRotation:{value:new or},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new or}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new or}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new or},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new or},normalScale:{value:new I(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new or},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new or}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new or}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new or}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new R(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new R(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new or},alphaTest:{value:0},uvTransform:{value:new or}},sprite:{diffuse:{value:new R(0xffffff)},opacity:{value:1},center:{value:new I(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new or},alphaMap:{value:null},alphaMapTransform:{value:new or},alphaTest:{value:0}}},Tm={basic:{uniforms:Cd([z.common,z.specularmap,z.envmap,z.aomap,z.lightmap,z.fog]),vertexShader:mm.meshbasic_vert,fragmentShader:mm.meshbasic_frag},lambert:{uniforms:Cd([z.common,z.specularmap,z.envmap,z.aomap,z.lightmap,z.emissivemap,z.bumpmap,z.normalmap,z.displacementmap,z.fog,z.lights,{emissive:{value:new R(0)},envMapIntensity:{value:1}}]),vertexShader:mm.meshlambert_vert,fragmentShader:mm.meshlambert_frag},phong:{uniforms:Cd([z.common,z.specularmap,z.envmap,z.aomap,z.lightmap,z.emissivemap,z.bumpmap,z.normalmap,z.displacementmap,z.fog,z.lights,{emissive:{value:new R(0)},specular:{value:new R(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:mm.meshphong_vert,fragmentShader:mm.meshphong_frag},standard:{uniforms:Cd([z.common,z.envmap,z.aomap,z.lightmap,z.emissivemap,z.bumpmap,z.normalmap,z.displacementmap,z.roughnessmap,z.metalnessmap,z.fog,z.lights,{emissive:{value:new R(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:mm.meshphysical_vert,fragmentShader:mm.meshphysical_frag},toon:{uniforms:Cd([z.common,z.aomap,z.lightmap,z.emissivemap,z.bumpmap,z.normalmap,z.displacementmap,z.gradientmap,z.fog,z.lights,{emissive:{value:new R(0)}}]),vertexShader:mm.meshtoon_vert,fragmentShader:mm.meshtoon_frag},matcap:{uniforms:Cd([z.common,z.bumpmap,z.normalmap,z.displacementmap,z.fog,{matcap:{value:null}}]),vertexShader:mm.meshmatcap_vert,fragmentShader:mm.meshmatcap_frag},points:{uniforms:Cd([z.points,z.fog]),vertexShader:mm.points_vert,fragmentShader:mm.points_frag},dashed:{uniforms:Cd([z.common,z.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:mm.linedashed_vert,fragmentShader:mm.linedashed_frag},depth:{uniforms:Cd([z.common,z.displacementmap]),vertexShader:mm.depth_vert,fragmentShader:mm.depth_frag},normal:{uniforms:Cd([z.common,z.bumpmap,z.normalmap,z.displacementmap,{opacity:{value:1}}]),vertexShader:mm.meshnormal_vert,fragmentShader:mm.meshnormal_frag},sprite:{uniforms:Cd([z.sprite,z.fog]),vertexShader:mm.sprite_vert,fragmentShader:mm.sprite_frag},background:{uniforms:{uvTransform:{value:new or},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:mm.background_vert,fragmentShader:mm.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new or}},vertexShader:mm.backgroundCube_vert,fragmentShader:mm.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:mm.cube_vert,fragmentShader:mm.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:mm.equirect_vert,fragmentShader:mm.equirect_frag},distance:{uniforms:Cd([z.common,z.displacementmap,{referencePosition:{value:new L},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:mm.distance_vert,fragmentShader:mm.distance_frag},shadow:{uniforms:Cd([z.lights,z.fog,{color:{value:new R(0)},opacity:{value:1}}]),vertexShader:mm.shadow_vert,fragmentShader:mm.shadow_frag}};Tm.physical={uniforms:Cd([Tm.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new or},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new or},clearcoatNormalScale:{value:new I(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new or},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new or},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new or},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new or},sheen:{value:0},sheenColor:{value:new R(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new or},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new or},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new or},transmissionSamplerSize:{value:new I},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new or},attenuationDistance:{value:0},attenuationColor:{value:new R(0)},specularColor:{value:new R(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new or},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new or},anisotropyVector:{value:new I},anisotropyMap:{value:null},anisotropyMapTransform:{value:new or}}]),vertexShader:mm.meshphysical_vert,fragmentShader:mm.meshphysical_frag};var Em={r:0,b:0,g:0},eh=new Er,th=new or;th.set(-1,0,0,0,1,0,0,0,1);function nh(e,t,n,r,i,a){let o=new R(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(n){let r=n.isScene===!0?n.background:null;if(r&&r.isTexture){let i=r.mapping;r=(i===301||i===302||i===303||i===304)&&n.backgroundBlurriness>0&&r.isPMREMTexture===!1?function(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new wm(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}(n):t.get(r)}return r}function g(t,r){t.getRGB(Em,Td(e)),n.buffers.color.setClear(Em.r,Em.g,Em.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:function(t){let r=!1,i=h(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new fc(new ml(1,1,1),new nf({name:`BackgroundCubeMaterial`,uniforms:Sd(Tm.backgroundCube.uniforms),vertexShader:Tm.backgroundCube.vertexShader,fragmentShader:Tm.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(eh.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(th),l.material.toneMapped=ur.getTransfer(i.colorSpace)!==an,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new fc(new _d(2,2),new nf({name:`BackgroundMaterial`,uniforms:Sd(Tm.background.uniforms),vertexShader:Tm.background.vertexShader,fragmentShader:Tm.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=ur.getTransfer(i.colorSpace)!==an,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function rh(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=l(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function u(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function d(e){f(e,0)}function f(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function p(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function m(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function h(){g(),o=!0,a!==i&&(a=i,s(a.object))}function g(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,i,c,h,g){let _=!1,v=function(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,u=s[c];u===void 0&&(u={},s[c]=u);let d=u[i.id];d===void 0&&(d={},u[i.id]=d);let f=d[o];return f===void 0&&(f=l(e.createVertexArray()),d[o]=f),f}(n,h,c,i);a!==v&&(a=v,s(a.object)),(_=function(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}(n,h,c,g))&&function(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}(n,h,c,g),g!==null&&t.update(g,e.ELEMENT_ARRAY_BUFFER),(_||o)&&(o=!1,function(n,r,i,a){u();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,p=c.bytesPerElement,h=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,g=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)f(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)d(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)m(i.location+e,o/i.locationSize,u,r,c*p,(g+o/i.locationSize*e)*p,h)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)f(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)d(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)m(i.location+e,o/i.locationSize,u,r,o*p,o/i.locationSize*e*p,h)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}p()}(n,i,c,h),g!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(g).buffer))},reset:h,resetDefaultState:g,dispose:function(){h();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:u,enableAttribute:d,disableUnusedAttributes:p}}function ih(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function ah(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(P(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&P(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&P(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function oh(e){let t=this,n=null,r=0,i=!1,a=!1,o=new ps,s=new or,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var sh=256,ch=3,lh=20,uh=256,dh=16,fh=3,ph=new L,mh=new R,hh=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new gm(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=ph}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(mh));let h=new Sp(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(sh,Tn(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?sh:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=_m(e,!1,!1),n=Math.log2(e)-ch;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=_m(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=vm(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${uh}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`),this._integrationMaterial=vm(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:dh}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`));let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/dh);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-fh)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(uh*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=vm(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${lh}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`));let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function gh(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function a(e){let n=e.target;n.removeEventListener(`dispose`,a);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function o(e){let t=e.target;t.removeEventListener(`dispose`,o);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(s,c=!1){return s==null?null:c?function(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,s=i===301||i===302;if(a||s){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new hh(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||s&&c&&function(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}(c)?(r===null&&(r=new hh(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,o),i.texture):null}}}return t}(s):function(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return i(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let o=new hm(r.height);return o.fromEquirectangularTexture(e,n),t.set(n,o),n.addEventListener(`dispose`,a),i(o.texture,n.mapping)}return null}}}return n}(s)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function _h(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&mn(`WebGLRenderer: `+e+` extension not supported.`),t}}}function vh(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?xo:bo)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function yh(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function bh(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:F(`WebGLInfo: Unknown draw mode:`,r)}}}}function xh(e,t,n){let r=new WeakMap,i=new xr;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new wr(h,p,m,u);g.type=O,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}d={count:u,texture:g,size:new I(p,m)},r.set(o,d),o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function Sh(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var Ch={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function wh(e,t,n,r,i,a){let o=new Cr(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new ls;u.setAttribute(`position`,new So([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new So([0,2,0,0,2,0],2));let d=new rf({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new fc(u,d),p=new _p(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1,x=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new Cr(t,n,{type:ee,depthBuffer:!1,stencilBuffer:!1}),c=new Cr(t,n,{type:ee,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new dl(t,n),a===!0&&(l.format=se,l.type=te)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e){e.toneMapping=_,g=!0;let t=performance.now(),n=(t-x)/1e3;x=t;let r=o,i=s;for(let t=0;t<y.length;t++){let a=y[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},ur.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=Ch[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var Th=new br,Eh=new dl(1,1),eg=new fl(1),tg=new wr,ng=new t,rg=new ul,ig=[],ag=[],og=new Float32Array(16),sg=new Float32Array(9),cg=new Float32Array(4);function lg(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=ig[i];if(a===void 0&&(a=new Float32Array(i),ig[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function ug(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function dg(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function fg(e,t){let n=ag[t];n===void 0&&(n=new Int32Array(t),ag[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function pg(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function mg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ug(n,t))return;e.uniform2fv(this.addr,t),dg(n,t)}}function hg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(ug(n,t))return;e.uniform3fv(this.addr,t),dg(n,t)}}function gg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ug(n,t))return;e.uniform4fv(this.addr,t),dg(n,t)}}function _g(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ug(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),dg(n,t)}else{if(ug(n,r))return;cg.set(r),e.uniformMatrix2fv(this.addr,!1,cg),dg(n,r)}}function vg(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ug(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),dg(n,t)}else{if(ug(n,r))return;sg.set(r),e.uniformMatrix3fv(this.addr,!1,sg),dg(n,r)}}function yg(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ug(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),dg(n,t)}else{if(ug(n,r))return;og.set(r),e.uniformMatrix4fv(this.addr,!1,og),dg(n,r)}}function bg(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function xg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ug(n,t))return;e.uniform2iv(this.addr,t),dg(n,t)}}function Sg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ug(n,t))return;e.uniform3iv(this.addr,t),dg(n,t)}}function Cg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ug(n,t))return;e.uniform4iv(this.addr,t),dg(n,t)}}function wg(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Tg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ug(n,t))return;e.uniform2uiv(this.addr,t),dg(n,t)}}function Eg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ug(n,t))return;e.uniform3uiv(this.addr,t),dg(n,t)}}function e_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ug(n,t))return;e.uniform4uiv(this.addr,t),dg(n,t)}}function t_(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function n_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?t_(Eh):Th,n.setTexture2D(t||a,i)}function r_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||ng,i)}function i_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?t_(eg):rg,n.setTextureCube(t||a,i)}function a_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||tg,i)}function o_(e,t){e.uniform1fv(this.addr,t)}function s_(e,t){let n=lg(t,this.size,2);e.uniform2fv(this.addr,n)}function c_(e,t){let n=lg(t,this.size,3);e.uniform3fv(this.addr,n)}function l_(e,t){let n=lg(t,this.size,4);e.uniform4fv(this.addr,n)}function u_(e,t){let n=lg(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function d_(e,t){let n=lg(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function f_(e,t){let n=lg(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function p_(e,t){e.uniform1iv(this.addr,t)}function m_(e,t){e.uniform2iv(this.addr,t)}function h_(e,t){e.uniform3iv(this.addr,t)}function g_(e,t){e.uniform4iv(this.addr,t)}function __(e,t){e.uniform1uiv(this.addr,t)}function v_(e,t){e.uniform2uiv(this.addr,t)}function y_(e,t){e.uniform3uiv(this.addr,t)}function b_(e,t){e.uniform4uiv(this.addr,t)}function x_(e,t,n){let r=this.cache,i=t.length,a=fg(n,i),o;ug(r,a)||(e.uniform1iv(this.addr,a),dg(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?t_(Eh):Th;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function S_(e,t,n){let r=this.cache,i=t.length,a=fg(n,i);ug(r,a)||(e.uniform1iv(this.addr,a),dg(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||ng,a[e])}function C_(e,t,n){let r=this.cache,i=t.length,a=fg(n,i),o;ug(r,a)||(e.uniform1iv(this.addr,a),dg(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?t_(eg):rg;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function w_(e,t,n){let r=this.cache,i=t.length,a=fg(n,i);ug(r,a)||(e.uniform1iv(this.addr,a),dg(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||tg,a[e])}var T_=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=function(e){switch(e){case 5126:return pg;case 35664:return mg;case 35665:return hg;case 35666:return gg;case 35674:return _g;case 35675:return vg;case 35676:return yg;case 5124:case 35670:return bg;case 35667:case 35671:return xg;case 35668:case 35672:return Sg;case 35669:case 35673:return Cg;case 5125:return wg;case 36294:return Tg;case 36295:return Eg;case 36296:return e_;case 35678:case 36198:case 36298:case 36306:case 35682:return n_;case 35679:case 36299:case 36307:return r_;case 35680:case 36300:case 36308:case 36293:return i_;case 36289:case 36303:case 36311:case 36292:return a_}}(t.type)}},E_=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=function(e){switch(e){case 5126:return o_;case 35664:return s_;case 35665:return c_;case 35666:return l_;case 35674:return u_;case 35675:return d_;case 35676:return f_;case 5124:case 35670:return p_;case 35667:case 35671:return m_;case 35668:case 35672:return h_;case 35669:case 35673:return g_;case 5125:return __;case 36294:return v_;case 36295:return y_;case 36296:return b_;case 35678:case 36198:case 36298:case 36306:case 35682:return x_;case 35679:case 36299:case 36307:return S_;case 35680:case 36300:case 36308:case 36293:return C_;case 36289:case 36303:case 36311:case 36292:return w_}}(t.type)}},e1=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},t1=/(\w+)(\])?(\[|\.)?/g;function n1(e,t){e.seq.push(t),e.map[t.id]=t}function r1(e,t,n){let r=e.name,i=r.length;for(t1.lastIndex=0;;){let a=t1.exec(r),o=t1.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){n1(n,l===void 0?new T_(s,e,t):new E_(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new e1(s),n1(n,e)),n=e}}}var i1=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);r1(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function a1(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var o1=37297,s1=0,c1=new or;function l1(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+function(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}(e.getShaderSource(t),r)}return i}var u1={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},d1=new L;function f1(e){return e!==``}function p1(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function m1(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var h1=/^[ \t]*#include +<([\w\d./]+)>/gm;function g1(e){return e.replace(h1,_1)}function _1(e,t){let n=mm[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return g1(n)}var v1=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function y1(e){return e.replace(v1,b1)}function b1(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function x1(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var S1={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},C1={302:`ENVMAP_MODE_REFRACTION`},w1={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function T1(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return S1[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:C1[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:w1[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(f1).join(`
`),p=function(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(f1).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(f1).join(`
`)).length>0&&(g+=`
`)):(h=[x1(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(f1).join(`
`),g=[x1(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:mm.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=u1[t];return n===void 0?(P(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,mm.colorspace_pars_fragment,function(e,t){let n=function(e){ur._getMatrix(c1,ur.workingColorSpace,e);let t=`mat3( ${c1.elements.map(e=>e.toFixed(4))} )`;switch(ur.getTransfer(e)){case rn:return[t,`LinearTransferOETF`];case an:return[t,`sRGBTransferOETF`];default:return P(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(ur.getLuminanceCoefficients(d1),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${d1.x.toFixed(4)}, ${d1.y.toFixed(4)}, ${d1.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(f1).join(`
`)),o=g1(o),o=p1(o,n),o=m1(o,n),s=g1(s),s=p1(s,n),s=m1(s,n),o=y1(o),s=y1(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=a1(i,i.VERTEX_SHADER,v),x=a1(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=l1(i,b,`vertex`),n=l1(i,x,`fragment`);F(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):P(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new i1(i,m),w=function(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,o1)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=s1++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var E1=0,e0=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new t0(e),t.set(e,n)),n}},t0=class{constructor(e){this.id=E1++,this.code=e,this.usedTimes=0}};function n0(e,t,n,r,i,a){let o=new ui,s=new e0,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&P(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,ee,k;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=Tm[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),ee=e.id,k=t.id}let A=e.getRenderTarget(),te=e.state.buffers.depth.getReversed(),ne=m.isInstancedMesh===!0,re=m.isBatchedMesh===!0,j=!!i.map,ie=!!i.matcap,ae=!!x,oe=ae&&x.isPMREMTexture===!0,se=!!i.aoMap,ce=!!i.lightMap,le=!!i.bumpMap&&i.wireframe===!1,ue=!!i.normalMap,de=!!i.displacementMap,fe=!!i.emissiveMap,pe=!!i.metalnessMap,me=!!i.roughnessMap,he=i.anisotropy>0,ge=i.clearcoat>0,_e=i.diffuseRoughness>0,ve=i.dispersion>0,ye=i.retroreflectivity>0,be=i.iridescence>0,xe=i.sheen>0,Se=i.transmission>0,Ce=he&&!!i.anisotropyMap,we=ge&&!!i.clearcoatMap,Te=ge&&!!i.clearcoatNormalMap,Ee=ge&&!!i.clearcoatRoughnessMap,et=_e&&!!i.diffuseRoughnessMap,tt=be&&!!i.iridescenceMap,nt=be&&!!i.iridescenceThicknessMap,rt=xe&&!!i.sheenColorMap,it=xe&&!!i.sheenRoughnessMap,at=!!i.specularMap,ot=!!i.specularColorMap,st=!!i.specularIntensityMap,ct=Se&&!!i.transmissionMap,lt=Se&&!!i.thicknessMap,ut=!!i.gradientMap,dt=!!i.alphaMap,ft=i.alphaTest>0,pt=!!i.alphaHash,M=!!i.extensions,mt=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(mt=e.toneMapping);let ht=oe?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,gt={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:ee,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:re,batchingColor:re&&m._colorsTexture!==null,instancing:ne,instancingColor:ne&&m.instanceColor!==null,instancingMorph:ne&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:ur.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:j,matcap:ie,envMap:ae,envMapMode:ae&&x.mapping,envMapPMREM:oe,envMapMaxLod:oe?ht.length-1:null,envMapSize:oe?ht[0].width:null,aoMap:se,lightMap:ce,bumpMap:le,normalMap:ue,displacementMap:de,emissiveMap:fe,normalMapObjectSpace:ue&&i.normalMapType===1,normalMapTangentSpace:ue&&i.normalMapType===0,packedNormalMap:ue&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:pe,roughnessMap:me,anisotropy:he,anisotropyMap:Ce,clearcoat:ge,clearcoatMap:we,clearcoatNormalMap:Te,clearcoatRoughnessMap:Ee,diffuseRoughness:_e,diffuseRoughnessMap:et,dispersion:ve,retroreflection:ye,iridescence:be,iridescenceMap:tt,iridescenceThicknessMap:nt,sheen:xe,sheenColorMap:rt,sheenRoughnessMap:it,specularMap:at,specularColorMap:ot,specularIntensityMap:st,transmission:Se,transmissionMap:ct,thicknessMap:lt,gradientMap:ut,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:dt,alphaTest:ft,alphaHash:pt,combine:i.combine,mapUv:j&&p(i.map.channel),aoMapUv:se&&p(i.aoMap.channel),lightMapUv:ce&&p(i.lightMap.channel),bumpMapUv:le&&p(i.bumpMap.channel),normalMapUv:ue&&p(i.normalMap.channel),displacementMapUv:de&&p(i.displacementMap.channel),emissiveMapUv:fe&&p(i.emissiveMap.channel),metalnessMapUv:pe&&p(i.metalnessMap.channel),roughnessMapUv:me&&p(i.roughnessMap.channel),anisotropyMapUv:Ce&&p(i.anisotropyMap.channel),clearcoatMapUv:we&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Te&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ee&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:et&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:tt&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:nt&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:rt&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:it&&p(i.sheenRoughnessMap.channel),specularMapUv:at&&p(i.specularMap.channel),specularColorMapUv:ot&&p(i.specularColorMap.channel),specularIntensityMapUv:st&&p(i.specularIntensityMap.channel),transmissionMapUv:ct&&p(i.transmissionMap.channel),thicknessMapUv:lt&&p(i.thicknessMap.channel),alphaMapUv:dt&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(ue||he),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(j||dt),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&ue===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:te,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:mt,decodeVideoTexture:j&&i.map.isVideoTexture===!0&&ur.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:fe&&i.emissiveMap.isVideoTexture===!0&&ur.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:M&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(M&&i.extensions.multiDraw===!0||re)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return gt.vertexUv1s=c.has(1),gt.vertexUv2s=c.has(2),gt.vertexUv3s=c.has(3),c.clear(),gt},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(t.push(e.precision),t.push(e.outputColorSpace),t.push(e.envMapMode),t.push(e.envMapPMREM),t.push(e.envMapMaxLod),t.push(e.envMapSize),t.push(e.mapUv),t.push(e.alphaMapUv),t.push(e.lightMapUv),t.push(e.aoMapUv),t.push(e.bumpMapUv),t.push(e.normalMapUv),t.push(e.displacementMapUv),t.push(e.emissiveMapUv),t.push(e.metalnessMapUv),t.push(e.roughnessMapUv),t.push(e.anisotropyMapUv),t.push(e.clearcoatMapUv),t.push(e.clearcoatNormalMapUv),t.push(e.clearcoatRoughnessMapUv),t.push(e.diffuseRoughnessMapUv),t.push(e.iridescenceMapUv),t.push(e.iridescenceThicknessMapUv),t.push(e.sheenColorMapUv),t.push(e.sheenRoughnessMapUv),t.push(e.specularMapUv),t.push(e.specularColorMapUv),t.push(e.specularIntensityMapUv),t.push(e.transmissionMapUv),t.push(e.thicknessMapUv),t.push(e.combine),t.push(e.fogExp2),t.push(e.sizeAttenuation),t.push(e.morphTargetsCount),t.push(e.numSunLights),t.push(e.numDirLights),t.push(e.numPointLights),t.push(e.numSpotLights),t.push(e.numSpotLightMaps),t.push(e.numHemiLights),t.push(e.numRectAreaLights),t.push(e.numSunLightShadows),t.push(e.numDirLightShadows),t.push(e.numPointLightShadows),t.push(e.numSpotLightShadows),t.push(e.numSpotLightShadowsWithMaps),t.push(e.numLightProbeGrids),t.push(e.shadowMapType),t.push(e.toneMapping),t.push(e.numClippingPlanes),t.push(e.numClipIntersection),t.push(e.depthPacking),o.disableAll(),e.instancing&&o.enable(0),e.instancingColor&&o.enable(1),e.instancingMorph&&o.enable(2),e.matcap&&o.enable(3),e.envMap&&o.enable(4),e.normalMapObjectSpace&&o.enable(5),e.normalMapTangentSpace&&o.enable(6),e.clearcoat&&o.enable(7),e.iridescence&&o.enable(8),e.alphaTest&&o.enable(9),e.vertexColors&&o.enable(10),e.vertexAlphas&&o.enable(11),e.vertexUv1s&&o.enable(12),e.vertexUv2s&&o.enable(13),e.vertexUv3s&&o.enable(14),e.vertexTangents&&o.enable(15),e.anisotropy&&o.enable(16),e.alphaHash&&o.enable(17),e.batching&&o.enable(18),e.dispersion&&o.enable(19),e.retroreflection&&o.enable(24),e.diffuseRoughness&&o.enable(25),e.batchingColor&&o.enable(20),e.gradientMap&&o.enable(21),e.packedNormalMap&&o.enable(22),e.vertexNormals&&o.enable(23),t.push(o.mask),o.disableAll(),e.fog&&o.enable(0),e.useFog&&o.enable(1),e.flatShading&&o.enable(2),e.logarithmicDepthBuffer&&o.enable(3),e.reversedDepthBuffer&&o.enable(4),e.skinning&&o.enable(5),e.morphTargets&&o.enable(6),e.morphNormals&&o.enable(7),e.morphColors&&o.enable(8),e.premultipliedAlpha&&o.enable(9),e.shadowMapEnabled&&o.enable(10),e.doubleSided&&o.enable(11),e.flipSided&&o.enable(12),e.useDepthPacking&&o.enable(13),e.dithering&&o.enable(14),e.transmission&&o.enable(15),e.sheen&&o.enable(16),e.opaque&&o.enable(17),e.pointsUvs&&o.enable(18),e.decodeVideoTexture&&o.enable(19),e.decodeVideoTextureEmissive&&o.enable(20),e.alphaToCoverage&&o.enable(21),e.numLightProbeGrids>0&&o.enable(22),e.hasPositionAttribute&&o.enable(23),t.push(o.mask)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=Tm[t];n=Ed.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new T1(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function r0(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function i0(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function a0(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function o0(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||i0),r.length>1&&r.sort(t||a0),i.length>1&&i.sort(t||a0)}}}function s0(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new o0,e.set(t,[i])):n>=r.length?(i=new o0,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function c0(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new L,color:new R};break;case`SpotLight`:n={position:new L,direction:new L,color:new R,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new L,color:new R,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new L,skyColor:new R,groundColor:new R};break;case`RectAreaLight`:n={color:new R,position:new L,halfWidth:new L,halfHeight:new L}}return e[t.id]=n,n}}}var l0=0;function u0(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function d0(e){let t=new c0,n=function(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new L,a=new Er,o=new Er;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(u0);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=z.LTC_FLOAT_1,r.rectAreaLTC2=z.LTC_FLOAT_2):(r.rectAreaLTC1=z.LTC_HALF_1,r.rectAreaLTC2=z.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=l0++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function f0(e){let t=new d0(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function p0(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new f0(e),t.set(n,[a])):r>=i.length?(a=new f0(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var m0=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,h0=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,g0=[new L(1,0,0),new L(-1,0,0),new L(0,1,0),new L(0,-1,0),new L(0,0,1),new L(0,0,-1)],_0=[new L(0,-1,0),new L(0,-1,0),new L(0,0,1),new L(0,0,-1),new L(0,-1,0),new L(0,-1,0)],v0=new Er,y0=new L,b0=new L;function x0(e,t,n){let r=new el,i=new I,a=new I,o=new xr,s=new of,c=new sf,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new nf({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new I},radius:{value:4}},vertexShader:m0,fragmentShader:h0}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new ls;m.setAttribute(`position`,new yo(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new fc(m,f),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let v=this.type;this.render=function(t,n,s){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||t.length===0)return;this.type===2&&(P(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=v!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){P(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){P(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new Cr(i.x,i.y,{format:ue,type:ee,minFilter:y,magFilter:y,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new dl(i.x,i.y,O),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=oe,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=g,d.map.depthTexture.magFilter=g}else l.isPointLight?(d.map=new hm(i.x),d.map.depthTexture=new fl(i.x,D)):(d.map=new Cr(i.x,i.y),d.map.depthTexture=new dl(i.x,i.y,D)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=oe,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=y,d.map.depthTexture.magFilter=y):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=g,d.map.depthTexture.magFilter=g);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let _=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let v=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<_;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),y0.setFromMatrixPosition(l.matrixWorld),e.position.copy(y0),b0.copy(e.position),b0.add(g0[t]),e.up.copy(_0[t]),e.lookAt(b0),e.updateMatrixWorld(),n.makeTranslation(-y0.x,-y0.y,-y0.z),v0.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(v0,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),S(n,s,i,l,v,this.type)}d.isPointLightShadow!==!0&&this.type===3&&b(d,s),d.needsUpdate=!1}v=this.type,_.needsUpdate=!1,e.setRenderTarget(c,l,d)};function b(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new Cr(i.x,i.y,{format:ue,type:ee}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function x(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,C)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function S(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=x(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=x(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)S(l[e],i,a,o,s,c)}function C(e){e.target.removeEventListener(`dispose`,C);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function S0(e,t){let n=new function(){let t=!1,n=new xr,r=null,i=new xr(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?le(e.DEPTH_TEST):ue(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=hn[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?le(e.STENCIL_TEST):ue(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new R(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ee=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),k=!1,A=0,te=e.getParameter(e.VERSION);te.indexOf(`WebGL`)===-1?te.indexOf(`OpenGL ES`)!==-1&&(A=parseFloat(/^OpenGL ES (\d)/.exec(te)[1]),k=A>=2):(A=parseFloat(/^WebGL (\d)/.exec(te)[1]),k=A>=1);let ne=null,re={},j=e.getParameter(e.SCISSOR_BOX),ie=e.getParameter(e.VIEWPORT),ae=new xr().fromArray(j),oe=new xr().fromArray(ie);function se(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ce={};ce[e.TEXTURE_2D]=se(e.TEXTURE_2D,e.TEXTURE_2D,1),ce[e.TEXTURE_CUBE_MAP]=se(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ce[e.TEXTURE_2D_ARRAY]=se(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ce[e.TEXTURE_3D]=se(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),le(e.DEPTH_TEST),r.setFunc(3),me(!1),he(1),le(e.CULL_FACE),pe(0);function le(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function ue(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let de={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};de[103]=e.MIN,de[104]=e.MAX;let fe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function pe(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(ue(e.BLEND),p=!1);else if(p===!1&&(le(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:F(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:F(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:F(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:F(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(de[n],de[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(fe[r],fe[i],fe[o],fe[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function me(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function he(t){t===0?ue(e.CULL_FACE):(le(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function ge(t,n,i){t?(le(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):ue(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:le,disable:ue,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:pe,setMaterial:function(t,a){t.side===2?ue(e.CULL_FACE):le(e.CULL_FACE);let o=t.side===1;a&&(o=!o),me(o),t.blending===1&&t.transparent===!1?pe(0):pe(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),ge(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?le(e.SAMPLE_ALPHA_TO_COVERAGE):ue(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:me,setCullFace:he,setLineWidth:function(t){t!==E&&(k&&e.lineWidth(t),E=t)},setPolygonOffset:ge,setScissorTest:function(t){t?le(e.SCISSOR_TEST):ue(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+ee-1),ne!==t&&(e.activeTexture(t),ne=t)},bindTexture:function(t,n,r){r===void 0&&(r=ne===null?e.TEXTURE0+ee-1:ne);let i=re[r];i===void 0&&(i={type:void 0,texture:void 0},re[r]=i),(i.type!==t||i.texture!==n)&&(ne!==r&&(e.activeTexture(r),ne=r),e.bindTexture(t,n||ce[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=re[ne];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){F(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){F(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){F(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){F(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){F(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){F(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){F(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){F(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){F(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){F(`WebGLState:`,e)}},scissor:function(t){ae.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ae.copy(t))},viewport:function(t){oe.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),oe.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},ne=null,re={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new R(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ae.set(0,0,e.canvas.width,e.canvas.height),oe.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function C0(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new I,u=new WeakMap,d=new Set,f,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function E(e,t){return T?new OffscreenCanvas(e,t):un(`canvas`)}function D(e,t,n){let r=1,i=tt(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=E(n,a));let o=t?E(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),P(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&P(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function O(e){return e.type===1015&&(t.has(`OES_texture_float_linear`)===!1||t.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function ee(t){e.generateMipmap(t)}function k(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function A(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];P(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||P(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?rn:ur.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function te(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,P(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function ne(e,t){return O(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function re(e){let t=new WeakRef(e);r.get(e).__ref=t,C.add(t),w.register(e,t,t)}function j(e){let t=r.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function ie(e){oe(e.target)}function ae(e){ce(e.target)}function oe(e){e.removeEventListener(`dispose`,ie),j(e),function(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=S.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&le(e),Object.keys(i).length===0&&S.delete(n)}r.remove(e)}(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function ce(t){t.removeEventListener(`dispose`,ae),j(t),function(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&oe(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}(t)}function le(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=S.get(i);delete a[n.__cacheKey],o.memory.textures--}let ue=0;function de(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)P(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)P(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ye(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function fe(t,o){let s=r.get(t);t.version>0&&s.__version!==t.version?function(t,o,s){if(o.image.length!==6)return;let c=_e(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=ur.getPrimaries(ur.workingColorSpace),r=o.colorSpace===``?null:ur.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=D(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=et(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),v=A(o.internalFormat,g,_,o.normalized,o.colorSpace),y=o.isVideoTexture!==!0,b=u.__version===void 0||c===!0,x=l.dataReady,S=ne(o,h),C;if(ge(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(v=te(o.format===se,o.type),b){if(y)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){y&&b&&n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=m[t].mipmaps;for(let r=0;r<C.length;r++){let i=C[r];o.format===1023?y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?P(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(C=o.mipmaps,y&&b){C.length>0&&S++;let t=tt(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<C.length;r++){let i=C[r].image[t].image;y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let r=0;r<C.length;r++){let i=C[r];y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}O(o)&&o.mipmapsAutoUpdate===!0&&ee(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}(s,t,o):n.bindTexture(e.TEXTURE_CUBE_MAP,s.__webglTexture,e.TEXTURE0+o)}let pe={[p]:e.REPEAT,[m]:e.CLAMP_TO_EDGE,[h]:e.MIRRORED_REPEAT},me={[g]:e.NEAREST,[_]:e.NEAREST_MIPMAP_NEAREST,[v]:e.NEAREST_MIPMAP_LINEAR,[y]:e.LINEAR,[b]:e.LINEAR_MIPMAP_NEAREST,[x]:e.LINEAR_MIPMAP_LINEAR},he={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ge(n,a){let o=a.magFilter,s=a.minFilter;if(a.type===1015&&a.format!==1026&&a.format!==1027&&t.has(`OES_texture_float_linear`)===!1&&((o!==1003||s!==1003&&s!==1004)&&mn(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),o=g,s=s!==1003&&s!==1006&&a.mipmaps.length>0?_:g),e.texParameteri(n,e.TEXTURE_WRAP_S,pe[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,pe[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,pe[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,me[o]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,me[s]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,he[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function _e(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,ie),re(n));let i=n.source,a=S.get(i);a===void 0&&(a={},S.set(i,a));let s=function(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&le(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ve(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ye(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=_e(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=ur.getPrimaries(ur.workingColorSpace),r=o.colorSpace===``?null:ur.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let r=D(o.image,!1,i.maxTextureSize);r=et(o,r);let p=a.convert(o.format,o.colorSpace),m=a.convert(o.type),h=A(o.internalFormat,p,m,o.normalized,o.colorSpace,o.isVideoTexture);ge(c,o);let g,_=o.mipmaps,v=o.isVideoTexture!==!0,y=f.__version===void 0||l===!0,b=u.dataReady,x=ne(o,r);if(o.isDepthTexture)h=te(o.format===se,o.type),y&&(v?n.texStorage2D(e.TEXTURE_2D,1,h,r.width,r.height):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,null));else if(o.isDataTexture){if(_.length>0){v&&y&&n.texStorage2D(e.TEXTURE_2D,x,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],v?b&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data);o.generateMipmaps=!1}else v?(y&&n.texStorage2D(e.TEXTURE_2D,x,h,r.width,r.height),b&&function(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ve(n.start,r.width,4),c=ve(t.start,r.width,4);n.start<=i+1&&a===c&&ve(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width);n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,l,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}(o,r,p,m)):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,r.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){v&&y&&n.texStorage3D(e.TEXTURE_2D_ARRAY,x,h,_[0].width,_[0].height,r.depth);for(let t=0,i=_.length;t<i;t++)if(g=_[t],o.format!==1023){if(p!==null){if(v){if(b){if(o.layerUpdates.size>0){let r=dm(g.width,g.height,o.format,o.type);for(let i of o.layerUpdates){let a=g.data.subarray(i*r/g.data.BYTES_PER_ELEMENT,(i+1)*r/g.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,g.width,g.height,1,p,a)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,g.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,g.data,0,0)}else P(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else v?b&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,m,g.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,p,m,g.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{v&&y&&n.texStorage2D(e.TEXTURE_2D,x,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],o.format===1023?v?b&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data):p===null?P(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):v?b&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,g.data):n.compressedTexImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,g.data)}}else if(o.isDataArrayTexture){if(v){if(y&&n.texStorage3D(e.TEXTURE_2D_ARRAY,x,h,r.width,r.height,r.depth),b){if(o.layerUpdates.size>0){let t=dm(r.width,r.height,o.format,o.type);for(let i of o.layerUpdates){let a=r.data.subarray(i*t/r.data.BYTES_PER_ELEMENT,(i+1)*t/r.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,i,r.width,r.height,1,p,m,a)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,h,r.width,r.height,r.depth,0,p,m,r.data)}else if(o.isData3DTexture)v?(y&&n.texStorage3D(e.TEXTURE_3D,x,h,r.width,r.height,r.depth),b&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)):n.texImage3D(e.TEXTURE_3D,0,h,r.width,r.height,r.depth,0,p,m,r.data);else if(o.isFramebufferTexture){if(y){if(v)n.texStorage2D(e.TEXTURE_2D,x,h,r.width,r.height);else{let t=r.width,i=r.height;for(let r=0;r<x;r++)n.texImage2D(e.TEXTURE_2D,r,h,t,i,0,p,m,null),t>>=1,i>>=1}}}else if(o.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let i=e.canvas,a;if(i.getAttribute(`content`)!==`drawable`&&i.setAttribute(`content`,`drawable`),r.hasAttribute(`drawable`)||r.setAttribute(`drawable`,``),r.parentNode!==i){i.appendChild(r),d.add(o),i.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},i.requestPaint();return}try{a=i.getElementImageDefaultSize(r)}catch(e){if(e.name!==`InvalidStateError`)throw e;i.requestPaint();return}let s=Math.ceil(a.width),c=Math.ceil(a.height);if(s===0||c===0)return;(y||t.__width!==s||t.__height!==c)&&(n.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,c,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=s,t.__height=c),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,r,{width:s,height:c}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(_.length>0){if(v&&y){let t=tt(_[0]);n.texStorage2D(e.TEXTURE_2D,x,h,t.width,t.height)}for(let t=0,r=_.length;t<r;t++)g=_[t],v?b&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,p,m,g):n.texImage2D(e.TEXTURE_2D,t,h,p,m,g);o.generateMipmaps=!1}else if(v){if(y){let t=tt(r);n.texStorage2D(e.TEXTURE_2D,x,h,t.width,t.height)}b&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,p,m,r)}else n.texImage2D(e.TEXTURE_2D,0,h,p,m,r);O(o)&&o.mipmapsAutoUpdate===!0&&ee(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function be(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=A(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Ee(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,Te(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function xe(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=te(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Ee(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Te(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Te(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=A(o.internalFormat,c,l,o.normalized,o.colorSpace);Ee(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Te(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Te(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Se(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?fe(i.depthTexture,0):de(i.depthTexture,0);let u=c.__webglTexture,d=Te(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Ee(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Ee(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Ce(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Se(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Se(i.__webglFramebuffer[0],t,0):Se(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),xe(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),xe(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let we=[];function Te(e){return Math.min(i.maxSamples,e.samples)}function Ee(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function et(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(ur.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&P(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):F(`WebGLTextures: Unsupported texture color space:`,n)),t}function tt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=ue;return e>=i.maxTextures&&P(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),ue+=1,e},this.resetTextureUnits=function(){ue=0},this.getTextureUnits=function(){return ue},this.setTextureUnits=function(e){ue=e},this.setTexture2D=de,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ye(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ye(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=fe,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&be(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&Ce(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,ae),re(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&Ee(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=A(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=Te(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),xe(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ge(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)be(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else be(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);O(i)?ee(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ge(c,a),be(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),O(a)&&ee(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ge(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)be(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else be(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);O(i)?ee(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&Ce(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(O(a)&&a.mipmapsAutoUpdate===!0){let t=k(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),ee(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(Ee(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(we.length=0,we.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&we.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,we))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=Ce,this.setupFrameBufferTexture=be,this.useMultisampledRTT=Ee,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ce(t):oe(t))}C.clear(),d.clear()}}function w0(e,t){return{convert:function(n,r=``){let i,a=ur.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var T0=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,E0=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,ev=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new pl(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new nf({vertexShader:T0,fragmentShader:E0,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new fc(new _d(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},tv=class extends gn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new ev,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],C=new I,w=null,T=null,E=new mp;E.viewport=new xr;let O=new mp;O.viewport=new xr;let ee=[E,O],k=new Cp,A=null,ne=null;function re(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function j(){r.removeEventListener(`select`,re),r.removeEventListener(`selectstart`,re),r.removeEventListener(`selectend`,re),r.removeEventListener(`squeeze`,re),r.removeEventListener(`squeezestart`,re),r.removeEventListener(`squeezeend`,re),r.removeEventListener(`end`,j),r.removeEventListener(`inputsourceschange`,ie);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}A=null,ne=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ue.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(C.width,C.height,!1),T!==null){let e=T.camera;e.fov=T.fov,e.zoom=T.zoom,e.updateProjectionMatrix(),T=null}n.dispatchEvent({type:`sessionend`})}function ie(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function ce(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new ia,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new ia,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new ia,b[e]=t),t.getHandSpace()},this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&P(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&P(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,re),r.addEventListener(`selectstart`,re),r.addEventListener(`selectend`,re),r.addEventListener(`squeeze`,re),r.addEventListener(`squeezestart`,re),r.addEventListener(`squeezeend`,re),r.addEventListener(`end`,j),r.addEventListener(`inputsourceschange`,ie),_.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(C),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?se:oe,a=_.stencil?te:D);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new Cr(d.textureWidth,d.textureHeight,{format:ae,type:S,depthTexture:new dl(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new Cr(f.framebufferWidth,f.framebufferHeight,{format:ae,type:S,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ue.setContext(r),ue.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()},this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),k.near=O.near=E.near=t,k.far=O.far=E.far=n,(A!==k.near||ne!==k.far)&&(r.updateRenderState({depthNear:k.near,depthFar:k.far}),A=k.near,ne=k.far),k.layers.mask=e.layers.mask|6,E.layers.mask=k.layers.mask&-5,O.layers.mask=k.layers.mask&-3;let i=e.parent,a=k.cameras;ce(k,i);for(let e=0;e<a.length;e++)ce(a[e],i);k.projectionMatrix.copy(E.projectionMatrix),k.projectionMatrixInverse.copy(E.projectionMatrixInverse),T===null&&e.isPerspectiveCamera&&(T={camera:e,fov:e.fov,zoom:e.zoom}),function(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=bn*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}(e,k,i)},this.getCamera=function(){return k},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(k)},this.getCameraTexture=function(e){return g[e]};let le=null,ue=new fm;ue.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==k.cameras.length&&(k.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=ee[n];o===void 0&&(o=new mp,o.layers.enable(n),o.viewport=new xr,ee[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(k.matrix.copy(o.matrix),k.matrix.decompose(k.position,k.quaternion,k.scale)),i===!0&&k.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new pl,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}le&&le(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){le=e},this.dispose=function(){}}},nv=new Er,rv=new or;rv.set(-1,0,0,0,1,0,0,0,1);function iv(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(nv.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(rv),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,Td(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,i,a,o,s){i.isNodeMaterial?i.uniformsNeedUpdate=!1:i.isMeshBasicMaterial?r(e,i):i.isMeshLambertMaterial?(r(e,i),i.envMap&&(e.envMapIntensity.value=i.envMapIntensity)):i.isMeshToonMaterial?(r(e,i),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,i)):i.isMeshPhongMaterial?(r(e,i),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,i),i.envMap&&(e.envMapIntensity.value=i.envMapIntensity)):i.isMeshStandardMaterial?(r(e,i),function(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}(e,i),i.isMeshPhysicalMaterial&&function(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}(e,i,s)):i.isMeshMatcapMaterial?(r(e,i),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,i)):i.isMeshDepthMaterial?r(e,i):i.isMeshDistanceMaterial?(r(e,i),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,i)):i.isMeshNormalMaterial?r(e,i):i.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,i),i.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,i)):i.isPointsMaterial?function(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}(e,i,a,o):i.isSpriteMaterial?function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}(e,i):i.isShadowMaterial?(e.color.value.copy(i.color),e.opacity.value=i.opacity):i.isShaderMaterial&&(i.uniformsNeedUpdate=!1)}}}function av(e,t,n,r){let i={},a={};function o(t,n,r,i){if(function(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)c(i[n],e,n)===!0&&(t=!0);return t}return c(i,r,a)}(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=l(i,!0);s(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else s(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function s(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function c(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function l(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?P(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):P(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function u(t){let n=t.target;n.removeEventListener(`dispose`,u),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(function(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=l(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,u));let d=s.program;r.updateUBOMapping(n,d);let f=t.render.frame;a[n.id]!==f&&(function(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)o(t[n],e,n,a);else o(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}(n),a[n.id]=f)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var ov=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),sv=null,cv=class{constructor(e={}){let{canvas:t=function(){let e=un(`canvas`);return e.style.display=`block`,e}(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=S}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let h=f,g=new Set([fe,de,le]),_=new Set([S,D,T,te,k,A]),v=new Uint32Array(4),b=new Int32Array(4),C={textures:[],min:[],max:[],resolution:[],intensity:[]},w=null,E=null,O=[],ne=[],re=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let j=this,ie=!1,ae=null,oe=null,se=null,ce=null;this._outputColorSpace=tn;let pe=0,me=0,he=null,ge=-1,_e=null,ve=new xr,ye=new xr,be=null,xe=new R(0),Se=0,Ce=t.width,we=t.height,Te=1,Ee=null,et=null,tt=new xr(0,0,Ce,we),nt=new xr(0,0,Ce,we),rt=!1,it=new el,at=new nl,ot=!1,st=!1,ct=new Er,lt=new L,ut=new xr,dt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ft=!1;function pt(){return he===null?Te:1}let M=n;function mt(e,n){return t.getContext(e,n)}let ht,gt,N,_t,vt,yt,bt,xt,St,Ct,wt,Tt,Et,en,nn,rn,an,on,sn,cn,dn,pn,mn;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,_n,!1),t.addEventListener(`webglcontextrestored`,vn,!1),t.addEventListener(`webglcontextcreationerror`,yn,!1),M===null){let t=`webgl2`;if((M=mt(t,e))===null)throw mt(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}hn()}catch(e){throw t.removeEventListener(`webglcontextlost`,_n,!1),t.removeEventListener(`webglcontextrestored`,vn,!1),t.removeEventListener(`webglcontextcreationerror`,yn,!1),F(`WebGLRenderer: `+e.message),e}function hn(){ht=new _h(M),ht.init(),dn=new w0(M,ht),gt=new ah(M,ht,e,dn),N=new S0(M,ht),gt.reversedDepthBuffer&&d&&N.buffers.depth.setReversed(!0),oe=M.createFramebuffer(),se=M.createFramebuffer(),ce=M.createFramebuffer(),_t=new bh(M),vt=new r0,yt=new C0(M,ht,N,vt,gt,dn,_t),bt=new gh(j),xt=new pm(M),pn=new rh(M,xt),St=new vh(M,xt,_t,pn),Ct=new Sh(M,St,xt,pn,_t),on=new xh(M,gt,yt),nn=new oh(vt),wt=new n0(j,bt,ht,gt,pn,nn),Tt=new iv(j,vt),Et=new s0,en=new p0(ht),an=new nh(j,bt,N,Ct,p,s),rn=new x0(j,Ct,gt),mn=new av(M,_t,gt,N),sn=new ih(M,ht,_t),cn=new yh(M,ht,_t),_t.programs=wt.programs,j.capabilities=gt,j.extensions=ht,j.properties=vt,j.renderLists=Et,j.shadowMap=rn,j.state=N,j.info=_t}h!==1009&&(re=new wh(h,t.width,t.height,o,r,i));let gn=new tv(j,M);function _n(e){e.preventDefault(),fn(`WebGLRenderer: Context Lost.`),ie=!0}function vn(){fn(`WebGLRenderer: Context Restored.`),ie=!1;let e=_t.autoReset,t=rn.enabled,n=rn.autoUpdate,r=rn.needsUpdate,i=rn.type;hn(),_t.autoReset=e,rn.enabled=t,rn.autoUpdate=n,rn.needsUpdate=r,rn.type=i}function yn(e){F(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function bn(e){let t=e.target;t.removeEventListener(`dispose`,bn),function(e){(function(e){let t=vt.get(e).programs;t!==void 0&&(t.forEach(function(e){wt.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&wt.releaseShaderCache(e)})(e),vt.remove(e)}(t)}function xn(e,t,n,r){ae!==null&&e.isNodeMaterial&&ae.setObject(r,e),ot===!0&&nn.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,ir(e,t,r),e.side=0,e.needsUpdate=!0,ir(e,t,r),e.side=2):ir(e,t,r)}this.xr=gn,this.getContext=function(){return M},this.getContextAttributes=function(){return M.getContextAttributes()},this.forceContextLoss=function(){let e=ht.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=ht.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return Te},this.setPixelRatio=function(e){e!==void 0&&e!==Te&&(Te=e,this.setSize(Ce,we,!1))},this.getSize=function(e){return e.set(Ce,we)},this.setSize=function(e,n,r=!0){gn.isPresenting?P(`WebGLRenderer: Can't change size while VR device is presenting.`):(Ce=e,we=n,t.width=Math.floor(e*Te),t.height=Math.floor(n*Te),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),re!==null&&re.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(Ce*Te,we*Te).floor()},this.setDrawingBufferSize=function(e,n,r){Ce=e,we=n,Te=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),re!==null&&re.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(h===1009)F(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){P(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}re.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ve)},this.getViewport=function(e){return e.copy(tt)},this.setViewport=function(e,t,n,r){e.isVector4?tt.set(e.x,e.y,e.z,e.w):tt.set(e,t,n,r),N.viewport(ve.copy(tt).multiplyScalar(pt()).round())},this.getScissor=function(e){return e.copy(nt)},this.setScissor=function(e,t,n,r){e.isVector4?nt.set(e.x,e.y,e.z,e.w):nt.set(e,t,n,r),N.scissor(ye.copy(nt).multiplyScalar(pt()).round())},this.getScissorTest=function(){return rt},this.setScissorTest=function(e){N.setScissorTest(rt=e)},this.setOpaqueSort=function(e){Ee=e},this.setTransparentSort=function(e){et=e},this.getClearColor=function(e){return e.copy(an.getClearColor())},this.setClearColor=function(){an.setClearColor(...arguments)},this.getClearAlpha=function(){return an.getClearAlpha()},this.setClearAlpha=function(){an.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(he!==null){let t=he.texture.format;e=g.has(t)}if(e){let e=he.texture.type,t=_.has(e),n=an.getClearColor(),r=an.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(v[0]=i,v[1]=a,v[2]=o,v[3]=r,M.clearBufferuiv(M.COLOR,0,v)):(b[0]=i,b[1]=a,b[2]=o,b[3]=r,M.clearBufferiv(M.COLOR,0,b))}else r|=M.COLOR_BUFFER_BIT}t&&(r|=M.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=M.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&M.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),ae=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,_n,!1),t.removeEventListener(`webglcontextrestored`,vn,!1),t.removeEventListener(`webglcontextcreationerror`,yn,!1),re!==null&&re.dispose(),an.dispose(),Et.dispose(),en.dispose(),yt.dispose(),vt.dispose(),bt.dispose(),Ct.dispose(),St.dispose(),pn.dispose(),mn.dispose(),wt.dispose(),gn.dispose(),gn.removeEventListener(`sessionstart`,Cn),gn.removeEventListener(`sessionend`,wn),Tn.stop()},this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=dt);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=function(e,t,n,r,i){t.isScene!==!0&&(t=dt),yt.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=he===null?j.outputColorSpace:he.isXRRenderTarget===!0?he.texture.colorSpace:ur.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=bt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,h=!!n.morphAttributes.color,g=0;r.toneMapped&&(he===null||he.isXRRenderTarget===!0)&&(g=j.toneMapping);let _=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,v=_===void 0?0:_.length,b=vt.get(r),x=E.state.lights;if(ot===!0&&(st===!0||e!==_e)){let t=e===_e&&r.id===ge;nn.setState(r,e,t)}let S=!1,w=!1;r.version===b.__version?b.needsLights&&b.lightsStateVersion!==x.state.version||i.isBatchedMesh&&b.batching===!1||!i.isBatchedMesh&&b.batching===!0||i.isBatchedMesh&&b.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&b.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&b.instancing===!1||!i.isInstancedMesh&&b.instancing===!0||i.isSkinnedMesh&&b.skinning===!1||!i.isSkinnedMesh&&b.skinning===!0||i.isInstancedMesh&&b.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&b.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&b.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&b.instancingMorph===!1&&i.morphTexture!==null?S=!0:b.envMap===l?r.fog===!0&&b.fog!==a||b.numClippingPlanes!==void 0&&(b.numClippingPlanes!==nn.numPlanes||b.numIntersection!==nn.numIntersection)?S=!0:b.vertexAlphas===u&&b.vertexTangents===d&&b.morphTargets===f&&b.morphNormals===p&&b.morphColors===h&&b.morphTargetsCount===v&&b.numLightProbeGrids===rr(E.state.lightProbeGridArray)?(b.outputColorSpace!==s||b.toneMapping!==g)&&(w=!0):S=!0:S=!0:(S=!0,b.__version=r.version);let T=b.currentProgram;(S===!0||w===!0)&&(T=w===!0?function(e,t,n,r,i){let a=vt.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=ir(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}(r,t,i,s,g):ir(r,t,i),ae&&r.isNodeMaterial&&ae.onUpdateProgram(r,T,b));let D=!1,O=!1,k=!1,A=T.getUniforms(),te=b.uniforms;if(N.useProgram(T.program)&&(k=O=D=!0),r.id!==ge&&(ge=r.id,O=!0),D||_e!==e){N.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(M,`projectionMatrix`,e.projectionMatrix),A.setValue(M,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(M,lt.setFromMatrixPosition(e.matrixWorld)),gt.logarithmicDepthBuffer&&A.setValue(M,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(M,`isOrthographic`,e.isOrthographicCamera===!0),_e!==e&&(_e=e,k=O=!0)}if(b.needsLights&&(x.state.sunShadowMap.length>0&&A.setValue(M,`sunShadowMap`,x.state.sunShadowMap,yt),x.state.directionalShadowMap.length>0&&A.setValue(M,`directionalShadowMap`,x.state.directionalShadowMap,yt),x.state.spotShadowMap.length>0&&A.setValue(M,`spotShadowMap`,x.state.spotShadowMap,yt),x.state.pointShadowMap.length>0&&A.setValue(M,`pointShadowMap`,x.state.pointShadowMap,yt)),i.isSkinnedMesh){A.setOptional(M,i,`bindMatrix`),A.setOptional(M,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(M,`boneTexture`,e.boneTexture,yt))}i.isBatchedMesh&&(A.setOptional(M,i,`batchingTexture`),A.setValue(M,`batchingTexture`,i._matricesTexture,yt),A.setOptional(M,i,`batchingIdTexture`),A.setValue(M,`batchingIdTexture`,i._indirectTexture,yt),A.setOptional(M,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(M,`batchingColorTexture`,i._colorsTexture,yt));let ne=n.morphAttributes;if((ne.position!==void 0||ne.normal!==void 0||ne.color!==void 0)&&on.update(i,n,T),(O||b.receiveShadow!==i.receiveShadow)&&(b.receiveShadow=i.receiveShadow,A.setValue(M,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(te.envMapIntensity.value=t.environmentIntensity),te.dfgLUT!==void 0&&(te.dfgLUT.value=(sv===null&&(sv=new mc(ov,16,16,ue,ee),sv.name=`DFG_LUT`,sv.minFilter=y,sv.magFilter=y,sv.wrapS=m,sv.wrapT=m,sv.generateMipmaps=!1,sv.needsUpdate=!0),sv)),O){if(A.setValue(M,`toneMappingExposure`,j.toneMappingExposure),b.needsLights&&function(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}(te,k),a&&r.fog===!0&&Tt.refreshFogUniforms(te,a),Tt.refreshMaterialUniforms(te,r,Te,we,E.state.transmissionRenderTarget[e.id]),b.needsLights&&b.numLightProbeGrids>0){let e=C,t=0;for(let n of E.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;te.probesSH.value=e.textures,te.probesMin.value=e.min,te.probesMax.value=e.max,te.probesResolution.value=e.resolution,te.probesIntensity.value=e.intensity}i1.upload(M,ar(b),te,yt)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(i1.upload(M,ar(b),te,yt),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(M,`center`,i.center),A.setValue(M,`modelViewMatrix`,i.modelViewMatrix),A.setValue(M,`normalMatrix`,i.normalMatrix),A.setValue(M,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];mn.update(n,T),mn.bind(n,T)}}return T}(e,t,n,r,i);N.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=St.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let h=p-f;if(h<0||h===1/0)return;pn.setup(i,r,s,n,c);let g,_=sn;if(c!==null&&(g=xt.get(c),(_=cn).setIndex(g)),i.isMesh)r.wireframe===!0?(N.setLineWidth(r.wireframeLinewidth*pt()),_.setMode(M.LINES)):_.setMode(M.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),N.setLineWidth(e*pt()),i.isLineSegments?_.setMode(M.LINES):i.isLineLoop?_.setMode(M.LINE_LOOP):_.setMode(M.LINE_STRIP)}else i.isPoints?_.setMode(M.POINTS):i.isSprite&&_.setMode(M.TRIANGLES);if(i.isBatchedMesh){if(ht.get(`WEBGL_multi_draw`))_.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?xt.get(c).bytesPerElement:1,o=vt.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(M,`_gl_DrawID`,r),_.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)_.renderInstances(f,h,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);_.renderInstances(f,h,t)}else _.render(f,h)},this.compile=function(e,t,n=null){n===null&&(n=e),ae!==null&&ae.renderStart(e,t,n),E=en.get(n),E.init(t),ne.push(E),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(E.pushLight(e),e.castShadow&&E.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(E.pushLight(e),e.castShadow&&E.pushShadow(e))}),E.setupLights(),ae!==null&&ae.updateLights(E.state.lightsArray),st=this.localClippingEnabled,(ot=nn.init(this.clippingPlanes,st))===!0&&nn.setGlobalState(this.clippingPlanes,t),ae!==null&&rn.render(E.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];xn(o,n,t,e),r.add(o)}else xn(i,n,t,e),r.add(i)}}),E=ne.pop(),ae!==null&&ae.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=vt.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}ht.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Sn=null;function Cn(){Tn.stop()}function wn(){Tn.start()}let Tn=new fm;function En(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)E.pushLight(e),e.castShadow&&E.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?at:it;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&ut.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ct);let i=Ct.update(e),a=e.material;a.visible&&w.push(e,i,a,n,ut.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?at:it;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Ct.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ut.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ut.copy(e.boundingSphere.center)),ut.applyMatrix4(e.matrixWorld).applyMatrix4(ct)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&w.push(e,i,c,n,ut.z,s,t)}}else a.visible&&w.push(e,i,a,n,ut.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)En(i[e],t,n,r)}function er(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;E.setupLightsView(n),ot===!0&&nn.setGlobalState(j.clippingPlanes,n),r&&N.viewport(ve.copy(r)),i.length>0&&nr(i,t,n),a.length>0&&nr(a,t,n),o.length>0&&nr(o,t,n),N.buffers.depth.setTest(!0),N.buffers.depth.setMask(!0),N.buffers.color.setMask(!0),N.setPolygonOffset(!1)}function tr(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(E.state.transmissionRenderTarget[r.id]===void 0){let e=ht.has(`EXT_color_buffer_half_float`)||ht.has(`EXT_color_buffer_float`);E.state.transmissionRenderTarget[r.id]=new Cr(1,1,{generateMipmaps:!0,type:e?ee:S,minFilter:x,samples:Math.max(4,gt.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ur.workingColorSpace})}let a=E.state.transmissionRenderTarget[r.id],o=r.viewport||ve;a.setSize(o.z*j.transmissionResolutionScale,o.w*j.transmissionResolutionScale);let s=j.getRenderTarget(),c=j.getActiveCubeFace(),l=j.getActiveMipmapLevel();j.setRenderTarget(a),j.getClearColor(xe),(Se=j.getClearAlpha())<1&&j.setClearColor(0xffffff,.5),j.clear(),ft&&an.render(n);let u=j.toneMapping;j.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),E.setupLightsView(r),ot===!0&&nn.setGlobalState(j.clippingPlanes,r),nr(e,n,r),yt.updateMultisampleRenderTarget(a),yt.updateRenderTargetMipmap(a),ht.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,I(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(yt.updateMultisampleRenderTarget(a),yt.updateRenderTargetMipmap(a))}j.setRenderTarget(s,c,l),j.setClearColor(xe,Se),d!==void 0&&(r.viewport=d),j.toneMapping=u}function nr(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&I(o,t,n,s,l,c)}}function I(e,t,n,r,i,a){ae!==null&&i.isNodeMaterial&&ae.setObject(e,i),e.onBeforeRender(j,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(j,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,j.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,j.renderBufferDirect(n,t,r,i,e,a),i.side=2):j.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(j,t,n,r,i,a)}function rr(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function ir(e,t,n){t.isScene!==!0&&(t=dt);let r=vt.get(e),i=E.state.lights,a=E.state.shadowsArray,o=i.state.version,s=wt.getParameters(e,i.state,a,t,n,E.state.lightProbeGridArray),c=wt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=bt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,bn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return or(e,s),d}else s.uniforms=wt.getUniforms(e),ae!==null&&e.isNodeMaterial&&ae.build(e,n,s),e.onBeforeCompile(s,j),d=wt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=nn.uniform),or(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=rr(E.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function ar(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=i1.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function or(e,t){let n=vt.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function sr(e){let t=vt.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=gt.textureFormatReadable(e.format),t.__typeReadable=gt.textureTypeReadable(e.type)),t}Tn.setAnimationLoop(function(e){Sn&&Sn(e)}),typeof self<`u`&&Tn.setContext(self),this.setAnimationLoop=function(e){Sn=e,gn.setAnimationLoop(e),e===null?Tn.stop():Tn.start()},gn.addEventListener(`sessionstart`,Cn),gn.addEventListener(`sessionend`,wn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){F(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ie===!0)return;ae!==null&&ae.renderStart(e,t);let n=gn.enabled===!0&&gn.isPresenting===!0,r=re!==null&&(he===null||n)&&re.begin(j,he);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),gn.enabled===!0&&gn.isPresenting===!0&&(re===null||re.isCompositing()===!1)&&(gn.cameraAutoUpdate===!0&&gn.updateCamera(t),t=gn.getCamera()),e.isScene===!0&&e.onBeforeRender(j,e,t,he),E=en.get(e,ne.length),E.init(t),E.state.textureUnits=yt.getTextureUnits(),ne.push(E),ct.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?at.setFromArrayCamera(t):it.setFromProjectionMatrix(ct,ln,t.reversedDepth),st=this.localClippingEnabled,ot=nn.init(this.clippingPlanes,st),w=Et.get(e,O.length),w.init(),O.push(w),this.info.render.frame++,gn.enabled===!0&&gn.isPresenting===!0){let e=j.xr.getDepthSensingMesh();e!==null&&En(e,t,-1/0,j.sortObjects)}En(e,t,0,j.sortObjects),w.finish(),ae!==null&&ae.updateLights(E.state.lightsArray),j.sortObjects===!0&&w.sort(Ee,et),(ft=gn.enabled===!1||gn.isPresenting===!1||gn.hasDepthSensing()===!1)&&an.addToRenderList(w,e),this.info.autoReset===!0&&this.info.reset(),ot===!0&&nn.beginShadows();let i=E.state.shadowsArray;if(rn.render(i,e,t),ot===!0&&nn.endShadows(),(r&&re.hasRenderPass())===!1){let n=w.opaque,r=w.transmissive;if(E.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)tr(n,r,e,i[t]);ft&&an.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];er(w,e,n,n.viewport)}}else r.length>0&&tr(n,r,e,t),ft&&an.render(e),er(w,e,t)}he!==null&&me===0&&(yt.updateMultisampleRenderTarget(he),yt.updateRenderTargetMipmap(he)),r&&re.end(j),e.isScene===!0&&e.onAfterRender(j,e,t),pn.resetDefaultState(),ge=-1,_e=null,ne.pop(),ne.length>0?(E=ne[ne.length-1],yt.setTextureUnits(E.state.textureUnits),ot===!0&&nn.setGlobalState(j.clippingPlanes,E.state.camera)):E=null,O.pop(),w=O.length>0?O[O.length-1]:null,ae!==null&&ae.renderEnd()},this.getActiveCubeFace=function(){return pe},this.getActiveMipmapLevel=function(){return me},this.getRenderTarget=function(){return he},this.setRenderTargetTextures=function(e,t,n){let r=vt.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),vt.get(e.texture).__webglTexture=t,vt.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=vt.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){he=e,pe=t,me=n;let r=null,i=!1,a=!1;if(e){let o=vt.get(e);if(o.__useDefaultFramebuffer!==void 0){N.bindFramebuffer(M.FRAMEBUFFER,o.__webglFramebuffer),ve.copy(e.viewport),ye.copy(e.scissor),be=e.scissorTest,N.viewport(ve),N.scissor(ye),N.setScissorTest(be),ge=-1;return}if(o.__webglFramebuffer===void 0)yt.setupRenderTarget(e);else if(o.__hasExternalTextures)yt.rebindTextures(e,vt.get(e.texture).__webglTexture,vt.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&vt.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);yt.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=vt.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&yt.useMultisampledRTT(e)===!1?vt.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ve.copy(e.viewport),ye.copy(e.scissor),be=e.scissorTest}else ve.copy(tt).multiplyScalar(Te).round(),ye.copy(nt).multiplyScalar(Te).round(),be=rt;if(n!==0&&(r=oe),N.bindFramebuffer(M.FRAMEBUFFER,r)&&N.drawBuffers(e,r),N.viewport(ve),N.scissor(ye),N.setScissorTest(be),i){let r=vt.get(e.texture);M.framebufferTexture2D(M.FRAMEBUFFER,M.COLOR_ATTACHMENT0,M.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a)for(let r=0;r<e.textures.length;r++){let i=vt.get(e.textures[r]);M.framebufferTextureLayer(M.FRAMEBUFFER,M.COLOR_ATTACHMENT0+r,i.__webglTexture,n,t)}else if(e!==null&&n!==0){let t=vt.get(e.texture);M.framebufferTexture2D(M.FRAMEBUFFER,M.COLOR_ATTACHMENT0,M.TEXTURE_2D,t.__webglTexture,n)}ge=-1},this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){F(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=vt.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=N.getBoundFramebuffer(M.READ_FRAMEBUFFER);N.bindFramebuffer(M.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&M.readBuffer(M.COLOR_ATTACHMENT0+s);let u=sr(o);if(u.__formatReadable===!1){F(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){F(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&M.readPixels(t,n,r,i,dn.convert(c),dn.convert(l),a)}finally{N.bindFramebuffer(M.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=vt.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=N.getBoundFramebuffer(M.READ_FRAMEBUFFER);N.bindFramebuffer(M.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&M.readBuffer(M.COLOR_ATTACHMENT0+s);let f=sr(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=M.createBuffer();M.bindBuffer(M.PIXEL_PACK_BUFFER,p),M.bufferData(M.PIXEL_PACK_BUFFER,a.byteLength,M.STREAM_READ),M.readPixels(t,n,r,i,dn.convert(u),dn.convert(d),0),M.bindBuffer(M.PIXEL_PACK_BUFFER,null),N.bindFramebuffer(M.READ_FRAMEBUFFER,o);let m=M.fenceSync(M.SYNC_GPU_COMMANDS_COMPLETE,0);return M.flush(),await function(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}(M,m,4),M.bindBuffer(M.PIXEL_PACK_BUFFER,p),M.getBufferSubData(M.PIXEL_PACK_BUFFER,0,a),M.bindBuffer(M.PIXEL_PACK_BUFFER,null),M.deleteBuffer(p),M.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;yt.setTexture2D(e,0),N.activeTexture(M.TEXTURE0),M.copyTexSubImage2D(M.TEXTURE_2D,n,0,0,o,s,i,a),N.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=dn.convert(t.format),_=dn.convert(t.type),v;t.isData3DTexture?(yt.setTexture3D(t,0),v=M.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(yt.setTexture2DArray(t,0),v=M.TEXTURE_2D_ARRAY):(yt.setTexture2D(t,0),v=M.TEXTURE_2D),N.activeTexture(M.TEXTURE0),N.pixelStorei(M.UNPACK_FLIP_Y_WEBGL,t.flipY),N.pixelStorei(M.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),N.pixelStorei(M.UNPACK_ALIGNMENT,t.unpackAlignment);let y=N.getParameter(M.UNPACK_ROW_LENGTH),b=N.getParameter(M.UNPACK_IMAGE_HEIGHT),x=N.getParameter(M.UNPACK_SKIP_PIXELS),S=N.getParameter(M.UNPACK_SKIP_ROWS),C=N.getParameter(M.UNPACK_SKIP_IMAGES);N.pixelStorei(M.UNPACK_ROW_LENGTH,h.width),N.pixelStorei(M.UNPACK_IMAGE_HEIGHT,h.height),N.pixelStorei(M.UNPACK_SKIP_PIXELS,l),N.pixelStorei(M.UNPACK_SKIP_ROWS,u),N.pixelStorei(M.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=vt.get(e),r=vt.get(t),h=vt.get(n.__renderTarget),g=vt.get(r.__renderTarget);N.bindFramebuffer(M.READ_FRAMEBUFFER,h.__webglFramebuffer),N.bindFramebuffer(M.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(M.framebufferTextureLayer(M.READ_FRAMEBUFFER,M.COLOR_ATTACHMENT0,vt.get(e).__webglTexture,i,d+n),M.framebufferTextureLayer(M.DRAW_FRAMEBUFFER,M.COLOR_ATTACHMENT0,vt.get(t).__webglTexture,a,m+n)),M.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,M.DEPTH_BUFFER_BIT,M.NEAREST);N.bindFramebuffer(M.READ_FRAMEBUFFER,null),N.bindFramebuffer(M.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||vt.has(e)){let n=vt.get(e),r=vt.get(t);N.bindFramebuffer(M.READ_FRAMEBUFFER,se),N.bindFramebuffer(M.DRAW_FRAMEBUFFER,ce);for(let e=0;e<c;e++)w?M.framebufferTextureLayer(M.READ_FRAMEBUFFER,M.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):M.framebufferTexture2D(M.READ_FRAMEBUFFER,M.COLOR_ATTACHMENT0,M.TEXTURE_2D,n.__webglTexture,i),T?M.framebufferTextureLayer(M.DRAW_FRAMEBUFFER,M.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):M.framebufferTexture2D(M.DRAW_FRAMEBUFFER,M.COLOR_ATTACHMENT0,M.TEXTURE_2D,r.__webglTexture,a),i===0?T?M.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):M.copyTexSubImage2D(v,a,f,p,l,u,o,s):M.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,M.COLOR_BUFFER_BIT,M.NEAREST);N.bindFramebuffer(M.READ_FRAMEBUFFER,null),N.bindFramebuffer(M.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?M.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?M.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):M.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?M.texSubImage2D(M.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?M.compressedTexSubImage2D(M.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):M.texSubImage2D(M.TEXTURE_2D,a,f,p,o,s,g,_,h);N.pixelStorei(M.UNPACK_ROW_LENGTH,y),N.pixelStorei(M.UNPACK_IMAGE_HEIGHT,b),N.pixelStorei(M.UNPACK_SKIP_PIXELS,x),N.pixelStorei(M.UNPACK_SKIP_ROWS,S),N.pixelStorei(M.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&M.generateMipmap(v),N.unbindTexture()},this.initRenderTarget=function(e){vt.get(e).__webglFramebuffer===void 0&&yt.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?yt.setTextureCube(e,0):e.isData3DTexture?yt.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?yt.setTexture2DArray(e,0):yt.setTexture2D(e,0),N.unbindTexture()},this.resetState=function(){pe=0,me=0,he=null,N.reset(),pn.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return ln}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=ur._getDrawingBufferColorSpace(e),t.unpackColorSpace=ur._getUnpackColorSpace()}},B={hp:1e3,downTime:2.6,shed:{shoulder:.8,waist:.6,chest:.4,back:.2},baseRepair:260,bodyHeight:4.8,hitRadius:2.6,radius:2.2,eyeHeight:7.2,walkSpeed:16,walkResponse:9,boostSpeed:46,boostResponse:4.5,brakeResponse:7,airResponse:2.2,dash:{speed:88,time:.2,cooldown:.42,energy:16},riseAccel:78,riseMaxSpeed:21,gravity:40,fallMaxSpeed:48,energy:{max:100,boostDrain:13,riseDrain:30,regenGround:58,regenAir:6,regenDelay:.35,overheatRecoverAt:90},stickTurnRate:1.1,keyTurnRate:2.3,pitchMin:-.6,pitchMax:.7},lv={chainWait:.9,handoff:1,finish:1.4,charge:.3,stop:.55,plant:14,beside:4.5,brake:.15,sweep:.6,low:7,slayBrake:.12,arrive:{time:1.5,height:80,quiet:8}},uv={howitzer:{name:`砲腕の無人機`,weak:{gravity:.5},scale:1,radius:2.6,parts:{core:{label:`胴体`,hp:1700,offset:[0,5.7,0],radius:1.6},head:{label:`頭部`,hp:330,offset:[0,7.7,.2],radius:.85},armR:{label:`砲腕`,hp:560,offset:[-2.8,5.6,1.6],radius:1.35},armL:{label:`ミサイル腕`,hp:470,offset:[2.8,5.6,1],radius:1.35},legs:{label:`脚部`,hp:620,offset:[0,2.3,.2],radius:1.6}},aimOrder:[`armR`,`core`],breakCoreDamage:.2,aggroRange:72,giveUpRange:150,leash:200,fireRange:115,wander:14,repair:.4,range:30,speed:13,speedNoLegs:4,turnRate:1.9,turnRateNoLegs:.8,spread:.02,spreadNoHead:.16,shell:{interval:3.1,charge:.75,speed:105,damage:150,size:1,life:2.2,muzzle:[-2.9,5,6.6]},missile:{interval:5.2,count:4,gap:.14,speed:50,homing:1.35,damage:42,life:3.4,muzzle:[2.9,5.4,3]},ram:{range:8.5,cooldown:1.8,damage:70},respawn:14},watcher:{name:`見張り`,weak:{slash:.5},scale:.72,radius:2.4,parts:{core:{label:`胴体`,hp:340,offset:[0,5.4,0],radius:1.8},armR:{label:`銃腕`,hp:170,offset:[-2.1,5.2,1.4],radius:1.3}},aimOrder:[`core`],breakCoreDamage:.4,aggroRange:58,giveUpRange:110,leash:130,fireRange:80,wander:22,repair:.12,range:28,speed:11,speedNoLegs:4,turnRate:2.4,turnRateNoLegs:.8,spread:.03,spreadNoHead:.03,shell:{interval:1.9,charge:.45,speed:85,damage:45,size:.45,life:1.6,muzzle:[-2.1,5,4.6]},ram:{range:7,cooldown:1.8,damage:30},respawn:12},crawler:{name:`群れ`,weak:{blast:.5},scale:.5,radius:2.6,parts:{core:{label:`胴体`,hp:130,offset:[0,4.2,0],radius:2.4}},aimOrder:[`core`],breakCoreDamage:0,aggroRange:50,giveUpRange:105,leash:130,fireRange:0,wander:12,repair:.04,range:4,speed:21,speedNoLegs:4,turnRate:4,turnRateNoLegs:.8,spread:0,spreadNoHead:0,ram:{range:6,cooldown:1.3,damage:26},respawn:22},colossus:{name:`巨砲`,weak:{gravity:.5},scale:2.6,radius:2.6,parts:{core:{label:`胴体`,hp:15e3,offset:[0,5.7,0],radius:1.6},head:{label:`頭部`,hp:2600,offset:[0,7.7,.2],radius:.85},armR:{label:`巨砲`,hp:4200,offset:[-2.8,5.6,1.6],radius:1.35},armL:{label:`ミサイル腕`,hp:3400,offset:[2.8,5.6,1],radius:1.35},legs:{label:`脚部`,hp:5200,offset:[0,2.3,.2],radius:1.6}},aimOrder:[`armR`,`core`],breakCoreDamage:.2,aggroRange:85,giveUpRange:165,leash:210,fireRange:125,wander:55,repair:1,range:55,speed:14,speedNoLegs:4,turnRate:1.1,turnRateNoLegs:.45,spread:.012,spreadNoHead:.14,shell:{interval:3.4,charge:1.3,speed:135,damage:1e3,size:2.4,life:2,muzzle:[-2.9,5,6.6]},missile:{interval:6,count:8,gap:.12,speed:52,homing:1.2,damage:85,life:3.6,muzzle:[2.9,5.4,3]},ram:{range:13,cooldown:2,damage:400},respawn:60},jammer:{name:`妨害機`,weak:{bullet:.4},scale:.95,radius:2.5,jam:{radius:72,edge:14},parts:{core:{label:`胴体`,hp:800,offset:[0,5.4,0],radius:1.8},head:{label:`アンテナ`,hp:300,offset:[0,9.2,-.2],radius:1.5},armR:{label:`銃腕`,hp:260,offset:[-2.2,5.3,1.4],radius:1.3}},aimOrder:[`head`,`core`],breakCoreDamage:.3,aggroRange:55,giveUpRange:115,leash:110,fireRange:85,wander:10,repair:.25,range:34,speed:9,speedNoLegs:4,turnRate:1.8,turnRateNoLegs:.8,spread:.03,spreadNoHead:.03,shell:{interval:1.6,charge:.4,speed:90,damage:55,size:.5,life:1.6,muzzle:[-2.2,5,4.6]},ram:{range:7,cooldown:1.8,damage:40},respawn:30}},dv={machine:`術甲`,machineRead:`じゅっこう`,slots:4,maxLevel:5,startPoints:6,perLevel:.2,radiusPerLevel:.07,reach:26,range:70,exp:{first:50,growth:1.28,gain:{crawler:5,watcher:14,jammer:38,howitzer:45,colossus:420}},start:[`pull`,`lift`,`press`,`drop`],list:{pull:{name:`引力`,school:`引`,desc:`狙った敵の周りにいる敵を、一か所へ引き寄せる`,cooldown:7,energy:18,radius:27,time:1,force:34,damage:30},lift:{name:`衝天`,school:`浮`,desc:`敵を宙へ突き上げる。浮いている間に撃ち込むほど高く上がり、落ちた瞬間、溜めた分が周りごと弾ける`,cooldown:8,energy:22,radius:11,time:2.2,extend:1.6,height:8,climb:7,climbAt:1500,damage:110,burst:.5,splash:.6,splashRadius:13},press:{name:`重圧`,school:`重`,desc:`敵の重さを何倍にもして押さえ込む。浮いた敵に使うと、溜めた分を残らず地面へ叩きつける`,cooldown:6,energy:20,radius:13,time:1.8,damage:90,crash:380,burst:1},drop:{name:`落星`,school:`重`,desc:`自分の浮揚を切り、敵の頭上へ落ちる。高いほど、機体が重いほど強い`,cooldown:7,energy:24,radius:14,damage:260,jump:34,rise:.42,dive:78,heightBonus:26,stun:.8},rush:{name:`縮地`,school:`刃`,desc:`狙った部位へ一気に踏み込み、斬り抜ける。部位を落とすのに向く`,cooldown:4,energy:20,radius:8,damage:270,reach:60,tilt:.5},shards:{name:`礫弾`,school:`引`,desc:`足元の瓦礫を浮かせ、狙った敵へ撃ち出す`,cooldown:6,energy:18,radius:0,count:6,damage:48,speed:78,homing:6},ward:{name:`反し`,school:`引`,desc:`しばらくの間、飛んできた弾をつかんで敵へ投げ返す`,cooldown:13,energy:26,radius:10,time:3.2,damage:1},feather:{name:`軽身`,school:`浮`,desc:`機体を羽のように軽くする。速くなり、エネルギーが減りにくい`,cooldown:16,energy:10,radius:0,time:7,lift:1.8,speed:1.22,thrift:.4}}},fv={frame:10,cargo:.04,handMin:2,usual:26,overheatLift:.4,recoil:62,stagger:.55,staggerMax:260,fallCut:2.1,slamKeep:.3,steps:{load:[.4,.8,1,1.3,1.8],response:[1.3,1,.85,.48,.28],speed:[1.04,1,.97,.7,.45],rise:[1.1,1,.92,.65,.35],drain:[.8,1,1.15,1.7,2.5],regen:[1.2,1,.88,.6,.4]},labels:[{to:.65,text:`軽い`},{to:.9,text:`余裕あり`},{to:1,text:`いっぱい`},{to:1.3,text:`浮揚が足りない`},{to:99,text:`ほとんど動けない`}]},pv=Object.keys(dv.list),mv=e=>dv.list[e],hv=()=>({level:1,exp:0,learned:Object.fromEntries(dv.start.map(e=>[e,1])),set:[...dv.start]}),gv=(e,t)=>e.learned[t]??0,_v=e=>dv.startPoints+e.level-1-pv.reduce((t,n)=>t+gv(e,n),0),vv=e=>1+dv.perLevel*(e-1),yv=(e,t)=>mv(e).radius*(1+dv.radiusPerLevel*(t-1)),bv=e=>Math.round(dv.exp.first*dv.exp.growth**(e-1));function xv(e,t){let n=e.level;for(e.exp+=t;e.exp>=bv(e.level);)e.exp-=bv(e.level++);return e.level-n}function Sv(e){if(!e||!Number.isFinite(e.level)||!Number.isFinite(e.exp)||!e.learned||!Array.isArray(e.set))return hv();let t={level:e.level,exp:e.exp,learned:{},set:[]};for(let n of pv)gv(e,n)>0&&(t.learned[n]=Math.min(dv.maxLevel,gv(e,n)));return _v(t)<0?{...hv(),level:e.level,exp:e.exp}:(t.set=Array.from({length:dv.slots},(n,r)=>e.set[r]&&gv(t,e.set[r])>0&&e.set.indexOf(e.set[r])===r?e.set[r]:null),t)}var Cv={attrs:{bullet:`弾`,blast:`爆`,gravity:`重`,slash:`斬`,wreck:`誘爆`},states:{float:{name:`浮遊`,desc:`宙に浮いて動けない`,base:.35},pinned:{name:`重圧`,desc:`押さえ込まれて動けない`,base:.2},broken:{name:`損傷`,desc:`狙った部位の耐久が残り3分の1以下`,base:0}},brokenAt:.33,crit:{chance:.05,broken:.1,rate:2}},wv=[`bullet`,`blast`,`gravity`,`slash`],Tv=Object.keys(Cv.states),Ev=e=>Cv.attrs[e],ey=e=>Cv.states[e],ty=e=>e.kind===`blade`?`slash`:e.blast>0||e.kind===`missile`?`blast`:`bullet`;function ny(e,t){let n=[];return e.air>.5?n.push(`float`):e.pin>0&&n.push(`pinned`),S2(e,t)&&n4(e,t)<=Cv.brokenAt&&n.push(`broken`),n}function ry(e,t,n,r,i,a,o,s){if(t.mode===`dead`||!S2(t,n))return 0;let{rate:c,why:l}=function(e,t,n,r){if(r===`wreck`)return{rate:1,why:[]};let i=[],a=1;for(let r of ny(t,n)){let t=Cv.states[r].base+(e[r]??0);t>0&&i.push(Cv.states[r].name),a+=t}let o=x2(t).weak?.[r]??0;return o>0&&i.push(`弱点`),{rate:a*(1+(e[r]??0))*(1+o)*(n===`core`?1:1+(e.part??0)),why:i}}(e.stats.bonus,t,n,i),{crit:u}=Cv,d=i===`wreck`?0:u.chance+(e.stats.bonus.crit??0)+(n4(t,n)<=Cv.brokenAt?u.broken:0),f=!!e.rng&&e.rng()<d,p=r*c*(f?u.rate:1);if(t.air>.5){t.stored+=p;let e=Math.min(t.extend,p/900);t.extend-=e,t.float>0&&(t.float+=e)}return o4(t,n,p,a,o,{attr:i,rate:c*(f?u.rate:1),why:l,pos:s,crit:f}),p}var iy=(e=0,t=0,n=0)=>({x:e,y:t,z:n}),ay=(e,t,n)=>Math.min(n,Math.max(t,e)),oy=(e,t,n)=>e+(t-e)*n,sy=(e,t)=>1-Math.exp(-e*t);function cy(e){let t=(e+Math.PI)%(Math.PI*2);return(t<0?t+Math.PI*2:t)-Math.PI}function ly(e,t,n){return cy(e+ay(cy(t-e),-n,n))}var uy=(e,t)=>Math.hypot(e.x-t.x,e.z-t.z),dy=(e,t)=>Math.hypot(e.x-t.x,e.y-t.y,e.z-t.z);function fy(e,t,n){let r=Math.sin(t),i=Math.cos(t);return{x:e.x+n.x*i+n.z*r,y:e.y+n.y,z:e.z-n.x*r+n.z*i}}function py(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var my=()=>({left:0,step:0,rest:0,recover:0,finish:!1}),hy=()=>({armR:my(),armL:my()});function gy(e,t){let n=e.stats[t].melee;return e.stats.armR.melee&&e.stats.armL.melee&&!e.inv.cargo.hand&&n.pair||n.combo}function _y(e,t){let n=t===`armR`?`armL`:`armR`;if(e.swing[n].left>0||e.swing[n].recover>0)return!1;if(!e.stats.armR.melee||!e.stats.armL.melee||e.inv.cargo.hand)return!0;let{rest:r,step:i}=e.swing.armR;return(r>0&&i>=lv.handoff&&e.wait.armL<=0)==(t===`armL`)}var vy=e=>x2(e).radius*x2(e).scale;function yy(e,t){let n=uy(e,t)||1,r=(t.x-e.x)/n,i=(t.z-e.z)/n,a=iy(t.x+i*lv.beside,0,t.z-r*lv.beside),o=uy(e,a)||1;return{x:(a.x-e.x)/o,z:(a.z-e.z)/o}}function by(e,t,n,r,i,a,o){let s=y2.every(e=>!x2(t).parts[e]||n4(t,e)>=1);a4(t,o),ry(e,t,n,r,`slash`,i,o);let c=o.find(e=>e.type===`enemyDown`&&e.enemy===t.id);c?.type===`enemyDown`&&(c.cut??={dir:i,tilt:a,clean:s})}function xy(e,t,n,r,i){let a=e.stats[t].melee,o=e.player,s=e.swing[t],c=gy(e,t),l=a.windup;if(n){let i=uy(o.pos,n.pos)-vy(n);if(i>a.reach){let n=t===`armL`&&!e.stats.armR.melee&&r<lv.charge;if(i>a.reach+a.lunge||n||o.overheated||o.dashTime>0)return!1}let s=i-a.reach*lv.stop;s>1&&o.dashTime<=0&&!o.overheated&&(o.dashDir=yy(o.pos,n.pos),o.dashTime=s/B.dash.speed,o.vel.y=ay((n.pos.y-o.pos.y)/o.dashTime,0,60),l=Math.max(l,o.dashTime+.02))}return!n&&!(e.stats.armR.melee&&e.stats.armL.melee)&&!e.enemies.some(e=>e.mode!==`dead`&&e.arrive<=0&&uy(e.pos,o.pos)-vy(e)<a.reach)?!1:(s.step=s.rest>0?(s.step+1)%c.length:0,s.left=l,s.finish=t===`armL`&&!!e.stats.armR.melee&&e.swing.armR.rest>0,s.finish&&(e.swing.armR.rest=0),s.rest=l+e.stats[t].interval+lv.chainWait,i.push({type:`swing`,arm:t,step:s.step,move:c[s.step].move,time:l}),!0)}var Sy={town:{name:`地下口の街`,safe:!0,seed:11,radius:78,clusters:26,blocksPerCluster:[2,4],blockHalfSize:[2.5,5.5],blockHeight:[4,11],power:{grade:0,hp:1,damage:1,roll:0},look:{haze:`#a8b7a6`,sky:`#46656a`,ground:`#c9d2bd`},groups:[],portals:[{x:0,z:62,to:`waste`,at:[0,4,0]}],arrive:[0,-6,0]},waste:{name:`錆の荒野`,seed:20261229,radius:300,clusters:26,blocksPerCluster:[2,5],blockHalfSize:[3,9],blockHeight:[3,26],power:{grade:0,hp:1,damage:1,roll:0},look:{haze:`#bdb089`,sky:`#4a6c78`,ground:`#ffffff`},groups:[{type:`watcher`,x:-8,z:78,count:1},{type:`jammer`,x:132,z:22,count:1},{type:`watcher`,x:100,z:8,count:1},{type:`watcher`,x:-88,z:25,count:1},{type:`watcher`,x:-45,z:-85,count:1},{type:`crawler`,x:65,z:135,count:6},{type:`crawler`,x:-170,z:-20,count:7},{type:`howitzer`,x:150,z:-45,count:1},{type:`howitzer`,x:-95,z:150,count:1},{type:`jammer`,x:-120,z:128,count:1},{type:`colossus`,x:20,z:-185,count:1}],portals:[{x:0,z:-20,to:`town`,at:[0,44,3.1416]},{x:-20,z:272,to:`valley`,at:[0,-226,0]}],site:{x:20,z:205,cost:600}},valley:{name:`灰の谷`,seed:7302,radius:280,clusters:32,blocksPerCluster:[3,6],blockHalfSize:[4,11],blockHeight:[8,38],power:{grade:1,hp:1.8,damage:1.4,roll:.1},look:{haze:`#8f9499`,sky:`#3d4650`,ground:`#a7adb8`},groups:[{type:`watcher`,x:30,z:-150,count:3},{type:`crawler`,x:-90,z:-90,count:9},{type:`howitzer`,x:95,z:-70,count:2},{type:`jammer`,x:0,z:-10,count:1},{type:`crawler`,x:130,z:70,count:8},{type:`howitzer`,x:-130,z:60,count:2},{type:`colossus`,x:-40,z:165,count:1}],portals:[{x:0,z:-252,to:`waste`,at:[-20,248,3.1416]},{x:90,z:240,to:`graveyard`,at:[0,-206,0]}],site:{x:60,z:130,cost:1400}},graveyard:{name:`巨砲の墓場`,seed:4419,radius:260,clusters:14,blocksPerCluster:[1,3],blockHalfSize:[5,14],blockHeight:[4,20],power:{grade:2,hp:2.8,damage:1.9,roll:.2},look:{haze:`#9c7468`,sky:`#40303c`,ground:`#b58f86`},groups:[{type:`howitzer`,x:60,z:-110,count:2},{type:`crawler`,x:-80,z:-80,count:12},{type:`colossus`,x:110,z:60,count:1},{type:`colossus`,x:-120,z:70,count:1},{type:`jammer`,x:20,z:110,count:2},{type:`colossus`,x:0,z:190,count:1}],portals:[{x:0,z:-232,to:`valley`,at:[90,216,3.1416]}],site:{x:0,z:0,cost:2600}}},Cy=e=>Sy[e],wy=.8;function Ty(e,t){let n=0;for(let r of e.blocks)Math.abs(t.x-r.x)<r.hx&&Math.abs(t.z-r.z)<r.hz&&t.y>=r.h-wy&&(n=Math.max(n,r.h));return n}function Ey(e,t,n,r){for(let i of e.blocks){if(t.y>=i.h-wy)continue;let e=ay(t.x,i.x-i.hx,i.x+i.hx),a=ay(t.z,i.z-i.hz,i.z+i.hz),o=t.x-e,s=t.z-a,c=Math.hypot(o,s);if(c>=r)continue;let l=r-c;if(c<1e-6){let e=i.hx-Math.abs(t.x-i.x),n=i.hz-Math.abs(t.z-i.z);o=e<n?Math.sign(t.x-i.x)||1:0,s=e<n?0:Math.sign(t.z-i.z)||1,c=1,l=Math.min(e,n)+r}o/=c,s/=c,t.x+=o*l,t.z+=s*l;let u=n.x*o+n.z*s;u<0&&(n.x-=o*u,n.z-=s*u)}let i=Math.hypot(t.x,t.z);i>e.radius&&(t.x*=e.radius/i,t.z*=e.radius/i)}function e2(e,t,n){for(let r of e.blocks){let e=0,i=1,a=[[t.x,n.x-t.x,r.x-r.hx,r.x+r.hx],[t.y,n.y-t.y,0,r.h],[t.z,n.z-t.z,r.z-r.hz,r.z+r.hz]];for(let[t,n,r,o]of a)if(Math.abs(n)<1e-9)(t<r||t>o)&&(e=2);else{let a=(r-t)/n,s=(o-t)/n;e=Math.max(e,Math.min(a,s)),i=Math.min(i,Math.max(a,s))}if(e<=i)return!0}return!1}function t2(e,t){let n=fv.steps.load,r=fv.steps[e];if(t<=n[0])return r[0];for(let e=1;e<n.length;e++)if(t<=n[e])return r[e-1]+(r[e]-r[e-1])*(t-n[e-1])/(n[e]-n[e-1]);return r[r.length-1]}var n2=e=>fv.labels.find(t=>e<=t.to).text,r2=(e=B.hp,t=1,n=B.energy.max)=>({hp:e,maxHp:e,speed:t,lost:[],mass:fv.usual,lift:fv.usual/.8,dive:0,thrift:1,down:0,pos:iy(),vel:iy(),yaw:0,pitch:0,grounded:!0,boosting:!1,rising:!1,energy:n,maxEnergy:n,overheated:!1,regenWait:0,dashTime:0,dashCooldown:0,dashDir:{x:0,z:1}}),i2=e=>e.mass/(e.lift*(e.overheated?fv.overheatLift:1));function a2(e,t,n,r,i,a=null){if(a)e.yaw=ly(e.yaw,a.yaw,Math.abs(cy(a.yaw-e.yaw))*sy(9,n)),e.pitch+=(a.pitch-e.pitch)*sy(9,n);else{let r=t.moveX*Math.abs(t.moveX)*B.stickTurnRate*n;e.yaw=cy(e.yaw-r-t.lookX),e.pitch+=t.lookY}e.pitch=ay(e.pitch,B.pitchMin,B.pitchMax);let o=Math.hypot(t.moveX,t.moveY),s=o>1?1/o:1,c=t.moveX*s,l=t.moveY*s,u=Math.sin(e.yaw),d=Math.cos(e.yaw),f=i2(e),p=e.mass/e.lift,m=u*l-d*c,h=d*l+u*c,g=o>.12;if(e.dashCooldown=Math.max(0,e.dashCooldown-n),t.dash&&e.dashCooldown===0&&!e.overheated){let t=g?Math.hypot(m,h):1;e.dashDir=g?{x:m/t,z:h/t}:{x:u,z:d},e.dashTime=B.dash.time,e.dashCooldown=B.dash.cooldown,o2(e,B.dash.energy,i),i.push({type:`dash`,dirX:e.dashDir.x,dirZ:e.dashDir.z})}if(e.boosting=t.boost&&g&&!e.overheated,e.rising=t.rise&&!e.overheated,e.dashTime>0)e.dashTime-=n,e.vel.x=e.dashDir.x*B.dash.speed,e.vel.z=e.dashDir.z*B.dash.speed,e.vel.y=Math.max(e.vel.y,0);else{let t=g?(e.boosting?B.boostSpeed:B.walkSpeed)*e.speed*t2(`speed`,f):0,r=sy((e.boosting?B.boostResponse:e.grounded?g?B.walkResponse:B.brakeResponse:B.airResponse)*t2(`response`,f),n);e.vel.x+=(m*t-e.vel.x)*r,e.vel.z+=(h*t-e.vel.z)*r}if(e.rising)e.vel.y=Math.min(B.riseMaxSpeed*t2(`rise`,f),e.vel.y+B.riseAccel*t2(`rise`,f)*n);else if(e.dashTime<=0){let t=e.overheated?fv.fallCut:1;e.vel.y=Math.max(-B.fallMaxSpeed*t,e.vel.y-B.gravity*t*n)}e.dive>0&&(e.vel.y=-e.dive);let _=e.grounded;e.pos.x+=e.vel.x*n,e.pos.z+=e.vel.z*n,Ey(r,e.pos,e.vel,B.radius);let v=Ty(r,e.pos);e.pos.y+=e.vel.y*n,e.grounded=e.pos.y<=v,e.grounded&&(!_&&e.vel.y<-4&&(i.push({type:`land`,impact:ay(-e.vel.y/B.fallMaxSpeed*(.5+.5*e.mass/fv.usual),0,1),slam:e.overheated||e.dive>0}),e.overheated||e.dive>0)&&(e.vel.x*=fv.slamKeep,e.vel.z*=fv.slamKeep),e.pos.y=v,e.vel.y=Math.max(0,e.vel.y));let y=((e.boosting?B.energy.boostDrain:0)+(e.rising?B.energy.riseDrain*t2(`drain`,p):0))*e.thrift;if(y>0)o2(e,y*n,i);else{if(e.regenWait=Math.max(0,e.regenWait-n),e.regenWait===0){let t=(e.grounded?B.energy.regenGround:B.energy.regenAir)*t2(`regen`,p);e.energy=Math.min(e.maxEnergy,e.energy+t*n)}e.overheated&&e.energy>=B.energy.overheatRecoverAt/B.energy.max*e.maxEnergy&&(e.overheated=!1,i.push({type:`liftBack`}))}}function o2(e,t,n){e.energy=Math.max(0,e.energy-t),e.regenWait=B.energy.regenDelay,e.energy===0&&!e.overheated&&(e.overheated=!0,n.push({type:`overheat`}))}var s2=()=>({wait:{},ward:0,feather:0,drop:null,rush:null,pulls:[]}),c2=e=>Math.min(1,1/x2(e).scale),l2=iy(0,1,0),u2=e=>e.enemies.find(t=>t.id===e.lock.enemy&&t.mode!==`dead`)??null,d2=(e,t,n)=>e.enemies.filter(e=>e.mode!==`dead`&&e.arrive<=0&&uy(e.pos,t)<n+x2(e).radius*x2(e).scale);function f2(e,t,n,r,i,a=l2,o=`gravity`){a4(t,i),ry(e,t,n,r,o,a,i)}function p2(e,t){let n=e.player;return n.down>0||(e.casting.wait[t]??0)>0?`wait`:n.overheated||n.energy<mv(t).energy*.5?`energy`:null}function m2(e,t,n){let r=e.enemies[t.enemy];t.burst>=1&&h2(e,r,t.pos,t.burst,n),f2(e,r,`core`,t.fall+t.burst,n)}function h2(e,t,n,r,i){let{splash:a,splashRadius:o}=dv.list.lift;i.push({type:`burst`,enemy:t.id,pos:n,amount:r});for(let s of d2(e,n,o)){if(s===t)continue;let{stored:c}=s;f2(e,s,`core`,r*a*(1-.5*ay(uy(s.pos,n)/o,0,1)),i),s.stored=c}}function g2(e,t,n,r){let i=t;for(let a=0;a<3;a++){let a=Math.hypot(i.x-e.x,i.y-e.y,i.z-e.z)/r;i={x:t.x+n.x*a,y:t.y+n.y*a,z:t.z+n.z*a}}return i}function _2(e,t,n,r,i){let a=t.x-e.x,o=t.y-e.y,s=t.z-e.z,c=Math.hypot(a,o,s)||1,l=()=>(i()-.5)*2*r;a=a/c+l(),o=o/c+l(),s=s/c+l();let u=n/Math.hypot(a,o,s);return{x:a*u,y:o*u,z:s*u}}function v2(e,t,n,r){let i=t.x-e.x,a=t.y-e.y,o=t.z-e.z,s=e.x-n.x,c=e.y-n.y,l=e.z-n.z,u=s*s+c*c+l*l-r*r;if(u<=0)return 0;let d=i*i+a*a+o*o,f=s*i+c*a+l*o,p=f*f-d*u;if(d===0||p<0)return null;let m=(-f-Math.sqrt(p))/d;return m>=0&&m<=1?m:null}var y2=[`core`,`head`,`armR`,`armL`,`legs`],b2=uv,x2=e=>b2[e.type],S2=(e,t)=>e.parts[t]>0;function C2(e,t,n,r,i=e,a={hp:1,damage:1}){let o=b2[t];return{id:e,type:t,group:i,power:a,goal:iy(n,0,r),goalWait:1+e%5,home:iy(n,0,r),pos:iy(n,0,r),vel:iy(),yaw:Math.atan2(-n,-r),mode:`idle`,parts:Object.fromEntries(y2.map(e=>[e,(o.parts[e]?.hp??0)*a.hp])),strafe:1,strafeTime:2,shellWait:1.4,charge:0,missileWait:3,missilesLeft:0,ramWait:0,respawn:0,float:0,air:0,airVel:0,fall:0,stored:0,burst:0,extend:0,pin:0,stun:0,arrive:0,fresh:0}}var w2=(e,t)=>{let n=x2(e).scale;return fy(e.pos,e.yaw,iy(t[0]*n,t[1]*n,t[2]*n))},T2=(e,t)=>x2(e).parts[t]??x2(e).parts.core,E2=(e,t)=>w2(e,T2(e,t).offset),e4=(e,t)=>T2(e,t).radius*x2(e).scale,t4=(e,t)=>T2(e,t).hp*e.power.hp,n4=(e,t)=>e.parts[t]/t4(e,t),r4=(e,t)=>T2(e,t).label,i4=(e,t)=>(x2(e).shell?.damage??0)*e.power.damage>=t;function a4(e,t){(e.mode===`idle`||e.mode===`return`)&&(e.mode=`fight`,t.push({type:`enemyAlert`,enemy:e.id,quiet:e.fresh>0}))}function o4(e,t,n,r,i,a){if(e.mode===`dead`||e.arrive>0||!S2(e,t))return;a&&i.push({type:`damage`,enemy:e.id,part:t,amount:n,attr:a.attr,rate:a.rate,why:a.why,crit:!!a.crit,pos:a.pos??E2(e,t)});let o=t4(e,t),s=e=>e<=o*.33?2:+(e<=o*.66),c=s(e.parts[t]);e.parts[t]=Math.max(0,e.parts[t]-n);let l=s(e.parts[t]);for(let n=c+1;n<=l;n++)i.push({type:`damageStage`,enemy:e.id,part:t,stage:n,dir:r});e.parts[t]>0||(t===`core`?(e.mode=`dead`,e.respawn=x2(e).respawn,i.push({type:`enemyDown`,enemy:e.id,pos:E2(e,`core`)})):(i.push({type:`partBreak`,enemy:e.id,part:t,pos:E2(e,t),dir:r}),t===`armR`&&(e.charge=0),t===`armL`&&(e.missilesLeft=0),o4(e,`core`,t4(e,`core`)*x2(e).breakCoreDamage,r,i,a&&{attr:`wreck`,rate:1,why:[]})))}function s4(e,t,n,r,i,a,o){let s=x2(e);if(e.mode===`dead`)return e.respawn-=n,e.respawn<=0&&(Object.assign(e,C2(e.id,e.type,e.home.x,e.home.z,e.group,e.power),{arrive:lv.arrive.time,fresh:lv.arrive.quiet}),o.push({type:`enemySpawn`,enemy:e.id})),{ram:!1};if(e.fresh=Math.max(0,e.fresh-n),e.arrive>0)return e.arrive=Math.max(0,e.arrive-n),e.pos.y=Ty(r,iy(e.pos.x,0,e.pos.z))+lv.arrive.height*(e.arrive/lv.arrive.time)**2,e.arrive===0&&o.push({type:`enemyArrive`,enemy:e.id}),{ram:!1};if(function(e,t,n,r){if(e.float<=0&&e.air<=0&&e.stun<=0)return!1;e.stun=Math.max(0,e.stun-n),e.pin=Math.max(0,e.pin-n),e.charge=e.missilesLeft=0;let i=1-sy(6,n);if(e.vel.x*=i,e.vel.z*=i,e.float>0){e.float-=n,e.airVel=0;let{height:t,climb:r,climbAt:i}=dv.list.lift;e.air+=((t+r*Math.min(1,e.stored/i))*c2(e)-e.air)*sy(7,n)}else if(e.air>0&&(e.airVel-=60*n,e.air+=e.airVel*n,e.air<=0)){e.air=0;let n={fall:e.fall,burst:e.stored*e.burst};e.fall=e.stored=e.burst=0,e.stun=Math.max(e.stun,.5),r.push({type:`enemyLand`,enemy:e.id,hard:e.airVel<-55,pos:iy(e.pos.x,t,e.pos.z),...n})}return e.pos.y=t+e.air,!0}(e,Ty(r,iy(e.pos.x,0,e.pos.z)),n,o))return Ey(r,e.pos,e.vel,s.radius*s.scale),{ram:!1};let c=uy(e.pos,t.pos);e.mode===`idle`&&t.active&&c<s.aggroRange&&a4(e,o),e.mode===`fight`&&(!t.active||c>s.giveUpRange||uy(e.pos,e.home)>s.leash)&&(e.mode=`return`,o.push({type:`enemyGiveUp`,enemy:e.id}),e.charge=e.missilesLeft=0),e.mode===`return`&&uy(e.pos,e.home)<6&&(e.mode=`idle`);let l=!s.parts.legs||S2(e,`legs`),u=l?s.speed:s.speedNoLegs,d=l?s.turnRate:s.turnRateNoLegs,f=!!s.shell&&S2(e,`armR`)||!!s.missile&&S2(e,`armL`),p=w2(e,[0,6,0]),m=iy(t.pos.x,t.pos.y+t.height,t.pos.z),h=0,g=0,_=!1;if(e.mode===`fight`){let l=(t.pos.x-e.pos.x)/(c||1),v=(t.pos.z-e.pos.z)/(c||1);e.yaw=ly(e.yaw,Math.atan2(l,v),d*n),e.strafeTime-=n,e.strafeTime<=0&&(e.strafe=i()<.5?-1:1,e.strafeTime=1.6+i()*2.4);let y=!e2(r,p,m),b=f&&y?s.range:s.ram.range-2,x=Math.max(-1,Math.min(1,(c-b)/12)),S=f&&y?e.strafe*.75:0,C=e.charge>0?.25:1;h=(l*x+v*S)*u*C,g=(v*x-l*S)*u*C;let w=y&&c<s.fireRange,T=!s.parts.head||S2(e,`head`)?s.spread:s.spreadNoHead;if(s.shell&&S2(e,`armR`)){if(e.charge>0){if(e.charge-=n,e.charge<=0){let n=s.shell,r=w2(e,n.muzzle);a({kind:`shell`,pos:r,vel:_2(r,g2(r,m,t.vel,n.speed),n.speed,T,i),life:n.life,damage:n.damage*e.power.damage,aim:null,homing:0,size:n.size,arm:null,blast:0}),o.push({type:`enemyFire`,enemy:e.id,kind:`shell`,pos:r}),e.charge=0,e.shellWait=n.interval*(.85+i()*.3)}}else(e.shellWait-=n)<=0&&w&&(o.push({type:`enemyCharge`,enemy:e.id}),e.charge=s.shell.charge)}if(s.missile&&S2(e,`armL`)&&(e.missileWait-=n)<=0&&(w||e.missilesLeft>0)){let t=s.missile;e.missilesLeft===0&&(e.missilesLeft=t.count);let n=w2(e,t.muzzle);a({kind:`missile`,pos:n,vel:_2(n,iy(m.x,m.y+c*.45,m.z),t.speed,.16,i),life:t.life,damage:t.damage*e.power.damage,aim:null,homing:S2(e,`head`)?t.homing:t.homing*.35,size:1,arm:null,blast:0}),o.push({type:`enemyFire`,enemy:e.id,kind:`missile`,pos:n}),e.missilesLeft--,e.missileWait=e.missilesLeft>0?t.gap:t.interval}e.ramWait=Math.max(0,e.ramWait-n),!f&&c<s.ram.range&&t.pos.y-e.pos.y<5+3*s.scale&&e.ramWait===0&&(e.ramWait=s.ram.cooldown,_=!0,o.push({type:`enemyRam`,enemy:e.id}))}else{let t=e.mode===`return`?e.home:e.goal,r=e.mode===`return`?u:u*.45;if(uy(e.pos,t)>3&&(e.yaw=ly(e.yaw,Math.atan2(t.x-e.pos.x,t.z-e.pos.z),d*n),h=Math.sin(e.yaw)*r,g=Math.cos(e.yaw)*r),e.goalWait-=n,e.mode===`idle`&&e.goalWait<=0){let t=i()*Math.PI*2,n=Math.sqrt(i())*s.wander;e.goal=iy(e.home.x+Math.sin(t)*n,0,e.home.z+Math.cos(t)*n),e.goalWait=4+i()*6+s.wander/u*1.5}}let v=sy(4,n);return e.vel.x+=(h-e.vel.x)*v,e.vel.z+=(g-e.vel.z)*v,e.pos.x+=e.vel.x*n,e.pos.z+=e.vel.z*n,Ey(r,e.pos,e.vel,s.radius*s.scale),e.pos.y=Ty(r,e.pos),{ram:_}}var c4={flight:75,stock:3,fov:58,lead:28,follow:3.5,fps:15,resolution:160,resolutionLarge:288,trail:{interval:.7,count:3}},l4={chipRate:.02,trialChips:[`airShot`,`pinShot`,`finisher`,`piercer`,`powder`,`gravity`,`edge`,`keen`],trialParts:[`sword`,`axe`],rollMax:.3,socketRates:[.45,.4,.15],life:90,pickRange:5,magnetRange:20,magnetSpeed:34,lostRate:.5,partWeight:2.5,matWeight:.02,bulky:10,level:{max:10,bonus:.06,cost:120,growth:1.5,resale:80},enemies:{watcher:{chips:[`watcher`,`piercer`,`keen`],partRate:.2,parts:{armR:`smg`},rareRate:.08,rare:[`harness`,`pods`,`cowl`,`heelJets`,`sword`]},crawler:{chips:[`crawler`,`airShot`],partRate:0,parts:{},rareRate:.02,rare:[`heelJets`,`pods`,`lames`]},howitzer:{chips:[`howitzer`,`powder`,`pinShot`],partRate:.35,parts:{armR:`howitzerArm`,armL:`missileArm`,legs:`heavyLegs`,head:`scope`},rareRate:.2,rare:[`prow`,`wings`,`skirt`,`helm`,`feeder`,`lames`,`axe`]},jammer:{chips:[`jammer`,`edge`],partRate:.4,parts:{head:`wiredHead`,armR:`smg`},rareRate:.2,rare:[`mantle`,`rack`,`jetShoulder`,`cowl`,`sword`]},colossus:{chips:[`colossus`,`gravity`,`finisher`],partRate:1,parts:{armR:`colossusArm`,armL:`missileArm`,legs:`colossusLegs`,head:`scope`},rareRate:1,rare:[`sideShield`,`prow`,`helm`,`feeder`,`jetShoulder`,`rack`]}}},u4={muzzle:{armR:[-2.3,5.4,5.5],armL:[2.3,5.4,4.6]},aimedHitScale:1.55,blastRate:.6,heavyDamage:60,lock:{breakScale:1.55,coneCos:.35,retargetDelay:.8,swarmDelay:.18,swarmRange:60}},d4={head:{visor:`一文字`,twin:`双眼`,mask:`仮面`,cluster:`複眼`},build:{slim:`細身`,middle:`中くらい`,heavy:`重量`},legs:{human:`人型`,reverse:`逆関節`,pillar:`柱脚`},start:{head:`cluster`,build:`heavy`,legs:`human`,scheme:`bone`}},f4={watcher:{name:`見張りのチップ`,interval:.88},crawler:{name:`群れのチップ`,chain:{radius:14,damage:100}},howitzer:{name:`砲腕のチップ`,blast:4},jammer:{name:`妨害機のチップ`,antiJam:!0},colossus:{name:`巨砲のチップ`,bonus:{part:.4}},airShot:{name:`浮き打ちのチップ`,bonus:{float:.6}},pinShot:{name:`圧し折りのチップ`,bonus:{pinned:.7}},finisher:{name:`追い撃ちのチップ`,bonus:{broken:.6}},piercer:{name:`徹甲のチップ`,bonus:{bullet:.3}},powder:{name:`炸薬のチップ`,bonus:{blast:.35}},gravity:{name:`重力のチップ`,bonus:{gravity:.4}},keen:{name:`急所のチップ`,bonus:{crit:.12}},edge:{name:`研ぎのチップ`,bonus:{slash:.5}}},p4={rifle:{name:`標準ライフル`,slot:`armR`,weight:2,desc:`癖がなく当てやすい`,sell:0,weapon:{kind:`rifle`,damage:15,interval:.105,speed:270,spread:.011,life:.9,homing:0,blast:0,size:1},gear:`rifle`},smg:{name:`軽機関銃`,slot:`armR`,weight:1.5,desc:`見張りの銃腕。弾は散るが連射が速い`,sell:140,weapon:{kind:`rifle`,damage:12,interval:.062,speed:240,spread:.028,life:.7,homing:0,blast:0,size:.8},gear:`smg`},missileArm:{name:`ミサイル腕`,slot:`armR`,weight:4,desc:`追いかけて、着弾で周りも巻き込む`,sell:400,weapon:{kind:`missile`,damage:74,interval:.46,speed:95,spread:.1,life:2.2,homing:3.2,blast:7,size:1},gear:`missile`},cannon:{name:`標準キャノン`,slot:`armL`,weight:3,desc:`重い一発を一定間隔で撃つ`,sell:0,weapon:{kind:`cannon`,damage:105,interval:1.5,speed:200,spread:0,life:1.2,homing:0,blast:0,size:1},gear:`cannon`},howitzerArm:{name:`榴弾砲腕`,slot:`armL`,weight:5,desc:`着弾で広く爆発する。群れに強い`,sell:450,weapon:{kind:`cannon`,damage:190,interval:2.3,speed:150,spread:0,life:1.6,homing:0,blast:12,size:1.7},gear:`howitzer`},colossusArm:{name:`巨砲`,slot:`armL`,weight:16,desc:`格上から奪った主砲。一発がとても重いが、機体が沈むほど重い`,sell:4e3,weapon:{kind:`cannon`,damage:1100,interval:4,speed:180,spread:0,life:1.8,homing:0,blast:18,size:2.8},gear:`colossus`},sword:{name:`長剣`,slot:`armR`,weight:3,desc:`踏み込んで3回続けて斬る。3回目がいちばん重い。前にいる敵をまとめて斬れるが、近づかないと当たらない`,sell:600,weapon:{kind:`blade`,damage:95,interval:.54,speed:0,spread:0,life:0,homing:0,blast:0,size:1,melee:{reach:10,lunge:20,arc:150,windup:.18,recover:.2,combo:[{move:`kesa`,rate:1,tilt:.75},{move:`back`,rate:1,tilt:.36},{move:`sweep`,rate:1.8,tilt:.06}],pair:[{move:`rise`,rate:1,tilt:.5},{move:`kesa`,rate:1.2,tilt:.75},{move:`sweep`,rate:1.4,tilt:.06}]}},gear:`sword`},axe:{name:`戦斧`,slot:`armL`,weight:8,desc:`振りかぶって叩き割る。遅いが、一撃がとても重い。単独では、叩き割りと薙ぎ払いを交互に出す。右腕が銃なら、離れた敵には前へ進んでいるときだけ突っ込む。右腕に剣があると、剣の続きでとどめに振り、威力が上がる`,sell:1200,weapon:{kind:`blade`,damage:440,interval:2.1,speed:0,spread:0,life:0,homing:0,blast:0,size:1,melee:{reach:11,lunge:14,arc:80,windup:.45,recover:.38,combo:[{move:`chop`,rate:1,tilt:1.42},{move:`sweep`,rate:.85,tilt:.06,arc:170}],pair:[{move:`chop`,rate:1,tilt:1.42}]}},gear:`axe`},legs:{name:`素の脚`,slot:`legs`,weight:0,desc:`外装を足さない。速さと硬さの釣り合いがよい`,sell:0,legs:{hp:0,speed:1,capacity:120,lift:32}},heavyLegs:{name:`厚板のすね当て`,slot:`legs`,weight:5,desc:`硬く、多く積める。浮揚力も上がり、重い装備を支えられる`,sell:400,legs:{hp:450,speed:.95,capacity:180,lift:42},gear:`greave`},colossusLegs:{name:`巨砲のすね当て`,slot:`legs`,weight:11,desc:`浮揚力がいちばん高い。巨砲を担ぐならこれ`,sell:3500,legs:{hp:1300,speed:.93,capacity:260,lift:60},gear:`stolen`},head:{name:`標準通信機`,slot:`head`,weight:.3,desc:`頭部の中に収まる。広く映る無線ドローン。飛べる時間に限りがあり、妨害に弱い`,sell:0,head:{lock:105,droneHeight:290,wired:!1}},scope:{name:`砲撃照準器`,slot:`head`,weight:.6,desc:`ロックが遠くまで届く。無線ドローン`,sell:380,head:{lock:140,droneHeight:330,wired:!1},gear:`sensor`},wiredHead:{name:`有線ドローン巻取機`,slot:`head`,weight:.8,desc:`時間切れがなく、妨害もされない。線の長さまでしか上がらず、映るのは周りだけ。線から機体の力を吸い続ける`,sell:380,head:{lock:105,droneHeight:100,wired:!0,energy:-15},gear:`reel`},heelJets:{name:`かかと噴射`,slot:`legs`,weight:1.5,desc:`よく滑る代わりに、薄く、浮揚力も少し低い`,sell:600,legs:{hp:-120,speed:1.1,capacity:100,lift:30},gear:`heel`},cowl:{name:`頭巾`,slot:`head`,weight:.5,desc:`頭を包む布状の装甲。無線ドローンが少し高く飛ぶ`,sell:500,head:{lock:105,droneHeight:320,wired:!1},armor:{hp:60},gear:`cowl`},helm:{name:`兜`,slot:`head`,weight:1.2,desc:`硬いが、ロックできる距離は少し縮む。無線ドローン`,sell:700,head:{lock:95,droneHeight:290,wired:!1},armor:{hp:180},gear:`helm`},lames:{name:`大袖`,slot:`shoulder`,weight:2,desc:`重ねた板で肩から腕を覆う`,sell:550,armor:{hp:170},gear:`lames`},wings:{name:`張り出し肩`,slot:`shoulder`,weight:3,desc:`厚い板を外へ張り出す`,sell:650,armor:{hp:260},gear:`wing`},jetShoulder:{name:`推進肩`,slot:`shoulder`,weight:1.5,desc:`肩に噴射器を足す。守りは薄い`,sell:700,armor:{hp:40,speed:.05},gear:`jet`},sideShield:{name:`肩盾`,slot:`shoulder`,weight:4,desc:`左肩だけに大盾を吊る`,sell:750,armor:{hp:330},gear:`shield`},prow:{name:`重胸甲`,slot:`chest`,weight:4.5,desc:`船首のように前へ張り出した胸の装甲`,sell:800,armor:{hp:340},gear:`prow`},harness:{name:`弾帯`,slot:`chest`,weight:1.5,desc:`両腕へ弾を送り、撃つ間隔を縮める`,sell:750,armor:{interval:.93},gear:`harness`},mantle:{name:`襟つき外装`,slot:`chest`,weight:2,desc:`高い襟で首を守る。物も少し積める`,sell:600,armor:{hp:150,capacity:15},gear:`mantle`},tails:{name:`外套の裾`,slot:`waist`,weight:1.5,desc:`長い板を重ねた裾。走るとなびく`,sell:400,armor:{hp:110},gear:`tails`},skirt:{name:`草摺`,slot:`waist`,weight:2.5,desc:`小さな板を何段も吊り、腿を守る`,sell:550,armor:{hp:210},gear:`skirt`},pods:{name:`腰の弾倉`,slot:`waist`,weight:1.2,desc:`予備の弾と小物入れ`,sell:550,armor:{interval:.96,capacity:20},gear:`pods`},boosters:{name:`主噴射器`,slot:`back`,weight:2,desc:`背中の大きな噴射器`,sell:400,armor:{speed:.03},gear:`boosters`},rack:{name:`荷台`,slot:`back`,weight:2,desc:`戦利品をくくり付ける枠。たくさん積める`,sell:700,armor:{capacity:90},gear:`rack`},feeder:{name:`給弾機`,slot:`back`,weight:3,desc:`背負った弾倉から左腕へ弾を送り、砲の威力を上げる`,sell:850,armor:{cannon:1.18},gear:`feeder`}},m4={ash:{name:`灰と朱`,main:`#cfd0c8`,sub:`#59646b`,accent:`#c9472b`,frame:`#3b4248`,metal:`#8d969b`,dark:`#1b1f23`,glow:`#7ff2d8`},ink:{name:`藍鉄`,main:`#3f5263`,sub:`#b7b9ae`,accent:`#d9a441`,frame:`#343a40`,metal:`#98a0a4`,dark:`#171a1f`,glow:`#ffd27a`},moss:{name:`苔`,main:`#6c7558`,sub:`#3f4639`,accent:`#d6c58c`,frame:`#3a3d38`,metal:`#8f9488`,dark:`#191c18`,glow:`#ff9a4a`},wine:{name:`葡萄`,main:`#6b2f3d`,sub:`#2f3138`,accent:`#d8cdb4`,frame:`#3d3f45`,metal:`#a39d95`,dark:`#1a181c`,glow:`#9fe8ff`},bone:{name:`骨`,main:`#d9cfb4`,sub:`#8b7d62`,accent:`#2f5d62`,frame:`#46433d`,metal:`#9b978a`,dark:`#201e1b`,glow:`#ff5a4a`},night:{name:`夜`,main:`#2a2e36`,sub:`#4b525c`,accent:`#7a3b8f`,frame:`#4a4f57`,metal:`#8a919a`,dark:`#121418`,glow:`#c77dff`}},h4=[`rifle`,`smg`,`sword`,`cannon`,`head`,`scope`,`wiredHead`,`cowl`,`helm`,`lames`,`wings`,`jetShoulder`,`sideShield`,`prow`,`harness`,`mantle`,`tails`,`skirt`,`pods`,`boosters`,`rack`,`feeder`,`legs`,`heavyLegs`,`heelJets`],g4={currency:`銭`,grades:[1,2.5,6],list:{crawler:{names:[`錆びた甲片`,`硬い甲片`,`黒い甲片`],price:20,count:1},watcher:{names:[`曇ったレンズ`,`澄んだレンズ`,`深紅のレンズ`],price:60,count:1},jammer:{names:[`焼けた銅線`,`撚り銅線`,`銀の導線`],price:70,count:2},howitzer:{names:[`砲身の破片`,`鍛えた砲身片`,`青焼きの砲身片`],price:110,count:2},colossus:{names:[`巨砲の芯材`,`巨砲の重芯`,`巨砲の心臓片`],price:320,count:5}}},_4=g4.currency,v4=e=>`${e.toLocaleString(`ja-JP`)} ${_4}`,y4=e=>{let[t,n]=e.split(`.`);return{def:g4.list[t],grade:Number(n)}},b4=e=>{let{def:t,grade:n}=y4(e);return!!t&&n in g4.grades},x4=(e,t)=>`${e}.${Math.min(t,g4.grades.length-1)}`,S4=e=>y4(e).def.names[y4(e).grade],C4=e=>Math.round(y4(e).def.price*g4.grades[y4(e).grade]),w4=e=>g4.list[e].count,T4=e=>Object.keys(e).filter(t=>e[t]>0).sort((e,t)=>C4(t)-C4(e)),E4=e=>T4(e).reduce((t,n)=>t+e[n],0),e3=e=>T4(e).reduce((t,n)=>t+e[n]*C4(n),0);function t3(e,t,n){e[t]=(e[t]??0)+n,e[t]<=0&&delete e[t]}var n3=[`armR`,`armL`,`head`,`shoulder`,`chest`,`waist`,`back`,`legs`],r3=e=>e===`shoulder`||e===`chest`||e===`waist`||e===`back`,i3={head:d4.head,build:d4.build,legs:d4.legs,scheme:Object.fromEntries(Object.entries(m4).map(([e,t])=>[e,t.name]))},a3=Object.keys(i3),o3=()=>({...d4.start}),s3=e=>p4[e],c3=e=>f4[e],l3=()=>({map:`town`,at:Cy(`town`).arrive}),u3=()=>({mats:{},parts:[],chips:[],hand:null}),d3=()=>({armR:`smg`,armL:`cannon`,head:`wiredHead`,shoulder:`wings`,chest:`mantle`,waist:`tails`,back:`boosters`,legs:`heelJets`}),f3=e=>h4.filter(t=>s3(t).slot===e),p3=[`rifle`,`cannon`,`head`,`legs`];function m3(e=o3(),t=d3()){let n=[...new Set([...n3.flatMap(e=>t[e]??[]),...p3])].map((e,t)=>({uid:t+1,item:e,roll:0,level:0,sockets:+!!s3(e).weapon,chips:[]})),r=Object.fromEntries(n3.map(e=>[e,n.find(n=>n.item===t[e])?.uid??0]));return{money:0,mats:{},parts:n,chips:[],body:{...e},equip:r,cargo:u3(),sites:[],place:l3(),nextUid:n.length+1,created:!1,arts:hv()}}var h3=e=>Object.fromEntries(n3.map(t=>[t,v3(e,t)?.item??null]));function g3(e){for(let t of e.parts)s3(t.item).weapon&&(t.sockets=Math.max(1,t.sockets));let t=e.trial===!0?7:Number(e.trial??0);e.chips.push(...l4.trialChips.slice(t)),e.trial=l4.trialChips.length;for(let t of l4.trialParts.slice(e.trialParts??0))e.parts.some(e=>e.item===t)||e.parts.push({uid:e.nextUid++,item:t,roll:0,level:0,sockets:1,chips:[]});e.trialParts=l4.trialParts.length}function _3(e,t,n,r=0){let i=n(),a=0;for(;a<l4.socketRates.length-1&&i>=l4.socketRates[a];)i-=l4.socketRates[a++];return{uid:e.nextUid++,item:t,roll:Math.round((r+n()**1.6*l4.rollMax)*100)/100,level:0,sockets:a,chips:[]}}var v3=(e,t)=>e.parts.find(n=>n.uid===e.equip[t]),y3=(e,t)=>e.equip[s3(t.item).slot]===t.uid,b3=e=>(1+e.roll)*(1+e.level*l4.level.bonus);function x3(e){let t=n3.flatMap(t=>v3(e,t)??[]),n=t.flatMap(e=>e.chips).map(c3),r=t.flatMap(e=>s3(e.item).armor??[]),i=t.reduce((e,t)=>e+(s3(t.item).armor?.hp??0)*b3(t),0),a=[...n,...r].reduce((e,t)=>e*(t.interval??1),1),o=n.reduce((e,t)=>e+(t.blast??0),0),s=t=>{let n=v3(e,t),i=s3(n.item).weapon,s=t===`armL`&&!i.melee?r.reduce((e,t)=>e*(t.cannon??1),1):1;return{...i,damage:i.damage*b3(n)*s,interval:i.interval*a,blast:i.blast>0?i.blast+o:0}},c=v3(e,`legs`),l=v3(e,`head`),u=s3(c.item).legs,d=s3(l.item).head,f=n.flatMap(e=>e.chain?[e.chain]:[]);return{armR:s(`armR`),armL:s(`armL`),maxHp:Math.round((B.hp+u.hp)*b3(c)+i),speed:r.reduce((e,t)=>e+(t.speed??0),u.speed),capacity:r.reduce((e,t)=>e+(t.capacity??0),u.capacity),mass:t.reduce((e,t)=>e+s3(t.item).weight,fv.frame),lift:u.lift,lock:d.lock*(1+(b3(l)-1)*.4),droneHeight:d.droneHeight,energy:B.energy.max+(d.energy??0),wired:d.wired,jamProof:d.wired||n.some(e=>e.antiJam),chain:f.length?{radius:Math.max(...f.map(e=>e.radius)),damage:f.reduce((e,t)=>e+t.damage,0)}:null,bonus:function(e){let t={};for(let n of e)for(let[e,r]of Object.entries(n.bonus??{}))t[e]=(t[e]??0)+r;return t}(n)}}var S3=e=>Math.round(s3(e.item).sell*(1+e.roll*2)+e.level*l4.level.resale);function C3(e,t){return y3(e,t)||!e.parts.includes(t)||s3(t.item).sell===0?!1:(e.money+=S3(t),e.chips.push(...t.chips),e.parts=e.parts.filter(e=>e!==t),!0)}var w3=(e,t)=>e.parts.filter(n=>n!==t&&n.item===t.item&&!y3(e,n)&&n.level===0&&!n.chips.length&&b3(n)<=b3(t)&&s3(n.item).sell>0),T3=e=>Math.round(l4.level.cost*l4.level.growth**e.level),E3=e=>E4(e.mats)*l4.matWeight+e.parts.length*l4.partWeight,e6=e=>s3(e.item).weight>=l4.bulky,t6=(e,t,n)=>!e6(e)&&E3(t)+l4.partWeight<=n+1e-6,n6=(e,t)=>e.mass+E3(t)*fv.cargo+(t.hand?Math.max(fv.handMin,s3(t.hand.item).weight):0),r6=e=>E4(e.mats)+e.parts.length+e.chips.length+ +!!e.hand;function i6(e,t){let n=e.cargo,r=u3();for(let e of T4(n.mats)){let t=Math.ceil(n.mats[e]*l4.lostRate);t3(r.mats,e,t),t3(n.mats,e,-t)}r.hand=n.hand,n.hand=null;let i=(e,n)=>e.filter(e=>t()>=l4.lostRate||!n.push(e));return n.parts=i(n.parts,r.parts),n.chips=i(n.chips,r.chips),r}var a6=1,o6=e=>JSON.stringify({v:a6,inv:e});function s6(e){if(!e)return null;try{let t=JSON.parse(e);if(t.v!==a6)return null;let{inv:n}=t;n.sites=(n.sites??[]).filter(e=>Cy(e)?.site),n.place&&Cy(n.place.map)&&n.place.at?.length===3||(n.place=l3());let r=e=>e in f4,i=e=>e.item in p4&&Number.isFinite(e.roll)&&Number.isFinite(e.level);for(let e of[n,n.cargo]){e.mats=Object.fromEntries(Object.entries(e.mats??{}).filter(([e,t])=>b4(e)&&Number.isFinite(t))),e.parts=e.parts.filter(i),e.chips=e.chips.filter(r);for(let t of e.parts)t.chips=t.chips.filter(r)}n.cargo.hand=n.cargo.hand&&i(n.cargo.hand)?n.cargo.hand:null;let a=n;if(n.money===void 0&&(n.money=(a.junk??0)*10),delete a.junk,!Number.isFinite(n.money))return null;n.created??=!1,n.arts=Sv(n.arts),n.body={...o3(),...n.body};for(let e of a3)n.body[e]in i3[e]||Object.assign(n.body,{[e]:o3()[e]});for(let e of n3){let t=v3(n,e);if(t&&s3(t.item).slot===e)continue;n.equip[e]=0;let r=p3.find(t=>s3(t).slot===e);if(!r)continue;let i={uid:n.nextUid++,item:r,roll:0,level:0,sockets:0,chips:[]};n.parts.push(i),n.equip[e]=i.uid}return n}catch{return null}}var c6={place:{map:`waste`,at:[0,4,0]},foe:{type:`howitzer`,x:14,z:62,hp:.8,damage:.25,respawn:2.5},clear:130,walk:12},l6=[`move`,`tear`,`pick`,`lift`,`slam`,`home`,`equip`],u6=l6.length,d6=e=>l6[e.guide??u6]??null,f6=()=>structuredClone(c6.place),p6=l4.enemies[c6.foe.type].parts.armR,m6=()=>({moveX:0,moveY:0,lookX:0,lookY:0,boost:!1,dash:!1,rise:!1,fire:!1,partX:0,partY:0,lock:!1,art:-1}),h6=l4.enemies;function g6(e,t,n,r,i=0){let a=h6[e.type],o=[{kind:`mat`,mat:x4(e.type,e.power.grade??0),amount:1}],s=a.parts[t];return s&&r()<a.partRate&&o.push({kind:`part`,part:_3(n,s,r,i)}),o}function _6(e,t,n){let r=h6[e.type],i=[{kind:`mat`,mat:x4(e.type,e.power.grade??0),amount:w4(e.type)}];return n()<l4.chipRate&&i.push({kind:`chip`,chip:r.chips[Math.floor(n()*r.chips.length)]}),n()<r.rareRate&&i.push({kind:`part`,part:_3(t,r.rare[Math.floor(n()*r.rare.length)],n)}),i}var v6=e=>({enabled:!0,enemy:null,part:`armR`,wait:0,range:e});function y6(e){return x2(e).aimOrder.find(t=>S2(e,t))??`core`}var b6=(e,t,n)=>e2(n,{x:e.pos.x,y:e.pos.y+B.eyeHeight,z:e.pos.z},E2(t,`core`));function x6(e,t){let[n,r,i]=t.at;e.inv.place=t,e.map=t.map,e.world=function(e){let t=Cy(e),n=[{x:0,z:0,r:t.safe?19:26},...t.groups.map(e=>({x:e.x,z:e.z,r:16})),...t.portals.map(e=>({x:e.x,z:e.z,r:t.safe?13:30})),...t.site?[{x:t.site.x,z:t.site.z,r:24}]:[]],r=py(t.seed),i=([e,t])=>e+r()*(t-e),a=[],o=t.safe?22:40;for(let e=0;e<t.clusters;e++){let e=r()*Math.PI*2,s=o+Math.sqrt(r())*(t.radius-o-14),c=Math.sin(e)*s,l=Math.cos(e)*s,u=Math.round(i(t.blocksPerCluster));for(let e=0;e<u;e++){let e={x:c+(r()-.5)*34,z:l+(r()-.5)*34,hx:i(t.blockHalfSize),hz:i(t.blockHalfSize),h:t.blockHeight[0]+r()**2*(t.blockHeight[1]-t.blockHeight[0])},o=Math.hypot(e.hx,e.hz);n.every(t=>Math.hypot(e.x-t.x,e.z-t.z)-o>t.r)&&a.push(e)}}return{radius:t.radius,blocks:a,safe:t.safe,portals:t.portals,site:t.site}}(t.map),e.enemies=function(e,t,n){let r=e.guide??u6;if(t!==c6.place.map||r>=l6.indexOf(`home`))return n;let[i,a]=c6.place.at,o=n.filter(e=>Math.hypot(e.pos.x-i,e.pos.z-a)>c6.clear),s=c6.foe,c=[C2(0,s.type,s.x,s.z,-1,{hp:s.hp,damage:s.damage,grade:0}),...o];return c.forEach((e,t)=>e.id=t),c}(e.inv,t.map,function(e){let{groups:t,power:n}=Cy(e),r=[];return t.forEach((e,t)=>{for(let i=0;i<e.count;i++){let a=i/e.count*Math.PI*2,o=e.count>1?5+i%2*4:0;r.push(C2(r.length,e.type,e.x+Math.sin(a)*o,e.z+Math.cos(a)*o,t,n))}}),r}(t.map)),e.shots=[],e.swing=hy(),e.casting={...s2(),wait:e.casting.wait},e.loot=[],e.lock={...v6(e.stats.lock),enabled:e.lock.enabled},e.portalReady=!1,e.world.safe&&(e.drone={left:0,stock:c4.stock});let a=e.player;a.pos=iy(n,0,r),a.vel=iy(),a.yaw=i,a.pitch=0}var S6=(e,t)=>x6(e,t);function C6(e){if(e.player.down>0)return[];if(e.world.safe)return e.inv.sites.map(e=>({do:`warp`,map:e}));let{site:t}=e.world,{cargo:n}=e.inv,r=[];if(t&&Math.hypot(e.player.pos.x-t.x,e.player.pos.z-t.z)<=11&&r.push(e.inv.sites.includes(e.map)?{do:`home`}:{do:`build`,cost:t.cost,ok:e.inv.money>=t.cost}),n.hand)r.push({do:`putDown`,item:n.hand.item});else{let t=e.loot.filter(t=>t.kind===`part`&&!t6(t.part,n,e.stats.capacity)).map(t=>({l:t,d:uy(t.pos,e.player.pos)})).filter(e=>e.d<l4.pickRange*1.6).sort((e,t)=>e.d-t.d)[0]?.l;t?.kind===`part`&&r.push({do:`carry`,loot:t.id,item:t.part.item,big:e6(t.part)})}return r}function w6(e,t){let n=C6(e).find(e=>e.do===t.do&&(e.do!==`warp`||t.do!==`warp`||e.map===t.map));if(!n)return[];if(n.do===`home`&&(e.leaving=l3()),n.do===`warp`){let t=Cy(n.map).site;e.leaving={map:n.map,at:[t.x,t.z,0]}}if(n.do===`carry`){let t=e.loot.find(e=>e.id===n.loot);return t?.kind===`part`?(e.loot=e.loot.filter(e=>e!==t),e.inv.cargo.hand=t.part,[{type:`pickup`,loot:t},{type:`carry`,item:t.part.item}]):[]}if(n.do===`putDown`){let t=[{type:`carry`,item:null}],n=e.inv.cargo.hand;return e.inv.cargo.hand=null,E6(e,e.player.pos,[{kind:`part`,part:n}],t),t}return n.do===`build`&&n.ok?(e.inv.money-=n.cost,e.inv.sites.push(e.map),[{type:`built`,map:e.map}]):[]}var T6=e=>!e.world.safe&&(e.stats.wired||e.drone.left>0);function E6(e,t,n,r){for(let i of n){let n=e.rng()*Math.PI*2,a=1.5+e.rng()*4,o=iy(t.x+Math.sin(n)*a,0,t.z+Math.cos(n)*a);o.y=Ty(e.world,iy(o.x,t.y,o.z));let s={...i,id:e.nextLoot++,pos:o,life:l4.life};e.loot.push(s),r.push({type:`loot`,loot:s})}}function eb(e,t,n,r,i,a){a.push({type:`blast`,pos:t,radius:n});for(let o of e.enemies){if(o.mode===`dead`||o.arrive>0||o.id===i)continue;let s=dy(t,E2(o,`core`))-e4(o,`core`);s>=n||(a4(o,a),ry(e,o,`core`,r*oy(1,.4,ay(s/n,0,1)),`blast`,iy(0,1,0),a))}}var tb=e=>iy(e.pos.x,e.pos.y+B.eyeHeight,e.pos.z);function nb(e,t,n){let r=Math.hypot(e.vel.x,e.vel.y,e.vel.z),i=dy(e.pos,t)||1,a=iy(e.vel.x/r,e.vel.y/r,e.vel.z/r),o=iy((t.x-e.pos.x)/i,(t.y-e.pos.y)/i,(t.z-e.pos.z)/i),s=Math.acos(Math.min(1,Math.max(-1,a.x*o.x+a.y*o.y+a.z*o.z)));if(s<1e-4)return;let c=Math.min(1,e.homing*n/s),l=iy(oy(a.x,o.x,c),oy(a.y,o.y,c),oy(a.z,o.z,c)),u=r/(Math.hypot(l.x,l.y,l.z)||1);e.vel=iy(l.x*u,l.y*u,l.z*u)}var rb=(e,t)=>{let n=v3(e.inv,t);return n&&s3(n.item)};function ib(e,t,n){e.vel.x+=t.x*n/e.mass,e.vel.z+=t.z*n/e.mass}function ab(e,t,n,r){let i=e.player;if(!(i.down>0)){i.hp=Math.max(0,i.hp-t),ib(i,n,Math.min(t,fv.staggerMax)*fv.stagger),r.push({type:`playerHit`,damage:t,dir:n});for(let[t,a]of Object.entries(B.shed))i.hp/i.maxHp>a||i.lost.includes(t)||!rb(e,t)||(i.lost.push(t),r.push({type:`gearLost`,slot:t,dir:n}));i.hp===0&&(i.down=B.downTime,r.push({type:`playerDown`}))}}var ob=.0042,sb=34,cb=class{onView=()=>{};onDrone=()=>{};onGarage=()=>{};onEscape=()=>{};onAction=()=>{};onStyle=()=>{};onSettings=()=>{};onHelp=()=>{};paused=!1;onFirstInput=()=>{};locked=!1;keys=new Set;input=m6();stick=null;look=null;stickX=0;stickY=0;held={boost:!1,rise:!1,fire:!1};base;knob;root;constructor(e){this.root=document.createElement(`div`),this.root.className=`touch`,this.root.innerHTML=`
      <div class="stick"><i></i></div>
      <button class="pad fire" data-k="fire">攻撃</button>
      <button class="pad boost" data-k="boost">ブースト</button>
      <button class="pad rise" data-k="rise">上昇</button>`,e.append(this.root),this.base=this.root.querySelector(`.stick`),this.knob=this.base.querySelector(`i`),this.bindTouch(e),this.bindKeys(),addEventListener(`blur`,()=>this.release()),document.addEventListener(`visibilitychange`,()=>this.release())}release(){this.keys.clear(),this.held.boost=this.held.rise=this.held.fire=!1,this.stick=this.look=null,this.stickX=this.stickY=0,this.base.classList.remove(`on`),this.root.querySelectorAll(`.pad`).forEach(e=>e.classList.remove(`on`))}bindTouch(e){e.addEventListener(`contextmenu`,e=>e.preventDefault()),e.addEventListener(`pointerdown`,t=>{this.onFirstInput(),document.body.classList.toggle(`uses-touch`,t.pointerType!==`mouse`),t.target.closest(`button`)||(e.setPointerCapture(t.pointerId),t.pointerType!==`mouse`&&t.clientX<innerWidth*.5&&!this.stick?(this.stick={id:t.pointerId,x:t.clientX,y:t.clientY},this.base.style.translate=`${t.clientX}px ${t.clientY}px`,this.knob.style.translate=`0 0`,this.base.classList.add(`on`)):this.look||=(t.pointerType===`mouse`&&t.button===0&&(this.held.fire=!0),{id:t.pointerId,x:t.clientX,y:t.clientY}))}),e.addEventListener(`pointermove`,e=>{if(this.stick?.id===e.pointerId){let t=e.clientX-this.stick.x,n=e.clientY-this.stick.y,r=Math.hypot(t,n);r>56&&(this.stick.x+=t*(1-56/r),this.stick.y+=n*(1-56/r),this.base.style.translate=`${this.stick.x}px ${this.stick.y}px`,t*=56/r,n*=56/r),this.knob.style.translate=`${t}px ${n}px`,this.stickX=t/56,this.stickY=-n/56}else this.look?.id===e.pointerId&&this.swipe(this.look,e)});let t=e=>{this.stick?.id===e.pointerId&&(this.stick=null,this.stickX=this.stickY=0,this.base.classList.remove(`on`)),this.look?.id===e.pointerId&&(this.look=null,e.pointerType===`mouse`&&(this.held.fire=!1))};e.addEventListener(`pointerup`,t),e.addEventListener(`pointercancel`,t);for(let e of[`boost`,`rise`,`fire`])this.hold(e)}swipe(e,t){let n=t.clientX-e.x,r=t.clientY-e.y;if(this.locked){if(Math.hypot(n,r)<sb)return;this.input.partX=n,this.input.partY=-r}else this.input.lookX+=n*ob,this.input.lookY-=r*ob;e.x=t.clientX,e.y=t.clientY}hold(e){let t=this.root.querySelector(`[data-k=${e}]`);t.addEventListener(`pointerdown`,r=>{t.setPointerCapture(r.pointerId),t.classList.add(`on`),this.held[e]=!0,e===`boost`&&(this.input.dash=!0),n={x:r.clientX,y:r.clientY}});let n={x:0,y:0};t.addEventListener(`pointermove`,t=>{e===`fire`&&this.held.fire&&this.swipe(n,t)});let r=()=>{t.classList.remove(`on`),this.held[e]=!1};t.addEventListener(`pointerup`,r),t.addEventListener(`pointercancel`,r)}bindKeys(){addEventListener(`keydown`,e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.code===`KeyO`)return this.onSettings();if(e.code===`KeyH`)return this.onHelp();if(this.paused&&e.code===`Escape`)return this.onEscape();if(e.code===`KeyG`)return this.onGarage();if(this.paused||(this.onFirstInput(),document.body.classList.remove(`uses-touch`),[`Space`,`Tab`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`].includes(e.code)&&e.preventDefault(),e.repeat))return;this.keys.add(e.code),(e.code===`ShiftLeft`||e.code===`ShiftRight`)&&(this.input.dash=!0),e.code===`KeyV`&&this.onView(),e.code===`KeyC`&&this.onDrone(),e.code===`KeyB`&&this.onStyle(),e.code===`KeyR`&&this.onAction(),e.code===`KeyF`&&(this.input.lock=!0);let t=[`Digit1`,`Digit2`,`Digit3`,`Digit4`].indexOf(e.code);t>=0&&(this.input.art=t);let n={KeyQ:[-1,0],KeyE:[1,0],ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.code];n&&(this.locked||e.code===`KeyQ`||e.code===`KeyE`)&&([this.input.partX,this.input.partY]=n)}),addEventListener(`keyup`,e=>this.keys.delete(e.code))}pressLock(){this.input.lock=!0}pressArt(e){this.paused||(this.input.art=e)}read(e){let t=(...e)=>+!!e.some(e=>this.keys.has(e)),n=this.input;n.moveX=ay(this.stickX+t(`KeyD`)-t(`KeyA`),-1,1),n.moveY=ay(this.stickY+t(`KeyW`)-t(`KeyS`),-1,1),n.lookX+=(t(`ArrowRight`)-t(`ArrowLeft`))*B.keyTurnRate*e,n.lookY+=(t(`ArrowUp`)-t(`ArrowDown`))*B.keyTurnRate*.6*e,n.boost=this.held.boost||t(`ShiftLeft`,`ShiftRight`)===1,n.fire=this.held.fire||t(`KeyJ`,`Enter`)===1,n.rise=this.held.rise||t(`Space`)===1;let r={...n};return n.lookX=n.lookY=0,n.partX=n.partY=0,n.dash=n.lock=!1,n.art=-1,r}};function lb(e){return e.traverse(e=>e.layers.set(3)),e}var ub=(...e)=>e.reduce((e,t)=>e|1<<t,0),db={map:{value:null},on:{value:!1}},fb=`uniform sampler2D sceneDepth; uniform bool useDepth;`,pb=`if (useDepth && gl_FragCoord.z > texelFetch(sceneDepth, ivec2(gl_FragCoord.xy) * 2, 0).r) discard;`,mb={引:[`#c78bff`,`#f1dcff`],浮:[`#6ff0d2`,`#e2fff6`],重:[`#ff9b45`,`#ffe2b8`],刃:[`#7fc4ff`,`#eaf6ff`]},hb=e=>(Math.random()-.5)*2*e,gb={引:6,浮:5,重:4,刃:3},_b=class{scene;fx;marks=[];geo=Object.fromEntries(Object.entries(gb).map(([e,t])=>[e,function(e){let t=[],n=(e,n,r)=>{let i=Math.hypot(n[0]-e[0],n[1]-e[1])||1,a=-(n[1]-e[1])/i*r,o=(n[0]-e[0])/i*r,s=[[e[0]-a,e[1]-o],[e[0]+a,e[1]+o],[n[0]+a,n[1]+o],[n[0]-a,n[1]-o]];for(let e of[0,1,2,0,2,3])t.push(s[e][0],0,s[e][1])},r=(e,t)=>[Math.sin(t)*e,Math.cos(t)*e],i=(e,t,i,a=1,o=0)=>{for(let s=0;s<t;s++)n(r(e,s/t*Math.PI*2+o),r(e,(s+a)/t*Math.PI*2+o),i)};i(1,48,.016),i(.86,48,.009),i(.86,e,.013,e>4?2:1),i(.86,e,.013,e>4?2:1,Math.PI/e),i(.36,24,.012);for(let t=0;t<e*4;t++)n(r(.88,t/(e*4)*Math.PI*2),r(t%4?.93:.99,t/(e*4)*Math.PI*2),.012);let a=new ls;return a.setAttribute(`position`,new So(t,3)),a}(t)]));hoops;constructor(e,t){this.scene=e,this.fx=t,this.hoops=new na;let n=new xs({color:mb.引[0],fog:!1});for(let[e,t]of[[0,0],[1.1,.4],[-.5,1.2]]){let r=new fc(new xd(1,.009,4,56),n);r.rotation.set(e,0,t),r.layers.set(3),this.hoops.add(r)}this.hoops.visible=!1,e.add(this.hoops)}add(e,t,n,r,i,a){let o=new fc(e,new xs({color:t,side:2,fog:!1}));return o.position.set(n.x,n.y,n.z),o.layers.set(3),o.scale.setScalar(.01),this.scene.add(o),this.marks.push({mesh:o,left:i,life:i,size:r,spin:a}),o}clear(){for(let e of this.marks)this.drop(e);this.marks=[]}drop(e){this.scene.remove(e.mesh),e.mesh.material.dispose()}cast(e,t,n,r){let{school:i}=mv(e),[a,o]=mb[i];if(this.add(this.geo[i],a,{...r,y:r.y+.25},5,.7,2.4),this.fx.light({...r,y:r.y+3},2),e===`pull`||e===`lift`||e===`press`){let r=t.y+.3;this.add(this.geo[i],a,{...t,y:r},n,e===`pull`?1.3:1.5,e===`press`?-.6:1.4);for(let i=0;i<90;i++){let s=Math.random()*Math.PI*2,c=Math.sqrt(Math.random())*n,l={x:t.x+Math.sin(s)*c,y:r+(e===`press`?14+Math.random()*10:Math.random()*3),z:t.z+Math.cos(s)*c},u=e===`pull`?-c*1.6:0;this.fx.sparks.emit({...l,vx:Math.sin(s)*u,vy:e===`press`?-46-Math.random()*20:e===`lift`?22+Math.random()*34:2+Math.random()*4,vz:Math.cos(s)*u,size:.4+Math.random()*.5,grow:.2,life:e===`press`?.35:e===`lift`?.3+Math.random()*.4:.5+Math.random()*.7,color:i%3?a:o})}e===`press`&&this.fx.ring({...t,y:r},26,n*1.4,2.6)}else for(let e=0;e<34;e++){let t=Math.random()*Math.PI*2;this.fx.sparks.emit({x:r.x+Math.sin(t)*3,y:r.y+Math.random()*2,z:r.z+Math.cos(t)*3,vx:hb(3),vy:8+Math.random()*12,vz:hb(3),size:.55,grow:.2,life:.4+Math.random()*.5,color:e%3?a:o})}}quake(e,t){let n={...e,y:e.y+.3};this.add(this.geo.重,mb.重[1],n,t,.9,.3);for(let e=0;e<60;e++){let r=e/60*Math.PI*2;this.fx.sparks.emit({...n,vx:Math.sin(r)*t*2.2,vy:4+Math.random()*18,vz:Math.cos(r)*t*2.2,size:.8,grow:.3,life:.35+Math.random()*.4,color:e%3?mb.重[0]:`#fff3d6`,gravity:40})}}burst(e,t,n){let r={...e,y:e.y+.4},[i,a]=mb.浮;this.add(this.geo.浮,a,r,t,.7,2),this.add(this.geo.重,i,r,t*.6,.5,-3);for(let e=0;e<40+70*n;e++){let o=Math.random()*Math.PI*2,s=t*(1+Math.random()*2);this.fx.sparks.emit({...r,vx:Math.sin(o)*s,vy:6+Math.random()*26*(.5+n),vz:Math.cos(o)*s,size:.6+n*.5,grow:.3,life:.4+Math.random()*.5,color:e%3?i:a,gravity:45})}}update(e,t,n,r){this.marks=this.marks.filter(t=>{if(t.left-=e,t.left<=0)return this.drop(t),!1;let n=1-t.left/t.life;return t.mesh.scale.setScalar(t.size*(1-(1-Math.min(1,n*5))**3)*(t.left<.18&&t.spin?.7+t.left/.18*.3:1)),t.mesh.rotation.y+=t.spin*e,!0});let i=t.ward>0;this.hoops.visible=i&&(t.ward>.6||Math.floor(r*14)%2==0),i&&(this.hoops.position.set(n.x,n.y+5,n.z),this.hoops.scale.setScalar(5.4),this.hoops.rotation.set(r*1.3,r*2.1,r*.7)),t.feather>0&&Math.random()<.6&&this.fx.sparks.emit({x:n.x+hb(2),y:n.y+1+Math.random()*6,z:n.z+hb(2),vx:hb(1),vy:3,vz:hb(1),size:.45,grow:0,life:.6,color:mb.浮[0]});for(let e of t.pulls)for(let t=0;t<3;t++){let n=Math.random()*Math.PI*2,r=6+Math.random()*18;this.fx.sparks.emit({x:e.pos.x+Math.sin(n)*r,y:1+Math.random()*5,z:e.pos.z+Math.cos(n)*r,vx:-Math.sin(n)*r*2.4,vy:0,vz:-Math.cos(n)*r*2.4,size:.6,grow:.2,life:.4,color:t%2?mb.引[0]:mb.引[1]})}}},vb=class{onPress=e=>{};root=document.createElement(`div`);items=[];constructor(e){this.root.className=`hud art-bar`;for(let e=0;e<4;e++){let t=document.createElement(`button`);t.innerHTML=`<i></i><small>${e+1}</small><span></span>`,t.addEventListener(`pointerdown`,t=>{t.preventDefault(),this.onPress(e)}),this.root.append(t),this.items.push({b:t,name:t.querySelector(`span`),veil:t.querySelector(`i`),id:void 0})}e.append(this.root)}update(e){this.items.forEach((t,n)=>{let r=e.inv.arts.set[n];t.id!==r&&(t.id=r,t.b.hidden=!r,r&&(t.name.textContent=mv(r).name,t.b.dataset.art=r,t.b.style.setProperty(`--c`,mb[mv(r).school][0]),t.b.setAttribute(`aria-label`,`術 ${mv(r).name}`))),r&&(t.veil.style.scale=`1 ${Math.min(1,(e.casting.wait[r]??0)/mv(r).cooldown)}`,t.b.classList.toggle(`dry`,p2(e,r)===`energy`))})}},yb=e=>`${e>0?`+`:``}${Math.round(e*100)}%`,bb=e=>String(Math.round(e*10)/10),xb=e=>Object.entries(e).map(([e,t])=>e===`broken`?`${ey(e).name}した部位へのダメージ ${yb(t)}`:(e=>Tv.includes(e))(e)?`${ey(e).name}中の敵へのダメージ ${yb(t)}`:e===`crit`?`クリティカルの確率 ${yb(t)}（ダメージ${Cv.crit.rate}倍）`:e===`part`?`胴体以外の部位へのダメージ ${yb(t)}`:`${Ev(e)}属性のダメージ ${yb(t)}`);function Sb(e){let t=c3(e),n=xb(t.bonus??{});return t.interval&&n.push(`両腕の撃つ間隔 ${yb(t.interval-1)}`),t.blast&&n.push(`爆発する弾の範囲 +${t.blast}m`),t.chain&&n.push(`倒した敵が爆発し、${t.chain.radius}m以内へ爆ダメージ ${t.chain.damage}`),t.antiJam&&n.push(`ジャミング中もドローンの映像が消えない`),n}var Cb={bullet:`#fff7e2`,blast:`#ffa64d`,gravity:`#d9a8ff`,slash:`#8fd3ff`,wreck:`#ff8a7a`},wb=.3,Tb=1.1,Eb=.9,e8=240,t8=600,n8=class{list=[];free=[];root=document.createElement(`div`);v=new L;row=0;constructor(e){this.root.className=`hud nums`,this.root.setAttribute(`aria-hidden`,`true`),e.append(this.root)}clear(){for(let e of this.list)this.drop(e);this.list=[]}add(e){if(e.amount<.5)return;let t=`${e.enemy}:${e.part}`,n=!e.crit&&e.amount<e8,r=e.crit||e.amount>=t8,i=n?this.list.find(e=>e.joins&&e.key===t&&e.idle<wb&&e.age<Tb):void 0;i||(this.list.length>=26&&this.drop(this.list.shift()),i=this.free.pop()??this.make(),this.row=n?this.row:(this.row+1)%3,Object.assign(i,{key:t,joins:n,total:0,age:0,dx:n?-24:34,dy:n?-6:-30-this.row*26,drift:n?-14:18}),this.list.push(i),this.root.append(i.node)),i.total+=e.amount,i.idle=0,i.pos=e.pos,i.main.textContent=Math.round(i.total).toLocaleString(`ja-JP`),i.sub.textContent=!r||i.total<100?``:[...e.crit?[`クリティカル`]:[],...e.why].join(`・`)+(e.rate>1.01?` ×${e.rate.toFixed(1)}`:``);let a=Math.max(0,Math.log10(i.total/12)),o=r?Math.min(44,17+a*9.5):Math.min(14.5,11+a*2);i.node.style.fontSize=`${o}px`,i.node.style.color=Cb[e.attr],i.node.classList.toggle(`loud`,r),i.node.classList.toggle(`crit`,e.crit),i.node.classList.remove(`pop`),r&&(i.node.offsetWidth,i.node.classList.add(`pop`))}make(){let e=document.createElement(`div`),t=document.createElement(`b`),n=document.createElement(`small`);return e.append(t,n),{node:e,main:t,sub:n,key:``,pos:{x:0,y:0,z:0},total:0,idle:0,age:0,joins:!1,dx:0,dy:0,drift:0}}drop(e){e.node.remove(),this.free.push(e)}update(e,t){this.list=this.list.filter(n=>{n.age+=t,n.idle+=t;let r=(n.idle-(n.joins?wb:.12))/Eb;if(r>=1)return this.drop(n),!1;this.v.set(n.pos.x,n.pos.y,n.pos.z).project(e);let i=Math.max(0,r);return n.node.style.visibility=this.v.z<1?``:`hidden`,n.node.style.translate=`${(this.v.x+1)/2*innerWidth+n.dx+n.drift*i}px ${(1-this.v.y)/2*innerHeight+n.dy-18-46*i}px`,n.node.style.opacity=String(Math.min(1,(1-i)*2.2)),!0})}};function r8(e,t){let n=e/t;return`<div class="load ${n>1?`over`:n>.9?`full`:``}"><span>重さ <b>${e.toFixed(1)}</b> / 浮揚力 <b>${t}</b> t</span><em>${n2(n)}</em><i><u style="scale:${Math.min(1,n/1.3)} 1"></u></i></div>`}function i8(e,t=``){let n=_v(e);return`
    <p>術は装備と関係なく、乗り手が覚えます。使うとエネルギーが減り、使い切ると自分の浮揚も止まります。</p>
    <div class="art-slots">${e.set.map((e,t)=>`<div class="${e?``:`empty`}" ${e?`style="--c:${mb[mv(e).school][0]}"`:``}><small>${t+1}</small>${e?mv(e).name:`空き`}</div>`).join(``)}</div>
    <p class="art-pts"><span>乗り手 <b>Lv ${e.level}</b>（次まで ${bv(e.level)-Math.round(e.exp)}）</span><span>残りの点 <b>${n}</b></span></p>
    <div class="arts">${pv.map(r=>function(e,t,n,r){let i=mv(t),a=gv(e,t),o=e.set.includes(t),s=!o&&!e.set.includes(null);return`<article class="${o?`on`:``}" style="--c:${mb[i.school][0]}">
    <h3><i>${i.school}</i>${i.name}<em>${Array.from({length:dv.maxLevel},(e,t)=>t<a?`●`:`○`).join(``)}</em></h3>
    <p>${i.desc}</p>
    <ul class="lines">${function(e,t){let n=vv(t),r=`範囲 ${bb(yv(e,t))}m`,i=(e,t=`gravity`)=>`${Ev(t)}ダメージ ${Math.round(e*n)}`,a=dv.list,o=yb(ey(`float`).base);switch(e){case`pull`:return[r,i(a.pull.damage)];case`lift`:return[r,`浮遊 ${bb(a.lift.time*(1+(n-1)*.5))}秒（撃ち込むと最大 +${a.lift.extend}秒）`,`浮遊中の敵へのダメージ ${o}`,`落下で${i(a.lift.damage)}`,`浮遊中に与えたダメージの ${a.lift.burst*100}% が、落ちたときや倒したときに弾ける。周り${a.lift.splashRadius}mにもその ${a.lift.splash*100}%`];case`press`:return[r,i(a.press.damage),`重圧 ${bb(a.press.time*n)}秒`,`重圧中の敵へのダメージ ${yb(ey(`pinned`).base)}`,`浮遊中の敵には${i(a.press.damage+a.press.crash)}。溜めた分は ${a.press.burst*100}% になる`];case`drop`:return[r,i(a.drop.damage),`機体の重さと落ちる高さで増える`];case`rush`:return[`届く距離 ${a.rush.reach}m`,i(a.rush.damage,`slash`)];case`shards`:return[`${Ev(`bullet`)}ダメージ ${Math.round(a.shards.damage*n)} × ${a.shards.count}発`];case`ward`:return[r,`続く時間 ${bb(a.ward.time*n)}秒`];case`feather`:return[`続く時間 ${bb(a.feather.time*n)}秒`,`速さ ${yb(a.feather.speed-1)}`,`浮揚力 ${yb(a.feather.lift-1)}`,`エネルギー消費 ${yb(a.feather.thrift-1)}`]}}(t,Math.max(1,a)).map(e=>`<li>${e}</li>`).join(``)}</ul>
    <p class="fig">待ち ${i.cooldown}秒・消費 ${i.energy}</p>
    <div class="acts">
      ${a<dv.maxLevel?`<button data-do="artLearn" data-arg="${t}" ${r||(n>0?``:`disabled`)}>${a?`上げる`:`覚える`}</button>`:``}
      ${a?`<button class="${o||s?``:`go`}" data-do="artSet" data-arg="${t}" ${r||(s?`disabled`:``)}>${o?`外す`:s?`枠がいっぱい`:`持ち込む`}</button>`:``}
    </div>
  </article>`}(e,r,n,t)).join(``)}</div>
    <button data-do="artReset" ${t}>点を振り直す</button>`}function a8(e,t,n){return t===`artLearn`?function(e,t){if(_v(e)<=0||gv(e,t)>=dv.maxLevel)return!1;e.learned[t]=gv(e,t)+1;let n=e.set.indexOf(null);return e.learned[t]===1&&n>=0&&(e.set[n]=t),!0}(e,n):t===`artSet`?function(e,t){let n=e.set.indexOf(t);if(n>=0)return e.set[n]=null,!0;let r=e.set.indexOf(null);return r<0||!gv(e,t)?!1:(e.set[r]=t,!0)}(e,n):t===`artReset`&&(e.learned={},e.set=e.set.map(()=>null),!0)}var o8=(e,t=[`body`,`gear`,`arts`])=>`<div class="tabs">${t.map(t=>`<button data-do="tab" data-arg="${t}" aria-pressed="${t===e}">${{body:`素体`,gear:`装備`,arts:`術`,mats:`素材`}[t]}</button>`).join(``)}</div>`,s8={head:`顔`,build:`体つき`,legs:`足`,scheme:`配色`},c8=(e,t=``)=>a3.map(n=>`<h3 class="sub">${s8[n]}</h3><div class="picks">${Object.entries(i3[n]).map(([r,i])=>{let a=n===`scheme`?m4[r]:null,o=a?`<i style="background:linear-gradient(90deg,${a.main} 50%,${a.sub} 50% 80%,${a.accent} 80%)"></i>`:``;return`<button data-do="body" data-body="${n}" data-arg="${r}" aria-pressed="${e[n]===r}" ${t}>${o}${i}</button>`}).join(``)}</div>`).join(``),l8={armR:`右腕`,armL:`左腕`,head:`頭`,shoulder:`肩`,chest:`胴`,waist:`腰`,back:`背中`,legs:`すね`},u8=e=>`${Math.floor(e/l4.partWeight)}個`;function d8(e){return[...function(e){let t=s3(e.item),n=b3(e);if(t.weapon){let e=t.weapon,r=[[`属性`,Ev(ty(e))],[`威力`,String(Math.round(e.damage*n))],[`毎秒`,String(Math.round(e.damage*n/e.interval))]];if(e.melee){let{combo:t,reach:i,lunge:a}=e.melee,o=t.reduce((e,t)=>e+t.rate,0)/t.length;r[2][1]=String(Math.round(e.damage*n*o/e.interval)),r.push([`間合い`,`${i} m`],[`踏み込み`,`${a} m`])}return e.blast&&r.push([`爆発`,`${e.blast} m`]),r}if(t.legs)return[[`耐久`,String(Math.round((1e3+t.legs.hp)*n))],[`速さ`,`${Math.round(t.legs.speed*100)}%`],[`積載`,u8(t.legs.capacity)],[`浮揚力`,`${t.legs.lift} t`]];let r=t.armor,i=[];r?.hp&&i.push([`耐久`,`+${Math.round(r.hp*n)}`]),r?.speed&&i.push([`速さ`,`${r.speed>0?`+`:``}${Math.round(r.speed*100)}%`]),r?.capacity&&i.push([`積載`,`+${u8(r.capacity)}`]),r?.interval&&i.push([`撃つ間隔`,`${Math.round((r.interval-1)*100)}%`]),r?.cannon&&i.push([`左腕の威力`,`+${Math.round((r.cannon-1)*100)}%`]);let a=t.head;return a?[[`ロック`,`${Math.round(a.lock*(1+(n-1)*.4))} m`],[`ドローン`,a.wired?`有線`:`無線`],...a.energy?[[`エネルギー`,`${a.energy}`]]:[],...i]:i}(e),[`重さ`,`${s3(e.item).weight} t`]]}var f8=class{inv;onChange=()=>{};onSell=()=>{};onToggle=e=>{};onReset=()=>{};isOpen=!1;tab=`gear`;slot=`armR`;window=document.createElement(`div`);panel=document.createElement(`div`);inTown=!1;confirmReset=!1;shown=``;picking=0;root=document.createElement(`section`);constructor(e,t){this.inv=t,this.root.className=`garage`,this.root.hidden=!0,this.root.setAttribute(`aria-label`,`格納庫`),this.window.className=`bay`,this.window.setAttribute(`aria-label`,`機体。横になぞると回る`),this.panel.className=`panel`;let n=document.createElement(`button`);n.className=`close`,n.dataset.do=`close`,n.textContent=`閉じる`,this.root.append(this.window,this.panel,n),e.append(this.root);for(let e of[`pointerdown`,`pointermove`,`pointerup`])this.root.addEventListener(e,e=>e.stopPropagation());this.root.addEventListener(`click`,e=>{let t=e.target.closest(`button[data-do]`);t&&this.act(t.dataset.do,Number(t.dataset.uid),t.dataset.arg??``,t.dataset.body??``)})}toggle(e){this.isOpen=!this.isOpen,this.inTown=e,this.confirmReset=!1,this.root.hidden=!this.isOpen,this.isOpen&&this.draw(),this.onToggle(this.isOpen)}act(e,t,n,r){let{inv:i}=this;if(e===`close`)return this.toggle(this.inTown);if(e===`slot`)return this.slot=n,this.panel.scrollTop=0,this.draw();if(e===`tab`)return this.tab=n,this.panel.scrollTop=0,this.draw();if(e.startsWith(`art`)){this.inTown&&a8(i.arts,e,n)&&(this.onChange(),this.draw());return}if(e===`sellMat`){this.inTown&&function(e,t){let n=t?[t]:T4(e.mats),r=n.reduce((t,n)=>t+(e.mats[n]??0)*C4(n),0);for(let t of n)delete e.mats[t];return e.money+=r,r>0}(i,n||void 0)&&(this.onSell(),this.draw());return}if(e===`reset`)return this.confirmReset?this.onReset():(this.confirmReset=!0,this.draw());if(e===`body`){this.inTown&&function(e,t,n){return n in i3[t]&&(Object.assign(e.body,{[t]:n}),!0)}(i,r,n)&&(this.onChange(),this.draw());return}if(e===`pickChip`)return this.picking=this.picking===t?0:t,this.draw();if(e===`more`)return this.shown=this.shown===n?``:n,this.draw();let a=i.parts.find(e=>e.uid===t);a&&this.inTown&&(e===`equip`?function(e,t){return e.parts.includes(t)?(e.equip[s3(t.item).slot]=t.uid,!0):!1}(i,a):e===`off`?function(e,t){let{slot:n}=s3(t.item);return!r3(n)||!y3(e,t)?!1:(e.equip[n]=0,!0)}(i,a):e===`sell`?C3(i,a):e===`spares`?function(e,t){let n=w3(e,t);return n.forEach(t=>C3(e,t)),n.length>0}(i,a):e===`up`?function(e,t){let n=T3(t);return t.level>=l4.level.max||e.money<n?!1:(e.money-=n,t.level++,!0)}(i,a):e===`chip`?function(e,t,n){let r=e.chips.indexOf(n);return r<0||t.chips.length>=t.sockets?!1:(e.chips.splice(r,1),t.chips.push(n),!0)}(i,a,n):e===`unchip`&&function(e,t,n){let[r]=t.chips.splice(n,1);return r?(e.chips.push(r),!0):!1}(i,a,Number(n)))&&(this.onChange(),this.draw())}stacks(e){let{inv:t}=this,n=new Set,r=new Set;for(let i of[...e].sort((e,n)=>Number(y3(t,n))-Number(y3(t,e))||b3(n)-b3(e))){if(n.has(i))continue;let e=w3(t,i);e.length&&r.add(i),e.forEach(e=>n.add(e))}return e.map(e=>{if(n.has(e))return this.shown===e.item?this.card(e):``;if(!r.has(e))return this.card(e);let i=w3(t,e),a=i.reduce((e,t)=>e+S3(t),0);return this.card(e,`<p class="stack">同じ物の余り ${i.length}個
        <button data-do="more" data-arg="${e.item}">${this.shown===e.item?`たたむ`:`見る`}</button>
        <button data-do="spares" data-uid="${e.uid}" ${this.inTown?``:`disabled`}>まとめて売る +${a}</button></p>`)}).join(``)}card(e,t=``){let{inv:n}=this,r=y3(n,e),i=s3(e.item),a=this.inTown?``:`disabled`,o=T3(e),s=v3(n,i.slot),c=s?d8(s):[],l=d8(e).map(([e,t])=>{let n=c.find(([t])=>t===e)?.[1]??``,i=(parseFloat(t)-(parseFloat(n)||0))*(e===`撃つ間隔`||e===`重さ`?-1:1);return`<div><dt>${e}</dt><dd class="${r||!i?``:i>0?`up`:`down`}">${t}</dd></div>`}).join(``),u=Array.from({length:e.sockets},(t,r)=>e.chips[r]?`<button class="socket full" data-do="unchip" data-uid="${e.uid}" data-arg="${r}" ${a}>${c3(e.chips[r]).name}<small>${Sb(e.chips[r]).join(`、`)}</small><small>押すと外す</small></button>`:`<button class="socket" data-do="pickChip" data-uid="${e.uid}" aria-expanded="${this.picking===e.uid}" ${a||(n.chips.length?``:`disabled`)}>空き枠<small>${n.chips.length?`チップを選ぶ`:`チップがない`}</small></button>`).join(``),d=[...new Set(n.chips)],f=this.picking===e.uid&&e.chips.length<e.sockets?d.map(t=>`<button data-do="chip" data-uid="${e.uid}" data-arg="${t}" ${a}>${c3(t).name}を差す<small>${Sb(t).join(`、`)}</small></button>`).join(``):``;return`<article class="${r?`on`:``}">
      <h3>${s3(e.item).name}${e.roll>0?` <em>+${Math.round(e.roll*100)}%</em>`:``}${e.level>0?` <em>強化${e.level}</em>`:``}${r?`<b>装備中</b>`:``}</h3>
      <p>${i.desc}</p>
      <dl>${l}</dl>
      ${u?`<div class="sockets">${u}</div>`:``}
      <div class="acts">
        ${r&&r3(i.slot)?`<button data-do="off" data-uid="${e.uid}" ${a}>外す</button>`:``}
        ${r?``:`<button class="go" data-do="equip" data-uid="${e.uid}" ${a}>装備する</button>`}
        ${e.level<l4.level.max?`<button data-do="up" data-uid="${e.uid}" ${a||(n.money<o?`disabled`:``)}>強化 ${o.toLocaleString(`ja-JP`)} ${_4}</button>`:``}
        ${r||i.sell===0?``:`<button data-do="sell" data-uid="${e.uid}" ${a}>売る +${S3(e)}</button>`}
      </div>
      ${t}
      ${f?`<div class="acts pick">${f}</div>`:``}
    </article>`}draw(){let{inv:e}=this,t=e.parts.filter(e=>s3(e.item).slot===this.slot);t.sort((t,n)=>Number(y3(e,n))-Number(y3(e,t))||n.uid-t.uid);let{tab:n}=this,r=x3(e);this.panel.innerHTML=`
      <header>
        <h2>格納庫</h2>
        <span><b>${e.money.toLocaleString(`ja-JP`)}</b> ${_4}</span>
        
      </header>
      ${this.inTown?``:`<p class="note">付け替えは街でできます。拾った物も、街へ戻ると倉庫に入ります。</p>`}
      ${o8(n,[`body`,`gear`,`arts`,`mats`])}
      ${n===`gear`?`<nav>${n3.map(t=>`<button data-do="slot" data-arg="${t}" aria-pressed="${t===this.slot}">${l8[t]}<small>${v3(e,t)?s3(v3(e,t).item).name:`なし`}</small></button>`).join(``)}</nav>`:``}
      ${n===`mats`?this.mats():n===`arts`?i8(e.arts,this.inTown?``:`disabled`):n===`body`?`<p>素体は見た目だけを決めます。性能は変わりません。</p>${c8(e.body,this.inTown?``:`disabled`)}`:this.shelf(t)}
      <button class="reset" data-do="reset">${this.confirmReset?`もう一度押すと、装備と素材がすべて消えます`:`最初からやり直す`}</button>
      ${n===`arts`||n===`mats`?``:`<footer>${r8(r.mass,r.lift)}<span>耐久 <b>${r.maxHp}</b></span><span>速さ <b>${Math.round(r.speed*t2(`speed`,r.mass/r.lift)*100)}%</b></span><span>積載 部品 <b>${u8(r.capacity)}</b></span></footer>`}`}mats(){let{inv:e}=this,t=this.inTown?``:`disabled`,n=T4(e.mats);return n.length?`<button class="go all" data-do="sellMat" ${t}>すべて売る +${v4(e3(e.mats))}</button>
      <ul class="mats">${n.map(n=>`<li><b>${S4(n)}</b><span>${e.mats[n]}個</span><small>1個 ${C4(n)}</small><button data-do="sellMat" data-arg="${n}" ${t}>売る +${(e.mats[n]*C4(n)).toLocaleString(`ja-JP`)}</button></li>`).join(``)}</ul>`:`<p class="none">まだありません。敵を倒すと、敵ごとの素材を落とします。強い土地の敵ほど高く売れる物を落とします。</p>`}shelf(e){let{inv:t}=this,n=[...new Set(t.chips)],r=xb(x3(t).bonus);return`${e.length?``:`<p class="none">ここに付ける装備はまだありません。敵がまれに落とします。</p>`}
      <div class="cards">${this.stacks(e)}</div>
      <h3 class="sub">いま効いている効果</h3>
      ${r.length?`<ul class="lines total">${r.map(e=>`<li>${e}</li>`).join(``)}</ul>`:`<p class="none">まだありません。両腕などの空き枠にチップを差すと増えます。</p>`}
      <details class="rules"><summary>属性と状態のしくみ</summary>
        <p>属性は${wv.map(e=>`「${Ev(e)}」`).join(``)}の4つ。敵ごとに弱点があり、狙うと画面の上に出ます。</p>
        <ul>${Tv.map(e=>`<li><b>${ey(e).name}</b> ${ey(e).desc}${ey(e).base?`。チップがなくてもダメージ +${Math.round(ey(e).base*100)}%`:``}</li>`).join(``)}</ul>
        <p>状態どうしの効果は足し算です。状態、属性、弱点、部位の4つは、互いに掛け算になります。違う種類をそろえるほど大きく伸びます。</p>
        <p>クリティカルは${Math.round(Cv.crit.chance*100)}%の確率で出て、ダメージが${Cv.crit.rate}倍になります。損傷した部位では、確率が${Math.round(Cv.crit.broken*100)}%上がります。</p>
      </details>
      <h3 class="sub">手持ちのICチップ</h3>
      ${n.length?`<ul>${n.map(e=>`<li><b>${c3(e).name}</b> ×${t.chips.filter(t=>t===e).length}<br>${Sb(e).join(`<br>`)}</li>`).join(``)}</ul>`:`<p class="none">まだありません。どの敵も、ごくまれに落とします。</p>`}`}},p8={head:`M25 3h10l3 9H22z`,core:`M20 15h20l-3 21H23z`,armR:`M7 15h11v13l-3 13H8z`,armL:`M42 15h11l-1 26h-7l-3-13z`,legs:`M22 39h16l5 24h-9l-4-15-4 15h-9z`},m8=[[`移動`,`W A S D`],[`加速`,`Shift`],[`上昇`,`Space`],[`攻撃`,`クリック・J`],[`狙う所`,`Q E・矢印`],[`術`,`1〜4`],[`ロック`,`F`],[`視点`,`V`],[`ドローン`,`C`],[`格納庫`,`G`],[`拾う・建てる`,`R`],[`絵柄`,`B`],[`設定`,`O`],[`この一覧`,`H`]],h8=[[`移動`,`左半分をなぞる`],[`狙う所`,`右側をはじく`],[`見回す`,`右側をなぞる（ロック切）`]],g8=`mmorobot.help`,_8=class{onView=()=>{};onLock=()=>{};onGarage=()=>{};onDrone=()=>{};onSettings=()=>{};onAction=e=>{};onPart=e=>{};root=document.createElement(`div`);el={};shapes={};cam;v=new L;callTimer=0;cargoHtml=``;actsKey=``;drone;marks=[];constructor(e){this.root.className=`hud`,this.root.innerHTML=`
      <div class="hurt" data-e="hurt"></div>
      <div class="aim" data-e="aim"><div class="tag"><span data-e="aimName"></span><div class="bar"><i data-e="aimHp"></i></div></div></div>
      <div class="cross" data-e="cross"></div>
      <div class="doll" data-e="doll">
        <svg viewBox="0 0 60 66" aria-label="敵の部位">${y2.map(e=>`<path data-p="${e}" d="${p8[e]}"/>`).join(``)}</svg>
        <div><b data-e="name"></b><span data-e="range"></span><span class="weak" data-e="weak"></span><span class="state" data-e="state"></span><em data-e="deadly">一撃で大破</em></div>
      </div>
      <button class="drone" data-a="drone" aria-label="ドローンの映像を拡大"><span data-e="droneText">ドローン</span></button>
      <div class="signs" data-e="signs"></div>
      <div class="acts-bar" data-e="acts"></div>
      <button class="cargo" data-a="garage" data-e="cargo"></button>
      <div class="log" data-e="log" aria-live="polite"></div>
      <div class="call" data-e="call"></div>
      <div class="menu">
        <button data-a="lock">ロック</button><button data-a="view">視点</button><button data-a="settings">設定</button>
      </div>
      <div class="help" data-e="help"></div>
      <div class="status">
        <em class="lift" data-e="lift" hidden>浮揚停止</em>
        <div class="speed"><b data-e="speed">0</b> km/h</div>
        <div class="bar hp"><i data-e="hp"></i></div>
        <div class="bar energy" data-e="energyBar"><i data-e="energy"></i></div>
      </div>`,e.append(this.root),this.root.querySelectorAll(`[data-e]`).forEach(e=>this.el[e.dataset.e]=e),this.root.querySelectorAll(`[data-p]`).forEach(e=>{this.shapes[e.dataset.p]=e,e.addEventListener(`pointerdown`,t=>{t.stopPropagation(),this.onPart(e.dataset.p)})});let t=(e,t)=>{let n=this.root.querySelector(`[data-a=${e}]`);n.addEventListener(`click`,()=>{n.blur(),t()})};this.showHelp(),this.drone=this.root.querySelector(`.drone`),t(`drone`,()=>this.onDrone()),t(`view`,()=>this.onView()),t(`settings`,()=>this.onSettings()),t(`garage`,()=>this.onGarage()),t(`lock`,()=>this.onLock())}helpOpen=(()=>{try{return localStorage.getItem(g8)!==`closed`}catch{return!0}})();toggleHelp(){this.helpOpen=!this.helpOpen;try{localStorage.setItem(g8,this.helpOpen?`open`:`closed`)}catch{}this.showHelp()}showHelp(){let e=(e,t)=>`<dl class="${t}">${e.map(([e,t])=>`<dt>${e}</dt><dd>${t}</dd>`).join(``)}</dl>`;this.el.help.classList.toggle(`shut`,!this.helpOpen),this.el.help.innerHTML=`<button aria-expanded="${this.helpOpen}">操作<span>${this.helpOpen?`しまう`:`開く`}</span></button>${this.helpOpen?e(m8,`keys`)+e(h8,`fingers`):``}`,this.el.help.querySelector(`button`).addEventListener(`click`,e=>{e.currentTarget.blur(),this.toggleHelp()})}note(e,t=``){let n=document.createElement(`i`);for(n.textContent=e,n.className=t,this.el.log.append(n);this.el.log.children.length>4;)this.el.log.firstElementChild.remove();setTimeout(()=>n.remove(),2600)}showCargo(e){let{cargo:t}=e.inv,n=E3(t),r=[E4(t.mats)?`素材 ${E4(t.mats).toLocaleString(`ja-JP`)}`:``,t.parts.length?`部品 ${t.parts.length}`:``,t.chips.length?`チップ ${t.chips.length}`:``].filter(Boolean).join(`・`),{name:i}=Cy(e.map),a=e.world.safe?n6(e.stats,t):e.player.mass,o=a>e.stats.lift,s=t.hand?`<small>左手 ${s3(t.hand.item).name}</small>`:``,c=e.world.safe?`<b>格納庫を開く</b>${v4(e.inv.money)}${e3(e.inv.mats)?`<small>素材を売ると +${e3(e.inv.mats).toLocaleString(`ja-JP`)}</small>`:``}`:`<b>収納 ${Math.min(100,Math.floor(n/e.stats.capacity*100+.01))}%</b>${r||i}<small>${o?`重すぎる `:``}${a.toFixed(1)} / ${e.stats.lift} t</small>${s}`;this.cargoHtml!==c&&(this.cargoHtml=c,this.el.cargo.innerHTML=c,this.el.cargo.classList.toggle(`ready`,!!e.world.safe),this.el.cargo.classList.toggle(`full`,!e.world.safe&&(o||n>e.stats.capacity-.02)))}showActions(e){let t=C6(e),n=e=>e.do===`carry`?`${s3(e.item).name}を手で持つ${e.big?``:`（収納がいっぱい）`}`:e.do===`putDown`?`${s3(e.item).name}を下ろす`:e.do===`home`?`街へ帰る`:e.do===`warp`?`${Cy(e.map).name}へ飛ぶ`:`帰還ポイントを建てる　${v4(e.cost)}${e.ok?``:`（不足）`}`,r=t.map(n).join(`|`);r!==this.actsKey&&(this.actsKey=r,this.el.acts.replaceChildren(...t.map(e=>{let t=document.createElement(`button`);return t.textContent=n(e),t.disabled=e.do===`build`&&!e.ok,t.addEventListener(`click`,()=>{t.blur(),this.onAction(e)}),t})))}showSigns(e){let t=(e.world.portals??[]).map(e=>({x:e.x,z:e.z,text:Cy(e.to).name})),{site:n}=e.world;for(n&&t.push({x:n.x,z:n.z,text:e.inv.sites.includes(e.map)?`帰還ポイント`:`建設できる場所`});this.el.signs.children.length<t.length;)this.el.signs.append(document.createElement(`span`));let r=e.enemies.some(e=>e.mode===`fight`);[...this.el.signs.children].forEach((n,i)=>{n.style.marginTop=`${i*-20}px`;let a=t[i],o=a?Math.hypot(a.x-e.player.pos.x,a.z-e.player.pos.z):0;!a||o<9||r?n.style.display=`none`:this.place(n,{x:a.x,y:13+o*.05,z:a.z},this.cam)&&(n.textContent=`${a.text} ${Math.round(o)} m`)})}get droneRect(){return this.drone.getBoundingClientRect()}get droneLarge(){return this.drone.classList.contains(`large`)}toggleDrone(){this.drone.classList.toggle(`large`)}setDrone(e,t){let n=T6(e),{left:r,stock:i}=e.drone,a=e.stats.wired?`有線`:`${Math.ceil(r)}秒`,o=n?t>=1?`ジャミング中`:t>0?`電波が弱い`:`ドローン ${a}`:i>0?`ドローン発進 ×${i}`:`街でドローン補充`;this.drone.hidden=!!e.world.safe,this.drone.classList.toggle(`off`,!n),n||this.drone.classList.remove(`large`),this.el.droneText.textContent!==o&&(this.el.droneText.textContent=o),this.drone.classList.toggle(`jammed`,n&&t>=1)}call(e,t=``){let n=this.el.call;if(n.textContent=e,t){let e=document.createElement(`small`);e.textContent=t,n.append(e)}n.classList.remove(`show`),n.offsetWidth,n.classList.add(`show`),this.callTimer=1.5}hurt(e){let t=this.el.hurt;t.style.setProperty(`--power`,String(ay(e/170,.22,.85))),t.classList.remove(`show`),t.offsetWidth,t.classList.add(`show`)}place(e,t,n){this.v.set(t.x,t.y,t.z).project(n);let r=this.v.z<1;return e.style.display=r?``:`none`,r&&(e.style.translate=`${(this.v.x+1)/2*innerWidth}px ${(1-this.v.y)/2*innerHeight}px`),r}pointOut(e){let t=e.player,n=0;for(let r of e.enemies){if(r.mode!==`fight`||t.down>0)continue;let e=E2(r,`core`);if(this.v.set(e.x,e.y,e.z).project(this.cam),this.v.z<1&&Math.abs(this.v.x)<1)continue;let i=-cy(Math.atan2(r.pos.x-t.pos.x,r.pos.z-t.pos.z)-t.yaw),a=this.marks[n];a||(a=document.createElement(`i`),a.className=`mark`,this.root.append(a),this.marks.push(a)),n++;let o=Math.sign(i)||1,s=.4+.35*ay((Math.abs(i)-.4)/(Math.PI-.4),0,1);a.style.display=``,a.classList.toggle(`big`,i4(r,t.maxHp)),a.style.translate=`${o>0?innerWidth-24:8}px ${s*innerHeight}px`,a.style.scale=`${o} 1`}for(let e=n;e<this.marks.length;e++)this.marks[e].style.display=`none`}update(e,t,n,r){let i=e.player,a=this.el;if(this.cam=n,this.pointOut(e),this.showCargo(e),this.showActions(e),this.showSigns(e),a.speed.textContent=String(Math.round(Math.hypot(i.vel.x,i.vel.y,i.vel.z)*3.6)),a.energy.style.scale=`${i.energy/i.maxEnergy} 1`,a.energyBar.style.width=`${i.maxEnergy/B.energy.max*100}%`,a.energyBar.classList.toggle(`hot`,i.overheated),a.lift.hidden=!i.overheated,a.hp.style.scale=`${i.hp/i.maxHp} 1`,this.root.querySelector(`[data-a=lock]`).classList.toggle(`off`,!e.lock.enabled),this.callTimer>0&&(this.callTimer-=r)<=0&&a.call.classList.remove(`show`),a.doll.classList.toggle(`on`,!!t),!t){a.aim.style.display=`none`;let e=Math.sin(i.yaw),t=Math.cos(i.yaw);this.place(a.cross,{x:i.pos.x+e*Math.cos(i.pitch)*150,y:i.pos.y+B.eyeHeight+Math.sin(i.pitch)*150,z:i.pos.z+t*Math.cos(i.pitch)*150},n);return}a.cross.style.display=`none`;let o=x2(t),s=e.lock.part,c=E2(t,s);if(this.place(a.aim,c,n)){let e=n.position.distanceTo(this.v.set(c.x,c.y,c.z)),r=e4(t,s)*2.6/e*innerHeight*n.projectionMatrix.elements[5]*.5;a.aim.style.setProperty(`--s`,`${Math.max(30,Math.min(220,r))}px`);let i=this.v.set(c.x,c.y,c.z).project(n).x,o=E2(t,`core`);a.aim.classList.toggle(`left`,i<this.v.set(o.x,o.y,o.z).project(n).x-.01),a.aimName.textContent=r4(t,s),a.aimHp.style.scale=`${n4(t,s)} 1`}a.name.textContent=o.name,a.range.textContent=`${Math.round(Math.hypot(t.pos.x-i.pos.x,t.pos.z-i.pos.z))} m`;let l=(e,t)=>e.textContent!==t&&(e.textContent=t);l(a.weak,(e=>wv.filter(t=>x2(e).weak?.[t]).map(t=>`弱点 ${Ev(t)} ${yb(x2(e).weak[t])}`))(t).join(` `)),l(a.state,ny(t,s).map(e=>e===`float`&&t.stored>1?`${ey(e).name} 溜め ${Math.round(t.stored).toLocaleString(`ja-JP`)}`:ey(e).name).join(`・`)),a.deadly.hidden=!i4(t,i.maxHp)||t.parts.armR<=0;let u=(i.pos.x-t.pos.x)*Math.sin(t.yaw)+(i.pos.z-t.pos.z)*Math.cos(t.yaw);a.doll.classList.toggle(`back`,u<0);for(let e of y2){let n=n4(t,e),r=this.shapes[e];r.style.display=o.parts[e]?``:`none`,r.classList.toggle(`sel`,e===s),r.classList.toggle(`gone`,n<=0),r.style.fill=n>.66?`#e6dfca`:n>.33?`#f2b04a`:`#ff5a36`}}},v8={move:{head:`前へ進む`,touch:`画面の左半分をなぞる`,keys:`W を押す。Shift で加速`},tear:{head:`砲の付いた腕をもぐ`,touch:`「攻撃」を押し続ける。狙いは自動で合う`,keys:`J かクリックを押し続ける。狙いは自動で合う`},pick:{head:`もいだ腕を拾う`,touch:`光の柱まで進む`,keys:`光の柱まで進む`},lift:{head:`敵を浮かせる`,touch:`敵に近づき「衝天」を押す`,keys:`敵に近づき 2 を押す`},slam:{head:`撃ち込んで、叩き落とす`,touch:`浮いた敵を撃ち、落ちる前に「重圧」`,keys:`浮いた敵を撃ち、落ちる前に 3 を押す`},home:{head:`腕を街へ持ち帰る`,touch:`後ろの光の柱「地下口の街」へ入る`,keys:`後ろの光の柱「地下口の街」へ入る`},equip:{head:`腕を自分に付ける`,touch:`「格納庫を開く」→ 左腕 → 装備する`,keys:`G で格納庫 → 左腕 → 装備する`}},y8=class{onSkip=()=>{};root=document.createElement(`div`);step=null;constructor(e){this.root.className=`hud guide`,this.root.hidden=!0,this.root.setAttribute(`aria-live`,`polite`),e.append(this.root),this.root.addEventListener(`click`,e=>{e.target.closest(`button`)&&this.onSkip()})}show(e,t,n){if(this.step=e,this.root.hidden=!e,document.body.dataset.guide=e??``,!e)return;let r=v8[e];this.root.innerHTML=`<div><small>${t+1} / ${n}</small><b>${r.head}</b><button>案内を消す</button><span class="for-touch">${r.touch}</span><span class="for-keys">${r.keys}</span></div>`,this.root.firstElementChild.animate([{opacity:0,transform:`translateY(-8px)`},{opacity:1,transform:`none`}],{duration:220,easing:`ease-out`})}get now(){return this.step}},b8={x:`https://twitter.com/intent/tweet?${new URLSearchParams({text:`ロボ狩り（試作）を遊んだ感想：

#ロボ狩り試作`,url:`https://y-hirakaw.github.io/mmorobot/`})}`,github:`https://github.com/y-hirakaw/mmorobot/issues/new`},x8=class{root=document.createElement(`section`);window=document.createElement(`div`);onQuick=()=>{};onMake=()=>{};constructor(e){this.root.className=`title`,this.window.className=`bay`,this.window.setAttribute(`aria-label`,`機体。横になぞると回る`);let t=document.createElement(`div`);t.className=`front`,t.innerHTML=`
      <h1>ロボ狩り<small>試作</small></h1>
      <p>敵の腕をもいで、自分の武器にして帰る。</p>
      <button class="go" data-t="quick">すぐ出撃する</button>
      <button data-t="make">機体を選んでから始める</button>
      <p class="fine">3分で一通り遊べます。音が出ます。続きはこのブラウザに自動で保存されます。${s()?`遊ばれ方の統計に Google アナリティクスを使います（設定で停止可）。`:``}<br><a data-feedback="x" href="${b8.x}" target="_blank" rel="noopener">Xで感想を送る</a></p>`,this.root.append(this.window,t),e.append(this.root);for(let e of[`pointerdown`,`pointermove`,`pointerup`])this.root.addEventListener(e,e=>e.stopPropagation());t.addEventListener(`click`,e=>{let t=e.target.closest(`[data-t]`)?.dataset.t;t===`quick`&&this.onQuick(),t===`make`&&this.onMake()})}},S8=e=>e[Math.floor(Math.random()*e.length)],C8=class{body;picks;opt;onDress=()=>{};onStart=()=>{};aim=!1;window=document.createElement(`div`);root=document.createElement(`section`);panel=document.createElement(`div`);arts=hv();tab=`body`;slot=`armR`;note=``;constructor(e,t,n,r){this.body=t,this.picks=n,this.opt=r,this.root.className=`garage outfitter`,this.root.setAttribute(`aria-label`,r.title),this.window.className=`bay`,this.window.setAttribute(`aria-label`,`機体。横になぞると回る`),this.panel.className=`panel`,this.root.append(this.window,this.panel),e.append(this.root);for(let e of[`pointerdown`,`pointermove`,`pointerup`])this.root.addEventListener(e,e=>e.stopPropagation());this.root.addEventListener(`click`,e=>{let t=e.target.closest(`button[data-do]`);t&&this.act(t.dataset.do,t.dataset.arg??``,t.dataset.body)}),this.draw()}act(e,t,n){if(this.note=``,e===`start`)return this.onStart();if(e===`copy`)return this.copy();if(e===`slot`)return this.slot=t,this.panel.scrollTop=0,this.draw();if(e===`tab`)return this.tab=t,this.panel.scrollTop=0,this.draw();e.startsWith(`art`)?a8(this.arts,e,t)&&this.draw():(e===`body`&&(this.body={...this.body,[n]:t}),e===`wear`&&(this.picks={...this.picks,[this.slot]:t||null}),e===`aim`&&(this.aim=!this.aim),e===`random`&&(this.body=Object.fromEntries(a3.map(e=>[e,S8(Object.keys(i3[e]))])),this.picks=Object.fromEntries(n3.map(e=>[e,S8(this.choices(e))]))),this.draw(),this.onDress())}choices=e=>[...r3(e)?[null]:[],...this.opt.pool(e)];nameOf=e=>this.picks[e]?s3(this.picks[e]).name:`なし`;copy(){let e=`素体: ${a3.map(e=>i3[e][this.body[e]]).join(`・`)}
装備: ${n3.map(e=>`${l8[e]}=${this.nameOf(e)}`).join(`、`)}`;navigator.clipboard.writeText(e).then(()=>this.note=`コピーしました`,()=>this.note=`コピーできませんでした`).then(()=>this.draw())}draw(){let{slot:e,tab:t,opt:n,panel:r}=this,i=x3(m3(this.body,this.picks)),a=t=>{let n=this.picks[e]===t;return`<button data-do="wear" data-arg="${t??``}" aria-pressed="${n}"><b>${t?s3(t).name:`なし`}</b><small>${t?s3(t).desc:`素体のまま`}</small>${t?`<small class="t">${s3(t).weight} t${s3(t).legs?`・浮揚力 ${s3(t).legs.lift} t`:``}</small>`:``}</button>`},o=n.finish===`start`?`<button class="go" data-do="start">この機体で始める</button>`:`<button data-do="copy">${this.note||`この組み合わせをコピー`}</button>`;r.innerHTML=`
      <header><h2>${n.title}</h2><button data-do="aim" aria-pressed="${this.aim}">${this.aim?`下ろす`:`構える`}</button><button data-do="random">おまかせ</button></header>
      ${n.lead?`<p>${n.lead}</p>`:``}
      ${o8(t,n.finish===`start`?void 0:[`body`,`gear`])}
      ${t===`gear`?`<nav>${n3.map(t=>`<button data-do="slot" data-arg="${t}" aria-pressed="${t===e}">${l8[t]}<small>${this.nameOf(t)}</small></button>`).join(``)}</nav>`:``}
      ${t===`arts`?i8(this.arts):t===`body`?c8(this.body):`<div class="wear">${this.choices(e).map(a).join(``)}</div>`}
      <footer>${t===`arts`?``:`${r8(i.mass,i.lift)}<span>耐久 <b>${i.maxHp}</b></span><span>速さ <b>${Math.round(i.speed*t2(`speed`,i.mass/i.lift)*100)}%</b></span><span>積載 部品 <b>${u8(i.capacity)}</b></span>`}${o}</footer>`}},w8={mix:{label:`線画＋ドット`,note:`背景は線画、機体と人はドット`,cells:250,shades:20,line:.95,edge:.8,layered:!0},dot:{label:`ドット`,note:`画面全体をドットにする`,cells:250,shades:20,line:.85,edge:1,layered:!1},ink:{label:`線画`,note:`画面全体に輪郭線を引く`,cells:0,shades:0,line:.95,edge:.6,layered:!1},plain:{label:`加工なし`,note:`いちばん軽い`,cells:0,shades:0,line:0,edge:0,layered:!1}};function T8(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new ls;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=E8(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=E8(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function E8(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;let c=s.isInterleavedBufferAttribute?O:s.gpuType;if(i===-1&&(i=c),i!==c)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new yo(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}new Int32Array(new Float64Array(1).buffer);function ex(e,t=Math.PI/3,n=1e-4){n=Math.max(n,2**-52);let r=e.index?e.toNonIndexed():e,i=r.attributes.position,a=i.count,o;if(i.isBufferAttribute===!0&&i.itemSize===3&&i.normalized===!1)o=i.array;else{o=new Float64Array(a*3);for(let e=0;e<a;e++)o[3*e+0]=i.getX(e),o[3*e+1]=i.getY(e),o[3*e+2]=i.getZ(e)}let s=Math.cos(t),c=(1+1e-10)/n,l=a/3,u=new Float64Array(l*3);for(let e=0;e<l;e++){let t=9*e,n=o[t+0],r=o[t+1],i=o[t+2],a=o[t+3],s=o[t+4],c=o[t+5],l=o[t+6],d=o[t+7],f=o[t+8],p=l-a,m=d-s,h=f-c,g=n-a,_=r-s,v=i-c,y=m*v-h*_,b=h*g-p*v,x=p*_-m*g,S=1/(Math.sqrt(y*y+b*b+x*x)||1);u[3*e+0]=y*S,u[3*e+1]=b*S,u[3*e+2]=x*S}let d=new Int32Array(a),f=new Float64Array(a*3),p=1;for(;p<a*2;)p<<=1;let m=p-1,h=new Int32Array(p),g=0;for(let e=0;e<a;e++){let t=3*e,n=Math.trunc(o[t+0]*c),r=Math.trunc(o[t+1]*c),i=Math.trunc(o[t+2]*c),a=(Math.imul(n,73856093)^Math.imul(r,19349663)^Math.imul(i,83492791))&m;for(;;){let t=h[a];if(t===0){let t=3*g;f[t+0]=n,f[t+1]=r,f[t+2]=i,h[a]=g+1,d[e]=g++;break}let o=3*(t-1);if(f[o+0]===n&&f[o+1]===r&&f[o+2]===i){d[e]=t-1;break}a=a+1&m}}let _=new Int32Array(g+1);for(let e=0;e<a;e++)_[d[e]+1]++;for(let e=0;e<g;e++)_[e+1]+=_[e];let v=new Int32Array(a),y=_.slice(0,g);for(let e=0;e<l;e++){let t=3*e;v[y[d[t+0]]++]=e,v[y[d[t+1]]++]=e,v[y[d[t+2]]++]=e}let b=new Float32Array(a*3);for(let e=0;e<l;e++){let t=3*e,n=u[t+0],r=u[t+1],i=u[t+2];for(let e=0;e<3;e++){let a=t+e,o=d[a],c=0,l=0,f=0;for(let e=_[o],t=_[o+1];e<t;e++){let t=3*v[e],a=u[t+0],o=u[t+1],d=u[t+2];n*a+r*o+i*d>s&&(c+=a,l+=o,f+=d)}let p=1/(Math.sqrt(c*c+l*l+f*f)||1);b[3*a+0]=c*p,b[3*a+1]=l*p,b[3*a+2]=f*p}}return r.setAttribute(`normal`,new yo(b,3,!1)),r}var tx=new mc(new Uint8Array([105,175,255]),3,1,ce);tx.minFilter=tx.magFilter=g,tx.needsUpdate=!0;var nx=(e={})=>new af({vertexColors:!0,gradientMap:tx,...e});function rx(e,t,n=.28){let r=e.index?e.toNonIndexed():e;r.deleteAttribute(`uv`),r.computeVertexNormals();let i=new R(t),a=r.getAttribute(`position`);r.computeBoundingBox();let{min:o,max:s}=r.boundingBox,c=new Float32Array(a.count*3);for(let e=0;e<a.count;e++){let t=1-n*(1-(a.getY(e)-o.y)/Math.max(1e-6,s.y-o.y));c.set([i.r*t,i.g*t,i.b*t],e*3)}return r.setAttribute(`color`,new yo(c,3)),r}function V(e,t,n,r,i=0,a=0,o=0,s=1,c=s,l=0){let u=new ml(t,n,r),d=u.getAttribute(`position`);for(let e=0;e<d.count;e++)d.getY(e)>0&&d.setXYZ(e,d.getX(e)*s,d.getY(e),d.getZ(e)*c+l);return u.translate(i,a,o),rx(u,e)}function ix(e,t,n,r,i=0,a=0,o=0,s=1,c=s,l=0){let u=Math.min(t,n,r)*.2,d=(e,i)=>{let a=t/2*(1+(s-1)*e)-i,o=r/2*(1+(c-1)*e)-i,d=(e-.5)*n,f=l*e;return[[-a+u,o],[a-u,o],[a,o-u],[a,-o+u],[a-u,-o],[-a+u,-o],[-a,-o+u],[-a,o-u]].map(([e,t])=>[e,d,t+f])},f=[d(0,u*.5),d(Math.min(.3,u/n),0),d(1-Math.min(.4,u/n),0),d(1,u*.8)],p=new R(e),m=p.clone().lerp(new R(`#fff6df`),.4),h=[],g=[],_=(e,t,n,r,i)=>{h.push(...e,...t,...n);for(let e=0;e<3;e++)g.push(r.r*i,r.g*i,r.b*i)};for(let e=0;e<3;e++)for(let t=0;t<8;t++){let n=(t+1)%8,r=t%2==1,i=e===2||e===1&&r?m:p,a=e===0?.62:e===1?.94:1;_(f[e][t],f[e][n],f[e+1][n],i,a),_(f[e][t],f[e+1][n],f[e+1][t],i,a)}for(let e=1;e<7;e++)_(f[3][0],f[3][e],f[3][e+1],p,1),_(f[0][0],f[0][e+1],f[0][e],p,.55);let v=new ls;return v.setAttribute(`position`,new So(h,3)),v.setAttribute(`color`,new So(g,3)),v.computeVertexNormals(),v.translate(i,a,o),v}function ax(e,t,n,r=0,i=0,a=0,o=t,s=8){let c=new gl(o,t,n,s);return c.rotateX(Math.PI/2),c.translate(r,i,a),rx(c,e)}function ox(e,t,n,r=0,i=0,a=0){let o=new gl(t,t,n,8);return o.rotateZ(Math.PI/2),o.translate(r,i,a),rx(o,e)}function sx(e,t){let n=new fc(T8(e),t);return n.castShadow=!0,n.receiveShadow=!0,n}var cx=nx();function lx(e){e.traverse(e=>{e instanceof fc&&e.geometry.dispose()})}var ux=class{scene;fx;floor;onThud=(e,t)=>{};pieces=[];constructor(e,t,n){this.scene=e,this.fx=t,this.floor=n}throw(e,t,n,r,i=30){e.updateWorldMatrix(!0,!0);let a=new Ea().setFromObject(e),o=a.getCenter(new L),s=a.getSize(new L),c=new na;c.position.copy(o),this.scene.add(c),c.attach(e);let l=()=>(Math.random()-.5)*2*n;for(this.pieces.push({holder:c,vel:new L(t.x,t.y,t.z),spin:new L(l(),l(),l()),rest:Math.max(.15,Math.min(s.x,s.y,s.z)*.42),age:0,life:i,fire:r,settled:!1,bounced:!1});this.pieces.length>90;)this.remove(this.pieces.shift())}chips(e,t,n,r,i=.5){for(let a=0;a<r;a++){let r=i*(.5+Math.random()*.9),a=new fc(ix(n,r,r*.35,r*(.6+Math.random()*.7),0,0,0,.5+Math.random()*.5),cx);a.position.set(e.x,e.y,e.z),a.rotation.set(Math.random()*6,Math.random()*6,0);let o=()=>(Math.random()-.5)*16;this.throw(lb(a),{x:-t.x*7+o(),y:6+Math.random()*10,z:-t.z*7+o()},16,0,9)}}clear(){this.pieces.forEach(e=>this.remove(e)),this.pieces=[]}remove(e){this.scene.remove(e.holder),lx(e.holder)}update(e){this.pieces=this.pieces.filter(t=>{t.age+=e;let n=t.holder;if(!t.settled){t.vel.y-=36*e,n.position.addScaledVector(t.vel,e),n.rotation.x+=t.spin.x*e,n.rotation.y+=t.spin.y*e,n.rotation.z+=t.spin.z*e;let r=this.floor(n.position)+t.rest;if(n.position.y<r){n.position.y=r;let e=-t.vel.y;e>7&&this.onThud({...n.position},t.fire>0),e<3&&(t.settled=!0),t.vel.set(t.vel.x*.55,e*.32,t.vel.z*.55),t.spin.multiplyScalar(.45)}}if(t.age<t.fire){let r=!t.settled;Math.random()<e*(r?55:7)&&this.fx.puffs(n.position,1,.8,r?1.1:.9,`#2e2b29`,r?.9:1.8),Math.random()<e*(r?45:4)&&this.fx.sparks.emit({x:n.position.x,y:n.position.y,z:n.position.z,vx:(Math.random()-.5)*9,vy:Math.random()*7,vz:(Math.random()-.5)*9,size:.32,grow:.3,life:.5,color:`#ffa040`,gravity:30})}return t.age>t.life-2&&(n.position.y-=e*1.2),t.age<t.life||(this.remove(t),!1)})}},dx=`#b7a878`,fx={value:new L};function px(e){return e.onBeforeCompile=e=>{e.uniforms.cutTo=fx,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vAt;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vAt = position;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vAt; uniform vec3 cutTo;`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec3 way = cutTo - cameraPosition;
        float along = dot(vAt - cameraPosition, way) / dot(way, way);
        if (along < 0.86 && length(vAt - cameraPosition - way * along) < 7.5) discard;`)},e}function mx(e,t,n,r){for(let n=3.2;n<t.h-1.6;n+=3.6){e.push(V(`#4a4a42`,t.hx*2+.24,.28,t.hz*2+.24,t.x,n-1.5,t.z));for(let[i,a]of[[t.hx,!0],[t.hz,!1]])for(let o of[-1,1])for(let s=-i+1.5;s<i-.9;s+=2.7){if(r()<.22)continue;let i=r()<.2?2.4:1.7,c=r()<.12?`#8a6a3c`:`#2a2c2a`;e.push(a?V(c,1.5,i,.14,t.x+s,n,t.z+o*(t.hz+.02)):V(c,.14,i,1.5,t.x+o*(t.hx+.02),n,t.z+s))}}let i=2+Math.floor(r()*4);for(let a=0;a<i;a++){let i=1+r()*t.hx*.7,a=.6+r()*2.6,o=t.x+(r()-.5)*(t.hx*2-i);e.push(V(n,i,a,.8,o,t.h+a/2,t.z+(r()<.5?-1:1)*(t.hz-.4),.5+r()*.5,1))}if(t.h>9){let n=t.x+t.hx*(r()-.5);if(e.push(V(`#7d4528`,.45,t.h*.8,.45,n,t.h*.42,t.z+t.hz+.3)),e.push(V(`#55564c`,.25,6,.25,t.x+t.hx*.5,t.h+3,t.z-t.hz*.4)),r()<.6){let n=V(`#b4552e`,t.hx*.9,1.8,.3);n.rotateZ((r()-.5)*.5),n.translate(t.x,t.h*.62,t.z-t.hz-.4),e.push(n)}}}var hx=Object.keys(w8),gx=w8,_x=e=>w8[e],vx=class{renderer;style=`mix`;cellScale=1;target;smooth;grains;hollow=px(new xs({colorWrite:!1}));shadowMask=null;screen=new da;flat=new _p(-1,1,1,-1,0,1);mat;constructor(e){this.renderer=e;let t=e=>{let t=new Cr(4,4,{type:ee,samples:e,magFilter:g,minFilter:g});return t.depthTexture=new dl(4,4,D),t};this.target=t(0),this.smooth=t(4),this.grains=new Cr(4,4,{type:ee,depthBuffer:!1,magFilter:g,minFilter:g});let n=e.shadowMap,r=n.render;n.render=(e,t,i)=>{let{mask:a}=i.layers;this.shadowMask!==null&&(i.layers.mask=this.shadowMask),r.call(n,e,t,i),i.layers.mask=a},this.mat=new nf({depthTest:!1,depthWrite:!1,uniforms:{map:{value:null},depth:{value:null},back:{value:null},backDepth:{value:null},grains:{value:null},layered:{value:!1},fog:{value:new I(25,230)},backReach:{value:1},backAngle:{value:.001},cell:{value:1},ss:{value:1},reach:{value:1},near:{value:.1},far:{value:900},angle:{value:.004},shades:{value:0},line:{value:1},edge:{value:1}},vertexShader:`void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
        uniform sampler2D map, depth, back, backDepth, grains;
        uniform float cell, near, far, angle, backAngle, shades, line, edge;
        uniform int ss, reach, backReach;
        uniform bool layered;
        uniform vec2 fog;

        // 距離の逆数。平らな面の上では画面に沿って一直線に変わるので、曲がった所だけを輪郭として拾える
        float inv(sampler2D t, ivec2 p){
          p = clamp(p, ivec2(0), textureSize(t, 0) - 1);
          return (far - (far - near) * texelFetch(t, p, 0).r) / (near * far);
        }
        float invAt(ivec2 c, bool fine){
          if (fine) return inv(backDepth, c);
          ivec2 p = c * ss;
          if (ss == 1) return inv(depth, p);
          // 平均すると縁のマスだけ奥行きが中途半端になり、線が途切れる。いちばん手前を使う
          return max(max(inv(depth, p), inv(depth, p + ivec2(1, 0))), max(inv(depth, p + ivec2(0, 1)), inv(depth, p + ivec2(1, 1))));
        }
        /** 輪郭線と、角の明るい縁を足す。seen は煙などに隠れていない割合 */
        vec3 trace(vec3 col, ivec2 c, bool fine, int r, float ang, float seen, out float d){
          float w = invAt(c, fine);
          float kx = 2.0 * w - invAt(c + ivec2(r, 0), fine) - invAt(c - ivec2(r, 0), fine);
          float ky = 2.0 * w - invAt(c + ivec2(0, r), fine) - invAt(c - ivec2(0, r), fine);
          float k = max(kx, ky) / w;
          d = 1.0 / w;
          seen *= exp(-d / 110.0);
          float cut = smoothstep(0.045, 0.09, k - ang * 3.0) * line;
          float rim = smoothstep(ang * 0.7, ang * 1.8, k) * (1.0 - cut) * exp(-d / 38.0) * edge;
          col *= 1.0 + rim * 0.3 * seen;
          return mix(col, col * vec3(0.2, 0.19, 0.24), cut * seen);
        }
        float bayer(ivec2 p){
          int x = p.x & 3, y = p.y & 3;
          int m = x ^ y;
          int v = ((m & 1) << 3) | ((y & 1) << 2) | (m & 2) | ((y & 2) >> 1);
          return float(v) / 16.0 - 0.47;
        }
        vec3 posterize(vec3 col, ivec2 c, float amount){
          float y = dot(col, vec3(0.25, 0.5, 0.25));
          float co = col.r - col.b;
          float cg = col.g - (col.r + col.b) * 0.5;
          y = floor(y * shades + 0.5 + bayer(c) * amount) / shades;
          co = floor(co * 40.0 * 1.12 + 0.5) / 40.0;
          cg = floor(cg * 40.0 * 1.12 + 0.5) / 40.0;
          float rb = y - cg * 0.5;
          return vec3(rb + co * 0.5, y + cg * 0.5, rb - co * 0.5);
        }
        vec4 pick(ivec2 c){
          if (ss == 1) return texelFetch(map, c, 0);
          ivec2 p = c * 2;
          return (texelFetch(map, p, 0) + texelFetch(map, p + ivec2(1, 0), 0) + texelFetch(map, p + ivec2(0, 1), 0) + texelFetch(map, p + ivec2(1, 1), 0)) * 0.25;
        }
        /** 動く物の外側1マスに引く、太さのそろった輪郭。a に濃さが入る */
        vec4 outline(ivec2 c, float behind){
          vec4 best = vec4(0.0);
          float front = 0.0;
          for (int i = 0; i < 4; i++) {
            ivec2 n = c + (i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1));
            if (n.x < 0 || n.y < 0) continue;
            vec4 s = pick(n);
            float w = invAt(n, false);
            // 建物の陰に入った側には引かない
            if (s.a >= 0.5 && w > front && w > behind) {
              front = w;
              best = vec4(pow(max(s.rgb / s.a, 0.0), vec3(0.4545)) * 0.16 + vec3(0.03, 0.028, 0.045), pow(clamp(1.0 - (1.0 / w - fog.x) / (fog.y - fog.x), 0.0, 1.0), 1.5));
            }
          }
          return best;
        }
        vec3 toScreen(vec3 v){ return pow(max(v, 0.0), vec3(0.4545)); }
        void main(){
          ivec2 c = ivec2(floor(gl_FragCoord.xy / cell));
          vec4 s = pick(c);
          float d;
          vec3 col;
          if (layered) {
            if (s.a >= 0.5) {
              // 外周は outline が受け持つので、内側の線は部品どうしの重なりだけに薄く引く
              bool inside = pick(c + ivec2(1, 0)).a >= 0.5 && pick(c - ivec2(1, 0)).a >= 0.5 && pick(c + ivec2(0, 1)).a >= 0.5 && pick(c - ivec2(0, 1)).a >= 0.5;
              col = posterize(trace(toScreen(s.rgb / s.a), c, false, reach, angle, inside ? 0.6 : 0.0, d), c, 0.42);
            } else {
              ivec2 p = ivec2(gl_FragCoord.xy);
              col = trace(toScreen(texelFetch(back, p, 0).rgb), p, true, backReach, backAngle, 1.0, d);
              vec4 o = outline(c, 1.0 / d * 1.002);
              col = mix(col, o.rgb, o.a);
            }
            vec4 g = texelFetch(grains, c, 0);
            if (g.a + g.r + g.g + g.b > 0.002) {
              vec3 under = pow(max(col, 0.0), vec3(2.2));
              col = toScreen(under * (1.0 - g.a) + g.rgb);
            }
          } else {
            col = trace(toScreen(s.rgb), c, false, reach, angle, s.a, d);
            if (shades > 0.0) col = posterize(col, c, mix(0.42, 0.18, smoothstep(120.0, 400.0, d)));
          }
          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }`});let i=new fc(new _d(2,2),this.mat);i.frustumCulled=!1,this.screen.add(i)}next(){this.style=hx[(hx.indexOf(this.style)+1)%hx.length]}get cell(){let{cells:e}=_x(this.style),{width:t,height:n}=this.renderer.domElement;return e?Math.max(2,Math.round(Math.min(t,n)/(e*this.cellScale))):1}get dot(){return Math.max(this.cell,this.renderer.getPixelRatio()*1.5)/this.renderer.domElement.height}get layered(){return _x(this.style).layered}get height(){let e=this.renderer.domElement.height;return _x(this.style).cells?Math.ceil(e/this.cell)*(this.layered?1:2):e}render(e,t){let{renderer:n}=this,r=_x(this.style);if(!r.line&&!r.cells){n.render(e,t);return}let{width:i,height:a}=n.domElement,{cell:o}=this;r.layered&&this.drawLayers(e,t,i,a,o);let s=r.cells>0,c=s?this.target:this.smooth,l=s?Math.ceil(i/o)*2:i,u=s?Math.ceil(a/o)*2:a;r.layered||(yx(c,l,u),n.setRenderTarget(c),n.render(e,t),n.setRenderTarget(null));let d=this.mat.uniforms;if(d.map.value=c.texture,d.depth.value=c.depthTexture,d.cell.value=o,d.ss.value=s?2:1,d.reach.value=s?1:Math.max(1,Math.round(n.getPixelRatio())),d.near.value=t.near,d.far.value=t.far,d.angle.value=2*Math.tan(t.fov*Math.PI/360)*(s?1:d.reach.value)/(s?u/2:u),d.layered.value=r.layered,r.layered){let{near:r,far:i}=e.fog;d.fog.value.set(r,i),d.back.value=this.smooth.texture,d.backDepth.value=this.smooth.depthTexture,d.grains.value=this.grains.texture,d.backReach.value=Math.max(1,Math.round(n.getPixelRatio())),d.backAngle.value=2*Math.tan(t.fov*Math.PI/360)*d.backReach.value/a}d.shades.value=r.shades,d.line.value=r.line,d.edge.value=r.edge,n.render(this.screen,this.flat)}drawLayers(e,t,n,r,i){let{renderer:a}=this,o=Math.ceil(n/i),s=Math.ceil(r/i);yx(this.smooth,n,r),yx(this.target,o*2,s*2),yx(this.grains,o,s);let{mask:c}=t.layers,{background:l}=e,u=a.getClearAlpha();this.shadowMask=c,t.layers.mask=ub(0,4),a.setRenderTarget(this.smooth),a.render(e,t),this.shadowMask=null,a.shadowMap.autoUpdate=!1,e.background=null,a.setClearAlpha(0),a.setRenderTarget(this.target),t.layers.mask=ub(0),e.overrideMaterial=this.hollow,a.render(e,t),e.overrideMaterial=null,a.autoClear=!1,t.layers.mask=ub(3),a.render(e,t),a.autoClear=!0,db.map.value=this.target.depthTexture,db.on.value=!0,a.setRenderTarget(this.grains),t.layers.mask=ub(2),a.render(e,t),db.map.value=null,db.on.value=!1,a.setRenderTarget(null),a.setClearAlpha(u),a.shadowMap.autoUpdate=!0,e.background=l,t.layers.mask=c}};function yx(e,t,n){(e.width!==t||e.height!==n)&&e.setSize(t,n)}var bx=class{now;onChange=e=>{};onToggle=e=>{};onReset=()=>{};sure=!1;isOpen=!1;root=document.createElement(`section`);constructor(e,t){this.now=t,this.root.className=`settings`,this.root.hidden=!0,this.root.setAttribute(`aria-label`,`設定`),e.append(this.root);for(let e of[`pointerdown`,`pointermove`,`pointerup`])this.root.addEventListener(e,e=>e.stopPropagation());this.root.addEventListener(`click`,e=>{let t=e.target.closest(`button[data-k]`);if(!t)return;let{k:n,v:r}=t.dataset;if(n===`close`)return this.toggle();if(n===`reset`&&this.sure)return this.onReset();this.sure=n===`reset`,n===`style`&&this.onChange({style:r}),n===`sound`&&this.onChange({sound:r===`on`}),n===`track`&&function(e){i=e,bl.gaId&&(yl[`ga-disable-${bl.gaId}`]=!e);try{localStorage.setItem(Tr,e?`on`:`off`)}catch{}e&&l()}(r===`on`),n===`view`&&this.onChange({view:r}),this.draw()})}toggle(){this.isOpen=!this.isOpen,this.root.hidden=!this.isOpen,this.sure=!1,this.isOpen&&this.draw(),this.onToggle(this.isOpen)}draw(){let e=this.now(),t=(e,t,n,r,i=``)=>`<button data-k="${e}" data-v="${t}" aria-pressed="${n}">${r}${i?`<small>${i}</small>`:``}</button>`;this.root.innerHTML=`<div>
      <header><h2>設定</h2><button data-k="close">閉じる</button></header>
      <h3>絵柄</h3>
      <div class="opts">${hx.map(n=>t(`style`,n,n===e.style,gx[n].label,gx[n].note)).join(``)}</div>
      <h3>視点</h3>
      <div class="opts">${t(`view`,`chase`,e.view===`chase`,`機体の後ろ`)}${t(`view`,`cockpit`,e.view===`cockpit`,`操縦席`)}</div>
      <h3>音</h3>
      <div class="opts">${t(`sound`,`on`,e.sound,`出す`)}${t(`sound`,`off`,!e.sound,`消す`)}</div>
      <h3>感想を送る</h3>
      <div class="opts links"><a data-feedback="x" href="${b8.x}" target="_blank" rel="noopener">Xに書く</a><a data-feedback="github" href="${b8.github}" target="_blank" rel="noopener">GitHubに書く</a></div>
      ${s()?`<h3>遊ばれ方の統計</h3>
      <p class="fine">どこまで進んだか、どれくらい遊んだかを、Google アナリティクスに送ります。Cookie を使います。名前や連絡先は送らず、広告にも使いません。</p>
      <div class="opts">${t(`track`,`on`,c(),`送る`)}${t(`track`,`off`,!c(),`送らない`)}</div>`:``}
      <h3>データ</h3>
      <div class="opts">${t(`reset`,``,this.sure,this.sure?`もう一度押すと、すべて消えます`:`最初からやり直す`,`装備、素材、お金、術が消え、元に戻せません`)}</div>
    </div>`}},xx=44100,H=e=>new Float32Array(Math.max(1,Math.round(e*xx))),Sx=Math.PI*2,U=(e,t,n=0,r=1)=>{let i=Math.max(0,Math.round(n*xx)),a=Math.min(t.length,e.length-i);for(let n=0;n<a;n++)e[i+n]+=t[n]*r;return e},W=(e,t)=>H(e).map(()=>t()*2-1),Cx=(e,t)=>{let n=0;return H(e).map(()=>n=n*.996+(t()*2-1)*.09)},wx=(e,t)=>{for(let n=0;n<e.length;n++)e[n]*=t(n/xx);return e},Tx=(e,t,n=4e-4)=>wx(e,e=>Math.min(1,e/n)*Math.exp(-e/t));function G(e,t,n,r=.707){let i=0,a=0;for(let o=0;o<e.length;o++){let s=typeof n==`number`?n:n(o/xx),c=Math.tan(Math.PI*Math.min(s,xx*.45)/xx),l=1/r,u=1/(1+c*(c+l)),d=e[o]-a,f=u*i+c*u*d,p=a+c*u*i+c*c*u*d;i=2*f-i,a=2*p-a,e[o]=t===`lp`?p:t===`bp`?f*l:e[o]-l*f-p}return e}var Ex=(e,t=e*7)=>H(t).map((t,n)=>{let r=n/xx/e;return(1-r)*Math.exp(-1.1*r)*(r<6?1:Math.exp(-(r-6)*3))}),e5=e=>H(e).map((e,t,n)=>1-2*t/n.length),t5=(e,t,n,r=n*5)=>{let i=0;return H(r).map((a,o)=>{let s=o/xx;return i+=Sx*(t+(e-t)*Math.exp(-s/(n*.35)))/xx,Math.sin(i)*Math.exp(-s/n)*Math.min(1,s/.002)*Math.min(1,(r-s)/(r*.25))})};function n5(e,t,n,r=.06){let i=H(t);for(let[t,a,o]of e){let e=Sx*t*(1+(n()*2-1)*r)/xx,s=e*(1.0015+n()*.004),c=n()*1.2,l=Math.exp(-1/(a*xx)),u=o;for(let t=0;t<i.length&&u>1e-4;t++)i[t]+=(Math.sin(e*t+c)+.6*Math.sin(s*t))*u*Math.min(1,t/8),u*=l}return i}var r5=(e,t,n=9)=>[1,1.59,2.14,2.3,2.92,3.5,4.06,4.6,5.42,6.21,7.3,8.7].slice(0,n).map((n,r)=>[e*n,t/(1+r*.42),.8/(1+r*.35)]);function i5(e,t,n,r,i=()=>1){let a=H(e),o=0;for(;o<e;){let s=n(o);(o+=s>0?-Math.log(1-t())/s:.02)<e&&s>0&&U(a,r(o),o,i(o)*(.3+t()**2))}return a}var a5=(e,t)=>e.map(e=>Math.tanh(e*t));function o5(e,t){let n=0;for(let t of e)n=Math.max(n,Math.abs(t));let r=t/(n||1),i=Math.min(400,e.length>>2);for(let t=0;t<e.length;t++)e[t]*=r*Math.min(1,(e.length-1-t)/i);return e}function s5(e,t){let n=Math.round(t*xx),r=e.slice(0,e.length-n);for(let t=0;t<n;t++){let i=t/n;r[t]=e[t]*Math.sqrt(i)+e[e.length-n+t]*Math.sqrt(1-i)}return r}function c5(e,t=.95,n=.4){let r=G(e.slice(),`lp`,125),i=G(r.map(e=>Math.tanh(e*3.2)+.35*Math.abs(e)),`bp`,260,.5);return e.map((e,a)=>e-r[a]*(1-t)+i[a]*n)}function l5(e,t){return new Float32Array(Math.floor((e.length-1)/t)).map((n,r)=>{let i=r*t,a=Math.floor(i);return e[a]+(e[a+1]-e[a])*(i-a)})}function u5(e,t){let{base:n,top:r,tau:i,sec:a,n:o=70,rough:s=.005}=t,c=H(Math.min(a,.07));for(let t=0;t<7;t++)U(c,Tx(W(s*5,e),s*(.5+e()),2e-4),t?e()**2*.045:0,t?.15+e()*.5:1);let l=H(a);for(let t=0;t<o;t++){let a=n*(r/n)**((t+e())/o)**.75,s=i*(n/a)**.5*(.6+e()*.7),u=Math.exp(-1/(s*xx)),d=2*u*Math.cos(Sx*a/xx),f=-u*u,p=(.6+e()*.6)*(e()<.5?-1:1)*Math.min(1,a/(n*2.2))**.8*a/xx,m=0,h=0,g=Math.min(l.length,Math.round((s*8+.07)*xx));for(let e=0;e<g;e++){let t=d*m+f*h+(e<c.length?c[e]:0)*p;l[e]+=t,h=m,m=t}}return U(o5(l,1),G(c,`lp`,r),0,.45)}function d5(e,t,n,r){return o5(i5(t,e,e=>150*Math.exp(-e/n)+3,()=>{let t=e()**2.2,n=(1700-1350*t)/r**.4,i=G(Tx(W(.03+.09*t,e),.004+.02*t,8e-4),`bp`,n*(.7+e()*.6),.9);return U(i,t5(n*.4,n*.22,.008+.018*t,i.length/xx),0,.5*t)},e=>Math.exp(-e/(n*1.8))),1)}function f5(e,t,n){return e.map((r,i)=>{let a=i-t(i/xx)*xx;if(a<1)return r;let o=Math.floor(a);return r+n*(e[o]+(e[o+1]-e[o])*(a-o))})}function p5(e,t,n,r=.8){let i=H(t),a=G(W(t,e),`lp`,7);for(let[r,o]of[[1,1],[1.503,.5],[2.01,.55],[3.02,.3],[4.47,.2],[7.1,.1]]){let s=e()*6,c=1+(e()-.5)*.01,l=G(W(t,e),`lp`,60);for(let e=0;e<i.length;e++)s+=Sx*n(e/xx)*r*c*(1+.5*a[e])/xx,i[e]+=Math.sin(s+5*l[e])*o*(.7+6*l[e])}let o=G(W(t,e),`bp`,e=>200+n(e)*3.2,.9);return U(o5(i,.6),o,0,r)}var m5=(e,t,n)=>r=>r<e?(r/e)**2:r<e+t?1:Math.exp(-(r-e-t)/n),h5=(e,t)=>1+(e()*2-1)*t;function g5(e,t,n){let r=H(n.sec),i=t**.7;U(r,G(e5(3e-4*i),`hp`,900),0,1.5*n.snap);let a=Ex(.0022*i*h5(e,.12));U(r,a,.0012,1.7),U(r,G(a.slice(),`lp`,2400/i),.0012+.006*i,-.75),U(r,G(Tx(W(.05*i,e),.011*i),`hp`,1700/i**.5),.001,2*n.snap),U(r,G(Tx(W(.2*i,e),.026*i**.7),`bp`,1050/i**.4,.6),.001,2.6),U(r,G(Tx(W(.4*i,e),.05*i,.001),`lp`,e=>5200/i*Math.exp(-e/(.045*i))+240),.001,2.2),U(r,t5(150/i,52/i**.6,.06*i),.001,.95),n.body&&(U(r,Ex(.0085*i),.001,1.5*n.body),U(r,t5(118,41,.052),.001,2.3*n.body),U(r,G(Tx(W(.4,e),.05),`lp`,e=>2600*Math.exp(-e/.03)+170,.8),.001,3.2*n.body),U(r,G(Tx(Cx(.4,e),.07),`lp`,110),.001,1.6*n.body),U(r,G(Tx(W(.3,e),.034),`bp`,210,.7),.001,5.5*n.body));let o=a5(o5(c5(a5(r,1.25),.95,.45),1),n.body?1.6:1);if(n.body){let t=H(n.sec);U(t,G(e5(55e-5),`hp`,500),0,1.6),U(t,G(Tx(W(.03,e),.0032,1e-4),`hp`,1500),2e-4,1.9),U(t,G(Tx(W(.08,e),.0085,2e-4),`bp`,1500*h5(e,.1),.5),4e-4,3.4),U(t,G(Tx(W(.14,e),.021,4e-4),`bp`,720*h5(e,.1),.6),6e-4,2.4),U(t,o5(wx(G(W(n.sec,e),`bp`,e=>1150*Math.exp(-e/.13)+330,.75),e=>Math.min(1,e/.012)*Math.exp(-e/(n.tail??.12))),1),.004,1.5);let r=H(n.sec);U(r,o,.0028,.5),U(r,a5(o5(t,1),1.5),0,.9),o=a5(r,1.1)}if(n.action>0)for(let[t,r,i]of[[.026,1450,.5],[.052,1050,.75]])U(o,n5(r5(r*h5(e,.08),.018,8),.12,e,.1),t*h5(e,.12),.055*i*n.action),U(o,G(Tx(W(.02,e),.004),`bp`,3200,1.2),t,.35*i*n.action);return o}function _5(e,t,n){let r=H(n),i=t**.6;U(r,Ex(.012*i),0,2.4),U(r,G(Ex(.012*i),`lp`,700),.021*i,-1),U(r,G(Tx(W(.09,e),.02*i),`hp`,700),0,1.3);let a=G(W(n,e),`lp`,e=>6500*Math.exp(-e/(.11*i))+900*Math.exp(-e/(.5*i))+90,.8),o=G(W(n,e),`lp`,16);return U(r,wx(a,e=>(Math.exp(-e/(.13*i))+.2*Math.exp(-e/(.5*i)))*(1+7*o[Math.min(o.length-1,Math.round(e*xx))])),.002,3),U(r,t5(88/i,34/i**.5,.2*i,n),.002,1.5),U(r,wx(G(Cx(n,e),`lp`,130),e=>Math.min(1,e/.06)*Math.exp(-e/(.42*i))),0,.85),U(r,G(Tx(W(.6*i,e),.07*i),`bp`,900,.6),.001,2.4),U(c5(a5(r,1.3),.95,.4),i5(n,e,e=>e<.2?0:34*t*Math.exp(-(e-.2)/(.55*i)),()=>e()<.5?G(Tx(W(.05,e),.008+e()*.012),`bp`,700+e()*2600,1.4):o5(u5(e,{base:150+e()*260,top:3200,tau:.03+e()*.04,sec:.22,n:16}),.6),e=>Math.exp(-e/(1.1*i))),0,.3)}function v5(e,t,n){let r=H(t+.15),i=0;for(;i<t;){let a=(.35+e()*.65)*(1-i/t*.6);U(r,u5(e,{base:n*(.8+e()*.9),top:4600,tau:.028+e()*.035,sec:.2,n:36,rough:.003+e()*.006}),i,a),i+=.012+e()**2*.075}let a=0,o=G(W(t,e),`lp`,22),s=H(t).map((e,r)=>((a+=n*1.5*(1+5*o[r])/xx)%1*2-1)*Math.sin(Math.PI*r/(t*xx)));for(let[e,t]of[[260,.5],[610,.4],[1150,.25]])U(r,G(s.slice(),`bp`,e,2.2),0,t);return o5(a5(r,1.5),1)}function y5(e,t,n){let r=H(t),i=(n,i,a,o)=>{let s=G(W(t,e),`lp`,i),c=0;for(let e of s)c=Math.max(c,Math.abs(e));for(let e=0;e<r.length;e++)r[e]+=n[e]*o*Math.max(0,1+a*s[e]/c)};i(G(Cx(t,e),`lp`,95),6,.8,1.5),i(G(W(t,e),`bp`,170*n,.7),11,1,3.4),i(G(W(t,e),`bp`,480*n,.6),19,1,1.7),i(G(W(t,e),`bp`,1900*n,.5),31,.9,.42),U(r,i5(t,e,()=>95,()=>G(Ex(4e-4+e()*.0011),`lp`,3800)),0,1.1);let a=.6+e()*.5;return G(a5(o5(f5(r,e=>.0042+.0018*Math.sin(e*a*6.28),.45),1),1.9),`hp`,28)}var b5=new Float32Array(8192).map((e,t,n)=>{let r=t/n.length*Math.PI*2,i=.34*Math.sin(r*7)+.22*Math.sin(r*14+1)+.1*Math.sin(r*21);for(let e=1;e<=11;e++)i+=Math.sin(r*2*e+e*e)/e**.85;return i}),x5=b5.length/(Math.PI*2);function S5(e,t,n){let r=H(t),i=G(W(t,e),`bp`,e=>500+n(e)*21,.7);for(let t=0;t<4;t++){let a=1+(t-1.5)*.017+(e()-.5)*.01,o=t*.045,s=3+e()*4,c=e()*6;for(let e=0;e<r.length;e++){let l=e/xx,u=n(Math.max(0,l-o))*a*(1+.006*Math.sin(l*s*6.28));c+=Math.PI*2*u/xx;let d=b5[(c*x5|0)&b5.length-1],f=Math.min(1,u/95)**1.6;r[e]+=d*f*.16,t===0&&(r[e]+=i[e]*f*1.1)}}return r}var C5={rifle:{label:`機関砲（標準ライフル）`,group:`撃つ`,takes:6,echo:.75,make:e=>o5(l5(g5(e,1.7,{sec:.8,snap:.8,action:.8,body:1,tail:.15}),.92),.95)},smg:{label:`軽機関銃`,group:`撃つ`,takes:6,echo:.5,make:e=>o5(l5(g5(e,1.05,{sec:.55,snap:.9,action:1.1,body:.8,tail:.095}),.94),.9)},cannon:{label:`標準キャノン`,group:`撃つ`,takes:3,echo:.7,make:e=>{let t=U(H(1.7),l5(g5(e,4.6,{sec:1.3,snap:.8,action:0}),.86));return U(t,n5(r5(330,.07,9),.4,e),.42,.045),U(t,n5(r5(1180,.16,7),.6,e),.78,.018),o5(U(t,n5(r5(1240,.12,7),.5,e),.97,.01),.95)}},howitzer:{label:`奪った榴弾砲・巨砲`,group:`撃つ`,takes:2,echo:1,make:e=>{let t=U(H(2.6),l5(g5(e,11,{sec:2.1,snap:.65,action:0}),.9));return U(t,wx(G(Cx(2.4,e),`lp`,95),e=>Math.exp(-e/.5)),0,.35),U(t,n5(r5(190,.12,9),.6,e),.62,.06),o5(t,1)}},missile:{label:`ミサイル発射`,group:`撃つ`,takes:3,echo:.45,make:e=>{let t=H(1.5);return U(t,Ex(.005),0,1),U(t,G(Tx(W(.1,e),.025),`hp`,500),0,.8),U(t,wx(G(y5(e,1.45,1.5),`lp`,e=>9e3*Math.exp(-e/.4)+300),e=>Math.min(1,e/.02)*Math.exp(-e/.36)),.02,1.3),o5(t,.75)}},hit:{label:`弾が装甲に当たる`,group:`当たる`,takes:8,echo:.12,make:e=>{let t=H(.42);return U(t,G(Tx(W(.02,e),.0025),`bp`,2300,.6),0,1.5),U(t,u5(e,{base:135*h5(e,.25),top:5200,tau:.05+e()*.03,sec:.35,n:90}),0,.95),U(t,t5(170,75,.022),0,.8),U(t,d5(e,.3,.05,.7),.012,.28),o5(c5(a5(t,1.5),.95,.5),.65)}},heavyHit:{label:`砲弾が当たる`,group:`当たる`,takes:4,echo:.35,make:e=>{let t=H(1.2);return U(t,Ex(.005),0,1.6),U(t,G(Tx(W(.3,e),.05),`lp`,e=>5200*Math.exp(-e/.05)+380),0,2),U(t,u5(e,{base:58*h5(e,.15),top:4e3,tau:.2,sec:1.1,n:90,rough:.007}),0,1.9),U(t,t5(105,38,.11),0,1.3),U(t,u5(e,{base:105,top:2200,tau:.09,sec:.5,rough:.008}),.075*h5(e,.3),.55),U(t,d5(e,.95,.2,1.4),.05,.5),o5(c5(a5(t,1.4)),.92)}},hurt:{label:`自機が撃たれる（中で聞く）`,group:`当たる`,takes:4,echo:.1,make:e=>{let t=H(1);return U(t,Ex(.007),0,1.5),U(t,u5(e,{base:46*h5(e,.12),top:1500,tau:.22,sec:.95,n:56,rough:.01}),0,1.7),U(t,t5(88,36,.1),0,1.3),U(t,u5(e,{base:90,top:1700,tau:.08,sec:.5,rough:.008}),.1*h5(e,.3),.5),U(t,d5(e,.8,.16,1.2),.05,.4),o5(c5(a5(G(t,`lp`,2600),1.4),.95,.7),.9)}},tear:{label:`装甲が剥がれる`,group:`壊れる`,takes:4,echo:.25,make:e=>{let t=H(1.1);return U(t,v5(e,.42,95*h5(e,.2)),0,1),U(t,u5(e,{base:72*h5(e,.2),top:4200,tau:.13,sec:.7,n:90,rough:.006}),.2*h5(e,.25),.95),U(t,t5(95,42,.07),.2,.8),U(t,d5(e,.75,.22,1.3),.22,.5),o5(c5(a5(t,1.4)),.8)}},breakOff:{label:`部位がもげる`,group:`壊れる`,takes:3,echo:.6,make:e=>{let t=H(2.4);U(t,Ex(.009),0,1.7),U(t,G(Tx(W(.5,e),.1),`lp`,e=>6500*Math.exp(-e/.08)+350),0,1.9),U(t,t5(98,34,.15),0,1.5),U(t,v5(e,.75,62),.03,1.1),U(t,u5(e,{base:40,top:3400,tau:.3,sec:1.6,n:100,rough:.012}),.02,1.4),U(t,wx(G(W(.8,e),`bp`,2600,.7),e=>Math.min(1,e/.05)*Math.exp(-e/.24)),.22,.35);for(let[n,r]of[[.5,.75],[.74,.5],[1.08,.4]])U(t,u5(e,{base:60+e()*50,top:2200,tau:.12,sec:.7,rough:.008}),n*h5(e,.12),r),U(t,t5(80,40,.06),n,r*.7);return U(t,d5(e,1.9,.55,1.8),.15,.6),o5(c5(a5(t,1.35)),1)}},thud:{label:`部品が地面に落ちる`,group:`壊れる`,takes:5,echo:.15,make:e=>{let t=H(1);U(t,t5(82,38,.07),0,1.5),U(t,G(Tx(W(.2,e),.035),`lp`,700),0,1.6),U(t,u5(e,{base:70*h5(e,.3),top:3e3,tau:.08,sec:.5,rough:.006}),0,1.5);let n=.17+e()*.1;return U(t,u5(e,{base:90*h5(e,.3),top:2800,tau:.05,sec:.35,rough:.006}),n,.75),U(t,t5(75,42,.04),n,.6),U(t,d5(e,.8,.16,1.7),.01,.65),o5(c5(t),.75)}},blast:{label:`榴弾の爆発`,group:`爆発`,takes:4,echo:.8,make:e=>o5(_5(e,1,2.2),.95)},explode:{label:`敵の爆発（大）`,group:`爆発`,takes:3,echo:1,make:e=>{let t=U(H(4),_5(e,2.6,3.8));for(let n of[.34,.61,1.05])U(t,_5(e,.35,.9),n*h5(e,.2),.42);return o5(t,1)}},pop:{label:`敵の爆発（小）`,group:`爆発`,takes:4,echo:.6,make:e=>o5(_5(e,.5,1.5),.85)},drone:{label:`ドローン起動`,group:`ドローン`,takes:1,echo:.1,make:e=>{let t=H(4.4);[1046,1318,1568].forEach((e,n)=>U(t,H(.085).map((t,n)=>{let r=n/xx;return Math.tanh(3*Math.sin(r*e*6.283))*Math.min(1,r/.004)*Math.min(1,(.085-r)/.01)}),.05+n*.115,.085));let n=S5(e,3.9,e=>118*(1-Math.exp(-(Math.max(0,e)**1.7)/.34))*(e>1.15?1+.16*Math.exp(-(e-1.15)/.5)*Math.min(1,(e-1.15)/.12):1));return G(n,`lp`,e=>e<1.5?11e3:11e3*Math.exp(-(e-1.5)/.75)+500),U(t,wx(n,e=>e<1.5?1:1/(1+((e-1.5)*1.7)**2)),.48,1),o5(t,.6)}},hover:{label:`ドローンの飛行音（繰り返し）`,group:`ドローン`,takes:1,echo:0,make:e=>o5(s5(G(S5(e,3.4,()=>112),`lp`,5200),.4),.5)},dash:{label:`急加速`,group:`機体`,takes:4,echo:.5,make:e=>{let t=H(1.9);return U(t,u5(e,{base:150,top:3600,tau:.03,sec:.2,n:50}),0,.35),U(t,Ex(.011),.018,2.2),U(t,G(Tx(W(.3,e),.05),`bp`,700,.6),.018,2.4),U(t,t5(96,34,.16),.018,1.5),U(t,wx(f5(G(y5(e,1.8,1.25),`lp`,e=>500+7500*Math.min(1,e/.05)*Math.exp(-e/.3),.8),e=>.0012+.011*Math.min(1,e/.8)**1.4,.7),e=>Math.min(1,e/.022)*(Math.exp(-e/.2)+.32*Math.exp(-e/.55))),.02,2),U(t,wx(f5(G(W(1,e),`bp`,e=>3400*Math.exp(-e/.5)+500,.6),e=>8e-4+.007*e,.7),e=>Math.min(1,e/.03)*Math.exp(-e/.17)),.02,1.1),U(t,u5(e,{base:62,top:1500,tau:.1,sec:.6,rough:.01}),.05,.4),o5(c5(a5(t,1.4),.95,.5),.9)}},ignite:{label:`ブースト点火`,group:`機体`,takes:3,echo:.35,make:e=>{let t=H(1);return U(t,Ex(.008),.01,1.2),U(t,G(Tx(W(.25,e),.045),`bp`,480,.6),.01,2),U(t,t5(84,40,.09),.01,1.1),U(t,wx(G(y5(e,.95,1),`lp`,e=>300+3600*Math.min(1,e/.12)),e=>Math.min(1,e/.09)*Math.exp(-e/.24)),.01,1.1),o5(c5(t,.95,.5),.75)}},liftOff:{label:`浮揚が切れる`,group:`機体`,takes:1,echo:.4,make:e=>{let t=H(1.7);return U(t,wx(p5(e,1.4,e=>45+330*Math.exp(-e/.36)),e=>Math.exp(-e/.5)*Math.min(1,e/.01)),0,.9),U(t,u5(e,{base:80,top:2600,tau:.09,sec:.6}),0,.8),U(t,u5(e,{base:52,top:1600,tau:.16,sec:.9,rough:.01}),.42,.9),U(t,t5(80,32,.14),.42,1.2),o5(c5(a5(t,1.4)),.85)}},liftOn:{label:`浮揚が戻る`,group:`機体`,takes:1,echo:.3,make:e=>{let t=H(1.6);return U(t,wx(p5(e,1.5,e=>60+240*(1-Math.exp(-e/.35))),m5(.35,.15,.35)),0,.9),U(t,wx(G(Cx(1.5,e),`lp`,120),m5(.4,.1,.3)),0,1.2),U(t,d5(e,.9,.3,.8),.25,.18),o5(c5(t),.7)}},jet:{label:`噴射（繰り返し）`,group:`機体`,takes:1,echo:0,make:e=>o5(s5(y5(e,3.2,1),.4),.6)},step:{label:`足音`,group:`機体`,takes:5,echo:.08,make:e=>{let t=H(.45);return U(t,t5(82*h5(e,.1),40,.045),0,1.4),U(t,G(Tx(W(.16,e),.03,.003),`lp`,1100),.004,.9),U(t,u5(e,{base:110*h5(e,.2),top:1800,tau:.035,sec:.25,n:26}),.012,.28),U(t,wx(p5(e,.2,e=>210-e*400,.5),e=>Math.sin(Math.PI*Math.min(1,e/.2))),.12,.06),o5(c5(t,.95,.7),.5)}},slam:{label:`重い着地`,group:`機体`,takes:2,echo:.7,make:e=>{let t=H(2.2);return U(t,Ex(.014),0,1.6),U(t,t5(78,30,.19),0,1.7),U(t,G(Tx(W(1.2,e),.17),`lp`,e=>3600*Math.exp(-e/.09)+260),0,2.2),U(t,u5(e,{base:48,top:1500,tau:.16,sec:.9,n:50,rough:.01}),.004,.8),U(t,d5(e,1.6,.35,2),.05,.5),U(t,i5(2,e,e=>e<.12?0:80*Math.exp(-(e-.12)/.35),()=>G(Tx(W(.04,e),.006+e()*.01),`bp`,500+e()*2200,1.2)),0,.3),o5(c5(a5(t,1.35)),1)}},charge:{label:`巨砲の溜め`,group:`機体`,takes:1,echo:.6,make:e=>{let t=H(1.6);return U(t,wx(p5(e,1.5,e=>48+210*(e/1.3)**2,.5),m5(1.25,.05,.05)),0,1),U(t,wx(G(Cx(1.5,e),`lp`,90),m5(1.25,.05,.06)),0,1.4),U(t,u5(e,{base:60,top:1800,tau:.1,sec:.5}),0,.7),o5(c5(a5(t,1.5)),.9)}},pull:{label:`引力`,group:`術`,takes:2,echo:.8,make:e=>{let t=H(1.8);return U(t,wx(f5(G(W(1,e),`bp`,e=>180+1500*e*e,.8),e=>.012-.0105*Math.min(1,e),.8),m5(.8,0,.03)),0,1.5),U(t,wx(G(Cx(1,e),`lp`,100),m5(.8,0,.05)),0,1.6),U(t,d5(e,.9,.6,1),0,.25),U(t,t5(120,30,.2),.8,2),U(t,Ex(.012),.8,1.4),o5(c5(a5(t,1.4)),.85)}},lift:{label:`衝天`,group:`術`,takes:2,echo:.8,make:e=>{let t=H(1.8);return U(t,Ex(.014),0,2),U(t,t5(52,130,.2),0,1.8),U(t,G(Tx(W(.6,e),.1),`lp`,e=>900+3e3*Math.min(1,e/.12)),0,1.6),U(t,d5(e,1.6,.4,1.8),.01,.9),U(t,wx(G(W(1.2,e),`bp`,e=>300+1700*Math.min(1,e/.5),.7),m5(.1,0,.3)),.02,.9),o5(c5(a5(t,1.4)),.95)}},press:{label:`重圧`,group:`術`,takes:2,echo:.9,make:e=>{let t=H(2);return U(t,t5(90,24,.32),.03,2),U(t,Ex(.02),.03,1.8),U(t,wx(G(Cx(1.8,e),`lp`,110),m5(.03,.2,.4)),0,1.6),U(t,v5(e,.7,58),.06,.6),U(t,d5(e,1.6,.4,2.2),.05,.7),o5(c5(a5(t,1.4)),.95)}},swing:{label:`剣・斧を振る`,group:`撃つ`,takes:4,echo:.2,make:e=>{let t=H(.7);return U(t,wx(G(W(.6,e),`bp`,e=>260+1500*Math.exp(-(((e-.13)/.07)**2)),.9),e=>Math.exp(-(((e-.13)/.075)**2))),0,2),U(t,wx(G(Cx(.6,e),`lp`,320),e=>Math.exp(-(((e-.13)/.09)**2))),0,1),o5(c5(t),.6)}},slash:{label:`縮地・斬撃`,group:`術`,takes:3,echo:.3,make:e=>{let t=H(1);return U(t,wx(f5(G(W(.5,e),`bp`,e=>500+3800*Math.exp(-(((e-.09)/.07)**2)),.9),e=>5e-4+.006*e,.7),e=>Math.exp(-(((e-.09)/.06)**2))),0,2),U(t,wx(u5(e,{base:190,top:6500,tau:.13,sec:.6,n:110,rough:.012}),e=>Math.min(1,e/.004)),.1,.9),U(t,G(Tx(W(.25,e),.06),`bp`,3100,.7),.1,.8),U(t,t5(120,50,.05),.1,.9),o5(c5(t),.8)}},burst:{label:`溜めが弾ける`,group:`術`,takes:3,echo:1,make:e=>{let t=U(H(2.8),_5(e,1.5,2.4));return U(t,u5(e,{base:42,top:3e3,tau:.26,sec:1.4,n:90,rough:.01}),0,.8),U(t,v5(e,.5,70),.02,.5),U(t,d5(e,2.2,.6,2),.05,.6),o5(a5(t,1.3),1)}},pick:{label:`素材を拾う`,group:`操作`,takes:6,echo:0,make:e=>{let t=H(.045);return U(t,G(Tx(W(.03,e),.0035),`bp`,3e3*h5(e,.2),.9),0,1.4),U(t,u5(e,{base:900*h5(e,.2),top:6e3,tau:.006,sec:.04,n:20,rough:.001}),0,.5),o5(t,.5)}},pickPart:{label:`部品・武器を拾う`,group:`操作`,takes:3,echo:.05,make:e=>{let t=H(.34);return U(t,u5(e,{base:150,top:3800,tau:.035,sec:.25,n:50,rough:.003}),.05,1.1),U(t,t5(130,62,.035),.05,.9),U(t,u5(e,{base:240,top:5200,tau:.02,sec:.16,n:40,rough:.002}),.135*h5(e,.1),.7),U(t,G(Tx(W(.03,e),.004),`bp`,2400,.8),0,1.2),U(t,u5(e,{base:420,top:5500,tau:.016,sec:.1,n:36,rough:.0015}),.034,.9),U(t,t5(190,120,.014),.034,.5),o5(t,.6)}},jackpot:{label:`ICチップが出た`,group:`操作`,takes:1,echo:.55,make:e=>{let t=H(2.2),n=0;U(t,H(.1).map((e,t)=>{let r=t/xx;return n+=Math.PI*2*(1250+2900*(r/.1)**1.7)/xx,(Math.sin(n)+.35*Math.sin(n*2))*Math.min(1,r/.006)*Math.min(1,(.1-r)/.012)}),0,.55);let r=(e,n,r,i)=>{let a=n*6;U(t,H(a).map((t,r)=>{let i=r/xx,a=Math.PI*2*e*i;return(Math.sin(a)+.7*Math.sin(a*1.0028)+.32*Math.sin(a*2.004)*Math.exp(-i/(n*.4))+.2*Math.sin(a*2.76)*Math.exp(-i/.05))*Math.exp(-i/n)*Math.min(1,i/.0015)}),r,i)};r(2637,.34,.095,.5),r(3951,.3,.098,.42),r(5274,.2,.15,.22);for(let t=0;t<9;t++)r([3951,4699,5274,6272,7902][Math.floor(e()*5)],.05+e()*.05,.2+t*.062+e()*.03,.1*Math.exp(-t/6));return U(t,t5(120,60,.05),.095,.35),o5(t,.8)}},glint:{label:`部品が出た`,group:`操作`,takes:2,echo:.3,make:e=>{let t=H(.7);for(let[n,r,i]of[[1568,.09,.6],[2349,.07,.45],[4186*h5(e,.01),.04,.25]])U(t,H(r*6).map((e,t)=>Math.sin(t/xx*n*6.2832)*Math.exp(-t/xx/r)*Math.min(1,t/60)),0,i);return U(t,u5(e,{base:320,top:5e3,tau:.03,sec:.25,n:36,rough:.002}),0,.4),o5(t,.55)}},latch:{label:`装備を付け替える`,group:`操作`,takes:4,echo:0,make:e=>{let t=H(.3);U(t,G(Tx(W(.04,e),.005),`bp`,1900,.8),0,1),U(t,u5(e,{base:330,top:5e3,tau:.014,sec:.12,n:40,rough:.002}),0,.7);let n=.078*h5(e,.12);return U(t,G(Tx(W(.03,e),.003),`bp`,3300,.8),n,1.1),U(t,u5(e,{base:260,top:6500,tau:.024,sec:.2,n:50,rough:.0012}),n,1),U(t,t5(165,90,.02),n,.7),o5(t,.7)}}},w5=Object.keys(C5),T5="(function(){function e(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}let t=44100,n=e=>new Float32Array(Math.max(1,Math.round(e*t))),r=Math.PI*2,i=(e,n,r=0,i=1)=>{let a=Math.max(0,Math.round(r*t)),o=Math.min(n.length,e.length-a);for(let t=0;t<o;t++)e[a+t]+=n[t]*i;return e},a=(e,t)=>n(e).map(()=>t()*2-1),o=(e,t)=>{let r=0;return n(e).map(()=>r=r*.996+(t()*2-1)*.09)},s=(e,n)=>{for(let r=0;r<e.length;r++)e[r]*=n(r/t);return e},c=(e,t,n=4e-4)=>s(e,e=>Math.min(1,e/n)*Math.exp(-e/t));function l(e,n,r,i=.707){let a=0,o=0;for(let s=0;s<e.length;s++){let c=typeof r==`number`?r:r(s/t),l=Math.tan(Math.PI*Math.min(c,t*.45)/t),u=1/i,d=1/(1+l*(l+u)),f=e[s]-o,p=d*a+l*d*f,m=o+l*d*a+l*l*d*f;a=2*p-a,o=2*m-o,e[s]=n===`lp`?m:n===`bp`?p*u:e[s]-u*p-m}return e}let u=(e,r=e*7)=>n(r).map((n,r)=>{let i=r/t/e;return(1-i)*Math.exp(-1.1*i)*(i<6?1:Math.exp(-(i-6)*3))}),d=e=>n(e).map((e,t,n)=>1-2*t/n.length),f=(e,i,a,o=a*5)=>{let s=0;return n(o).map((n,c)=>{let l=c/t;return s+=r*(i+(e-i)*Math.exp(-l/(a*.35)))/t,Math.sin(s)*Math.exp(-l/a)*Math.min(1,l/.002)*Math.min(1,(o-l)/(o*.25))})};function p(e,i,a,o=.06){let s=n(i);for(let[n,i,c]of e){let e=r*n*(1+(a()*2-1)*o)/t,l=e*(1.0015+a()*.004),u=a()*1.2,d=Math.exp(-1/(i*t)),f=c;for(let t=0;t<s.length&&f>1e-4;t++)s[t]+=(Math.sin(e*t+u)+.6*Math.sin(l*t))*f*Math.min(1,t/8),f*=d}return s}let m=(e,t,n=9)=>[1,1.59,2.14,2.3,2.92,3.5,4.06,4.6,5.42,6.21,7.3,8.7].slice(0,n).map((n,r)=>[e*n,t/(1+r*.42),.8/(1+r*.35)]);function h(e,t,r,a,o=()=>1){let s=n(e),c=0;for(;c<e;){let n=r(c);(c+=n>0?-Math.log(1-t())/n:.02)<e&&n>0&&i(s,a(c),c,o(c)*(.3+t()**2))}return s}let g=(e,t)=>e.map(e=>Math.tanh(e*t));function _(e,t){let n=0;for(let t of e)n=Math.max(n,Math.abs(t));let r=t/(n||1),i=Math.min(400,e.length>>2);for(let t=0;t<e.length;t++)e[t]*=r*Math.min(1,(e.length-1-t)/i);return e}function v(e,n){let r=Math.round(n*t),i=e.slice(0,e.length-r);for(let t=0;t<r;t++){let n=t/r;i[t]=e[t]*Math.sqrt(n)+e[e.length-r+t]*Math.sqrt(1-n)}return i}function y(e,t=.95,n=.4){let r=l(e.slice(),`lp`,125),i=l(r.map(e=>Math.tanh(e*3.2)+.35*Math.abs(e)),`bp`,260,.5);return e.map((e,a)=>e-r[a]*(1-t)+i[a]*n)}function b(e,t){return new Float32Array(Math.floor((e.length-1)/t)).map((n,r)=>{let i=r*t,a=Math.floor(i);return e[a]+(e[a+1]-e[a])*(i-a)})}function x(e,o){let{base:s,top:u,tau:d,sec:f,n:p=70,rough:m=.005}=o,h=n(Math.min(f,.07));for(let t=0;t<7;t++)i(h,c(a(m*5,e),m*(.5+e()),2e-4),t?e()**2*.045:0,t?.15+e()*.5:1);let g=n(f);for(let n=0;n<p;n++){let i=s*(u/s)**((n+e())/p)**.75,a=d*(s/i)**.5*(.6+e()*.7),o=Math.exp(-1/(a*t)),c=2*o*Math.cos(r*i/t),l=-o*o,f=(.6+e()*.6)*(e()<.5?-1:1)*Math.min(1,i/(s*2.2))**.8*i/t,m=0,_=0,v=Math.min(g.length,Math.round((a*8+.07)*t));for(let e=0;e<v;e++){let t=c*m+l*_+(e<h.length?h[e]:0)*f;g[e]+=t,_=m,m=t}}return i(_(g,1),l(h,`lp`,u),0,.45)}function S(e,n,r,o){return _(h(n,e,e=>150*Math.exp(-e/r)+3,()=>{let n=e()**2.2,r=(1700-1350*n)/o**.4,s=l(c(a(.03+.09*n,e),.004+.02*n,8e-4),`bp`,r*(.7+e()*.6),.9);return i(s,f(r*.4,r*.22,.008+.018*n,s.length/t),0,.5*n)},e=>Math.exp(-e/(r*1.8))),1)}function C(e,n,r){return e.map((i,a)=>{let o=a-n(a/t)*t;if(o<1)return i;let s=Math.floor(o);return i+r*(e[s]+(e[s+1]-e[s])*(o-s))})}function w(e,o,s,c=.8){let u=n(o),d=l(a(o,e),`lp`,7);for(let[n,i]of[[1,1],[1.503,.5],[2.01,.55],[3.02,.3],[4.47,.2],[7.1,.1]]){let c=e()*6,f=1+(e()-.5)*.01,p=l(a(o,e),`lp`,60);for(let e=0;e<u.length;e++)c+=r*s(e/t)*n*f*(1+.5*d[e])/t,u[e]+=Math.sin(c+5*p[e])*i*(.7+6*p[e])}let f=l(a(o,e),`bp`,e=>200+s(e)*3.2,.9);return i(_(u,.6),f,0,c)}let T=(e,t,n)=>r=>r<e?(r/e)**2:r<e+t?1:Math.exp(-(r-e-t)/n),E=(e,t)=>1+(e()*2-1)*t;function D(e,t,r){let h=n(r.sec),v=t**.7;i(h,l(d(3e-4*v),`hp`,900),0,1.5*r.snap);let b=u(.0022*v*E(e,.12));i(h,b,.0012,1.7),i(h,l(b.slice(),`lp`,2400/v),.0012+.006*v,-.75),i(h,l(c(a(.05*v,e),.011*v),`hp`,1700/v**.5),.001,2*r.snap),i(h,l(c(a(.2*v,e),.026*v**.7),`bp`,1050/v**.4,.6),.001,2.6),i(h,l(c(a(.4*v,e),.05*v,.001),`lp`,e=>5200/v*Math.exp(-e/(.045*v))+240),.001,2.2),i(h,f(150/v,52/v**.6,.06*v),.001,.95),r.body&&(i(h,u(.0085*v),.001,1.5*r.body),i(h,f(118,41,.052),.001,2.3*r.body),i(h,l(c(a(.4,e),.05),`lp`,e=>2600*Math.exp(-e/.03)+170,.8),.001,3.2*r.body),i(h,l(c(o(.4,e),.07),`lp`,110),.001,1.6*r.body),i(h,l(c(a(.3,e),.034),`bp`,210,.7),.001,5.5*r.body));let x=g(_(y(g(h,1.25),.95,.45),1),r.body?1.6:1);if(r.body){let t=n(r.sec);i(t,l(d(55e-5),`hp`,500),0,1.6),i(t,l(c(a(.03,e),.0032,1e-4),`hp`,1500),2e-4,1.9),i(t,l(c(a(.08,e),.0085,2e-4),`bp`,1500*E(e,.1),.5),4e-4,3.4),i(t,l(c(a(.14,e),.021,4e-4),`bp`,720*E(e,.1),.6),6e-4,2.4);let o=s(l(a(r.sec,e),`bp`,e=>1150*Math.exp(-e/.13)+330,.75),e=>Math.min(1,e/.012)*Math.exp(-e/(r.tail??.12)));i(t,_(o,1),.004,1.5);let u=n(r.sec);i(u,x,.0028,.5),i(u,g(_(t,1),1.5),0,.9),x=g(u,1.1)}if(r.action>0)for(let[t,n,o]of[[.026,1450,.5],[.052,1050,.75]])i(x,p(m(n*E(e,.08),.018,8),.12,e,.1),t*E(e,.12),.055*o*r.action),i(x,l(c(a(.02,e),.004),`bp`,3200,1.2),t,.35*o*r.action);return x}function O(e,r,d){let p=n(d),m=r**.6;i(p,u(.012*m),0,2.4),i(p,l(u(.012*m),`lp`,700),.021*m,-1),i(p,l(c(a(.09,e),.02*m),`hp`,700),0,1.3);let v=l(a(d,e),`lp`,e=>6500*Math.exp(-e/(.11*m))+900*Math.exp(-e/(.5*m))+90,.8),b=l(a(d,e),`lp`,16);i(p,s(v,e=>(Math.exp(-e/(.13*m))+.2*Math.exp(-e/(.5*m)))*(1+7*b[Math.min(b.length-1,Math.round(e*t))])),.002,3),i(p,f(88/m,34/m**.5,.2*m,d),.002,1.5),i(p,s(l(o(d,e),`lp`,130),e=>Math.min(1,e/.06)*Math.exp(-e/(.42*m))),0,.85),i(p,l(c(a(.6*m,e),.07*m),`bp`,900,.6),.001,2.4);let S=y(g(p,1.3),.95,.4),C=h(d,e,e=>e<.2?0:34*r*Math.exp(-(e-.2)/(.55*m)),()=>e()<.5?l(c(a(.05,e),.008+e()*.012),`bp`,700+e()*2600,1.4):_(x(e,{base:150+e()*260,top:3200,tau:.03+e()*.04,sec:.22,n:16}),.6),e=>Math.exp(-e/(1.1*m)));return i(S,C,0,.3)}function k(e,r,o){let s=n(r+.15),c=0;for(;c<r;){let t=(.35+e()*.65)*(1-c/r*.6);i(s,x(e,{base:o*(.8+e()*.9),top:4600,tau:.028+e()*.035,sec:.2,n:36,rough:.003+e()*.006}),c,t),c+=.012+e()**2*.075}let u=0,d=l(a(r,e),`lp`,22),f=n(r).map((e,n)=>((u+=o*1.5*(1+5*d[n])/t)%1*2-1)*Math.sin(Math.PI*n/(r*t)));for(let[e,t]of[[260,.5],[610,.4],[1150,.25]])i(s,l(f.slice(),`bp`,e,2.2),0,t);return _(g(s,1.5),1)}function A(e,t,r){let s=n(t),c=(n,r,i,o)=>{let c=l(a(t,e),`lp`,r),u=0;for(let e of c)u=Math.max(u,Math.abs(e));for(let e=0;e<s.length;e++)s[e]+=n[e]*o*Math.max(0,1+i*c[e]/u)};c(l(o(t,e),`lp`,95),6,.8,1.5),c(l(a(t,e),`bp`,170*r,.7),11,1,3.4),c(l(a(t,e),`bp`,480*r,.6),19,1,1.7),c(l(a(t,e),`bp`,1900*r,.5),31,.9,.42),i(s,h(t,e,()=>95,()=>l(u(4e-4+e()*.0011),`lp`,3800)),0,1.1);let d=.6+e()*.5,f=C(s,e=>.0042+.0018*Math.sin(e*d*6.28),.45);return l(g(_(f,1),1.9),`hp`,28)}let j=(/* @__PURE__ */ new Float32Array(8192)).map((e,t,n)=>{let r=t/n.length*Math.PI*2,i=.34*Math.sin(r*7)+.22*Math.sin(r*14+1)+.1*Math.sin(r*21);for(let e=1;e<=11;e++)i+=Math.sin(r*2*e+e*e)/e**.85;return i}),M=j.length/(Math.PI*2);function N(e,r,i){let o=n(r),s=l(a(r,e),`bp`,e=>500+i(e)*21,.7);for(let n=0;n<4;n++){let r=1+(n-1.5)*.017+(e()-.5)*.01,a=n*.045,c=3+e()*4,l=e()*6;for(let e=0;e<o.length;e++){let u=e/t,d=i(Math.max(0,u-a))*r*(1+.006*Math.sin(u*c*6.28));l+=Math.PI*2*d/t;let f=j[(l*M|0)&j.length-1],p=Math.min(1,d/95)**1.6;o[e]+=f*p*.16,n===0&&(o[e]+=s[e]*p*1.1)}}return o}let P={rifle:{label:`機関砲（標準ライフル）`,group:`撃つ`,takes:6,echo:.75,make:e=>_(b(D(e,1.7,{sec:.8,snap:.8,action:.8,body:1,tail:.15}),.92),.95)},smg:{label:`軽機関銃`,group:`撃つ`,takes:6,echo:.5,make:e=>_(b(D(e,1.05,{sec:.55,snap:.9,action:1.1,body:.8,tail:.095}),.94),.9)},cannon:{label:`標準キャノン`,group:`撃つ`,takes:3,echo:.7,make:e=>{let t=i(n(1.7),b(D(e,4.6,{sec:1.3,snap:.8,action:0}),.86));return i(t,p(m(330,.07,9),.4,e),.42,.045),i(t,p(m(1180,.16,7),.6,e),.78,.018),_(i(t,p(m(1240,.12,7),.5,e),.97,.01),.95)}},howitzer:{label:`奪った榴弾砲・巨砲`,group:`撃つ`,takes:2,echo:1,make:e=>{let t=i(n(2.6),b(D(e,11,{sec:2.1,snap:.65,action:0}),.9));return i(t,s(l(o(2.4,e),`lp`,95),e=>Math.exp(-e/.5)),0,.35),i(t,p(m(190,.12,9),.6,e),.62,.06),_(t,1)}},missile:{label:`ミサイル発射`,group:`撃つ`,takes:3,echo:.45,make:e=>{let t=n(1.5);i(t,u(.005),0,1),i(t,l(c(a(.1,e),.025),`hp`,500),0,.8);let r=l(A(e,1.45,1.5),`lp`,e=>9e3*Math.exp(-e/.4)+300);return i(t,s(r,e=>Math.min(1,e/.02)*Math.exp(-e/.36)),.02,1.3),_(t,.75)}},hit:{label:`弾が装甲に当たる`,group:`当たる`,takes:8,echo:.12,make:e=>{let t=n(.42);return i(t,l(c(a(.02,e),.0025),`bp`,2300,.6),0,1.5),i(t,x(e,{base:135*E(e,.25),top:5200,tau:.05+e()*.03,sec:.35,n:90}),0,.95),i(t,f(170,75,.022),0,.8),i(t,S(e,.3,.05,.7),.012,.28),_(y(g(t,1.5),.95,.5),.65)}},heavyHit:{label:`砲弾が当たる`,group:`当たる`,takes:4,echo:.35,make:e=>{let t=n(1.2);return i(t,u(.005),0,1.6),i(t,l(c(a(.3,e),.05),`lp`,e=>5200*Math.exp(-e/.05)+380),0,2),i(t,x(e,{base:58*E(e,.15),top:4e3,tau:.2,sec:1.1,n:90,rough:.007}),0,1.9),i(t,f(105,38,.11),0,1.3),i(t,x(e,{base:105,top:2200,tau:.09,sec:.5,rough:.008}),.075*E(e,.3),.55),i(t,S(e,.95,.2,1.4),.05,.5),_(y(g(t,1.4)),.92)}},hurt:{label:`自機が撃たれる（中で聞く）`,group:`当たる`,takes:4,echo:.1,make:e=>{let t=n(1);return i(t,u(.007),0,1.5),i(t,x(e,{base:46*E(e,.12),top:1500,tau:.22,sec:.95,n:56,rough:.01}),0,1.7),i(t,f(88,36,.1),0,1.3),i(t,x(e,{base:90,top:1700,tau:.08,sec:.5,rough:.008}),.1*E(e,.3),.5),i(t,S(e,.8,.16,1.2),.05,.4),_(y(g(l(t,`lp`,2600),1.4),.95,.7),.9)}},tear:{label:`装甲が剥がれる`,group:`壊れる`,takes:4,echo:.25,make:e=>{let t=n(1.1);return i(t,k(e,.42,95*E(e,.2)),0,1),i(t,x(e,{base:72*E(e,.2),top:4200,tau:.13,sec:.7,n:90,rough:.006}),.2*E(e,.25),.95),i(t,f(95,42,.07),.2,.8),i(t,S(e,.75,.22,1.3),.22,.5),_(y(g(t,1.4)),.8)}},breakOff:{label:`部位がもげる`,group:`壊れる`,takes:3,echo:.6,make:e=>{let t=n(2.4);i(t,u(.009),0,1.7),i(t,l(c(a(.5,e),.1),`lp`,e=>6500*Math.exp(-e/.08)+350),0,1.9),i(t,f(98,34,.15),0,1.5),i(t,k(e,.75,62),.03,1.1),i(t,x(e,{base:40,top:3400,tau:.3,sec:1.6,n:100,rough:.012}),.02,1.4),i(t,s(l(a(.8,e),`bp`,2600,.7),e=>Math.min(1,e/.05)*Math.exp(-e/.24)),.22,.35);for(let[n,r]of[[.5,.75],[.74,.5],[1.08,.4]])i(t,x(e,{base:60+e()*50,top:2200,tau:.12,sec:.7,rough:.008}),n*E(e,.12),r),i(t,f(80,40,.06),n,r*.7);return i(t,S(e,1.9,.55,1.8),.15,.6),_(y(g(t,1.35)),1)}},thud:{label:`部品が地面に落ちる`,group:`壊れる`,takes:5,echo:.15,make:e=>{let t=n(1);i(t,f(82,38,.07),0,1.5),i(t,l(c(a(.2,e),.035),`lp`,700),0,1.6),i(t,x(e,{base:70*E(e,.3),top:3e3,tau:.08,sec:.5,rough:.006}),0,1.5);let r=.17+e()*.1;return i(t,x(e,{base:90*E(e,.3),top:2800,tau:.05,sec:.35,rough:.006}),r,.75),i(t,f(75,42,.04),r,.6),i(t,S(e,.8,.16,1.7),.01,.65),_(y(t),.75)}},blast:{label:`榴弾の爆発`,group:`爆発`,takes:4,echo:.8,make:e=>_(O(e,1,2.2),.95)},explode:{label:`敵の爆発（大）`,group:`爆発`,takes:3,echo:1,make:e=>{let t=i(n(4),O(e,2.6,3.8));for(let n of[.34,.61,1.05])i(t,O(e,.35,.9),n*E(e,.2),.42);return _(t,1)}},pop:{label:`敵の爆発（小）`,group:`爆発`,takes:4,echo:.6,make:e=>_(O(e,.5,1.5),.85)},drone:{label:`ドローン起動`,group:`ドローン`,takes:1,echo:.1,make:e=>{let r=n(4.4);[1046,1318,1568].forEach((e,a)=>i(r,n(.085).map((n,r)=>{let i=r/t;return Math.tanh(3*Math.sin(i*e*6.283))*Math.min(1,i/.004)*Math.min(1,(.085-i)/.01)}),.05+a*.115,.085));let a=N(e,3.9,e=>118*(1-Math.exp(-(Math.max(0,e)**1.7)/.34))*(e>1.15?1+.16*Math.exp(-(e-1.15)/.5)*Math.min(1,(e-1.15)/.12):1));return l(a,`lp`,e=>e<1.5?11e3:11e3*Math.exp(-(e-1.5)/.75)+500),i(r,s(a,e=>e<1.5?1:1/(1+((e-1.5)*1.7)**2)),.48,1),_(r,.6)}},hover:{label:`ドローンの飛行音（繰り返し）`,group:`ドローン`,takes:1,echo:0,make:e=>_(v(l(N(e,3.4,()=>112),`lp`,5200),.4),.5)},dash:{label:`急加速`,group:`機体`,takes:4,echo:.5,make:e=>{let t=n(1.9);i(t,x(e,{base:150,top:3600,tau:.03,sec:.2,n:50}),0,.35),i(t,u(.011),.018,2.2),i(t,l(c(a(.3,e),.05),`bp`,700,.6),.018,2.4),i(t,f(96,34,.16),.018,1.5);let r=C(l(A(e,1.8,1.25),`lp`,e=>500+7500*Math.min(1,e/.05)*Math.exp(-e/.3),.8),e=>.0012+.011*Math.min(1,e/.8)**1.4,.7);return i(t,s(r,e=>Math.min(1,e/.022)*(Math.exp(-e/.2)+.32*Math.exp(-e/.55))),.02,2),i(t,s(C(l(a(1,e),`bp`,e=>3400*Math.exp(-e/.5)+500,.6),e=>8e-4+.007*e,.7),e=>Math.min(1,e/.03)*Math.exp(-e/.17)),.02,1.1),i(t,x(e,{base:62,top:1500,tau:.1,sec:.6,rough:.01}),.05,.4),_(y(g(t,1.4),.95,.5),.9)}},ignite:{label:`ブースト点火`,group:`機体`,takes:3,echo:.35,make:e=>{let t=n(1);return i(t,u(.008),.01,1.2),i(t,l(c(a(.25,e),.045),`bp`,480,.6),.01,2),i(t,f(84,40,.09),.01,1.1),i(t,s(l(A(e,.95,1),`lp`,e=>300+3600*Math.min(1,e/.12)),e=>Math.min(1,e/.09)*Math.exp(-e/.24)),.01,1.1),_(y(t,.95,.5),.75)}},liftOff:{label:`浮揚が切れる`,group:`機体`,takes:1,echo:.4,make:e=>{let t=n(1.7);return i(t,s(w(e,1.4,e=>45+330*Math.exp(-e/.36)),e=>Math.exp(-e/.5)*Math.min(1,e/.01)),0,.9),i(t,x(e,{base:80,top:2600,tau:.09,sec:.6}),0,.8),i(t,x(e,{base:52,top:1600,tau:.16,sec:.9,rough:.01}),.42,.9),i(t,f(80,32,.14),.42,1.2),_(y(g(t,1.4)),.85)}},liftOn:{label:`浮揚が戻る`,group:`機体`,takes:1,echo:.3,make:e=>{let t=n(1.6);return i(t,s(w(e,1.5,e=>60+240*(1-Math.exp(-e/.35))),T(.35,.15,.35)),0,.9),i(t,s(l(o(1.5,e),`lp`,120),T(.4,.1,.3)),0,1.2),i(t,S(e,.9,.3,.8),.25,.18),_(y(t),.7)}},jet:{label:`噴射（繰り返し）`,group:`機体`,takes:1,echo:0,make:e=>_(v(A(e,3.2,1),.4),.6)},step:{label:`足音`,group:`機体`,takes:5,echo:.08,make:e=>{let t=n(.45);return i(t,f(82*E(e,.1),40,.045),0,1.4),i(t,l(c(a(.16,e),.03,.003),`lp`,1100),.004,.9),i(t,x(e,{base:110*E(e,.2),top:1800,tau:.035,sec:.25,n:26}),.012,.28),i(t,s(w(e,.2,e=>210-e*400,.5),e=>Math.sin(Math.PI*Math.min(1,e/.2))),.12,.06),_(y(t,.95,.7),.5)}},slam:{label:`重い着地`,group:`機体`,takes:2,echo:.7,make:e=>{let t=n(2.2);return i(t,u(.014),0,1.6),i(t,f(78,30,.19),0,1.7),i(t,l(c(a(1.2,e),.17),`lp`,e=>3600*Math.exp(-e/.09)+260),0,2.2),i(t,x(e,{base:48,top:1500,tau:.16,sec:.9,n:50,rough:.01}),.004,.8),i(t,S(e,1.6,.35,2),.05,.5),i(t,h(2,e,e=>e<.12?0:80*Math.exp(-(e-.12)/.35),()=>l(c(a(.04,e),.006+e()*.01),`bp`,500+e()*2200,1.2)),0,.3),_(y(g(t,1.35)),1)}},charge:{label:`巨砲の溜め`,group:`機体`,takes:1,echo:.6,make:e=>{let t=n(1.6);return i(t,s(w(e,1.5,e=>48+210*(e/1.3)**2,.5),T(1.25,.05,.05)),0,1),i(t,s(l(o(1.5,e),`lp`,90),T(1.25,.05,.06)),0,1.4),i(t,x(e,{base:60,top:1800,tau:.1,sec:.5}),0,.7),_(y(g(t,1.5)),.9)}},pull:{label:`引力`,group:`術`,takes:2,echo:.8,make:e=>{let t=n(1.8);return i(t,s(C(l(a(1,e),`bp`,e=>180+1500*e*e,.8),e=>.012-.0105*Math.min(1,e),.8),T(.8,0,.03)),0,1.5),i(t,s(l(o(1,e),`lp`,100),T(.8,0,.05)),0,1.6),i(t,S(e,.9,.6,1),0,.25),i(t,f(120,30,.2),.8,2),i(t,u(.012),.8,1.4),_(y(g(t,1.4)),.85)}},lift:{label:`衝天`,group:`術`,takes:2,echo:.8,make:e=>{let t=n(1.8);return i(t,u(.014),0,2),i(t,f(52,130,.2),0,1.8),i(t,l(c(a(.6,e),.1),`lp`,e=>900+3e3*Math.min(1,e/.12)),0,1.6),i(t,S(e,1.6,.4,1.8),.01,.9),i(t,s(l(a(1.2,e),`bp`,e=>300+1700*Math.min(1,e/.5),.7),T(.1,0,.3)),.02,.9),_(y(g(t,1.4)),.95)}},press:{label:`重圧`,group:`術`,takes:2,echo:.9,make:e=>{let t=n(2);return i(t,f(90,24,.32),.03,2),i(t,u(.02),.03,1.8),i(t,s(l(o(1.8,e),`lp`,110),T(.03,.2,.4)),0,1.6),i(t,k(e,.7,58),.06,.6),i(t,S(e,1.6,.4,2.2),.05,.7),_(y(g(t,1.4)),.95)}},swing:{label:`剣・斧を振る`,group:`撃つ`,takes:4,echo:.2,make:e=>{let t=n(.7);return i(t,s(l(a(.6,e),`bp`,e=>260+1500*Math.exp(-(((e-.13)/.07)**2)),.9),e=>Math.exp(-(((e-.13)/.075)**2))),0,2),i(t,s(l(o(.6,e),`lp`,320),e=>Math.exp(-(((e-.13)/.09)**2))),0,1),_(y(t),.6)}},slash:{label:`縮地・斬撃`,group:`術`,takes:3,echo:.3,make:e=>{let t=n(1);return i(t,s(C(l(a(.5,e),`bp`,e=>500+3800*Math.exp(-(((e-.09)/.07)**2)),.9),e=>5e-4+.006*e,.7),e=>Math.exp(-(((e-.09)/.06)**2))),0,2),i(t,s(x(e,{base:190,top:6500,tau:.13,sec:.6,n:110,rough:.012}),e=>Math.min(1,e/.004)),.1,.9),i(t,l(c(a(.25,e),.06),`bp`,3100,.7),.1,.8),i(t,f(120,50,.05),.1,.9),_(y(t),.8)}},burst:{label:`溜めが弾ける`,group:`術`,takes:3,echo:1,make:e=>{let t=i(n(2.8),O(e,1.5,2.4));return i(t,x(e,{base:42,top:3e3,tau:.26,sec:1.4,n:90,rough:.01}),0,.8),i(t,k(e,.5,70),.02,.5),i(t,S(e,2.2,.6,2),.05,.6),_(g(t,1.3),1)}},pick:{label:`素材を拾う`,group:`操作`,takes:6,echo:0,make:e=>{let t=n(.045);return i(t,l(c(a(.03,e),.0035),`bp`,3e3*E(e,.2),.9),0,1.4),i(t,x(e,{base:900*E(e,.2),top:6e3,tau:.006,sec:.04,n:20,rough:.001}),0,.5),_(t,.5)}},pickPart:{label:`部品・武器を拾う`,group:`操作`,takes:3,echo:.05,make:e=>{let t=n(.34);return i(t,x(e,{base:150,top:3800,tau:.035,sec:.25,n:50,rough:.003}),.05,1.1),i(t,f(130,62,.035),.05,.9),i(t,x(e,{base:240,top:5200,tau:.02,sec:.16,n:40,rough:.002}),.135*E(e,.1),.7),i(t,l(c(a(.03,e),.004),`bp`,2400,.8),0,1.2),i(t,x(e,{base:420,top:5500,tau:.016,sec:.1,n:36,rough:.0015}),.034,.9),i(t,f(190,120,.014),.034,.5),_(t,.6)}},jackpot:{label:`ICチップが出た`,group:`操作`,takes:1,echo:.55,make:e=>{let r=n(2.2),a=0;i(r,n(.1).map((e,n)=>{let r=n/t;return a+=Math.PI*2*(1250+2900*(r/.1)**1.7)/t,(Math.sin(a)+.35*Math.sin(a*2))*Math.min(1,r/.006)*Math.min(1,(.1-r)/.012)}),0,.55);let o=(e,a,o,s)=>{let c=a*6;i(r,n(c).map((n,r)=>{let i=r/t,o=Math.PI*2*e*i;return(Math.sin(o)+.7*Math.sin(o*1.0028)+.32*Math.sin(o*2.004)*Math.exp(-i/(a*.4))+.2*Math.sin(o*2.76)*Math.exp(-i/.05))*Math.exp(-i/a)*Math.min(1,i/.0015)}),o,s)};o(2637,.34,.095,.5),o(3951,.3,.098,.42),o(5274,.2,.15,.22);for(let t=0;t<9;t++)o([3951,4699,5274,6272,7902][Math.floor(e()*5)],.05+e()*.05,.2+t*.062+e()*.03,.1*Math.exp(-t/6));return i(r,f(120,60,.05),.095,.35),_(r,.8)}},glint:{label:`部品が出た`,group:`操作`,takes:2,echo:.3,make:e=>{let r=n(.7);for(let[a,o,s]of[[1568,.09,.6],[2349,.07,.45],[4186*E(e,.01),.04,.25]])i(r,n(o*6).map((e,n)=>Math.sin(n/t*a*6.2832)*Math.exp(-n/t/o)*Math.min(1,n/60)),0,s);return i(r,x(e,{base:320,top:5e3,tau:.03,sec:.25,n:36,rough:.002}),0,.4),_(r,.55)}},latch:{label:`装備を付け替える`,group:`操作`,takes:4,echo:0,make:e=>{let t=n(.3);i(t,l(c(a(.04,e),.005),`bp`,1900,.8),0,1),i(t,x(e,{base:330,top:5e3,tau:.014,sec:.12,n:40,rough:.002}),0,.7);let r=.078*E(e,.12);return i(t,l(c(a(.03,e),.003),`bp`,3300,.8),r,1.1),i(t,x(e,{base:260,top:6500,tau:.024,sec:.2,n:50,rough:.0012}),r,1),i(t,f(165,90,.02),r,.7),_(t,.7)}}},F=Object.keys(P),I=(e,t)=>self.postMessage(e,t),[L,R]=function(e){let t=()=>{let t=n(2.6);for(let[n,r,o]of[[.09,.32,3200],[.17,.26,2500],[.31,.3,1700],[.46,.2,1300],[.72,.17,950],[1.05,.1,700]])i(t,l(c(a(.12,e),.02,.004),`lp`,o),n*E(e,.12),r*1.6);return i(t,s(l(a(2.5,e),`lp`,e=>2400*Math.exp(-e/.55)+180),e=>Math.min(1,e/.06)*Math.exp(-e/.55)),.02,.2),_(t,.5)};return[t(),t()]}(e(11)),[z,B]=function(e){let t=()=>{let t=n(.16);for(let n=0;n<26;n++){let n=.004+e()**1.5*.11;i(t,l(c(a(.006,e),.0012),`lp`,5200*Math.exp(-n/.07)+500),n,(e()<.5?-1:1)*Math.exp(-n/.04))}let r=Math.sqrt(t.reduce((e,t)=>e+t*t,0));return t.map(e=>e/r*.7)};return[t(),t()]}(e(5));I({echo:[L,R],room:[z,B]},[L.buffer,R.buffer,z.buffer,B.buffer]);for(let t=0;t<8;t++)F.forEach((n,r)=>{if(t>=P[n].takes)return;let i=P[n].make(e(97+r*31+t*1009));I({id:n,w:i},[i.buffer])})})();",E5=typeof self<`u`&&self.Blob&&new Blob([`(self.URL || self.webkitURL).revokeObjectURL(self.location.href);`,T5],{type:`text/javascript;charset=utf-8`});function e7(e){let t;try{if(!(t=E5&&(self.URL||self.webkitURL).createObjectURL(E5)))throw``;let n=new Worker(t,{name:e?.name});return n.addEventListener(`error`,()=>{(self.URL||self.webkitURL).revokeObjectURL(t)}),n}catch{return new Worker(`data:text/javascript;charset=utf-8,`+encodeURIComponent(T5),{name:e?.name})}}var t7=class{waves={};echo=null;room=null;onEcho=()=>{};constructor(){try{let e=new e7;e.onmessage=e=>{e.data.echo?this.setEcho(e.data.echo,e.data.room):(this.waves[e.data.id]??=[]).push(e.data.w)},e.onerror=e=>{e.preventDefault(),this.echo||this.slowly()}}catch{this.slowly()}}setEcho(e,t){this.room=t,this.echo=e,this.onEcho()}slowly(){this.setEcho(function(e){let t=()=>{let t=H(2.6);for(let[n,r,i]of[[.09,.32,3200],[.17,.26,2500],[.31,.3,1700],[.46,.2,1300],[.72,.17,950],[1.05,.1,700]])U(t,G(Tx(W(.12,e),.02,.004),`lp`,i),n*h5(e,.12),r*1.6);return U(t,wx(G(W(2.5,e),`lp`,e=>2400*Math.exp(-e/.55)+180),e=>Math.min(1,e/.06)*Math.exp(-e/.55)),.02,.2),o5(t,.5)};return[t(),t()]}(py(11)),function(e){let t=()=>{let t=H(.16);for(let n=0;n<26;n++){let n=.004+e()**1.5*.11;U(t,G(Tx(W(.006,e),.0012),`lp`,5200*Math.exp(-n/.07)+500),n,(e()<.5?-1:1)*Math.exp(-n/.04))}let n=Math.sqrt(t.reduce((e,t)=>e+t*t,0));return t.map(e=>e/n*.7)};return[t(),t()]}(py(5)));let e=w5.flatMap(e=>Array.from({length:Math.min(2,C5[e].takes)},(t,n)=>[e,n])).sort((e,t)=>e[1]-t[1]),t=()=>{let n=e.shift();n&&((this.waves[n[0]]??=[]).push(C5[n[0]].make(py(97+n[1]*1009))),setTimeout(t,60))};setTimeout(t,200)}},n7=.028,r7=34,i7=class{muted=!1;ctx=null;out;noise;bank_=new t7;bufs={};last={};voices=0;pitch=1;master=null;echo=null;room=null;ear={x:0,y:0,z:0,yaw:0};loops={};listen(e,t){Object.assign(this.ear,e,{yaw:t})}play(e,{gain:t=1,at:n,rate:r=1,late:i=!1}={}){let a=this.ctx,o=this.bank_.waves[e];if(!a||this.muted||!o?.length||this.voices>=r7)return;let s=a.currentTime;if(s-(this.last[e]??-1)<n7)return;this.last[e]=s;let c=a.createBufferSource();c.buffer=this.buffer(e,Math.floor(Math.random()*o.length)),c.playbackRate.value=r*this.pitch*(.965+Math.random()*.07);let l=a.createGain(),u=c,d=1,f=0;if(n){let e=n.x-this.ear.x,r=n.z-this.ear.z,o=Math.hypot(e,n.y-this.ear.y,r);if((d=1/(1+(o/34)**1.35))*t<.015)return;if(i&&o>25&&(f=Math.min(.4,o/340)),o>14){let e=a.createBiquadFilter();e.type=`lowpass`,e.frequency.value=17e3*Math.exp(-o/62)+420,u=u.connect(e)}let s=a.createStereoPanner(),c=-(e*Math.cos(this.ear.yaw)-r*Math.sin(this.ear.yaw))/Math.max(12,o);s.pan.value=Math.max(-.85,Math.min(.85,c)),u=u.connect(s)}if(l.gain.value=t*d,u.connect(l).connect(this.out),this.room&&l.connect(this.room),this.echo&&C5[e].echo>0){let n=a.createGain();n.gain.value=t*C5[e].echo*Math.sqrt(d)*.9,u.connect(n).connect(this.echo)}this.voices++,c.onended=()=>this.voices--,c.start(s+f)}buffer(e,t){let n=this.bufs[e]??=[];if(!n[t]){let r=this.bank_.waves[e][t];n[t]=this.ctx.createBuffer(1,r.length,xx),n[t].copyToChannel(r,0)}return n[t]}hold(e,t,n=1){let r=this.ctx;if(!r||!this.bank_.waves[e]?.length)return;let i=this.loops[e];if(!i){if(t<=0)return;let n=r.createGain(),a=r.createBiquadFilter(),o=r.createBufferSource();n.gain.value=0,a.type=`lowpass`,a.frequency.value=300,o.buffer=this.buffer(e,0),o.loop=!0,o.connect(a).connect(n).connect(this.out),this.room&&n.connect(this.room),o.start(),i=this.loops[e]={vol:n,tone:a,src:o}}let a=r.currentTime,o=t>0?.06:.2;i.vol.gain.setTargetAtTime(t,a,o),i.tone.frequency.setTargetAtTime(t>0?700+7e3*n*n:260,a,o*1.4),i.src.playbackRate.setTargetAtTime(t>0?.82+.26*n:.7,a,o*2)}setEcho(){let e=this.bank_.echo;if(!e||!this.ctx||this.echo)return;let t=this.ctx,n=(e,n)=>{let r=t.createBuffer(2,e[0].length,xx);e.forEach((e,t)=>r.copyToChannel(e,t));let i=t.createConvolver();return i.normalize=n,i.buffer=r,i.connect(this.out),i};this.echo=n(e,!0),this.room=n(this.bank_.room,!1)}get ready(){return w5.filter(e=>this.bank_.waves[e]?.length)}start(){if(this.ctx){this.ctx.state!==`running`&&this.ctx.resume();return}try{this.ctx=new AudioContext}catch{return}let e=this.ctx,t=e.createDynamicsCompressor();t.threshold.value=-10,t.knee.value=10,t.ratio.value=4,t.attack.value=.002,t.release.value=.16,this.out=e.createGain(),this.out.gain.value=this.muted?0:.75;let n=e.createWaveShaper();n.curve=Float32Array.from({length:1025},(e,t)=>.95*Math.tanh((t/512-1)*1.25));let r=e.createGain();r.gain.value=.62,this.out.connect(t).connect(r).connect(n).connect(e.destination),this.master=n,this.bank_.onEcho=()=>this.setEcho(),this.setEcho(),this.noise=e.createBuffer(1,e.sampleRate,e.sampleRate);let i=this.noise.getChannelData(0);for(let e=0;e<i.length;e++)i[e]=Math.random()*2-1}toggle(){return this.muted=!this.muted,this.ctx&&(this.out.gain.value=this.muted?0:.75),this.muted}env(e,t,n=.002){let r=this.ctx,i=r.createGain(),a=r.currentTime;return i.gain.setValueAtTime(1e-4,a),i.gain.exponentialRampToValueAtTime(Math.max(2e-4,e),a+n),i.gain.exponentialRampToValueAtTime(1e-4,a+t),i.connect(this.out),i}hiss(e,t,n,r,i=`lowpass`,a=.8){if(!this.ctx||this.muted)return;let o=this.ctx,s=o.createBufferSource();s.buffer=this.noise,s.loop=!0;let c=o.createBiquadFilter();c.type=i,c.Q.value=a,c.frequency.setValueAtTime(n,o.currentTime),c.frequency.exponentialRampToValueAtTime(r,o.currentTime+t),s.connect(c).connect(this.env(e,t)),s.start(o.currentTime,Math.random()*.8),s.stop(o.currentTime+t)}tone(e,t,n,r,i=`sine`){if(!this.ctx||this.muted)return;let a=this.ctx,o=a.createOscillator();o.type=i,o.frequency.setValueAtTime(n,a.currentTime),o.frequency.exponentialRampToValueAtTime(r,a.currentTime+t),o.connect(this.env(e,t)),o.start(),o.stop(a.currentTime+t)}gun(e){e===`smg`?this.play(`smg`,{gain:.5}):e===`howitzerArm`?this.play(`howitzer`,{gain:.85,rate:1.18}):e===`colossusArm`?this.play(`howitzer`,{gain:1.15,rate:.86}):e===`cannon`?this.play(`cannon`,{gain:.85}):this.play(`rifle`,{gain:.55})}hit(e){this.play(`hit`,{gain:.6,at:e})}guide(e){this.play(e?`jackpot`:`glint`,{gain:e?.8:.7,rate:e?1:1.15})}crit(e){this.play(`heavyHit`,{gain:.5,rate:1.25,at:e})}heavyHit(e){this.play(`heavyHit`,{gain:.9,at:e})}shed(e){this.play(`tear`,{gain:.75,at:e})}breakOff(e){this.play(`breakOff`,{gain:1,at:e})}explode(e,t=!0){this.play(t?`explode`:`pop`,{gain:t?1.2:.95,at:e,late:!0})}thud(e,t){this.play(`thud`,{gain:e?.7:.25,rate:e?.85:1.12,at:t})}art(e,t){e===`pull`?this.play(`pull`,{gain:.9,at:t}):e===`lift`?this.play(`lift`,{gain:1,at:t}):e===`press`?this.play(`press`,{gain:1,at:t}):e===`rush`?this.play(`dash`,{gain:.9,rate:1.2}):e===`drop`?this.play(`ignite`,{gain:.9,rate:.8}):e===`shards`?this.play(`lift`,{gain:.45,rate:1.4}):this.play(`liftOn`,{gain:.8,rate:e===`ward`?.8:1.3})}reflect(){this.tone(.22,.18,1900,900,`triangle`)}levelUp(){[523,659,784,1047].forEach((e,t)=>setTimeout(()=>this.tone(.24,.5,e,e,`triangle`),t*90))}liftOff(){this.play(`liftOff`,{gain:.9})}liftOn(){this.play(`liftOn`,{gain:.6})}heavyStep(){this.play(`step`,{gain:1.3,rate:.68}),this.play(`thud`,{gain:.35,rate:.7})}slam(e){this.play(`slam`,{gain:1.1,at:e})}scrape(){this.play(`tear`,{gain:.16,rate:1.1})}step(){this.play(`step`,{gain:.55})}dash(){this.play(`dash`,{gain:.85})}ignite(){this.play(`ignite`,{gain:.5})}burst(e,t){this.play(`burst`,{gain:.6+.7*t,rate:1.15-.25*t,at:e})}swing(e,t,n){this.play(`swing`,{gain:e?1:.7,rate:e?.72:1.1}),t&&this.play(`slash`,{gain:e?.9:.7,rate:e?.75:1.08}),e&&(t||n)&&this.play(t?`heavyHit`:`thud`,{gain:.9,rate:.8})}slash(e){this.play(`slash`,{gain:.9,at:e})}land(e){this.play(`step`,{gain:.6+e*.6,rate:.8}),e>.45&&this.play(`slam`,{gain:e*.45,rate:1.3})}tick(){this.play(`pick`,{gain:.35,rate:1.3})}alert(){this.tone(.2,.28,330,660,`square`)}hurt(e){this.play(`hurt`,{gain:Math.min(1.15,.45+e/220),rate:e>200?.85:1.05})}incoming(e,t){this.play(t>1.5?`howitzer`:t>.9?`cannon`:`rifle`,{gain:1,rate:t>.9?1:.78,at:e})}charge(e){this.play(`charge`,{gain:1.1,at:e})}stomp(e,t){this.play(`step`,{gain:1.4*e,rate:.55,at:t})}pick(e){e===`mat`?this.play(`pick`,{gain:.45}):e===`part`?this.play(`pickPart`,{gain:.75}):this.play(`jackpot`,{gain:.5,rate:1.12})}drop(e,t){e===`chip`?this.play(`jackpot`,{gain:1}):this.play(`glint`,{gain:.6,at:t})}travel(){this.play(`liftOn`,{gain:.5})}deny(){this.tone(.2,.18,220,150,`square`)}bank(){this.play(`latch`,{gain:.6})}blast(e){this.play(`blast`,{gain:1,at:e,late:!0})}jam(e){this.hiss(.3,.5,e?6e3:900,e?700:5e3,`bandpass`,2)}missile(e){this.play(`missile`,{gain:.7,at:e})}drone(){this.play(`drone`,{gain:.8})}},a7=52,o7=1.05,s7=.42,c7=class{camera=new mp(62,1,.1,900);mode=`chase`;cockpit=new na;calm=matchMedia(`(prefers-reduced-motion: reduce)`).matches;dip=0;dipVel=0;trauma=0;shakeTime=0;recoilR=0;recoilL=0;fovKick=0;roll=0;lag=new L;gunR;gunL;constructor(e){this.camera.layers.mask=ub(0,2,3,4),this.buildCockpit(),this.camera.add(this.cockpit),e.add(this.camera)}shake(e){if(this.calm)return;let t=Math.min(this.trauma+e*.2,s7);this.trauma=ay(Math.max(this.trauma,e,t),0,1)}punch(e){this.dipVel-=e*(this.calm?.3:1)}kickFov(e){this.calm||(this.fovKick=Math.max(this.fovKick,e))}update(e,t,n,r,i=!1){let a=innerWidth/innerHeight,o=this.camera,s=Math.hypot(e.vel.x,e.vel.z);this.dipVel+=(-this.dip*110-this.dipVel*12)*t,this.dip=ay(this.dip+this.dipVel*t,-2,1),this.trauma=Math.max(0,this.trauma-n*1.7),this.fovKick*=1-sy(4,t);let c=ay(Math.atan(Math.tan(a7*Math.PI/360)/a)*360/Math.PI,60,92),l=i&&a>=1?8:0,u=this.calm?0:ay((s-B.walkSpeed)/40,0,1.4)*(a<1?5:9);o.fov+=(c-l+u+this.fovKick-o.fov)*sy(9,t),o.aspect=a;let d=Math.sin(e.yaw),f=Math.cos(e.yaw),p=-e.vel.x*f+e.vel.z*d,m=this.mode===`cockpit`?.05:.03;this.roll+=(-ay(p/50,-1.4,1.4)*m*(this.calm?.2:1)-this.roll)*sy(7,t);let h=Math.cos(e.pitch),g=new L(d*h,Math.sin(e.pitch),f*h);if(this.mode===`cockpit`){o.position.set(e.pos.x+d*.8,e.pos.y+B.eyeHeight+this.dip,e.pos.z+f*.8);let t=e.grounded&&!e.boosting?ay(s/B.walkSpeed,0,1):0;this.calm||(o.position.y+=Math.sin(r*16)*.09*t)}else{this.lag.lerp(new L(e.vel.x,e.vel.y*.6,e.vel.z).multiplyScalar(this.calm?.02:.055),sy(6,t));let n=a<1?2.2:5.4,r={x:e.pos.x-f*n,y:e.pos.y+9.4+this.dip,z:e.pos.z+d*n},i=a<1?19:15.5;o.position.set(r.x-g.x*i,r.y-g.y*i,r.z-g.z*i).sub(this.lag),o.position.y=Math.max(.8,o.position.y)}this.shakeTime+=n;let _=this.shakeTime,v=this.trauma**2*o7,y=e=>Math.sin(_*61*e+e*9)*Math.sin(_*37*e+e);o.rotation.set(e.pitch+y(1)*v*.05+this.dip*.02,e.yaw+Math.PI+y(1.3)*v*.05,this.roll+y(1.7)*v*.06,`YXZ`),o.updateProjectionMatrix(),this.cockpit.visible=this.mode===`cockpit`;let b=Math.tan(o.fov*Math.PI/360);this.cockpit.scale.set(b*a,b,1),this.cockpit.position.set(-this.roll*.35,this.dip*.05+y(2)*v*.02,0);let x=Math.min(1,a);this.gunR.scale.set(x/(b*a),x/b,1),this.gunL.scale.copy(this.gunR.scale),this.recoilR*=1-sy(18,t),this.recoilL*=1-sy(6,t),this.gunR.position.z=this.recoilR*.07,this.gunL.position.z=this.recoilL*.3}buildCockpit(){let e=nx({fog:!1}),t=`#2b302f`,n=`#454b46`,r=(e,n,r,i,a,o=t)=>{let s=V(o,a,Math.hypot(r-e,i-n),.12);return s.rotateZ(-Math.atan2(r-e,i-n)),s.translate((e+r)/2,(n+i)/2,-1),s},i=sx([r(-1.12,-1.1,-.82,1.2,.13),r(1.12,-1.1,.82,1.2,.13),r(-1.02,-1.1,-.74,1.2,.025,n),r(1.02,-1.1,.74,1.2,.025,n),V(t,2.4,.2,.12,0,1.03,-1),V(n,1.7,.03,.12,0,.92,-1),V(t,2.4,.26,.3,0,-1.04,-1,.86),V(n,.7,.07,.2,0,-.9,-.98,.8)],e);i.castShadow=i.receiveShadow=!1,this.cockpit.add(i);let a=(t,n)=>{let r=new na,i=sx(n,e);return i.castShadow=i.receiveShadow=!1,r.add(i),r.position.set(t*.6,-.72,-1.3),this.cockpit.add(r),i};this.gunR=a(1,[V(`#1f2324`,.12,.15,.6,0,0,0),ax(`#4c5350`,.032,.7,0,.02,-.6),V(`#d9622b`,.125,.04,.2,0,.05,-.05)]),this.gunL=a(-1,[V(`#1f2324`,.2,.2,.5,0,0,0),ax(`#4c5350`,.08,.5,0,0,-.45),V(`#e6dfca`,.21,.06,.25,0,.08,0)])}},l7=160,u7=new Er,d7=new L,f7=new R,p7=class{scene;cam=new mp(c4.fov,1,10,900);target;screen=new da;flat=new _p(-1,1,1,-1,0,1);mat;marks=[];self;markGeo;at=new L;dots;dotCount=0;trails=new Map;trailWait=0;height=290;yaw=0;wait=0;size=0;constructor(e){this.scene=e,this.target=new Cr(c4.resolution,c4.resolution,{magFilter:g,minFilter:g}),this.cam.layers.mask=ub(0,1,3,4),this.mat=new nf({depthTest:!1,uniforms:{map:{value:this.target.texture},time:{value:0},jam:{value:0},res:{value:c4.resolution}},vertexShader:`varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
        varying vec2 u; uniform sampler2D map; uniform float time, jam, res;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 cell = floor(u * res);
          float t = floor(time * 15.0);
          float line = hash(vec2(floor(cell.y / 5.0), t));
          float tear = (step(0.965, line) * 0.03 + jam * (line - 0.5) * 0.5);
          vec3 c = texture2D(map, fract(vec2(u.x + tear, u.y))).rgb;
          c = pow(c, vec3(0.4545));
          float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
          // 地形は1色の濃淡にまとめ、色の強い目印だけ元の色を残す
          float g = floor(dot(c, vec3(0.3, 0.59, 0.11)) * 9.0 + 0.5) / 9.0;
          vec3 mono = g * vec3(0.66, 0.8, 0.7);
          c = mix(mono, c, step(0.42, sat));
          c = mix(c, vec3(1.0), step(0.96, g));
          c *= 0.9 + 0.1 * mod(cell.y, 2.0);
          float n = hash(cell + t);
          c += (n - 0.5) * 0.05;
          c = mix(c, vec3(n * 0.68), jam);
          gl_FragColor = vec4(c, 1.0);
        }`});let t=new fc(new _d(2,2),this.mat);t.frustumCulled=!1,this.screen.add(t);let n=new pu([new I(0,1.3),new I(.95,-.9),new I(0,-.35),new I(-.95,-.9)]);this.markGeo=new yd(n).rotateX(-Math.PI/2).rotateY(Math.PI),this.self=this.mark(`#7ff2d8`),this.dots=new Cc(new _d(1,1).rotateX(-Math.PI/2),new xs({fog:!1,depthTest:!1,side:2}),l7),this.dots.frustumCulled=!1,this.dots.layers.set(1),this.dots.renderOrder=19,e.add(this.dots)}mark(e){let t=new fc(this.markGeo,new xs({color:e,fog:!1,depthTest:!1,side:2}));return t.layers.set(1),t.renderOrder=20,this.scene.add(t),t}clear(){this.trails.clear(),this.marks.forEach(e=>e.visible=!1),this.wait=0}dot(e,t,n,r){this.dotCount>=l7||(u7.makeRotationY(this.yaw).scale(d7.set(n,1,n)).setPosition(e,14,t),this.dots.setMatrixAt(this.dotCount,u7),this.dots.setColorAt(this.dotCount,f7.set(r)),this.dotCount++)}edgeDot(e,t,n){let r=this.height*Math.tan(c4.fov*Math.PI/360)*.94,i=Math.sin(this.yaw),a=Math.cos(this.yaw),o=e.x-this.at.x,s=e.z-this.at.z,c=o*a-s*i,l=o*i+s*a,u=Math.min(1,r/Math.max(Math.abs(c),Math.abs(l),1));this.dot(this.at.x+(c*a+l*i)*u,this.at.z+(-c*i+l*a)*u,t,n)}render(e,t,n,r,i,a,o){let s=t.player;this.height+=(t.stats.droneHeight-this.height)*sy(3,a);let c=sy(c4.follow,a),l=new L(s.pos.x+Math.sin(s.yaw)*c4.lead,0,s.pos.z+Math.cos(s.yaw)*c4.lead);if(this.at.distanceTo(l)>200&&this.at.copy(l),this.at.lerp(l,c),this.yaw+=Math.atan2(Math.sin(s.yaw-this.yaw),Math.cos(s.yaw-this.yaw))*sy(7,a),this.trailWait-=a,this.trailWait<=0){this.trailWait=c4.trail.interval;for(let e of t.enemies){let t=this.trails.get(e.id)??[];t.unshift({x:e.pos.x,z:e.pos.z}),t.length=Math.min(t.length,c4.trail.count),this.trails.set(e.id,e.mode===`dead`?[]:t)}}if(this.wait-=a,this.wait<=0&&i<1){this.wait=1/c4.fps;let n=r?c4.resolutionLarge:c4.resolution;n!==this.size&&(this.size=n,this.target.setSize(n,n),this.mat.uniforms.res.value=n),this.placeMarks(t),this.cam.position.set(this.at.x,this.height,this.at.z),this.cam.up.set(Math.sin(this.yaw),0,Math.cos(this.yaw)),this.cam.lookAt(this.at.x,0,this.at.z);let i=this.scene.fog,{near:a,far:o}=i;i.near=this.height*1.1,i.far=this.height*4,e.shadowMap.autoUpdate=!1,e.setRenderTarget(this.target),e.render(this.scene,this.cam),e.setRenderTarget(null),e.shadowMap.autoUpdate=!0,i.near=a,i.far=o}this.mat.uniforms.time.value=o,this.mat.uniforms.jam.value=i;let u=innerHeight-n.bottom;e.autoClear=!1,e.setViewport(n.left,u,n.width,n.height),e.render(this.screen,this.flat),e.setViewport(0,0,innerWidth,innerHeight),e.autoClear=!0}placeMarks(e){let t=e.player,n=this.height*Math.tan(c4.fov*Math.PI/360)*.05;this.dotCount=0;for(let t of e.world.portals??[])this.edgeDot(t,n*1.7,`#ffe600`);e.world.site&&this.edgeDot(e.world.site,n*1.7,e.inv.sites.includes(e.map)?`#28e0b0`:`#1c8f74`);for(let t of e.loot)t.kind!==`mat`&&this.dot(t.pos.x,t.pos.z,n*1.5,t.kind===`part`?`#ff4fe0`:`#20c8ff`);this.self.visible=t.down<=0,this.self.position.set(t.pos.x,16,t.pos.z),this.self.rotation.y=t.yaw,this.self.scale.setScalar(n*1.25),e.enemies.forEach((t,r)=>{let i=this.marks[r]??=this.mark(`#ffffff`);if(i.visible=t.mode!==`dead`,!i.visible)return;let a=n*(.62+x2(t).scale*.42),o=t.id===e.lock.enemy?`#ffffff`:t.mode===`fight`?`#ff5a2b`:`#ffd34d`;i.position.set(t.pos.x,16,t.pos.z),i.rotation.y=t.yaw,i.scale.setScalar(a),i.material.color.set(o),(this.trails.get(t.id)??[]).forEach((e,n)=>{Math.hypot(e.x-t.pos.x,e.z-t.pos.z)>a*1.1&&this.dot(e.x,e.z,a*(.75-n*.17),o)})}),this.dots.count=this.dotCount,this.dots.instanceMatrix.needsUpdate=!0,this.dots.instanceColor&&(this.dots.instanceColor.needsUpdate=!0)}},m7=new R,h7=class{max;additive;points;pos;col;size;data;mat;next=0;set layered(e){this.mat.blendSrcAlpha=e&&!this.additive?201:200,this.mat.blendDstAlpha=e&&this.additive?201:205}constructor(e,t){this.max=e,this.additive=t,this.pos=new Float32Array(e*3),this.col=new Float32Array(e*4),this.size=new Float32Array(e),this.data=Array.from({length:e},()=>({vx:0,vy:0,vz:0,age:1,life:0,s:0,grow:1,a:1,g:0,drag:0}));let n=new ls;n.setAttribute(`position`,new yo(this.pos,3).setUsage(cn)),n.setAttribute(`tint`,new yo(this.col,4).setUsage(cn)),n.setAttribute(`size`,new yo(this.size,1).setUsage(cn)),this.mat=new nf({transparent:!0,depthWrite:!1,blending:5,blendSrc:204,blendDst:t?201:205,blendSrcAlpha:200,blendDstAlpha:205,uniforms:{scale:{value:1},sceneDepth:db.map,useDepth:db.on},vertexShader:`
        attribute vec4 tint; attribute float size; uniform float scale; varying vec4 c;
        void main(){
          c = tint;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale * projectionMatrix[1][1] * 0.5 / max(0.1, -mv.z);
          // 目の前を横切る粒は薄くして、画面をふさがないようにする
          c.a *= smoothstep(0.5, 7.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,fragmentShader:`
        ${fb}
        varying vec4 c;
        void main(){
          ${pb}
          vec2 p = (floor(gl_PointCoord * 8.0) + 0.5) / 8.0 - 0.5;
          float d = length(p);
          ${t?`float a = d < 0.24 ? 1.0 : d < 0.5 ? 0.45 : 0.0;`:`float a = d < 0.36 ? 1.0 : d < 0.5 ? 0.6 : 0.0;`}
          if (a * c.a < 0.01) discard;
          gl_FragColor = vec4(c.rgb * ${t?`1.0`:`(1.0 - p.y * -0.5 - 0.1)`}, a * c.a);
          #include <colorspace_fragment>
        }`}),this.points=new cl(n,this.mat),this.points.frustumCulled=!1,this.points.layers.set(2),this.points.renderOrder=t?3:2}clear(){for(let e of this.data)e.age=e.life}emit(e){let t=this.next;this.next=(t+1)%this.max,this.pos.set([e.x,e.y,e.z],t*3),m7.set(e.color).toArray(this.col,t*4),Object.assign(this.data[t],{vx:e.vx??0,vy:e.vy??0,vz:e.vz??0,age:0,life:e.life,s:e.size,grow:e.grow??1,a:e.alpha??1,g:e.gravity??0,drag:e.drag??0})}update(e,t){this.mat.uniforms.scale.value=t;for(let t=0;t<this.max;t++){let n=this.data[t];if(n.age>=n.life){this.size[t]=0,this.col[t*4+3]=0;continue}n.age+=e;let r=Math.min(1,n.age/n.life),i=Math.exp(-n.drag*e);n.vx*=i,n.vz*=i,n.vy=n.vy*i-n.g*e,this.pos[t*3]+=n.vx*e,this.pos[t*3+1]+=n.vy*e,this.pos[t*3+2]+=n.vz*e,this.pos[t*3+1]<.05&&n.g>0&&(this.pos[t*3+1]=.05,n.vy*=-.35),this.size[t]=n.s*(1+(n.grow-1)*r),this.col[t*4+3]=n.a*(1-r)**.8}for(let e of[`position`,`tint`,`size`])this.points.geometry.getAttribute(e).needsUpdate=!0}},g7=e=>(Math.random()-.5)*2*e,_7=class{smoke=new h7(1100,!1);sparks=new h7(1500,!0);flash=new gp(`#ffc070`,0,70,1.6);constructor(e){this.flash.layers.enableAll(),e.add(this.smoke.points,this.sparks.points,this.flash)}set layered(e){this.smoke.layered=this.sparks.layered=e}update(e,t){this.smoke.update(e,t),this.sparks.update(e,t),this.flash.intensity*=Math.exp(-e*11)}light(e,t){t*100<this.flash.intensity||(this.flash.position.set(e.x,e.y+1,e.z),this.flash.intensity=t*100)}ring(e,t,n,r,i=`#b39d6c`){for(let a=0;a<t;a++){let t=Math.random()*Math.PI*2;this.smoke.emit({x:e.x+Math.sin(t)*1.5,y:e.y+.5,z:e.z+Math.cos(t)*1.5,vx:Math.sin(t)*n,vy:1+Math.random()*3,vz:Math.cos(t)*n,size:r*(.6+Math.random()),grow:2.4,life:.6+Math.random()*.6,color:i,alpha:.5,drag:3})}}hit(e,t,n){let r=n?26:5,i=n?26:15;for(let a=0;a<r;a++)this.sparks.emit({...e,vx:-t.x*i*.6+g7(i),vy:g7(i)+5,vz:-t.z*i*.6+g7(i),size:n?.34:.24,grow:.3,life:.2+Math.random()*.35,color:a%3?`#ffb347`:`#fff6d8`,gravity:34,drag:1.5});this.sparks.emit({...e,size:n?5:1.7,grow:.3,life:n?.12:.06,color:`#ffdf9a`}),n&&(this.puffs(e,5,5,1.8,`#4b4741`),this.light(e,3.5))}spill(e,t,n){for(let r=0;r<n;r++){let n=5+Math.random()*13;this.smoke.emit({...e,vx:-t.x*n*.7+g7(6),vy:3+Math.random()*9,vz:-t.z*n*.7+g7(6),size:.35+Math.random()*.4,grow:.7,life:.7+Math.random()*.5,color:r%4?`#17120e`:`#4a2c16`,alpha:1,gravity:34})}}puffs(e,t,n,r,i=`#3b3835`,a=1){for(let o=0;o<t;o++)this.smoke.emit({x:e.x+g7(.6),y:e.y+g7(.6),z:e.z+g7(.6),vx:g7(n),vy:g7(n)*.7+2.5,vz:g7(n),size:r*(.6+Math.random()*.8),grow:2.6,life:a*(.6+Math.random()*.8),color:i,alpha:.8,drag:2.2})}burst(e,t,n){for(let r=0;r<70*n;r++){let n=12+Math.random()*34,i=Math.random()*Math.PI*2,a=Math.random()*1.6-.5;this.sparks.emit({...e,vx:Math.sin(i)*n+t.x*9,vy:a*n,vz:Math.cos(i)*n+t.z*9,size:.2+Math.random()*.28,grow:.3,life:.4+Math.random()*.8,color:r%4?`#ff9a3c`:`#fff3cf`,gravity:38,drag:1.1})}for(let t=0;t<9;t++)this.sparks.emit({x:e.x+g7(1),y:e.y+g7(1),z:e.z+g7(1),vx:g7(8),vy:g7(8),vz:g7(8),size:3.2*n+Math.random()*2,grow:1.7,life:.16+Math.random()*.16,color:t%2?`#ff7a2b`:`#ffd27a`,drag:4});this.sparks.emit({...e,size:11*n,grow:.5,life:.09,color:`#fff1cc`}),this.puffs(e,Math.round(16*n),9,2.4,`#35322f`,1.5),this.light(e,7*n)}impact(e,t){t===`rifle`?(this.puffs(e,1,2,.8,`#8f7d58`,.5),this.sparks.emit({...e,size:.9,grow:.3,life:.07,color:`#ffcf80`})):this.burst(e,{x:0,y:1,z:0},t===`shell`?.45:.22)}muzzle(e,t,n){let r=n?16:7;for(let i=0;i<(n?9:2);i++){let a=Math.random();this.sparks.emit({x:e.x,y:e.y,z:e.z,vx:Math.sin(t)*r*a*2+g7(3),vy:g7(3),vz:Math.cos(t)*r*a*2+g7(3),size:n?2.4:1.1,grow:.3,life:.05+Math.random()*.06,color:i%2?`#ffb54a`:`#fff0c2`})}n&&this.puffs(e,5,4,1.3,`#857a66`,.7),this.light(e,n?1.4:.25)}},v7={player:{colors:{main:`#e6dfca`,sub:`#d9622b`,frame:`#34393a`,dark:`#1f2324`,glow:`#7ff2d8`},legLength:3.9,legWidth:.95,footLength:2.3,hipWidth:1.05,torso:[2.5,2.1,2],shoulderWidth:2.15,shoulderSize:1.45,armLength:2.9,armWidth:.8,headSize:.85,armR:`rifle`,armL:`cannon`,back:`boosters`},howitzer:{colors:{main:`#53606b`,sub:`#8c2b45`,frame:`#2b2f36`,dark:`#181a1f`,glow:`#ff3d57`},legLength:4.3,legWidth:1.15,footLength:2.9,hipWidth:1.25,torso:[3,2.3,2.3],shoulderWidth:2.65,shoulderSize:1.8,armLength:3.1,armWidth:.95,headSize:.95,armR:`howitzer`,armL:`missile`,back:`fins`},watcher:{colors:{main:`#7a8468`,sub:`#c49a35`,frame:`#33362f`,dark:`#1d1f1b`,glow:`#ffb03d`},legLength:4.6,legWidth:.8,footLength:2.6,hipWidth:1,torso:[2.5,1.9,2.8],shoulderWidth:1.9,shoulderSize:1.1,armLength:2.6,armWidth:.7,headSize:0,armR:`rifle`,armL:`none`,back:`none`},crawler:{colors:{main:`#8a4f3c`,sub:`#2f3334`,frame:`#3a3330`,dark:`#1c1918`,glow:`#ff6a3d`},legLength:3.4,legWidth:.8,footLength:2.2,hipWidth:1.3,torso:[3.4,1.7,3.6],shoulderWidth:1.2,shoulderSize:1,armLength:2,armWidth:.6,headSize:0,armR:`none`,armL:`none`,back:`none`},colossus:{colors:{main:`#3a3440`,sub:`#a3202c`,frame:`#211f26`,dark:`#121116`,glow:`#ff2038`},legLength:4.1,legWidth:1.45,footLength:3.2,hipWidth:1.4,torso:[3.5,2.5,2.7],shoulderWidth:2.75,shoulderSize:2.2,armLength:3.1,armWidth:1.1,headSize:.9,armR:`howitzer`,armL:`missile`,back:`fins`},jammer:{colors:{main:`#5d7079`,sub:`#c7bd5a`,frame:`#2e3438`,dark:`#1a1d20`,glow:`#c8f05a`},legLength:4.4,legWidth:1,footLength:2.8,hipWidth:1.2,torso:[2.9,2.1,2.8],shoulderWidth:2,shoulderSize:1.3,armLength:2.7,armWidth:.75,headSize:0,antenna:!0,armR:`rifle`,armL:`none`,back:`none`}},y7=14,b7=()=>({wound:{value:Array.from({length:y7},()=>new xr)},heat:{value:Array(y7).fill(0)},count:{value:0}});function x7(e,t,n=b7()){let r=e.onBeforeCompile;return e.side=2,e.userData.kind=t,e.userData.scars=n,e.userData.before=r,e.customProgramCacheKey=()=>`hurt-${t}`,e.onBeforeCompile=(t,i)=>{r.call(e,t,i),Object.assign(t.uniforms,{wound:n.wound,woundHeat:n.heat,wounds:n.count}),t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
attribute float plate; varying float vPlate; varying vec3 vHurt;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vPlate = plate; vHurt = position;`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
        varying float vPlate; varying vec3 vHurt;
        uniform vec4 wound[${y7}]; uniform float woundHeat[${y7}]; uniform int wounds;
        float chip(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec3 hurtGlow = vec3(0.0);
        if (wounds > 0) {
          // 大小の欠片の形を混ぜ、縁をぎざぎざにする
          float jag = chip(vHurt * 6.5 + 3.1) * 0.62 + chip(vHurt * 15.0) * 0.38 - 0.5;
          float near = 9.0;
          float hot = 0.0;
          for (int i = 0; i < ${y7}; i++) {
            if (i >= wounds) break;
            float d = distance(vHurt, wound[i].xyz) / wound[i].w + jag * 0.75;
            if (d < near) { near = d; hot = woundHeat[i]; }
          }
          if (near < 1.0) {
            if (vPlate > 0.5) discard;
            // 骨組みは削れて、焼けた地金が出る
            diffuseColor.rgb *= near < 0.3 ? 0.3 : 0.62;
            float ember = step(0.93 - hot * 0.35, chip(vHurt * 15.0 + 7.0));
            hurtGlow = vec3(1.0, 0.36, 0.08) * hot * hot * (ember * 0.9 + 0.25 * step(near, 0.45));
          } else if (near < 1.13) {
            // 裂けた縁
            diffuseColor.rgb = mix(vec3(0.42, 0.41, 0.39), diffuseColor.rgb, 0.3);
            hurtGlow = vec3(1.0, 0.5, 0.14) * hot * hot;
          } else if (near < 2.0) {
            diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(1.13, 2.0, near + jag * 0.4));
          }
        }
        if (!gl_FrontFacing) diffuseColor.rgb *= 0.3;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += hurtGlow;`)},e}var S7=e=>Math.min(1.5,.25*(e/12)**.42),C7=new cm;C7.layers.set(3);var w7=new L,T7=new L,E7=new L,e9=new L,t9=class{root;own=new Map;vents=[];constructor(e){this.root=e}list(e){let t=[];return e.traverse(e=>{e instanceof fc&&e.material.userData.scars&&t.push(e)}),t}strike(e,t,n,r=this.root){T7.set(t.x,t.y,t.z).normalize(),w7.set(e.x,e.y,e.z).addScaledVector(T7,-7),C7.set(w7,T7),C7.far=20;let i=this.list(r),[a]=C7.intersectObjects(i,!1);if(!a)return null;let o=a.point.clone();for(let e of i){if(e!==a.object){e.geometry.boundingSphere??e.geometry.computeBoundingSphere();let t=e.geometry.boundingSphere;if(e.worldToLocal(E7.copy(o)),E7.distanceTo(t.center)>t.radius)continue}this.scar(e,o,n)}if(n>.25){let e=a.object;this.vents.push({mesh:e,p:e.worldToLocal(o.clone())}),this.vents.length>8&&this.vents.shift()}return o}batter(e,t,n=this.root){let r=[],i=this.list(n);if(!i.length)return r;for(let a=0;a<e;a++){let e=i[Math.floor(Math.random()*i.length)],a=e.geometry.getAttribute(`position`);E7.fromBufferAttribute(a,Math.floor(Math.random()*a.count));let o=e.localToWorld(E7.clone()),s=Math.random()*Math.PI*2,c=this.strike(o,{x:Math.sin(s),y:-.4,z:Math.cos(s)},t*(.7+Math.random()*.7),n);c&&r.push(c)}return r}scar(e,t,n){let r=this.own.get(e);if(!r){let t=e.material,n=t.clone();n.onBeforeCompile=t.userData.before,x7(n,t.userData.kind),e.material=n,r={base:t,mat:n},this.own.set(e,r)}let i=r.mat.userData.scars,a=e.worldToLocal(t.clone()),o=n/e.getWorldScale(e9).x,s=i.count.value,c=-1,l=1/0;for(let e=0;e<s;e++){let t=i.wound.value[e],n=Math.hypot(t.x-a.x,t.y-a.y,t.z-a.z);n<l&&([l,c]=[n,e])}if(c>=0&&(l<i.wound.value[c].w*.8||s>=y7)){let e=i.wound.value[c];e.w=Math.min(1.4,Math.cbrt(e.w**3+o**3)),i.heat.value[c]=1}else i.wound.value[s].set(a.x,a.y,a.z,o),i.heat.value[s]=1,i.count.value=s+1}update(e){for(let{base:t,mat:n}of this.own.values()){n.color.copy(t.color),n.emissive.copy(t.emissive),n.emissiveIntensity=t.emissiveIntensity;let r=n.userData.scars.heat.value;for(let t=0;t<r.length;t++)r[t]*=Math.exp(-e*1.5)}}vent(){let e=this.vents[Math.floor(Math.random()*this.vents.length)];if(!e)return null;let t=e.mesh;for(;t&&t!==this.root;)t=t.parent;return t?e.mesh.localToWorld(e.p.clone()):null}};function n9(e){let{main:t,sub:n,frame:r,dark:i}=e.colors,a=[`core`,`head`,`armR`,`armL`,`legs`],o=Object.fromEntries(a.map(e=>[e,x7(nx(),`toon`)])),s=Object.fromEntries(a.map(e=>[e,[]])),c=new xs({color:e.colors.glow}),l=new na,u=new na,d=new na;l.add(u,d);let f=(e,t,n,r,i,a)=>{let c=sx(a,o[e]);(function(e){e.setAttribute(`plate`,new yo(new Float32Array(e.getAttribute(`position`).count).fill(1),1))})(c.geometry),c.position.set(n,r,i),t.add(c),s[e].push(c)},p=(e,t,n,r,i,a,o)=>{let s=new fc(new ml(t,n,r),c);s.position.set(i,a,o),e.add(s)},m=new na;u.add(m);let h=e.legLength,g=e.legWidth;m.position.y=h,m.add(sx([V(r,e.hipWidth*2,.7,1.1,0,0,0),V(n,e.hipWidth*.9,.9,.5,0,-.1,.65,.8)],o.legs));for(let r of[-1,1]){let i=e.hipWidth;f(`legs`,m,0,-.25,r*.85,[-.62,.62].flatMap(e=>[ix(t,i*.95,1.25,.34,i*e,0,0,.8),V(n,i*.5,.22,.4,i*e,-.32,r*.02)]))}let _=a=>{let s=new na;s.position.x=a*e.hipWidth;let c=h*.5;s.add(sx([ox(i,g*.42,g*1.15),V(r,g*.6,c,g*.65,0,-c/2,0)],o.legs)),f(`legs`,s,a*g*.12,-c*.45,.1,[ix(t,g,c*.85,g*1.15,0,0,0,1.12,1.1)]);let l=new na;l.position.y=-c,l.add(sx([ox(i,g*.45,g*1.1),V(r,g*.55,c*.9,g*.6,0,-c*.45,0)],o.legs)),f(`legs`,l,0,-c*.42,.16,[ix(t,g*1.25,c*.85,g*1.2,0,0,0,.8,.8),V(n,g*.7,c*.28,.25,0,c*.42,g*.5,.7),...[0,1,2].map(e=>V(i,g*.62,.07,.1,0,-c*(.02+e*.1),g*.55)),V(i,.1,c*.5,g*.4,a*g*.62,0,-.05)]);let u=new na;return u.position.y=-c*.86,u.add(sx([V(r,g*1.25,c*.2,e.footLength,0,-c*.04,.3,.8,.7,-.15),V(n,g*.9,c*.14,.6,0,c*.02,.3+e.footLength*.36,.7)],o.legs)),l.add(u),s.add(l),m.add(s),{thigh:s,shin:l,foot:u}},v=_(-1),y=_(1),[b,x,S]=e.torso,C=new na;d.position.y=h+.35,d.add(C),C.add(sx([V(r,b*.6,x*.5,S*.7,0,x*.2,0),V(i,b*.9,x*.75,S*.8,0,x*.62,0),...e.armR===`none`&&e.armL===`none`?[]:[ox(r,.42,e.shoulderWidth*2,0,x*.78,0)]],o.core)),f(`core`,C,0,x*.68,S*.42,[ix(t,b,x*.72,S*.55,0,0,0,.72,.6,-.25),V(n,b*.34,x*.3,.3,0,-x*.12,S*.27,.8),...[-1,1].flatMap(e=>[0,1,2].map(t=>V(i,b*.2,.08,.16,e*b*.3,-x*(.02+t*.08),S*.26)))]),f(`core`,C,b*.42,x*.62,-.1,[ix(t,b*.3,x*.8,S*.8,0,0,0,.7,.8)]),f(`core`,C,-b*.42,x*.62,-.1,[ix(t,b*.3,x*.8,S*.8,0,0,0,.7,.8)]);let w=[],T=[V(r,b*.8,x*.7,.8,0,x*.66,-S*.55)];for(let a of e.back===`none`?[]:[-1,1]){e.back===`boosters`?(T.push(ix(t,.85,1.7,1.1,a*.85,x*.75,-S*.85,.8)),T.push(ax(i,.46,.7,a*.85,x*.34,-S*.98,.3),ax(n,.5,.16,a*.85,x*.34,-S*1.1)),T.push(V(i,.5,.08,.12,a*.85,x*.95,-S*1.12),V(i,.5,.08,.12,a*.85,x*.85,-S*1.14)),T.push(V(r,.16,1.1,.16,a*.28,x*.75,-S*.98))):(T.push(V(n,.7,2.4,.8,+a,x*.95,-S*.75,.5)),T.push(ax(i,.4,.6,a*.7,x*.3,-S*.8,.3)));let o=new ta;o.position.set(a*.85,x*.32,-S*1.15),C.add(o),w.push(o)}e.back===`fins`&&T.push(V(i,.09,3.6,.09,.4,x+1.6,-S*.6)),C.add(sx(T,o.core));let E=new na,D=e.headSize;E.position.set(0,x*1.02,.15),D>0&&E.add(sx([V(i,D*.55,D*.4,D*.6,0,.05,0),V(r,D*.95,D*.7,D*1.1,0,D*.45,0,.8)],o.head)),D>0&&f(`head`,E,0,D*.78,-.05,[ix(t,D*1.2,D*.5,D*1.35,0,0,0,.65,.7,-.08),V(n,.12,D*.7,D*.6,0,D*.4,-.05,1,.4,-.2)]),D>0?p(E,D*.75,D*.16,.1,0,D*.42,D*.56):p(C,b*.3,b*.13,.3,0,x*.86,S*.52),e.antenna&&(E.add(sx([V(r,1.1,.7,1.1,0,.2,-.4,.7),V(i,.3,4.4,.3,0,2.4,-.4,.6),V(n,2.8,.16,.22,0,2.4,-.4),V(n,2.1,.16,.22,0,3.2,-.4),V(n,1.4,.16,.22,0,4,-.4)],o.head)),f(`head`,E,0,1.5,.1,[ix(t,1.7,1.4,.35,0,0,0,.7)]),p(E,.45,.45,.45,0,4.8,-.4)),d.add(E);let O=(a,s,c)=>{let l=new na;if(l.position.set(s*e.shoulderWidth,x*.8,0),c===`none`)return d.add(l),{arm:l,muzzle:l};let u=e.shoulderSize,p=e.armWidth,m=e.armLength*.45,h=e.armLength*.55,g=o[a],_=[ox(i,.5,u*.9),V(r,p*.7,m,p*.7,s*.15,-m/2,0),ox(i,p*.45,p*1.05,s*.15,-m,0),V(r,p*.7,p*.7,h,s*.15,-m,h*.45)],v=new ta,y=s*.2,b=-m-.15;if(c===`smg`){_.push(V(i,.7,.8,1.9,y,b,h+.6),V(n,.75,.3,.9,y,b+.45,h+.4));for(let e of[-.17,.17])_.push(ax(r,.12,1.5,y+e,b+.05,h+2.2));v.position.set(y,b,h+3)}else if(c===`rifle`)_.push(ix(i,.55,.75,2.6,y,b,h+.9),ax(r,.16,2.2,y,b+.1,h+3.1),ax(i,.24,.5,y,b+.1,h+4)),_.push(V(r,.2,.25,.9,y,b+.5,h+.8),V(n,.58,.12,.3,y,b+.12,h+1.9)),_.push(V(n,.4,.9,.5,y,b-.65,h+.9)),v.position.set(y,b+.1,h+4.2);else if(c===`cannon`)_.push(ax(i,.52,.45,y,b,h+3.1),V(n,1.05,.14,.4,y,b+.3,h+.9),ix(i,1,1,1.9,y,b,h+.5),ax(r,.36,2,y,b,h+2.3,.42)),v.position.set(y,b,h+3.4);else if(c===`howitzer`){for(let e of[-.45,.45])_.push(V(r,.3,.3,2.4,y+e,b+.75,h+1.6));_.push(ix(i,1.4,1.5,2.6,y,b,h+.4),ax(r,.5,3.6,y,b,h+3.1,.42)),_.push(ax(n,.68,.8,y,b,h+4.7)),v.position.set(y,b,h+5.2)}else{_.push(ix(i,1.8,1.7,2.1,y,b,h+.2),V(n,1.5,.12,.35,y,b+.82,h+.6));for(let e of[-.45,.45])for(let t of[-.4,.4])_.push(ax(n,.3,.3,y+e,b+t,h+1.3));v.position.set(y,b,h+1.6)}return l.add(sx(_,g),v),f(a,l,s*u*.25,.25,0,[ix(t,u,u*.95,u*1.25,0,0,0,.78,.82),V(n,u*.35,u*.5,u*.7,s*u*.42,-.05,0,.8),...[-1,1].flatMap(e=>[.12,.26].map(t=>V(i,u*.5,.08,.1,0,-u*t,e*u*.6)))]),f(a,l,s*.2,-m+.1,h*.35,[ix(t,p*1.25,p*1.1,h*.85,0,0,0,.85),V(n,p*1.3,.14,.22,0,.05,h*.26),V(i,.06,p*.6,h*.5,s*p*.6,0,0)]),d.add(l),{arm:l,muzzle:v}},ee=O(`armR`,-1,e.armR),k=O(`armL`,1,e.armL);return{root:l,lower:u,upper:d,parts:{core:C,head:E,armR:ee.arm,armL:k.arm,legs:m},plates:s,materials:o,glow:c,legR:v,legL:y,muzzleR:ee.muzzle,muzzleL:k.muzzle,nozzles:w,spec:e,aim:1,gait:{thigh:h/2,shin:h/2,meta:0,sole:.05,rise:.35,bend:{thigh:0,shin:0,foot:0}},phase:0,crouch:0,crouchVel:0,recoilR:0,recoilL:0,still:1,breath:0}}var r9={gun:{aim:{fist:[.16,-.42,1.2],elbow:[1,-.6,-.25],down:0,inward:0},rest:{fist:[.26,-2.42,.42],elbow:[.5,0,-1],down:1.05,inward:.12}},cannon:{aim:{fist:[.42,-.95,1],elbow:[.6,-.2,-1],down:0,inward:0},rest:{fist:[.36,-2.4,.4],elbow:[.5,0,-1],down:1,inward:.05}},mount:{aim:{fist:[.05,-1.2,1.3],elbow:[.3,-.4,-1],down:0,inward:0},rest:{fist:[.34,-2.36,.72],elbow:[.5,0,-1],down:.98,inward:.05}},huge:{aim:{fist:[.05,-1.2,1.3],elbow:[.3,-.4,-1],down:0,inward:0},rest:{fist:[.36,-2.12,1.1],elbow:[.5,0,-1],down:.66,inward:.05}},sword:{aim:{fist:[.1,-1.25,1.35],elbow:[.8,-.3,-1],down:-.5,inward:.25},rest:{fist:[.42,-.85,.85],elbow:[.4,-1,-.3],down:-2.35,inward:0}},axe:{aim:{fist:[.3,-.7,1.25],elbow:[.6,-.8,-.5],down:-1.25,inward:-.1},rest:{fist:[.45,-.75,.85],elbow:[.4,-1,-.3],down:-2.3,inward:0}}},i9=e=>e.fore+.16*e.limb;function a9(e,t,n){let r=t===`L`?1:-1,i=new rr().setFromEuler(new li(n.down,-n.inward*r,0,`YXZ`));return o9(e,new L(n.fist[0]*r,n.fist[1],n.fist[2]),new L(n.elbow[0]*r,n.elbow[1],n.elbow[2]),i)}function o9(e,t,n,r){let i=e.upper,a=i9(e),o=(i+a)/2.75,s=t.clone().multiplyScalar(o),c=nr.clamp(s.length(),Math.abs(i-a)+.05,(i+a)*.995),l=s.normalize(),u=n.clone();u.addScaledVector(l,-u.dot(l)).normalize();let d=(i*i+c*c-a*a)/(2*i*c),f=l.clone().multiplyScalar(d).addScaledVector(u,Math.sqrt(Math.max(0,1-d*d))),p=l.clone().multiplyScalar(c).addScaledVector(f,-i).normalize(),m=f.clone().negate(),h=p.clone().addScaledVector(m,-p.dot(m)).normalize(),g=new rr().setFromRotationMatrix(new Er().makeBasis(new L().crossVectors(m,h),m,h)),_=-f.angleTo(p);return{shoulder:g,elbow:_,grip:g.clone().multiply(new rr().setFromAxisAngle(new L(1,0,0),_)).invert().multiply(r)}}function s9(e,t,n,r){t[`grip${n}`].position.set(0,e.fore-i9(e),0);let i=r9[r];return{shoulder:t[`shoulder${n}`],fore:t[`forearm${n}`],grip:t[`grip${n}`],aim:a9(e,n,i.aim),rest:a9(e,n,i.rest),hold:r,reach:(t,n,r)=>o9(e,t,n,r)}}var c9=new rr,l9=new L(1,0,0);function u9(e,t,n=0){e.shoulder.quaternion.slerpQuaternions(e.rest.shoulder,e.aim.shoulder,t).premultiply(c9.setFromAxisAngle(l9,n)),e.fore.rotation.set(nr.lerp(e.rest.elbow,e.aim.elbow,t),0,0),e.grip.quaternion.slerpQuaternions(e.rest.grip,e.aim.grip,t)}function d9(e,t,n){e.shoulder.quaternion.slerp(t.shoulder,n),e.fore.rotation.x+=(t.elbow-e.fore.rotation.x)*n,e.grip.quaternion.slerp(t.grip,n)}var f9={L:{fore:.15,out:.06,turn:.16},R:{fore:-.13,out:.1,turn:.5}},p9={idle:.945,aim:.91},m9={hip:-.16,lean:.075,twist:.1,head:.08};function h9(e,t,n,r=f9[t]){let i=t===`L`?1:-1,a=e.thigh+e.shin+e.meta,o=(e.thigh+e.shin)*n,s=r.fore*a+e.meta*Math.sin(e.bend.foot),c=Math.min((e.thigh+e.shin)*.998,Math.hypot(o,s)),l=Math.acos((e.thigh**2+c*c-e.shin**2)/(2*e.thigh*c)),u=Math.PI-Math.acos((e.thigh**2+e.shin**2-c*c)/(2*e.thigh*e.shin));return{thigh:Math.atan2(-s,o)-l,shin:u,turn:i*r.turn,open:i*r.out}}function g9(e,t,n){let r=Math.hypot(t.right,t.forward),i=ay(r/t.walkSpeed,0,1),a=t.burden??0,o=t.boosting||!t.grounded||r>t.walkSpeed*1.5,s=r>1?Math.atan2(-t.right,t.forward):0,c=1;Math.abs(s)>Math.PI*.6&&(s=cy(s+Math.PI),c=-1);let l=o||!t.grounded?0:ay(1-i*4,0,1);e.still+=(l-e.still)*sy(l?5:12,n),e.breath+=n*(1.5+a),e.lower.rotation.y+=cy(ay(s,-1.1,1.1)+m9.hip*e.still-e.lower.rotation.y)*sy(10,n);let u=e.phase,d=.62,f=(3.2+5.2*i)*(t.tempo??1);if(t.scale){let n=(e.gait.thigh+e.gait.shin+e.gait.meta)*t.scale,a=e=>r*Math.PI/(2*n*Math.sin(e*Math.max(.15,i)));a(d)>14&&(d=1),f=Math.min(26,a(d))}o||(e.phase+=n*c*f*+(i>.05));let p=!o&&i>.2&&Math.floor(u/Math.PI)!==Math.floor(e.phase/Math.PI);p&&(e.crouchVel+=5.5*a),e.crouchVel+=(-e.crouch*130-e.crouchVel*13)*n,e.crouch=ay(e.crouch+e.crouchVel*n,-.25,1);let m=sy(14,n),{gait:h}=e,g=oy(p9.idle,p9.aim,e.arms?e.aim:.6)*(h.meta?.86:1),_=(n,r,s,c)=>{let l=Math.sin(e.phase+r),u=Math.max(0,Math.cos(e.phase+r)),f=-.28-l*d*i,p=.55+u*.85*i;o&&(f=t.grounded?-.5+s*.28:-.15+s*.22,p=t.grounded?.95:.7);let _=h9(h,c,g);f=oy(f+h.bend.thigh,_.thigh,e.still)-e.crouch*.95-a*.3,p=oy(p+h.bend.shin,_.shin,e.still)+e.crouch*1.75+a*.58,n.thigh.rotation.y+=(_.turn*e.still-n.thigh.rotation.y)*m,n.thigh.rotation.z+=(_.open*e.still-n.thigh.rotation.z)*m,n.thigh.rotation.x+=(f-n.thigh.rotation.x)*m,n.shin.rotation.x+=(p-n.shin.rotation.x)*m;let v=n.thigh.rotation.x,y=v+n.shin.rotation.x,b=h.bend.foot-y,x=t.grounded?b:oy(b,.5,.7);return n.foot.rotation.x=x,(n.toe??n.foot).rotation.z=-n.thigh.rotation.z,n.toe&&(n.toe.rotation.x=-h.bend.foot),h.thigh*Math.cos(v)+h.shin*Math.cos(y)+h.meta*Math.cos(h.bend.foot)},v=Math.max(_(e.legR,0,1,`R`),_(e.legL,Math.PI,-1,`L`))+h.sole;e.parts.legs.position.y=v,e.upper.position.y=v+h.rise+Math.sin(e.breath)*.035*e.still;let y=o?.3:.1,b=ay(t.forward/46,-1,1)*y+a*.13,x=ay(t.right/46,-1,1)*y;if(e.root.rotation.x+=(b-e.root.rotation.x)*sy(8,n),e.root.rotation.z+=(x-e.root.rotation.z)*sy(8,n),e.skirt){let r=ay(t.forward/60,-.12,1)*.5+Math.sin(e.phase*2)*.03*i;e.skirt.rotation.x+=(r-e.skirt.rotation.x)*sy(5,n)}e.recoilR*=1-sy(16,n),e.recoilL*=1-sy(7,n);let S=Math.sin(e.phase)*(.05+a*.09)*i*!o,C=e.still*(1-e.aim*.75);e.arms&&(e.upper.rotation.x=(m9.lean+Math.sin(e.breath-.6)*.012)*C),e.upper.rotation.y=S+m9.twist*-.6*C-e.recoilL*.12+e.recoilR*.03;let{arms:w}=e;if(w){let r=t.aiming===!1?0:1;e.aim+=(r-e.aim)*sy(r?22:5,n);let a=Math.sin(e.phase)*.07*i*(1-e.aim)*!o;u9(w.R,e.aim,-t.pitch*e.aim-e.recoilR*.06+a),u9(w.L,e.aim,-t.pitch*e.aim-e.recoilL*.3-a)}else e.parts.armR.rotation.x=-t.pitch-e.recoilR*.1,e.parts.armL.rotation.x=-t.pitch-e.recoilL*.35;return e.parts.head.rotation.x=-t.pitch*.7-m9.lean*.6*C,e.parts.head.rotation.y=(m9.twist*.6+Math.sin(e.breath*.31)*.09)*C,p}var _9=v7,v9=235,y9=e=>{let t=!1;return e.traverse(e=>t||=e instanceof fc),t},b9=new R(`#ffffff`),x9=new R(`#5a4a40`),S9=new R(`#ff7a2b`),C9=nx(),w9=new xs({color:`#ff8a3a`}),T9=new L,E9=.12,eS=class{scene;fx;debris;enemy;mech;get scale(){return x2(this.enemy).scale}flash=Object.fromEntries(y2.map(e=>[e,0]));stumps=[];tint=new R;sag=0;reel={x:0,z:0,vx:0,vz:0};gush=0;wounds;seen={};shot=new Set;constructor(e,t,n,r){this.scene=e,this.fx=t,this.debris=n,this.enemy=r,this.reset()}dispose(){this.scene.remove(this.mech.root),lx(this.mech.root)}reset(){this.mech&&(this.scene.remove(this.mech.root),lx(this.mech.root)),this.mech=n9(_9[this.enemy.type]);let e=py(this.enemy.id*7919+this.enemy.group*131+5);this.mech.root.scale.setScalar(this.scale*(.96+e()*.08)),this.tint.setHSL(.02+e()*.13,.1+e()*.28,.74+e()*.22);for(let t of Object.values(this.mech.plates))for(let n of t)e()<E9&&n.removeFromParent();this.mech.root.rotation.order=`YXZ`,this.stumps=[],this.sag=this.gush=0,Object.assign(this.reel,{x:0,z:0,vx:0,vz:0}),this.wounds=new t9(this.mech.root),this.seen={...this.enemy.parts},this.scene.add(lb(this.mech.root))}wound(e,t,n,r){this.shot.add(e);let i=S7(r),a=this.wounds.strike(t,n,i,this.mech.parts[e])??this.wounds.strike(t,n,i),o=i>.45;if(a&&(o||Math.random()<.3)&&this.debris.chips(a,n,this.mech.spec.colors.main,o?6:1,Math.max(.4,i*1.1)),!a||!o)return;this.fx.spill(a,n,14),this.gush=Math.max(this.gush,.9);let{yaw:s}=this.enemy,c=Math.min(7,2.4+r/90)/Math.max(1,this.scale);this.reel.vx+=(n.x*Math.sin(s)+n.z*Math.cos(s))*c,this.reel.vz-=(n.x*Math.cos(s)-n.z*Math.sin(s))*c}batter(){let e=this.enemy.parts;for(let t of y2){let n=(this.seen[t]??0)-e[t];n>25&&e[t]>0&&!this.shot.has(t)&&this.wounds.batter(Math.min(6,2+Math.round(n/80)),Math.min(.8,S7(n*.5)),this.mech.parts[t]).slice(0,3).forEach(e=>this.debris.chips(e,{x:0,y:-1,z:0},this.mech.spec.colors.main,1,.6)),this.seen[t]=e[t]}this.shot.clear()}hit(e,t){this.flash[e]=Math.max(this.flash[e],t?1:.45),t&&(this.mech.crouchVel+=3)}shed(e,t,n){let r=this.mech.plates[e],i=r.length;for(let e of r.slice(Math.ceil(i*(t-1)/2),Math.ceil(i*t/2)))e.parent&&(e.getWorldPosition(T9),this.fx.hit({...T9},n,!0),this.debris.throw(e,{x:n.x*8+this.r(9),y:11+Math.random()*9,z:n.z*8+this.r(9)},9,.7,18))}r(e){return(Math.random()-.5)*2*e}stump(e,t,n,r,i){let a=new na;a.position.set(t,n,r),a.add(sx([V(`#1a1614`,.8,.8,.8,0,0,0,.7),V(`#4a3c33`,.9,.22,.25,i*.4,.15,.2),V(`#4a3c33`,.6,.18,.2,i*.35,-.2,-.2),V(`#b5452a`,.12,1,.12,i*.55,-.55,.12),V(`#c9a23a`,.1,.75,.1,i*.45,-.45,-.18)],C9));let o=new fc(new ml(.35,.4,.45),w9);o.position.x=i*.32,a.add(o),e.add(lb(a)),this.stumps.push({obj:a,next:0})}break(e,t){let n=this.mech,r=this.enemy.yaw,[,i]=n.spec.torso,a=e===`armR`?-1:1,o={x:Math.cos(r)*a,z:-Math.sin(r)*a},s=e===`legs`?n.legL.thigh:n.parts[e];s.getWorldPosition(T9),this.fx.burst({...T9},t,1.3*Math.sqrt(this.scale)),this.fx.spill({...T9},t,34),this.debris.chips({...T9},t,n.spec.colors.main,9,.9*Math.min(1.6,this.scale)),this.wounds.batter(5,.75*Math.min(1.5,this.scale)),this.gush=1.8,this.reel.vx+=3*(Math.random()<.5?-1:1),this.reel.vz+=a*4,e===`legs`?(this.debris.throw(s,{x:o.x*9+t.x*6,y:9,z:o.z*9+t.z*6},5,7),this.stump(n.parts.legs,n.spec.hipWidth,0,0,1),this.sag=1):e===`head`?(this.debris.throw(s,{x:t.x*13+this.r(4),y:19,z:t.z*13+this.r(4)},11,5),this.stump(n.upper,0,i*1.05,.1,0)):(this.debris.throw(s,{x:o.x*11+t.x*8,y:14,z:o.z*11+t.z*8},6,9),this.stump(n.upper,a*n.spec.shoulderWidth*.75,i*.8,0,a)),n.crouchVel+=9}explode(){let e=this.mech;e.parts.core.getWorldPosition(T9);let t={x:T9.x,y:T9.y+1.5,z:T9.z};this.fx.burst(t,{x:0,y:1,z:0},this.scale<.8?.55:2.1*Math.min(this.scale,1.8)),this.fx.ring({x:t.x,y:this.enemy.pos.y,z:t.z},Math.round(34*this.scale),26*this.scale,3.4);let n=[];for(let t of y2)for(let r of e.plates[t])this.attached(r)&&n.push(r);for(let t of[e.parts.head,e.parts.armR,e.parts.armL,e.legL.thigh,e.legR.thigh,e.parts.core])this.attached(t)&&y9(t)&&n.push(t);for(let t of n){let n=t===e.parts.core;this.debris.throw(t,{x:this.r(n?3:17),y:n?7:10+Math.random()*16,z:this.r(n?3:17)},n?1.6:8,(n?20:4+Math.random()*5)*Math.min(1,this.scale),this.scale<.8?14:26)}this.stumps=[],e.root.visible=!1}bisect(e,t,n,r){let i=this.mech;i.root.visible=!0,i.parts.core.getWorldPosition(T9);let a={x:T9.x,y:T9.y+1.1*this.scale,z:T9.z};n.cut(i.root,a,e,t,r,this.scale),this.fx.spill(a,e,26),this.stumps=[],i.root.visible=!1}attached(e){let t=e;for(;t&&t!==this.mech.root;)t=t.parent;return t===this.mech.root}update(e,t,n,r){let i=this.enemy,a=this.mech;if(i.mode===`dead`)return!1;if(i.arrive>0&&Math.hypot(r.x-i.pos.x,r.z-i.pos.z)<v9){let e=Math.min(1,i.arrive*1.6);for(let t=0;t<2;t++)this.fx.sparks.emit({x:i.pos.x+this.r(this.scale),y:i.pos.y+.5,z:i.pos.z+this.r(this.scale),vx:this.r(2),vy:-18-22*e,vz:this.r(2),size:(.9+Math.random()*.6)*this.scale,grow:.2,life:.12+.16*e,color:t?`#ffb45a`:`#fff0c0`})}this.batter(),this.wounds.update(e);let o=Math.sin(i.yaw),s=Math.cos(i.yaw);a.root.position.set(i.pos.x,i.pos.y,i.pos.z),a.root.rotation.y=i.yaw;let c=Math.hypot(r.x-i.pos.x,r.z-i.pos.z);if(a.root.visible=c<v9,!a.root.visible)return!1;let l=!x2(i).parts.legs||S2(i,`legs`),u=g9(a,{forward:i.vel.x*o+i.vel.z*s,right:-i.vel.x*s+i.vel.z*o,walkSpeed:x2(i).speed,grounded:i.air<.3&&i.arrive<=0,boosting:!1,scale:this.scale,pitch:i.mode===`fight`?Math.atan2(r.y,c):0},e);i.air>.3&&(a.root.rotation.x=Math.sin(t*2.3+i.id)*.3-.15,a.root.rotation.z=Math.cos(t*1.7+i.id)*.35),this.sag>0&&(a.root.rotation.z=-.2+Math.sin(t*3)*.03,a.parts.legs.position.y-=1.1,a.upper.position.y-=1.1);let d=this.reel;if(d.vx+=(-d.x*70-d.vx*9)*e,d.vz+=(-d.z*70-d.vz*9)*e,d.x=Math.max(-.5,Math.min(.5,d.x+d.vx*e)),d.z=Math.max(-.5,Math.min(.5,d.z+d.vz*e)),a.upper.rotation.x=d.x,a.upper.rotation.z=d.z,this.gush>0){this.gush-=e;let t=this.wounds.vent();if(t)for(let e=0;e<3;e++)this.fx.sparks.emit({x:t.x,y:t.y,z:t.z,vx:this.r(9),vy:3+Math.random()*9,vz:this.r(9),size:.34,grow:.3,life:.45,color:e?`#ffb347`:`#fff6d8`,gravity:32})}for(let e of[`armR`,`armL`,`head`]){let n=S2(i,e)?Math.max(0,.5-n4(i,e))*2:0;if(!n)continue;let r=e===`armR`?-1:e===`armL`?1:.6;a.parts[e].rotation.x+=n*(.3+Math.sin(t*7+i.id)*.06),a.parts[e].rotation.z=r*n*(.26+Math.sin(t*5+i.id)*.05)}for(let r of y2){this.flash[r]*=1-sy(14,e);let o=x2(i).parts[r]?1-n4(i,r):0,s=a.materials[r];s.color.copy(this.tint).lerp(x9,o*.75),s.emissive.copy(S9);let c=r===n?.16+Math.sin(t*9)*.08:0;r===`armR`&&i.charge>0&&(c=.25+.75*(1-i.charge/x2(i).shell.charge)),s.emissiveIntensity=c,this.flash[r]>.02&&(s.emissive.lerp(b9,this.flash[r]),s.emissiveIntensity=Math.max(c,this.flash[r]*.9)),S2(i,r)&&o>.5&&Math.random()<e*9*o&&(a.parts[r].getWorldPosition(T9),this.fx.puffs(T9,1,.8,.8,`#4a4541`,1))}for(let t of this.stumps)if(t.next-=e,!(t.next>0)){t.next=.1+Math.random()*.5,t.obj.getWorldPosition(T9),this.fx.puffs(T9,1,1,.9,`#2e2b29`,1.4);for(let e=0;e<6;e++)this.fx.sparks.emit({x:T9.x,y:T9.y,z:T9.z,vx:this.r(8),vy:this.r(6)+3,vz:this.r(8),size:.28,grow:.3,life:.4,color:`#9fe8ff`,gravity:30})}return u&&l}},tS=v7,nS=1.05,rS={mat:`#ffe08a`,part:`#ff9ef0`,chip:`#8ff0ff`},iS={mat:`#c9b88a`,part:`#ff9ef0`,chip:`#4fe3ff`},aS={portal:`#ffd34d`,site:`#5ff0c8`,empty:`#c9c4b0`};function oS(e,t,n,r){let i=new fc(new gl(t,t,n,10,1,!0).translate(0,n/2,0),new nf({transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{color:{value:new R(e)},strength:{value:r}},vertexShader:`varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`varying float h; uniform vec3 color; uniform float strength; void main(){ gl_FragColor = vec4(color, (1.0 - h) * (1.0 - h) * strength); }`}));return i.name=`beam`,i.layers.set(4),i}var sS={value:new I(.01,.01)};function cS(e,t){let n=e.geometry,r=n.getAttribute(`position`),i=n.getAttribute(`normal`),a=new Map,o=e=>[r.getX(e),r.getY(e),r.getZ(e)].map(e=>e.toFixed(3)).join(),s=new L;for(let e=0;e<r.count;e++){let t=o(e);a.has(t)||a.set(t,new L),a.get(t).add(s.fromBufferAttribute(i,e))}let c=new Float32Array(r.count*3);for(let e=0;e<r.count;e++)s.copy(a.get(o(e))).normalize().toArray(c,e*3);let l=new ls;return l.setAttribute(`position`,r),l.setAttribute(`normal`,new yo(c,3)),new fc(l,new nf({side:1,uniforms:{color:{value:new R(t)},size:sS},vertexShader:`uniform vec2 size;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 way = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy;
        gl_Position.xy += way / max(length(way), 1e-4) * size * gl_Position.w;
      }`,fragmentShader:`uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }`}))}var lS=class{scene;live=new Map;mat=new na().add(sx([V(`#6d6a60`,.9,.5,.7,0,.1,0,.7),V(`#8c5a38`,.4,.4,.9,.35,.3,.2),V(`#a9a188`,.5,.25,.5,-.3,.4,-.15)],nx({emissive:`#ffcf7a`,emissiveIntensity:.22})));marks=null;part=new na;chip=new na;constructor(e){this.scene=e,this.part.add(sx([V(`#e6dfca`,1.5,.9,1.1,0,.4,0,.8),V(`#34393a`,.6,.6,2,0,.4,.5)],nx({emissive:iS.part,emissiveIntensity:.35})),oS(iS.part,.7,26,.75)),this.chip.add(sx([V(`#12343c`,1.1,.2,1.1,0,.9,0),V(`#4fe3ff`,.6,.3,.6,0,.95,0)],nx({emissive:iS.chip,emissiveIntensity:.8})),oS(iS.chip,1.1,60,1));for(let e of[`mat`,`part`,`chip`])this[e].add(cS(this[e].children[0],rS[e]))}load(e,t){this.marks&&(this.scene.remove(this.marks),lx(this.marks)),this.marks=new na;for(let t of e.portals??[])this.pad(t.x,t.z,6,aS.portal,!0);e.site&&this.pad(e.site.x,e.site.z,11,t?aS.site:aS.empty,t),this.scene.add(this.marks)}pad(e,t,n,r,i){let a=new fc(new vd(n-.8,n,40).rotateX(-Math.PI/2),new xs({color:r,transparent:!0,opacity:.8}));a.position.set(e,.12,t);let o=[0,1,2,3].flatMap(a=>{let o=a/4*Math.PI*2+Math.PI/4,s=e+Math.sin(o)*n,c=t+Math.cos(o)*n;return[V(`#454b46`,1,i?5:1.6,1,s,i?2.5:.8,c,.7),V(r,.8,.4,.8,s,i?5.2:1.8,c)]}),s=oS(r,i?1.5:.6,i?110:40,i?.45:.3);s.position.set(e,0,t),this.marks.add(a,sx(o,nx()),s)}update(e,t,n,r){for(let e of this.marks?.children??[])e.name===`beam`&&(e.visible=Math.hypot(e.position.x-t.x,e.position.z-t.z)>16);let i=new Set;for(let t of e){i.add(t.id);let e=this.live.get(t.id);e||(e={obj:this[t.kind].clone(),age:0},e.obj.traverse(e=>e.name!==`beam`&&e.layers.set(3)),this.scene.add(e.obj),this.live.set(t.id,e)),e.age+=n;let a=Math.max(0,Math.sin(Math.min(1,e.age/.55)*Math.PI))*4;e.obj.position.set(t.pos.x,t.pos.y+.5+a+Math.sin(r*3+t.id)*.2,t.pos.z),e.obj.rotation.y=r*1.6+t.id,e.obj.visible=t.life>6||Math.sin(t.life*12)>0}for(let[e,t]of this.live)i.has(e)||(this.scene.remove(t.obj),this.live.delete(e))}},uS={kesa:{time:.19,edge:[-.62,-.78,0],step:`same`,stride:.36,keys:[{fist:[.75,1,-.25],elbow:[1,.1,-.3],blade:[.05,.6,-.8],chest:.75,hip:.35,lean:-.1,roll:.14,low:.93},{fist:[0,.35,2.35],elbow:[.9,-.5,0],blade:[.25,.5,.83],chest:.05,hip:-.15,lean:.2,roll:0,low:.87},{fist:[-.95,-1.35,1.35],elbow:[1,-.1,.4],blade:[-.7,-.45,.5],chest:-.7,hip:-.35,lean:.38,roll:-.14,low:.82},{fist:[-1,-1.35,.85],elbow:[1,-.1,.5],blade:[-.85,-.3,-.3],chest:-.85,hip:-.38,lean:.33,roll:-.12,low:.84}]},back:{time:.18,edge:[.93,.36,0],step:`other`,stride:.32,keys:[{fist:[-1,-.95,.65],elbow:[1,.1,.5],blade:[-.75,-.1,-.65],chest:-.95,hip:-.4,lean:.28,roll:-.08,low:.85},{fist:[0,-.3,2.45],elbow:[.9,-.5,.2],blade:[-.45,0,.9],chest:-.1,hip:.15,lean:.18,roll:0,low:.86},{fist:[1.55,.35,1.75],elbow:[.5,-1,-.1],blade:[.8,.35,.45],chest:.6,hip:.35,lean:.06,roll:.1,low:.9},{fist:[1.7,.4,1.05],elbow:[.4,-1,-.3],blade:[.8,.45,-.35],chest:.78,hip:.38,lean:.03,roll:.12,low:.91}]},sweep:{time:.22,edge:[-1,-.06,0],step:`same`,stride:.5,keys:[{fist:[1.35,.1,-.45],elbow:[.7,-.4,-.8],blade:[.55,.25,-.8],chest:1.1,hip:.5,lean:0,roll:.06,low:.88},{fist:[.35,-.35,2.45],elbow:[.9,-.5,0],blade:[.55,.05,.83],chest:.1,hip:-.2,lean:.26,roll:0,low:.76},{fist:[-1.15,-.55,1.55],elbow:[1,0,.4],blade:[-.92,-.02,.35],chest:-.9,hip:-.45,lean:.36,roll:-.05,low:.73},{fist:[-1.2,-.5,.95],elbow:[1,0,.5],blade:[-.75,.05,-.65],chest:-1.12,hip:-.5,lean:.32,roll:-.05,low:.76}]},chop:{time:.2,edge:[-.12,-1,0],step:`same`,stride:.46,keys:[{fist:[.1,2.25,.15],elbow:[.9,.1,.6],blade:[.2,.6,-.77],chest:.55,hip:.25,lean:-.3,roll:.1,low:.97},{fist:[0,1.15,2.2],elbow:[.9,-.4,0],blade:[.05,.8,.6],chest:0,hip:-.1,lean:.24,roll:0,low:.86},{fist:[-.35,-1.2,2.05],elbow:[1,-.2,-.1],blade:[-.1,-.5,.86],chest:-.4,hip:-.25,lean:.62,roll:-.06,low:.7},{fist:[-.35,-1.1,1.95],elbow:[1,-.2,-.1],blade:[-.1,-.4,.91],chest:-.42,hip:-.25,lean:.56,roll:-.06,low:.73}]},rise:{time:.2,edge:[.87,.5,0],step:`same`,stride:.52,keys:[{fist:[-.95,-1.35,.55],elbow:[1,-.1,.5],blade:[-.85,-.3,-.42],chest:-.95,hip:-.35,lean:.42,roll:-.06,low:.78},{fist:[0,-.45,2.4],elbow:[.9,-.6,.1],blade:[-.4,-.15,.9],chest:-.1,hip:.1,lean:.24,roll:0,low:.78},{fist:[1.35,1.1,1.65],elbow:[.4,-1,0],blade:[.65,.65,.4],chest:.7,hip:.35,lean:.02,roll:.14,low:.82},{fist:[1.45,1.2,1.1],elbow:[.3,-1,-.2],blade:[.6,.78,-.2],chest:.88,hip:.4,lean:-.02,roll:.16,low:.84}]}},dS=(e,t)=>new L(e[0]*t,e[1],e[2]),fS=new Map,{lerp:pS,clamp:mS}=nr;function hS(e,t,n,r=n,i=r){return{fist:e.fist.clone().lerp(t.fist,n),elbow:e.elbow.clone().lerp(t.elbow,n),weapon:e.weapon.clone().slerp(t.weapon,n),chest:pS(e.chest,t.chest,r),hip:pS(e.hip,t.hip,i),lean:pS(e.lean,t.lean,r),roll:pS(e.roll,t.roll,r),low:pS(e.low,t.low,i)}}var gS=7.4,_S=.16,vS=.1,yS=.34,bS=.2,xS=40,SS=new L(0,-1,0),CS={art:[[.12,.4,.95],[.35,.68,1]],steel:[[.62,.6,.56],[.96,.93,.84]],heavy:[[.75,.26,.07],[1,.72,.34]]},wS=class{blade=new na;state=`off`;stroke={move:`rise`,side:`R`,color:`art`,span:[1,8]};t=0;grown=0;now=null;from=null;weight=0;trail=[];sweep;pos=new Float32Array(240);col=new Float32Array(240);constructor(e){let t=(e,t,n,r)=>{let i=new gl(e,e*.55,r,4,1).rotateY(Math.PI/4).scale(t/e,1,1).translate(0,-r/2,0),a=i.getAttribute(`position`);for(let t=0;t<a.count;t++)a.getY(t)<-r*.99&&a.setXYZ(t,a.getX(t)*.1,a.getY(t),a.getZ(t)*.1+e*.5);return new fc(i,new xs({color:n,fog:!1,side:2}))};this.blade.add(t(.46,.12,`#7fc4ff`,gS),t(.24,.17,`#ffffff`,gS*.93)),this.blade.traverse(e=>e.layers.set(3));let n=new ls;n.setAttribute(`position`,new yo(this.pos,3)),n.setAttribute(`color`,new yo(this.col,3));let r=[];for(let e=0;e<39;e++)r.push(e*2,e*2+1,e*2+2,e*2+1,e*2+3,e*2+2);n.setIndex(r),this.sweep=new fc(n,new xs({vertexColors:!0,side:2,fog:!1})),this.sweep.frustumCulled=!1,this.sweep.layers.set(3),e.add(this.sweep)}ready(e){this.from=this.state!==`off`&&e.side===this.stroke.side?this.now:null,e.side!==this.stroke.side&&(this.weight*=.5),this.state=`ready`,this.stroke=e,this.t=this.grown=0}strike(e,t){this.state===`ready`&&e.arms&&(this.state=`swing`,this.grown=1,this.t=0,t&&this.advance(e,uS[this.stroke.move].time*.5))}get waiting(){return this.state===`ready`&&this.stroke.wind===void 0}clear(){this.state=`off`,this.now=null,this.weight=0,this.trail=[],this.blade.visible=this.sweep.visible=!1}shape(){let{move:e,side:t,wind:n}=this.stroke,r=function(e,t){let n=e+t,r=fS.get(n);if(!r){let i=t===`L`?1:-1,a=uS[e];r=a.keys.map(e=>({fist:dS(e.fist,i),elbow:dS(e.elbow,i),weapon:function(e,t,n){let r=dS(t,1).normalize(),i=new L(0,0,1).cross(dS(e.edge,1)).normalize().cross(r).normalize();r.x*=n,i.x*=n;let a=i.negate();return new rr().setFromRotationMatrix(new Er().makeBasis(new L().crossVectors(a,r),a,r))}(a,e.blade,i),chest:e.chest*i,hip:e.hip*i,lean:e.lean,roll:-e.roll*i,low:e.low})),fS.set(n,r)}return r}(e,t);if(this.state===`ready`){let e=Math.min(1,this.t/(Math.max(.1,n??.12)*.8)),t=hS(this.from??r[0],r[0],e*e*(3-2*e),Math.sin(e*Math.PI/2));return t.chest*=1+.1*Math.min(1,this.t/(n??.4)),t}let{time:i}=uS[e];if(this.t<i){let e=this.t/i;return function(e,t){let n=e=>{let t=mS(e,0,1)*2;return t<1?{i:0,t}:{i:1,t:t-1}},r=n(t),i=hS(e[r.i],e[r.i+1],r.t);i.fist=new El([e[0].fist,e[1].fist,e[2].fist],!1,`centripetal`).getPoint(mS(t,0,1));let a=(r,i)=>{let a=n(t+i*Math.sin(Math.PI*mS(t,0,1)));return pS(e[a.i][r],e[a.i+1][r],a.t)};return i.chest=a(`chest`,.14),i.lean=a(`lean`,.1),i.roll=a(`roll`,.1),i.hip=a(`hip`,.24),i.low=a(`low`,.2),i}(r,e<.5?2*e*e*(.5+e):.5+(1-(2-2*e)**1.7)/2)}let a=1-(1-Math.min(1,(this.t-i)/_S))**2;return hS(r[2],r[3],a)}pose(e,t){let{side:n}=this.stroke,r=this.weight,i=this.now=this.shape(),{upper:a,lower:o}=e,s=a.quaternion.clone();a.rotation.y+=(i.chest-a.rotation.y)*r,a.rotation.x+=(i.lean-a.rotation.x)*r,a.rotation.z=i.roll*r;let c=e.arms;d9(c[n],c[n].reach(i.fist,i.elbow,i.weapon),r);let{head:l}=e.parts;l.rotation.y+=(-i.chest*.8-l.rotation.y)*r,l.rotation.x-=i.lean*.6*r;let u=c[n===`L`?`R`:`L`];if(u.hold===`axe`)d9(u,u.rest,r);else if(u.hold===`sword`){let e=n===`L`?-1:1,t=new rr().setFromUnitVectors(new L(0,0,1),new L(.45*e,-.18,-.87).normalize());d9(u,u.reach(new L(.85*e,-1.75,-.55),new L(.5*e,.2,-1),t),r)}else{let e=a.quaternion.clone().invert().multiply(s);u.shoulder.quaternion.premultiply(new rr().slerp(e,.85))}o.rotation.y+=(i.hip-o.rotation.y)*r,t&&function(e,t,n,r){let i=e.gait,a=[`L`,`R`].map(a=>{let o=a===`L`?e.legL:e.legR,s=h9(i,a,n*(i.meta?.86:1),t[a]);o.thigh.rotation.x+=(s.thigh-o.thigh.rotation.x)*r,o.thigh.rotation.y+=(s.turn-o.thigh.rotation.y)*r,o.thigh.rotation.z+=(s.open-o.thigh.rotation.z)*r,o.shin.rotation.x+=(s.shin-o.shin.rotation.x)*r;let c=o.thigh.rotation.x,l=c+o.shin.rotation.x;return o.foot.rotation.x=i.bend.foot-l,(o.toe??o.foot).rotation.z=-o.thigh.rotation.z,i.thigh*Math.cos(c)+i.shin*Math.cos(l)+i.meta*Math.cos(i.bend.foot)}),o=Math.max(...a)+i.sole,s=e.parts.legs.position.y-o;e.parts.legs.position.y=o,e.upper.position.y-=s}(e,this.feet(),i.low,r*this.footing)}feet(){let{move:e,side:t}=this.stroke,{step:n,stride:r}=uS[e],i=n===`same`==(t===`L`)?`L`:`R`,a=e=>e===i?{fore:r,out:.1,turn:.1}:{fore:-r*.95,out:.16,turn:.75};return{L:a(`L`),R:a(`R`)}}get footing(){if(this.state===`swing`)return 1;let{wind:e}=this.stroke;return e?Math.min(1,Math.max(0,this.t/e-.35)/.65):.6}advance(e,t){let n=Math.max(1,Math.ceil(t/.007)),{x:r,y:i,z:a}=e.upper.rotation,{time:o}=uS[this.stroke.move],[s,c]=this.stroke.span,l=e.arms[this.stroke.side];for(let r=0;r<n;r++){if(this.t+=t/n,this.t>o+_S*.4)continue;let i=this.shape();e.upper.rotation.set(i.lean,i.chest,i.roll),d9(l,l.reach(i.fist,i.elbow,i.weapon),1),e.root.updateWorldMatrix(!0,!0),this.trail.unshift({a:l.grip.localToWorld(new L(0,0,s)),b:l.grip.localToWorld(new L(0,0,c)),age:t/n*(n-1-r)})}e.upper.rotation.set(r,i,a)}update(e,t,n=!0){if(!e.arms)return;for(let e of this.trail)e.age+=t;let{time:r}=uS[this.stroke.move];this.state===`swing`?this.advance(e,t):this.state===`ready`&&(this.t+=t,this.grown=Math.min(1,this.grown+t/.12),this.stroke.wind!==void 0&&this.t>this.stroke.wind+.1&&this.strike(e,!1)),this.trail=this.trail.filter(e=>e.age<bS).slice(0,xS);let i=this.t-r-_S-vS;if(this.state===`swing`&&i>0){let e=Math.min(1,i/yS);this.weight=1-e*e*(3-2*e),e>=1&&(this.state=`off`)}else this.state!==`off`&&(this.weight=this.state===`swing`?1:Math.min(1,this.weight+t/.11));let a=this.state!==`off`;a?this.pose(e,n):(this.now=null,this.weight=0,e.upper.rotation.z=0);let o=this.state===`swing`?Math.max(0,Math.min(1,(this.t-r-_S)/.12)):0,s=this.grown*(1-o);if(this.blade.visible=a&&!!this.stroke.art&&s>.02,this.blade.visible){let{grip:t}=e.arms[this.stroke.side];this.blade.parent!==t&&t.add(this.blade),this.blade.position.set(0,0,.5),this.blade.quaternion.setFromUnitVectors(SS,new L(0,0,1)),this.blade.scale.set(1,s,1)}this.sweep.visible=this.trail.length>1,this.sweep.visible&&this.draw()}draw(){let{trail:e,pos:t,col:n}=this,[r,i]=CS[this.stroke.color],a=new L;e.forEach((e,o)=>{let s=e.age/bS;a.lerpVectors(e.a,e.b,Math.min(.99,.35+s*.65)).toArray(t,o*6),e.b.toArray(t,o*6+3);let c=(1-s)**2;n.set(r,o*6),n.set(i.map(e=>e+(1-e)*c),o*6+3)});let o=this.sweep.geometry;o.setDrawRange(0,(e.length-1)*6),o.getAttribute(`position`).needsUpdate=o.getAttribute(`color`).needsUpdate=!0}},TS=9;function ES(e,t,n,r){let i=(e,t)=>{for(let n=1;n<t.length-1;n++)for(let r of[t[0],t[n],t[n+1]])for(let t=0;t<TS;t++)e.push(r[t])};if(t.every(e=>e>=0))return i(n,e);if(t.every(e=>e<=0))return i(r,e);let a=[],o=[];for(let n=0;n<3;n++){let r=(n+1)%3;if(t[n]>=0&&a.push(e[n]),t[n]<=0&&o.push(e[n]),t[n]*t[r]<0){let i=t[n]/(t[n]-t[r]),s=e[n].map((t,n)=>t+(e[r][n]-t)*i);a.push(s),o.push(s)}}i(n,a),i(r,o)}function eC(e){let t=e.length/TS,n=new ls;return[`position`,`normal`,`color`].forEach((r,i)=>{let a=new Float32Array(t*3);for(let n=0;n<t;n++)for(let t=0;t<3;t++)a[n*3+t]=e[n*TS+i*3+t];n.setAttribute(r,new yo(a,3))}),n}var tC=1,nC=14,rC=.12,iC=.5,aC=class{scene;fx;onThud=(e,t)=>{};pairs=[];constructor(e,t){this.scene=e,this.fx=t}cut(e,t,n,r,i,a){let o=new L(t.x,t.y,t.z),s=new L(n.x,0,n.z).normalize(),c=new L(-s.z,0,s.x),l=c.clone().multiplyScalar(-Math.cos(r)).add(new L(0,-Math.sin(r),0));l.y>0&&l.negate();let u=c.clone().multiplyScalar(-Math.sin(r)).add(new L(0,Math.cos(r),0)),d={value:1},f=function(e){let t=nx({side:2});return t.customProgramCacheKey=()=>`cut`,t.onBeforeCompile=t=>{t.uniforms.heat=e,t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float heat;`).replace(`#include <color_fragment>`,`#include <color_fragment>
if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.09, 0.08, 0.075);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
if (!gl_FrontFacing) totalEmissiveRadiance += mix(vec3(0.9, 0.16, 0.03), vec3(1.0, 0.72, 0.4), heat) * heat;`)},t}(d),[p,m]=function(e,t,n){let r=[],i=[],a=new L,o=new L,s=new L,c=new or;return e.updateWorldMatrix(!0,!0),e.traverse(e=>{if(!(e instanceof fc))return;let l=e.geometry,u=e.material,d=l.getAttribute(`position`),f=l.getAttribute(`normal`),p=u.vertexColors?l.getAttribute(`color`):null,m=l.getAttribute(`plate`),h=u.userData.scars;c.getNormalMatrix(e.matrixWorld);let g=l.index?l.index.count:d.count;for(let _=0;_<g;_+=3){let g=[],v=[];o.set(0,0,0);let y=!1;for(let r=0;r<3;r++){let i=l.index?l.index.getX(_+r):_+r;a.fromBufferAttribute(d,i),o.addScaledVector(a,1/3),y||=!!m&&m.getX(i)>.5,a.applyMatrix4(e.matrixWorld).sub(t),s.fromBufferAttribute(f,i).applyMatrix3(c).normalize();let{r:h,g:b,b:x}=u.color;g.push([a.x,a.y,a.z,s.x,s.y,s.z,h*(p?p.getX(i):1),b*(p?p.getY(i):1),x*(p?p.getZ(i):1)]),v.push(a.dot(n))}let b=!1;for(let e=0;h&&e<h.count.value;e++){let t=h.wound.value[e];b||=Math.hypot(t.x-o.x,t.y-o.y,t.z-o.z)<t.w}if(!(b&&y)){if(b)for(let e of g)for(let t=6;t<9;t++)e[t]*=.5;ES(g,v,r,i)}}}),[eC(r),eC(i)]}(e,o,u),h=(e,t)=>{e.translate(o.x-t.x,o.y-t.y,o.z-t.z);let n=new fc(e,f);n.castShadow=n.receiveShadow=!0;let r=lb(new na().add(n));return r.position.copy(t),this.scene.add(r),r};p.computeBoundingBox();let g=p.boundingBox.getCenter(new L).add(o),_=Math.abs(r)>tC,v=_?Math.sign(r):-Math.sign(l.dot(c))||1,y=new L(t.x,i,t.z),b=y.clone().addScaledVector(c,v*a*1.1);this.pairs.push({top:h(p,_?y.clone().addScaledVector(c,-v*a*1.1):g),low:h(m,b),heat:d,mat:f,t:0,slope:l,axis:s.clone().multiplyScalar(v),side:c.clone().multiplyScalar(v),vel:new L,fall:0,floor:i,size:a,landed:_,down:!1,open:_}),this.pairs.length>10&&this.drop(this.pairs.shift());for(let e=0;e<46;e++){let t=(Math.random()-.5)*6*a,n=o.clone().addScaledVector(l,t),r=10+Math.random()*26;this.fx.sparks.emit({x:n.x,y:n.y,z:n.z,vx:s.x*r-l.x*8,vy:2+Math.random()*9-l.y*8,vz:s.z*r-l.z*8,size:.3+Math.random()*.3,grow:.2,life:.25+Math.random()*.5,color:e%3?`#ffb347`:`#eaf6ff`,gravity:26})}}clear(){this.pairs.forEach(e=>this.drop(e)),this.pairs=[]}drop(e){for(let t of[e.top,e.low])this.scene.remove(t),lx(t);e.mat.dispose()}update(e){this.pairs=this.pairs.filter(t=>{t.t+=e,t.heat.value=Math.exp(-Math.max(0,t.t-.5)*.9);let n=t.t-rC;if(n>0&&!t.landed){n<iC?(t.vel.copy(t.slope).multiplyScalar(n*13*Math.sqrt(t.size)),t.top.rotateOnWorldAxis(t.axis,-e*n*.7)):(t.vel.y-=36*e,t.top.rotateOnWorldAxis(t.axis,-e*1.9)),t.top.position.addScaledVector(t.vel,e);let r=t.floor+1.1*t.size;t.top.position.y<r&&(t.top.position.y=r,t.landed=!0,this.onThud({...t.top.position,y:t.floor},t.size>.9))}if(n>(t.open?0:iC*.8)&&!t.down){if(t.fall=Math.min(Math.PI/2,t.fall+e*((t.open?.6:.3)+t.fall*4)),t.low.setRotationFromAxisAngle(t.axis,t.fall),t.open){t.top.setRotationFromAxisAngle(t.axis,-t.fall);let r=Math.max(0,.6-n)*5*t.size*e;t.low.position.addScaledVector(t.side,r),t.top.position.addScaledVector(t.side,-r)}t.fall>=Math.PI/2&&(t.down=!0,this.onThud({...t.low.position},t.size>.9))}if(t.t>1.1&&t.heat.value>.15&&Math.random()<e*14){let e=Math.random()<.5?t.top:t.low;this.fx.puffs({x:e.position.x,y:e.position.y+(e===t.low?3*t.size*Math.cos(t.fall):0),z:e.position.z},1,.8,.8,`#2e2b29`,1.2)}if(t.t>12)for(let n of[t.top,t.low])n.position.y-=e*1.4;return t.t<nC||(this.drop(t),!1)})}},oC=class{angle=.55;scene=new da;camera=new mp(26,1,1,200);sun=new yp(`#ffefd2`,2.7);model=null;top=8;see=8;wall=new R(`#87928a`);constructor(){let{scene:e,camera:t,sun:n}=this;e.background=this.wall,e.fog=new ua(this.wall,40,90),t.layers.enableAll(),n.castShadow=!0,n.shadow.mapSize.set(1024,1024),n.shadow.normalBias=.04,n.shadow.bias=-.001,Object.assign(n.shadow.camera,{left:-8,right:8,top:8,bottom:-8,far:60});let r=new np(`#dfe6e2`,`#5d564c`,1.9);for(let e of[n,r])e.layers.enableAll();let i=new fc(new hl(60,48).rotateX(-Math.PI/2),new af({color:`#6c746b`})),a=new fc(new gl(3.4,3.6,.3,32),new af({color:`#59615b`}));a.position.y=-.15,i.position.y=-.3,i.receiveShadow=a.receiveShadow=!0,e.add(t,n,n.target,r,i,a)}show(e){this.model&&(this.scene.remove(this.model),lx(this.model)),this.model=lb(e),this.scene.add(e),this.top=Math.max(7,new Ea().setFromObject(e).max.y)}render(e,t,n){let{camera:r,sun:i}=this,{width:a,height:o}=e.getSize(new I);this.see+=(this.top-this.see)*.2;let s=Math.tan(r.fov*Math.PI/360),c=Math.max(this.see*.6/s,this.see*.5/(s*(n.width/n.height)));r.aspect=n.width/n.height,r.setViewOffset(n.width,n.height,-n.left,-n.top,a,o),r.far=c*6;let l=this.scene.fog;l.near=c*1.1,l.far=c*3,r.position.set(Math.sin(this.angle)*c,this.see*.62,Math.cos(this.angle)*c),r.lookAt(0,this.see*.47,0),r.updateProjectionMatrix(),i.position.set(Math.sin(this.angle+.8)*14,20,Math.cos(this.angle+.8)*14);let{cellScale:u}=t;t.cellScale=.95,t.render(this.scene,r),t.cellScale=u}};function sC(e,t,n=()=>{}){let r=null;e.addEventListener(`pointerdown`,t=>{r=t.clientX,e.setPointerCapture(t.pointerId)}),e.addEventListener(`pointermove`,e=>{r!==null&&(t.angle-=(e.clientX-r)*.011,r=e.clientX,n())});for(let t of[`pointerup`,`pointercancel`])e.addEventListener(t,()=>r=null)}var cC={main:.4,sub:.35,accent:.45,frame:.6,metal:1,dark:.25,loot:.7,lootMark:.45},lC=[`main`,`sub`,`accent`,`frame`,`metal`,`dark`,`loot`,`lootMark`];function uC(e,t,n,r){let i=new ls;return i.setAttribute(`position`,new So(e,3)),i.setAttribute(`tone`,new So(t,1)),i.setAttribute(`shade`,new So(n,1)),i=ex(i,r)}function K(e,t,n=14,r=.62){return dC(e,[...t].sort((e,t)=>e.y-t.y),n,r)}function dC(e,t,n,r){let i=t.map(e=>Array.from({length:n},(t,r)=>{let i=(r+.5)/n*Math.PI*2,a=2/(e.e??3.2),o=Math.cos(i),s=Math.sin(i),c=Math.sign(s)*Math.abs(s)**a,l=Math.sign(o)*Math.abs(o)**a,u=l>0?(e.k??0)*Math.max(0,1-Math.abs(c)*1.15):0;return[(e.x??0)+c*e.w/2,e.y,(e.z??0)+l*(l>0?e.f:e.b??e.f)+u]})),a=[],o=[],s=[],c=(e,t,n,r,i)=>{a.push(...e,...t,...n),o.push(r,r,r),s.push(i,i,i)};for(let r=0;r<t.length-1;r++){let a=lC.indexOf(t[r].c??e),o=Math.abs(t[r+1].y-t[r].y)<.045;for(let e=0;e<n;e++){let s=(e+1)%n,l=o&&t[r].c===void 0?.86:1;c(i[r][e],i[r][s],i[r+1][s],a,l),c(i[r][e],i[r+1][s],i[r+1][e],a,l)}}for(let[r,a]of[[0,!1],[t.length-1,!0]]){let o=t[r],s=[o.x??0,o.y,(o.z??0)+(o.f-(o.b??o.f))/2],l=lC.indexOf(a?t[r-1].c??e:o.c??e);for(let e=0;e<n;e++){let t=(e+1)%n;a?c(s,i[r][e],i[r][t],l,.92):c(s,i[r][t],i[r][e],l,.6)}}return uC(a,o,s,r)}function fC(e,t,n=14){let r=[...t].sort((e,t)=>e.y-t.y),i=r[0],a=r[r.length-1],o=(e,t,n)=>({...e,y:t,w:e.w*n,f:e.f*n,b:(e.b??e.f)*n,k:(e.k??0)*n,c:`dark`}),s=a.y-i.y;return dC(e,[o(i,i.y+s*.1,.78),{...i,w:i.w*.93,f:i.f*.93,b:(i.b??i.f)*.93,c:e},{...i,y:i.y+Math.min(.05,s*.08)},...r.slice(1,-1),{...a,y:a.y-Math.min(.05,s*.08)},{...a,w:a.w*.9,f:a.f*.9,b:(a.b??a.f)*.9,k:(a.k??0)*.9,c:`dark`},o(a,a.y-s*.08,.74)],n,.62)}function q(e,t,n,r=[0,0],i=.035,a=null){let o=0;t.forEach(([e,n],r)=>{let[i,a]=t[(r+1)%t.length];o+=e*a-i*n});let s=o<0?[...t].reverse():t,c=s.reduce((e,t)=>e+t[0],0)/s.length,l=s.reduce((e,t)=>e+t[1],0)/s.length,u=e=>s.map(([t,n])=>{let r=Math.hypot(t-c,n-l)||1;return[t-(t-c)/r*e,n-(n-l)/r*e]}),d=([e,t],n)=>[e,t,n-e*e*r[0]-(t-l)*(t-l)*r[1]],f=[],p=[],m=[],h=(e,t,n,r,i)=>{f.push(...e,...t,...n);let a=lC.indexOf(r);p.push(a,a,a),m.push(i,i,i)},g=s.map(e=>d(e,0)),_=s.map(e=>d(e,n-i)),v=u(i*1.4).map(e=>d(e,n)),y=u(i*5).map(e=>d(e,n)),b=s.length,x=d([c,l],n),S=d([c,l],0);for(let t=0;t<b;t++){let n=(t+1)%b;h(g[t],g[n],_[n],e,.72),h(g[t],_[n],_[t],e,.72),h(_[t],_[n],v[n],e,1.16),h(_[t],v[n],v[t],e,1.16),h(v[t],v[n],y[n],e,1),h(v[t],y[n],y[t],e,1),h(y[t],y[n],x,a??e,a?.95:1),h(S,g[n],g[t],`dark`,.8)}return uC(f,p,m,.5)}function pC(e,t,n,r=`x`,i=`dark`){let a=n/2,o=K(e,[{y:-a,w:t*1.5,f:t*.75,e:2,c:i},{y:-a+.012,w:t*1.62,f:t*.81,e:2},{y:-a*.86,w:t*2,f:t,e:2},{y:a*.86,w:t*2,f:t,e:2},{y:a-.012,w:t*1.62,f:t*.81,e:2,c:i},{y:a,w:t*1.5,f:t*.75,e:2}],14,.7);return r===`x`&&o.rotateZ(-Math.PI/2),r===`z`&&o.rotateX(Math.PI/2),o}function mC(e,t,n,r,i=r,a=0){let o=Math.hypot(t[0]-n[0],t[1]-n[1],t[2]-n[2]),s=[K(e,[{y:-o/2,w:r*2,f:r,e:2},{y:o/2,w:i*2,f:i,e:2}],8,1)];return a&&s.push(K(`frame`,[{y:-o/2,w:a*2,f:a,e:2},{y:o*.08,w:a*2,f:a,e:2},{y:o*.12,w:a*1.5,f:a*.75,e:2}],8,1)),_C(yC(s),t,n)}function hC(e,t,n,r,i=.035){let a=new cu(new L(...t),new L((t[0]+n[0])/2+r[0],(t[1]+n[1])/2+r[1],(t[2]+n[2])/2+r[2]),new L(...n)).getPoints(7);return yC(a.slice(1).map((t,n)=>mC(e,a[n].toArray(),t.toArray(),i)))}function gC(e,t,n){let r=Math.hypot(...t),i=K(`frame`,[{y:0,w:n*1.1,f:n*.55,e:2},{y:r*.3,w:n*1.3,f:n*.65,e:2,c:`metal`},{y:r*.36,w:n*1.5,f:n*.75,e:2},{y:r*.9,w:n*2,f:n,e:2,c:`metal`},{y:r,w:n*2,f:n,e:2,c:`dark`},{y:r*.985,w:n*1.6,f:n*.8,e:2,c:`dark`}],14,.7);return i.translate(0,-r/2,0),_C(i,e,[e[0]+t[0],e[1]+t[1],e[2]+t[2]])}function _C(e,t,n){let r=new L(n[0]-t[0],n[1]-t[1],n[2]-t[2]).normalize(),i=new L().crossVectors(r,new L(0,0,1));i.lengthSq()<1e-4&&i.set(1,0,0),i.normalize();let a=new L().crossVectors(i,r);return e.applyMatrix4(new Er().makeBasis(i,r,a).setPosition((t[0]+n[0])/2,(t[1]+n[1])/2,(t[2]+n[2])/2))}var J=(e,t,n,r,i=0,a=0,o=0)=>e.applyMatrix4(new Er().makeRotationFromEuler(new li(i,a,o)).setPosition(t,n,r)),vC=e=>{let t=e.clone().applyMatrix4(new Er().makeScale(-1,1,1));for(let e of Object.keys(t.attributes)){let n=t.getAttribute(e);for(let e=0;e<n.count;e+=3)for(let t=0;t<n.itemSize;t++){let r=n.getComponent(e+1,t);n.setComponent(e+1,t,n.getComponent(e+2,t)),n.setComponent(e+2,t,r)}}return t},yC=e=>T8(e),bC=e=>[e,vC(e)],xC=new mc(new Uint8Array([92,128,196,255]),4,1,ce);xC.minFilter=xC.magFilter=g,xC.needsUpdate=!0;var SC=new Set([`main`,`sub`,`accent`,`loot`,`lootMark`]);function CC(e,t,n){let r=T8(e),i=r.getAttribute(`tone`),a=r.getAttribute(`shade`),o=new Float32Array(i.count*3),s=new Float32Array(i.count),c=new Float32Array(i.count),l=lC.map(e=>new R(t[e]));for(let e=0;e<i.count;e++){let t=i.getX(e),n=a.getX(e),r=l[t];o.set([Math.min(1,r.r*n),Math.min(1,r.g*n),Math.min(1,r.b*n)],e*3),s[e]=cC[lC[t]],c[e]=+!!SC.has(lC[t])}r.setAttribute(`color`,new yo(o,3)),r.setAttribute(`gloss`,new yo(s,1)),r.setAttribute(`plate`,new yo(c,1)),r.deleteAttribute(`tone`),r.deleteAttribute(`shade`);let u=new fc(r,n);return u.castShadow=u.receiveShadow=!0,u}var wC=[`pelvis`,`skirt`,`chest`,`head`,...[`shoulder`,`forearm`,`hand`,`grip`,`thigh`,`shin`,`foot`,`toe`].flatMap(e=>[`${e}L`,`${e}R`])],TC=class{geo={};lights=[];nozzles=[];hold={L:`mount`,R:`mount`};muzzles={L:[0,0,1],R:[0,0,1]};named=new Map;constructor(){for(let e of wC)this.geo[e]=[]}own(e){for(let t of wC)for(let n of this.geo[t])n.userData.seen||(n.userData.slot=e);this.see()}see(){for(let e of wC)for(let t of this.geo[e])t.userData.seen=!0}add(e,...t){this.geo[e].push(...t)}both(e,...t){this.geo[`${e}L`].push(...t),this.geo[`${e}R`].push(...t.map(vC))}glow(e,t,n){this.lights.push({joint:e,p:t,s:n})}jet(e,t){this.nozzles.push({joint:e,p:t},{joint:e,p:[-t[0],t[1],t[2]]})}name(e,t,...n){this.named.set(e,{joint:t,list:n}),this.add(t,...n)}drop(e){let t=this.named.get(e);this.named.delete(e),t&&(this.geo[t.joint]=this.geo[t.joint].filter(e=>!t.list.includes(e)))}},EC={slim:{W:.86,H:1.02,limb:.84,shoulder:.98,hip:.44,thigh:2.05,shin:2.25,upper:1.3,fore:1.3},middle:{W:1,H:1,limb:1,shoulder:1.16,hip:.52,thigh:1.95,shin:2.1,upper:1.28,fore:1.28},heavy:{W:1.26,H:1,limb:1.26,shoulder:1.46,hip:.66,thigh:1.75,shin:1.85,upper:1.25,fore:1.3}},ew=(e,t)=>yC([K(`dark`,[{y:-.3,w:t*2.4,f:t*1.2,e:2},{y:-.27,w:t*2.4,f:t*1.2,e:2,c:`metal`},{y:-.2,w:t*2,f:t,e:2,c:`frame`},{y:.1,w:t*1.6,f:t*.8,e:2}])]).translate(...e),tw={thigh:-.75,shin:1.15,foot:-.32,meta:.62},nw=.86,rw=(e,t)=>e.shin*(t===`reverse`?.72:1),iw=(e,t)=>t===`reverse`?e.shin*tw.meta:0,aw=(e,t)=>.33*e.limb*(t===`pillar`?1.24:1),ow=(e,t,n,r,i,a)=>yC(Array.from({length:e},(e,o)=>{let s=t(o),c=t(o+1);return J(q(o%3==1?`sub`:`main`,[[-s/2,n/2],[s/2,n/2],[c/2,-n/2],[c*.18,-n*.62],[-c*.18,-n*.62],[-c/2,-n/2]],r,[.55/Math.max(.3,s),0]),0,-o*i,o*a)})),sw=(e,t,n)=>{let r=q(e,t,n);return yC([r,vC(r.clone().rotateY(Math.PI))])},cw={head:{cowl:e=>{e.add(`head`,...bC(J(q(`sub`,[[-.34,.42],[-.05,.56],[.27,.4],[.2,.08],[.02,-.3],[-.3,-.24]],.05,[.4,.3]),.235,.24,-.06,0,Math.PI/2-.16,.05)),J(q(`sub`,[[-.24,.42],[.24,.42],[.31,-.1],[.2,-.46],[-.2,-.46],[-.31,-.1]],.05,[.9,.2]),0,.26,-.33,.1,Math.PI),J(q(`main`,[[-.2,0],[.2,0],[.25,.5],[0,.62],[-.25,.5]],.05,[1.4,0]),0,.63,-.34,Math.PI/2+.12,0,0))},helm:e=>{e.add(`head`,fC(`sub`,[{y:.3,w:.54,f:.33,b:.36},{y:.46,w:.48,f:.26,b:.33},{y:.62,w:.24,f:.1,b:.18}],18),J(q(`main`,[[-.27,.02],[-.1,.07],[.1,.07],[.27,.02],[.2,-.05],[-.2,-.05]],.13,[1.3,0]),0,.34,.24,-.35));for(let t=0;t<3;t++)e.add(`head`,J(q(`main`,[[-.26-t*.04,.09],[.26+t*.04,.09],[.3+t*.05,-.09],[-.3-t*.05,-.09]],.04,[1.1,0]),0,.28-t*.12,-.31-t*.06,.28,Math.PI));e.add(`head`,J(q(`accent`,[[-.04,0],[.08,.02],[.24,.4],[.2,1.05],[.08,.5]],.05),.12,.4,.3,-.22,.2),J(q(`metal`,[[-.05,0],[.05,0],[.03,.13],[-.05,.08]],.06),-.17,.42,.3,-.22,-.2))},sensor:e=>{e.add(`head`,J(K(`sub`,[{y:-.3,w:.15,f:.09},{y:.22,w:.2,f:.12},{y:.34,w:.12,f:.07}]),.31,.32,.02,Math.PI/2),J(pC(`metal`,.085,.12,`z`),.31,.32,.36),mC(`metal`,[.32,.4,-.1],[.42,1.25,-.42],.018,.008),mC(`metal`,[.3,.4,-.16],[.33,.95,-.48],.014,.008),mC(`frame`,[.16,.34,-.05],[.3,.33,-.05],.05)),e.glow(`head`,[.31,.32,.425],[.09,.09,.02])},reel:e=>{let t=[pC(`sub`,.26,.5,`x`,`metal`),...bC(J(pC(`accent`,.29,.06,`x`),.2,0,0))];e.add(`chest`,J(yC(t),0,1.2,-.52),...bC(mC(`metal`,[.3,.9,-.4],[.28,1.22,-.52],.05)),mC(`frame`,[0,1.4,-.6],[0,1.95,-.95],.03),J(pC(`metal`,.1,.06,`x`),0,1.98,-.96)),e.add(`head`,J(q(`sub`,[[-.13,0],[.13,0],[.1,.2],[-.1,.2]],.06),0,.42,-.24,.3,Math.PI))}},shoulder:{lames:e=>{let t=J(ow(5,e=>.72+e*.07,.36,.055,.25,.045),.42,.3,0,0,Math.PI/2,.12),n=J(fC(`main`,[{y:-.08,w:.56,f:.46},{y:.14,w:.5,f:.4},{y:.28,w:.28,f:.22}]),.18,.2,0,0,0,.2);e.both(`shoulder`,t,n,mC(`accent`,[.47,.42,-.2],[.47,.42,.2],.035))},wing:e=>{let t=[[-.42,-.32],[-.52,.12],[-.3,.62],[.12,.92],[.46,.4],[.42,-.16],[.06,-.52]];e.both(`shoulder`,J(q(`main`,t,.13,[.22,.12],.05),.4,.22,-.04,0,Math.PI/2,-.22),J(q(`sub`,t.map(([e,t])=>[e*.62,t*.62]),.07,[.3,.12]),.55,.22,-.04,0,Math.PI/2,-.22),J(pC(`metal`,.16,.3),.3,.1,0),J(q(`accent`,[[-.03,.34],[.03,.36],[.03,-.2],[-.03,-.22]],.03),.62,.2,.1,0,Math.PI/2,-.22))},jet:e=>{e.both(`shoulder`,J(fC(`main`,[{y:-.52,w:.5,f:.36,b:.3},{y:-.1,w:.62,f:.42,b:.38},{y:-.07,w:.58,f:.4,b:.36,c:`dark`},{y:-.04,w:.62,f:.42,b:.38},{y:.44,w:.4,f:.24,b:.26,k:.1}],18),.36,.22,-.02,.32,0,-.16),gC([.36,-.24,-.2],[.05,-.32,-.16],.17),gC([.42,.14,-.38],[.04,-.06,-.26],.12),J(q(`accent`,[[-.16,.05],[.16,.05],[.16,-.05],[-.16,-.05]],.03),.68,.3,.02,0,Math.PI/2,-.16),hC(`dark`,[.1,-.1,-.2],[.3,.1,-.36],[0,-.16,-.1]))},shield:(e,t)=>{let n=[[-.46,.95],[.1,1.2],[.56,.82],[.6,-.4],[.2,-1.45],[-.14,-1.5],[-.54,-.5]],r=.5*t.limb,i=(e,t)=>J(e,r+t,-.3,0,0,Math.PI/2,.02);e.add(`shoulderL`,i(q(`main`,n,.13,[.3,.05],.05),0),i(q(`sub`,n.map(([e,t])=>[e*.6,t*.68]),.06,[.3,.05]),.13),i(q(`accent`,[[-.06,.6],[.06,.62],[.06,-.6],[-.06,-.62]],.04),.19),mC(`metal`,[.1,.1,0],[r,.1,0],.09),mC(`metal`,[.1,-.5,0],[r,-.5,0],.07)),e.add(`shoulderR`,J(fC(`sub`,[{y:-.1,w:.5,f:.42},{y:.2,w:.42,f:.34},{y:.34,w:.24,f:.2}]),-.18,.16,0,0,0,-.18))}},chest:{prow:(e,t)=>{let n=t.W;e.add(`chest`,fC(`main`,[{y:.1,w:.98*n,f:.62,b:.3,k:.16},{y:.5,w:1.42*n,f:.8,b:.3,k:.3,e:4},{y:.54,w:1.38*n,f:.77,b:.3,k:.28,e:4,c:`dark`},{y:.58,w:1.42*n,f:.79,b:.3,k:.28,e:4},{y:1.02,w:1.5*n,f:.6,b:.3,k:.1,e:4}],20)),e.add(`chest`,...bC(J(q(`sub`,[[-.2,.17],[.22,.22],[.24,-.08],[-.12,-.2]],.07),.38*n,.78,.74,-.2,.36)),J(q(`accent`,[[-.07,.2],[.07,.2],[.045,-.22],[-.045,-.22]],.05),0,.36,1,.28),...bC(J(q(`main`,[[-.12,.2],[.16,.26],[.2,-.04],[-.12,-.06]],.06),.24*n,1.2,.26,-.3,.3)))},harness:(e,t)=>{let n=t.W,r=[.52*n,1,.42],i=[-.46*n,.12,.6];for(let t=0;t<11;t++){let n=t/10,a=r[0]+(i[0]-r[0])*n,o=r[1]+(i[1]-r[1])*n,s=.56+.28*Math.sin(Math.PI*Math.min(1,n*.9+.14));e.add(`chest`,_C(K(`metal`,[{y:-.11,w:.07,f:.035,e:2},{y:.05,w:.07,f:.035,e:2,c:`accent`},{y:.13,w:.02,f:.01,e:2}],8),[a-.09,o-.11,s],[a+.06,o+.08,s]))}e.add(`chest`,J(K(`sub`,[{y:-.2,w:.3,f:.17},{y:.16,w:.34,f:.19},{y:.2,w:.26,f:.14}]),-.5*n,.02,.36),...bC(hC(`dark`,[.2,.2,.5],[.5*n,.7,.44],[.12,-.08,.12],.03)))},mantle:(e,t)=>{let n=t.W;e.add(`chest`,...bC(J(q(`sub`,[[-.3,.24],[.2,.42],[.36,-.12],[.14,-.5],[-.22,-.34]],.06,[.3,.2]),.4*n,.7,.62,-.16,.42)),...bC(J(q(`main`,[[-.2,-.2],[.14,-.3],[.26,.24],[.05,.46],[-.18,.3]],.05,[.7,0]),.36*n,1.32,.08,-.1,.95,.12)),J(q(`main`,[[-.36*n,-.26],[.36*n,-.26],[.44*n,.3],[.2,.5],[-.2,.5],[-.44*n,.3]],.05,[.5,0]),0,1.28,-.36,.14,Math.PI)),e.add(`chest`,J(pC(`accent`,.075,.08,`z`,`metal`),0,.86,.68))}},waist:{tails:(e,t)=>{let n=t.W;[[1,.5,1.15,.06],[1.5,.62,1.5,0],[2.05,.66,1.25,.09],[2.62,.6,1.75,.02]].forEach(([t,r,i,a],o)=>{let s=o%2?`sub`:`main`,c=J(q(s,[[-r*.34,0],[r*.34,0],[r*.46,-1.15],[-r*.46,-1.15]],.07,[.3,.03]),0,0,0,-.3-o*.06),l=-1.08*Math.cos(.3+o*.06),u=1.08*Math.sin(.3+o*.06)+.03,d=(e,t=0,n=0)=>J(e,0,l+t,u+n,-.2),f=yC([c,d(q(s,[[-r*.48,.05],[r*.48,.05],[r*.52,-i*.6],[r*.1,-i],[-r*.12,-i*.94],[-r*.5,-i*.55]],.06,[.3,.02])),d(q(`accent`,[[-.03,-.1],[.03,-.1],[.02,-i*.62],[-.02,-i*.62]],.03),0,.05),J(pC(`metal`,.07,r*.9,`x`),0,l,u+.01)]).rotateY(t).translate(Math.sin(t)*(.46+a)*n,.12,Math.cos(t)*(.34+a));e.add(`skirt`,f,vC(f))}),e.add(`pelvis`,K(`accent`,[{y:.1,w:.86*n,f:.42},{y:.2,w:.9*n,f:.44},{y:.28,w:.84*n,f:.41}],18),J(q(`metal`,[[-.1,.09],[.1,.09],[.07,-.09],[-.07,-.09]],.05),0,.18,.42))},skirt:(e,t)=>{let n=t.W;for(let[t,r]of[[.42,4],[1.45,4],[2.6,4]]){let i=J(ow(r,e=>.5+e*.05,.27,.045,.19,.035),0,0,0,-.16).rotateY(t).translate(Math.sin(t)*.5*n,.02,Math.cos(t)*.4);e.add(`pelvis`,i,vC(i))}e.add(`pelvis`,K(`sub`,[{y:.06,w:.9*n,f:.44},{y:.24,w:.86*n,f:.42}],18))},pods:(e,t)=>{let n=t.W;e.add(`pelvis`,...bC(J(yC([fC(`sub`,[{y:-.42,w:.3,f:.3},{y:0,w:.36,f:.36},{y:.24,w:.28,f:.28}]),J(q(`accent`,[[-.12,.03],[.12,.03],[.12,-.03],[-.12,-.03]],.03),.18,-.06,0,0,Math.PI/2),J(pC(`metal`,.07,.42,`y`),0,.06,-.38)]),.66*n,-.08,-.1,0,0,.12)))}},back:{boosters:(e,t)=>{e.drop(`backPack`),e.nozzles.length=0,e.jet(`chest`,[.4*t.W,-.3,-1.02]),e.add(`chest`,...bC(yC([J(fC(`main`,[{y:-.66,w:.4,f:.24,b:.3},{y:-.16,w:.5,f:.26,b:.4},{y:-.13,w:.46,f:.24,b:.37,c:`dark`},{y:-.1,w:.5,f:.26,b:.4},{y:.52,w:.34,f:.2,b:.22,k:0}],18),.36*t.W,.72,-.82,.16,0,-.08),gC([.37*t.W,.14,-.86],[.04,-.42,-.16],.2),J(q(`sub`,[[-.12,.3],[.12,.36],[.14,-.2],[-.1,-.26]],.05),.36*t.W,.82,-1.18,.16,Math.PI)]))),e.add(`chest`,...bC(_C(q(`sub`,[[-.12,-.9],[.14,-.7],[.1,.7],[-.02,1],[-.1,.6]],.05),[.55*t.W,.6,-.95],[1.35*t.W,1.25,-1.6])))},feeder:(e,t)=>{let n=t.W,r=Array.from({length:6},(e,t)=>J(pC(`dark`,.09,.54,`z`),Math.sin(t*Math.PI/3)*.35,Math.cos(t*Math.PI/3)*.35,0));e.add(`chest`,J(yC([pC(`sub`,.52,.5,`z`),J(pC(`metal`,.56,.1,`z`),0,0,-.12),pC(`accent`,.2,.62,`z`,`metal`),...r]),-.1*n,.86,-.98),J(K(`main`,[{y:-.3,w:.9*n,f:.2},{y:.16,w:+n,f:.24},{y:.24,w:.86*n,f:.18}]),0,.3,-.72)),e.add(`chest`,...bC(mC(`metal`,[.44*n,.2,-.7],[.4*n,1.5,-.9],.04)),mC(`metal`,[-.4*n,1.5,-.9],[.4*n,1.5,-.9],.04));for(let t=0;t<12;t++){let r=t/11,i=K(t%2?`metal`:`accent`,[{y:-.05,w:.2,f:.05,e:5},{y:.05,w:.2,f:.05,e:5}],8);e.add(`chest`,J(i,.3*n+r*.75*n,1.1-r*r,-.95-Math.sin(r*Math.PI)*.12+r*.5,.2,0,-.5-r))}},rack:(e,t)=>{let n=t.W,r=[[[.5*n,-.1,-.7],[.5*n,1.9,-.8]],[[.5*n,-.1,-1.3],[.5*n,1.7,-1.4]],[[.5*n,-.1,-.7],[.5*n,-.1,-1.3]],[[.5*n,1,-.75],[.5*n,1,-1.35]]];e.add(`chest`,...r.flatMap(([e,t])=>bC(mC(`metal`,e,t,.035))),...[-.1,1].flatMap(e=>[mC(`metal`,[-.5*n,e,-.72],[.5*n,e,-.72],.03),mC(`metal`,[-.5*n,e,-1.34],[.5*n,e,-1.34],.03)]));let i=(e,t,n,r)=>yC([K(e,[{y:-n/2,w:t*.95,f:r/2*.95,e:9},{y:-n*.42,w:t,f:r/2,e:9},{y:-.02,w:t,f:r/2,e:9,c:`dark`},{y:.02,w:t,f:r/2,e:9},{y:n*.42,w:t,f:r/2,e:9},{y:n/2,w:t*.95,f:r/2*.95,e:9}],20)]);e.add(`chest`,J(i(`sub`,.52*n,.6,.56),-.24*n,.24,-1.03),J(i(`accent`,.4*n,.44,.5),.27*n,.16,-1.03),J(i(`main`,.44*n,.34,.5),.24*n,.58,-1.03),J(i(`frame`,.86*n,.5,.52),0,1.3,-1.06),J(K(`sub`,[{y:-.6*n,w:.34,f:.17,e:2},{y:.6*n,w:.34,f:.17,e:2}]),0,1.76,-1.06,0,0,Math.PI/2),...[-.34,.34].map(e=>J(pC(`dark`,.18,.06),e*n,1.76,-1.06)))}},legs:{greave:(e,t)=>{let n=t.limb,r=t.shin,i=(e,t,i)=>q(e,[[-.2,.5],[0,.6],[.2,.5],[.3,-.3],[.38,-.95],[-.38,-.95],[-.3,-.3]].map(([e,i])=>[e*n*t,i*r*.55*(t<1?.8:1)]),i,[.9/n,.02]);e.both(`shin`,J(i(`main`,1,.12),0,-r*.4,.36*n,-.07),J(i(`sub`,.45,.06),0,-r*.4,.36*n+.11,-.07),J(q(`main`,[[-.3,.3],[.26,.36],[.36,-.36],[-.36,-.36]].map(([e,t])=>[e*n,t*r*.5]),.09),.36*n,-r*.74,0,0,Math.PI/2,.06))},heel:(e,t)=>{let n=t.limb,r=t.shin;e.both(`shin`,J(fC(`sub`,[{y:-r*.3,w:.36*n,f:.1,b:.34},{y:0,w:.46*n,f:.12,b:.44},{y:r*.2,w:.3*n,f:.08,b:.2}],16),0,-r*.46,-.42*n,.12),gC([0,-r*.7,-.62*n],[0,-.3,-.16],.17*n),...[-1,1].map(e=>J(q(`accent`,[[-.03,.26],[.03,.3],[.03,-.26],[-.03,-.22]],.03),e*.24*n,-r*.42,-.62*n,0,e*Math.PI/2)))},stolen:(e,t)=>{let n=t.limb,r=t.shin;e.both(`shin`,fC(`loot`,[{y:-r*.94,w:1.12*n,f:.6*n,b:.62*n,e:4},{y:-r*.6,w:+n,f:.52*n,b:.56*n,e:4},{y:-r*.575,w:.93*n,f:.48*n,b:.52*n,e:4,c:`dark`},{y:-r*.55,w:+n,f:.52*n,b:.56*n,e:4},{y:-r*.04,w:.78*n,f:.44*n,b:.42*n,e:4}],18)),e.both(`shin`,J(q(`lootMark`,[[-.2,.34],[.2,.34],[.13,-.42],[-.13,-.42]],.07),0,-r*.42,.5*n,-.08),...bC(mC(`metal`,[.44*n,-r*.1,0],[.56*n,-r*.84,0],.07)))}},armR:{rifle:(e,t)=>{lw(e,t,`R`,yC([K(`frame`,[{y:-.7,w:.14,f:.2,b:.12,e:5},{y:-.3,w:.18,f:.16,b:.2,e:5},{y:.62,w:.2,f:.16,b:.2,e:5},{y:.72,w:.13,f:.09,e:4}],16),fC(`main`,[{y:.1,w:.26,f:.1,b:.25,e:5},{y:.78,w:.24,f:.08,b:.22,e:5},{y:1.2,w:.18,f:.07,b:.14,e:5}],16),K(`metal`,[{y:1.1,w:.11,f:.055,e:2},{y:2,w:.1,f:.05,e:2,c:`dark`},{y:2.03,w:.17,f:.085,e:3},{y:2.32,w:.15,f:.075,e:3}],12),J(q(`sub`,[[-.12,0],[.12,0],[.2,.52],[-.04,.52]],.1),.05,.36,.13,Math.PI/2,0,0),J(pC(`metal`,.055,.5,`y`),0,.3,-.29),J(pC(`dark`,.075,.08,`y`),0,.56,-.29),J(q(`accent`,[[-.03,.2],[.03,.2],[.03,-.2],[-.03,-.2]],.02),-.13,.52,-.08,0,-Math.PI/2)]).rotateX(Math.PI/2).scale(1.12,1.12,1.12),.24,.12,2.6)},sword:(e,t)=>{lw(e,t,`R`,yC([sw(`metal`,[[-.24,.15],[.12,.15],[.12,5],[-.02,5.75],[-.2,5.1]],.09),sw(`main`,[[.1,.2],[.3,.42],[.31,4.8],[-.01,5.85],[.1,5]],.05),J(sw(`accent`,[[-.1,.4],[0,.4],[0,2.1],[-.1,2.3]],.11),0,0,0),K(`frame`,[{y:-.02,w:.86,f:.13,e:4},{y:.2,w:.6,f:.13,e:4}],12),K(`dark`,[{y:-1.05,w:.14,f:.07},{y:0,w:.16,f:.08}],10),K(`metal`,[{y:-1.25,w:.2,f:.1,e:3},{y:-1.02,w:.24,f:.12,e:3}],10)]).rotateY(-Math.PI/2).rotateX(Math.PI/2),0,.42,5.6),e.hold.R=`sword`},smg:(e,t)=>{lw(e,t,`R`,yC([K(`loot`,[{y:-.5,w:.3,f:.2,b:.24,e:5},{y:.3,w:.36,f:.24,b:.28,e:5},{y:.33,w:.32,f:.22,b:.25,e:5,c:`dark`},{y:.36,w:.36,f:.24,b:.28,e:5},{y:.72,w:.26,f:.16,e:5}],16),...bC(K(`metal`,[{y:.6,w:.11,f:.055,e:2,x:.09},{y:1.3,w:.1,f:.05,e:2,x:.09,c:`dark`},{y:1.33,w:.14,f:.07,e:2,x:.09},{y:1.5,w:.13,f:.065,e:2,x:.09}],10)),J(pC(`lootMark`,.3,.3,`x`,`metal`),0,.12,.44),J(q(`frame`,[[-.05,-.3],[.05,-.3],[.05,.3],[-.05,.3]],.05),0,.2,-.36)]).rotateX(Math.PI/2),.3,.3,1.55)},missile:(e,t)=>{dw(e,t,`R`);let n=[fC(`loot`,[{y:-.6,w:.9,f:.5,e:5},{y:.1,w:1.06,f:.58,e:5},{y:.14,w:1,f:.55,e:5,c:`dark`},{y:.18,w:1.06,f:.58,e:5},{y:.72,w:1.02,f:.55,e:5}],20),J(q(`lootMark`,[[-.44,.07],[.44,.07],[.44,-.07],[-.44,-.07]],.03),0,.42,-.57,0,Math.PI)];for(let e of[-.27,.27])for(let t of[-.25,.25])n.push(J(K(`metal`,[{y:.6,w:.42,f:.21,e:2},{y:.84,w:.42,f:.21,e:2,c:`dark`},{y:.845,w:.3,f:.15,e:2,c:`dark`}],12),e,0,t)),n.push(J(K(`lootMark`,[{y:.7,w:.24,f:.12,e:2},{y:.98,w:.05,f:.025,e:2}],10),e,0,t));e.add(`gripR`,yC(n).rotateX(Math.PI/2)),e.muzzles.R=[0,0,1]}},armL:{axe:(e,t)=>{lw(e,t,`L`,yC([K(`frame`,[{y:-2,w:.17,f:.085},{y:4.4,w:.19,f:.095}],10),...[-1,.7,1.9].map(e=>J(K(`dark`,[{y:-.16,w:.26,f:.13,e:3},{y:.16,w:.26,f:.13,e:3}],10),0,e,0)),K(`metal`,[{y:3.25,w:.42,f:.24,e:4},{y:4.55,w:.42,f:.24,e:4}],12),J((e=>yC([sw(`loot`,[[.1,.42],[.62,.62],[1.12,1.12],[1.32,.2],[1.12,-.95],[.62,-.5],[.1,-.36]].map(([t,n])=>[t*e,n*e]),.15),sw(`metal`,[[1.1,1.16],[1.24,1.2],[1.52,.2],[1.24,-1.05],[1.1,-1],[1.3,.2]].map(([t,n])=>[t*e,n*e]),.06)]))(1.25),.05,3.9,0),J(gC([-.75,3.9,0],[-1,0,0],.27),0,0,0),J(K(`sub`,[{y:.1,w:.5,f:.24,e:4},{y:.72,w:.4,f:.2,e:4}],12),0,3.9,0,0,0,Math.PI/2),J(q(`lootMark`,[[-.2,.1],[.2,.1],[.12,-.1],[-.12,-.1]],.5),0,4.2,0)]).rotateY(-Math.PI/2).rotateX(Math.PI/2),0,.1,4.2),e.hold.L=`axe`},cannon:(e,t)=>{lw(e,t,`L`,yC([fC(`sub`,[{y:-.6,w:.34,f:.22,b:.26,e:4},{y:-.1,w:.44,f:.26,b:.32,e:4},{y:.5,w:.42,f:.24,b:.3,e:4}],16),K(`frame`,[{y:.4,w:.34,f:.17,e:2},{y:.9,w:.32,f:.16,e:2},{y:.93,w:.26,f:.13,e:2,c:`metal`},{y:1.45,w:.25,f:.125,e:2,c:`dark`},{y:1.48,w:.36,f:.18,e:3},{y:1.8,w:.34,f:.17,e:3,c:`dark`},{y:1.82,w:.2,f:.1,e:2,c:`dark`}],14),J(pC(`metal`,.07,.9,`y`),0,.5,-.32),J(q(`accent`,[[-.03,.18],[.03,.18],[.03,-.18],[-.03,-.18]],.02),.22,.1,-.04,0,Math.PI/2),J(pC(`frame`,.2,.36,`x`),.02,-.12,.26)]).rotateX(Math.PI/2).scale(1.1,1.1,1.1),.36,.1,2.05)},howitzer:(e,t)=>{dw(e,t,`L`),e.add(`gripL`,uw(1)),e.muzzles.L=[0,0,2.7]},colossus:(e,t)=>{dw(e,t,`L`,1.22),e.hold.L=`huge`,e.add(`gripL`,uw(1.42),...bC(J(q(`lootMark`,[[-.7,.4],[.4,.5],[.9,0],[.4,-.5],[-.7,-.4]],.1),.6,0,.5,0,Math.PI/2))),e.muzzles.L=[0,0,3.8]}}};function lw(e,t,n,r,i,a,o){let s=t.limb;e.geo[`hand${n}`]=[K(`frame`,[{y:-.12*s,w:.2*s,f:.1*s},{y:.04,w:.22*s,f:.12*s}])];let c=[K(`dark`,[{y:-.2*s,w:.12,f:.09},{y:i,w:.13,f:.1}]),K(`frame`,[{y:-.15*s,w:.24*s,f:.06*s,b:.15*s},{y:.14*s,w:.26*s,f:.06*s,b:.16*s}]),...[0,1,2,3].map(e=>J(K(`metal`,[{y:-.12*s,w:.07*s,f:.06*s,e:3},{y:.12*s,w:.07*s,f:.06*s,e:3}],8),0,(.11-e*.075)*s,.1*s,0,0,Math.PI/2)),J(q(`sub`,[[-.12,.13],[.1,.13],[.12,-.12],[-.1,-.14]].map(([e,t])=>[e*s,t*s]),.05),.12*s,0,-.03*s,0,Math.PI/2)];e.add(`grip${n}`,...n===`R`?c.map(vC):c,J(r,0,i,a)),e.hold[n]=n===`R`?`gun`:`cannon`,e.muzzles[n]=[0,i,o+a]}var uw=e=>yC([fC(`loot`,[{y:-.7,w:.76,f:.42,e:4},{y:0,w:.92,f:.5,e:4},{y:.04,w:.86,f:.47,e:4,c:`dark`},{y:.08,w:.92,f:.5,e:4},{y:.7,w:.7,f:.38,e:4}],18),K(`metal`,[{y:.6,w:.5,f:.25,e:2},{y:1.3,w:.44,f:.22,e:2},{y:1.34,w:.36,f:.18,e:2},{y:2.1,w:.34,f:.17,e:2,c:`dark`},{y:2.14,w:.5,f:.25,e:3,c:`lootMark`},{y:2.3,w:.52,f:.26,e:3,c:`dark`},{y:2.34,w:.5,f:.25,e:3,c:`metal`},{y:2.6,w:.46,f:.23,e:3,c:`dark`},{y:2.62,w:.28,f:.14,e:2,c:`dark`}],14),...bC(J(pC(`frame`,.09,1.5,`y`),.2,.9,-.36))]).rotateX(Math.PI/2).scale(e,e,e);function dw(e,t,n,r=1){e.drop(`fore${n}`),e.geo[`hand${n}`]=[];let i=t.fore,a=[K(`dark`,[{y:-i,w:.44,f:.24},{y:.1,w:.34,f:.22}]),fC(`loot`,[{y:-i*.98,w:.74*r,f:.42*r,b:.46*r},{y:-i*.6,w:.86*r,f:.46*r,b:.52*r},{y:-i*.1,w:.6*r,f:.34*r}],18),pC(`metal`,.3*r,.66*r),J(q(`lootMark`,[[-.16,.3],[.16,.36],[.12,-.3],[-.12,-.36]],.06),.4*r,-i*.55,0,0,Math.PI/2),...bC(hC(`lootMark`,[.24,.1,-.24],[.34*r,-i*.75,-.44*r],[.12,0,-.18],.05))];e.add(`forearm${n}`,...n===`R`?a.map(vC):a),e.add(`shoulder${n}`,J(pC(`lootMark`,.27*t.limb,.16,`y`,`metal`),0,-t.upper*.8,0))}var fw=1.12,pw={loot:v7.howitzer.colors.main,lootMark:v7.howitzer.colors.sub},mw=e=>Object.fromEntries(n3.map(t=>[t,e[t]?s3(e[t]).gear:void 0])),hw=e=>mw(h3(e));function gw(e,t){let n=new TC,r=function(e,t){let n=EC[t.build],{W:r}=n,i=n.limb;e.add(`pelvis`,K(`frame`,[{y:-.36,w:.34*r,f:.2},{y:-.12,w:.62*r,f:.32},{y:.14,w:.72*r,f:.34},{y:.24,w:.5*r,f:.26}])),e.add(`pelvis`,J(pC(`metal`,.23*i,n.hip*2+.24),0,-.05,0),J(q(`main`,[[-.17,.2],[.17,.2],[.2,.02],[.08,-.42],[-.08,-.42],[-.2,.02]],.09),0,.02,.32,-.12)),e.add(`pelvis`,J(q(`sub`,[[-.24,.16],[.24,.16],[.16,-.3],[-.16,-.3]],.1),0,.02,-.32,.12,Math.PI));for(let t=0;t<4;t++)e.add(`pelvis`,K(t%2?`frame`:`dark`,[{y:.24+t*.15,w:(.5-t*.01)*r,f:.25},{y:.28+t*.15,w:.56*r,f:.29},{y:.35+t*.15,w:.56*r,f:.29},{y:.39+t*.15,w:.5*r,f:.25}],14));e.add(`pelvis`,...bC(mC(`metal`,[.3*r,.12,.12],[.42*r,.98,.16],.035,.035,.06)),...bC(hC(`dark`,[.2*r,.1,-.28],[.3*r,1,-.3],[.08,0,-.14]))),e.name(`chestShell`,`chest`,K(`main`,[{y:.02,w:.62*r,f:.34,b:.3,c:`dark`},{y:.12,w:.86*r,f:.5,b:.36,k:.06},{y:.42,w:1.22*r,f:.66,b:.42,k:.16,e:3.6},{y:.45,w:1.18*r,f:.63,b:.4,k:.15,e:3.6,c:`dark`},{y:.48,w:1.24*r,f:.66,b:.42,k:.16,e:3.6},{y:.78,w:1.42*r,f:.6,b:.46,k:.1,e:3.8},{y:1.02,w:1.3*r,f:.4,b:.42,e:3.6},{y:1.12,w:.86*r,f:.26,b:.3,c:`dark`}],18),J(q(`sub`,[[-.15,.24],[.15,.24],[.19,-.02],[.09,-.24],[-.09,-.24],[-.19,-.02]],.07),0,.42,.74,.1),J(q(`dark`,[[-.1,.035],[.1,.035],[.075,-.035],[-.075,-.035]],.03),0,.53,.82,.1),...bC(yC([0,1,2].map(e=>J(q(`dark`,[[-.13,.02],[.13,.03],[.13,-.02],[-.13,-.02]],.05),.4*r,.86-e*.075,.53+e*.035,.42,.32))))),e.add(`chest`,K(`frame`,[{y:1.06,w:.5,f:.24},{y:1.26,w:.36,f:.18}]),...bC(mC(`metal`,[.12,1.08,.12],[.08,1.34,.06],.025,.025,.045))),e.add(`chest`,...bC(J(pC(`metal`,.2*i,.5),n.shoulder-.42,.82,0)),...bC(K(`frame`,[{y:.62,w:.4,f:.24,x:n.shoulder-.5},{y:1,w:.34,f:.2,x:n.shoulder-.52}]))),e.add(`chest`,K(`frame`,[{y:.06,w:.5*r,f:.26},{y:.5,w:.72*r,f:.36,b:.28},{y:.98,w:.8*r,f:.3}]),...[.24,.42,.6,.78].map(e=>K(`metal`,[{y:e,w:(.72+e*.28)*r,f:.38,b:.3},{y:e+.06,w:(.72+e*.28)*r,f:.38,b:.3}])),...bC(hC(`accent`,[.2*r,.2,.36],[.34*r,.9,.34],[.05,0,.1],.03))),e.add(`chest`,...bC(J(q(`main`,[[-.16,-.14],[.16,-.14],[.13,.13],[-.1,.19]],.07,[.6,0]),.3*r,1.13,.08,0,Math.PI/2-.35,.12)),J(q(`sub`,[[-.24,-.12],[.24,-.12],[.2,.17],[-.2,.17]],.08,[.9,0]),0,1.13,-.24,.1,Math.PI)),e.add(`chest`,J(K(`frame`,[{y:-.34,w:.5*r,f:.12},{y:.3,w:.74*r,f:.16},{y:.42,w:.6*r,f:.1}]),0,.58,-.44),...bC(J(q(`sub`,[[-.13,.26],[.13,.3],[.15,-.24],[-.09,-.3]],.08),.24*r,.6,-.56,0,Math.PI))),e.name(`backPack`,`chest`,...bC(ew([.2*r,.34,-.56],.12))),e.jet(`chest`,[.2*r,0,-.56]),e.both(`shoulder`,pC(`frame`,.25*i,.34),K(`frame`,[{y:-n.upper,w:.24*i,f:.13*i},{y:-.1,w:.3*i,f:.16*i}])),e.both(`shoulder`,J(fC(`main`,[{y:-n.upper*.74,w:.36*i,f:.21*i,b:.2*i},{y:-.34,w:.46*i,f:.26*i,b:.25*i},{y:-.18,w:.42*i,f:.23*i}]),.02,0,0));let a=yC([J(fC(`main`,[{y:-.3,w:.44*i,f:.36*i,b:.34*i},{y:.02,w:.54*i,f:.42*i,b:.4*i},{y:.26,w:.36*i,f:.26*i}]),.16,.08,0,0,0,.16),J(q(`sub`,[[-.1,.12],[.1,.12],[.1,-.16],[-.1,-.16]],.04),.4*i,.08,0,0,Math.PI/2,0)]);e.name(`padL`,`shoulderL`,a),e.name(`padR`,`shoulderR`,vC(a)),e.both(`shoulder`,J(pC(`metal`,.17*i,.36*i),0,-n.upper,0));let o=n.fore;e.both(`forearm`,K(`frame`,[{y:-o,w:.2*i,f:.1*i},{y:0,w:.24*i,f:.13*i}]));let s=yC([fC(`main`,[{y:-o*.9,w:.42*i,f:.23*i,b:.26*i},{y:-o*.62,w:.5*i,f:.25*i,b:.32*i},{y:-o*.59,w:.47*i,f:.23*i,b:.3*i,c:`dark`},{y:-o*.56,w:.5*i,f:.25*i,b:.32*i},{y:-o*.2,w:.38*i,f:.2*i,b:.22*i}]),J(q(`sub`,[[-.07,.24],[.07,.24],[.09,-.26],[-.09,-.26]],.05),.23*i,-o*.58,0,0,Math.PI/2,0)]);e.name(`foreL`,`forearmL`,s),e.name(`foreR`,`forearmR`,vC(s));let c=[K(`frame`,[{y:-.27*i,w:.25*i,f:.09*i},{y:0,w:.2*i,f:.1*i}]),J(q(`sub`,[[-.09,.07],[.09,.07],[.1,-.09],[-.1,-.09]],.03),0,-.14*i,.085*i)];for(let e=0;e<4;e++){let t=(e-1.5)*.068*i;c.push(mC(`metal`,[t,-.26*i,0],[t,-.42*i,.09*i],.032*i),mC(`dark`,[t,-.42*i,.09*i],[t,-.46*i,.25*i],.028*i,.02*i))}return c.push(mC(`metal`,[-.13*i,-.1*i,.03],[-.2*i,-.26*i,.13*i],.036*i),mC(`dark`,[-.2*i,-.26*i,.13*i],[-.13*i,-.36*i,.24*i],.03*i,.022*i)),e.both(`hand`,...c),function(e,t,n){let r=n.limb*(t===`pillar`?1.24:1),i=n.thigh,a=n.shin;if(e.both(`thigh`,pC(`frame`,.27*r,.36*r),K(`frame`,[{y:-i,w:.34*r,f:.2*r},{y:-.1,w:.36*r,f:.21*r}]),mC(`metal`,[.02,-.3,-.24*r],[.02,-i*.92,-.2*r],.035,.035,.06)),e.both(`thigh`,fC(`main`,[{y:-i*.86,w:.54*r,f:.33*r,b:.2*r,k:.04,e:4},{y:-i*.47,w:.58*r,f:.35*r,b:.25*r,k:.05,e:4},{y:-i*.45,w:.54*r,f:.32*r,b:.23*r,k:.05,e:4,c:`dark`},{y:-i*.43,w:.58*r,f:.35*r,b:.25*r,k:.05,e:4},{y:-i*.12,w:.6*r,f:.34*r,b:.28*r,e:4}],16),J(q(`sub`,[[-.12,.3],[.12,.34],[.12,-.3],[-.08,-.4]],.05),.29*r,-i*.4,.02,0,Math.PI/2,0)),e.both(`shin`,pC(`metal`,.24*r,.5*r),J(q(`main`,[[-.18*r,.2],[.18*r,.2],[.23*r,-.02],[.13*r,-.3],[-.13*r,-.3],[-.23*r,-.02]],.12,[.7,.4]),0,.03,.25*r)),t===`reverse`){let t=a*.72;e.both(`shin`,K(`frame`,[{y:-t,w:.32*r,f:.18*r},{y:0,w:.32*r,f:.19*r}]),fC(`main`,[{y:-t*.88,w:.52*r,f:.26*r,b:.3*r,e:4},{y:-t*.4,w:.54*r,f:.27*r,b:.36*r,e:4},{y:-t*.12,w:.5*r,f:.26*r,b:.32*r,e:4}],16)),e.both(`shin`,mC(`metal`,[0,-t*.2,-.36*r],[0,-t*.96,-.34*r],.045,.045,.08),J(pC(`metal`,.23*r,.5*r),0,-t,0)),e.both(`foot`,K(`frame`,[{y:-a*.62,w:.3*r,f:.17*r},{y:0,w:.3*r,f:.17*r}]),fC(`sub`,[{y:-a*.6,w:.56*r,f:.3*r,b:.28*r,e:4},{y:-a*.12,w:.44*r,f:.24*r,b:.22*r,e:4}]));return}let o=t===`pillar`?1.12:1,s=(e,t,n,i)=>({y:-a*e,w:t*r*o,f:n*r,b:i*r,k:.05*r,e:4});e.both(`shin`,K(`frame`,[{y:-a,w:.4*r,f:.22*r},{y:0,w:.32*r,f:.19*r}]),fC(`main`,[s(.95,.76,.4,.42),s(.74,.68,.34,.38),{...s(.725,.63,.31,.35),c:`dark`},s(.71,.67,.335,.375),s(.4,.6,.31,.35),s(.12,.54,.3,.31)],18)),e.both(`shin`,J(q(`sub`,[[-.12,.42],[.1,.42],[.18,-.62],[-.18,-.62]],.05),.31*r*o,-a*.42,-.03,0,Math.PI/2,.05),...[0,1,2].map(e=>J(q(`dark`,[[-.13,.02],[.13,.02],[.13,-.02],[-.13,-.02]],.04),0,-a*(.46+e*.06),-.36*r,0,Math.PI)))}(e,t.legs,n),function(e,t,n){let r=n.limb*(t===`pillar`?1.24:1),i=r*(t===`pillar`?1.2:1),a=(e,t)=>J(K(e,t.map(e=>({...e,y:e.y*r,w:e.w*i,f:e.f*r,b:(e.b??e.f)*r})),16).rotateX(Math.PI/2),0,-.2*r,0);e.both(`toe`,a(`frame`,[{y:-.56,w:.5,f:.1,b:.04,e:5},{y:-.42,w:.66,f:.13,b:.04,e:5},{y:.55,w:.78,f:.13,b:.03,e:5},{y:.98,w:.54,f:.1,b:.02,e:5}])),e.both(`toe`,a(`main`,[{y:-.5,w:.44,f:.01,b:.14,e:4},{y:-.36,w:.58,f:.01,b:.26,e:4},{y:.2,w:.64,f:.01,b:.27,e:4},{y:.42,w:.68,f:.01,b:.17,e:4},{y:.45,w:.62,f:.01,b:.13,e:4,c:`dark`},{y:.48,w:.68,f:.01,b:.15,e:4},{y:.9,w:.5,f:.01,b:.06,e:4}])),e.both(`toe`,pC(`metal`,.18*r,.5*i),K(`frame`,[{y:-.05*r,w:.42*r,f:.24*r},{y:.16*r,w:.34*r,f:.19*r}]))}(e,t.legs,n),function(e,t,n){let r=e=>e*n;if(e.add(`head`,K(`frame`,[{y:-.12,w:r(.24),f:r(.13)},{y:.08,w:r(.3),f:r(.17)}])),t===`visor`)e.add(`head`,K(`main`,[{y:.22,w:r(.4),f:r(.26),b:r(.27)},{y:.36,w:r(.42),f:r(.25),b:r(.3)},{y:.5,w:r(.32),f:r(.15),b:r(.24)},{y:.55,w:r(.16),f:.05,b:r(.14)}],16)),e.add(`head`,K(`dark`,[{y:.1,w:r(.3),f:r(.2),b:r(.2)},{y:.24,w:r(.36),f:r(.23),b:r(.25)}],16),...bC(J(q(`main`,[[-.09,.09],[.1,.11],[.12,-.02],[.02,-.15],[-.05,-.12]],.05),r(.17),.14,r(.04),0,Math.PI/2-.25)),J(q(`sub`,[[-.06,.08],[.06,.08],[.035,-.1],[-.035,-.1]],.05),0,.08,r(.18),.2)),e.glow(`head`,[0,.205,r(.235)],[r(.3),.045,.03]);else if(t===`twin`)e.add(`head`,K(`main`,[{y:.24,w:r(.38),f:r(.24),b:r(.28),k:.05},{y:.4,w:r(.36),f:r(.2),b:r(.3),k:.05},{y:.54,w:r(.2),f:r(.06),b:r(.24)}],16),K(`sub`,[{y:0,w:r(.14),f:r(.24),b:.05,k:.04},{y:.14,w:r(.28),f:r(.24),b:r(.16),k:.04},{y:.17,w:r(.3),f:r(.2),b:r(.16),c:`dark`},{y:.25,w:r(.34),f:r(.2),b:r(.22),c:`dark`}],16)),e.add(`head`,...bC(J(q(`main`,[[-.16,.05],[.12,.09],[.16,-.02],[-.1,-.07]],.05),r(.18),.26,-r(.06),0,Math.PI/2)),J(q(`accent`,[[-.03,.02],[.03,.02],[.02,.34],[-.02,.34]],.05),0,.42,r(.16),-.75)),e.glow(`head`,[r(.085),.215,r(.215)],[.1,.035,.03]),e.glow(`head`,[-r(.085),.215,r(.215)],[.1,.035,.03]);else if(t===`mask`)e.add(`head`,K(`frame`,[{y:.05,w:r(.34),f:r(.16),b:r(.26)},{y:.4,w:r(.38),f:r(.16),b:r(.3)},{y:.54,w:r(.22),f:r(.06),b:r(.2)}],16)),e.add(`head`,J(q(`main`,[[-.2,.3],[-.08,.38],[.08,.38],[.2,.3],[.19,.02],[.09,-.24],[-.09,-.24],[-.19,.02]].map(([e,t])=>[r(e),r(t)]),.09,[2.4,.5]),0,.2,r(.17)),...[0,1,2].flatMap(e=>bC(J(q(`dark`,[[-.035,.01],[.035,.01],[.035,-.01],[-.035,-.01]],.02),r(.055),.08-e*.045,r(.25))))),e.glow(`head`,[0,r(.3),r(.255)],[.05,.15,.03]);else{e.add(`head`,K(`main`,[{y:.06,w:r(.34),f:r(.16),b:r(.3)},{y:.24,w:r(.44),f:r(.2),b:r(.36)},{y:.42,w:r(.38),f:r(.17),b:r(.34)},{y:.48,w:r(.24),f:r(.1),b:r(.24)}],16));for(let[t,n,i]of[[-.07,.29,.105],[.11,.33,.062],[.1,.19,.05]])e.add(`head`,J(pC(`metal`,r(i),.16,`z`),r(t),n,r(.22))),e.glow(`head`,[r(t),n,r(.305)],[r(i)*1.05,r(i)*1.05,.02]);e.add(`head`,...bC(J(q(`sub`,[[-.14,.1],[.08,.12],[.1,-.08],[-.12,-.1]],.05),r(.21),.26,-r(.1),0,Math.PI/2)),mC(`metal`,[r(.2),.36,-r(.16)],[r(.26),.86,-r(.26)],.014,.008))}}(e,t.head,t.build===`heavy`?1.08:1),n}(n,e);n.see();for(let e of n3){let i=t[e];i&&cw[e][i]?.(n,r),r3(e)?n.own(e):n.see()}return{r:n,S:r,...function(e,t,n,r){let i=function(){let e=new af({vertexColors:!0,gradientMap:xC});return e.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute float gloss; varying float vGloss; varying vec3 vRaw;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vGloss = gloss; vRaw = position;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying float vGloss; varying vec3 vRaw;`).replace(`#include <opaque_fragment>`,`
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 V = normalize(vViewPosition);
          vec3 Lk = directionalLights[0].direction;
          float sp = max(dot(normal, normalize(Lk + V)), 0.0);
          float hot = smoothstep(0.0, 0.02, pow(sp, 30.0) - 0.5) + 0.45 * smoothstep(0.0, 0.02, pow(sp, 9.0) - 0.5);
          outgoingLight += (diffuseColor.rgb * 0.75 + 0.18) * hot * vGloss * 0.5;
          // 逆光の後ろ姿でも形が沈まないよう、見ている側から弱く照らす
          outgoingLight += diffuseColor.rgb * 0.2 * smoothstep(0.25, 0.3, dot(normal, V)) + diffuseColor.rgb * 0.12 * smoothstep(0.7, 0.72, dot(normal, V));
          float rim = 1.0 - max(dot(normal, V), 0.0);
          outgoingLight += vec3(0.16, 0.2, 0.22) * smoothstep(0.62, 0.7, rim) * (0.25 + vGloss * 0.45);
        }
        #endif
        #include <opaque_fragment>`)},x7(e,`skin`)}(),a=new xs({color:r.glow}),o={},s={};for(let t of wC){o[t]=new na,o[t].rotation.order=`YXZ`;let n=e.geo[t].filter(e=>!e.userData.slot);n.length&&o[t].add(CC(n,r,i));for(let n of new Set(e.geo[t].map(e=>e.userData.slot))){if(!n)continue;let a=CC(e.geo[t].filter(e=>e.userData.slot===n),r,i);o[t].add(a),(s[n]??=[]).push(a)}}for(let t of e.lights){let e=new fc(new ml(...t.s),a);e.position.set(...t.p),o[t.joint].add(e)}let c=new na;c.add(o.pelvis),o.pelvis.add(o.chest,o.skirt),o.chest.position.set(0,nw,0),o.chest.add(o.head,o.shoulderL,o.shoulderR),o.head.position.set(0,1.27,.05);for(let e of[`L`,`R`]){let r=e===`L`?1:-1;o[`shoulder${e}`].position.set(r*t.shoulder*.86,.82,0),o[`shoulder${e}`].add(o[`forearm${e}`]),o[`forearm${e}`].position.set(0,-t.upper,0),o[`forearm${e}`].add(o[`hand${e}`]),o[`hand${e}`].position.set(0,-t.fore,0),o[`hand${e}`].add(o[`grip${e}`]),o.pelvis.add(o[`thigh${e}`]),o[`thigh${e}`].position.set(r*t.hip,-.05,0),o[`thigh${e}`].add(o[`shin${e}`]),o[`shin${e}`].position.set(0,-t.thigh,0),o[`shin${e}`].add(o[`foot${e}`]),o[`foot${e}`].position.set(0,-rw(t,n),0),o[`foot${e}`].add(o[`toe${e}`]),o[`toe${e}`].position.set(0,-iw(t,n),0)}return{root:c,at:o,material:i,gear:s}}(n,r,e.legs,{...m4[e.scheme],...pw})}}var _w=(e,t)=>({thigh:e.thigh,shin:rw(e,t),meta:iw(e,t),sole:aw(e,t)+.05,rise:nw,bend:t===`reverse`?tw:{thigh:.06,shin:-.13,foot:0}});function vw(e,t,n=!1){let{r,S:i,root:a,at:o}=gw(e,t),s=_w(i,e.legs),c=e.legs===`reverse`?p9.idle*.86:n?p9.aim:p9.idle;o.pelvis.rotation.y=m9.hip,o.chest.rotation.set(m9.lean,m9.twist,0),o.head.rotation.set(-m9.lean*.6,m9.head+.12,0),[`L`,`R`].forEach(e=>{let t=h9(s,e,c);o[`thigh${e}`].rotation.set(t.thigh,t.turn,t.open),o[`shin${e}`].rotation.x=t.shin,o[`foot${e}`].rotation.x=s.bend.foot-t.thigh-t.shin,o[`toe${e}`].rotation.set(-s.bend.foot,0,-t.open),u9(s9(i,o,e,r.hold[e]),+!!n)}),a.updateMatrixWorld(!0);let l=Math.min(...[`L`,`R`].map(e=>o[`toe${e}`].getWorldPosition(new L).y));return o.pelvis.position.y=aw(i,e.legs)-l,a}var yw={rifle:{size:[.16,5.5],color:`#ffe7a8`},cannon:{size:[.5,5],color:`#8ff7df`},shell:{size:[.95,4.5],color:`#ff4a4a`},missile:{size:[.45,1.8],color:`#ff9a5a`},blade:{size:[0,0],color:`#ffffff`},shard:{size:[1.1,1.3],color:`#7d6f5a`}},bw=class{scene;fx;live=new Map;pool={rifle:[],cannon:[],shell:[],missile:[],shard:[],blade:[]};geo=new ml(1,1,1).translate(0,0,.5);mats=Object.fromEntries(Object.entries(yw).map(([e,t])=>[e,new xs({color:t.color,fog:!1})]));constructor(e,t){this.scene=e,this.fx=t}update(e,t){let n=new Set;for(let r of e){n.add(r.id);let e=this.live.get(r.id);if(!e){e=this.pool[r.kind].pop()??new fc(this.geo,this.mats[r.kind]),e.name=r.kind,e.layers.set(3);let[n,i]=yw[r.kind].size;e.scale.set(n*r.size,n*r.size,i*r.size);let a=r.arm===`armR`||r.arm===`armL`?t[r.arm]:null;e.userData.off=a?a.clone().sub(r.pos):new L,e.userData.born=r.life,this.scene.add(e),this.live.set(r.id,e)}let i=Math.max(0,1-(e.userData.born-r.life)/.14);e.position.set(r.pos.x,r.pos.y,r.pos.z).addScaledVector(e.userData.off,i),e.lookAt(e.position.x+r.vel.x,e.position.y+r.vel.y,e.position.z+r.vel.z),r.kind===`shard`&&this.fx.sparks.emit({...r.pos,size:.9,grow:.3,life:.16,color:`#c78bff`}),r.kind===`missile`?(this.fx.smoke.emit({...r.pos,size:.7,grow:2.2,life:.7,color:`#cfc3a5`,alpha:.6}),this.fx.sparks.emit({...r.pos,size:1.2,grow:.3,life:.07,color:`#ffb060`})):r.kind===`shell`&&this.fx.sparks.emit({...r.pos,size:2.6*r.size,grow:.3,life:.12,color:`#ff3b3b`})}for(let[e,t]of this.live)n.has(e)||(this.scene.remove(t),this.pool[t.name].push(t),this.live.delete(e))}},xw=document.getElementById(`app`),Sw=(()=>{try{return new cv({antialias:!0,powerPreference:`high-performance`})}catch(e){throw u(`no_webgl`),xw.innerHTML=`<div class="no-gl"><h1>ロボ狩り</h1><p>このブラウザでは3Dの画面を表示できませんでした。</p><p>Chrome や Safari の新しい版で開くか、ブラウザの設定で「ハードウェア アクセラレーション」を有効にしてから、もう一度開いてください。XなどのアプリのなかでURLを開いているときは、ふだんのブラウザで開き直すと動くことがあります。</p></div>`,e}})();Sw.shadowMap.enabled=!0,Sw.shadowMap.type=1,xw.append(Sw.domElement),document.body.classList.toggle(`uses-touch`,matchMedia(`(pointer: coarse)`).matches);var Cw=`mmorobot.save`;function ww(){try{localStorage.setItem(Cw,o6(Y.inv))}catch{}}var Tw=function(){try{return s6(localStorage.getItem(Cw))}catch{return null}}();Tw&&(g3(Tw),Tw.created&&d(`continue`));var Y=function(e=1,t=m3()){let n=x3(t),r={inv:t,stats:n,loot:[],nextLoot:1,map:t.place.map,leaving:null,portalReady:!1,drone:{left:0,stock:c4.stock},world:{radius:0,blocks:[]},player:r2(n.maxHp,n.speed,n.energy),enemies:[],shots:[],lock:v6(n.lock),wait:{armR:0,armL:0},nextShot:1,casting:s2(),swing:hy(),rng:py(e)};return x6(r,t.place),r}(Date.now(),Tw??m3()),X=Y.player,Ew=function(){let e=py(99),t=new da;t.background=new R(dx),t.fog=new ua(dx,25,230);let n=new yp(`#ffe9bd`,2.6);n.castShadow=!0,n.shadow.mapSize.set(1024,1024);let r=n.shadow.camera;r.left=r.bottom=-48,r.right=r.top=48,r.far=200,n.shadow.bias=-.0015,n.shadow.normalBias=.4;let i=new np(`#cfd3b0`,`#6b5140`,1.5);n.layers.enableAll(),i.layers.enableAll(),t.add(n,n.target,i);let a=new nf({side:1,depthWrite:!1,fog:!1,uniforms:{low:{value:new R(dx)},high:{value:new R(`#5d7470`)},glow:{value:new R(`#ffe2a6`)},sunDir:{value:new L(.55,.5,.62).normalize()}},vertexShader:`varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec3 d; uniform vec3 low, high, glow, sunDir;
        void main(){
          vec3 n = normalize(d);
          float h = floor(smoothstep(0.02, 0.75, n.y) * 9.0) / 9.0;
          float s = max(dot(n, sunDir), 0.0);
          vec3 c = mix(low, high, h);
          c = mix(c, glow, step(0.9965, s) * 0.85 + step(0.985, s) * 0.18 + step(0.955, s) * 0.12);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`}),o=new fc(new bd(500,24,12),a);o.renderOrder=-10,o.layers.set(4),t.add(o);let s=new _d(1100,1100).rotateX(-Math.PI/2),c=nx({vertexColors:!1});c.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec2 vGround;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vGround = position.xz;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
        varying vec2 vGround;
        float gHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float gNoise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
        }`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec2 g = vGround;
        float px = length(fwidth(g));
        float broad = gNoise(g * 0.045) * 0.6 + gNoise(g * 0.13 + 7.0) * 0.4;
        vec3 soil = mix(vec3(0.196, 0.137, 0.076), vec3(0.36, 0.27, 0.148), smoothstep(0.2, 0.8, floor(broad * 7.0) / 7.0));
        // 風が砂を寄せた筋
        float dune = gNoise(vec2(g.x * 0.05 + g.y * 0.02, g.y * 0.42 - g.x * 0.12));
        soil *= mix(1.0, 0.8, step(0.62, dune) * (1.0 - smoothstep(0.35, 1.2, px)));
        // 舗装の跡
        float slab = step(0.6, gNoise(g * 0.03 + 31.0));
        vec2 tile = abs(fract(g / 9.0) - 0.5);
        float seam = step(0.485, max(tile.x, tile.y));
        soil = mix(soil, vec3(0.21, 0.195, 0.16) * (0.85 + 0.3 * gHash(floor(g / 9.0))), slab * 0.8);
        soil *= 1.0 - seam * slab * 0.45 * (1.0 - smoothstep(0.15, 0.6, px));
        // 砂利
        float grit = gHash(floor(g * 1.6));
        soil *= 1.0 + (step(0.93, grit) * 0.35 - step(grit, 0.06) * 0.3) * (1.0 - smoothstep(0.12, 0.4, px));
        diffuseColor.rgb *= soil;`)};let l=new fc(s,c);l.receiveShadow=!0,t.add(l);let u=new Float32Array(1260);for(let t=0;t<u.length;t++)u[t]=e();let d=new ls;d.setAttribute(`position`,new yo(u,3));let f=new nf({transparent:!0,depthWrite:!1,uniforms:{sceneDepth:db.map,useDepth:db.on,eye:{value:new L},time:{value:0},scale:{value:1}},vertexShader:`
      uniform vec3 eye; uniform float time, scale; varying float fade;
      void main(){
        vec3 box = vec3(70.0, 30.0, 70.0);
        vec3 p = position * box + vec3(time * 3.0, sin(time * 0.4 + position.x * 9.0), time * 1.6);
        p = mod(p - eye, box) - box * 0.5 + eye;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        fade = smoothstep(2.0, 8.0, -mv.z) * smoothstep(36.0, 20.0, -mv.z) * step(0.0, p.y);
        gl_PointSize = scale * 0.1 / max(0.1, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`${fb} varying float fade; void main(){ ${pb} gl_FragColor = vec4(1.0, 0.95, 0.78, fade * 0.75); }`}),p=new cl(d,f);p.frustumCulled=!1,p.layers.set(2),t.add(p);let m=new L(.55,.8,.62).normalize().multiplyScalar(90),h=null;return{scene:t,load(e,n){h&&(t.remove(h),lx(h));let{look:r,seed:i}=Cy(e);h=function(e,t){let n=py(t),r=new na,i=[`#6f6a58`,`#7d745c`,`#5f6257`,`#86795b`],a=[];for(let t of e.blocks){let r=i[Math.floor(n()*i.length)];a.push(V(r,t.hx*2,t.h,t.hz*2,t.x,t.h/2,t.z)),a.push(V(`#4d4a40`,t.hx*2+.7,.9,t.hz*2+.7,t.x,.45,t.z)),a.push(V(`#575549`,t.hx*2+.4,.5,t.hz*2+.4,t.x,t.h-.1,t.z)),e.safe||mx(a,t,r,n)}e.safe&&function(e,t,n){let r=[],i=[];for(let e of t.blocks)for(let t=2.2;t<e.h-.8;t+=2.6)for(let[i,a]of[[e.hx,!0],[e.hz,!1]])for(let o=-i+1.2;o<i-.6;o+=2.2)for(let i of[-1,1])n()<.45||r.push(a?V(`#ffd58a`,1,.9,.12,e.x+o,t,e.z+i*(e.hz+.05)):V(`#ffd58a`,.12,.9,1,e.x+i*(e.hx+.05),t,e.z+o));for(let e=0;e<40;e++){let n=e/40*Math.PI*2,a=V(e%2?`#5b665f`:`#525d57`,t.radius*2*Math.PI/40+1,15,2.5,0,7.5,t.radius+5,1,.7);i.push(a.rotateY(n)),e%4==0&&r.push(V(`#ffd58a`,1.2,.6,.6,0,13,t.radius+3.4).rotateY(n))}for(let e=0;e<10;e++){let t=e/10*Math.PI*2+.3,n=Math.sin(t)*27,a=Math.cos(t)*27;i.push(V(`#3b423e`,.35,7,.35,n,3.5,a)),r.push(V(`#ffe3a8`,1,.4,1,n,7,a))}let a=[],o=[`#c8573a`,`#3f7f86`,`#d9a441`,`#e6dfca`,`#6b5a7a`];for(let e=0;e<46;e++){let e=n()*Math.PI*2,r=20+n()*40,i=Math.sin(e)*r,s=Math.cos(e)*r;if(t.blocks.some(e=>Math.abs(i-e.x)<e.hx+.6&&Math.abs(s-e.z)<e.hz+.6))continue;let c=o[Math.floor(n()*o.length)];a.push(V(`#3a3a3c`,.4,.8,.3,i,.4,s),V(c,.55,.7,.35,i,1.1,s,.8),V(`#c99b78`,.28,.3,.28,i,1.62,s))}if(e.add(sx(i,nx())),a.length&&e.add(lb(sx(a,nx()))),r.length){let t=sx(r,px(new xs({vertexColors:!0})));t.castShadow=t.receiveShadow=!1,e.add(t)}}(r,e,n);for(let t=0;t<22;t++){let r=t/22*Math.PI*2+n()*.2,i=e.radius+50+n()*60,o=50+n()*90;a.push(V(`#6a6a58`,12+n()*18,o,12+n()*18,Math.sin(r)*i,o/2,Math.cos(r)*i,.6+n()*.3))}r.add(sx(a,px(nx())));let o=e.safe?60:900,s=new Cc(V(`#ffffff`,1,.6,.8,0,.2,0,.6),nx(),o),c=new Er,l=new rr,u=new L(0,1,0),d=[`#6b5b41`,`#a08c62`,`#55524a`,`#8c5a38`].map(e=>new R(e));for(let t=0;t<o;t++){let r=n()*Math.PI*2,i=Math.sqrt(n())*e.radius,a=.3+n()**3*2.2;l.setFromAxisAngle(u,n()*6),c.compose(new L(Math.sin(r)*i,0,Math.cos(r)*i),l,new L(a,a,a)),s.setMatrixAt(t,c),s.setColorAt(t,d[Math.floor(n()*d.length)])}return s.frustumCulled=!1,r.add(s),r}(n,i+1),t.add(h),t.background.set(r.haze),t.fog.color.set(r.haze),a.uniforms.low.value.set(r.haze),a.uniforms.high.value.set(r.sky),c.color.set(r.ground)},update(e,t,r,i){fx.value.set(i.x,i.y+4.5,i.z),n.target.position.set(Math.round(e.x/.75)*.75,0,Math.round(e.z/.75)*.75),n.position.copy(n.target.position).add(m),o.position.copy(e),f.uniforms.eye.value.copy(e),f.uniforms.time.value=t,f.uniforms.scale.value=r}}}(),Z=new c7(Ew.scene),Q=new _7(Ew.scene),eT=[],tT=(e,t)=>eT.push({t:e,run:t}),$=new i7,nT=new vx(Sw),rT=new p7(Ew.scene),iT=0,aT=new _b(Ew.scene,Q),oT=new ux(Ew.scene,Q,e=>Ty(Y.world,e)),sT=new aC(Ew.scene,Q),cT=new wS(Ew.scene),lT={move:`rise`,side:`R`,color:`art`,span:[1.4,7.9],art:!0},uT=new bw(Ew.scene,Q),dT=[],fT=new lS(Ew.scene);function pT(){dT.forEach(e=>e.dispose()),oT.clear(),sT.clear(),cT.clear(),Q.smoke.clear(),Q.sparks.clear(),rT.clear(),aT.clear(),eT.length=0,Ew.load(Y.map,Y.world),fT.load(Y.world,Y.inv.sites.includes(Y.map)),dT=Y.enemies.map(e=>new eS(Ew.scene,Q,oT,e))}pT();function mT(){let e=function(e,t){let{r:n,S:r,root:i,at:a,gear:o,material:s}=gw(e,t);i.remove(a.pelvis);let c=new na,l=new na,u=new na;c.add(l,u),c.rotation.order=`YXZ`,c.scale.setScalar(fw),l.add(a.pelvis),a.pelvis.remove(a.chest),a.chest.position.set(0,0,0),u.add(a.chest);let d={L:s9(r,a,`L`,n.hold.L),R:s9(r,a,`R`,n.hold.R)};u9(d.L,1),u9(d.R,1);let f=(e,t)=>{let n=new ta;return n.position.set(t[0],t[1],t[2]),e.add(n),n},p=[`core`,`head`,`armR`,`armL`,`legs`],m=e=>({thigh:a[`thigh${e}`],shin:a[`shin${e}`],foot:a[`foot${e}`],toe:a[`toe${e}`]});return{root:c,lower:l,upper:u,parts:{core:a.chest,head:a.head,armR:a.shoulderR,armL:a.shoulderL,legs:a.pelvis},plates:Object.fromEntries(p.map(e=>[e,[]])),materials:Object.fromEntries(p.map(e=>[e,s])),gear:o,glow:new xs,legR:m(`R`),legL:m(`L`),muzzleR:f(a.gripR,n.muzzles.R),muzzleL:f(a.gripL,n.muzzles.L),nozzles:n.nozzles.map(e=>f(a[e.joint],e.p)),spec:v7.player,gait:_w(r,e.legs),skirt:a.skirt,arms:d,aim:1,phase:0,crouch:0,crouchVel:0,recoilR:0,recoilL:0,still:1,breath:0}}(Y.inv.body,hw(Y.inv));return Ew.scene.add(lb(e.root)),e}var hT=null,gT=mT(),_T=new t9(gT.root),vT=0,yT=e=>Math.max(0,1-Math.hypot(e.x-X.pos.x,e.z-X.pos.z)/150);sT.onThud=oT.onThud=(e,t)=>{$.thud(t,e),Q.ring(e,t?8:2,t?8:4,t?1.8:1),t&&Z.shake(.15*yT(e))};var bT=new cb(xw),xT=new n8(xw),ST=new _8(xw),CT=new vb(xw);CT.onPress=e=>bT.pressArt(e),bT.onView=ST.onView=()=>{Z.mode=Z.mode===`chase`?`cockpit`:`chase`},bT.onDrone=ST.onDrone=()=>{var e;T6(Y)?ST.toggleDrone():!((e=Y).stats.wired||e.drone.left>0||e.drone.stock<=0||e.world.safe)&&(e.drone.stock--,e.drone.left=c4.flight,1)?$.drone():$.deny()},ST.onAction=e=>w6(Y,e).forEach(EE),bT.onAction=()=>{let[e]=C6(Y);e&&w6(Y,e).forEach(EE)};var wT=document.createElement(`div`);wT.className=`fade`,xw.append(wT);var TT=`mmorobot.style2`;try{let e=localStorage.getItem(TT);hx.includes(e)&&(nT.style=e)}catch{}function ET(){try{localStorage.setItem(TT,nT.style)}catch{}}bT.onStyle=()=>{nT.next(),ET(),ST.note(`絵柄 ${gx[nT.style].label}`)},ST.onLock=()=>bT.pressLock(),ST.onPart=e=>{let t=Y.enemies.find(e=>e.id===Y.lock.enemy);t&&S2(t,e)&&(Y.lock.part=e,$.tick())};var eE=new f8(xw,Y.inv),tE=new oC;sC(eE.window,tE);var nE=()=>tE.show(vw(Y.inv.body,hw(Y.inv))),rE=new bx(xw,()=>({style:nT.style,sound:!$.muted,view:Z.mode}));bT.onGarage=ST.onGarage=()=>{rE.isOpen||oE||sE||eE.toggle(!!Y.world.safe)},bT.onSettings=ST.onSettings=()=>{eE.isOpen||oE||sE||rE.toggle()},bT.onEscape=()=>{eE.isOpen?eE.toggle(!!Y.world.safe):rE.isOpen&&rE.toggle()};var iE=e=>{bT.release(),bT.paused=e};function aE(){(function(e){e.stats=x3(e.inv);let{player:t,stats:n}=e;t.hp=Math.min(n.maxHp,t.hp/t.maxHp*n.maxHp),t.maxHp=n.maxHp,t.speed=n.speed,t.maxEnergy=n.energy,t.energy=Math.min(t.energy,t.maxEnergy),e.lock.range=n.lock,t.lost=[]})(Y),Ew.scene.remove(gT.root),lx(gT.root),gT=mT(),_T=new t9(gT.root),vT=0,hT=null,TE()}rE.onToggle=iE,eE.onToggle=e=>{iE(e),document.body.classList.toggle(`in-garage`,e),e&&nE()},rE.onChange=e=>{e.style&&(nT.style=e.style,ET()),e.view&&(Z.mode=e.view),e.sound!==void 0&&e.sound===$.muted&&$.toggle()},eE.onChange=()=>{aE(),nE(),$.bank(),ww()},eE.onSell=()=>{$.bank(),ww()},eE.onReset=()=>{try{localStorage.removeItem(Cw)}catch{}location.reload()},rE.onReset=()=>eE.onReset();var oE=null,sE=null,cE=new y8(xw),lE=()=>cE.show(d6(Y.inv),Y.inv.guide??0,l6.length);cE.onSkip=()=>{u(`guide_skip`,{step:d6(Y.inv)??`end`}),Y.inv.guide=u6,lE(),ww()};function uE(){g3(Y.inv),aE(),X.hp=X.maxHp,Tw||(Y.inv.guide=0,S6(Y,f6()),pT()),ww(),iE(!1),document.body.classList.remove(`in-garage`),d(`sortie`),$.start(),$.bank(),ST.call(Cy(Y.map).name),lE()}if(!Y.inv.created){if(iE(!0),document.body.classList.add(`in-garage`),Tw)dE();else{sE=new x8(xw),sC(sE.window,tE),nE();let e=()=>{sE.root.remove(),sE=null};sE.onMake=()=>{u(`start_make`),e(),dE()},sE.onQuick=()=>{u(`start_quick`),e(),Y.inv.created=!0,uE()}}}function dE(){let e=h3(Y.inv),t=new C8(xw,Y.inv.body,e,{title:`機体をつくる`,lead:Tw?`持ち物はそのまま残ります。`:`人が乗る機体「術甲」を組みます。素体は見た目、装備は性能、術は乗り手の技です。素体と術は街でいつでも変えられます。選ばなかった装備は、敵が落とすまで手に入りません。`,finish:`start`,pool:t=>[...new Set([...f3(t),...e[t]?[e[t]]:[]])]});oE=t,t.arts=structuredClone(Y.inv.arts),t.onDress=()=>tE.show(vw(t.body,mw(t.picks),t.aim)),sC(t.window,tE),t.onDress(),t.onStart=()=>{Tw||Object.assign(Y.inv,m3(t.body,t.picks)),function(e,t,n){e.body={...t};for(let t of n3){let r=n[t];if(r===(v3(e,t)?.item??null))continue;let i=e.parts.find(e=>e.item===r);r&&!i&&e.parts.push(i={uid:e.nextUid++,item:r,roll:0,level:0,sockets:0,chips:[]}),e.equip[t]=i?.uid??0}e.created=!0}(Y.inv,t.body,t.picks),Y.inv.arts=t.arts,t.root.remove(),oE=null,uE()}}function fE(){Sw.setPixelRatio(Math.min(devicePixelRatio,2)),Sw.setSize(innerWidth,innerHeight)}TE(),lE(),bT.onFirstInput=()=>$.start(),bT.onHelp=()=>ST.toggleHelp(),addEventListener(`resize`,fE),fE();var pE={armR:new L,armL:new L},mE=new L,hE=e=>(Math.random()-.5)*2*e;function gE(e=0){let t=Math.random()*Math.PI*2,n=1+Math.random()*2.4;Q.sparks.emit({x:X.pos.x+Math.sin(t)*n,y:X.pos.y+.2,z:X.pos.z+Math.cos(t)*n,vx:X.vel.x*.6,vy:2.5+e+Math.random()*(3+e),vz:X.vel.z*.6,size:.35,grow:0,life:.5+Math.random()*.5,color:`#b9f5e4`})}var _E=0,vE=0;function yE(e,t){let n={...e},r=Ty(Y.world,n),i=t<.9?1:t>1.5?7:3;for(let e=0;e<i;e++)tT(.22+e*.24+Math.random()*.2,()=>{let e={x:n.x+hE(4*t),y:r+1+Math.random()*4*t,z:n.z+hE(4*t)};Q.burst(e,{x:0,y:1,z:0},(.35+Math.random()*.4)*Math.min(1.8,t)),oT.chips(e,{x:0,y:-1,z:0},`#4a443c`,3,.8*Math.min(1.5,t)),t>.9&&$.play(`pop`,{gain:.6,at:e,late:!0}),Z.shake(.16*yT(e))});if(!(t<.9))for(let e=0;e<46;e++)tT(.5+e*.11,()=>{let i=1-e/46,a={x:n.x+hE(1.6*t),y:r+.6,z:n.z+hE(1.6*t)};Q.sparks.emit({...a,vx:hE(1.5),vy:5+Math.random()*6,vz:hE(1.5),size:(1.6+Math.random()*1.8)*i*Math.min(1.6,t),grow:.2,life:.45,color:e%3?`#ff7a2b`:`#ffd27a`}),e%3==0&&Q.puffs({...a,y:r+4},1,1,1.7*t,`#2b2826`,1.9)})}function bE(e,t){let n=e>100?3:1;for(let r=0;r<n;r++){let n={x:X.pos.x+hE(1.5),y:X.pos.y+2+Math.random()*6,z:X.pos.z+hE(1.5)},i=_T.strike(n,t,S7(e)*(r?.6:1));i&&Z.mode!==`cockpit`&&(Q.hit(i,t,e>60),oT.chips(i,t,m4[Y.inv.body.scheme].main,e>60?5:2,.6))}}function xE(e,t){let n=v3(Y.inv,e),r=gT.gear?.[e]??[];for(let e of r){e.getWorldPosition(mE);let n={x:Math.cos(X.yaw),z:-Math.sin(X.yaw)},r=Math.sign((mE.x-X.pos.x)*n.x+(mE.z-X.pos.z)*n.z)||hE(1);Z.mode===`cockpit`?e.parent?.remove(e):oT.throw(e,{x:t.x*9+n.x*r*9,y:13+Math.random()*5,z:t.z*9+n.z*r*9},7,.45)}gT.gear[e]=[];for(let e=0;e<26;e++)Q.sparks.emit({x:X.pos.x+hE(1.5),y:X.pos.y+4+hE(2.5),z:X.pos.z+hE(1.5),vx:hE(18),vy:hE(12)+6,vz:hE(18),size:.4,grow:.3,life:.3+Math.random()*.4,color:e%3?`#ffb347`:`#fff6d8`,gravity:34});$.breakOff(),Z.shake(.6),vE=Math.max(vE,.25),n&&ST.call(`${s3(n.item).name}が吹き飛んだ`,`${s3(n.item).weight} t 軽くなった。街で直せる`)}var SE=new Set;function CE(e,t,n){let r=dT[e],{scale:i}=x2(r.enemy),a=i>.9,o=i<.6;r.bisect(n.dir,n.tilt,sT,Ty(Y.world,r.enemy.pos)),$.shed(t),Z.shake(a?.7:.35),_E=Math.max(_E,a?.13:.08),vE=Math.max(vE,a?.7:o?.12:.4),n.clean&&!o?ST.call(`一刀両断`,a?`機体を修復した`:``):a&&ST.call(`撃破`,`機体を修復した`),tT(.95,()=>{$.explode(t,a),Q.burst({...t,y:t.y-2*i},{x:0,y:1,z:0},a?.9:.4),Z.shake((a?.5:.2)*yT(t)),yE(t,i)})}var wE=e=>[E4(e.mats)?`素材 ${E4(e.mats)}`:``,e.parts.length?`部品 ${e.parts.length}`:``,e.chips.length?`チップ ${e.chips.length}`:``,e.hand?s3(e.hand.item).name:``].filter(Boolean).join(`・`);function TE(){hT&&=(hT.parent?.remove(hT),lx(hT),null);let e=Y.inv.cargo.hand;e&&(hT=lb(function(e){let t=new na,n=function(e){for(let[t,n]of Object.entries(l4.enemies))for(let[r,i]of Object.entries(n.parts))if(i===e)return{type:t,part:r};return null}(e),r;if(n&&n.part!==`head`){let e=n9(tS[n.type]);(r=n.part===`legs`?e.legL.thigh:e.parts[n.part]).removeFromParent(),r.scale.setScalar(Math.min(nS,x2(n).scale))}else r=sx([ix(`#6f6a5c`,2.2,1.5,1.7,0,0,0,.8),ix(`#c9a23a`,2.3,.25,.4,0,0,0,.8)],nx());r.position.set(0,0,0),r.rotation.set(0,0,0),r.updateMatrixWorld(!0);let i=new Ea().setFromObject(r).getCenter(new L);return r.position.sub(i),t.add(r),t.rotation.set(-1.22,0,-.3),t.position.set(1.9,2.3,-.5),t}(e.item)),gT.upper.add(hT))}function EE(e){switch(e.type){case`dash`:Z.kickFov(13),Z.shake(.22),$.dash(),X.grounded&&Q.ring(X.pos,12,13,2.2);break;case`land`:if(e.slam){Z.punch(24+e.impact*14),Z.shake(.55+e.impact*.45),$.slam(),gT.crouchVel+=20,Q.ring(X.pos,44,24,4),Q.ring(X.pos,16,9,3,`#5f5746`);break}Z.punch(4+e.impact*17),Z.shake(e.impact*.75),$.land(e.impact),gT.crouchVel+=6+e.impact*15,Q.ring(X.pos,8+Math.round(e.impact*24),8+e.impact*16,2.4);break;case`overheat`:$.liftOff(),Z.punch(X.grounded?13:5),Z.shake(.35),X.grounded&&(gT.crouchVel+=13,Q.ring(X.pos,18,13,2.8));break;case`liftBack`:$.liftOn(),Z.punch(-6),gT.crouchVel-=5;for(let e=0;e<26;e++)gE(5);break;case`cast`:{let{school:t}=mv(e.art);aT.cast(e.art,e.pos,e.radius,X.pos),$.art(e.art,e.pos),Z.shake(t===`重`?.3:.12),e.art===`rush`&&(Z.kickFov(16),cT.ready(lT)),e.art===`drop`&&X.vel.y>5&&Q.ring(X.pos,20,14,2.6),e.art===`press`&&Z.punch(6),gT.crouchVel+=5;break}case`guide`:u(`guide_${l6[(e.step?l6.indexOf(e.step):l6.length)-1]}`),lE(),$.guide(!e.step),e.step||ST.call(`これで一人前`,`腕を担いだら、また狩りに出よう。設定から感想を送れます`),ww();break;case`castFail`:$.deny();break;case`quake`:aT.quake(e.pos,e.radius),Z.shake(.7),_E=Math.max(_E,.05);break;case`slash`:e.by===`rush`&&(cT.strike(gT,!0),$.slash(e.pos),_E=Math.max(_E,.07)),Q.hit(e.pos,e.dir,e.by===`armL`),dT[e.enemy].hit(Y.lock.part,!0),dT[e.enemy].wound(Y.lock.part,e.pos,e.dir,60);break;case`swing`:{let t=e.arm===`armL`;cT.ready({move:e.move,side:t?`L`:`R`,color:t?`heavy`:`steel`,span:t?[2.6,5.4]:[1,6.2],wind:e.time}),X.dashTime>0&&Z.kickFov(8);break}case`swingHit`:{let t=e.arm===`armL`,{last:n}=e;cT.strike(gT,e.hits>0),$.swing(t,e.hits>0,e.move===`chop`),e.move===`chop`?(Z.shake(.5),Z.punch(8),gT.crouchVel+=10,Q.ring({x:X.pos.x+Math.sin(X.yaw)*7,y:X.pos.y,z:X.pos.z+Math.cos(X.yaw)*7},16,11,2.6)):e.hits&&Z.shake(t?.45:n?.35:.2),e.hits&&(_E=Math.max(_E,t?.13:n?.09:.05));break}case`reflect`:$.reflect(),Q.light(e.pos,2),Q.sparks.emit({...e.pos,size:4,grow:.4,life:.14,color:`#f1dcff`});break;case`enemyLand`:Q.ring(e.pos,e.hard?22:9,e.hard?16:8,e.hard?3:2),Z.shake((e.hard?.5:.2)*yT(e.pos)),e.hard?$.slam(e.pos):$.thud(!0,e.pos),dT[e.enemy].hit(`core`,!0);break;case`burst`:{let t=Math.min(1,e.amount/700);aT.burst(e.pos,6+9*t,t),Q.burst({...e.pos,y:e.pos.y+2},{x:0,y:1,z:0},.4+t),Z.shake((.2+.5*t)*yT(e.pos)),_E=Math.max(_E,.03+.07*t),t>.4&&(vE=Math.max(vE,.3)),$.burst(e.pos,t);break}case`levelUp`:$.levelUp(),ST.call(`乗り手 Lv ${e.level}`,`術の点を1つ得た。街の格納庫で振れる`),ww();break;case`fire`:{let t=e.arm===`armL`,n=pE[e.arm];Z.mode===`chase`?Q.muzzle(n,X.yaw,t):Q.light(n,t?5:1),t?($.gun(v3(Y.inv,`armL`).item),Z.shake(.3),Z.punch(2.5),gT.recoilL=1,Z.recoilL=1):(e.kind===`missile`?$.missile():$.gun(v3(Y.inv,`armR`).item),Z.shake(.035),gT.recoilR=1,Z.recoilR=1);break}case`hit`:{let{heavy:t}=e;Q.hit(e.pos,e.dir,t),dT[e.enemy].hit(e.part,t),dT[e.enemy].wound(e.part,e.pos,e.dir,e.damage),t?($.heavyHit(e.pos),_E=Math.max(_E,.03)):$.hit(e.pos);break}case`damage`:if(xT.add(e),e.crit){for(let t=0;t<9;t++){let n=Math.random()*Math.PI*2;Q.sparks.emit({...e.pos,vx:Math.cos(n)*(14+Math.random()*16),vy:hE(18)+4,vz:Math.sin(n)*(14+Math.random()*16),size:.5,grow:.1,life:.16+Math.random()*.14,color:t%3?`#ffe9a0`:`#ffffff`})}$.crit(e.pos)}break;case`spark`:Math.hypot(e.pos.x-X.pos.x,e.pos.z-X.pos.z)<5&&e.kind!==`rifle`?Q.light(e.pos,3):Q.impact(e.pos,e.kind),e.kind===`shell`&&($.heavyHit(e.pos),Z.shake(.5*yT(e.pos)));break;case`blast`:Q.burst(e.pos,{x:0,y:1,z:0},Math.min(1.5,e.radius/11)),$.blast(e.pos),Z.shake(.3*yT(e.pos));break;case`loot`:if(e.loot.kind!==`mat`&&$.drop(e.loot.kind,e.loot.pos),e.loot.kind===`chip`){let{pos:t}=e.loot;ST.call(`ICチップが出た`,c3(e.loot.chip).name),vE=Math.max(vE,.5),Q.light({...t,y:t.y+3},6);for(let e=0;e<60;e++){let n=e/60*Math.PI*2;Q.sparks.emit({...t,y:t.y+.5,vx:Math.sin(n)*13,vy:8+Math.random()*26,vz:Math.cos(n)*13,size:.6,grow:.2,life:.5+Math.random()*.6,color:e%3?`#4fe3ff`:`#ffffff`,gravity:22})}}break;case`pickup`:{let t=e.loot;$.pick(t.kind),t.kind===`mat`?ST.note(`${S4(t.mat)} ×${t.amount}`):t.kind===`part`?ST.note(`部品 ${s3(t.part.item).name}${t.part.roll?` +${Math.round(t.part.roll*100)}%`:``}`,`part`):ST.call(c3(t.chip).name,Sb(t.chip).join(`、`)),ww();break}case`carry`:TE(),e.item&&ST.call(`${s3(e.item).name}を抱えた`,`${s3(e.item).weight} t。左腕の武器は使えない`),ww();break;case`cargoFull`:$.deny(),ST.call(`収納がいっぱい`,`部品は、あと1つだけ手で持てる`);break;case`built`:$.breakOff(),Q.ring(X.pos,40,22,3),fT.load(Y.world,!0),ST.call(`帰還ポイントを建てた`,`街といつでも行き来できる`),ww();break;case`travel`:d(`visit_${e.map}`),pT(),xT.clear(),$.travel(),wT.classList.remove(`show`),wT.offsetWidth,wT.classList.add(`show`),ST.call(Cy(e.map).name),ww();break;case`bank`:$.bank(),ST.note(`倉庫へ ${wE(e.cargo)}`,`part`),TE(),ww();break;case`cargoLost`:ST.note(`失った ${wE(e.cargo)}`),TE(),ww();break;case`damageStage`:if(SE.has(e.enemy))break;dT[e.enemy].shed(e.part,e.stage,e.dir),$.shed(dT[e.enemy].enemy.pos);break;case`partBreak`:{let t=x2(dT[e.enemy].enemy).jam&&e.part===`head`?`ドローンの映像が戻った`:{armR:`砲撃が止まった`,armL:`ミサイルが止まった`,head:`照準が乱れた`,legs:`動きが鈍った`,core:``}[e.part];dT[e.enemy].break(e.part,e.dir),$.breakOff(e.pos),Z.shake(.75),Z.punch(5),ST.call(`${r4(dT[e.enemy].enemy,e.part)} 破壊`,t),_E=.09,vE=.42;break}case`enemyDown`:if(d(`first_kill`),e.cut&&d(`first_cut`),e.cut){CE(e.enemy,e.pos,e.cut);break}dT[e.enemy].explode(),$.explode(e.pos,x2(dT[e.enemy].enemy).scale>.9),yE(e.pos,x2(dT[e.enemy].enemy).scale),x2(dT[e.enemy].enemy).scale<.9?(Z.shake(.24),_E=Math.max(_E,.025)):(Z.shake(1),ST.call(`撃破`,`機体を修復した`),_E=.12,vE=.6);break;case`enemySpawn`:dT[e.enemy].reset();break;case`enemyAlert`:e.quiet||$.alert(),i4(dT[e.enemy].enemy,X.maxHp)&&ST.call(`格上に見つかった`,`一撃で大破する。離れれば振り切れる`);break;case`enemyArrive`:Q.ring(dT[e.enemy].enemy.pos,8,7,1.8);break;case`enemyGiveUp`:X.down<=0&&!Y.enemies.some(e=>e.mode===`fight`)&&ST.call(`振り切った`);break;case`enemyCharge`:i4(dT[e.enemy].enemy,X.maxHp)&&$.charge(dT[e.enemy].enemy.pos);break;case`enemyFire`:e.kind===`shell`?($.incoming(e.pos,x2(dT[e.enemy].enemy).scale),Q.burst(e.pos,{x:0,y:0,z:0},x2(dT[e.enemy].enemy).scale>.9?.3:.08)):($.missile(e.pos),Q.puffs(e.pos,4,3,1.2,`#cfc3a5`,.7));break;case`playerHit`:$.hurt(e.damage),gT.crouchVel+=Math.min(14,e.damage/22),ST.hurt(e.damage),bE(e.damage,e.dir),Z.shake(.18+e.damage/220),Z.punch(Math.min(4,.6+e.damage/40));break;case`playerDown`:u(`down`,{map:Y.map}),$.explode(),Q.burst({x:X.pos.x,y:X.pos.y+5,z:X.pos.z},{x:0,y:1,z:0},1.6),ST.call(`大破`,`街へ運ばれる`),vE=.8;break;case`playerSpawn`:case`repaired`:aE();break;case`gearLost`:xE(e.slot,e.dir)}}var eD=new R(`#5c5048`),tD=0,nD=0,rD=0,iD=performance.now(),aD=0;Sw.setAnimationLoop(function(e){let t=Math.min(.05,Math.max(.001,(e-iD)/1e3));iD=e;let n=sE??oE??(eE.isOpen?eE:null);if(n){$.hold(`jet`,0),$.hold(`hover`,0),tE.render(Sw,nT,n.window.getBoundingClientRect());return}let r=rE.isOpen?0:t*(_E>0?(_E-=t,.03):vE>0?(vE-=t,.35):1);rE.isOpen||function(e,t){f+=e;for(let e of bl.minutes)f>=e*60&&!o.has(`play_${e}min`)&&d(`play_${e}min`,t())}(t,()=>({map:Y.map,right:v3(Y.inv,`armR`)?.item??``,left:v3(Y.inv,`armL`)?.item??``,style:nT.style})),aD+=r,bT.locked=Y.lock.enemy!==null;let i=Y.lock.part,a=bT.read(t),s=rE.isOpen?[]:function(e,t,n){let r=[],i=e.player,a=i.down>0,o=a?m6():e.world.safe?{...t,fire:!1}:t,s=function(e,t,n,r,i,a){if(i&&(e.enabled=!e.enabled,e.enemy=null,e.wait=0),!e.enabled)return null;let o=n.find(t=>t.id===e.enemy)??null;return o&&(o.mode===`dead`||uy(t.pos,o.pos)>e.range*u4.lock.breakScale)&&(e.enemy=null,e.wait=n.some(e=>e.mode===`fight`&&uy(t.pos,e.pos)<u4.lock.swarmRange)?u4.lock.swarmDelay:u4.lock.retargetDelay,o=null),o&&o.mode!==`fight`&&n.some(e=>e.mode===`fight`&&uy(t.pos,e.pos)<u4.lock.swarmRange)&&(e.enemy=null,o=null),e.wait=Math.max(0,e.wait-a),!o&&e.wait===0&&(o=function(e,t,n,r){let{coneCos:i}=u4.lock,a=null,o=1/0;for(let s of t){let t=uy(e.pos,s.pos);if(s.mode===`dead`||s.arrive>0||t>r)continue;let c=((s.pos.x-e.pos.x)*Math.sin(e.yaw)+(s.pos.z-e.pos.z)*Math.cos(e.yaw))/(t||1);if(c<i&&t>25)continue;let l=t*(1.6-c)*(s.mode===`fight`?.6:1)*(b6(e,s,n)?2.5:1);l<o&&(o=l,a=s)}return a}(t,n,r,e.range))&&(e.enemy=o.id,e.part=y6(o)),o&&!S2(o,e.part)&&(e.part=y6(o)),o}(e.lock,i,e.enemies,e.world,o.lock,n);if(s&&(o.partX||o.partY)){let t=function(e,t,n,r,i){let a=Math.sin(e.yaw),o=Math.cos(e.yaw),s=n=>{let r=E2(t,n);return{x:-(r.x-e.pos.x)*o+(r.z-e.pos.z)*a,y:r.y}},c=s(n),l=Math.hypot(r,i)||1,u=n,d=1/0;for(let e of y2){if(e===n||!S2(t,e))continue;let a=s(e),o=a.x-c.x,f=a.y-c.y,p=(o*r+f*i)/l,m=Math.abs(o*i-f*r)/l;if(p<.25)continue;let h=p+m*1.8;h<d&&(d=h,u=e)}return u}(i,s,e.lock.part,o.partX,o.partY);if(t!==e.lock.part)e.lock.part=t;else if(Math.abs(o.partX)>Math.abs(o.partY)){let t=function(e,t,n,r,i){let a=t=>Math.atan2(t.pos.x-e.pos.x,t.pos.z-e.pos.z),o=a(t),s=null,c=1.3;for(let l of n){if(l===t||l.mode===`dead`||l.arrive>0||uy(e.pos,l.pos)>i)continue;let n=-cy(a(l)-o)*Math.sign(r);n>0&&n<c&&(c=n,s=l)}return s}(i,s,e.enemies,o.partX,e.lock.range);t&&(s=t,e.lock.enemy=t.id,e.lock.part=y6(t))}}let c=null;if(s){let t=tb(i),n=E2(s,e.lock.part);c={yaw:Math.atan2(n.x-t.x,n.z-t.z),pitch:Math.atan2(n.y-t.y,Math.hypot(n.x-t.x,n.z-t.z))}}i.mass=n6(e.stats,e.inv.cargo)-i.lost.reduce((t,n)=>t+(rb(e,n)?.weight??0),0);let l=e.inv.arts.set[o.art];l&&!function(e,t,n){let r=gv(e.inv.arts,t);if(!r||p2(e,t))return!1;let i=e.player,a=e.casting,o=u2(e),s=Math.sin(i.yaw),c=Math.cos(i.yaw),l=o?iy(o.pos.x,0,o.pos.z):iy(i.pos.x+s*dv.reach,0,i.pos.z+c*dv.reach),u=yv(t,r),d=vv(r),f=t===`drop`||t===`ward`||t===`feather`||t===`shards`||t===`rush`;if(a.wait[t]=mv(t).cooldown,n.push({type:`cast`,art:t,pos:f?{...i.pos}:l,radius:u}),t===`pull`){a.pulls.push({pos:l,left:dv.list.pull.time,level:r});for(let t of d2(e,l,u))f2(e,t,`core`,dv.list.pull.damage*d,n)}else if(t===`lift`)for(let t of d2(e,l,u))a4(t,n),t.float=dv.list.lift.time*(1+(d-1)*.5)*c2(t),t.fall=dv.list.lift.damage*d,t.burst=dv.list.lift.burst,t.extend=dv.list.lift.extend*c2(t),t.air<=0&&(t.stored=0);else if(t===`press`)for(let t of d2(e,l,u)){let r=t.air>.5;t.stun=t.pin=Math.max(t.stun,dv.list.press.time*d*c2(t)),r?(t.float=0,t.airVel=-70,t.burst=dv.list.press.burst,t.fall+=(dv.list.press.crash+dv.list.press.damage)*d,a4(t,n)):f2(e,t,`core`,dv.list.press.damage*d,n)}else if(t===`drop`)a.drop={rise:i.pos.y>6?0:dv.list.drop.rise,top:i.pos.y,level:r},a.drop.rise>0&&(i.vel.y=dv.list.drop.jump,i.grounded=!1);else if(t===`rush`){let t=o?uy(o.pos,i.pos):dv.reach;i.dashDir=o&&t>1?yy(i.pos,o.pos):{x:s,z:c},i.dashTime=Math.min(dv.list.rush.reach,t+5)/B.dash.speed,i.vel.y=o?ay((o.pos.y-i.pos.y)/i.dashTime,0,60):0,a.rush={enemy:o?.id??null,part:o?e.lock.part:`core`,level:r}}else if(t===`shards`){let t=dv.list.shards;for(let n=0;n<t.count;n++){let r=i.yaw+(n+.5)/t.count*Math.PI*2,a=iy(i.pos.x+Math.sin(r)*3.4,i.pos.y+4+n%3,i.pos.z+Math.cos(r)*3.4),l=o?iy(Math.sin(r),.9,Math.cos(r)):iy(s+Math.sin(r)*.15,.05,c+Math.cos(r)*.15),u=Math.hypot(l.x,l.y,l.z)/t.speed;e.shots.push({id:e.nextShot++,kind:`shard`,arm:`art`,pos:a,vel:iy(l.x/u,l.y/u,l.z/u),life:2.4,damage:t.damage*d,homing:o?t.homing:0,blast:0,size:1,aim:o?{enemy:o.id,part:e.lock.part}:null})}}else t===`ward`?a.ward=dv.list.ward.time*d:t===`feather`&&(a.feather=dv.list.feather.time*d);return o2(i,mv(t).energy,n),!0}(e,l,r)&&r.push({type:`castFail`}),function(e,t){let n=e.player,r=e.casting;for(let e of Object.keys(r.wait))r.wait[e]=Math.max(0,r.wait[e]-t);r.ward=Math.max(0,r.ward-t),r.feather=Math.max(0,r.feather-t);let i=r.feather>0,a=dv.list.feather;if(n.lift=e.stats.lift*(i?a.lift:1),n.speed=e.stats.speed*(i?a.speed:1),n.thrift=i?a.thrift:1,n.dive=0,n.down>0&&(r.drop=r.rush=null),!r.drop||(r.drop.top=Math.max(r.drop.top,n.pos.y),(r.drop.rise-=t)>0))return;n.dive=dv.list.drop.dive;let o=u2(e);if(!o||uy(o.pos,n.pos)>dv.range*.8)return;let s=Math.max(.05,(n.pos.y-o.pos.y)/n.dive),c=Math.hypot(o.pos.x-n.pos.x,o.pos.z-n.pos.z)/s,l=Math.min(1,95/Math.max(1,c))/s;n.vel.x=(o.pos.x-n.pos.x)*l,n.vel.z=(o.pos.z-n.pos.z)*l}(e,n),a2(i,o,n,e.world,r,c),function(e,t,n){let r=e.player,i=e.casting;if(i.drop&&i.drop.rise<=0&&r.grounded){let t=dv.list.drop,{level:a,top:o}=i.drop,s=yv(`drop`,a),c=ay(.7+(o-r.pos.y)/t.heightBonus,.7,2.2),l=t.damage*vv(a)*c*(r.mass/fv.usual);i.drop=null,n.push({type:`quake`,pos:{...r.pos},radius:s,power:c});for(let i of d2(e,r.pos,s))i.stun=Math.max(i.stun,t.stun*c2(i)),f2(e,i,`core`,l*(1-.5*ay(uy(i.pos,r.pos)/s,0,1)),n)}if(i.rush){let t=yv(`rush`,i.rush.level),a=e.enemies.filter(e=>e.mode!==`dead`&&(i.rush.enemy===null||e.id===i.rush.enemy)&&uy(e.pos,r.pos)<t+x2(e).radius*x2(e).scale)[0];if(a){let t=S2(a,i.rush.part)?i.rush.part:`core`,o=E2(a,t),s=iy(r.dashDir.x,0,r.dashDir.z);n.push({type:`slash`,by:`rush`,enemy:a.id,pos:o,dir:s}),by(e,a,t,dv.list.rush.damage*vv(i.rush.level),s,dv.list.rush.tilt,n),S2(a,`core`)||(r.dashTime=0,r.vel.x*=lv.slayBrake,r.vel.z*=lv.slayBrake),i.rush=null}else r.dashTime<=0&&(i.rush=null)}for(let n of i.pulls){n.left-=t;for(let r of d2(e,n.pos,yv(`pull`,n.level))){let e=uy(r.pos,n.pos);if(r.stun=Math.max(r.stun,.12),e<.5)continue;let i=Math.min(e,dv.list.pull.force*c2(r)*t)/e;r.pos.x+=(n.pos.x-r.pos.x)*i,r.pos.z+=(n.pos.z-r.pos.z)*i}}i.pulls=i.pulls.filter(e=>e.left>0),i.ward>0&&function(e,t){let n=e.player,r=iy(n.pos.x,n.pos.y+B.bodyHeight,n.pos.z),i=yv(`ward`,gv(e.inv.arts,`ward`)||1);for(let n of e.shots){if(n.arm||dy(n.pos,r)>i)continue;let a=e.enemies.filter(e=>e.mode!==`dead`).sort((e,t)=>uy(e.pos,n.pos)-uy(t.pos,n.pos))[0],o=Math.hypot(n.vel.x,n.vel.y,n.vel.z)*1.3,s=a?E2(a,`core`):iy(n.pos.x-n.vel.x,n.pos.y+20,n.pos.z-n.vel.z),c=dy(s,n.pos)||1;n.vel=iy((s.x-n.pos.x)/c*o,(s.y-n.pos.y)/c*o,(s.z-n.pos.z)/c*o),n.arm=`art`,n.aim=a?{enemy:a.id,part:`core`}:null,n.life=2.5,t.push({type:`reflect`,pos:{...n.pos}})}}(e,n)}(e,n,r),a&&(i.down-=n,i.down<=0&&(Object.assign(i,r2(e.stats.maxHp,e.stats.speed,e.stats.energy)),e.leaving=l3(),r.push({type:`playerSpawn`}))),e.world.safe&&(i.hp=Math.min(i.maxHp,i.hp+B.baseRepair*n),i.hp===i.maxHp&&i.lost.length&&(i.lost=[],r.push({type:`repaired`})),r6(e.inv.cargo)>0&&r.push({type:`bank`,cargo:function(e){let t=e.cargo;for(let n of T4(t.mats))t3(e.mats,n,t.mats[n]);return t.hand&&e.parts.push(t.hand),e.parts.push(...t.parts),e.chips.push(...t.chips),e.cargo=u3(),t}(e.inv)})),e.drone.left=Math.max(0,e.drone.left-n),function(e,t,n,r){let i=e.player;for(let a of[`armR`,`armL`]){let o=e.swing[a];if(o.rest=Math.max(0,o.rest-n),o.recover=Math.max(0,o.recover-n),o.left<=0)continue;if(o.left-=n,i.dashTime<=0){let e=1-sy(lv.plant,n);i.vel.x*=e,i.vel.z*=e}let s=e.stats[a].melee;if((i.down>0||!s)&&(o.left=0),o.left>0||i.down>0||!s)continue;o.recover=s.recover;let c=gy(e,a);o.step%=c.length;let{tilt:l,arc:u=s.arc}=c[o.step],d=c[o.step].rate*(o.finish?lv.finish:1),f=iy(Math.sin(i.yaw),0,Math.cos(i.yaw)),p=e.enemies.filter(e=>{if(e.mode===`dead`||e.arrive>0||uy(e.pos,i.pos)>s.reach+vy(e))return!1;let n=e.pos.y-i.pos.y;return n>s.reach||n<-lv.low?!1:e===t||uy(e.pos,i.pos)<vy(e)||Math.abs(cy(Math.atan2(e.pos.x-i.pos.x,e.pos.z-i.pos.z)-i.yaw))<u*Math.PI/360});r.push({type:`swingHit`,arm:a,step:o.step,move:c[o.step].move,last:o.step===c.length-1,hits:p.length});for(let n of p){let i=n===t,o=i&&S2(n,e.lock.part)?e.lock.part:`core`;r.push({type:`slash`,by:a,enemy:n.id,pos:E2(n,o),dir:f}),by(e,n,o,e.stats[a].damage*d*(i||!t?1:lv.sweep),f,a===`armL`?-l:l,r)}i.vel.x*=lv.brake,i.vel.z*=lv.brake}}(e,s,n,r);for(let t of[`armR`,`armL`]){let a=e.stats[t];if(e.wait[t]=Math.max(o.fire?-n:0,e.wait[t]-n),!o.fire||e.wait[t]>0||t===`armL`&&e.inv.cargo.hand||!_y(e,t))continue;if(a.melee){xy(e,t,s,o.moveY,r)&&(e.wait[t]+=a.interval);continue}e.wait[t]+=a.interval;let[c,l,u]=u4.muzzle[t],d=fy(i.pos,i.yaw,iy(c,l+Math.sin(i.pitch)*u,u*Math.cos(i.pitch))),f=s?g2(d,E2(s,e.lock.part),s.vel,a.speed):fy(tb(i),i.yaw,iy(0,Math.sin(i.pitch)*150,Math.cos(i.pitch)*150));e.shots.push({id:e.nextShot++,kind:a.kind,arm:t,blast:a.blast,pos:d,vel:_2(d,f,a.speed,a.spread,e.rng),life:a.life,damage:a.damage,homing:a.homing,size:a.size,aim:s?{enemy:s.id,part:e.lock.part}:null}),t===`armL`&&ib(i,iy(-Math.sin(i.yaw),0,-Math.cos(i.yaw)),fv.recoil*Math.sqrt(a.damage/u4.heavyDamage)),r.push({type:`fire`,arm:t,kind:a.kind})}let u={pos:i.pos,vel:i.vel,height:B.bodyHeight,active:i.down<=0};for(let t of e.enemies){let{ram:i}=s4(t,u,n,e.world,e.rng,t=>e.shots.push({...t,id:e.nextShot++}),r);i&&ab(e,x2(t).ram.damage*t.power.damage,iy(Math.sin(t.yaw),0,Math.cos(t.yaw)),r)}(function(e){let t=e.filter(e=>e.mode!==`dead`);for(let e=0;e<t.length;e++)for(let n=e+1;n<t.length;n++){let r=t[e],i=t[n],a=(x2(r).radius*x2(r).scale+x2(i).radius*x2(i).scale)*1.15,o=uy(r.pos,i.pos);if(o>=a||o<1e-6)continue;let s=(a-o)/o/2,c=(i.pos.x-r.pos.x)*s,l=(i.pos.z-r.pos.z)*s;r.pos.x-=c,r.pos.z-=l,i.pos.x+=c,i.pos.z+=l}})(e.enemies),e.shots=e.shots.filter(t=>function(e,t,n,r){let i=e.player,a=iy(i.pos.x,i.pos.y+B.bodyHeight,i.pos.z);if(t.life-=n,t.homing>0&&t.arm){let r=e.enemies.find(e=>e.id===t.aim?.enemy);t.aim&&r&&r.mode!==`dead`&&nb(t,E2(r,S2(r,t.aim.part)?t.aim.part:`core`),n)}else t.homing>0&&i.down<=0&&nb(t,a,n);let o=t.pos,s=iy(o.x+t.vel.x*n,o.y+t.vel.y*n,o.z+t.vel.z*n),c=Math.hypot(t.vel.x,t.vel.y,t.vel.z),l=iy(t.vel.x/c,t.vel.y/c,t.vel.z/c),u=e=>iy(oy(o.x,s.x,e),oy(o.y,s.y,e),oy(o.z,s.z,e));if(t.arm){let n=null;for(let r of e.enemies)if(r.mode!==`dead`)for(let e of y2){if(!S2(r,e)||r.arrive>0)continue;let i=t.aim?.enemy===r.id&&t.aim.part===e,a=e4(r,e)*(i?u4.aimedHitScale:.8),c=v2(o,s,E2(r,e),a);c!==null&&(!n||c<n.t)&&(n={e:r,part:e,t:c})}if(n&&!e2(e.world,o,u(n.t)))return r.push({type:`hit`,enemy:n.e.id,part:n.part,heavy:t.damage>=u4.heavyDamage,damage:t.damage,pos:u(n.t),dir:l}),a4(n.e,r),ry(e,n.e,n.part,t.damage,ty(t),l,r,u(n.t)),t.blast>0&&eb(e,u(n.t),t.blast,t.damage*u4.blastRate,n.e.id,r),!1}else if(i.down<=0){let n=v2(o,s,a,B.hitRadius+(t.size-1)*.5);if(n!==null&&!e2(e.world,o,u(n)))return r.push({type:`spark`,pos:u(n),kind:t.kind}),ab(e,t.damage,l,r),!1}if(s.y<=0||e2(e.world,o,s)){let n=s.y<=0&&o.y>0?o.y/(o.y-s.y):0;return r.push({type:`spark`,pos:u(n),kind:t.kind}),t.blast>0&&eb(e,u(n),t.blast,t.damage*u4.blastRate,null,r),!1}return t.pos=s,t.life<=0&&t.kind===`missile`&&r.push({type:`spark`,pos:s,kind:t.kind}),t.life>0}(e,t,n,r)),e.loot=function(e,t,n,r,i,a){return e.filter(e=>{if(e.life-=i,t.down>0)return e.life>0;let o=uy(e.pos,t.pos);if(o<l4.pickRange){let{cargo:t}=n,i=r-E3(t);if(e.kind===`mat`){let n=Math.floor(i/l4.matWeight+1e-6),r=Math.min(n,e.amount);return r<=0?e.life>0:(t3(t.mats,e.mat,r),e.amount-=r,a.push({type:`pickup`,loot:{...e,amount:r}}),r===n&&a.push({type:`cargoFull`}),e.amount>0&&e.life>0)}if(e.kind===`part`){if(!t6(e.part,t,r))return e.life>0;t.parts.push(e.part)}else t.chips.push(e.chip);return a.push({type:`pickup`,loot:e}),!1}let s=e.kind===`mat`?E3(n.cargo)>r-l4.matWeight:e.kind===`part`&&!t6(e.part,n.cargo,r);if(o<l4.magnetRange&&!s){let n=Math.min(1,l4.magnetSpeed*i/o);e.pos.x+=(t.pos.x-e.pos.x)*n,e.pos.z+=(t.pos.z-e.pos.z)*n}return e.life>0})}(e.loot,i,e.inv,e.stats.capacity,n,r);for(let t of r)if(t.type===`enemyAlert`){let{group:n}=e.enemies[t.enemy];for(let t of e.enemies)t.group===n&&a4(t,r)}else if(t.type===`enemyLand`)m2(e,t,r);else if(t.type===`partBreak`)E6(e,t.pos,g6(e.enemies[t.enemy],t.part,e.inv,e.rng,Cy(e.map).power.roll),r);else if(t.type===`enemyDown`){let n=e.enemies[t.enemy];xv(e.inv.arts,dv.exp.gain[n.type]*n.power.hp)&&r.push({type:`levelUp`,level:e.inv.arts.level}),i.down<=0&&(i.hp=Math.min(i.maxHp,i.hp+i.maxHp*x2(n).repair)),E6(e,t.pos,_6(n,e.inv,e.rng),r),n.stored*n.burst>=1&&h2(e,n,iy(t.pos.x,t.pos.y,t.pos.z),n.stored*n.burst,r),n.stored=0,e.stats.chain&&eb(e,t.pos,e.stats.chain.radius,e.stats.chain.damage,n.id,r)}else t.type===`playerDown`&&r6(e.inv.cargo)>0&&r.push({type:`cargoLost`,cargo:i6(e.inv,e.rng)});(function(e,t,n){let{inv:r}=e,i=d6(r);if(!i)return;let a=e.enemies.find(e=>e.group===-1);a?.mode===`dead`&&(a.respawn=Math.min(a.respawn,c6.foe.respawn)),a&&i===`home`&&(a.mode===`dead`?a.respawn=999:Object.assign(a,{mode:`idle`,stun:1,charge:0}));let o=()=>{for(r.guide+=1;d6(r)===`lift`&&!r.arts.set.includes(`lift`)||d6(r)===`slam`&&!(r.arts.set.includes(`press`)&&r.arts.set.includes(`lift`));)r.guide++;t.push({type:`guide`,step:d6(r)})};if(i===`move`){let[t,n]=c6.place.at;(e.map!==c6.place.map||Math.hypot(e.player.pos.x-t,e.player.pos.z-n)>c6.walk)&&o()}else if(i===`tear`){let i=t.find(t=>t.type===`partBreak`&&t.part===`armR`&&e.enemies[t.enemy].group===-1);i?.type===`partBreak`&&(t.some(e=>e.type===`loot`&&e.loot.kind===`part`&&e.loot.part.item===p6)||n(_3(r,p6,e.rng),e.enemies[i.enemy]),o())}else i===`pick`?((e=>[...e.parts,...e.cargo.parts].some(e=>e.item===p6))(r)||r.cargo.hand)&&o():i===`lift`?e.enemies.some(e=>e.mode!==`dead`&&e.air>.5)&&o():i===`slam`?t.some(e=>e.type===`enemyLand`&&e.hard||e.type===`burst`)&&o():i===`home`?e.world.safe&&o():r.parts.some(e=>e.item===p6&&r.equip.armL===e.uid)&&o()})(e,r,(t,n)=>E6(e,n.pos,[{kind:`part`,part:t}],r));let d=e.world.portals?.find(e=>Math.hypot(i.pos.x-e.x,i.pos.z-e.z)<6);return d?e.portalReady&&i.down<=0&&(e.leaving={map:d.to,at:d.at}):e.portalReady=!0,e.leaving&&(x6(e,e.leaving),e.leaving=null,r.push({type:`travel`,map:e.map})),r}(Y,a,r);i!==Y.lock.part&&(a.partX||a.partY)&&$.tick(),SE=new Set(s.flatMap(e=>e.type===`enemyDown`&&e.cut?[e.enemy]:[])),s.forEach(EE),gT.root.visible=Z.mode===`chase`&&X.down<=0,gT.root.position.set(X.pos.x,X.pos.y,X.pos.z),gT.root.rotation.y=X.yaw;let c=Math.sin(X.yaw),l=Math.cos(X.yaw);tD=a.fire||Y.lock.enemy!==null?1.6:tD-r,nD+=((X.overheated?1:Math.min(.6,Math.max(0,i2(X)-1)))-nD)*Math.min(1,r*7);let u=g9(gT,{forward:X.vel.x*c+X.vel.z*l,right:-X.vel.x*l+X.vel.z*c,walkSpeed:B.walkSpeed*X.speed*t2(`speed`,i2(X)),grounded:X.grounded,boosting:X.boosting,pitch:X.pitch,aiming:tD>0,tempo:Math.min(1.08,Math.max(.62,1.35-i2(X)*.42)),burden:nD},r);if(hT&&gT.arms&&u9(gT.arms.L,1,-1.25),cT.waiting&&!Y.casting.rush&&cT.strike(gT,!1),cT.update(gT,r,X.grounded),u&&nD>.4?(Z.punch(3+nD*5),Z.shake(.12+nD*.22),$.heavyStep(),Q.ring(X.pos,9,8,2.4)):u&&(Z.punch(.9),$.step(),Q.ring(X.pos,2,3,1.4)),gT.root.updateWorldMatrix(!0,!0),X.down<=0&&function(){let e=X.dashTime>0?3:+!!X.boosting;if(e!==0||X.rising){for(let t of gT.nozzles){t.getWorldPosition(mE);let n=X.rising?-26:-5,r=e*-9;for(let t=0;t<1+e;t++)Q.sparks.emit({x:mE.x+hE(.2),y:mE.y+hE(.2),z:mE.z+hE(.2),vx:X.vel.x*.75+Math.sin(X.yaw)*r+hE(2),vy:X.vel.y+n+hE(2),vz:X.vel.z*.75+Math.cos(X.yaw)*r+hE(2),size:1.1+e*.25,grow:.2,life:.12+Math.random()*.12,color:t%2?`#7ff2d8`:`#fff3c4`})}X.grounded&&X.boosting&&Math.random()<.6&&Q.ring(X.pos,1,4,1.8)}}(),function(){let e=Math.hypot(X.vel.x,X.vel.z);if(X.overheated&&X.grounded&&e>12){for(let e=0;e<4;e++)Q.sparks.emit({x:X.pos.x+hE(1.3),y:X.pos.y+.2,z:X.pos.z+hE(1.3),vx:X.vel.x*.35+hE(5),vy:3+Math.random()*7,vz:X.vel.z*.35+hE(5),size:.7,grow:0,life:.2+Math.random()*.3,color:e%2?`#ffb45a`:`#fff0c0`});Q.ring(X.pos,1,5,2.4),Math.random()<.2&&$.scrape(),Z.shake(.16)}X.overheated||!X.grounded||X.down>0||Math.random()>(X.boosting?.5:.14)||gE()}(),vT=Math.max(vT,1-X.hp/X.maxHp),gT.materials.core.color.setScalar(1).lerp(eD,vT*.45),_T.update(r),Z.mode===`chase`&&X.down<=0&&Math.random()<r*6*Math.max(0,vT-.3)){let e=_T.vent();if(e&&(Q.puffs(e,1,.8,.6,`#3a3632`,.9),Math.random()<.4))for(let t=0;t<5;t++)Q.sparks.emit({x:e.x,y:e.y,z:e.z,vx:hE(6),vy:2+Math.random()*5,vz:hE(6),size:.28,grow:.3,life:.4,color:`#ffc46a`,gravity:30})}$.listen(X.pos,X.yaw);let p=rE.isOpen||X.down>0?0:X.dashTime>0?1:Math.max(X.boosting?.62:0,X.rising?.75:0);p>0&&rD===0&&X.dashTime<=0&&$.ignite(),rD=p,$.hold(`jet`,p*.42,p),$.hold(`hover`,Y.drone.left>0&&!rE.isOpen?.03:0,.6),function(e){for(let t of eT)t.t-=e;let t=eT.filter(e=>e.t<=0);eT=eT.filter(e=>e.t>0),t.forEach(e=>e.run())}(r),aT.update(r,Y.casting,X.pos,aD),CT.update(Y);for(let e of dT){let t=e.enemy.id===Y.lock.enemy?Y.lock.part:null;if(!e.update(r,aD,t,X.pos))continue;let{scale:n}=x2(e.enemy);n>.9&&Q.ring(e.enemy.pos,3*n,4*n,1.6);let i=yT(e.enemy.pos);n>2&&i>0&&($.stomp(i,e.enemy.pos),Z.shake(.3*i))}Z.update(X,r,t,aD,Y.lock.enemy!==null),Z.mode===`cockpit`?(Z.camera.updateMatrixWorld(!0),pE.armR.set(0,.02,-1).applyMatrix4(Z.gunR.matrixWorld),pE.armL.set(0,0,-.75).applyMatrix4(Z.gunL.matrixWorld)):(gT.muzzleR.getWorldPosition(pE.armR),gT.muzzleL.getWorldPosition(pE.armL)),uT.update(Y.shots,pE),oT.update(r),sT.update(r),function(e,t){sS.value.set(e*2/t,e*2)}(nT.dot*1.3,Z.camera.aspect),fT.update(Y.loot,X.pos,r,aD),Q.update(r,nT.height),Ew.update(Z.camera.position,aD,nT.height,X.pos),xT.update(Z.camera,r),ST.update(Y,Y.enemies.find(e=>e.id===Y.lock.enemy)??null,Z.camera,t),Q.layered=nT.layered,nT.render(Ew.scene,Z.camera);let m=Y.stats.jamProof||!T6(Y)?0:function(e,t){let n=0;for(let r of e){let{jam:e}=x2(r);e&&r.mode!==`dead`&&S2(r,`head`)&&(n=Math.max(n,ay((e.radius-uy(r.pos,t))/e.edge,0,1)))}return n}(Y.enemies,X.pos);m>=1!=iT>=1&&$.jam(m>=1),iT=m,ST.setDrone(Y,iT),T6(Y)&&rT.render(Sw,Y,ST.droneRect,ST.droneLarge,iT,t,aD)});