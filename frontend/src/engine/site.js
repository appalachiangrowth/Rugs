// @ts-nocheck
/* Runs the public website: menu, rug list, rug pages, 3D showroom, "See it in your room", forms.
   Started once by components/site/SiteEngine.tsx, after the flying carpet entrance. */
import { IMG, ROOMIMG, CTHUMB, CROOM } from "./rooms";
import { isPatch, partSpan, surface, TAGS } from "../lib/rugSurface";

export function startSite(data) {
  /* Small progressive path tracer (WebGL2). Scene = list of primitives + materials + one window.
   Used offline to pre-render the demo rooms, and live in the browser for the custom room. */
  (function (G) {
    const MATS_DEF = { rough: 0.9, f0: 0.04, metal: 0, emit: 0, tex: 0 };
    function Scene() {
      this.o = [];
      this.m = [];
      this.mi = {};
    }
    Scene.prototype.mat = function (name, col, opt) {
      opt = Object.assign({}, MATS_DEF, opt || {});
      this.mi[name] = this.m.length;
      this.m.push({ col, o: opt });
      return this.mi[name];
    };
    /* type 0 box,1 rounded box,2 rounded cylinder (h=[R,halfH,_]) */
    Scene.prototype.add = function (type, c, h, r, mat, ry) {
      this.o.push({ type, c, h, r: r || 0, mat: typeof mat === "string" ? this.mi[mat] : mat, ry: ry || 0 });
      return this;
    };
    Scene.prototype.box = function (c, h, mat, ry) {
      return this.add(0, c, h, 0, mat, ry);
    };
    Scene.prototype.rbox = function (c, h, r, mat, ry) {
      return this.add(1, c, h, r, mat, ry);
    };
    Scene.prototype.cyl = function (c, R, hh, r, mat) {
      return this.add(2, c, [R, hh, R], r || 0, mat, 0);
    };
    /* group helper: place parts relative to an origin rotated around Y */
    Scene.prototype.group = function (ox, oz, ry, fn) {
      const s = this,
        cs = Math.cos(ry),
        sn = Math.sin(ry);
      const tr = (c) => [ox + c[0] * cs + c[2] * sn, c[1], oz - c[0] * sn + c[2] * cs];
      fn({
        box: (c, h, m) => s.box(tr(c), h, m, ry),
        rbox: (c, h, r, m, rr) => s.rbox(tr(c), h, r, m, ry + (rr || 0)),
        cyl: (c, R, hh, r, m) => s.cyl(tr(c), R, hh, r, m),
      });
    };
    const f = (x) => {
      x = +x;
      return Number.isInteger(x) ? x + ".0" : String(+x.toFixed(5));
    };
    const v4 = (a) => "vec4(" + a.map(f).join(",") + ")";

    function shaderSrc(S) {
      const O = S.o,
        M = S.m,
        W = S.win,
        L = S.light;
      const ob = O.map((o) => [v4([...o.c, o.type]), v4([...o.h, o.r]), v4([o.ry, o.mat, 0, 0])].join(",")).join(",\n");
      const mt = M.map((m) => [v4([...m.col, m.o.tex]), v4([m.o.rough, m.o.f0, m.o.metal, m.o.emit])].join(",")).join(",\n");
      return `#version 300 es
precision highp float;precision highp int;
out vec4 fragColor;
uniform sampler2D uAcc,uRug;uniform vec2 uRes;uniform float uFrame;uniform int uMode;
uniform vec3 uCP,uCF,uCR,uCU;uniform float uTan;uniform vec4 uRugA,uRugB;
const int NO=${O.length},NM=${M.length};
const vec4 OB[${O.length * 3}]=vec4[](${ob});
const vec4 MT[${M.length * 2}]=vec4[](${mt});
const vec3 SUND=normalize(vec3(${L.dir.map(f)}));const vec3 SUNC=vec3(${L.sun.map(f)});
const vec3 SKYC=vec3(${L.sky.map(f)});const vec3 BACKC=vec3(${L.back.map(f)});
const int WAX=${W.axis};const float WP=${f(W.p)};const vec4 WR=vec4(${[W.a0, W.a1, W.y0, W.y1].map(f)});const float WN=${f(W.n)};
const float BACKZ=${f(S.backZ)};
uint seed;
uint pcg(){seed=seed*747796405u+2891336453u;uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u;return (w>>22u)^w;}
float rnd(){return float(pcg())/4294967295.0;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
float sdf(int t,vec3 p,vec3 h,float r){
 if(t==1){vec3 q=abs(p)-(h-r);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
 vec2 d=vec2(length(p.xz)-(h.x-r),abs(p.y)-(h.y-r));return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}
bool slab(vec3 ro,vec3 rd,vec3 h,out float tn,out float tf,out vec3 n){vec3 m=1./rd,k=abs(m)*h,a=-m*ro-k,b=-m*ro+k;tn=max(max(a.x,a.y),a.z);tf=min(min(b.x,b.y),b.z);
 n=-sign(rd)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);return tn<tf&&tf>0.;}
float trace(vec3 ro,vec3 rd,float tmax,out vec3 N,out int mat,out vec3 lp){
 float best=tmax;mat=-1;
 for(int i=0;i<NO;i++){vec4 A=OB[i*3],B=OB[i*3+1],C=OB[i*3+2];int t=int(A.w);
  vec3 o=rotY(ro-A.xyz,-C.x),d=rotY(rd,-C.x);float tn,tf;vec3 n;
  if(!slab(o,d,B.xyz+1e-4,tn,tf,n)||tn>=best)continue;
  if(t==0){if(tn>1e-4){best=tn;N=rotY(n,C.x);mat=int(C.y);lp=o+d*tn;}continue;}
  float tt=max(tn,1e-4);bool hit=false;
  for(int k=0;k<64;k++){vec3 p=o+d*tt;float s=sdf(t,p,B.xyz,B.w);if(s<2e-4){hit=true;break;}tt+=s;if(tt>tf||tt>best)break;}
  if(hit&&tt<best){best=tt;vec3 p=o+d*tt;vec2 e=vec2(1e-3,0);
   n=normalize(vec3(sdf(t,p+e.xyy,B.xyz,B.w)-sdf(t,p-e.xyy,B.xyz,B.w),sdf(t,p+e.yxy,B.xyz,B.w)-sdf(t,p-e.yxy,B.xyz,B.w),sdf(t,p+e.yyx,B.xyz,B.w)-sdf(t,p-e.yyx,B.xyz,B.w)));
   N=rotY(n,C.x);mat=int(C.y);lp=p;}}
 return best;}
bool occl(vec3 ro,vec3 rd,float tmax){vec3 n;int m;vec3 lp;trace(ro,rd,tmax,n,m,lp);return m>=0;}
vec3 sky(vec3 d){return SKYC*(0.85+0.3*clamp(d.y,0.,1.));}
vec3 albedo(int mi,vec3 p,vec3 lp,vec3 n,out float alphaRug){
 vec4 a=MT[mi*2];vec3 c=a.rgb;int tx=int(a.w);alphaRug=0.;
 if(mi==0&&uMode==1)return vec3(.8);
 if(mi==0&&uRugA.w>0.){vec3 q=rotY(vec3(p.x-uRugA.x,0,p.z-uRugA.y),-uRugA.z);vec2 uv=q.xz/uRugB.xy*.5+.5;
  if(all(greaterThan(uv,vec2(0)))&&all(lessThan(uv,vec2(1)))){vec4 t=texture(uRug,uv);if(t.a>.5){alphaRug=1.;return pow(t.rgb,vec3(2.2))*.92;}}}
 if(tx==1){ // oak planks running along z
  float pw=.19,row=floor(p.x/pw);float off=h21(vec2(row,3.1))*2.2,len=1.9;float col=floor((p.z+off)/len);
  float id=h21(vec2(row,col));vec2 lpz=vec2(fract(p.x/pw),fract((p.z+off)/len));
  float g=fbm(vec2(p.x*90.+id*20.,p.z*5.))*.6+fbm(vec2(p.x*260.,p.z*1.5))*.4;
  c*=0.9+0.18*id;c*=0.9+0.2*g;
  float seam=smoothstep(0.,.012,lpz.x)*smoothstep(1.,.988,lpz.x)*smoothstep(0.,.004,lpz.y)*smoothstep(1.,.996,lpz.y);c*=mix(.55,1.,seam);
 } else if(tx==2){c*=0.96+0.06*fbm(p.xy*3.+p.zz*3.);}
 else if(tx==3){c*=0.9+0.12*fbm(vec2(dot(p,vec3(1,0,1))*80.,p.y*80.));}
 else if(tx==4){ // painting
  vec2 u=lp.xy;float b1=smoothstep(.35,.0,length(u-vec2(-.25,.1))),b2=smoothstep(.45,.0,length(u-vec2(.3,-.15))),b3=smoothstep(.3,.0,length(u-vec2(.05,.3)));
  c=vec3(.82,.78,.7);c=mix(c,vec3(.55,.32,.22),b1*.9);c=mix(c,vec3(.25,.35,.42),b2*.85);c=mix(c,vec3(.78,.62,.35),b3*.8);c*=.92+.1*fbm(u*12.);
 } else if(tx==5){ // linen weave
  c*=0.92+0.08*sin(dot(p,vec3(600,0,600)))*sin(p.y*600.)+0.06*fbm(p.xz*20.);}
 else if(tx==6){ // wood (furniture) grain along x
  c*=0.85+0.25*fbm(vec2(lp.x*4.,(lp.y+lp.z)*70.));}
 else if(tx==7){ // marble
  float v=fbm(p.xz*4.+p.yy*4.);c=mix(vec3(.86,.85,.83),vec3(.55,.54,.52),smoothstep(.45,.55,fbm(p.xz*6.+v*3.))*.6);}
 return c;}
vec3 cosDir(vec3 n){float a=6.2831853*rnd(),u=rnd();vec3 b=normalize(cross(n,abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0))),t=cross(n,b);float r=sqrt(u);return normalize(b*cos(a)*r+t*sin(a)*r+n*sqrt(1.-u));}
bool winHit(vec3 ro,vec3 rd){ // does the ray leave through the window opening?
 float pc=WAX==0?ro.x:ro.z,dc=WAX==0?rd.x:rd.z;if(dc*WN<=0.)return false;float t=(WP-pc)/dc;if(t<0.)return false;vec3 p=ro+rd*t;float u=WAX==0?p.z:p.x;
 return u>WR.x&&u<WR.y&&p.y>WR.z&&p.y<WR.w;}
vec3 direct(vec3 p,vec3 n){vec3 L=vec3(0);
 // sun (soft)
 vec3 sd=normalize(SUND+(vec3(rnd(),rnd(),rnd())-.5)*.035);float c=dot(n,sd);
 if(c>0.&&!occl(p+n*2e-3,sd,60.)&&winHit(p,sd))L+=SUNC*c;
 // sky through the window, area sampled
 float u=mix(WR.x,WR.y,rnd()),v=mix(WR.z,WR.w,rnd());vec3 q=WAX==0?vec3(WP,v,u):vec3(u,v,WP);
 vec3 d=q-p;float d2=dot(d,d);d/=sqrt(d2);float cs=dot(n,d),cl=abs(WAX==0?d.x:d.z);
 if(cs>0.&&!occl(p+n*2e-3,d,sqrt(d2)-2e-3)){float A=(WR.y-WR.x)*(WR.w-WR.z);L+=sky(d)*cs*cl*A/d2/3.14159265;}
 return L;}
void main(){
 seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u|1u;pcg();
 vec2 px=gl_FragCoord.xy+vec2(rnd(),rnd())-.5;vec2 uv=(px/uRes)*2.-1.;
 vec3 rd=normalize(uCF+uCR*uv.x*uTan*uRes.x/uRes.y+uCU*uv.y*uTan),ro=uCP;
 vec3 col=vec3(0),thr=vec3(1);bool spec=true;float maskv=0.;
 for(int b=0;b<5;b++){vec3 n;int mi;vec3 lp;float t=trace(ro,rd,80.,n,mi,lp);
  if(mi<0){if(uMode==3&&b==0){col=vec3(1);break;}bool w=winHit(ro,rd);if(w){if(spec)col+=thr*sky(rd);}else col+=thr*(rd.z>0.?BACKC:BACKC*.6);break;}
  vec3 p=ro+rd*t;if(dot(n,rd)>0.)n=-n;
  if(b==0){maskv=mi==0?0.:1.;if(uMode==2)break;}
  vec4 m2=MT[mi*2+1];if(m2.w>0.){col+=thr*MT[mi*2].rgb*m2.w;break;}
  float ar;vec3 al=albedo(mi,p,lp,n,ar);float rough=ar>0.?1.:m2.x,f0=ar>0.?.02:m2.y;if(uMode==3){col=m2.z>.5?vec3(1):al;break;}
  if(uMode==1&&mi==0){rough=1.;f0=0.;}
  float fr=f0+(1.-f0)*pow(1.-clamp(dot(-rd,n),0.,1.),5.);if(m2.z>.5)fr=1.;
  if(rnd()<fr){ // glossy
   vec3 r=reflect(rd,n);rd=normalize(mix(r,cosDir(n),rough*rough));if(dot(rd,n)<0.)rd=r;ro=p+n*2e-3;spec=rough<.35;if(m2.z>.5)thr*=al;continue;}
  col+=thr*al*direct(p,n);
  thr*=al;spec=false;rd=cosDir(n);ro=p+n*2e-3;
  if(b>1){float q=max(thr.r,max(thr.g,thr.b));if(rnd()>q)break;thr/=q;}}
 if(uMode==2)col=vec3(maskv);
 vec4 prev=texelFetch(uAcc,ivec2(gl_FragCoord.xy),0);
 if(any(isnan(col)))col=vec3(0);col=min(col,vec3(30));
 fragColor=uFrame<.5?vec4(col,1):prev+vec4(col,1);}`;
    }

    const DISP = `#version 300 es
precision highp float;out vec4 fragColor;uniform sampler2D uAcc;uniform int uMode;uniform float uExp;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 a=texelFetch(uAcc,ivec2(gl_FragCoord.xy),0);vec3 c=a.rgb/max(a.a,1.);
 if(uMode==0){c=aces(c*uExp);c=pow(c,vec3(1./2.2));}
 else if(uMode==1){c=sqrt(clamp(c*uExp*.25,0.,1.));}
 else if(uMode==3){c=pow(clamp(c,0.,1.),vec3(1./2.2));}
 fragColor=vec4(c,1);}`;
    const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

    function PT(canvas, opts) {
      const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
      if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("webgl2");
      this.gl = gl;
      this.cv = canvas;
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.disp = this.prog(DISP);
      this.rugTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.rugTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      this.rugA = [0, 0, 0, 0];
      this.rugB = [1, 1, 0, 0];
      this.mode = 0;
      this.exp = 1;
      this.frame = 0;
    }
    PT.prototype.prog = function (fs) {
      const gl = this.gl,
        p = gl.createProgram();
      [
        [gl.VERTEX_SHADER, VS],
        [gl.FRAGMENT_SHADER, fs],
      ].forEach(([t, s]) => {
        const sh = gl.createShader(t);
        gl.shaderSource(sh, s);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      });
      gl.bindAttribLocation(p, 0, "p");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      p.u = {};
      return p;
    };
    PT.prototype.U = function (p, n) {
      return p.u[n] !== undefined ? p.u[n] : (p.u[n] = this.gl.getUniformLocation(p, n));
    };
    PT.prototype.setScene = function (S) {
      this.S = S;
      if (this.pt) this.gl.deleteProgram(this.pt);
      this.pt = this.prog(shaderSrc(S));
      this.reset();
    };
    PT.prototype.size = function (w, h) {
      const gl = this.gl;
      this.w = w;
      this.h = h;
      this.cv.width = w;
      this.cv.height = h;
      this.fb = [0, 1].map(() => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        return { t, f };
      });
      this.reset();
    };
    PT.prototype.reset = function () {
      this.frame = 0;
    };
    PT.prototype.camera = function (pos, target, fovY) {
      const sub = (a, b) => a.map((x, i) => x - b[i]),
        nrm = (a) => {
          const l = Math.hypot(...a);
          return a.map((x) => x / l);
        },
        cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const F = nrm(sub(target, pos)),
        R = nrm(cr(F, [0, 1, 0])),
        U = cr(R, F);
      this.cam = { P: pos, F, R, U, tan: Math.tan((fovY * Math.PI) / 360) };
      this.reset();
    };
    PT.prototype.setRug = function (img) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.rugTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.reset();
    };
    PT.prototype.step = function (n) {
      const gl = this.gl,
        p = this.pt,
        c = this.cam;
      gl.viewport(0, 0, this.w, this.h);
      gl.useProgram(p);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (let k = 0; k < (n || 1); k++) {
        const src = this.fb[this.frame % 2],
          dst = this.fb[(this.frame + 1) % 2];
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src.t);
        gl.uniform1i(this.U(p, "uAcc"), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.rugTex);
        gl.uniform1i(this.U(p, "uRug"), 1);
        gl.uniform2f(this.U(p, "uRes"), this.w, this.h);
        gl.uniform1f(this.U(p, "uFrame"), this.frame);
        gl.uniform1i(this.U(p, "uMode"), this.mode);
        gl.uniform3fv(this.U(p, "uCP"), c.P);
        gl.uniform3fv(this.U(p, "uCF"), c.F);
        gl.uniform3fv(this.U(p, "uCR"), c.R);
        gl.uniform3fv(this.U(p, "uCU"), c.U);
        gl.uniform1f(this.U(p, "uTan"), c.tan);
        gl.uniform4fv(this.U(p, "uRugA"), this.rugA);
        gl.uniform4fv(this.U(p, "uRugB"), this.rugB);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        this.frame++;
      }
      this.show();
    };
    PT.prototype.show = function () {
      const gl = this.gl,
        d = this.disp;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.w, this.h);
      gl.useProgram(d);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fb[this.frame % 2].t);
      gl.uniform1i(this.U(d, "uAcc"), 0);
      gl.uniform1i(this.U(d, "uMode"), this.mode);
      gl.uniform1f(this.U(d, "uExp"), this.exp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    G.PTScene = Scene;
    G.PT = PT;
  })(window);

  /* Room scenes for the path tracer. Units: metres. Floor y=0, camera looks toward -z. */
  (function (G) {
    function shell(S, o) {
      // o: W,zF,zB,H,win{side,z0,z1,y0,y1},wall,floor
      const W = o.W,
        H = o.H,
        zF = o.zF,
        zB = o.zB,
        T = 0.15,
        zc = (zF + zB) / 2,
        zl = (zB - zF) / 2 + 0.3;
      S.mat("floor", o.floor || [0.52, 0.36, 0.22], { tex: 1, rough: 0.32, f0: 0.045 });
      S.mat("wall", o.wall || [0.8, 0.77, 0.72], { tex: 2, rough: 1 });
      S.mat("trim", [0.86, 0.85, 0.82], { rough: 0.35, f0: 0.04 });
      S.mat("ceil", [0.84, 0.83, 0.81], { rough: 1 });
      S.mat("frame", o.frameCol || [0.08, 0.08, 0.08], { rough: 0.4, f0: 0.04 });
      S.box([0, -0.05, zc], [W / 2 + 0.4, 0.05, zl], "floor");
      S.box([0, H + 0.05, zc], [W / 2 + 0.4, 0.05, zl], "ceil");
      S.box([0, H / 2, zF - T / 2], [W / 2 + 0.4, H / 2 + 0.1, T / 2], "wall");
      const w = o.win;
      [-1, 1].forEach((sd) => {
        const x = sd * (W / 2 + T / 2),
          has = w && (w.side === "L") === sd < 0;
        if (!has) {
          S.box([x, H / 2, zc], [T / 2, H / 2 + 0.1, zl], "wall");
          return;
        }
        S.box([x, w.y0 / 2, zc], [T / 2, w.y0 / 2, zl], "wall");
        S.box([x, (H + w.y1) / 2, zc], [T / 2, (H - w.y1) / 2 + 0.05, zl], "wall");
        S.box([x, (w.y0 + w.y1) / 2, (zF - 0.2 + w.z0) / 2], [T / 2, (w.y1 - w.y0) / 2, (w.z0 - zF + 0.2) / 2], "wall");
        S.box([x, (w.y0 + w.y1) / 2, (w.z1 + zB + 0.3) / 2], [T / 2, (w.y1 - w.y0) / 2, (zB + 0.3 - w.z1) / 2], "wall");
        // frame, mullions, sill
        const fx = x + sd * 0.02,
          fw = 0.035,
          fd = 0.04;
        S.box([fx, w.y0 + fw, (w.z0 + w.z1) / 2], [fd, fw, (w.z1 - w.z0) / 2], "frame");
        S.box([fx, w.y1 - fw, (w.z0 + w.z1) / 2], [fd, fw, (w.z1 - w.z0) / 2], "frame");
        S.box([fx, (w.y0 + w.y1) / 2, w.z0 + fw], [fd, (w.y1 - w.y0) / 2, fw], "frame");
        S.box([fx, (w.y0 + w.y1) / 2, w.z1 - fw], [fd, (w.y1 - w.y0) / 2, fw], "frame");
        const n = w.panes || 2;
        for (let i = 1; i < n; i++) S.box([fx, (w.y0 + w.y1) / 2, w.z0 + ((w.z1 - w.z0) * i) / n], [fd, (w.y1 - w.y0) / 2, 0.022], "frame");
        if (w.tran) S.box([fx, w.tran, (w.z0 + w.z1) / 2], [fd, 0.022, (w.z1 - w.z0) / 2], "frame");
        S.box([sd * (W / 2 - 0.04), w.y0 - 0.02, (w.z0 + w.z1) / 2], [0.07, 0.022, (w.z1 - w.z0) / 2 + 0.06], "trim");
        S.win = { axis: 0, p: sd * (W / 2 + T), n: sd, a0: w.z0, a1: w.z1, y0: w.y0, y1: w.y1 };
      });
      // baseboards
      S.box([0, 0.055, zF + 0.008], [W / 2, 0.055, 0.008], "trim");
      [-1, 1].forEach((sd) => S.box([sd * (W / 2 - 0.008), 0.055, zc], [0.008, 0.055, zl], "trim"));
      S.backZ = zB;
    }

    function living() {
      const S = new PTScene(),
        W = 6.6,
        zF = -6.2;
      shell(S, {
        W,
        zF,
        zB: 2.2,
        H: 2.95,
        win: { side: "L", z0: -5.0, z1: -1.2, y0: 0.45, y1: 2.55, panes: 3, tran: 2.0 },
        wall: [0.8, 0.775, 0.73],
        floor: [0.55, 0.39, 0.25],
      });
      S.mat("sofa", [0.62, 0.6, 0.56], { tex: 5, rough: 1 });
      S.mat("sofa2", [0.56, 0.54, 0.5], { tex: 5, rough: 1 });
      S.mat("leg", [0.12, 0.09, 0.07], { tex: 6, rough: 0.5, f0: 0.04 });
      S.mat("oak", [0.5, 0.36, 0.24], { tex: 6, rough: 0.45, f0: 0.04 });
      S.mat("brass", [0.85, 0.65, 0.38], { rough: 0.3, metal: 1 });
      S.mat("linen", [0.88, 0.85, 0.8], { tex: 5, rough: 1 });
      S.mat("canvas", [1, 1, 1], { tex: 4, rough: 1 });
      S.mat("pil1", [0.55, 0.42, 0.3], { tex: 5, rough: 1 });
      S.mat("pil2", [0.82, 0.79, 0.72], { tex: 5, rough: 1 });
      S.mat("ceram", [0.85, 0.84, 0.8], { rough: 0.25, f0: 0.05 });
      S.mat("leaf", [0.16, 0.24, 0.12], { rough: 0.7, f0: 0.03 });
      S.mat("pot", [0.42, 0.36, 0.3], { rough: 0.9 });
      S.mat("marble", [1, 1, 1], { tex: 7, rough: 0.15, f0: 0.05 });
      S.mat("leather", [0.36, 0.2, 0.11], { rough: 0.55, f0: 0.04 });
      S.mat("book1", [0.25, 0.3, 0.36], { rough: 0.8 });
      S.mat("book2", [0.7, 0.62, 0.5], { rough: 0.8 });
      // sofa against back wall
      S.group(0.35, zF + 0.62, 0, (g) => {
        const L = 2.5;
        g.rbox([0, 0.27, 0], [L / 2, 0.16, 0.47], 0.05, "sofa2");
        [-1, 0, 1].forEach((i) => g.rbox([(i * L) / 3.05, 0.5, 0.07], [L / 6.3, 0.1, 0.38], 0.07, "sofa"));
        g.rbox([0, 0.62, -0.38], [L / 2, 0.36, 0.1], 0.07, "sofa2");
        [-1, 0, 1].forEach((i) => g.rbox([(i * L) / 3.05, 0.78, -0.25], [L / 6.3, 0.24, 0.09], 0.08, "sofa"));
        [-1, 1].forEach((s) => g.rbox([s * (L / 2 + 0.07), 0.45, 0], [0.09, 0.22, 0.47], 0.06, "sofa2"));
        [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.cyl([s * (L / 2 - 0.05), 0.055, t * 0.4], 0.022, 0.055, 0.005, "leg")));
        g.rbox([-0.85, 0.82, -0.12], [0.22, 0.2, 0.07], 0.07, "pil1", 0.15);
        g.rbox([0.9, 0.82, -0.12], [0.22, 0.2, 0.07], 0.07, "pil2", -0.12);
        g.rbox([0.55, 0.78, -0.06], [0.18, 0.17, 0.06], 0.06, "pil1", -0.2);
      });
      // painting above sofa
      S.box([0.35, 1.82, zF + 0.025], [0.78, 0.52, 0.022], "frame");
      S.box([0.35, 1.82, zF + 0.05], [0.74, 0.48, 0.008], "canvas");
      // lounge chair right, angled
      S.group(2.35, -3.05, -1.1, (g) => {
        g.rbox([0, 0.36, 0], [0.4, 0.1, 0.42], 0.05, "leather");
        g.rbox([0, 0.65, -0.36], [0.4, 0.3, 0.07], 0.06, "leather", 0);
        g.rbox([0, 0.5, 0.05], [0.36, 0.07, 0.34], 0.06, "leather");
        [-1, 1].forEach((s) => g.rbox([s * 0.43, 0.48, 0], [0.04, 0.16, 0.4], 0.02, "oak"));
        [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.cyl([s * 0.4, 0.14, t * 0.36], 0.02, 0.14, 0.005, "oak")));
      });
      // round coffee table, marble
      S.cyl([0.35, 0.38, -3.55], 0.52, 0.025, 0.01, "marble");
      S.cyl([0.35, 0.18, -3.55], 0.2, 0.18, 0.01, "oak");
      S.box([0.25, 0.42, -3.5], [0.13, 0.018, 0.1], "book1");
      S.box([0.27, 0.448, -3.5], [0.11, 0.012, 0.085], "book2");
      S.cyl([0.55, 0.47, -3.65], 0.06, 0.07, 0.01, "ceram");
      // side table + lamp next to sofa (left)
      S.cyl([-1.3, 0.29, zF + 0.55], 0.24, 0.29, 0.01, "oak");
      S.cyl([-1.3, 0.66, zF + 0.55], 0.08, 0.08, 0.02, "ceram");
      S.cyl([-1.3, 0.78, zF + 0.55], 0.012, 0.06, 0, "brass");
      S.cyl([-1.3, 0.94, zF + 0.55], 0.18, 0.11, 0.004, "linen");
      // floor lamp right corner
      S.cyl([2.7, 0.012, -5.4], 0.16, 0.012, 0.004, "brass");
      S.cyl([2.7, 0.8, -5.4], 0.012, 0.8, 0, "brass");
      S.cyl([2.7, 1.66, -5.4], 0.22, 0.14, 0.004, "linen");
      // tall floor vases near window
      S.cyl([-2.8, 0.42, -5.5], 0.17, 0.42, 0.08, "pot");
      S.cyl([-2.8, 0.9, -5.5], 0.08, 0.08, 0.02, "pot");
      S.cyl([-2.45, 0.27, -5.65], 0.13, 0.27, 0.06, "ceram");
      [
        [0, 0.1],
        [0.6, -0.12],
        [-0.5, 0.08],
        [1.1, 0.05],
        [-1, -0.08],
      ].forEach(([a, r]) => S.rbox([-2.8 + Math.sin(a) * 0.18, 1.35, -5.5 + Math.cos(a) * 0.05], [0.006, 0.45, 0.006], 0.004, "leg"));
      // console with books on right wall
      S.rbox([3.1, 0.4, -3.95], [0.18, 0.4, 0.7], 0.01, "oak");
      S.box([3.1, 0.83, -4.2], [0.1, 0.03, 0.12], "book2");
      S.cyl([3.1, 0.98, -3.7], 0.07, 0.15, 0.02, "ceram");
      S.box([3.28, 1.6, -3.95], [0.015, 0.42, 0.32], "frame");
      S.box([3.26, 1.6, -3.95], [0.006, 0.38, 0.28], "canvas");
      S.light = { dir: [-1, 0.78, -0.42], sun: [0, 0, 0], sky: [4.4, 4.6, 4.9], back: [1.35, 1.3, 1.22] };
      S.cam = { pos: [0.1, 1.32, -0.35], target: [0.35, 0.32, -4.2], fov: 56, exp: 1.15 };
      S.floor = { x0: -W / 2 + 0.15, x1: W / 2 - 0.15, z0: zF + 0.1, z1: 0.6 };
      return S;
    }

    function bedroom() {
      const S = new PTScene(),
        W = 6.0,
        zF = -5.8;
      shell(S, {
        W,
        zF,
        zB: 2.2,
        H: 2.85,
        win: { side: "R", z0: -4.6, z1: -1.6, y0: 0.5, y1: 2.5, panes: 2, tran: 2.05 },
        wall: [0.78, 0.76, 0.73],
        floor: [0.62, 0.47, 0.33],
        frameCol: [0.85, 0.84, 0.8],
      });
      S.mat("head", [0.55, 0.5, 0.43], { tex: 5, rough: 1 });
      S.mat("duvet", [0.86, 0.85, 0.82], { tex: 5, rough: 1 });
      S.mat("sheet", [0.9, 0.89, 0.86], { tex: 5, rough: 1 });
      S.mat("throw", [0.42, 0.45, 0.38], { tex: 5, rough: 1 });
      S.mat("night", [0.42, 0.3, 0.2], { tex: 6, rough: 0.45, f0: 0.04 });
      S.mat("ceram", [0.78, 0.72, 0.64], { rough: 0.3, f0: 0.05 });
      S.mat("linen", [0.9, 0.87, 0.8], { tex: 5, rough: 1 });
      S.mat("brass", [0.85, 0.65, 0.38], { rough: 0.3, metal: 1 });
      S.mat("canvas", [1, 1, 1], { tex: 4, rough: 1 });
      S.mat("leg", [0.2, 0.15, 0.1], { tex: 6, rough: 0.5 });
      S.mat("bench", [0.68, 0.6, 0.5], { tex: 5, rough: 1 });
      S.mat("leaf", [0.16, 0.24, 0.12], { rough: 0.7, f0: 0.03 });
      S.mat("pot", [0.62, 0.56, 0.48], { rough: 0.6, f0: 0.04 });
      const bz = zF + 1.15;
      S.rbox([0, 0.85, zF + 0.08], [1.05, 0.68, 0.07], 0.05, "head");
      S.rbox([0, 0.2, bz], [0.98, 0.15, 1.05], 0.04, "head");
      S.rbox([0, 0.44, bz + 0.02], [0.94, 0.12, 1.0], 0.06, "sheet");
      S.rbox([0, 0.53, bz + 0.25], [1.0, 0.06, 0.82], 0.06, "duvet");
      S.rbox([0, 0.6, bz + 0.75], [1.02, 0.05, 0.3], 0.05, "throw");
      [-0.48, 0.48].forEach((x) => S.rbox([x, 0.68, zF + 0.32], [0.36, 0.12, 0.08], 0.08, "sheet", 0));
      [-0.45, 0.45].forEach((x) => S.rbox([x, 0.67, zF + 0.45], [0.3, 0.11, 0.07], 0.07, "linen"));
      S.rbox([0, 0.64, zF + 0.55], [0.22, 0.12, 0.06], 0.06, "throw");
      [-1, 1].forEach((s) => {
        const x = s * 1.5;
        S.rbox([x, 0.27, zF + 0.3], [0.26, 0.27, 0.22], 0.01, "night");
        S.cyl([x, 0.66, zF + 0.3], 0.09, 0.12, 0.04, "ceram");
        S.cyl([x, 0.83, zF + 0.3], 0.01, 0.05, 0, "brass");
        S.cyl([x, 0.98, zF + 0.3], 0.17, 0.12, 0.004, "linen");
      });
      S.box([0, 2.02, zF + 0.025], [0.62, 0.36, 0.02], "frame");
      S.box([0, 2.02, zF + 0.045], [0.58, 0.32, 0.008], "canvas");
      // bench at foot
      S.rbox([0, 0.43, bz + 1.35], [0.7, 0.06, 0.2], 0.03, "bench");
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => S.cyl([s * 0.62, 0.19, bz + 1.35 + t * 0.14], 0.018, 0.19, 0.004, "leg")));
      // floor vase corner left
      S.cyl([-2.55, 0.34, -3.2], 0.19, 0.34, 0.08, "pot");
      S.cyl([-2.55, 0.72, -3.2], 0.07, 0.06, 0.02, "pot");
      [
        [0, 0],
        [0.5, 0.06],
        [-0.6, -0.05],
      ].forEach(([a]) => S.rbox([-2.55 + Math.sin(a) * 0.12, 1.2, -3.2], [0.006, 0.45, 0.006], 0.004, "leg"));
      S.light = { dir: [1, 0.72, -0.3], sun: [0, 0, 0], sky: [4.4, 4.6, 4.9], back: [1.35, 1.3, 1.22] };
      S.cam = { pos: [-0.45, 1.4, 0.2], target: [0.05, 0.3, -3.4], fov: 56, exp: 1.2 };
      S.floor = { x0: -W / 2 + 0.15, x1: W / 2 - 0.15, z0: zF + 0.1, z1: 0.7 };
      return S;
    }

    function dining() {
      const S = new PTScene(),
        W = 6.4,
        zF = -6.0;
      shell(S, {
        W,
        zF,
        zB: 2.2,
        H: 3.0,
        win: { side: "L", z0: -5.2, z1: -0.8, y0: 0.08, y1: 2.55, panes: 4, tran: 2.1 },
        wall: [0.76, 0.75, 0.71],
        floor: [0.48, 0.34, 0.22],
        frameCol: [0.1, 0.1, 0.1],
      });
      S.mat("walnut", [0.3, 0.19, 0.12], { tex: 6, rough: 0.35, f0: 0.045 });
      S.mat("seat", [0.72, 0.66, 0.56], { tex: 5, rough: 1 });
      S.mat("oak", [0.52, 0.38, 0.25], { tex: 6, rough: 0.5, f0: 0.04 });
      S.mat("ceram", [0.86, 0.85, 0.82], { rough: 0.25, f0: 0.05 });
      S.mat("brass", [0.85, 0.65, 0.38], { rough: 0.3, metal: 1 });
      S.mat("canvas", [1, 1, 1], { tex: 4, rough: 1 });
      S.mat("black", [0.05, 0.05, 0.05], { rough: 0.4, f0: 0.04 });
      S.mat("leaf", [0.18, 0.26, 0.12], { rough: 0.7, f0: 0.03 });
      S.mat("pend", [0.9, 0.88, 0.82], { rough: 0.6 });
      const tz = -3.4,
        tx = 0.25;
      S.rbox([tx, 0.75, tz], [1.0, 0.025, 0.5], 0.012, "walnut");
      [-1, 1].forEach((s) => [-1, 1].forEach((t) => S.rbox([tx + s * 0.9, 0.37, tz + t * 0.4], [0.03, 0.37, 0.03], 0.01, "walnut")));
      const chair = (x, z, ry) =>
        S.group(x, z, ry, (g) => {
          g.rbox([0, 0.46, 0], [0.23, 0.03, 0.22], 0.02, "seat");
          [-1, 1].forEach((s) => [-1, 1].forEach((t) => g.rbox([s * 0.19, 0.22, t * 0.18], [0.018, 0.22, 0.018], 0.008, "oak")));
          g.rbox([0, 0.78, -0.2], [0.22, 0.12, 0.02], 0.015, "oak");
          [-1, 1].forEach((s) => g.rbox([s * 0.19, 0.66, -0.2], [0.016, 0.2, 0.016], 0.006, "oak"));
        });
      [-0.6, 0, 0.6].forEach((dx) => {
        chair(tx + dx, tz - 0.72, 0);
        chair(tx + dx, tz + 0.72, Math.PI);
      });
      S.cyl([tx - 0.2, 0.83, tz], 0.09, 0.06, 0.03, "ceram");
      S.cyl([tx + 0.4, 0.8, tz + 0.05], 0.13, 0.025, 0.01, "ceram");

      // pendant
      S.cyl([tx, 2.95, tz], 0.004, 0.4, 0, "black");
      S.cyl([tx, 2.45, tz], 0.32, 0.1, 0.03, "pend");
      // sideboard + art
      S.rbox([tx, 0.4, zF + 0.25], [0.95, 0.4, 0.24], 0.01, "walnut");
      [-1, 1].forEach((s) => S.cyl([tx + s * 0.85, 0.03, zF + 0.25], 0.02, 0.03, 0, "black"));
      S.cyl([tx - 0.6, 0.98, zF + 0.25], 0.08, 0.18, 0.04, "ceram");
      S.cyl([tx + 0.55, 0.85, zF + 0.25], 0.12, 0.05, 0.02, "brass");
      S.box([tx, 1.75, zF + 0.025], [0.62, 0.45, 0.02], "frame");
      S.box([tx, 1.75, zF + 0.045], [0.58, 0.41, 0.008], "canvas");
      S.light = { dir: [-1, 0.7, -0.25], sun: [0, 0, 0], sky: [4.4, 4.6, 4.9], back: [1.35, 1.3, 1.22] };
      S.cam = { pos: [0.55, 1.45, 0.2], target: [0.25, 0.3, -3.6], fov: 56, exp: 1.1 };
      S.floor = { x0: -W / 2 + 0.15, x1: W / 2 - 0.15, z0: zF + 0.1, z1: 0.8 };
      return S;
    }

    function hallway() {
      const S = new PTScene(),
        W = 2.6,
        zF = -8.0;
      shell(S, {
        W,
        zF,
        zB: 2.2,
        H: 2.8,
        win: { side: "R", z0: -6.6, z1: -4.4, y0: 0.6, y1: 2.45, panes: 2 },
        wall: [0.8, 0.78, 0.74],
        floor: [0.58, 0.42, 0.28],
        frameCol: [0.85, 0.84, 0.8],
      });
      S.mat("walnut", [0.32, 0.21, 0.13], { tex: 6, rough: 0.4, f0: 0.045 });
      S.mat("ceram", [0.82, 0.78, 0.7], { rough: 0.3, f0: 0.05 });
      S.mat("mirror", [0.95, 0.95, 0.95], { rough: 0.02, metal: 1 });
      S.mat("brass", [0.85, 0.65, 0.38], { rough: 0.3, metal: 1 });
      S.mat("door", [0.86, 0.85, 0.82], { rough: 0.4, f0: 0.04 });
      S.mat("canvas", [1, 1, 1], { tex: 4, rough: 1 });
      S.mat("leaf", [0.18, 0.26, 0.12], { rough: 0.7, f0: 0.03 });
      S.mat("pot", [0.4, 0.34, 0.28], { rough: 0.9 });
      // end door
      S.box([0, 1.05, zF + 0.03], [0.48, 1.05, 0.03], "door");
      S.box([0, 1.05, zF + 0.01], [0.55, 1.1, 0.015], "trim");
      S.cyl([0.38, 1.0, zF + 0.08], 0.02, 0.03, 0, "brass");
      // console + mirror left wall
      S.rbox([-W / 2 + 0.18, 0.78, -3.6], [0.17, 0.02, 0.6], 0.01, "walnut");
      [-1, 1].forEach((t) => S.rbox([-W / 2 + 0.18, 0.39, -3.6 + t * 0.55], [0.15, 0.39, 0.02], 0.01, "walnut"));
      S.cyl([-W / 2 + 0.18, 0.95, -3.95], 0.07, 0.15, 0.03, "ceram");
      S.cyl([-W / 2 + 0.18, 0.82, -3.3], 0.1, 0.02, 0.01, "brass");
      S.box([-W / 2 + 0.02, 1.55, -3.6], [0.015, 0.45, 0.4], "frame");
      S.box([-W / 2 + 0.035, 1.55, -3.6], [0.004, 0.42, 0.37], "mirror");
      // art right wall
      S.box([W / 2 - 0.02, 1.55, -2.4], [0.015, 0.38, 0.3], "frame");
      S.box([W / 2 - 0.035, 1.55, -2.4], [0.006, 0.35, 0.27], "canvas");
      S.cyl([W / 2 - 0.3, 0.25, -7.3], 0.18, 0.25, 0.03, "pot");
      S.cyl([W / 2 - 0.3, 0.6, -7.3], 0.07, 0.06, 0.02, "pot");
      S.light = { dir: [1, 0.62, -0.5], sun: [0, 0, 0], sky: [4.4, 4.6, 4.9], back: [1.35, 1.3, 1.22] };
      S.cam = { pos: [0.1, 1.45, 0.6], target: [0, 0.4, -4.5], fov: 56, exp: 1.2 };
      S.floor = { x0: -W / 2 + 0.08, x1: W / 2 - 0.08, z0: zF + 0.1, z1: 0.9 };
      return S;
    }

    /* empty room built from the customer's dimensions (feet) */
    function custom(Lft, Wft, style) {
      const FT = 0.3048,
        W = Math.max(1.8, Wft * FT),
        L = Math.max(1.8, Lft * FT),
        S = new PTScene(),
        zF = -L + 0.9;
      const st = style || 0,
        floors = [
          [0.55, 0.39, 0.25],
          [0.66, 0.52, 0.37],
          [0.32, 0.22, 0.14],
        ],
        walls = [
          [0.8, 0.775, 0.73],
          [0.74, 0.76, 0.74],
          [0.82, 0.8, 0.76],
        ];
      const wz0 = zF + Math.min(0.6, L * 0.12),
        wz1 = Math.min(-0.2, wz0 + Math.max(1, L * 0.45));
      shell(S, {
        W,
        zF,
        zB: 2.6,
        H: 2.8,
        win: { side: "L", z0: wz0, z1: wz1, y0: 0.5, y1: 2.4, panes: Math.max(2, Math.round((wz1 - wz0) / 1.1)), tran: 1.95 },
        wall: walls[st],
        floor: floors[st],
      });
      S.light = { dir: [-1, 0.8, -0.3], sun: [0, 0, 0], sky: [4.4, 4.6, 4.9], back: [1.35, 1.3, 1.22] };
      const far = Math.max(W, L);
      S.cam = { pos: [0, 1.5 + far * 0.08, 1.6 + far * 0.12], target: [0, 0, zF + L * 0.45], fov: 56, exp: 1.05 };
      S.floor = { x0: -W / 2, x1: W / 2, z0: zF, z1: 0.9 };
      S.dim = { W, L, zF };
      return S;
    }

    G.ROOMS = { living, bedroom, dining, hallway, custom };
  })(window);

  const FT = 0.3048;
  const COLL = [
    { k: "New Arrivals", t: "New Arrivals", sub: "Just In", line: "New rugs, each one of a kind." },
    { k: "Wool", t: "Wool Rugs", sub: "Hand‑Spun Wool", line: "Durable wool that gets softer with age." },
    { k: "Silk", t: "Silk Rugs", sub: "Fine Knots, Subtle Sheen", line: "Finely knotted with a natural luster." },
    { k: "Tribal", t: "Tribal & Kazak", sub: "Bold Geometric Designs", line: "Traditional motifs passed down through generations." },
    { k: "Runners", t: "Runners", sub: "For Hallways & Stairs", line: "Long, narrow rugs for hallways and stairs." },
  ];
  /* the inventory, sent by the admin panel's database: each rug carries its real size and a flat picture
   cut to the rug's edges, which is all the 3D showroom and the room views need */
  const toItem = (d, i) => ({
    i,
    slug: d.slug,
    n: d.name,
    c: d.collection,
    w: d.widthFt,
    l: d.lengthFt,
    st: d.pattern,
    o: d.origin,
    m: d.material,
    note: d.availability || "Available",
    real: !d.samplePicture,
    desc: d.description || "",
    img: d.imageUrl,
    tw: d.imageWidth,
    th: d.imageHeight,
    tiled: d.tiledPicture,
    photos: d.photos || [],
    kpsi:
      d.knotDensity || (d.material.includes("Silk") ? "Approx. 250–400 knots/sq. in. (call to confirm)" : "Approx. 80–160 knots/sq. in. (call to confirm)"),
  });
  const RUGS = data.rugs.map(toItem);
  const S = data.settings,
    HTM = (t) =>
      String(t || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
  /* first rug that is still in the gallery from a list of favourites, or else any rug that fits the test */
  const pickRug = (slugs, ok) => {
    for (const s of slugs) {
      const k = RUGS.findIndex((r) => r.slug === s);
      if (k >= 0) return k;
    }
    return Math.max(0, RUGS.findIndex(ok || (() => true)));
  };
  const szs = (r) => +r.w.toFixed(1) + " × " + +r.l.toFixed(1) + " ft";
  function sr(seed) {
    let s = seed * 9301 + 49297;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function hexA(h, a) {
    const n = parseInt(h.slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function shade(h, k) {
    const n = parseInt(h.slice(1), 16);
    let r = n >> 16,
      g = (n >> 8) & 255,
      b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }

  /* Returns one rug as a canvas (body + fringe at both short ends), from its picture */
  const RIM = {};
  function rugPic(i) {
    if (!RIM[i]) {
      const im = (RIM[i] = new Image());
      im.src = thumbURL(i);
    }
    return RIM[i];
  }
  function drawRug(r, maxPx) {
    const d = [r.tw, r.th],
      H = Math.min(maxPx || 900, 1000),
      W = Math.round((H * d[0]) / d[1]),
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const im = rugPic(r.i),
      put = () => {
        const g = cv.getContext("2d");
        g.imageSmoothingQuality = "high";
        g.drawImage(im, 0, 0, W, H);
      };
    if (im.complete && im.naturalWidth) put();
    else im.addEventListener("load", put, { once: true });
    cv.fringe = 0.045;
    return cv;
  }
  setTimeout(() => RUGS.forEach((r, i) => setTimeout(() => idle(() => rugPic(i)), i * 60)), 1500);

  /* Custom room: an empty room built from the customer's size, lit analytically (exact window
   area-light + soft fill + corner occlusion). One pass, no noise, instant. */
  const CRFS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D R;uniform vec3 cp,cf,cr,cu;uniform float tn,asp,ex,fr,hl;uniform vec4 rg;uniform vec2 rh;
uniform vec3 room;   // W, H, zF
uniform float z1;    // near end of the room
uniform vec4 win;    // z0, z1, y0, y1 on the left wall
uniform vec3 floorC,wallC;
const vec3 SKY=vec3(4.4,4.6,4.9),FILL=vec3(1.35,1.3,1.22);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
vec3 tmap(vec3 x){x=max(x,0.);vec3 r=x*(1.+x/36.)/(1.+x);vec3 g=pow(clamp(r,0.,1.),vec3(1./2.2));vec3 s=g+(g*g*(3.-2.*g)-g)*.3;float l=dot(s,vec3(.2126,.7152,.0722));return clamp(l+(s-l)*1.08,0.,1.);}
// cosine-weighted form factor of a quad (exact, Lambert)
float ff(vec3 p,vec3 n,vec3 a,vec3 b,vec3 c,vec3 d){vec3 V[4];V[0]=normalize(a-p);V[1]=normalize(b-p);V[2]=normalize(c-p);V[3]=normalize(d-p);float s=0.;
 for(int i=0;i<4;i++){vec3 x=V[i],y=V[(i+1)%4];float th=acos(clamp(dot(x,y),-1.,1.));vec3 g=cross(x,y);float l=length(g);if(l>1e-6)s+=th*dot(g/l,n);}return abs(s)/6.2831853;}
vec3 plank(vec3 p){float pw=.19,row=floor(p.x/pw);float off=h21(vec2(row,3.1))*2.2,len=1.9;float col=floor((p.z+off)/len);float id=h21(vec2(row,col));
 vec2 q=vec2(fract(p.x/pw),fract((p.z+off)/len));float g=fbm(vec2(p.x*90.+id*20.,p.z*5.))*.6+fbm(vec2(p.x*260.,p.z*1.5))*.4;vec3 c=floorC*(.9+.18*id)*(.9+.2*g);
 float seam=smoothstep(0.,.012,q.x)*smoothstep(1.,.988,q.x)*smoothstep(0.,.004,q.y)*smoothstep(1.,.996,q.y);return c*mix(.55,1.,seam);}
void main(){float W=room.x,H=room.y,zF=room.z;vec2 nd=v*2.-1.;vec3 rd=normalize(cf+cr*nd.x*tn*asp+cu*nd.y*tn),ro=cp;
 float t=1e9;vec3 n=vec3(0);int id=-1;
 // planes: 0 floor,1 ceiling,2 left,3 right,4 back wall
 float tt;
 if(rd.y<0.){tt=-ro.y/rd.y;if(tt<t){t=tt;n=vec3(0,1,0);id=0;}}
 if(rd.y>0.){tt=(H-ro.y)/rd.y;if(tt<t){t=tt;n=vec3(0,-1,0);id=1;}}
 if(rd.x<0.){tt=(-W*.5-ro.x)/rd.x;if(tt<t){t=tt;n=vec3(1,0,0);id=2;}}
 if(rd.x>0.){tt=(W*.5-ro.x)/rd.x;if(tt<t){t=tt;n=vec3(-1,0,0);id=3;}}
 if(rd.z<0.){tt=(zF-ro.z)/rd.z;if(tt<t){t=tt;n=vec3(0,0,1);id=4;}}
 vec3 p=ro+rd*t;
 // window rectangle (on the left wall) and the fill opening behind the camera
 vec3 wa=vec3(-W*.5,win.z,win.x),wb=vec3(-W*.5,win.z,win.y),wc=vec3(-W*.5,win.w,win.y),wd=vec3(-W*.5,win.w,win.x);
 vec3 fa=vec3(-W*.5,0,z1),fb=vec3(W*.5,0,z1),fc=vec3(W*.5,H,z1),fd=vec3(-W*.5,H,z1);
 if(id==2&&p.z>win.x&&p.z<win.y&&p.y>win.z&&p.y<win.w){ // looking at the window
  float u=(p.z-win.x)/(win.y-win.x),w=(p.y-win.z)/(win.w-win.z);float fw=.035/(win.y-win.x),fh=.035/(win.w-win.z);
  float panes=max(2.,floor((win.y-win.x)/1.1+.5));float mx=abs(fract(u*panes+.5)-.5)/panes;
  float bar=step(u,fw)+step(1.-fw,u)+step(w,fh)+step(1.-fh,w)+step(mx,.012/(win.y-win.x)*1.0)+step(abs(w-.72),.012/(win.w-win.z));
  vec3 col=bar>0.?vec3(.05):SKY*(.9+.1*w);o=vec4(tmap(col*ex),1);return;}
 vec3 al;float gloss=0.;
 if(id==0){al=plank(p);gloss=1.;}else if(id==1)al=vec3(.84,.83,.81);else al=wallC*(.97+.05*fbm(p.zy*3.+p.xx*3.));
 if(id>=2&&p.y<.11){al=vec3(.86,.85,.82);} // skirting
 // rug
 float rugA=0.;vec3 rugC=vec3(0);float ed=0.,dist=1e3;
 if(id==0&&rg.w>0.){vec2 d=p.xz-rg.xy;float c=cos(rg.z),s=sin(rg.z);vec2 q=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);vec2 e=max(abs(q)-rh,0.);dist=length(e);
  vec2 ru=q/vec2(rh.x,rh.y*(1.+2.*fr))*.5+.5;if(ru.x>0.&&ru.x<1.&&ru.y>0.&&ru.y<1.){vec4 tx=texture(R,ru);rugA=tx.a;rugC=pow(tx.rgb,vec3(2.2))*1.05;ed=min(rh.x-abs(q.x),rh.y-abs(q.y));}}
 // light
 float Fw=ff(p,n,wa,wb,wc,wd),Ff=ff(p,n,fa,fb,fc,fd);
 vec3 E=SKY*Fw+FILL*Ff;
 // soft bounce + corner occlusion
 float ao=1.;ao*=1.-.28*exp(-p.y/.22)*(id==0?0.:1.);ao*=1.-.28*exp(-(H-p.y)/.3)*(id==1?0.:1.);ao*=1.-.25*exp(-(p.x+W*.5)/.3)*(id==2?0.:1.);ao*=1.-.25*exp(-(W*.5-p.x)/.3)*(id==3?0.:1.);ao*=1.-.25*exp(-(p.z-zF)/.3)*(id==4?0.:1.);
 vec3 amb=vec3(.16,.155,.15)*(1.+.6*(SKY.r*.05));E+=amb*ao;E*=mix(1.,ao,.6);
 vec3 lin=al*E;
 if(gloss>0.&&rugA<.5){vec3 r=reflect(rd,n);if(r.x<0.){float tw=(-W*.5-p.x)/r.x;vec3 q=p+r*tw;float m=smoothstep(win.x-.25,win.x+.25,q.z)*smoothstep(win.y+.25,win.y-.25,q.z)*smoothstep(win.z-.3,win.z+.3,q.y)*smoothstep(win.w+.3,win.w-.3,q.y);
  float fres=.04+.96*pow(1.-clamp(dot(-rd,n),0.,1.),5.);lin+=SKY*m*fres*.55;}}
 if(id==0){lin*=1.-.3*exp(-dist/.03)*step(1e-5,dist)*rg.w;}
 if(rugA>0.){vec3 rl=rugC*E*mix(.8,1.,smoothstep(0.,.03,ed));lin=mix(lin,rl,rugA);}
 vec3 col=tmap(lin*ex);if(rugA>0.){float l=dot(col,vec3(.2126,.7152,.0722));col=mix(col,clamp(l+(col-l)*1.14,0.,1.),rugA);
  if(hl>0.){float b=1.-smoothstep(.006,.016,abs(ed));col=mix(col,vec3(1.,.97,.9),b*hl*.85*rugA);}}
 o=vec4(col,1);}`;
  function CRoom(cv) {
    const gl = cv.getContext("webgl2", { preserveDrawingBuffer: true, antialias: true });
    if (!gl) throw 0;
    this.gl = gl;
    this.cv = cv;
    const mk = (t, s) => {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(h);
      return h;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}"));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, CRFS));
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(gl.getUniformLocation(p, "R"), 0);
    this.u = (n) => gl.getUniformLocation(p, n);
    this.p = p;
  }
  CRoom.prototype.rug = function (c) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    {
      const an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an)
        gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fr = c.fringe;
  };
  /* builds the room description from feet; returns camera + floor rect used by drag/plan code */
  CRoom.prototype.setRoom = function (Lft, Wft, style) {
    const FT_ = 0.3048,
      W = Math.max(1.8, Wft * FT_),
      L = Math.max(1.8, Lft * FT_),
      H = 2.75,
      z1 = 0.9,
      zF = z1 - L;
    const floors = [
        [0.55, 0.39, 0.25],
        [0.66, 0.52, 0.37],
        [0.32, 0.22, 0.14],
      ],
      walls = [
        [0.8, 0.775, 0.73],
        [0.74, 0.76, 0.74],
        [0.82, 0.8, 0.76],
      ];
    const wz0 = zF + L * 0.18,
      wz1 = Math.min(z1 - 0.6, wz0 + Math.max(1.1, L * 0.45));
    const camZ = z1 + Math.max(0.5, L * 0.2),
      camY = 1.75 + L * 0.07,
      tz = zF + L * 0.46;
    this.S = {
      dim: { W, L, zF },
      floor: { x0: -W / 2, x1: W / 2, z0: zF, z1 },
      cam: { pos: [W * 0.06, camY, camZ], target: [0, 0.25, tz], fov: Math.min(66, 50 + Math.max(0, 5 - L) * 4), exp: 1.15 },
      win: [wz0, wz1, 0.55, 2.35],
      H,
      z1,
      fc: floors[style || 0],
      wc: walls[style || 0],
    };
    this.cam = camBasis(this.S.cam);
    return this.S;
  };
  CRoom.prototype.size = function (w, h) {
    this.cv.width = w;
    this.cv.height = h;
    this.gl.viewport(0, 0, w, h);
  };
  CRoom.prototype.draw = function (st, r) {
    const gl = this.gl,
      u = this.u,
      c = this.cam,
      S = this.S;
    gl.useProgram(this.p);
    gl.uniform3fv(u("cp"), c.P);
    gl.uniform3fv(u("cf"), c.F);
    gl.uniform3fv(u("cr"), c.R);
    gl.uniform3fv(u("cu"), c.U);
    gl.uniform1f(u("tn"), c.tan);
    gl.uniform1f(u("asp"), this.cv.width / this.cv.height);
    gl.uniform1f(u("ex"), S.cam.exp);
    gl.uniform3f(u("room"), S.dim.W, S.H, S.dim.zF);
    gl.uniform1f(u("z1"), S.z1);
    gl.uniform4fv(u("win"), S.win);
    gl.uniform3fv(u("floorC"), S.fc);
    gl.uniform3fv(u("wallC"), S.wc);
    gl.uniform4f(u("rg"), st.x, st.z, st.rot, 1);
    gl.uniform2f(u("rh"), (r.w * FT) / 2, (r.l * FT) / 2);
    gl.uniform1f(u("fr"), this.fr || 0);
    gl.uniform1f(u("hl"), st.hl || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* ================= Tribal Rugs Gallery website ================= */
  const $ = (s, r) => (r || document).querySelector(s),
    $$ = (s, r) => [...(r || document).querySelectorAll(s)],
    cl = (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t;
  const ARW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const EYE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const CUBE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>';
  /* sends a form to the gallery's inbox (admin panel > Messages) */
  async function sendForm(form, type, body, done) {
    if (form.dataset.busy) return;
    form.dataset.busy = "1";
    try {
      const r = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, ...body }),
      });
      if (!r.ok) throw new Error(String(r.status));
      done();
    } catch (e) {
      toast("Something went wrong. Please try again or call us at " + S.phone + ".");
    }
    delete form.dataset.busy;
  }
  /* "Ask about this rug": opens the contact form with the rug already named */
  function askRug(r) {
    $("#qv") && $("#qv").remove();
    if (!$("#sr").hidden) closeShowroom();
    route("contact");
    setTimeout(() => {
      const t = $("#f4");
      t.value = "I’m interested in “" + r.n + "” (" + szs(r) + ").\n";
      $("#cf").scrollIntoView({ block: "center" });
      $("#f1").focus({ preventScroll: true });
    }, 700);
  }
  function toast(t) {
    const e = $("#toast");
    e.textContent = t;
    e.classList.add("on");
    clearTimeout(toast.h);
    toast.h = setTimeout(() => e.classList.remove("on"), 3600);
  }
  const cn = (c) => (COLL.find((x) => x.k === c) || { t: c }).t;

  /* rug images: small for cards now, larger ones made on demand */
  $$("img[data-k]").forEach((i) => (IMG[i.dataset.k] = i.src));
  const rimg = (r, cls, st) =>
    '<span class="rt rt' +
    r.i +
    (cls ? " " + cls : "") +
    '" role="img" aria-label="' +
    r.n +
    '" style="aspect-ratio:' +
    r.tw +
    "/" +
    r.th +
    (st ? ";" + st : "") +
    '"></span>';
  const LOW = matchMedia("(max-width:760px)").matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const FRG = 0.045,
    bigCache = {};
  const bigQ = [];
  function rugBig(i) {
    if (!bigCache[i]) {
      bigCache[i] = drawRug(RUGS[i], LOW ? 1000 : 1600);
      bigQ.push(i);
      if (bigQ.length > 3) delete bigCache[bigQ.shift()];
    }
    return bigCache[i];
  }
  const thumbURL = (i) => RUGS[i].img;
  const TI = {},
    TIM = {};
  function thumbImg(i) {
    return (
      TI[i] ||
      (TI[i] = new Promise((res) => {
        const im = new Image();
        im.onload = () => {
          TIM[i] = im;
          res(im);
        };
        im.onerror = () => res(null);
        im.src = thumbURL(i);
      }))
    );
  }
  const idle = (f) => (window.requestIdleCallback || ((g) => setTimeout(g, 30)))(f, { timeout: 1500 });

  /* ---------------- router ---------------- */
  let page = "home";
  const PATHS = {
    home: "/",
    story: "/our-story",
    rugs: "/our-rugs",
    jewelry: "/jewelry",
    cleaning: "/rug-cleaning-repair",
    contact: "/contact",
    /* these three are only on the page when it was opened at their own address */
    privacy: "/privacy-policy",
    terms: "/terms-of-service",
    waiver: "/rug-cleaning-waiver",
  };
  const pathOf = (p) => (p === "rug" ? "/our-rugs/" + RUGS[RPI].slug : PATHS[p]);
  let popping = false;
  /* called on the page history directly, so Next.js does not try to load the page a second time */
  function setAddress(p) {
    const to = pathOf(p);
    document.title = p === "rug" ? RUGS[RPI].n + " · Tribal Rugs Gallery" : data.titles[p];
    if (!popping && location.pathname !== to) History.prototype.pushState.call(history, null, "", to);
    popping = false;
  }
  function openPath(instant) {
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts[0] === "our-rugs" && parts[1]) {
      const k = RUGS.findIndex((r) => r.slug === decodeURIComponent(parts[1]));
      if (k >= 0) return openRugPage(k, instant);
    }
    route(Object.keys(PATHS).find((k) => PATHS[k] === "/" + (parts[0] || "")) || "home", instant);
  }
  /* the browser's Back and Forward buttons */
  addEventListener("popstate", () => {
    if (!$("#sr").hidden) closeShowroom();
    if (!$("#viz").hidden) closeViz();
    $("#qv") && $("#qv").remove();
    popping = true;
    openPath();
  });
  function route(p, instant) {
    if (!$('[data-page="' + p + '"]')) p = "home";
    closeMnav();
    const cur = $('[data-page="' + page + '"]'),
      nx = $('[data-page="' + p + '"]');
    const swap = () => {
      $$(".page").forEach((s) => (s.hidden = s !== nx));
      nx.classList.remove("out");
      nx.style.animation = "none";
      nx.offsetHeight;
      nx.style.animation = "";
      scrollTo(0, 0);
      page = p;
      $$("#nav a,#mnav a").forEach((a) => a.classList.toggle("on", a.dataset.r === p || (p === "rug" && a.dataset.r === "rugs")));
      setAddress(p);
      observe();
      onScroll();
      if (p === "rugs") renderGrid();
    };
    if (instant) {
      swap();
      return;
    }
    if (p === page) {
      cur.classList.add("out");
      setTimeout(swap, 380);
      return;
    }
    $("#wipe").classList.remove("go");
    void $("#wipe").offsetWidth;
    $("#wipe").classList.add("go");
    cur && cur.classList.add("out");
    setTimeout(swap, 450);
  }
  function closeMnav() {
    document.body.classList.remove("mnav");
  }
  $("#burger").onclick = () => document.body.classList.toggle("mnav");

  document.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; /* let "open in a new tab" work */
    const t = e.target.closest("[data-r],[data-go3d],[data-viz],[data-f],[data-qv],[data-sr],[data-rp]");
    if (!t) return;
    if (t.dataset.rp !== undefined && !e.target.closest("[data-viz]")) {
      e.preventDefault();
      $("#qv") && $("#qv").remove();
      if (!$("#viz").hidden) closeViz();
      if (!$("#sr").hidden) closeShowroom();
      openRugPage(+t.dataset.rp);
      return;
    }
    if (t.dataset.r !== undefined) {
      e.preventDefault();
      route(t.dataset.r);
    } else if (t.dataset.go3d !== undefined) {
      closeMnav();
      openShowroom(t.dataset.go3d || null);
    } else if (t.dataset.viz !== undefined) {
      e.stopPropagation();
      openViz(+t.dataset.viz, t.dataset.room);
    } else if (t.dataset.f !== undefined) {
      QF = t.dataset.f;
      route("rugs");
      setTimeout(renderGrid, 500);
    } else if (t.dataset.qv !== undefined) quick(+t.dataset.qv);
    else if (t.dataset.sr !== undefined) {
      $("#qv") && $("#qv").remove();
      openShowroom(null, +t.dataset.sr);
    }
  });

  /* header + reveal */
  const MOB = matchMedia("(max-width:760px)");
  function onScroll() {
    const y = scrollY,
      home = page === "home",
      dark = !["rug", "home", "privacy", "terms", "waiver"].includes(page);
    if (MOB.matches) {
      $("#hdr").classList.toggle("solid", y > 40 || !dark);
      $("#hdr").classList.toggle("ondark", dark && y <= 40);
      $("#mbar").classList.toggle("on", y > innerHeight * 0.6);
      return;
    }
    if (home) {
      const wp = $(".wpics");
      if (wp) {
        const r = wp.getBoundingClientRect(),
          k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        [
          ["#wimg1", 0.06],
          ["#wimg2", -0.1],
          ["#wimg3", -0.05],
        ].forEach(([s, f]) => {
          const e = $(s);
          if (e) e.style.transform = "translateY(" + k * f * 100 + "px) scale(1.12)";
        });
      }
    }
    $("#hdr").classList.toggle("solid", y > 40 || !dark);
    $("#hdr").classList.toggle("ondark", dark && y <= 40);
  }
  addEventListener("scroll", onScroll, { passive: true });
  let io;
  function observe() {
    io && io.disconnect();
    io = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (en.isIntersecting) {
            const t = en.target;
            if (t.dataset.clipp) $$(":scope>.clip", t).forEach((c) => c.classList.add("in"));
            if (!t.dataset.clipp || t.matches(".rv,.hl")) t.classList.add("in");
            io.unobserve(t);
            if (t.dataset.count) count(t);
          }
        }),
      { threshold: 0, rootMargin: "0px 0px 40% 0px" },
    );
    $$(".page:not([hidden]) .rv,.page:not([hidden]) .hl,.page:not([hidden]) [data-count]").forEach((el) => {
      if (!el.classList.contains("in")) io.observe(el);
    });
    $$(".page:not([hidden]) .clip").forEach((el) => {
      if (!el.classList.contains("in")) {
        const p = el.parentElement;
        p.dataset.clipp = 1;
        io.observe(p);
      }
    });
  }
  function count(el) {
    const to = +el.dataset.count,
      from = to > 1000 ? 1900 : 0,
      t0 = performance.now();
    (function f() {
      const k = Math.min(1, (performance.now() - t0) / 1600),
        e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e) + (to === 100 ? "%" : "");
      if (k < 1) requestAnimationFrame(f);
    })();
  }
  /* split headlines into animated words */
  $$(".hl").forEach((h) => {
    const walk = (n) => {
      [...n.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((w) => {
            if (!w.trim()) {
              f.appendChild(document.createTextNode(w));
              return;
            }
            const s = document.createElement("span");
            s.className = "split-w";
            s.innerHTML = "<span>" + w + "</span>";
            f.appendChild(s);
          });
          c.replaceWith(f);
        } else walk(c);
      });
    };
    walk(h);
    $$(".split-w>span", h).forEach((s, i) => (s.style.transitionDelay = i * 0.06 + "s"));
  });

  /* ---------------- home ---------------- */
  $$("#colls .cpan").forEach((p) => {
    const on = () => {
      $$("#colls .cpan").forEach((x) => x.classList.toggle("on", x === p));
    };
    p.addEventListener("mouseenter", on);
    p.addEventListener("focus", on);
    p.addEventListener(
      "click",
      (e) => {
        if (!p.classList.contains("on") && !e.target.closest("button")) {
          e.stopPropagation();
          on();
        }
      },
      true,
    );
  });
  setInterval(() => {
    const t = $("#lcdt");
    if (!t) return;
    t.dataset.k = ((+t.dataset.k || 0) + 1) % COLL.length;
    t.textContent = COLL[t.dataset.k].t;
  }, 2800);
  const MAXL = Math.max(1, ...RUGS.map((x) => x.l));
  const cardH = (r, badge) =>
    '<article class="card" data-rp="' +
    r.i +
    '" tabindex="0"><div class="im">' +
    rimg(r, "sc", "height:" + ((r.l / MAXL) * 88).toFixed(1) + "%") +
    '<span class="szt">' +
    szs(r) +
    "</span>" +
    (badge ? '<span class="badge">' + badge + "</span>" : "") +
    '<button class="eye" data-viz="' +
    r.i +
    '" aria-label="View ' +
    r.n +
    ' in your room" title="View in your room">' +
    EYE +
    '</button><div class="acts"><button data-viz="' +
    r.i +
    '">' +
    EYE +
    'In Your Room</button><button data-rp="' +
    r.i +
    '">Details →</button></div></div><h3>' +
    r.n +
    "</h3><p>" +
    szs(r) +
    " · " +
    r.o +
    "</p></article>";
  (function dragScroll(el) {
    let d = null;
    el.onpointerdown = (e) => {
      if (e.pointerType !== "mouse") return;
      d = { x: e.clientX, s: el.scrollLeft, m: 0 };
    };
    addEventListener("pointermove", (e) => {
      if (!d) return;
      d.m = Math.max(d.m, Math.abs(e.clientX - d.x));
      el.scrollLeft = d.s - (e.clientX - d.x);
    });
    addEventListener("pointerup", () => {
      if (d && d.m > 6) {
        const b = (e) => {
          e.stopPropagation();
          e.preventDefault();
        };
        el.addEventListener("click", b, { capture: true, once: true });
      }
      d = null;
    });
  })($("#feat"));

  /* ---------------- rugs page ---------------- */
  const FL = {
    All: () => 1,
    "New Arrivals": (r) => r.c === "New Arrivals",
    Wool: (r) => r.c === "Wool",
    Silk: (r) => r.c === "Silk",
    Tribal: (r) => r.c === "Tribal",
    Runners: (r) => r.c === "Runners",
    Large: (r) => r.w * r.l >= 70,
    Small: (r) => r.w * r.l <= 24,
  };
  const FLN = { Wool: "Wool Rugs", Silk: "Silk Rugs", Tribal: "Tribal & Kazak", Large: "Large (8×10 & Up)", Small: "Small" };
  let QF = "All",
    QS = "";
  function renderGrid() {
    $("#chips").innerHTML = Object.keys(FL)
      .map((k) => '<button class="chip' + (k === QF ? " on" : "") + '" data-chip="' + k + '">' + (FLN[k] || k) + "</button>")
      .join("");
    const L = RUGS.filter((r) => FL[QF](r) && (r.n + " " + r.o + " " + cn(r.c) + " " + r.m).toLowerCase().includes(QS));
    $("#grid").innerHTML =
      L.map((r, i) =>
        cardH(r, r.c === "New Arrivals" ? "New" : "").replace(
          'class="card"',
          'class="card" style="animation-delay:' + Math.min(i * 0.04, 0.6) + 's"',
        ),
      ).join("") || "<p>No rugs match your search. Try a different keyword or category.</p>";
  }
  $("#chips").onclick = (e) => {
    const b = e.target.closest("[data-chip]");
    if (b) {
      QF = b.dataset.chip;
      renderGrid();
    }
  };
  $("#q").oninput = (e) => {
    QS = e.target.value.toLowerCase().trim();
    renderGrid();
  };
  $("#cf").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    sendForm(f, "contact", { name: $("#f1").value, email: $("#f2").value, phone: $("#f3").value, message: $("#f4").value }, () => {
      f.reset();
      toast("Thank you! Your message has been sent. We’ll be in touch soon.");
    });
  };

  /* quick view */
  const info = (r) =>
    "<dl><dt>Collection</dt><dd>" +
    cn(r.c) +
    "</dd><dt>Size</dt><dd>" +
    szs(r) +
    "</dd><dt>Origin</dt><dd>" +
    r.o +
    "</dd><dt>Material</dt><dd>" +
    r.m +
    "</dd><dt>Technique</dt><dd>Hand‑knotted" +
    (r.st === "kilim" ? " / flatwoven" : "") +
    "</dd><dt>Availability</dt><dd>" +
    r.note +
    "</dd></dl>";
  function quick(i) {
    const r = RUGS[i],
      d = document.createElement("div");
    d.id = "qv";
    d.innerHTML =
      '<div role="dialog" aria-label="' +
      r.n +
      '" style="position:relative"><button class="x" aria-label="Close">×</button><div class="pv"><img alt="' +
      r.n +
      '" src="' +
      rugBig(i).toDataURL("image/webp", 0.9) +
      '"></div><div class="tx"><div class="eyebrow">' +
      cn(r.c) +
      "</div><h2>" +
      r.n +
      "</h2>" +
      info(r) +
      '<div class="acts"><button class="btn pri" data-viz="' +
      i +
      '" style="justify-content:center">' +
      EYE +
      ' View in Your Room</button><button class="btn ghost" data-sr="' +
      i +
      '" style="justify-content:center">' +
      CUBE +
      ' View in 3D Showroom</button><button class="btn ghost" data-enq style="justify-content:center">Ask About This Rug</button></div>' +
      (r.real ? "" : '<p style="font-size:12px;color:var(--mute);margin-top:18px">Sample image. Actual photo coming soon.</p>') +
      (r.tiled ? '<p style="font-size:12px;color:var(--mute);margin-top:18px">' + TILED + "</p>" : "") +
      "</div></div>";
    document.body.appendChild(d);
    const pv = $(".pv", d),
      im = $("img", pv);
    pv.onmousemove = (e) => {
      const b = pv.getBoundingClientRect();
      im.style.transformOrigin = ((e.clientX - b.left) / b.width) * 100 + "% " + ((e.clientY - b.top) / b.height) * 100 + "%";
      im.style.transform = "scale(2)";
    };
    pv.onmouseleave = () => (im.style.transform = "");
    d.onclick = (e) => {
      if (e.target === d || e.target.closest(".x") || e.target.closest("[data-viz],[data-sr]")) d.remove();
      if (e.target.closest("[data-enq]")) askRug(r);
    };
  }
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      $("#qv") && $("#qv").remove();
      if (!$("#viz").hidden) closeViz();
      else if (!$("#sr").hidden) {
        if (SR.foc) srUnfocus();
        else closeShowroom();
      }
    }
  });

  /* ---------------- single rug page ---------------- */
  let RPI = 0;
  const PHONE = HTM(S.phone),
    TEL = data.telUrl,
    MAPS = HTM(data.mapsUrl);
  const CALL =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    PIN =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  function rugShots(i) {
    const c = rugBig(i),
      W = c.width,
      H = c.height,
      f = c.fringe,
      by = (H * f) / (1 + 2 * f),
      out = [c.toDataURL("image/webp", 0.9)];
    const crop = (x, y, w, h, ow) => {
      const o = document.createElement("canvas");
      o.width = ow;
      o.height = Math.round((ow * h) / w);
      o.getContext("2d").drawImage(c, x, y, w, h, 0, 0, o.width, o.height);
      return o.toDataURL("image/webp", 0.9);
    };
    const s = Math.min(W, H - 2 * by) * 0.42;
    out.push(crop(W / 2 - s / 2, H / 2 - s / 2, s, s, 900));
    out.push(crop(0, by, s * 1.1, s * 1.1, 900));
    out.push(crop(W * 0.2, H - by * 2.2 - s * 0.35, W * 0.6, by * 2.2 + s * 0.35, 900));
    return out;
  }
  const ARR =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const SHOTN = ["Full Rug", "Center Detail", "Corner & Border", "Fringe & Finish"];
  const TILED = "The full view was created from photos of this rug and scaled to its actual size. The other photos are unedited.";
  /* what the gallery on a rug's page shows: the full view first, then every photo that was uploaded. Without photos: details cut
     from the picture */
  function gallery(r) {
    if (!r.photos.length) return null;
    const whole = { src: r.img, small: r.img, name: r.tiled ? "Full View" : "Full Rug" },
      own = r.photos.map((p) => ({ src: p.url, small: p.thumbUrl, name: HTM(p.caption || TAGS[p.tag] || "Photo"), photo: 1 }));
    return [whole].concat(own);
  }
  function openRugPage(i, instant) {
    RPI = i;
    const r = RUGS[i],
      own = gallery(r),
      shots = own ? own.map((g) => g.small) : bigCache[i] ? rugShots(i) : [0, 1, 2, 3].map(() => thumbURL(i)),
      names = own ? own.map((g) => g.name) : SHOTN,
      more = RUGS.filter((x) => x.c === r.c && x.i !== i).slice(0, 4);
    const auto =
      (r.st === "kazak" || r.st === "runnerk"
        ? "A bold geometric design with hooked medallions, handwoven by"
        : r.m.includes("Silk")
          ? "A finely knotted rug with a natural luster, handmade by"
          : r.st === "kilim"
            ? "A flatwoven rug with bands of tribal motifs, handmade by"
            : r.st === "gabbeh"
              ? "A simple, understated design with an open field, handwoven by"
              : "A classic design with a detailed field and border, hand‑knotted by") +
      " skilled artisans in " +
      r.o.replace(/ \(.*\)/, "") +
      ".";
    const desc = r.desc || auto;
    $("#rp").innerHTML =
      '<nav class="rpcrumb"><a data-r="rugs">Our Rugs</a><span>/</span><a data-f="' +
      r.c +
      '">' +
      cn(r.c) +
      "</a><span>/</span><b>" +
      r.n +
      '</b></nav><div class="rpg">' +
      '<div class="rpgal"><div class="rpmain" id="rpmain"><div class="rptrack" id="rptrack" tabindex="0" role="group" aria-label="Photos of ' +
      r.n +
      '">' +
      shots
        .map(
          (s, k) =>
            '<div class="rpslide"><img draggable="false" alt="' +
            r.n +
            ": " +
            names[k] +
            '" src="' +
            (own ? own[k].src : s) +
            '"' +
            (k ? ' loading="lazy"' : "") +
            (own && own[k].photo ? ' class="ph"' : "") +
            "></div>",
        )
        .join("") +
      '</div><button class="rparr prev" data-step="-1" aria-label="Previous photo">' +
      ARR +
      '</button><button class="rparr next" data-step="1" aria-label="Next photo">' +
      ARR +
      '</button><span class="rpcap" id="rpcap">' +
      names[0] +
      " · 1 / " +
      shots.length +
      "</span>" +
      '<span class="rpzoom">Hover to zoom</span><div class="rpsize"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8V3h5M21 16v5h-5M3 3l7 7M21 21l-7-7"/></svg><div><b>' +
      szs(r) +
      "</b><span>" +
      'Width × Length</span></div></div></div><div class="rpthumbs' +
      (own ? " own" : "") +
      '">' +
      shots
        .map(
          (s, k) =>
            '<button class="' +
            (k ? "" : "on") +
            '" data-shot="' +
            k +
            '"><img alt="' +
            names[k] +
            '" src="' +
            s +
            '"><span>' +
            names[k] +
            "</span></button>",
        )
        .join("") +
      "</div></div>" +
      '<div class="rpinfo"><div class="eyebrow">' +
      cn(r.c) +
      "</div><h1>" +
      r.n +
      '</h1><div class="rpmeta"><span>' +
      szs(r) +
      "</span><i></i><span>" +
      r.m +
      '</span><i></i><span class="rpav">' +
      r.note +
      '</span></div><p class="rpdesc">' +
      desc +
      (r.desc ? "" : " It’s one of a kind, and no two are exactly alike.") +
      "</p>" +
      '<div class="rpprice"><b>Call for Price</b><span>Call or visit our gallery for pricing and to see this rug in person.</span></div>' +
      '<div class="rpact"><button class="btn pri" data-viz="' +
      i +
      '">' +
      EYE +
      ' View in Your Room</button><div class="rp2"><a class="btn ghost" href="' +
      TEL +
      '">' +
      CALL +
      " Call " +
      PHONE +
      '</a><a class="btn ghost" href="' +
      MAPS +
      '" target="_blank" rel="noopener">' +
      PIN +
      ' Get Directions</a></div><button class="rplink" data-enq>Message Us About This Rug →</button></div>' +
      '<dl class="rpdl"><dt>Size</dt><dd>' +
      szs(r) +
      "</dd><dt>Collection</dt><dd>" +
      cn(r.c) +
      "</dd><dt>Origin</dt><dd>" +
      r.o +
      "</dd><dt>Material</dt><dd>" +
      r.m +
      "</dd><dt>Technique</dt><dd>Hand‑knotted" +
      (r.st === "kilim" ? " / flatwoven" : "") +
      "</dd><dt>Knot Density</dt><dd>" +
      r.kpsi +
      "</dd><dt>Availability</dt><dd>" +
      r.note +
      "</dd></dl>" +
      '<div class="rpperks"><div><b>Pick‑Up &amp; Delivery</b><span>Throughout central Virginia</span></div><div><b>Try It at Home</b><span>Ask us about a home trial</span></div><div><b>Cleaning &amp; Repair</b><span>Expert care in our own workshop</span></div></div>' +
      (r.real ? "" : '<p class="rpnote">Sample image. Actual photo coming soon.</p>') +
      (r.tiled ? '<p class="rpnote">' + TILED + "</p>" : "") +
      "</div></div>";
    $("#rpmore").innerHTML = more.map((x) => cardH(x, "")).join("");
    $("#rpmoreh").textContent = "More from " + cn(r.c);
    route("rug", instant);
    if (!own && !bigCache[i])
      setTimeout(
        () =>
          idle(() => {
            if (RPI !== i) return;
            const s = rugShots(i);
            $$("#rp [data-shot] img").forEach((im, k) => (im.src = s[k]));
            $$("#rp .rpslide img").forEach((im, k) => (im.src = s[k]));
          }),
        450,
      );
  }
  /* the pictures slide: swipe, drag with the mouse, arrows, arrow keys or the small pictures below */
  (function () {
    const P = $("#rp"),
      track = () => $("#rptrack"),
      now = () => Math.round(track().scrollLeft / track().clientWidth);
    let drag = null;
    const go = (k) => {
      const t = track(),
        n = t.children.length;
      t.scrollTo({
        left: ((k + n) % n) * t.clientWidth,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    };
    const flat = () => $$(".rpslide img", P).forEach((im) => (im.style.transform = ""));
    P.addEventListener("click", (e) => {
      const b = e.target.closest("[data-shot]"),
        a = e.target.closest("[data-step]");
      if (b) go(+b.dataset.shot);
      if (a) go(now() + +a.dataset.step);
      if (e.target.closest("[data-enq]")) askRug(RUGS[RPI]);
    });
    P.addEventListener("keydown", (e) => {
      if (e.target.id !== "rptrack" || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      e.preventDefault();
      go(now() + (e.key === "ArrowRight" ? 1 : -1));
    });
    /* scroll events don't bubble, so they are caught on the way down */
    P.addEventListener(
      "scroll",
      (e) => {
        if (e.target.id !== "rptrack") return;
        const k = now(),
          all = $$("[data-shot]", P);
        if (!all[k] || all[k].classList.contains("on")) return;
        flat();
        all.forEach((x, i) => x.classList.toggle("on", i === k));
        $("#rpcap").textContent = $("span", all[k]).textContent + " · " + (k + 1) + " / " + all.length;
      },
      true,
    );
    P.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button || !e.target.closest("#rptrack")) return;
      drag = { x: e.clientX, left: track().scrollLeft, k: now() };
      flat();
      track().style.scrollSnapType = "none";
    });
    addEventListener("pointermove", (e) => {
      if (drag) track().scrollLeft = drag.left - (e.clientX - drag.x);
    });
    const drop = (e) => {
      if (!drag) return;
      const d = drag.x - e.clientX,
        t = track(),
        n = t.children.length,
        k = Math.max(0, Math.min(n - 1, drag.k + (Math.abs(d) > 40 ? Math.sign(d) : 0)));
      drag = null;
      go(k);
      setTimeout(() => (t.style.scrollSnapType = ""), 500);
    };
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
    P.addEventListener("mousemove", (e) => {
      const m = e.target.closest("#rptrack");
      if (!m || drag) return;
      const im = $("img", m.children[now()]),
        b = m.getBoundingClientRect();
      im.style.transformOrigin = ((e.clientX - b.left) / b.width) * 100 + "% " + ((e.clientY - b.top) / b.height) * 100 + "%";
      im.style.transform = "scale(2.2)";
    });
    P.addEventListener("mouseout", (e) => {
      if (e.target.closest("#rptrack") && !e.relatedTarget?.closest?.("#rptrack")) flat();
    });
  })();

  /* jewelry gallery + lightbox */
  (function () {
    const g = $("#jgrid");
    if (!g) return;
    const JWL = $$("#jgrid img").map((i) => i.src);
    if (!JWL.length) return;

    let cur = 0;
    const show = (i) => {
      cur = (i + JWL.length) % JWL.length;
      let L = $("#jlb");
      if (!L) {
        L = document.createElement("div");
        L.id = "jlb";
        L.innerHTML =
          '<img alt=""><button class="x" aria-label="Close">✕</button><button class="p" aria-label="Previous">‹</button><button class="n" aria-label="Next">›</button><span></span>';
        document.body.appendChild(L);
        L.onclick = (e) => {
          if (e.target.closest(".p")) show(cur - 1);
          else if (e.target.closest(".n")) show(cur + 1);
          else if (e.target === L || e.target.closest(".x")) L.remove();
        };
        let sx = null;
        L.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
        L.addEventListener("touchend", (e) => {
          if (sx == null) return;
          const d = e.changedTouches[0].clientX - sx;
          if (Math.abs(d) > 40) show(cur + (d < 0 ? 1 : -1));
          sx = null;
        });
      }
      $("img", L).src = JWL[cur];
      $("span", L).textContent = cur + 1 + " / " + JWL.length;
    };
    g.onclick = (e) => {
      const b = e.target.closest("[data-jw]");
      if (b) show(+b.dataset.jw);
    };
    addEventListener("keydown", (e) => {
      if (!$("#jlb")) return;
      if (e.key === "ArrowRight") show(cur + 1);
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "Escape") $("#jlb").remove();
    });
  })();

  /* only animate the home-page corridor while it is on screen */
  (function () {
    const b = $(".sr-band");
    if (!b || !window.IntersectionObserver) return;
    new IntersectionObserver(
      (es) => {
        b.classList.toggle("off", !es[0].isIntersecting);
      },
      { rootMargin: "100px" },
    ).observe(b);
  })();

  /* ================= 3D showroom (CSS 3D, 1 m = 100 px) ================= */
  const SR = {
    built: false,
    cz: 200,
    czT: 200,
    cam: { x: 0, y: -165, z: 200, yaw: 0, pitch: -3 },
    look: 0,
    lookT: 0,
    foc: null,
    objs: [],
    secs: [],
    rugs: [],
    zEnd: 0,
    moved: false,
  };
  const HW = 360,
    HH = 480,
    EYEY = -165;
  function srObj(el, x, y, z, ry, rx, w, h, sc) {
    if (sc && (LOW || !/[wf]rug/.test(el.className))) {
      /* lay out at final size (zoom) instead of drawing 4x larger and shrinking - saves ~90% graphics memory */
      const wr = document.createElement("div");
      wr.className = "pl zw";
      el.style.cssText += ";position:absolute;left:0;top:0;width:" + w + "px;height:" + h + "px;zoom:" + sc;
      if (el.dataset.rug !== undefined) wr.dataset.rug = el.dataset.rug;
      if (el.dataset.sec !== undefined) wr.dataset.sec = el.dataset.sec;
      if (el.dataset.featz !== undefined) {
        wr.dataset.featz = el.dataset.featz;
        wr.dataset.ownz = el.dataset.ownz;
      }
      wr.appendChild(el);
      return srObj(wr, x, y, z, ry, rx, w * sc, h * sc, 0);
    }
    el.classList.add("o");
    el.style.width = w + "px";
    el.style.height = h + "px";
    el.style.transform =
      "translate3d(" +
      x +
      "px," +
      y +
      "px," +
      z +
      "px) rotateY(" +
      (ry || 0) +
      "deg) rotateX(" +
      (rx || 0) +
      "deg)" +
      (sc ? " scale(" + sc + ")" : "") +
      " translate(-50%,-50%)";
    $("#world").appendChild(el);
    const o = { el, z, vis: true };
    SR.objs.push(o);
    return o;
  }
  function div(cls, html) {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    if (html) d.innerHTML = html;
    return d;
  }
  const FLOORIMG = "/images/showroom-texture.webp";
  function floorTex() {
    return FLOORIMG;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d"),
      n = 8,
      pw = 512 / n;
    for (let i = 0; i < n; i++) {
      let y = -Math.random() * 300;
      while (y < 512) {
        const L = 180 + Math.random() * 220,
          h = 24 + Math.random() * 16,
          l = 56 + Math.random() * 10;
        g.fillStyle = "hsl(32," + (32 + Math.random() * 10) + "%," + l + "%)";
        g.fillRect(i * pw, y, pw, L);
        for (let k = 0; k < 26; k++) {
          g.fillStyle = "rgba(90,60,30," + Math.random() * 0.08 + ")";
          g.fillRect(i * pw + Math.random() * pw, y, 1 + Math.random() * 2, L);
        }
        g.fillStyle = "rgba(60,40,20,.25)";
        g.fillRect(i * pw, y, pw, 1.5);
        y += L;
      }
      g.fillStyle = "rgba(60,40,20,.22)";
      g.fillRect(i * pw, 0, 1.5, 512);
    }
    return c.toDataURL("image/jpeg", 0.85);
  }
  const STMT = {
    Entrance: ["Handwoven Rugs,\nFamily‑<em>Selected</em>", "Tribal Rugs Gallery · " + HTM(S.city)],
    "New Arrivals": ["Just off\nthe <em>loom.</em>", "Each one the only one"],
    Wool: ["Spun by hand,\ndyed with <em>plants.</em>", "Wool that softens every year"],
    Silk: ["Light lives\nin <em>silk.</em>", "Finer knots · deeper sheen"],
    Tribal: ["Patterns carried\nfrom <em>memory.</em>", "Village & nomad weaving"],
    Runners: ["Made for the\nlong way <em>round.</em>", "Halls · stairs · kitchens"],
  };
  const STORY =
    "<p>My name is Mohammad Hassanzada, and I came to America with my family in 2014 to escape persecution in Afghanistan. We found our way to Roanoke, and we absolutely love this area and its wonderful community. We opened our store, Tribal Rugs Gallery, in October 2017 with one goal: to bring beautiful, high‑quality rugs and jewelry to the people of central Virginia.</p><p>Our gallery features handcrafted rugs in a wide range of styles, colors, and sizes, so you can find the right one for your home. We also offer handmade jewelry with unique designs and stones.</p><p>In addition to selling handcrafted Oriental rugs, we offer professional rug cleaning and repair. We can handle most repairs, and our cleaning is second to none. We’ll breathe new life into your rug and get it looking as close to new as possible. We also offer pick‑up and delivery for rug sales, cleaning, and repairs.</p>";
  const srTall = () => innerWidth < 900 && innerHeight > innerWidth;
  function lcdStory() {
    if (SR.tall)
      return (
        '<div class="scr story tall"><div class="sph"><img alt="Mohammad Hassanzada with a hand-knotted rug in the gallery" src="' +
        (IMG.founders || "") +
        '"></div><h4>How It All Started</h4>' +
        STORY.split("</p>")[0] +
        '</p><div class="more">Tap to Read Our Full Story</div></div>'
      );
    return (
      '<div class="scr story"><div class="top"><span>Tribal Rugs Gallery</span><span>Roanoke, VA · Since 2017</span></div><div class="sgrid"><div class="sph"><img alt="Mohammad Hassanzada with a hand-knotted rug in the gallery" src="' +
      (IMG.founders || "") +
      '"></div><div class="stx"><h4>How It All Started</h4>' +
      STORY +
      "</div></div></div>"
    );
  }
  function lcd(sec, i) {
    if (sec.k === "Entrance") return lcdStory();
    const isE = sec.k === "Entrance",
      c = COLL.find((x) => x.k === sec.k),
      n = SR.rugs.filter((r) => r.c === sec.k).length;
    const tk = isE
      ? ["Scroll to move", "Drag to look around", "Tap any rug for details", "View any rug in your room"]
      : [c.line, "Tap a rug to view it in your room", "Hand‑knotted · one of a kind", "Ask about trying a rug at home"];
    const t =
      "<div>" +
      tk
        .concat(tk)
        .map((s) => "<span>" + s + "</span>")
        .join("") +
      "</div>";
    return (
      '<div class="scr"><div class="top"><span>' +
      (isE ? "Tribal Rugs Gallery" : "Collection <b>0" + i + "</b> / 05") +
      "</span><span>" +
      (isE ? "Roanoke, VA" : n + " pieces") +
      "</span></div><div><h4>" +
      (isE ? "The Gallery" : c.t) +
      '</h4><div class="sub">' +
      (isE ? "Hand‑knotted rugs in five collections" : c.sub) +
      '</div></div><div class="tick">' +
      t +
      "</div></div>"
    );
  }
  function buildShowroom() {
    return (
      SR.bp ||
      (SR.bp = buildSR().catch((e) => {
        SR.bp = null;
        SR.built = false;
        throw e;
      }))
    );
  }
  async function buildSR() {
    const W = $("#world");
    W.innerHTML = "";
    SR.objs = [];
    const tick = () => new Promise((r) => setTimeout(r, 0));
    /* layout */
    let cur = -270;
    const secs = [{ k: "Entrance", zL: cur }];
    cur = -1900;
    const placed = [];
    COLL.forEach((c, ci) => {
      const zL = cur;
      secs.push({ k: c.k, zL });
      const L = RUGS.filter((r) => r.c === c.k);
      let zl = zL - 700,
        zr = zL - 420,
        zf = zL - 480,
        side = 1;
      L.forEach((r) => {
        /* real size, 1 m = 100 px. Very long runners don't fit on the wall, and nothing may be wider than the aisle or
           longer than the camera can frame: those are shown a little smaller, in the same proportions */
        const onFloor = (r.w * r.l >= 70 && r.st !== "runner" && r.st !== "runnerk") || r.l * FT * 100 > HH - 50,
          fit = onFloor ? Math.min(1, 600 / (r.w * FT * 100), 900 / (r.l * FT * 100)) : 1,
          wpx = r.w * FT * 100 * fit,
          lpx = r.l * FT * 100 * fit;
        if (onFloor) {
          placed.push({ r, k: "f", x: 0, z: zf - lpx / 2, wpx, lpx });
          zf -= lpx + 260;
        } else {
          if (side > 0) {
            placed.push({ r, k: "w", sd: 1, z: zr - wpx / 2, wpx, lpx });
            zr -= wpx + 170;
          } else {
            placed.push({ r, k: "w", sd: -1, z: zl - wpx / 2, wpx, lpx });
            zl -= wpx + 170;
          }
          side = -side;
        }
      });
      cur = Math.min(zl, zr, zf) - 520;
    });
    SR.zEnd = cur - 200;
    SR.secs = secs;
    SR.rugs = placed.map((p) => p.r);
    SR.placed = placed;
    /* shell */
    const ft = floorTex(),
      len = 800;
    for (let z = 400; z > SR.zEnd - len; z -= len) {
      const zc = z - len / 2;
      srObj(div("pl wall"), -HW, -HH / 2, zc, 90, 0, len, HH);
      srObj(div("pl wall"), HW, -HH / 2, zc, -90, 0, len, HH);
      if (0) {
        srObj(div("pl base2"), -HW + 0.5, -6, zc, 90, 0, len, 12);
        srObj(div("pl base2"), HW - 0.5, -6, zc, -90, 0, len, 12);
      }
      /* plain wood colour underneath, then the boards in small pieces, so no part of the floor can ever drop out */
      srObj(div("pl flu"), 0, 1.5, zc, 0, 90, HW * 2, len);
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < 2; b++) {
          const f = div("pl flo");
          f.style.backgroundImage = "url(" + ft + ")";
          f.style.backgroundPosition = -a * HW + "px " + (-b * len) / 2 + "px";
          srObj(f, (a - 0.5) * HW, 0, zc + ((b - 0.5) * len) / 2, 0, 90, HW + (a ? 0 : 0.6), len / 2 + 0.6);
        }
      const ce = div("pl ceil", '<i style="left:' + (HW - 170) + 'px"></i><i style="left:' + (HW + 160) + 'px"></i>');
      srObj(ce, 0, -HH, zc, 0, -90, HW * 2, len);
    }
    srObj(div("pl wall"), 0, -HH / 2, 500, 180, 0, HW * 2, HH);
    /* end wall: restoration studio */
    const ew = div(
      "pl endw",
      '<div class="emural ecl"><img alt="Rugs being hand-washed in the workshop" src="' +
        IMG.clean +
        '"></div><div class="eyebrow">Cleaning &amp; Repair</div><h4>Rug Care Studio</h4><p>Professional rug cleaning and expert repair, with pick‑up and delivery.</p><button data-r="cleaning" data-act="srclose">Visit Cleaning &amp; Repair</button>',
    );
    srObj(ew, 0, -HH / 2, SR.zEnd, 0, 0, HW * 2 * 4, HH * 4, 0.25);
    {
      const zc = SR.zEnd + 460,
        w = 440,
        h = Math.round((w * 666) / 1866);
      srObj(div("pl pool"), -(HW - 0.6), -HH / 2, zc, 90, 0, w * 1.6, HH);
      const gm = div("pl smural", '<img alt="Inside Tribal Rugs Gallery, Roanoke" src="' + IMG.gallery + '">');
      srObj(gm, -(HW - 3), -235, zc, 90, 0, w * 4, h * 4, 0.25);
      const gp = div("pl plac", "<b>Our Gallery</b>" + HTM(S.streetShort) + "<br><span>Visit us in person</span>");
      srObj(gp, -(HW - 1.5), -120, zc - w / 2 - 60, 90, 0, 480, 300, 0.11);
      srObj(div("pl spot"), -(HW - 110), -HH + 1, zc, 0, -90, 16, 16);
    }
    /* sections: LCD boards + wall statements */
    for (let i = 0; i < secs.length; i++) {
      const s = secs[i];
      const E = i === 0,
        T = E && SR.tall,
        bw = T ? 1160 : E ? 2040 : 1040,
        bh = T ? 1600 : E ? 1180 : 600,
        cy = T ? -240 : E ? -212 : -205,
        bot = -cy - bh / 8,
        lx = T ? 100 : E ? 190 : 90;
      if (E) SR.b0 = { w: bw / 4, h: bh / 4, y: cy };
      const L = div("pl lcd3" + (E ? " big" : ""), lcd(s, i));
      L.dataset.sec = i;
      if (E) {
        /* first screen: laid out large so its text stays sharp up close */ const q = 0.75,
          wr = div("pl zw");
        wr.dataset.sec = i;
        L.style.cssText = "position:absolute;left:0;top:0;width:" + bw + "px;height:" + bh + "px;zoom:" + q;
        wr.appendChild(L);
        srObj(wr, 0, cy, s.zL, 0, 0, bw * q, bh * q, 0);
        wr.style.transform = wr.style.transform.replace(" translate(-50%", " scale(" + 0.25 / q + ") translate(-50%");
      } else srObj(L, 0, cy, s.zL, 0, 0, bw, bh, 0.25);
      srObj(
        div(
          "pl lcdback",
          '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M20 2 38 20 20 38 2 20Z"/><path d="M20 9 31 20 20 31 9 20Z"/></svg>',
        ),
        0,
        cy,
        s.zL - 3,
        180,
        0,
        bw,
        bh,
        0.25,
      );
      [-lx, lx].forEach((x) => {
        srObj(div("pl leg"), x, -bot / 2, s.zL - 1.5, 0, 0, 8, bot);
        srObj(div("pl leg"), x, -bot / 2, s.zL - 1.5, 90, 0, 8, bot);
      });
      [-lx, lx].forEach((x) => srObj(div("pl base"), x, -3, s.zL - 1.5, 0, 90, 34, 60));
      srObj(div("pl spill"), 0, -2, s.zL + 60, 0, 90, 420, 260);
      const st = STMT[s.k];
      if (st) {
        const t = div("pl wtext", st[0] + "<small>" + st[1] + "</small>");
        srObj(t, -HW + 1.5, -250, s.zL - (i ? 560 : 200), 90, 0, 1200, 800, 0.25);
      }
      await tick();
      $("#slbi").style.width = Math.round((i / secs.length) * 40) + "%";
    }
    /* "Why Tribal Rugs Gallery?" feature rug on the left wall, right after the entrance screen */
    {
      const zr = -860,
        w = 230,
        h = Math.round((w * 941) / 1100),
        zt = zr - w / 2 - 200;
      srObj(div("pl pool"), -(HW - 0.6), -HH / 2, zr, 90, 0, w * 2.2, HH);
      const fr = div(
        "pl wrug feat",
        '<img alt="Tribal Rug Gallery rug, Afghanistan Kabul, since 1992" src="' + IMG.sincerug + '"><div class="rod"></div>',
      );
      fr.dataset.featz = zr;
      fr.dataset.ownz = zr;
      srObj(fr, -(HW - 3), -200, zr, 90, 0, w * 4, h * 4, 0.25);
      srObj(div("pl spot"), -(HW - 110), -HH + 1, zr, 0, -90, 16, 16);
      const wt = div(
        "pl whyt",
        "<h4>Why Tribal Rugs Gallery?</h4><p>We offer high‑quality handmade rugs, all handcrafted by skilled artisans who carry on centuries‑old weaving traditions. With a wide range of sizes, designs, and colors, we have one of the largest collections of handcrafted and Oriental rugs in Virginia.</p>",
      );
      wt.dataset.featz = zr;
      wt.dataset.ownz = zt;
      srObj(wt, -(HW - 1.5), -210, zt, 90, 0, 1240, 960, 0.25);
    }
    /* rugs */
    for (let k = 0; k < placed.length; k++) {
      const p = placed[k],
        r = p.r,
        hk = r.th / r.tw;
      if (p.k === "w") {
        const x = p.sd * (HW - 3),
          ry = -p.sd * 90,
          cy = -Math.max(60 + p.lpx / 2, Math.min(200, HH - 40 - p.lpx / 2));
        p.x = x;
        p.y = cy;
        srObj(div("pl pool"), p.sd * (HW - 0.6), -HH / 2, p.z, ry, 0, p.wpx * 2.2, HH);
        const e = div("pl wrug", '<span class="rt rt' + r.i + ' rimgw"></span><div class="rod"></div>');
        e.dataset.rug = k;
        p.el = e;
        srObj(e, x, cy, p.z, ry, 0, p.wpx * 4, p.wpx * 4 * hk, 0.25);
        const pl = div("pl plac", "<b>" + r.n + "</b>" + szs(r) + " · " + r.m + "<br><span>Tap for details</span>");
        pl.dataset.rug = k;
        srObj(pl, p.sd * (HW - 1.5), -140, p.z + p.wpx / 2 + 60, ry, 0, 480, 300, 0.11);
        srObj(div("pl spot"), p.sd * (HW - 110), -HH + 1, p.z, 0, -90, 16, 16);
      } else {
        const e = div("pl frug", '<span class="rt rt' + r.i + ' rimgw"></span>');
        e.dataset.rug = k;
        p.y = -1;
        p.el = e;
        srObj(e, 0, -1.2, p.z, 0, 90, p.wpx * 4, p.wpx * 4 * hk, 0.25);
        const pl = div("pl plac", "<b>" + r.n + "</b>" + szs(r) + " · " + r.m + "<br><span>Tap for details</span>");
        pl.dataset.rug = k;
        srObj(pl, p.wpx / 2 + 50, -1.5, p.z + p.lpx / 2 - 30, 0, 90, 480, 300, 0.14);
      }
      if (k % 10 === 0) {
        await tick();
        $("#slbi").style.width = 40 + Math.round((k / placed.length) * 60) + "%";
      }
    }
    /* tabs */
    const names = ["Entrance"].concat(COLL.map((c) => (c.k === "Tribal" ? "Tribal" : c.t.replace(" Rugs", "")))).concat(["Studio"]);
    $("#tabs").innerHTML = '<i id="tabi"></i>' + names.map((n, i) => '<button data-tab="' + i + '">' + n + "</button>").join("");
    $("#prog").innerHTML = '<i id="progi"></i>' + secs.map((s) => '<b style="left:' + srPct(s.zL + 520) * 100 + '%"></b>').join("");
    SR.built = true;
  }
  /* stand close enough that the first board fills the free part of the screen */
  const srBars = () => (innerWidth <= 900 ? [122, 104] : [82, 100]);
  const srD0 = () => {
    const b = SR.b0;
    if (!b || !SR.P) return 470;
    const v = srBars(),
      ih = $("#sr").clientHeight || innerHeight;
    return Math.max((b.w * SR.P) / (innerWidth * 0.93), (b.h * SR.P) / Math.max(200, ih - v[0] - v[1]), 130);
  };
  const srY0 = () => {
    const v = srBars();
    return (SR.b0 ? SR.b0.y : EYEY) - (((v[0] - v[1]) / 2) * srD0()) / (SR.P || 700);
  };
  const srStart = () => (SR.secs[0] ? SR.secs[0].zL : -270) + srD0(),
    srEndZ = () => SR.zEnd + 700,
    srPct = (z) => cl((srStart() - z) / (srStart() - srEndZ()), 0, 1);
  function smooth(a, b, x) {
    const t = cl((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function pathX(z) {
    let x = 0;
    const d0 = srD0();
    SR.secs.forEach((s, i) => {
      const d = Math.abs(z - s.zL);
      x += i ? 215 * (1 - smooth(150, 620, d)) : (SR.tall ? 225 : 318) * (1 - smooth(Math.min(110, d0 * 0.4), Math.min(360, d0 - 15), d));
    });
    return x;
  }
  function curSec(z) {
    let k = 0;
    SR.secs.forEach((s, i) => {
      if (z <= s.zL + 760) k = i;
    });
    if (z < SR.zEnd + 1300) k = SR.secs.length;
    return k;
  }
  function gotoTab(i) {
    srUnfocus(true);
    SR.czT = i === 0 ? srStart() : i < SR.secs.length ? SR.secs[i].zL + 600 : SR.zEnd + 720;
    SR.lookT = 0;
  }
  let srY = 0;
  addEventListener(
    "click",
    (e) => {
      srY = e.clientY;
    },
    true,
  );
  function srResize() {
    const el = $("#sr"),
      mx = (screen.availHeight || 900) * 1.35,
      ih = innerHeight > mx ? Math.min(720, innerWidth * 0.75 + 260) : innerHeight;
    if (ih !== innerHeight) {
      el.style.height = ih + "px";
      el.style.bottom = "auto";
      el.style.top = Math.max(0, Math.min(innerHeight - ih, srY - ih / 2)) + "px";
    } else el.style.height = el.style.bottom = el.style.top = "";
    const P = Math.min(ih / 2 / Math.tan((31 * Math.PI) / 180), innerWidth / 2 / Math.tan((36 * Math.PI) / 180));
    $("#srv").style.setProperty("--P", P + "px");
    SR.P = P;
  }
  let srRAF = 0;
  function srLoop() {
    srRAF = requestAnimationFrame(srLoop);
    const c = SR.cam;
    SR.cz += (SR.czT - SR.cz) * 0.075;
    SR.look += (SR.lookT - SR.look) * 0.1;
    let tx, ty, tz, tyaw, tp;
    if (SR.foc) {
      ({ x: tx, y: ty, z: tz, yaw: tyaw, pitch: tp } = SR.foc);
    } else {
      tz = SR.cz;
      tx = pathX(tz);
      const dx = pathX(tz - 60) - tx;
      tyaw = ((Math.atan2(dx, 60) * 180) / Math.PI) * 0.5 + SR.look;
      const f = 1 - smooth(0, 260, srStart() - tz);
      ty = lerp(EYEY, srY0(), f);
      tp = -3 * (1 - f);
      tyaw = (tyaw - SR.look) * (1 - f) + SR.look;
    }
    const k = SR.foc ? 0.06 : 0.12;
    c.x = lerp(c.x, tx, k);
    c.y = lerp(c.y, ty, k);
    c.z = lerp(c.z, tz, k);
    c.yaw = lerp(c.yaw, tyaw, k);
    c.pitch = lerp(c.pitch, tp, k);
    $("#world").style.transform =
      "translateZ(" +
      SR.P +
      "px) rotateX(" +
      c.pitch.toFixed(3) +
      "deg) rotateY(" +
      c.yaw.toFixed(3) +
      "deg) translate3d(" +
      (-c.x).toFixed(2) +
      "px," +
      (-c.y).toFixed(2) +
      "px," +
      (-c.z).toFixed(2) +
      "px)";
    // cull
    const near = c.z + (SR.foc ? 900 : 420),
      far = c.z - (LOW ? 1900 : 2800);
    if (!LOW && !SR.foc && (SR.fr = (SR.fr || 0) + 1) % 40 === 0) {
      let b = -1,
        bd = 1e9;
      SR.placed.forEach((p, k) => {
        if (p.hi) return;
        const d = c.z - p.z;
        if (d > -200 && d < 1400 && d < bd) {
          bd = d;
          b = k;
        }
      });
      if (b >= 0) srHi(b);
    }
    SR.objs.forEach((o) => {
      const v = o.z < near && o.z > far;
      if (v !== o.vis) {
        o.vis = v;
        o.el.style.visibility = v ? "" : "hidden";
      }
    });
    const s = curSec(SR.cz);
    if (s !== SR.sec) {
      SR.sec = s;
      const b = $$("#tabs button");
      b.forEach((x, i) => x.classList.toggle("on", i === s));
      const a = b[s];
      if (a) {
        const ti = $("#tabi");
        ti.style.left = a.offsetLeft + "px";
        ti.style.width = a.offsetWidth + "px";
      }
    }
    $("#progi").style.width = srPct(SR.cz) * 100 + "%";
  }
  function srHi(k) {
    return;
    const p = SR.placed[k];
    if (!p || p.hi || !p.el) return;
    p.hi = 1;
    idle(() => {
      try {
        const c = drawRug(p.r, LOW ? 720 : 860);
        c.className = "rhi";
        p.el.insertBefore(c, p.el.firstChild.nextSibling);
      } catch (e) {}
    });
  }
  function srFocus(k) {
    const p = SR.placed[k],
      r = p.r;
    SR.focK = k;
    srHi(k);
    const mf = matchMedia("(max-width:760px)").matches ? 1.75 : 1;
    if (p.k === "w") {
      const d = Math.max(p.lpx / 0.6, p.wpx / 0.55, 260) * (mf > 1 ? 1.12 : 1);
      SR.foc = { x: p.x - p.sd * d, y: cl(p.y, -250, -130), z: p.z, yaw: p.sd * 90, pitch: p.y < -200 ? -4 : -6 };
    } else {
      const m = Math.max(p.wpx, p.lpx) * mf;
      SR.foc = { x: 0, y: -Math.max(230, m * 0.95), z: p.z + m * 0.55, yaw: 0, pitch: -58 };
    }
    SR.czT = SR.cz = cl(p.z + 300, srEndZ(), srStart());
    const i = r.i;
    $("#srp").innerHTML =
      '<button class="x" data-act="srback" aria-label="Close">✕</button><div class="thumb">' +
      rimg(r, "", "height:150px") +
      '</div><div class="eyebrow">' +
      cn(r.c) +
      "</div><h2>" +
      r.n +
      "</h2>" +
      info(r) +
      '<div class="vview" data-views></div><div class="acts"><button class="btn pri" data-viz="' +
      i +
      '" style="justify-content:center">' +
      EYE +
      ' View in Your Room</button><button class="btn ghost" data-rp="' +
      i +
      '" style="justify-content:center">Photos &amp; Details</button><button class="btn ghost" data-act="srask" style="justify-content:center">Ask About This Rug</button></div>' +
      '<div class="nav2"><button data-act="srgo" data-k="' +
      ((k - 1 + SR.placed.length) % SR.placed.length) +
      '">← Previous Rug</button><button data-act="srgo" data-k="' +
      ((k + 1) % SR.placed.length) +
      '">Next Rug →</button></div>';
    $("#srp").classList.add("on");
    $("#sr").classList.add("foc");
    $("#hint").style.opacity = 0;
    startView(i);
    applyView();
  }
  function srUnfocus(keep) {
    if (!SR.foc) return;
    SR.foc = null;
    $("#srp").classList.remove("on");
    $("#sr").classList.remove("foc");
    SR.lookT = 0;
  }
  function srStory() {
    SR.foc = { x: 0, y: srY0(), z: srStart(), yaw: 0, pitch: 0 };
    SR.czT = SR.cz = srStart();
    $("#srp").innerHTML =
      '<button class="x" data-act="srback" aria-label="Close">✕</button><div class="eyebrow">Our Story</div><h2 style="padding-right:30px">How It All Started</h2><div class="stfull">' +
      STORY +
      "</div>";
    $("#srp").scrollTop = 0;
    $("#srp").classList.add("on");
    $("#sr").classList.add("foc");
    $("#hint").style.opacity = 0;
  }
  async function openShowroom(coll, rugI) {
    $("#sr").hidden = false;
    SR.sy = scrollY;
    document.body.classList.add("ovl");
    document.body.style.overflow = "hidden";
    srResize();
    if (SR.built && SR.tall !== srTall()) {
      SR.built = false;
      SR.bp = null;
    }
    if (!SR.built) {
      SR.tall = srTall();
      $("#srload").style.opacity = 1;
      $("#srload").hidden = false;
      await new Promise((r) => setTimeout(r, 30));
      try {
        await buildShowroom();
      } catch (e) {
        closeShowroom();
        const m = $("#toast");
        toast("The showroom couldn’t load: " + ((e && e.message) || e));
        clearTimeout(toast.h);
        toast.h = setTimeout(() => m.classList.remove("on"), 15000);
        return;
      }
    }
    const L = $("#srload");
    L.style.opacity = 0;
    setTimeout(() => (L.hidden = true), 900);
    SR.foc = null;
    $("#srp").classList.remove("on");
    let z = srStart();
    if (coll) {
      const i = SR.secs.findIndex((s) => s.k === coll);
      if (i >= 0) z = i ? SR.secs[i].zL + 600 : srStart();
    }
    if (rugI !== undefined && rugI !== null) {
      const k = SR.placed.findIndex((p) => p.r.i === rugI);
      if (k >= 0) {
        z = cl(SR.placed[k].z + 500, srEndZ(), srStart());
        setTimeout(() => srFocus(k), 900);
      }
    }
    SR.cz = SR.czT = z + (coll || rugI != null ? 400 : 0);
    SR.czT = z;
    Object.assign(SR.cam, { x: pathX(SR.cz), y: z === srStart() ? srY0() : EYEY, z: SR.cz, yaw: 0, pitch: z === srStart() ? 0 : -3 });
    SR.sec = -1;
    cancelAnimationFrame(srRAF);
    srLoop();
  }
  function closeShowroom() {
    $("#sr").hidden = true;
    if ($("#viz").hidden) {
      document.body.classList.remove("ovl");
      scrollTo(0, SR.sy || 0);
    }
    document.body.style.overflow = "";
    cancelAnimationFrame(srRAF);
  }
  $("#srx").onclick = closeShowroom;
  $("#srhome").onclick = () => {
    closeShowroom();
    route("home");
  };
  $("#tabs").onclick = (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) gotoTab(+b.dataset.tab);
  };
  addEventListener("resize", () => {
    if (!$("#sr").hidden) {
      const at = SR.czT >= srStart() - 2;
      srResize();
      if (at) SR.czT = srStart();
    }
  });
  (function srInput() {
    const v = $("#sr");
    let d = null;
    const walk = (dz) => {
      if (SR.foc) srUnfocus();
      SR.czT = cl(SR.czT - dz, srEndZ(), srStart());
      if (!SR.moved) {
        SR.moved = true;
        setTimeout(() => ($("#hint").style.opacity = 0), 1500);
      }
    };
    v.addEventListener(
      "wheel",
      (e) => {
        if (e.target.closest("#srp,#tabs")) return;
        e.preventDefault();
        walk(e.deltaY * 0.9);
        SR.lookT *= 0.9;
      },
      { passive: false },
    );
    v.addEventListener("pointerdown", (e) => {
      if (e.target.closest("#srp,#srtop,button")) return;
      d = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, m: 0, t: e.pointerType };
    });
    addEventListener("pointermove", (e) => {
      if (!d || $("#sr").hidden) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      d.m = Math.max(d.m, Math.hypot(e.clientX - d.sx, e.clientY - d.sy));
      if (d.m > 6) {
        if (Math.abs(dy) > Math.abs(dx) && d.t !== "mouse") walk(-dy * 2.4);
        else if (!SR.foc) SR.lookT = cl(SR.lookT + dx * 0.18, -95, 95);
      }
      d.x = e.clientX;
      d.y = e.clientY;
    });
    addEventListener("pointerup", (e) => {
      if (!d) return;
      const was = d;
      d = null;
      if (was.m > 6 || $("#sr").hidden) return;
      const ft = e.target.closest("[data-featz]");
      if (ft) {
        const mob = matchMedia("(max-width:760px)").matches,
          z = mob ? +ft.dataset.ownz : +ft.dataset.featz - 150;
        SR.foc = { x: -HW + (mob ? 320 : 340), y: mob ? -212 : -195, z, yaw: -90, pitch: -3 };
        SR.czT = SR.cz = z + 300;
        $("#hint").style.opacity = 0;
        return;
      }
      const t = e.target.closest("[data-rug],[data-sec]");
      if (t && t.dataset.rug !== undefined) srFocus(+t.dataset.rug);
      else if (t && t.dataset.sec === "0" && (SR.tall || innerHeight < 640 || innerWidth < 1000) && !SR.foc && SR.cz > srStart() - 60)
        srStory();
      else if (t && t.dataset.sec !== undefined) gotoTab(+t.dataset.sec);
      else if (SR.foc && !e.target.closest("#srp")) srUnfocus();
    });
    addEventListener("keydown", (e) => {
      if ($("#sr").hidden || !$("#viz").hidden) return;
      if (e.key === "ArrowUp" || e.key === "w") walk(140);
      if (e.key === "ArrowDown" || e.key === "s") walk(-140);
      if (e.key === "ArrowLeft") SR.lookT = cl(SR.lookT - 20, -95, 95);
      if (e.key === "ArrowRight") SR.lookT = cl(SR.lookT + 20, -95, 95);
    });
  })();

  /* the showroom is built the first time it is opened, to keep memory low */

  ROOMIMG.living.b = ($(".rbposter") ? $(".rbposter").getAttribute("src") : "") || ROOMIMG.living.b;
  /* ================= See it in your room ================= */
  const ROOMDEF = { living: { n: "Living Room" }, bedroom: { n: "Bedroom" }, dining: { n: "Dining Room" }, hallway: { n: "Hallway" } };
  const roomFt = (k) => {
    const f = ROOMIMG[k].meta.ft;
    return f[0] + " × " + f[1] + " ft";
  };
  const HALLW = 3.3,
    hallFits = (r) => r.w <= HALLW;
  /* natural spot for each rug in each room (floor units are the room's own, scaled to metres) */
  function rugSpot(k, r) {
    const u = ROOMIMG[k].meta.u,
      w = (r.w * FT) / u,
      l = (r.l * FT) / u,
      run = r.l / r.w >= 2.6,
      P = (x, z, rot) => ({ x: x * u, z: z * u, rot: rot || 0 }),
      q = Math.PI / 2;
    if (k === "hallway") return P(0.015, -2.55 - l / 2);
    if (k === "dining") return run ? P(0, -3.75, q) : r.l <= 6 ? P(0.04, -3.95, q) : P(0.04, -6.42);
    if (k === "living") return run ? P(-3.5, -3.05, q) : r.l <= 6 ? P(-3.1, -3.0, q) : P(-3.58, -4.55, q);
    return run ? P(-3.0, -2.75, q) : r.l <= 6 ? P(-4.55, -2.85, q) : P(-3.0, -2.55 - w / 2, q);
  }
  const camBasis = (c) => {
    const sub = (a, b) => a.map((x, i) => x - b[i]),
      nrm = (a) => {
        const l = Math.hypot(...a);
        return a.map((x) => x / l);
      },
      cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const F = nrm(sub(c.target, c.pos)),
      R = nrm(cr(F, [0, 1, 0])),
      U = cr(R, F);
    return { P: c.pos, F, R, U, tan: Math.tan((c.fov * Math.PI) / 360) };
  };
  function floorHit(cam, asp, nx, ny) {
    if (cam.M) {
      const m = cam.M,
        x = ((nx + 1) / 2) * cam.w,
        y = ((1 - ny) / 2) * cam.h,
        w = m[6] * x + m[7] * y + m[8];
      return w < 8 ? null : [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
    }
    const d = [0, 1, 2].map((i) => cam.F[i] + cam.R[i] * nx * cam.tan * asp + cam.U[i] * ny * cam.tan);
    if (d[1] >= -1e-4) return null;
    const t = (0.006 - cam.P[1]) / d[1];
    return [cam.P[0] + d[0] * t, cam.P[2] + d[2] * t];
  }
  /* compositor: lays a rug texture on the floor of a pre-rendered (path-traced) room */
  const CFS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D B,M,S,R;uniform float fr,hl,fade;uniform vec4 rg;uniform vec2 rh,sz;uniform mat3 fm;
void main(){vec3 base=texture(B,v).rgb;float m=texture(M,v).r;
 vec3 fp=vec3(v.x*sz.x,(1.-v.y)*sz.y,1.)*fm;
 if(fp.z>8.&&rg.w>0.){vec2 d=fp.xy/fp.z-rg.xy;float c=cos(rg.z),s=sin(rg.z);vec2 q=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);
  vec2 e=max(abs(q)-rh,0.);float dist=length(e);base*=1.-(1.-m)*(.42*exp(-dist/.022)+.16*exp(-dist/.09))*fade*step(1e-5,dist);
  vec2 ru=q/vec2(rh.x,rh.y*(1.+2.*fr))*.5+.5;
  if(ru.x>0.&&ru.x<1.&&ru.y>0.&&ru.y<1.){vec4 rc=texture(R,ru);float a=rc.a*(1.-m)*fade;float sh=texture(S,v).r*1.25;
   float ed=min(rh.x-abs(q.x),rh.y-abs(q.y));vec3 rs=clamp(rc.rgb+(rc.rgb-texture(R,ru,2.).rgb)*.55,0.,1.);float px=length(fwidth(q));vec2 kn=floor(q/.007);float gr=fract(sin(dot(kn,vec2(12.9898,78.233)))*43758.5453)-.5;rs*=1.+gr*.16*(1.-smoothstep(.002,.007,px));vec3 col=rs*sh*vec3(1.03,1.,.955)*mix(.8,1.,smoothstep(0.,.025,ed));
   col=clamp(col,0.,1.);if(hl>0.){float b=(1.-smoothstep(.006,.016,abs(ed)));col=mix(col,vec3(1.,.97,.9),b*hl*.85);}
   base=mix(base,col,a);}}
 o=vec4(base,1);}`;
  function Comp(cv) {
    const gl = cv.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw 0;
    this.gl = gl;
    this.cv = cv;
    const mk = (t, s) => {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(h);
      return h;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}"));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, CFS));
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    gl.useProgram(p);
    this.p = p;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tex = {};
    ["B", "M", "S", "R"].forEach((n, i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.uniform1i(gl.getUniformLocation(p, n), i);
      this.tex[n] = t;
    });
    this.u = (n) => gl.getUniformLocation(p, n);
    this.st = { x: 0, z: -3, rot: 0, on: 1, hl: 0, fade: 1 };
  }
  Comp.prototype.img = function (n, src, mip) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + "BMSR".indexOf(n));
    gl.bindTexture(gl.TEXTURE_2D, this.tex[n]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an)
        gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  const imgCache = {};
  function loadImg(src) {
    return (
      imgCache[src] ||
      (imgCache[src] = new Promise((r) => {
        const i = new Image();
        i.onload = () => r(i);
        i.src = src;
      }))
    );
  }
  Comp.prototype.custom = function (o) {
    this.key = "custom";
    this.meta = o.meta;
    this.cv.width = o.meta.w;
    this.cv.height = o.meta.h;
    this.gl.viewport(0, 0, o.meta.w, o.meta.h);
    this.img("B", o.B);
    this.img("M", o.M);
    this.img("S", o.S);
    this.cam = { M: o.meta.M, w: o.meta.w, h: o.meta.h };
    this.draw();
  };
  Comp.prototype.room = async function (key) {
    const R = ROOMIMG[key],
      [b, m, s] = await Promise.all([loadImg(R.b), loadImg(R.m), loadImg(R.s)]);
    this.key = key;
    this.meta = R.meta;
    this.cv.width = R.meta.w;
    this.cv.height = R.meta.h;
    this.gl.viewport(0, 0, R.meta.w, R.meta.h);
    this.img("B", b);
    this.img("M", m);
    this.img("S", s);
    this.cam = { M: R.meta.M, w: R.meta.w, h: R.meta.h };
    this.draw();
  };
  Comp.prototype.rug = function (i, hi) {
    this.ri = i;
    this.fr = FRG;
    const me = this,
      tk = (this.tk = (this.tk || 0) + 1);
    if (this === V.comp && viewing(i)) {
      /* another photo of this rug, laid out for the size being shown */
      viewCanvas(RZ(RUGS[i])).then((c) => {
        if (me.tk !== tk) return;
        if (!c) return me.rug(i, hi);
        me.img("R", c, true);
        me.draw();
      });
      return;
    }
    if (bigCache[i] && hi !== 0) {
      this.img("R", bigCache[i], true);
      this.draw();
      return;
    }
    thumbImg(i).then((im) => {
      if (me.tk !== tk || !im) return;
      me.img("R", im, true);
      me.draw();
      if (hi === 0) return;
      setTimeout(
        () =>
          idle(() => {
            if (me.tk !== tk) return;
            me.img("R", rugBig(i), true);
            me.draw();
          }),
        250,
      );
    });
  };
  Comp.prototype.draw = function () {
    if (!this.cam || this.ri === undefined) return;
    const gl = this.gl,
      u = this.u,
      c = this.cam,
      r = this.size ? this.size(RUGS[this.ri]) : RUGS[this.ri],
      s = this.st;
    gl.uniformMatrix3fv(u("fm"), false, c.M);
    gl.uniform2f(u("sz"), c.w, c.h);
    gl.uniform4f(u("rg"), s.x, s.z, s.rot, s.on);
    gl.uniform2f(u("rh"), (r.w * FT) / 2, (r.l * FT) / 2);
    gl.uniform1f(u("fr"), this.fr);
    gl.uniform1f(u("hl"), s.hl);
    gl.uniform1f(u("fade"), s.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /* rug footprint clamp inside a floor rect */
  function clampRug(st, r, F) {
    const w = r.w * FT,
      l = r.l * FT,
      c = Math.abs(Math.cos(st.rot)),
      s = Math.abs(Math.sin(st.rot)),
      hx = (w * c + l * s) / 2,
      hz = (w * s + l * c) / 2;
    const fx = (F.x0 + F.x1) / 2,
      fz = (F.z0 + F.z1) / 2;
    st.x = hx * 2 > F.x1 - F.x0 ? fx : cl(st.x, F.x0 + hx, F.x1 - hx);
    st.z = hz * 2 > F.z1 - F.z0 ? fz : cl(st.z, F.z0 + hz, F.z1 - hz);
    return { hx, hz };
  }

  /* ================= Custom room: the four designs rebuilt to the customer's own length and width =================
   Everything is worked out in "eye heights": the camera sits at 0,0,0 and the floor is at -1. */
  const CUS = {
    living: { d: "lounge", n: "Living Room", L: 15, W: 13, lim: [8, 40, 8, 40] },
    bedroom: { d: "bedroom", n: "Bedroom", L: 14, W: 16, lim: [8, 30, 8, 36] },
    dining: { d: "dining", n: "Dining Room", L: 18, W: 16, lim: [8, 40, 8, 36] },
    hallway: { d: "hallway", n: "Hallway", L: 14, W: 3.5, lim: [6, 40, 2.5, 10] },
  };
  const cusPix = {};
  function cusData(src) {
    return (
      cusPix[src] ||
      (cusPix[src] = loadImg(src).then((i) => {
        const c = document.createElement("canvas");
        c.width = i.width;
        c.height = i.height;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(i, 0, 0);
        return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data };
      }))
    );
  }
  async function cusBuild(type, W, L) {
    const D = CROOM[CUS[type].d],
      G = D.h,
      two = D.two,
      R = D.R,
      w = D.w,
      h = D.hh,
      W0 = (G.xr - G.xl) * G.U,
      L0 = (G.zn - G.zb) * G.U;
    /* a wider room is looked at from further back, from only a little higher up: the floor and the rug stay where they are in the
       picture and the ceiling doesn't take over. A narrower room, and the bedroom (seen into a corner), is scaled as a whole. */
    const a = W / W0,
      k = two ? Math.sqrt((a * L) / L0) : a < 1 ? a : Math.pow(a, 0.3),
      ex = two ? 1 : a / k,
      hc = G.U * k,
      H = (G.H * G.U * Math.pow(two ? k : a, a > 1 && !two ? 0.18 : 0.3)) / hc,
      xr = G.xr * ex,
      xl = two ? xr - W / hc : G.xl * ex,
      zn = G.zn * Math.pow(ex, 0.88),
      back = zn - G.zn,
      zb = zn - L / hc,
      x2 = G.xr2 * ex;
    const near = (z, q) => back + (zb - back < z - 0.25 ? z : (zb - back) * q),
      zl = near(G.zl, 0.55),
      zr = near(G.zr || -1, 0.55),
      zc = near(G.zc, 0.45);
    const T = {};
    await Promise.all(
      Object.keys(D.tex).map(async (p) => {
        T[p] = await cusData(D.tex[p]);
      }),
    );
    const low = await cusData(D.low),
      tile = await cusData(CROOM.tile.src),
      tw = CROOM.tile.w,
      th = CROOM.tile.h;
    const mk = () => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      },
      B = mk(),
      M = mk(),
      S = mk(),
      bg = B.getContext("2d"),
      mg = M.getContext("2d"),
      sg = S.getContext("2d");
    const bi = bg.createImageData(w, h),
      mi = mg.createImageData(w, h),
      si = sg.createImageData(w, h),
      bd = bi.data,
      md = mi.data,
      sd = si.data;
    let lm = 0;
    for (let i = 0; i < low.d.length; i += 4) lm += low.d[i] * 0.3 + low.d[i + 1] * 0.59 + low.d[i + 2] * 0.11;
    lm /= low.d.length / 4;
    const o = [0, 0, 0];
    const samp = (t, u, v) => {
      const W_ = t.w,
        H_ = t.h,
        d = t.d;
      let x = u * W_ - 0.5,
        y = v * H_ - 0.5;
      x = x < 0 ? 0 : x > W_ - 1.001 ? W_ - 1.001 : x;
      y = y < 0 ? 0 : y > H_ - 1.001 ? H_ - 1.001 : y;
      const X = x | 0,
        Y = y | 0,
        a = x - X,
        b = y - Y,
        i = (Y * W_ + X) * 4,
        j = i + W_ * 4,
        p = (1 - a) * (1 - b),
        q = a * (1 - b),
        r = (1 - a) * b,
        s = a * b;
      o[0] = d[i] * p + d[i + 4] * q + d[j] * r + d[j + 4] * s;
      o[1] = d[i + 1] * p + d[i + 5] * q + d[j + 1] * r + d[j + 5] * s;
      o[2] = d[i + 2] * p + d[i + 6] * q + d[j + 2] * r + d[j + 6] * s;
    };
    const wrap = (t, u, v) => {
      const W_ = t.w,
        H_ = t.h,
        d = t.d;
      u -= Math.floor(u);
      v -= Math.floor(v);
      const x = u * W_,
        y = v * H_,
        X = x | 0,
        Y = y | 0,
        a = x - X,
        b = y - Y,
        X1 = (X + 1) % W_,
        Y1 = (Y + 1) % H_;
      return (
        d[(Y * W_ + X) * 4] * (1 - a) * (1 - b) +
        d[(Y * W_ + X1) * 4] * a * (1 - b) +
        d[(Y1 * W_ + X) * 4] * (1 - a) * b +
        d[(Y1 * W_ + X1) * 4] * a * b
      );
    };
    const SS = LOW
        ? [
            [0.5, 0.25],
            [0.5, 0.75],
          ]
        : [
            [0.25, 0.25],
            [0.75, 0.25],
            [0.25, 0.75],
            [0.75, 0.75],
          ],
      ns = SS.length;
    let t0 = performance.now();
    for (let v = 0; v < h; v++) {
      if ((v & 63) === 0 && performance.now() - t0 > 40) {
        await new Promise((r) => setTimeout(r, 0));
        t0 = performance.now();
      }
      for (let u = 0; u < w; u++) {
        let r = 0,
          g = 0,
          b = 0,
          fl = 0,
          sh = 0;
        for (let q = 0; q < ns; q++) {
          const cx = (u + SS[q][0] - G.cx) / G.f,
            dy = (G.yh - v - SS[q][1]) / G.f,
            dx = R[0] * cx + R[1],
            dz = R[2] * cx + R[3];
          let t = 1e9,
            id = 0,
            a;
          if (dy < 0) {
            t = -1 / dy;
            id = 1;
          } else if (dy > 0) {
            t = (H - 1) / dy;
            id = 2;
          }
          if (dx < 0) {
            a = xl / dx;
            if (a < t) {
              t = a;
              id = 3;
            }
          } else if (!two && dx > 0) {
            a = xr / dx;
            if (a < t) {
              t = a;
              id = 4;
            }
          }
          if (dz < 0) {
            a = zb / dz;
            if (a < t) {
              t = a;
              id = 5;
            }
          }
          const x = dx * t,
            y = dy * t,
            z = dz * t;
          if (id === 1) {
            samp(low, (x - xl) / (x2 - xl), (z - zn) / (zb - zn));
            const f = (two ? wrap(tile, (z * hc) / tw, (x * hc) / th) : wrap(tile, (x * hc) / tw, (z * hc) / th)) / 128;
            let e = Math.min(x - xl, z - zb);
            if (!two) e = Math.min(e, xr - x);
            e *= hc;
            const ao = 1 - 0.34 * Math.exp(-e / 0.28) - 0.12 * Math.exp(-e / 1.4),
              lu = (o[0] * 0.3 + o[1] * 0.59 + o[2] * 0.11) / lm;
            r += o[0] * f * ao;
            g += o[1] * f * ao;
            b += o[2] * f * ao;
            fl++;
            sh += Math.pow(lu, 0.38) * (1 - 0.3 * Math.exp(-e / 0.5));
          } else {
            if (id === 2) samp(T.ceil, (x - xl) / (x2 - xl), (z - zc) / (zb - zc));
            else if (id === 3) {
              let q = (z - zl) / (zb - zl);
              if (two && q < 0.004) {
                q = (-q / 0.2) % 2;
                q = 0.8 + 0.195 * (q > 1 ? 2 - q : q);
              }
              samp(T.left, q, (H - 1 - y) / H);
            } else if (id === 4) samp(T.right, (z - zb) / (zr - zb), (H - 1 - y) / H);
            else samp(T.back, (x - xl) / (x2 - xl), (H - 1 - y) / H);
            r += o[0];
            g += o[1];
            b += o[2];
          }
        }
        const i = (v * w + u) * 4;
        bd[i] = r / ns;
        bd[i + 1] = g / ns;
        bd[i + 2] = b / ns;
        bd[i + 3] = 255;
        const m = 255 * (1 - fl / ns);
        md[i] = md[i + 1] = md[i + 2] = m;
        md[i + 3] = 255;
        const s = fl ? (sh / fl / 1.25) * 255 : 204;
        sd[i] = sd[i + 1] = sd[i + 2] = s;
        sd[i + 3] = 255;
      }
    }
    bg.putImageData(bi, 0, 0);
    mg.putImageData(mi, 0, 0);
    sg.putImageData(si, 0, 0);
    /* ---- furniture at true size. x is feet from the room's centre line, z is feet out from the far wall ---- */
    const xc = (xl + xr) / 2,
      P = (x, z, y) => {
        const X = xc + x / hc,
          Z = zb + z / hc,
          cx = R[0] * X + R[2] * Z,
          cz = R[1] * X + R[3] * Z;
        return [G.cx + (G.f * cx) / cz, G.yh - (G.f * (y === undefined ? -1 : y)) / cz, cz];
      };
    const it = [],
      add = (k, x, z, g, foot, o) => it.push(Object.assign({ k, x, z, g: g || 1, foot }, o || {})),
      plant = (x, z) => add("plant", x, z, 0.95, [[0, -0.5, 1.5, 1.3]], { room: "hallway" });
    let spot;
    if (type === "living") {
      const g = Math.min(1, (W - 0.4) / 9.2),
        fw = Math.max(0, (L - 15) * 0.3),
        tz = Math.min(9.3 + fw, L * 0.62),
        tab = L >= 8.5 && W >= 8;
      add("art", 0, 0.02, g, null, { up: Math.max(0, (H * hc - 8.5) * 0.4) });
      add("sofa", 0, 2.95 * g + fw, g, [[0, -1.35, 8.6, 2.9]]);
      if (W / 2 - 4.5 * g > 1.9) {
        const q = Math.min(W / 2 - 1.1, 4.5 * g + 1.25 + Math.max(0, W - 14) * 0.2);
        plant(-q, 1.15);
        plant(q, 1.15);
      }
      if (tab) add("table", 0, tz, Math.min(1, g * 1.02), [[0, -1.1, 4.2, 2.2]]);
      if (W >= 11.4 && L >= 12.5) {
        const x = Math.min(4.5 * (1 + Math.max(0, W - 13) * 0.02), W / 2 - 1.75),
          z = Math.min(11 + fw, L - 1.6);
        add("chairL", -x, z, 1, [[0.35, -1.3, 2.7, 2.8]]);
        add("chairR", x, z, 1, [[-0.35, -1.3, 2.7, 2.8]]);
      }
      spot = (r) => ({ x: 0, z: tab ? tz - 0.9 : L * 0.55, rot: r.l <= W - 0.6 || r.l / r.w >= 2.6 ? 90 : 0 });
    }
    if (type === "dining") {
      const g = Math.min(1, (W - 1.2) / 7.6, (L - 2) / 10.4),
        c = L / 2;
      add("set", 0, c + 4.3 * g, g, [
        [0, -4.4, 3.6, 6.6],
        [-2.4, -4.3, 1.5, 6],
        [2.4, -4.3, 1.5, 6],
        [0, -0.6, 1.6, 1.6],
      ]);
      add("lamp", 0, c, g, null, { ceil: 1 });
      if (W >= 13 && L >= 13) add("buffet", -W / 2 + 1.55, Math.min(13.7, c + 4), 1, [[-0.6, -3.6, 1.7, 7.6]]);
      if (W >= 12) {
        plant(-W / 2 + 1.8, 1.2);
        plant(W / 2 - 3.5, 1.2);
      }
      spot = (r) => ({ x: 0, z: c, rot: 0 });
    }
    if (type === "bedroom") {
      const off = Math.max(4.7, Math.min(W * 0.36, 7.6)),
        x = W / 2 - off,
        g = Math.min(1, (W - 0.4) / 9.4, (L - 1.2) / 8.6);
      add("bed", x, 0, g, [
        [0, 3.3, 5.4, 6.6],
        [-0.1, 7.3, 4.2, 1.3],
        [3.6, 0.9, 1.8, 1.6],
      ]);
      if (W >= 15 && L >= 11.5)
        add("chairs", -W / 2 + 1.95, Math.min(8.2, L * 0.6), 1, [
          [-0.1, -1, 2.6, 2.5],
          [0.4, -3.6, 1.7, 1.7],
          [0.9, -5.6, 2.4, 2.2],
        ]);
      if (W >= 13 && L >= 12) plant(-W / 2 + 1.2, Math.min(11.2, L - 1.6));
      if (W >= 11 && L >= 10) add("lamp", -W * 0.08, Math.min(7.8, L * 0.55), Math.min(1, W / 14), null, { ceil: 1 });
      spot = (r) =>
        r.l / r.w >= 2.6
          ? { x: x - 0.5, z: Math.min(9.6 * g, L - 1.6), rot: 90 }
          : r.l <= 6
            ? { x: Math.max(-W / 2 + r.l / 2 + 0.5, x - 5.2), z: Math.min(8.6, L - r.w / 2 - 0.8), rot: 90 }
            : { x: Math.max(-W / 2 + r.l / 2 + 0.2, Math.min(x, W / 2 - r.l / 2 - 0.2)), z: Math.min(9.6 * g, L - 0.5) - r.w / 2, rot: 90 };
    }
    if (type === "hallway") {
      add("plant", 0, 0.95, Math.min(1, (W - 0.9) / 2.4), [[0, -0.4, 1.4, 1.2]]);
      add("console", W / 2 - 0.07, L - 0.28, Math.min(1, W / 3.3), [[-0.5, -1.6, 0.9, 3.4]]);
      spot = (r) => ({ x: W < 5 ? -0.12 : 0, z: Math.max(L - 1.3 - r.l / 2, 1.6 + r.l / 2), rot: 0 });
    }
    it.forEach((q) => {
      q.p = P(q.x, q.z, q.ceil ? H - 1 : undefined);
    });
    it.sort((a, b) => b.p[2] - a.p[2]);
    /* soft shadows where things stand */
    const shade = (div, al, gr) => {
      const c = document.createElement("canvas");
      c.width = Math.ceil(w / div);
      c.height = Math.ceil(h / div);
      const g = c.getContext("2d");
      g.scale(1 / div, 1 / div);
      g.fillStyle = "rgba(0,0,0," + al + ")";
      it.forEach((q) =>
        (q.foot || []).forEach((f) => {
          const a = (f[2] * q.g) / 2 + gr,
            b = (f[3] * q.g) / 2 + gr,
            X = q.x + f[0] * q.g,
            Z = Math.max(b, q.z + f[1] * q.g);
          g.beginPath();
          [
            [-a, -b],
            [a, -b],
            [a, b],
            [-a, b],
          ].forEach((e, i) => {
            const s = P(X + e[0], Math.min(L + 1.2, Z + e[1]));
            i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]);
          });
          g.fill();
        }),
      );
      return c;
    };
    const shl = mk(),
      shg = shl.getContext("2d");
    shg.imageSmoothingQuality = "high";
    [
      [26, 0.3, 0.25],
      [9, 0.34, 0],
    ].forEach((s) => shg.drawImage(shade(...s), 0, 0, w, h));
    {
      const m = mk(),
        g = m.getContext("2d"),
        d = g.createImageData(w, h);
      for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = 255 - md[i];
      g.putImageData(d, 0, 0);
      shg.globalCompositeOperation = "destination-in";
      shg.drawImage(m, 0, 0);
    }
    bg.drawImage(shl, 0, 0);
    sg.globalAlpha = 0.85;
    sg.drawImage(shl, 0, 0);
    sg.globalAlpha = 1;
    bg.imageSmoothingQuality = mg.imageSmoothingQuality = "high";
    for (const q of it) {
      const rm = CROOM[q.room || CUS[type].d],
        s = rm.spr[q.k],
        im = await loadImg(s.src),
        z = (s.d / q.p[2]) * (rm.h.U / hc) * (G.f / rm.h.f) * q.g,
        X = q.p[0] - (s.a[0] - s.x) * z,
        Y = q.p[1] - (s.a[1] - s.y) * z - ((q.up || 0) * G.f) / hc / q.p[2];
      if (q.ceil && type === "bedroom") {
        bg.strokeStyle = "#7a5a38";
        bg.lineWidth = Math.max(1.5, 3 * z);
        bg.beginPath();
        bg.moveTo(X + s.w * z * 0.475, q.p[1]);
        bg.lineTo(X + s.w * z * 0.475, Y + s.h * z * 0.42);
        bg.stroke();
      }
      bg.drawImage(im, X, Y, s.w * z, s.h * z);
      const c = document.createElement("canvas"),
        cw = Math.max(1, Math.ceil(s.w * z)),
        ch = Math.max(1, Math.ceil(s.h * z));
      c.width = cw;
      c.height = ch;
      const g = c.getContext("2d");
      g.drawImage(im, 0, 0, s.w * z, s.h * z);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, cw, ch);
      mg.drawImage(c, X, Y);
    }
    if (D.frame) {
      const f = await loadImg(D.frame);
      bg.drawImage(f, 0, 0);
      mg.fillStyle = "#fff";
      mg.fillRect(0, 0, 376, h);
      mg.fillRect(1230, 0, w - 1230, h);
    }
    const u = hc * FT,
      c3 = [0, 1, -G.yh],
      m0 = [R[0] * u, 0, (-R[0] * G.cx + R[1] * G.f) * u],
      m1 = [R[2] * u, 0, (-R[2] * G.cx + R[3] * G.f) * u],
      zF = zb * u;
    const rs = {
      B,
      M,
      S,
      type,
      W,
      L,
      meta: {
        w,
        h,
        u,
        M: [...m0.map((e, i) => e - xc * u * c3[i]), ...m1, ...c3],
        floor: { x0: (-W * FT) / 2, x1: (W * FT) / 2, z0: zF, z1: zF + L * FT },
        ft: [W, L],
      },
      dim: { W: W * FT, L: L * FT, zF },
      spot: (r) => {
        const s = spot(r);
        return { x: s.x * FT, z: zF + s.z * FT, rot: (s.rot * Math.PI) / 180 };
      },
    };
    rs.floor = rs.meta.floor;
    return rs;
  }

  /* rug size being shown: its own size, or one the customer typed */
  const RZ = (r) => (V.rz ? Object.assign({}, r, { w: V.rz.w, l: V.rz.l }) : r);

  /* ---------- which photo of the rug is on show, in the showroom and in the rooms alike ----------
     group: cover | patch (close-ups, borders) | angle (angles, room photos); n: which photo of that group
     fit: auto = laid out for the rug's real size, full = the whole photo, uncropped */
  const VW = { i: -1, group: "cover", n: 0, fit: "auto" };
  const BROKEN = new Set();
  const GROUPS = [
    ["cover", "Main", (p) => p.isCover],
    ["patch", "Close‑Up", (p) => isPatch(p.tag)],
    ["angle", "Angles", (p) => !p.isCover && (p.tag === "angle" || p.tag === "room")],
  ];
  const groupOf = (r, k) => r.photos.filter((p) => !BROKEN.has(p.url) && GROUPS.find((g) => g[0] === k)[2](p));
  const viewing = (i) => VW.i === i && !!RUGS[i].photos.length && (VW.group !== "cover" || (VW.fit === "full" && !RUGS[i].tiled));
  function startView(i) {
    if (VW.i !== i) Object.assign(VW, { i, group: "cover", n: 0, fit: "auto" });
  }
  /* the last few photos stay in memory, older ones are let go */
  const PICS = new Map();
  function photoImg(src) {
    let p = PICS.get(src);
    if (!p) {
      p = new Promise((ok, no) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = no;
        im.src = src;
      });
    }
    PICS.delete(src);
    PICS.set(src, p);
    if (PICS.size > 5) PICS.delete(PICS.keys().next().value);
    return p;
  }
  /* the chosen photo in the shape of the rug. Nothing (null) means: use the main picture */
  async function viewCanvas(r) {
    const L = groupOf(r, VW.group),
      p = L[VW.n % (L.length || 1)],
      full = VW.fit === "full";
    if (p)
      try {
        const im = await photoImg(p.url);
        return surface(
          im,
          { widthFt: r.w, lengthFt: r.l },
          full ? "full" : isPatch(p.tag) ? "tile" : "fill",
          p.spanFt || partSpan(im.naturalWidth, im.naturalHeight),
          LOW ? 1000 : 1500,
        );
      } catch (e) {
        PICS.delete(p.url);
        BROKEN.add(p.url);
        toast("That photo isn’t available right now, so we’re showing the main photo.");
      }
    Object.assign(VW, { group: "cover", n: 0, fit: "auto" });
    drawViews();
    return null;
  }
  function drawViews() {
    const r = RUGS[VW.i];
    $$("[data-views]").forEach((b) => {
      b.hidden = !r || !r.photos.length;
      if (b.hidden) return;
      b.innerHTML =
        "<div>" +
        GROUPS.map(([k, name]) => {
          const n = groupOf(r, k).length,
            on = VW.group === k;
          if (!n) return "";
          return (
            '<button data-vg="' +
            k +
            '" aria-pressed="' +
            on +
            '">' +
            name +
            (n > 1 ? " <small>" + (on ? (VW.n % n) + 1 + "/" : "") + n + "</small>" : "") +
            "</button>"
          );
        }).join("") +
        (VW.group === "cover" && r.tiled ? "</div><div hidden>" : "</div><div>") +
        '<button data-vf="auto" aria-pressed="' +
        (VW.fit === "auto") +
        '">Fit to Size</button><button data-vf="full" aria-pressed="' +
        (VW.fit === "full") +
        '">Full Photo</button></div>';
    });
  }
  /* puts the chosen photo on the rug, wherever it is being looked at */
  let wallURL = null,
    wallEl = null,
    viewNo = 0;
  async function applyView() {
    const no = ++viewNo,
      i = VW.i;
    drawViews();
    if (!$("#viz").hidden && V.i === i) {
      if (V.comp && V.mode !== "photo") V.comp.rug(i);
      if (V.photo) phPicture();
    }
    if ($("#sr").hidden || !SR.placed) return;
    const p = SR.placed[SR.focK],
      el = p && p.r.i === i && p.el && $(".rt", p.el),
      c = el && viewing(i) ? await viewCanvas(RUGS[i]) : null,
      b = c && (await new Promise((ok) => c.toBlob(ok, "image/webp", 0.92)));
    if (no !== viewNo) return;
    if (wallEl) wallEl.style.backgroundImage = "";
    if (wallURL) URL.revokeObjectURL(wallURL);
    wallURL = b ? URL.createObjectURL(b) : null;
    wallEl = b ? el : null;
    if (b) el.style.backgroundImage = 'url("' + wallURL + '")';
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vg],[data-vf]");
    if (!b) return;
    if (b.dataset.vf) VW.fit = b.dataset.vf;
    else {
      const k = b.dataset.vg;
      VW.n = VW.group === k ? VW.n + 1 : 0;
      VW.group = k;
    }
    applyView();
  });

  /* ---------- visualizer state ---------- */
  const V = {
    i: pickRug(["ivory-heriz"]),
    room: "living",
    comp: null,
    pt: null,
    mode: "demo",
    cst: { L: 16, W: 13, fl: 0 },
    ph: { x: 0, y: 0, tilt: 64, size: 70, rot: 0 },
  };
  function vRooms() {
    return [["living"], ["bedroom"], ["dining"], ["hallway"], ["custom"], ["photo"]];
  }
  function vTabs() {
    $("#vtabs").innerHTML =
      Object.keys(ROOMDEF)
        .map(
          (k) =>
            '<button data-room="' +
            k +
            '"><img alt="" src="' +
            ROOMIMG[k].b +
            '"><span>' +
            ROOMDEF[k].n +
            "<small>" +
            roomFt(k) +
            "</small></span></button>",
        )
        .join("") +
      '<button data-room="custom"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21V8l9-5 9 5v13"/><path d="M8 21v-6h8v6M3 13h18"/></svg></i>Custom Room</button><button data-room="photo"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l2-3h4l2 3"/></svg></i>Your Photo</button>';
  }
  function vList() {
    const q = ($("#vq").value || "").toLowerCase();
    $("#vlist").innerHTML = RUGS.filter((r) => (r.n + " " + r.c + " " + r.m).toLowerCase().includes(q))
      .map(
        (r) =>
          '<button class="vli' +
          (r.i === V.i ? " on" : "") +
          '" data-pick="' +
          r.i +
          '">' +
          rimg(r, "vth") +
          "<div><b>" +
          r.n +
          "</b><span>" +
          szs(r) +
          " · " +
          cn(r.c) +
          "</span></div></button>",
      )
      .join("");
  }
  async function openViz(i, room) {
    if (!RUGS.length) return toast("We’re updating our collection. Please check back soon.");
    if (i >= 0) V.i = i;
    const r = RUGS[V.i];
    if (!room)
      room = V.mode === "demo" ? (r.l / r.w >= 2.8 ? "hallway" : V.room === "hallway" && !hallFits(RZ(r)) ? "living" : V.room) : V.mode;
    $("#viz").hidden = false;
    document.body.style.overflow = "hidden";
    V.sy = V.sy ?? scrollY;
    document.body.classList.add("ovl");
    vTabs();
    vList();
    if (!V.comp) {
      try {
        V.comp = new Comp($("#vc"));
        V.comp.size = RZ;
      } catch (e) {
        toast("Your browser doesn’t support the 3D room view. Please try the latest version of Chrome, Edge, or Safari.");
      }
    }
    await vRoom(room);
    vRug(V.i, true);
    setTimeout(() => ($("#vhint").style.opacity = 0), 3500);
  }
  function closeViz() {
    $("#viz").hidden = true;
    if ($("#sr").hidden) {
      document.body.classList.remove("ovl");
      scrollTo(0, V.sy || 0);
    }
    V.sy = undefined;
    if ($("#sr").hidden) document.body.style.overflow = "";
    V.ptRun = false;
  }
  $("#vsimg").src = IMG.gallery;
  $("#fxup").onclick = () => scrollTo({ top: 0, behavior: "smooth" });
  $("#vx").onclick = closeViz;
  $("#vhome").onclick = () => {
    closeViz();
    if (!$("#sr").hidden) closeShowroom();
    const q = $("#qv");
    if (q) q.remove();
    route("home");
    scrollTo(0, 0);
  };
  $("#vq").oninput = vList;
  $("#vlist").onclick = (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) vRug(+b.dataset.pick);
  };
  $("#vtabs").onclick = (e) => {
    const b = e.target.closest("[data-room]");
    if (b) {
      e.stopPropagation();
      vRoom(b.dataset.room);
    }
  };
  function vInfo() {
    if (!$("#vsize").hidden) setTimeout(sizeUI, 0);
    const r = RUGS[V.i];
    $("#vrn").textContent = r.n;
    $("#vrs").textContent = szs(r) + " · " + cn(r.c);
  }
  async function vRoom(k) {
    V.ptRun = false;
    ["#vsize", "#vc", "#vpt", "#vplan", "#vphoto", "#vcustom", "#vdrop", "#vbadge", "#vsl"].forEach((s) => ($(s).hidden = true));
    $("#vtools").hidden = false;
    $("#tplan").hidden = $("#tedit").hidden = true;
    $("#tplan").classList.remove("on");
    $$("#vtabs button").forEach((b) => b.classList.toggle("on", b.dataset.room === k));
    if (ROOMDEF[k]) {
      V.mode = "demo";
      V.room = k;
      if (k === "hallway" && !hallFits(RZ(RUGS[V.i]))) {
        V.i = pickRug(["hall-runner-kazak"], hallFits);
        if (!hallFits(RUGS[V.i])) return vRoom("living");
        V.rz = null;
        vInfo();
        vList();
        if (V.comp) V.comp.rug(V.i);
        setTimeout(() => toast("Showing " + RUGS[V.i].n + ", " + szs(RUGS[V.i]) + ". Wider rugs won’t fit in a 3.5 ft hallway."), 60);
      }
      $("#vc").hidden = false;
      if (V.comp) {
        await V.comp.room(k);
        Object.assign(V.comp.st, rugSpot(k, RZ(RUGS[V.i])));
        vPlace();
      }
    } else if (k === "custom") {
      V.mode = "custom";
      if (V.cus && V.comp) {
        $("#vc").hidden = false;
        $("#tplan").hidden = $("#tedit").hidden = false;
        V.ptScene = V.cus;
        V.comp.custom(V.cus);
        V.pst = V.comp.st;
        Object.assign(V.comp.st, V.cus.spot(RZ(RUGS[V.i])));
        vPlace();
      } else cusStep(1);
    } else {
      V.mode = "photo";
      if (V.photo) {
        $("#vphoto").hidden = false;
        $("#vsl").hidden = false;
        phApply();
      } else {
        $("#vdrop").hidden = false;
        $("#vtools").hidden = true;
      }
    }
    vFit();
  }
  function vRug(i, keepPos) {
    V.i = i;
    startView(i);
    vInfo();
    vList();
    const r = RUGS[i];
    if (V.mode === "demo" && V.room === "hallway" && !hallFits(RZ(r))) {
      toast(szs(r) + " is too wide for the 3.5 ft hallway, so we’re showing it in the living room.");
      vRoom("living").then(() => vRug(i, true));
      return;
    }
    if (V.comp && V.comp.meta && V.mode === "demo" && !keepPos) Object.assign(V.comp.st, rugSpot(V.room, RZ(r)));
    if (V.comp && V.mode === "demo") {
      V.comp.rug(i);
      vPlace();
    }
    if (V.mode === "custom" && V.cus && V.comp) {
      V.comp.rug(i);
      if (!keepPos) Object.assign(V.comp.st, V.cus.spot(RZ(r)));
      vPlace();
    }
    if (V.photo) {
      phPicture();
      phApply();
    }
    drawViews();
    animFade();
    vFit();
  }
  function vPlace() {
    const c = V.comp;
    if (!c || !c.meta) return;
    clampRug(c.st, RZ(RUGS[V.i]), c.meta.floor);
    c.draw();
    if (V.mode === "custom") {
      V.pst = c.st;
      if (!$("#vplan").hidden) drawPlan();
      vFit();
    }
  }
  function animFade() {
    if (!V.comp) return;
    const t0 = performance.now(),
      st = V.comp.st;
    (function f() {
      const k = Math.min(1, (performance.now() - t0) / 500);
      st.fade = 1 - Math.pow(1 - k, 3);
      V.comp.draw();
      if (k < 1) requestAnimationFrame(f);
    })();
  }
  function ftxt(m) {
    return (m / FT).toFixed(1) + " ft";
  }
  function vFit() {
    const r = RZ(RUGS[V.i]),
      el = $("#vfit"),
      room =
        V.mode === "demo" && V.comp && V.comp.meta ? roomFt(V.room) : V.mode === "custom" && V.cus ? V.cus.W + " × " + V.cus.L + " ft" : "";
    if (V.mode === "custom" && !V.cus) {
      el.hidden = true;
      return;
    }
    el.innerHTML = (room ? "<span>Room <b>" + room + "</b></span>" : "") + "<span>Rug <b>" + szs(r) + "</b></span>";
    el.hidden = false;
  }
  /* drag on demo canvas */
  (function () {
    const cv = $("#vc");
    let d = null;
    const pt = (e) => {
      const b = cv.getBoundingClientRect();
      return floorHit(V.comp.cam, cv.width / cv.height, ((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    };
    cv.onpointerdown = (e) => {
      if (!V.comp) return;
      const p = pt(e);
      if (!p) return;
      cv.setPointerCapture(e.pointerId);
      const st = V.comp.st;
      d = { o: [st.x - p[0], st.z - p[1]] };
      const r = RZ(RUGS[V.i]),
        dx = p[0] - st.x,
        dz = p[1] - st.z,
        c = Math.cos(st.rot),
        s = Math.sin(st.rot),
        qx = c * dx + s * dz,
        qz = -s * dx + c * dz;
      if (Math.abs(qx) > (r.w * FT) / 2 || Math.abs(qz) > (r.l * FT) / 2) d.o = [0, 0];
      st.hl = 1;
      cv.classList.add("drag");
      $("#vhint").style.opacity = 0;
      onmv(e);
    };
    const onmv = (e) => {
      if (!d) return;
      const p = pt(e);
      if (!p) return;
      const st = V.comp.st;
      st.x = p[0] + d.o[0];
      st.z = p[1] + d.o[1];
      vPlace();
    };
    cv.onpointermove = onmv;
    cv.onpointerup = () => {
      if (!d) return;
      d = null;
      V.comp.st.hl = 0;
      cv.classList.remove("drag");
      vPlace();
    };
    cv.addEventListener(
      "wheel",
      (e) => {
        if (!V.comp) return;
        e.preventDefault();
        V.comp.st.rot += e.deltaY * 0.0025;
        vPlace();
      },
      { passive: false },
    );
  })();
  function turn() {
    if ((V.mode === "demo" || (V.mode === "custom" && V.cus)) && V.comp) {
      const st = V.comp.st,
        a = st.rot,
        b = Math.round((a + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2),
        t0 = performance.now();
      (function f() {
        const k = Math.min(1, (performance.now() - t0) / 450),
          e = 1 - Math.pow(1 - k, 3);
        st.rot = a + (b - a) * e;
        vPlace();
        if (k < 1) requestAnimationFrame(f);
      })();
    }
    if (V.mode === "photo") {
      V.ph.rot = V.ph.rot >= 90 ? 0 : V.ph.rot + 90;
      $("#prot").value = V.ph.rot > 90 ? 90 : V.ph.rot;
      phApply();
    }
  }
  $("#trot").onclick = turn;
  $("#tcen").onclick = () => {
    if (V.mode === "demo" && V.comp) {
      Object.assign(V.comp.st, rugSpot(V.room, RZ(RUGS[V.i])));
      vPlace();
    }
    if (V.mode === "custom" && V.cus) {
      Object.assign(V.comp.st, V.cus.spot(RZ(RUGS[V.i])));
      vPlace();
    }
    if (V.mode === "photo") {
      Object.assign(V.ph, { x: 0, y: 0 });
      phApply();
    }
  };
  $("#tsnap").onclick = () => {
    const c = V.mode === "photo" ? null : $("#vc");
    if (!c) {
      toast("To save your preview, take a screenshot.");
      return;
    }
    const a = document.createElement("a");
    a.download = "rug-in-room.png";
    a.href = c.toDataURL("image/png");
    a.click();
  };

  /* ---------- custom room: 1 room type, 2 length and width, 3 the room ---------- */
  function cusStep(n) {
    const c = $("#vcustom");
    c.hidden = false;
    $("#vtools").hidden = true;
    $("#vsize").hidden = true;
    $("#vplan").hidden = true;
    $("#tplan").classList.remove("on");
    $("#vfit").hidden = true;
    if (n === 1) {
      c.innerHTML =
        '<div class="vcard2 cpick"><div class="eyebrow">Step 1 of 2</div><h3>Choose Your Room Type</h3><div class="cgrid">' +
        Object.keys(CUS)
          .map((k) => '<button data-ct="' + k + '"><img alt="" src="' + CTHUMB[k] + '"><span>' + CUS[k].n + "</span></button>")
          .join("") +
        "</div></div>";
      return;
    }
    const t = V.ctype,
      C = CUS[t],
      o = V.cus && V.cus.type === t ? V.cus : C;
    c.innerHTML =
      '<div class="vcard2 csize"><img class="chead" alt="" src="' +
      CTHUMB[t] +
      '"><div class="eyebrow">Step 2 of 2</div><h3>Your ' +
      C.n +
      '</h3><p>Enter the dimensions in feet, and we’ll create your room to scale with life‑size furniture.</p><div class="vdim"><label>Length (ft)<input id="cl" type="number" inputmode="decimal" step="0.5" min="' +
      C.lim[0] +
      '" max="' +
      C.lim[1] +
      '" value="' +
      o.L +
      '"></label><span>×</span><label>Width (ft)<input id="cw" type="number" inputmode="decimal" step="0.5" min="' +
      C.lim[2] +
      '" max="' +
      C.lim[3] +
      '" value="' +
      o.W +
      '"></label></div><div class="cerr" id="cerr"></div><button class="btn pri" id="cgo" style="width:100%;justify-content:center">Create My Room</button><button class="cback" id="cback">← Choose a Different Room</button></div>';
  }
  $("#vcustom").onclick = (e) => {
    const b = e.target.closest("[data-ct]");
    if (b) {
      V.ctype = b.dataset.ct;
      cusStep(2);
      return;
    }
    if (e.target.closest("#cback")) cusStep(1);
    else if (e.target.closest("#cgo")) buildCustom();
  };
  $("#vcustom").onkeydown = (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") buildCustom();
  };
  $("#tedit").onclick = () => {
    V.ctype = V.cus.type;
    cusStep(2);
  };
  async function buildCustom() {
    const C = CUS[V.ctype],
      L = +$("#cl").value,
      W = +$("#cw").value,
      m = C.lim,
      er = $("#cerr");
    if (!(L >= m[0] && L <= m[1])) {
      er.textContent = "Please enter a length from " + m[0] + " to " + m[1] + " ft.";
      return;
    }
    if (!(W >= m[2] && W <= m[3])) {
      er.textContent = "Please enter a width from " + m[2] + " to " + m[3] + " ft.";
      return;
    }
    if (!V.comp) {
      toast("Your browser doesn’t support the 3D room view. Please try the latest version of Chrome, Edge, or Safari.");
      return;
    }
    const b = $("#cgo");
    b.disabled = true;
    b.textContent = "Creating your room…";
    await new Promise((r) => setTimeout(r, 40));
    try {
      const o = await cusBuild(V.ctype, W, L);
      V.cus = o;
      if (V.mode !== "custom" || $("#viz").hidden) return;
      if (V.ctype === "hallway" && RZ(RUGS[V.i]).w > W - 0.2) {
        const pick = RUGS.filter((r) => r.w <= W - 0.2 && r.l <= L - 0.5).sort((p, q) => q.w * q.l - p.w * p.l)[0];
        if (pick) {
          V.rz = null;
          V.i = pick.i;
          vInfo();
          vList();
          toast("Showing a " + szs(pick) + " rug, which fits your " + W + " ft wide hallway.");
        }
      }
      await vRoom("custom");
      V.comp.rug(V.i);
      vPlace();
      animFade();
    } catch (x) {
      console.error(x);
      b.disabled = false;
      b.textContent = "Create My Room";
      er.textContent = "We couldn’t create your room. Please try again.";
    }
  }
  /* any rug at any length and width */
  $("#tsize").onclick = () => {
    const p = $("#vsize");
    p.hidden = !p.hidden;
    if (!p.hidden) sizeUI();
  };
  function sizeUI() {
    const r = RZ(RUGS[V.i]);
    $("#rw").value = r.w;
    $("#rl").value = r.l;
    $$("#rq button").forEach((b) => b.classList.toggle("on", b.dataset.q === r.w + "x" + r.l));
  }
  function setSize(w, l) {
    w = cl(w || 0, 1.5, 30);
    l = cl(l || 0, 2, 40);
    const o = RUGS[V.i];
    V.rz = w === o.w && l === o.l ? null : { w, l };
    if (V.mode === "photo") {
      if (viewing(V.i)) phPicture();
      phApply();
      sizeUI();
      return;
    }
    if (V.mode === "demo" && V.room === "hallway" && w > HALLW) {
      V.rz = null;
      toast("This hallway is 3.5 ft wide, so it fits rugs up to " + HALLW + " ft wide.");
      sizeUI();
      return;
    }
    Object.assign(V.comp.st, V.mode === "custom" ? V.cus.spot(RZ(o)) : rugSpot(V.room, RZ(o)));
    /* close-ups are repeated more or less often on another size */
    if (viewing(V.i)) V.comp.rug(V.i);
    vPlace();
    vFit();
    sizeUI();
  }
  $("#rw").onchange = $("#rl").onchange = () => setSize(+$("#rw").value, +$("#rl").value);
  $("#rq").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.q === "own") {
      const o = RUGS[V.i];
      setSize(o.w, o.l);
    } else setSize(...b.dataset.q.split("x").map(Number));
  };
  $("#tplan").onclick = () => {
    const on = $("#vplan").hidden;
    $("#vplan").hidden = !on;
    $("#tplan").classList.toggle("on", on);
    if (on) drawPlan();
  };
  function drawPlan() {
    const c = $("#vplan"),
      b = c.getBoundingClientRect(),
      dpr = devicePixelRatio || 1;
    c.width = b.width * dpr;
    c.height = b.height * dpr;
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    const D = V.ptScene.dim,
      r = RZ(RUGS[V.i]),
      st = V.pst,
      small = b.width < 600,
      pad = small ? 50 : 92,
      /* the buttons stand on the left */
      left = $("#vtools").offsetLeft + $("#vtools").offsetWidth,
      s = Math.min((b.width - left - pad * (small ? 1.3 : 2)) / D.W, (b.height - pad * (small ? 3.4 : 2)) / D.L),
      ox = left + (b.width - left) / 2 + (small ? 10 : 0),
      oz = b.height / 2 + (small ? 34 : 0),
      zc = D.zF + D.L / 2;
    const X = (x) => ox + x * s,
      Z = (z) => oz + (z - zc) * s;
    g.fillStyle = "#f7f3ec";
    g.fillRect(0, 0, b.width, b.height);
    g.fillStyle = "#e8dccb";
    g.fillRect(X(-D.W / 2), Z(D.zF), D.W * s, D.L * s);
    g.strokeStyle = "#49352B";
    g.lineWidth = 6;
    g.strokeRect(X(-D.W / 2) - 3, Z(D.zF) - 3, D.W * s + 6, D.L * s + 6);
    g.save();
    g.translate(X(st.x), Z(st.z));
    g.rotate(-st.rot);
    const w = r.w * FT * s,
      l = r.l * FT * s;
    g.shadowColor = "rgba(0,0,0,.25)";
    g.shadowBlur = 12;
    g.drawImage(bigCache[V.i] || TIM[V.i] || rugBig(V.i), -w / 2, (-l / 2) * (1 + 2 * FRG), w, l * (1 + 2 * FRG));
    g.restore();
    g.font = "500 14px Jost,sans-serif";
    g.fillStyle = "#49352B";
    g.textAlign = "center";
    g.fillText(V.cus.W + " ft", ox, Z(D.zF) - 18);
    g.save();
    g.translate(X(-D.W / 2) - 22, oz);
    g.rotate(-Math.PI / 2);
    g.fillText(V.cus.L + " ft", 0, 0);
    g.restore();
    const { hx, hz } = clampRug({ ...st }, r, V.ptScene.floor);
    g.strokeStyle = "#762F32";
    g.fillStyle = "#762F32";
    g.lineWidth = 1.5;
    g.setLineDash([5, 4]);
    const arrow = (x1, y1, x2, y2, t) => {
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      g.save();
      g.setLineDash([]);
      g.fillStyle = "#fbf9f5";
      const mx = (x1 + x2) / 2,
        my = (y1 + y2) / 2,
        tw = g.measureText(t).width + 12;
      g.fillRect(mx - tw / 2, my - 10, tw, 20);
      g.fillStyle = "#762F32";
      g.fillText(t, mx, my + 5);
      g.restore();
    };
    arrow(X(-D.W / 2), Z(st.z), X(st.x - hx), Z(st.z), ftxt(st.x - hx + D.W / 2));
    arrow(X(st.x + hx), Z(st.z), X(D.W / 2), Z(st.z), ftxt(D.W / 2 - st.x - hx));
    arrow(X(st.x), Z(D.zF), X(st.x), Z(st.z - hz), ftxt(st.z - hz - D.zF));
    arrow(X(st.x), Z(st.z + hz), X(st.x), Z(D.zF + D.L), ftxt(D.zF + D.L - st.z - hz));
    g.setLineDash([]);
    g.textAlign = "left";
    g.fillStyle = "#7D6657";
    g.fillText("Top view", 18, 28);
  }

  /* ---------- your photo ---------- */
  $("#vfile").onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const u = URL.createObjectURL(f);
    V.photo = u;
    $("#vpimg").src = u;
    phPicture();
    vRoom("photo");
  };
  ["ptilt", "psize", "prot"].forEach(
    (id) =>
      ($("#" + id).oninput = (e) => {
        V.ph[{ ptilt: "tilt", psize: "size", prot: "rot" }[id]] = +e.target.value;
        phApply();
      }),
  );
  /* the rug picture in "Your photo" */
  function phPicture() {
    const i = V.i;
    if (!viewing(i)) {
      $("#vprugi").src = thumbURL(i);
      return;
    }
    viewCanvas(RZ(RUGS[i])).then((c) => {
      if (V.i === i) $("#vprugi").src = c ? c.toDataURL("image/webp", 0.9) : thumbURL(i);
    });
  }
  function phApply() {
    const r = RUGS[V.i],
      p = V.ph,
      el = $("#vprug"),
      w = p.size * 4.2,
      h = V.rz ? (w * V.rz.l) / V.rz.w : (w * r.th) / r.tw;
    el.style.width = w + "px";
    el.style.height = h + "px";
    el.style.transform = "translate(-50%,-50%) translate(" + p.x + "px," + p.y + "px) rotateX(" + p.tilt + "deg) rotateZ(" + p.rot + "deg)";
    vFit();
  }
  (function () {
    const el = $("#vprug");
    let d = null;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      d = { x: e.clientX - V.ph.x, y: e.clientY - V.ph.y };
    };
    el.onpointermove = (e) => {
      if (!d) return;
      V.ph.x = e.clientX - d.x;
      V.ph.y = e.clientY - d.y;
      phApply();
    };
    el.onpointerup = () => (d = null);
  })();

  /* ---------- home: live room band ---------- */
  (function () {
    $("#rthumbs").innerHTML =
      Object.keys(ROOMDEF)
        .map(
          (k) =>
            '<button data-viz="-1" data-room="' + k + '"><img alt="" src="' + ROOMIMG[k].b + '"><span>' + ROOMDEF[k].n + "</span></button>",
        )
        .join("") +
      '<button class="cst" data-viz="-1" data-room="custom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 5v14M5 12h14"/></svg><span>Custom</span></button>';
    let C;
    try {
      C = new Comp($("#rbc"));
    } catch (e) {
      return;
    }
    const seq = [
      [pickRug(["ivory-heriz"], (r) => r.w * r.l >= 70), "living"],
      [pickRug(["handmade-tabriz-rug"], (r) => r.w * r.l >= 50), "bedroom"],
      [pickRug(["indigo-bokhara"], (r) => r.w * r.l >= 70), "dining"],
      [pickRug(["hall-runner-kazak"], (r) => hallFits(r) && r.l / r.w >= 2.6), "hallway"],
      [pickRug(["teal-garden"], (r) => r.w * r.l >= 70), "living"],
      [pickRug(["ivory-kilim"], (r) => r.w * r.l >= 50), "bedroom"],
    ];
    let k = 0,
      on = false;
    async function show() {
      if (!RUGS.length) return;
      const [i, room] = seq[k % seq.length];
      $$("#rthumbs button").forEach((b) => b.classList.toggle("on", b.dataset.room === room));
      if (C.key !== room) await C.room(room);
      Object.assign(C.st, rugSpot(room, RUGS[i]), { fade: 0 });
      C.rug(i, LOW ? 0 : undefined);
      clampRug(C.st, RUGS[i], C.meta.floor);
      $("#rbt").innerHTML = ROOMDEF[room].n + " " + roomFt(room) + " · <b>" + RUGS[i].n + "</b> · " + szs(RUGS[i]);
      const t0 = performance.now();
      (function f() {
        const q = Math.min(1, (performance.now() - t0) / 900);
        C.st.fade = 1 - Math.pow(1 - q, 3);
        C.draw();
        if (q < 1) requestAnimationFrame(f);
      })();
    }
    new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting && !on) {
          on = true;
          show();
          setInterval(() => {
            if (page === "home" && $("#viz").hidden) {
              k++;
              show();
            }
          }, 4200);
        }
      },
      { threshold: 0.3 },
    ).observe($("#rbc"));
  })();
  document.addEventListener(
    "click",
    (e) => {
      const t = e.target.closest("[data-room][data-viz]");
      if (t) {
        e.stopPropagation();
        openViz(-1, t.dataset.room);
      }
    },
    true,
  );

  /* one listener for every button that carries data-act (works even where inline handlers are blocked) */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-act]");
    if (!b) return;
    const a = b.dataset.act,
      G = $("#jgrid");
    if (a === "pickup") {
      e.preventDefault();
      closeMnav();
      toPick(b.dataset.s);
      return;
    }
    if (a === "pkagain") {
      toPick();
      return;
    }
    if (a === "jwnotify") {
      const f = $("#jwmail");
      f.scrollIntoView({ behavior: "smooth", block: "center" });
      f.focus({ preventScroll: true });
    } else if (a === "jwsee") $("#jwgal").scrollIntoView({ behavior: "smooth" });
    else if (a === "jwmore") {
      const less = G.classList.toggle("jwless");
      b.textContent = less ? "View All " + G.children.length + " Photos" : "Show Fewer";
      b.setAttribute("aria-expanded", String(!less));
      if (less) $("#jwgal").scrollIntoView();
    } else if (a === "srclose") closeShowroom();
    else if (a === "srback") srUnfocus();
    else if (a === "srgo") srFocus(+b.dataset.k);
    else if (a === "srask") askRug(SR.placed[SR.focK].r);
  });
  $("#jwform").onsubmit = (e) => {
    e.preventDefault();
    sendForm(e.target, "jewelry", { email: $("#jwmail").value }, () => {
      $("#jwmail").value = "";
      toast("You’re on the list! We’ll email you when our jewelry collection launches.");
    });
  };

  /* book a pick-up */
  const toPick = (sv) => {
    const go = () => {
      $("#pkd").hidden = true;
      $("#pkf").hidden = false;
      if (sv) $("#pk4").value = sv;
      $("#pickup").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
    };
    if (page === "cleaning") go();
    else {
      route("cleaning");
      setTimeout(go, 700);
    }
  };
  const pkD = $("#pk5"),
    pkI = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"),
    pkChk = () => {
      const d = pkD.value ? new Date(pkD.value + "T12:00") : null;
      pkD.setCustomValidity(d && d.getDay() === 0 ? "We’re closed on Sundays. Please choose another day." : "");
    };
  {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    pkD.min = pkI(d);
    d.setMonth(d.getMonth() + 4);
    pkD.max = pkI(d);
  }
  pkD.oninput = pkD.onchange = pkChk;
  $("#pkf").onsubmit = (e) => {
    e.preventDefault();
    const d = new Date(pkD.value + "T12:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
      b = $("#pkd"),
      w = $("#pkf").pkw.value;
    const body = {
      name: $("#pk1").value.trim(),
      phone: $("#pk2").value,
      address: $("#pk3").value,
      service: $("#pk4").value,
      preferredDate: pkD.value,
      preferredTime: w,
      message: $("#pk6").value,
    };
    sendForm(e.target, "pickup", body, () => {
      b.querySelector("h3").textContent = "Thank you, " + body.name.split(/\s+/)[0] + "!";
      b.querySelector("p").textContent =
        "We received your pick‑up request for " + d + ", in the " + w + ". We’ll call you shortly to confirm.";
      $("#pkf").hidden = true;
      b.hidden = false;
      b.focus({ preventScroll: true });
      b.scrollIntoView({ block: "center" });
      $("#pk6").value = "";
    });
  };

  const startPath = new URLSearchParams(location.search).get("preview");
  openPath(true);
  document.documentElement.classList.add("ready");
  /* the admin panel's live preview: opens straight in a room or in the showroom, on the rug being edited */
  if (startPath === "room")
    window.TRG_PREVIEW = (d) => {
      /* the admin changed something: same room, same place, new picture and size */
      Object.assign(RUGS[0], toItem(d, 0));
      [RIM, TI, TIM, bigCache].forEach((c) => delete c[0]);
      if (bigQ.includes(0)) bigQ.splice(bigQ.indexOf(0), 1);
      V.rz = null;
      BROKEN.clear();
      vRug(0, true);
      drawViews();
    };
  if (startPath === "room") openViz(0, RUGS[0].l / RUGS[0].w >= 2.8 && hallFits(RUGS[0]) ? "hallway" : "living");
  if (startPath === "showroom") openShowroom(null, 0);
}
