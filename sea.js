// A Sardinian coast, after the granite of Capo Testa: a low sun that slowly sets and rises again, wind-carved stones, and a sea that keeps moving, all in fine grain.
// It is drawn in the browser. Browsers without WebGL show a still picture instead.
// Use: <canvas data-sea="dusk" data-still="picture.webp"></canvas> for the rocks as the sun goes down, or data-sea="morning" for the goat on its summit in the first light.
(() => {
  const NIGHT = 'c3(11.,18.,38.)'; // the page background, so the picture melts into it

  const COMMON = `precision highp float;
uniform vec2 R; uniform float G, D;
vec3 c3(float r,float g,float b){ return vec3(r,g,b)/255.; }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.9375; }
vec3 ramp5(vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,float t){ t=clamp(t,0.,1.)*4.;
  vec3 r=mix(a,b,clamp(t,0.,1.)); r=mix(r,c,clamp(t-1.,0.,1.)); r=mix(r,d,clamp(t-2.,0.,1.)); return mix(r,e,clamp(t-3.,0.,1.)); }
`;

  // The stones are sculpted in three dimensions: each one is a few soft solids joined together, with others scooped out of it.
  const STONE = COMMON + `
const int N=14; uniform vec4 A[N], B[N]; uniform mat3 V[N]; uniform float Q, wl, seed, reach, S, wear, moss; uniform vec4 J; uniform vec2 eve, morn; uniform vec3 O; // O ties the weathering to the stone, so it looks the same in every window
const float SN=.21, CS=.978; // we look slightly down on them
float edge(float r){ return sqrt(r*r+.012)-.6; } // a crease with its ridge worn round
float map(vec3 p){
  // weathering: a slow warp, then the creases left where the granite has flaked away
  vec3 w=p/S-O, w0=w; w+=.030*sin(w.yzx*6.3+seed)+.012*sin(w.zxy*14.+seed*1.7); p+=(w-w0)*S; float d=1e3;
  for(int i=0;i<N;i++){ vec4 a=A[i], b=B[i]; if(b.x<=0.) continue; vec3 q=V[i]*(p-a.xyz); float e, k=max(b.w,1e-4);
    if(a.w>1.5){ float rr=.24*min(b.x,min(b.y,b.z)); vec3 o=abs(q)-b.xyz+rr; e=length(max(o,0.))+min(max(o.x,max(o.y,o.z)),0.)-rr; }
    else { float k0=length(q/b.xyz), k1=length(q/(b.xyz*b.xyz)); e=k0*(k0-1.)/max(k1,1e-4); }
    if(mod(a.w,2.)>.5){ float h=clamp(.5-.5*(d+e)/k,0.,1.); d=mix(d,-e,h)+k*h*(1.-h); }
    else { float h=clamp(.5+.5*(d-e)/k,0.,1.); d=mix(d,e,h)-k*h*(1.-h); } }
  vec3 u=w+.05*sin(w.zxy*9.+seed*2.3); float r1=abs(sin(dot(u,vec3(7.1,3.3,5.2))+seed)), r2=abs(sin(dot(u,vec3(-6.,12.7,8.3))+seed*1.9)), r3=abs(sin(dot(u,vec3(21.,9.,-17.))+seed*.7));
  vec2 a=mat2(.8,.6,-.6,.8)*w.xy, b=mat2(.8,-.6,.6,.8)*w.xy, c=mat2(.28,.96,-.96,.28)*w.xy; // turned, so that no grid shows
  return d+wear*S*(.030*edge(r1)+.017*edge(r2)+.003*edge(r3)+.014*(noise(a*13.+w.z*9.+seed)-.5)+.007*(noise(b*27.-w.z*21.+seed)-.5)+.0016*(noise(c*58.+w.z*41.)-.5)); }
vec3 at(vec2 p,float s){ return vec3(p.x,wl+(p.y-wl)*CS+s*SN,-(p.y-wl)*SN+s*CS); }
float trace(vec2 p,out vec3 hit){ float s=reach, best=1e3; hit=at(p,0.); for(int i=0;i<96;i++){ vec3 q=at(p,s); float d=map(q); if(d<best){ best=d; hit=q; } if(d<.0003||s<-reach) break; s-=max(d*.72,.0004); } return best; }
float lit(vec3 hit,vec3 n,vec3 L,float rough){ float shade=1., t=.010*G; for(int i=0;i<26;i++){ float h=map(hit+n*.003*G+L*t); shade=min(shade,5.*h/t); t+=clamp(h,.004*G,.03*G); if(h<.0004||t>.34*G) break; }
  return smoothstep(-.04,.95,dot(n,L)+rough)*clamp(shade,0.,1.); }
void main(){
  vec2 p=gl_FragCoord.xy/R.y; float px=1./R.y; vec2 Le=normalize(eve-p+vec2(0.,.07)), Lm=normalize(morn-p); vec3 hit; // light in the evening, light in the morning
  if(Q>3.5){ float z=-(p.y-wl)/SN; float d=map(vec3(p.x,wl,z)); gl_FragColor=vec4(0.,0.,1.-clamp(d/(.16*G),0.,1.),0.); return; } // how close the water is to the stone
  if(Q>1.5){ vec3 h2; float d=trace(p,hit); float a=smoothstep(-.004*G,.050*G,d+step(hit.y,wl)*.03*G);
    if(Q>2.5){ gl_FragColor=vec4(mix(.34,1.,a),1.,1.,1.); return; }
    float s=trace(p+Le*.045*G,h2), s2=trace(p+Lm*.045*G,h2); gl_FragColor=vec4(mix(vec2(.10),vec2(1.),smoothstep(-.001,.022*G,vec2(s,s2))),1.,1.); return; } // the shade it throws on the stones behind
  float d=trace(p,hit), m=smoothstep(.0004+px,.0004,d)*smoothstep(-px,px,hit.y-wl); if(m<=.003) discard;
  vec2 e=vec2(.0011*G,-.0011*G); vec3 n=normalize(e.xyy*map(hit+e.xyy)+e.yyx*map(hit+e.yyx)+e.yxy*map(hit+e.yxy)+e.xxx*map(hit+e.xxx));
  vec3 P=hit/G-O*S/G;
  float ao=0., w=1.; for(int i=1;i<6;i++){ float r=float(i)*.013*G; ao+=w*(r-map(hit+n*r)); w*=.62; } ao=clamp(1.-ao/(.030*G),0.,1.);
  float grit=fbm(P.xy*42.+P.z*30.+seed)-.5, foot=hit.y-wl, wet=smoothstep(.034*G,.0,foot);
  float rough=.16*grit+.14*(noise(P.xy*95.+seed)-.5)+.10*(noise(P.xy*210.+seed)-.5), sky=clamp(.42+.40*n.y+.20*n.z,0.,1.)*mix(.25,1.,ao);
  vec2 light=vec2(lit(hit,n,normalize(vec3(Le*vec2(1.,.85),.24)),rough),lit(hit,n,normalize(vec3(Lm*.81,.55)),rough));
  light*=1.-.45*wet; sky*=1.-.45*wet;
  // joints: the sheets that granite splits into
  float j=abs(fract(dot(P,vec3(J.x,J.y,.35*J.x))*J.z+.55*(fbm(P.xy*5.+seed)-.5))-.5)/max(J.z,.01);
  light*=1.-.4*J.w*smoothstep(.008,.0,j);
  float crust=moss*smoothstep(.55,.63,.8*fbm(P.xy*11.+seed*3.)+.2*fbm(P.xy*4.+seed)+.42*(fbm(P.xy*48.+seed)-.5)+.09*n.y); // orange lichen
  gl_FragColor=Q<.5?vec4(light,1.-clamp(foot/(.16*G),0.,1.),m):vec4(sky,clamp(crust,0.,1.),0.,m); }`;

  // Low scrub in the cracks: many small slanted leaves.
  const SCRUB = COMMON + `
uniform vec4 A0; uniform vec2 eve, morn; uniform float Q, seed;
void main(){ vec2 p=gl_FragCoord.xy/R.y, P=p/G, q=(p-A0.xy)/A0.zw; vec2 c=P*120.+seed, i=floor(c), f=fract(c); float best=9., v=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); float h=hash(i+o), a=h*6.28; vec2 d=o+.5+.42*vec2(cos(a),sin(a))-f; float k=.5+h*1.6; d=mat2(cos(k),-sin(k),sin(k),cos(k))*d; float l=length(d*vec2(.75,1.7)); if(l<best){ best=l; v=hash(i+o+7.); } }
  float leaf=v-.5+.35*(.5-best), r=length(q)+.70*(fbm(P*30.+seed)-.5)+.42*leaf; if(r>1.) discard;
  vec2 side=normalize(q+1e-3)*length(q)*.55, lit=clamp(.36+.8*leaf+vec2(dot(side,normalize(eve-p)),dot(side,normalize(morn-p))),0.,1.);
  gl_FragColor=Q<.5?vec4(lit,0.,1.):vec4(.5+.3*q.y,0.,0.,1.); }`;

  // Forms seen at Capo Testa. Each solid: [x, y, z, half width, half height, half depth, turn, softness of the join, kind]; CUT scoops out, SLAB is a block, CHOP takes a flat piece off; a last number swings it towards us.
  const CUT = 1, SLAB = 2, CHOP = 3;
  const FORMS = {
    crest: [ // a fluted wall that breaks like a wave
      [.28, .30, 0, .48, .58, .36, 0, .1], [.13, .78, 0, .25, .40, .26, 11, .11], [-.10, 1.02, .02, .45, .21, .22, 21, .08],
      [.44, .76, -.05, .15, .44, .28, -4, .02], [.68, .62, -.08, .18, .52, .26, -7, .02], [.22, 1.17, -.03, .12, .06, .13, -12, .012],
      [-.46, .66, .05, .37, .30, .7, 31, .018, CUT], [.25, .66, .30, .045, .48, .15, -4, .02, CUT], [.55, .60, .28, .04, .5, .14, -6, .02, CUT], [.05, .50, .32, .05, .34, .13, 9, .04, CUT], [.42, 1.24, 0, .16, .08, .5, -26, .01, CHOP],
    ],
    fin: [ // a flame of stone with eroded sockets, and a thin leaf standing beside it
      [0, .30, 0, .32, .46, .25, 0, .1], [-.05, .72, 0, .18, .42, .17, 8, .09], [.10, .62, -.02, .12, .40, .15, -9, .03],
      [.45, .50, .05, .070, .54, .17, -15, .02], [.36, .10, .10, .22, .22, .20, 0, .05],
      [-.27, 1.09, 0, .22, .13, .5, 55, .01, CHOP], [-.07, .72, .17, .045, .17, .10, 9, .025, CUT], [.07, .50, .24, .032, .40, .12, -6, .02, CUT], [-.18, .36, .26, .045, .32, .12, 12, .03, CUT], [.62, .74, .1, .09, .36, .5, -5, .03, CUT], [.24, .97, 0, .16, .12, .5, -47, .01, CHOP], [.14, 1.20, 0, .20, .10, .5, -34, .01, CHOP],
    ],
    face: [ // a boulder with a keel down the front, a brow, and a hollow
      [0, .40, 0, .52, .52, .42, 8, .1], [.33, .24, .14, .17, .12, .16, -10, .05],
      [.50, .62, .42, .34, .60, .16, -9, .012, CHOP, -48], [-.52, .66, .42, .34, .60, .14, 14, .012, CHOP, 44], [-.36, .28, .40, .13, .20, .22, 24, .04, CUT], [.58, .40, .10, .16, .075, .4, 0, .03, CUT], [-.10, 1.02, .30, .42, .14, .5, 17, .02, CHOP],
    ],
    anvil: [ // worn to a waist by the waves, with a slab standing behind
      [.23, .42, -.13, .11, .56, .15, -7, .1, SLAB], [.02, .08, 0, .38, .22, .26, 0, .02], [-.03, .46, 0, .16, .44, .17, 7, .10], [-.02, .88, 0, .31, .15, .21, -15, .09],
      [-.36, .50, 0, .20, .26, .5, 0, .05, CUT], [-.08, 1.08, 0, .40, .10, .5, -20, .012, CHOP], [.10, .42, .19, .045, .34, .09, 17, .03, CUT],
    ],
    ledge: [ // sheets of granite lying one on another
      [0, .02, 0, 1.0, .15, .38, 1, .1, SLAB], [.24, .19, -.05, .64, .10, .29, 4, .004, SLAB], [.58, .32, -.12, .32, .08, .20, 8, .004, SLAB], [-.60, .16, -.02, .20, .10, .22, -9, .004, SLAB],
      [-.98, .22, .2, .20, .16, .5, 34, .012, CHOP], [-.16, .30, .22, .30, .09, .2, 11, .02, CUT], [.20, .06, .40, .26, .08, .12, 4, .03, CUT],
    ],
    sheets: [ // split slabs leaning on each other
      [-.46, .08, .10, .08, .26, .20, 44, .1, SLAB], [-.24, .18, .05, .10, .40, .25, 35, .004, SLAB], [.00, .27, 0, .115, .50, .28, 28, .004, SLAB], [.27, .19, -.03, .14, .42, .27, 19, .004, SLAB], [.53, .06, .02, .17, .27, .27, 6, .004, SLAB],
      [-.36, .80, 0, .30, .14, .5, 2, .01, CHOP], [.12, .72, .1, .20, .12, .5, -34, .01, CHOP],
    ],
    cave: [ // a mound the wind has eaten into
      [0, .30, 0, .58, .44, .40, 0, .1], [-.10, .62, .08, .36, .17, .27, -9, .07], [.30, .54, -.06, .22, .22, .22, 14, .03],
      [-.06, .22, .38, .30, .23, .34, 12, .03, CUT], [.28, .56, .18, .07, .06, .10, -20, .02, CUT], [.40, .40, .22, .05, .05, .09, 0, .02, CUT], [-.56, .74, .1, .22, .16, .5, 40, .012, CHOP],
    ],
    block: [ // a broken corner
      [0, .20, 0, .36, .32, .27, 22, .1, SLAB], [.22, .04, .08, .34, .18, .26, -6, .01, SLAB], [.40, .58, .20, .34, .24, .6, 34, .012, CHOP], [-.34, .52, .34, .30, .4, .14, 12, .012, CHOP, 40], [-.16, .18, .30, .12, .16, .14, 10, .03, CUT],
    ],
    rubble: [
      [-.44, .03, .12, .20, .15, .20, 24, .1, SLAB], [.02, .09, 0, .26, .22, .24, -16, .004, SLAB], [.46, .02, .10, .22, .13, .20, 9, .004, SLAB], [.17, .28, -.06, .16, .10, .16, 28, .004, SLAB], [-.22, .30, .1, .2, .1, .4, -20, .01, CHOP],
    ],
  };

  const RAMP = `vec3 ramp(vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 f,float t){
  vec3 r=mix(a,b,clamp(t/.07,0.,1.)); r=mix(r,c,clamp((t-.07)/.10,0.,1.)); r=mix(r,d,clamp((t-.17)/.15,0.,1.)); r=mix(r,e,clamp((t-.32)/.22,0.,1.)); return mix(r,f,clamp((t-.54)/.42,0.,1.)); }
vec3 night(vec3 c){ return mix(c,mix(c3(9.,14.,33.),c3(112.,120.,188.),pow(dot(c,vec3(.3,.5,.2)),1.15)),N*.92); } // what is left of a colour after dark`;

  const SEA = COMMON + `
uniform sampler2D K, K2; uniform vec2 sun; uniform float H, T, M, N, S, U, X0; uniform vec4 E[4]; // M morning colours, N night, S light on the stones, U sun over the water
${RAMP}
vec3 skyc(float t){ return mix(mix(
  ramp(c3(255.,186.,112.),c3(244.,134.,98.),c3(206.,92.,112.),c3(122.,68.,122.),c3(56.,54.,112.),c3(18.,26.,60.),t),
  ramp(c3(255.,220.,186.),c3(247.,190.,170.),c3(164.,150.,184.),c3(74.,104.,158.),c3(38.,68.,122.),c3(22.,37.,78.),t),M),
  ramp(c3(92.,82.,132.),c3(78.,73.,127.),c3(58.,62.,115.),c3(37.,46.,94.),c3(24.,33.,74.),c3(13.,20.,46.),t),N); }
void main(){
  vec2 p=gl_FragCoord.xy/R.y, P=p/G, uv=gl_FragCoord.xy/R; vec4 K0=texture2D(K,uv), K1=texture2D(K2,uv); vec3 col;
  float A=R.x/R.y; vec2 dot0=floor(gl_FragCoord.xy/max(1.,D*.95)); float speck=hash(dot0+.5), speck2=hash(dot0+91.5); // the grain
  vec3 foamL=night(mix(c3(255.,228.,208.),c3(255.,249.,240.),M)), foamS=night(mix(c3(172.,142.,178.),c3(172.,210.,218.),M));
  if(p.y>H){
    float e=(p.y-H)/(1.-H), wob=fbm(p*vec2(4.,8.))-.5; vec2 q=p-sun; float dd=length(q);
    col=skyc(clamp(e+wob*.05,0.,1.)*(1.-.36*smoothstep(.02,.10,sun.y-H)*(1.-e))); // the higher the sun, the further its warmth reaches
    col=mix(col,1.-(1.-col)*(1.-mix(c3(255.,158.,92.),c3(255.,186.,136.),M)),.62*exp(-(q.x*q.x+2.8*q.y*q.y)*30.)*U);
    col+=c3(96.,34.,26.)*exp(-e*10.-q.x*q.x*2.)*N; // the glow that stays where the sun went down
    vec2 cu=vec2(p.x*1.5-T*.010,p.y*8.5)+vec2(3.1,1.7); float band=smoothstep(.08,.20,e)*smoothstep(.82,.42,e);
    float det=.20*(fbm(cu*vec2(3.4,2.6)+9.)-.5)+.09*(fbm(cu*vec2(9.,7.))-.5), a=fbm(cu)+det, b=fbm(cu+vec2(0.,.30))+det*.8;
    float c1=smoothstep(.50,.66,a)*band, c2=smoothstep(.48,.68,b)*band;
    vec3 cD=mix(mix(c3(112.,62.,114.),c3(48.,45.,98.),smoothstep(.15,.5,e)),mix(c3(226.,190.,196.),c3(66.,92.,146.),smoothstep(.10,.30,e)),M);
    vec3 cL=mix(mix(c3(252.,142.,106.),c3(104.,66.,124.),smoothstep(.13,.36,e)),mix(c3(255.,222.,202.),c3(74.,102.,156.),smoothstep(.10,.27,e)),M);
    col=mix(col,night(cD),c1*.74); col=mix(col,night(cL),c1*(1.-c2)*.85);
    float r=.054, disc=smoothstep(r+.0012,r-.0012,dd+.0012*(noise(p*60.)-.5)); col=mix(col,mix(c3(255.,218.,156.),c3(255.,238.,196.),smoothstep(-.05,.07,sun.y-H)),disc);
    float along=p.x/A, land=.030*smoothstep(.52,.02,along)*(.55+.75*fbm(vec2(p.x*6.,2.)))+.004*(fbm(vec2(p.x*40.,5.))-.5)*smoothstep(.5,.3,along)+.002, up=(p.y-H)/max(land,.001);
    vec3 lc=mix(mix(c3(92.,50.,98.),c3(124.,66.,108.),clamp(up,0.,1.)),mix(c3(118.,132.,172.),c3(140.,144.,176.),clamp(up,0.,1.)),M);
    col=mix(col,night(lc)*mix(1.,.62,N),smoothstep(.0012,-.0012,p.y-H-land*smoothstep(.49,.40,along)+.001*step(.49,along)));
  } else {
    float d=(H-p.y)/H, z=1./(d*1.15+.035), X=(p.x-X0)*z*2.2, t=T; vec2 W=vec2(X,z*3.2);
    vec2 wp=W+.55*vec2(fbm(W*.55+t*.05),fbm(W*.55+20.-t*.04));
    float chop=.5*sin(wp.y*2.1+wp.x*.55+t*.95)+.3*sin(wp.y*3.7-wp.x*.8+t*1.25+1.3)+.2*sin(wp.y*6.3+wp.x*1.9+t*1.7);
    float v=.42+chop*.26+.42*(fbm(vec2(wp.x*1.6,wp.y*3.4+t*.35))-.5), deep=smoothstep(.02,.22,d);
    float rip=(fbm(vec2(wp.x*4.2,wp.y*8.5+t*.9))-.5)*mix(.35,1.,deep)+.55*(fbm(vec2(wp.x*11.,wp.y*21.+t*1.5))-.5)*deep;
    float ph=z/.46+t*.17+.9*(fbm(vec2(X*.42,z*.5))-.5), id=floor(ph), f=fract(ph), top=.46, close=smoothstep(.10,.34,d);
    float amp=smoothstep(.34,.66,noise(vec2(X*.62+id*17.3+t*.03,id*3.7)))*close, face=f<top?f/top:0., back=f<top?0.:(1.-(f-top)/(1.-top));
    v+=.08*M; v=mix(v,.18+.72*face*face*face+.12*face+.30*(v-.4),amp*step(f,top)*.92); v-=amp*back*.22;
    float vv=v; v+=rip*.16;
    vec3 a0=mix(c3(13.,20.,48.),c3(20.,62.,98.),M), a1=mix(c3(24.,32.,74.),c3(38.,96.,128.),M), a2=mix(c3(44.,48.,104.),c3(78.,140.,158.),M), a3=mix(c3(96.,76.,128.),c3(150.,190.,190.),M), a4=mix(c3(226.,142.,138.),c3(236.,222.,206.),M);
    vec3 w=ramp5(a0,a1,a2,a3,a4,v);
    float mir=clamp(.05+d*.8+rip*.10*deep,0.,1.); w=night(w); w=mix(mix(skyc(mir),w,.36),w,smoothstep(0.,.46,d+.10*(vv-.5)));
    float road=exp(-pow((p.x-sun.x+.03*sin(z*2.))/(.045+.15*d),2.))*U, gl=smoothstep(.70,.80,vv*.50+rip*.42+road*.56);
    w=mix(w,mix(mix(c3(255.,212.,142.),c3(248.,146.,104.),smoothstep(.05,.6,d)),mix(c3(255.,240.,208.),c3(255.,206.,170.),smoothstep(.05,.6,d)),M),gl*road*smoothstep(mix(.92,.70,M),mix(.55,.35,M),d)); w+=c3(120.,52.,30.)*road*.22*(1.-.6*M)*smoothstep(.8,.2,d);
    float rag=noise(vec2(X*9.+id*5.,id))*.5+.3*noise(vec2(X*24.,id*7.+t*.8))+.2*noise(vec2(X*60.,id*3.+t*1.3)), th=amp*(.02+.21*rag*rag);
    float lip=smoothstep(.0,.014,f-(top-th))*smoothstep(top+2.5*z*z/(H*R.y),top,f)*smoothstep(.12,.3,amp)*smoothstep(.22,.36,d);
    float veil=abs(fbm(vec2(X*5.+id*3.,z*11.+t*.12))-.5), lace=smoothstep(.022,.004,veil)*smoothstep(top+.38,top,f)*step(top,f)*amp;
    w=mix(w,foamS,lace*.42); w=mix(w,mix(foamS,foamL,smoothstep(top-th*.9,top-th*.2,f)),lip);
    float n=K0.b, surge=.5+.5*sin(t*.9+P.x*4.), fo=fbm(P*vec2(24.,58.)+vec2(t*.22,-t*.35))-.5, fi=fbm(P*vec2(70.,170.)+vec2(t*.3,-t*.6))-.5;
    w=mix(w,night(mix(a0,a3,M)),smoothstep(.30,1.,n)*mix(.55,.60,M));
    float e1=n+.44*fo+.12*fi-(.97-.17*surge), e2=abs(n+.34*fo+.08*fi-(.62-.18*surge));
    vec2 cell=P*vec2(34.,95.)+vec2(t*.16,-t*.22)+1.6*fo+.8*fi; float hole=abs(noise(cell)-.5)+.5*abs(noise(cell*2.1+5.)-.5), net=smoothstep(.17,.10,hole)*smoothstep(-.34,-.06,e1);
    w=mix(w,foamS,smoothstep(.022,.006,e2)*.45); w=mix(w,foamS,net*.75); w=mix(w,foamS,smoothstep(-.05,-.01,e1)*.85); w=mix(w,foamL,smoothstep(.0,.09,e1+.10*fi)*smoothstep(.07,.15,hole+.5*max(e1,0.)));
    col=w;
  }
  for(int j=0;j<4;j++){ vec4 s=E[j]; vec2 q=(p-s.xy)/s.z; if(abs(q.x)>1.3||q.y<-.15||q.y>1.7) continue;
    float a=fract((T*.9+s.x/G*4.-.9)/6.2832)*6.98; if(a>2.6) continue;
    float up=a*1.75-a*a*.80, x=q.x/(.50+.26*a), jet=noise(vec2(x*5.5+s.w,s.w)), hgt=up*.95*exp(-x*x*3.)*(.38+.66*jet+.14*noise(vec2(x*11.+s.w,a*.5)));
    vec2 fan=vec2(q.x/(.55+.75*max(q.y,0.)),q.y); float tear=.58*fbm(fan*vec2(7.5,5.2)+vec2(s.w,-a*2.1))+.42*fbm(fan*vec2(19.,14.)+vec2(s.w,-a*3.4)), edge=hgt-q.y+.62*(tear-.5)*(.35+min(q.y,1.))-.07-.42*smoothstep(.9,2.6,a)*(.4+tear);
    edge=min(edge,q.y+.13*sqrt(max(0.,1.-x*x*1.3))+.10*(tear-.5));
    float body=smoothstep(0.,.05,edge)*smoothstep(.38,.48,tear+.42*(1.-a*.55)+.5*edge), lit=smoothstep(.03,.17,edge+.3*(tear-.5));
    col=mix(col,mix(foamS,foamL,lit),body);
    for(int i=0;i<12;i++){ float h=hash(vec2(float(i)*1.7+s.w,3.1)), g=hash(vec2(float(i)*2.3+s.w,7.7)); vec2 v=vec2((h-.5)*1.1,1.05+g*.95); vec2 c=vec2(v.x*a,v.y*a-.80*a*a);
      col=mix(col,foamL,smoothstep(.007,.0,length((q-c)*vec2(1.15,1.))-(.004+.013*h*h)*(1.-a*.33))*step(.0,c.y+.05)); } }

  // granite and scrub
  vec3 g; { float dir=mix(K0.r,K0.g,M)*S, amb=K1.r, t=.05+.33*amb+.68*dir*(.55+.45*amb);
    vec3 r0=mix(c3(34.,30.,66.),c3(60.,70.,112.),M), r1=mix(c3(78.,60.,106.),c3(122.,112.,146.),M), r2=mix(c3(158.,96.,122.),c3(204.,150.,152.),M), r3=mix(c3(238.,150.,130.),c3(246.,190.,170.),M), r4=mix(c3(255.,218.,184.),c3(255.,234.,214.),M);
    float tt=t*mix(1.12,1.02,M); g=ramp5(r0,r1,r2,r3,r4,.10+.78*tt); g=mix(g,ramp5(r0,r1,r2,r3,r4,.55*tt),step(speck,pow(clamp(1.-tt*1.15,0.,1.),1.6))*.46); g=mix(g,r4,step(speck2,pow(clamp(tt*1.25-.30,0.,1.),2.))*.40);
    vec3 s0=mix(c3(28.,34.,62.),c3(58.,84.,104.),M), s1=mix(c3(46.,54.,78.),c3(88.,122.,120.),M), s2=mix(c3(86.,84.,96.),c3(134.,160.,136.),M), s3=mix(c3(196.,140.,118.),c3(206.,206.,166.),M);
    vec3 s=ramp5(s0,s1,s2,mix(s2,s3,.5),s3,dir*amb*1.7+.04); g=mix(g,s,step(.5,K1.a)); float stone=1.-step(.5,K1.a);
    g=night(g)*mix(vec3(1.),vec3(.66,.58,.68),N); float foot=(1.-K0.b)*.16, su=.5+.5*sin(T*.9+P.x*4.), wa=.003+.010*su*(.3+.9*noise(vec2(P.x*30.,T*.5))+.5*noise(vec2(P.x*90.,T*.8)));
    float fw=fbm(P*vec2(30.,60.)+vec2(0.,-T*.3))-.5; g=mix(g,mix(foamS,foamL,smoothstep(-.10,.12,fw+.10-.16*smoothstep(0.,wa,foot))),smoothstep(wa+.0016,wa-.0008,foot+.010*fw)*step(.001,K0.b)*stone); }
  col=mix(col,g,K0.a);
  col=mix(col,${NIGHT},smoothstep(.40*H,0.,p.y)); // melt into the page

  { float gr=(speck+speck2-1.); float lum=dot(col,vec3(.3,.6,.1)), keep=smoothstep(1.,.86,p.y)*.75+.25; col*=1.+gr*.12*keep*(1.-.55*lum); }
  gl_FragColor=vec4(col,1.); }`;

  // Where they stand, back to front: form, x from the right edge (or the left), foot, size, stretch, lean, waterline, and the joints [angle, spacing, strength].
  const RIGHT = [
    { form: 'crest', seed: 3.1, x: .165, y: .320, size: .390, water: .30, joints: [10, 7, .4] },
    { scrub: [.030, .500, .050, .030] },
    { form: 'fin', x: .425, y: .280, size: .275, water: .275, joints: [0, 0, 0] },
    { form: 'face', x: .540, y: .258, size: .190, water: .258, joints: [0, 0, 0] },
    { scrub: [.225, .400, .045, .026] },
    { form: 'sheets', x: .285, y: .230, size: .255, water: .230, joints: [0, 0, 0] },
    { form: 'cave', x: .080, y: .200, size: .270, water: .200, joints: [12, 11, .5] },
    { form: 'anvil', seed: 11.7, x: .690, y: .212, size: .170, water: .216, joints: [0, 0, 0] },
    { form: 'block', x: .425, y: .182, size: .165, water: .182, joints: [62, 16, .6] },
    { form: 'ledge', x: .150, y: .135, size: .250, water: .138, joints: [84, 22, .9] },
    { form: 'rubble', x: .545, y: .158, size: .085, water: .160, joints: [0, 0, 0] },
  ];
  const LEFT = [
    { form: 'block', x: .040, y: .205, size: .230, water: .205, joints: [66, 14, .7], flip: true },
    { form: 'sheets', x: .165, y: .188, size: .120, water: .190, joints: [0, 0, 0], flip: true },
    { form: 'ledge', x: .070, y: .145, size: .150, water: .148, joints: [86, 26, .9], flip: true },
    { form: 'rubble', x: .300, y: .180, size: .060, water: .182, joints: [0, 0, 0] },
  ];
  const SPRAY = [[-.700, .225, .150, 1.3], [-.590, .262, .165, 5.1], [-.565, .160, .105, 8.7], [.232, .196, .110, 3.4]]; // [x, y, size, seed]

  // The foot of the page, after three photographs: a goat on a summit the wind has carved, emerald water over the sand, and an evening burning out behind the hills.
  FORMS.summit = [
    [.04, .40, -.04, .66, .50, .36, 0, .1], [-.30, .66, .03, .33, .28, .27, 4, .07, SLAB], [.34, .74, -.06, .38, .24, .28, -5, .06, SLAB], [.04, .84, -.10, .16, .16, .18, 0, .05], [-.52, .22, .02, .22, .30, .24, 14, .10],
    [.14, .42, .40, .25, .27, .25, -24, .03, CUT], [.46, .40, .36, .20, .15, .24, 22, .025, CUT], [-.13, .66, .33, .085, .19, .13, -38, .02, CUT], [-.47, .60, .30, .05, .13, .12, 16, .04, CUT], [-.70, .50, .10, .16, .14, .40, 12, .05, CUT], [.34, .72, .28, .15, .06, .12, -14, .02, CUT],
  ];
  FORMS.dome = [ // granite that comes away in curved sheets, like an onion
    [.16, .00, -.06, .90, .60, .46, -9, .1], [.60, .16, .10, .62, .46, .42, -6, .006], [.18, -.06, .16, .60, .44, .40, -16, .006], [-.44, -.02, .04, .40, .34, .38, -22, .010], [-.20, -.16, .10, .46, .32, .24, -10, .006],
    [-.02, .30, .50, .19, .035, .10, -30, .02, CUT], [.10, .10, .62, .30, .03, .10, -18, .015, CUT], [-.60, .34, .10, .10, .20, .50, 40, .012, CHOP],
  ];
  FORMS.mound = [[0, .30, 0, .58, .44, .40, 0, .1], [-.16, .58, .06, .34, .20, .27, -14, .006], [.30, .50, -.06, .26, .24, .24, 18, .006], [-.10, .18, .40, .30, .16, .30, 8, .05, CUT], [-.56, .74, .1, .22, .16, .5, 40, .012, CHOP], [.60, .70, .1, .20, .14, .5, -38, .012, CHOP]];
  FORMS.egg = [[0, .34, 0, .30, .46, .28, 13, .1], [-.10, .10, .04, .34, .24, .28, 0, .08], [.28, .60, .2, .10, .40, .40, 20, .02, CHOP]];
  const SUMMIT = [
    { form: 'summit', seed: 5.3, x: .225, y: .350, size: .390, water: .10, wear: .8, moss: .45, joints: [0, 0, 0] },
    { form: 'dome', seed: 9.1, x: .300, y: .130, size: .500, water: .135, wear: .42, moss: .22, joints: [66, 3.2, .25] },
    { scrub: [.345, .440, .046, .030] }, { scrub: [.275, .462, .062, .046] }, { scrub: [.195, .462, .040, .026] }, { scrub: [.415, .418, .022, .014] },
    { form: 'egg', seed: 21.3, x: .492, y: .352, size: .092, water: .20, wear: .7, moss: .5, joints: [0, 0, 0], lean: 16 },
    { form: 'mound', seed: 27.9, x: .640, y: .185, size: .230, water: .150, wear: .9, moss: .3, joints: [12, 9, .35] },
    { form: 'egg', seed: 3.7, x: .800, y: .170, size: .150, water: .170, wear: .6, moss: .2, joints: [0, 0, 0] },
    { form: 'sheets', seed: 14.2, x: .705, y: .140, size: .165, water: .140, joints: [0, 0, 0] },
    { form: 'ledge', seed: 6.2, x: .500, y: .092, size: .240, water: .096, wear: .9, joints: [84, 22, .9] },
    { form: 'rubble', seed: 8.8, x: .770, y: .108, size: .070, water: .110, joints: [0, 0, 0] },
    { form: 'mound', seed: 12.9, x: .110, y: -.060, size: .280, water: -.10, wear: .9, moss: 1.2, joints: [0, 0, 0] },
    { scrub: [.020, .100, .100, .055] }, { scrub: [.215, .018, .060, .036] },
  ];
  const REEF = [
    { form: 'block', x: .100, y: .262, size: .110, water: .262, joints: [66, 14, .7], flip: true },
    { form: 'rubble', x: .215, y: .254, size: .085, water: .256, joints: [0, 0, 0] },
    { form: 'ledge', x: .200, y: .236, size: .165, water: .240, joints: [84, 20, .9] },
    { form: 'rubble', x: .420, y: .232, size: .060, water: .234, joints: [0, 0, 0], flip: true },
  ];
  const GOAT = { x: .372, size: .080 }; // from the right edge, and how tall

  // The sun goes round a low, wide arc: up on the left, across, and down beside the rocks. A whole day lasts five minutes, and the night is the quicker half.
  const DAY = 300, TURN = Math.PI * 2, OPENS = { dusk: .25, morning: .66 }; // where in the day each painting opens: 0 is noon, .5 is midnight
  const ease = (from, to, v) => { v = Math.min(1, Math.max(0, (v - from) / (to - from))); return v * v * (3 - 2 * v); };
  const day = (opens, t) => {
    const turn = (opens + t / DAY) * TURN, angle = turn - .35 * Math.sin(turn), east = -Math.sin(angle), height = .008 + .088 * Math.cos(angle); // height of the sun over the horizon
    return { east, height, M: ease(-.8, .8, east), N: ease(.006, -.074, height), S: ease(-.080, .02, height), U: ease(-.062, .008, height) };
  };

  // The night sky is the real one: every star the eye can make out over the sea from Capo Testa, looking west on an evening in late March, with Orion, Taurus and the Pleiades going down after the sun.
  // Places, brightness and colours are from the Yale Bright Star Catalogue; seven letters a star: three for right ascension, two for declination, one for magnitude, one for colour (B-V).
  const STARS = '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';
  const WEST = 272, LATITUDE = 41.244, HOUR = 9, TURNS = 1.1; // where the sun goes down that evening, and the sidereal time at the middle of the night; the sky turns by about an hour before dawn
  const STAR = [COMMON + `
attribute vec4 a; uniform float H, T, N, F, X1, L; uniform vec4 B; varying vec4 c; varying vec2 s; // L the turn of the sky, X1 where the sunset stands in the picture, B the words written over it
void main(){
  gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; c=vec4(0.); s=vec2(1.); if(N<.72) return;
  float h=L-a.x, co=cos(a.y), si=sin(a.y); const float LA=${(LATITUDE * Math.PI / 180).toFixed(5)}, AZ=${(WEST * Math.PI / 180).toFixed(5)};
  vec3 e=vec3(-co*sin(h),si*cos(LA)-co*sin(LA)*cos(h),si*sin(LA)+co*cos(LA)*cos(h)); // east, north, up
  float fore=e.x*sin(AZ)+e.y*cos(AZ), side=e.x*cos(AZ)-e.y*sin(AZ); if(e.z<.03||fore<-.6) return;
  vec2 p=vec2(X1,H)+vec2(side,e.z)/(1.+fore); // a wide view that keeps the shapes of the constellations
  float eh=(p.y-H)/(1.-H); vec2 cu=vec2(p.x*1.5-T*.010,p.y*8.5)+vec2(3.1,1.7); float cloud=smoothstep(.48,.66,fbm(cu)+.20*(fbm(cu*vec2(3.4,2.6)+9.)-.5))*smoothstep(.08,.20,eh)*smoothstep(.82,.42,eh)*(1.-F); // the same clouds as in the painting
  float low=exp(-e.z*8.), dim=a.z+.20/(e.z+.03)+2.4*low+2.2*cloud, limit=mix(-3.,5.9,smoothstep(.72,1.,N)); // the air, the last light and thin cloud swallow the faint stars, and the bright ones come out first
  float amp=1.2*pow(10.,-.165*dim)*smoothstep(0.,1.4,limit-dim); if(amp<.012) return;
  float w=a.x*97.+a.y*61.; amp*=1.+(.07+.30*low)*(sin(T*4.1+w)+sin(T*6.7+w*1.7)+sin(T*2.3+w*2.3))/2.; // they twinkle, more so low down
  vec2 off=max(max(B.xy-p,p-B.zw),0.); amp*=(1.-F*smoothstep(.86,1.,p.y))*smoothstep(.004,.030,length(off)); // no star sits among the letters
  float t=a.w; vec3 k=mix(vec3(.66,.77,1.),vec3(.86,.91,1.),smoothstep(-.3,.1,t)); k=mix(k,vec3(1.,.97,.92),smoothstep(.1,.6,t)); k=mix(k,vec3(1.,.84,.64),smoothstep(.6,1.2,t)); k=mix(k,vec3(1.,.72,.48),smoothstep(1.2,1.8,t));
  float u=max(D,1.); s=vec2(u*(.54+.32*min(amp,1.)),0.); s.y=2.*ceil(s.x*(amp>.45?9.:3.2)); gl_PointSize=s.y;
  c=vec4(k,amp); gl_Position=vec4(p.x*R.y/R.x*2.-1.,p.y*2.-1.,0.,1.);
}`, COMMON + `
uniform sampler2D K; varying vec4 c; varying vec2 s;
void main(){
  float d=length(gl_PointCoord-.5)*s.y/s.x, halo=.09*c.a*c.a*exp(-d*d/20.)*smoothstep(4.5,3.,d), stone=texture2D(K,gl_FragCoord.xy/R).a;
  gl_FragColor=vec4(c.rgb*(1.25*c.a*exp(-d*d*.5)+halo)*(1.-stone),1.);
}`];

  const COVE = COMMON + `
uniform sampler2D K, K2; uniform vec2 sun; uniform float H, T, M, N, S, U, Y, X0; // M morning light on the stones, N night, S light on the stones, U sun over the water, Y full day
${RAMP}
vec3 skyc(float t){ return mix(mix(mix(
  ramp(c3(255.,182.,78.),c3(255.,136.,48.),c3(240.,102.,64.),c3(182.,88.,104.),c3(98.,70.,114.),c3(28.,32.,72.),t),
  ramp(c3(255.,212.,184.),c3(246.,188.,178.),c3(204.,162.,186.),c3(100.,112.,162.),c3(46.,76.,130.),c3(19.,34.,74.),t),M),
  ramp(c3(204.,222.,226.),c3(168.,202.,218.),c3(122.,170.,202.),c3(68.,117.,162.),c3(38.,79.,127.),c3(17.,34.,74.),t),Y),
  ramp(c3(92.,82.,132.),c3(78.,73.,127.),c3(58.,62.,115.),c3(37.,46.,94.),c3(24.,33.,74.),c3(13.,20.,46.),t),N); }
float ridge(vec2 p){ return 1.-abs(2.*noise(p)-1.); }
void main(){
  vec2 p=gl_FragCoord.xy/R.y, P=p/G, uv=gl_FragCoord.xy/R; vec4 K0=texture2D(K,uv), K1=texture2D(K2,uv); vec3 col;
  float A=R.x/R.y, along=p.x/A; vec2 dot0=floor(gl_FragCoord.xy/max(1.,D*.95)); float speck=hash(dot0+.5), speck2=hash(dot0+91.5); // the grain
  float gold=(1.-Y)*(1.-M), rose=(1.-Y)*M; // evening and early morning
  vec3 foamL=night(mix(c3(250.,252.,246.),mix(c3(255.,206.,168.),c3(255.,232.,220.),M),1.-Y)), foamS=night(mix(c3(168.,214.,214.),mix(c3(190.,124.,130.),c3(196.,186.,206.),M),1.-Y));
  // two lines of hills, low and covered in macchia
  float far=(.020+.052*fbm(vec2(p.x*2.6,3.)))*smoothstep(.80,.30,p.x)+.004*(fbm(vec2(p.x*46.,5.))-.5), near=(.020+.115*fbm(vec2(p.x*2.1+4.,9.)))*smoothstep(.52,.02,p.x)+.008*(fbm(vec2(p.x*34.,1.))-.5)+.004*(noise(vec2(p.x*120.,8.))-.5)-.004;
  if(p.y>H){
    float e=(p.y-H)/(1.-H), wob=fbm(p*vec2(4.,8.))-.5; vec2 q=p-sun; float dd=length(q);
    col=skyc(clamp(e+wob*.05,0.,1.));
    col=mix(col,1.-(1.-col)*(1.-c3(255.,150.,60.)),.60*exp(-(q.x*q.x+2.8*q.y*q.y)*22.)*U*gold);
    col+=c3(110.,38.,18.)*exp(-e*9.-q.x*q.x*2.)*N;
    vec2 cu=vec2(p.x*1.3-T*.007,p.y*12.-p.x*1.1)+vec2(7.3,2.2); float band=smoothstep(.04,.16,e)*smoothstep(.62,.22,e); // long thin streaks
    float a=fbm(cu)+.22*(fbm(cu*vec2(3.1,2.9)+9.)-.5)+.08*(fbm(cu*vec2(9.,7.))-.5), c1=smoothstep(.52,.74,a)*band, c2=smoothstep(.58,.78,a)*band;
    vec3 cD=mix(mix(mix(c3(196.,90.,72.),c3(112.,72.,110.),smoothstep(.12,.5,e)),mix(c3(236.,190.,190.),c3(98.,108.,160.),smoothstep(.1,.42,e)),M),mix(c3(186.,208.,218.),c3(92.,138.,178.),smoothstep(.1,.5,e)),Y);
    vec3 cL=mix(mix(mix(c3(255.,152.,78.),c3(196.,92.,104.),smoothstep(.12,.5,e)),mix(c3(255.,222.,206.),c3(142.,134.,180.),smoothstep(.1,.42,e)),M),mix(c3(228.,236.,236.),c3(130.,168.,198.),smoothstep(.1,.5,e)),Y);
    col=mix(col,night(cD),c1*mix(.50,.28,Y)*(1.-.4*N)); col=mix(col,night(cL),c2*mix(.55,.38,Y)*(1.-.5*N));
    float r=.046, disc=smoothstep(r+.0012,r-.0012,dd+.0012*(noise(p*60.)-.5)); col=mix(col,mix(c3(255.,206.,120.),c3(255.,234.,184.),smoothstep(0.,.09,sun.y-H)),disc*gold*smoothstep(.17,.10,sun.y-H)*(1.-N));
    vec3 h1=mix(mix(c3(116.,54.,66.),c3(150.,140.,176.),M),c3(116.,152.,176.),Y), h2=mix(mix(c3(40.,22.,34.),c3(92.,94.,124.),M),c3(70.,104.,110.),Y);
    float bush=.35+.65*smoothstep(.30,.70,fbm(vec2(p.x*130.,p.y*210.)));
    col=mix(col,night(h1)*mix(1.,.60,N),smoothstep(.0012,-.0012,p.y-H-far)); col=mix(col,night(h2*mix(1.,.80+.4*bush,.8*Y+.3*rose))*mix(1.,.40,N),smoothstep(.0012,-.0012,p.y-H-near));
    // a few windows of a village, once it is dark
    for(int i=0;i<9;i++){ float k=float(i), x=.02+.27*fract(k*.618+.13*hash(vec2(k,2.))), y=H+.006+.020*hash(vec2(k,5.)); vec2 l=p-vec2(x,y); float on=smoothstep(.30+.5*hash(vec2(k,8.)),.42+.5*hash(vec2(k,8.)),N);
      col+=c3(255.,190.,104.)*on*step(y-H,(.020+.115*fbm(vec2(x*2.1+4.,9.)))*smoothstep(.52,.02,x)-.006)*(.45+.55*hash(vec2(k,6.)))*(.95*exp(-dot(l,l)*1.5e6)+.13*exp(-dot(l,l)*4e4)); }
  } else {
    // seen from the rocks above: deep blue far out, emerald over the sand
    float d=(H-p.y)/H, z=1./(d*1.5+.055), t=T; vec2 W=vec2((p.x-X0)*z*1.7,z*2.6);
    vec2 wp=W+.35*vec2(fbm(W*.7+t*.06),fbm(W*.7+20.-t*.05)); float big=fbm(W*vec2(.55,.9)+3.);
    float n=K0.b, q=clamp(.02+.66*smoothstep(.08,.70,d)+1.1*(big-.45)*smoothstep(.04,.3,d)+.46*smoothstep(.0,.8,n),0.,1.);
    vec3 deep=mix(mix(c3(46.,34.,78.),c3(48.,74.,124.),M),c3(12.,60.,112.),Y), mid=mix(mix(c3(66.,56.,96.),c3(52.,112.,142.),M),c3(4.,108.,130.),Y), shal=mix(mix(c3(116.,92.,102.),c3(92.,158.,158.),M),c3(38.,166.,148.),Y), sand=mix(mix(c3(206.,146.,116.),c3(168.,208.,186.),M),c3(118.,212.,164.),Y);
    vec3 w=mix(mix(deep,mid,smoothstep(.02,.45,q)),shal,smoothstep(.40,.95,q));
    vec2 bw=W+.10*vec2(fbm(wp*3.+t*.5),fbm(wp*3.+9.-t*.45)); vec2 fo2=vec2(fbm(wp*vec2(7.,10.)+t*.35),fbm(wp*vec2(7.,10.)+40.-t*.3)); float weed=smoothstep(.52,.66,fbm(bw*vec2(2.6,3.4)+11.)); w=mix(w,mix(deep,mid,.55),weed*.55*smoothstep(.3,.7,q)); // meadows of posidonia
    vec2 cw=bw*vec2(5.6,7.6)+.5*fo2; float net=smoothstep(.80,.98,ridge(cw+vec2(t*.20,-t*.14)))+.7*smoothstep(.80,.98,ridge(cw*1.83+vec2(-t*.17,t*.19)+4.)); net*=.35+1.1*smoothstep(.35,.65,noise(cw*.45+7.-t*.05)); w=mix(w,sand,clamp(net,0.,1.)*smoothstep(.36,.85,q)*(1.-.6*weed)*(.38+.50*Y)); // light playing on the bottom
    // small waves: a bright side that holds the sky, a dark side that lets you see down
    float r1=fbm(vec2(wp.x*2.1+.4*wp.y,wp.y*6.5+t*.55)), r2=fbm(vec2(wp.x*5.5-.5*wp.y,wp.y*17.+t*.9)), r=.58*r1+.42*r2, slope=smoothstep(.0,.35,d);
    w=mix(w,w*.70,smoothstep(.50,.36,r)*.75); vec3 mirror=skyc(clamp(.10+d*.55,0.,1.));
    float crest=smoothstep(.555,.66,r+.05*(noise(wp*vec2(9.,34.)+t)-.5)); w=night(w); w=mix(w,mirror,mix(.62,.05,smoothstep(0.,.55,d))); w=mix(w,mix(mirror,vec3(1.),.12*Y),crest*mix(.55,.40,slope)); w=mix(w,mix(mirror,vec3(1.),.35*Y),smoothstep(.66,.72,r+.05*(noise(wp*vec2(9.,34.)+t)-.5))*.35*slope);
    float lines=smoothstep(.90,.985,ridge(vec2(wp.x*1.7+.7*wp.y,wp.y*5.2+t*.45)))*smoothstep(.42,.62,noise(vec2(wp.x*1.3,wp.y*2.4)+9.+t*.08)); w=mix(w,mix(mirror,vec3(1.),.30*Y),lines*slope*.42);
    float road=exp(-pow((p.x-sun.x+.02*sin(z*3.))/(.05+.16*d),2.))*U*gold; w=mix(w,c3(255.,196.,112.),smoothstep(.62,.72,r*.62+road*.36)*road*smoothstep(.75,.2,d)); w+=c3(140.,54.,16.)*road*.25*smoothstep(.8,.1,d);
    // foam: a hem along the stones, lace that drifts away from them, crumbs
    float surge=.5+.5*sin(t*.8+P.x*4.), fo=fbm(P*vec2(22.,46.)+vec2(t*.16,-t*.22))-.5, fi=fbm(P*vec2(64.,140.)+vec2(t*.2,-t*.4))-.5, drift=smoothstep(.47,.63,fbm(W*vec2(1.1,1.5)+vec2(t*.03,-t*.02)+2.));
    float e1=n+.40*fo+.12*fi-(.99-.16*surge), reach=n+.30*drift+.25*fo-.50; vec2 cell=P*vec2(26.,56.)+vec2(t*.10,-t*.12)+1.9*fo+.9*fi; float hole=abs(noise(cell)-.5)+.45*abs(noise(cell*2.1+5.)-.5);
    w=mix(w,foamS,smoothstep(.20,.10,hole)*smoothstep(-.05,.22,reach)*.80); w=mix(w,foamL,smoothstep(.13,.05,hole)*smoothstep(.02,.30,reach)*.85); w=mix(w,foamS,smoothstep(-.05,-.01,e1)*(.40+.45*smoothstep(.16,.05,hole))); w=mix(w,foamL,smoothstep(0.,.08,e1+.1*fi));
    vec2 cr=vec2(p.x*46.+t*.03,p.y*92.-t*.02)+.8*fo, ci=floor(cr), co=cr-ci-.5-.3*(vec2(hash(ci),hash(ci+7.))-.5); float ch=hash(ci+3.); w=mix(w,foamL,step(.62,ch)*smoothstep(.0,.05,.05+.22*fract(ch*17.)*fract(ch*31.)-length(co*vec2(.8,1.1))+.10*fi)*smoothstep(.10,.40,d)*smoothstep(.50,.62,fbm(W*vec2(.9,1.6)+vec2(t*.02,5.)))*.85);
    for(int i=0;i<9;i+=2){ float k=float(i), x=.02+.27*fract(k*.618+.13*hash(vec2(k,2.))); w+=c3(255.,176.,90.)*.10*N*exp(-pow((p.x-x+.004*sin(z*9.+t+k))/.004,2.))*smoothstep(.16,.0,d)*step(.5,r+.08); }
    w=mix(w,night(mix(c3(28.,24.,52.),c3(6.,52.,76.),max(Y,.5*M))),smoothstep(.40,.0,p.y/H)*.62);
    col=w;
  }
  // granite, lichen and scrub
  vec3 g; { float dir=mix(K0.r,K0.g,M)*S, amb=K1.r, t=.04+.30*amb+.72*dir*(.55+.45*amb), low=max(gold,0.);
    vec3 r0=mix(mix(c3(30.,22.,46.),c3(62.,60.,98.),M),c3(56.,52.,76.),Y), r1=mix(mix(c3(74.,42.,70.),c3(124.,104.,134.),M),c3(112.,94.,100.),Y), r2=mix(mix(c3(160.,72.,76.),c3(206.,150.,144.),M),c3(184.,142.,112.),Y), r3=mix(mix(c3(244.,132.,78.),c3(248.,192.,164.),M),c3(236.,194.,146.),Y), r4=mix(mix(c3(255.,198.,132.),c3(255.,232.,208.),M),c3(255.,234.,200.),Y);
    float tt=t*1.06; g=ramp5(r0,r1,r2,r3,r4,.08+.80*tt); g=mix(g,ramp5(r0,r1,r2,r3,r4,.52*tt),step(speck,pow(clamp(1.-tt*1.15,0.,1.),1.6))*.42); g=mix(g,r4,step(speck2,pow(clamp(tt*1.25-.30,0.,1.),2.))*.36);
    vec3 li=mix(c3(188.,84.,34.),c3(208.,116.,36.),Y); g=mix(g,li*(.25+.95*tt),K1.g*.75);
    vec3 s0=mix(mix(c3(20.,20.,34.),c3(38.,54.,70.),M),c3(22.,36.,38.),Y), s1=mix(mix(c3(44.,40.,46.),c3(62.,84.,88.),M),c3(40.,60.,48.),Y), s2=mix(mix(c3(104.,74.,56.),c3(112.,124.,110.),M),c3(80.,102.,62.),Y), s3=mix(mix(c3(220.,134.,76.),c3(192.,180.,148.),M),c3(156.,168.,102.),Y);
    vec3 s=ramp5(s0,s1,s2,mix(s2,s3,.5),s3,dir*amb*1.6+.05); g=mix(g,s,step(.5,K1.a)); float stone=1.-step(.5,K1.a);
    g=night(g)*mix(vec3(1.),vec3(.62,.55,.66),N); float foot=(1.-K0.b)*.16, su=.5+.5*sin(T*.8+P.x*4.), wa=.003+.009*su*(.3+.9*noise(vec2(P.x*30.,T*.45))+.5*noise(vec2(P.x*90.,T*.7)));
    float fw=fbm(P*vec2(30.,60.)+vec2(0.,-T*.3))-.5; g=mix(g,mix(foamS,foamL,smoothstep(-.10,.12,fw+.10-.16*smoothstep(0.,wa,foot))),smoothstep(wa+.0016,wa-.0008,foot+.010*fw)*step(.001,K0.b)*stone); }
  col=mix(col,g,K0.a);
  col=mix(col,night(c3(10.,20.,42.)),smoothstep(.15,.0,p.y)*mix(.72,.20,smoothstep(.45,.95,p.x)));
  col=mix(col,${NIGHT},smoothstep(.80,1.,p.y));
  { float gr=(speck+speck2-1.); float lum=dot(col,vec3(.3,.6,.1)), keep=smoothstep(1.,.86,p.y)*.75+.25; col*=1.+gr*.12*keep*(1.-.55*lum); }
  gl_FragColor=vec4(col,1.); }`;

  const BEAST = COMMON + `
uniform vec4 at; uniform vec3 pose; uniform vec2 sun; uniform float T, M, N, S, Y; uniform vec3 L; // at: where it stands and how large; pose: head down, ear, tail
${RAMP}
float pill(vec3 p,vec3 a,vec3 b,float r,float s){ vec3 q=p-a, e=b-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(r,s,h); }
float egg(vec3 p,vec3 r){ float k=length(p/r), m=length(p/(r*r)); return k*(k-1.)/max(m,1e-4); }
float join(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
vec2 turn(vec2 v,float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
float part; // what was nearest: 0 coat, 1 legs, 2 horns
float goat(vec3 p){
  p.xz=turn(p.xz,.30); vec3 o=vec3(p.xy,abs(p.z)); // it stands a little towards us
  float d=egg(p-vec3(.03,.575,0.),vec3(.34,.165,.145)); d=join(d,egg(p-vec3(.21,.600,0.),vec3(.165,.170,.135)),.05); d=join(d,egg(p-vec3(-.19,.570,0.),vec3(.150,.180,.125)),.06); d=join(d,egg(p-vec3(.04,.470,0.),vec3(.25,.115,.125)),.05);
  vec2 s=vec2(-.25,.665), n1=s+turn(vec2(-.175,.125),pose.x*1.42), hd=turn(vec2(-.128,-.112),pose.x*.62); // the neck swings down to graze
  d=join(d,pill(p,vec3(s,0.),vec3(n1,0.),.105,.066),.07);
  vec3 h0=vec3(n1,0.); vec2 u=normalize(hd), v=vec2(u.y,-u.x);
  d=join(d,pill(p,h0,h0+vec3(hd,0.),.062,.034),.03);
  d=min(d,pill(p,h0+vec3(hd*.80,0.),h0+vec3(hd*.74+vec2(.012,-.120),0.),.022,.004)); // beard
  d=join(d,pill(o,h0+vec3(v*.030-u*.030,.045),h0+vec3(-u*.085-v*(.020-.06*pose.y),.135),.020,.009),.010); // ears, held out to the sides
  vec2 k=h0.xy+v*.050-u*.004, a1=k+v*.075-u*.030, a2=a1+v*.055-u*.070, a3=a2+v*.010-u*.090; // horns that sweep back
  float hn=min(pill(o,vec3(k,.024),vec3(a1,.040),.024,.020),min(pill(o,vec3(a1,.040),vec3(a2,.062),.020,.014),pill(o,vec3(a2,.062),vec3(a3,.098),.014,.004)));
  d=join(d,pill(p,vec3(.350,.690,0.),vec3(.410,.735+.04*pose.z,.03*pose.z),.034,.014),.02);
  float gf=at.z, gr=at.w, a=p.z>0.?1.:-1., lg; // each leg finds the stone
  lg=pill(o,vec3(-.205,.46,.066),vec3(-.210-.025*a,.24,.070),.062,.031); lg=min(lg,pill(o,vec3(-.210-.025*a,.24,.070),vec3(-.215-.045*a,.022+gf,.070),.028,.026));
  lg=min(lg,pill(o,vec3(.235,.50,.066),vec3(.305-.035*a,.26,.074),.094,.034)); lg=min(lg,pill(o,vec3(.305-.035*a,.26,.074),vec3(.270-.055*a,.022+gr,.074),.030,.026));
  float all=join(d,lg,.03); part=hn<all?2.:lg<d?1.:0.; return min(all,hn); }
void main(){
  vec2 p=(gl_FragCoord.xy/R.y-at.xy)/G; float px=1./(R.y*G); vec3 col; const float SZ=${GOAT.size.toFixed(4)};
  p/=SZ; px/=SZ; if(abs(p.x)>.75||p.y<-.12||p.y>1.25) discard;
  float s=.4, best=1e3; vec3 hit; for(int i=0;i<44;i++){ vec3 q=vec3(p,s); float d=goat(q); if(d<best){ best=d; hit=q; } if(d<.001||s<-.4) break; s-=max(d*.9,.002); }
  float m=smoothstep(px*.9,-px*.3,best-.001); vec2 dot0=floor(gl_FragCoord.xy/max(1.,D*.95)); float speck=hash(dot0+.5), speck2=hash(dot0+91.5);
  if(m<.01) discard;
  goat(hit); float what=part; vec2 e=vec2(.004,-.004); vec3 n=normalize(e.xyy*goat(hit+e.xyy)+e.yyx*goat(hit+e.yyx)+e.yxy*goat(hit+e.yxy)+e.xxx*goat(hit+e.xxx));
  hit.xz=turn(hit.xz,.30); float fur=fbm(hit.xy*vec2(26.,44.)+3.)-.5, lit=clamp(dot(n,L)+.35*fur,0.,1.)*S, sky=.35+.40*n.y+.25*n.z, edge=pow(clamp(1.-n.z,0.,1.),2.5)*clamp(dot(n.xy,L.xy)+.25,0.,1.)*S;
  float pale=smoothstep(.05,-.05,egg(hit-vec3(-.33,.70,0.),vec3(.12,.10,.3))+.16*fur)+smoothstep(.04,-.05,egg(hit-vec3(-.19,.47,0.),vec3(.12,.10,.3))+.18*fur)+.8*smoothstep(.03,-.03,egg(hit-vec3(-.15,.60,0.),vec3(.05,.16,.3))+.18*fur); pale=clamp(pale,0.,1.)*step(what,.5)*step(.36,hit.y);
  vec3 coat=mix(c3(66.,50.,50.),c3(206.,184.,156.),pale); if(what>.5) coat=mix(coat,c3(40.,33.,38.),.7); if(what>1.5) coat=c3(150.,118.,94.);
  float gold=(1.-Y)*(1.-M); vec3 sunc=mix(mix(c3(255.,140.,76.),c3(255.,206.,176.),M),c3(255.,238.,208.),Y), skyl=mix(mix(c3(120.,80.,110.),c3(130.,136.,180.),M),c3(120.,146.,180.),Y);
  col=coat*(sunc*lit*1.25+skyl*sky*.62)+sunc*edge*.34+skyl*.035; col=mix(col,vec3(0.),step(speck,.30*(1.-lit))*.18); col=night(col)*mix(vec3(1.),vec3(.40,.38,.52),N);
  col*=1.+(speck+speck2-1.)*.12; gl_FragColor=vec4(col*m,m); }`;

  const compile = (gl, source, corners = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}') => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const cache = {};
    return { program, at: name => cache[name] ??= gl.getUniformLocation(program, name) };
  };

  const paint = (canvas, morning, density) => {
    const opens = morning ? OPENS.morning : OPENS.dusk;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) throw Error('no WebGL');
    const most = gl.getExtension('EXT_blend_minmax');
    const stone = compile(gl, STONE), scrub = compile(gl, SCRUB), sea = compile(gl, morning ? COVE : SEA), beast = morning && compile(gl, BEAST), stars = compile(gl, STAR[1], STAR[0]), horizon = morning ? .47 : .5;
    const load = values => { const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW); return buffer; };
    const sky = STARS.match(/.{7}/g).flatMap(star => {
      const [a, b, c, d, e, f, g] = [...star].map(x => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(x));
      return [(a * 4096 + b * 64 + c) / 262143 * TURN, ((d * 64 + e) / 4095 - .5) * Math.PI, f / 9 - 1.5, g * 2.2 / 63 - .3];
    });
    const lights = load(sky), sheet = load([-1, -1, 3, -1, -1, 3]);
    const use = (buffer, size) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); };
    gl.enableVertexAttribArray(0); use(sheet, 2);
    const layers = [0, 1].map(() => gl.createTexture()), frames = [0, 1].map(() => gl.createFramebuffer());
    let w = 0, h = 0, budget = 3.4e6, set = 0, arc = 0, late = 0, stand = [0, 0, 0, 0], G = 1; // late: hours later in the night, so that on a narrow screen Orion and Taurus stand below the name; set: where the sun meets the sea; arc: half the width of its way

    const carve = (wide, g, low, shift = 0) => {
      const place = (x, y, left) => [left ? x * g - .12 * (1 - g) / .44 + (morning ? Math.min(0, wide - 1.38) : 0) : wide - x * g + shift, low + (y - low) * g];
      const within = (x0, y0, x1, y1) => { const X = Math.max(0, Math.floor(x0 * h)), Y = Math.max(0, Math.floor(y0 * h)); gl.scissor(X, Y, Math.max(0, Math.min(w, Math.ceil(x1 * h)) - X), Math.max(0, Math.min(h, Math.ceil(y1 * h)) - Y)); };
      const all = [...(morning ? SUMMIT : RIGHT).map((s, i) => ({ seed: 1.7 + i * 2.3, ...s })), ...(morning ? REEF : LEFT).map((s, i) => ({ seed: 40.3 + i * 3.1, ...s, left: true }))];
      const rad = Math.PI / 180, load = s => {
        const k = s.size * g, dir = s.flip ? -1 : 1, [ox, oy] = place(s.x, s.y, s.left), water = low + (s.water - low) * g, lean = (s.lean || 0) * rad, A = new Float32Array(56), B = new Float32Array(56), V = new Float32Array(126);
        let x0 = 9, x1 = -9, y1 = -9, reach = 0;
        FORMS[s.form].forEach(([x, y, z, a, b, c, turn, soft, kind = 0, swing = 0], i) => {
          x *= (s.wide || 1) * dir; a *= s.wide || 1;
          const X = ox + k * (x * Math.cos(lean) - y * Math.sin(lean)), Y = oy + k * (x * Math.sin(lean) + y * Math.cos(lean)), t = turn * rad * dir + lean, co = Math.cos(t), si = Math.sin(t), cy = Math.cos(swing * rad * dir), sy = Math.sin(swing * rad * dir);
          A.set([X, Y, z * k, kind], i * 4); B.set([a * k, b * k, c * k, soft * k], i * 4); V.set([co * cy, -si, co * sy, si * cy, co, si * sy, -sy, 0, cy], i * 9);
          if (kind % 2 === 0) { const ex = k * Math.hypot(a * co, b * si), ey = k * Math.hypot(a * si, b * co); x0 = Math.min(x0, X - ex); x1 = Math.max(x1, X + ex); y1 = Math.max(y1, Y + ey); reach = Math.max(reach, k * (Math.abs(z) + c)); }
        });
        const { at } = stone;
        gl.uniform4fv(at('A'), A); gl.uniform4fv(at('B'), B); gl.uniformMatrix3fv(at('V'), false, V);
        gl.uniform1f(at('wl'), water); gl.uniform1f(at('seed'), s.seed); gl.uniform1f(at('S'), k); gl.uniform1f(at('wear'), s.wear ?? 1); gl.uniform1f(at('moss'), s.moss || 0); gl.uniform3f(at('O'), ox / k - (s.left ? s.x : 1.6 - s.x) / s.size, oy / k - s.y / s.size, 0); gl.uniform1f(at('reach'), reach * 1.15 + .02 * g);
        const [angle, spacing, strength] = s.joints; gl.uniform4f(at('J'), Math.cos(angle * rad), Math.sin(angle * rad), spacing, strength);
        return { x0, x1, y1, water, pad: .03 * g, reach };
      };
      const onto = i => gl.bindFramebuffer(gl.FRAMEBUFFER, frames[i]);
      gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.useProgram(stone.program);
      onto(0); if (most) gl.blendEquation(most.MAX_EXT); gl.blendFunc(gl.ONE, most ? gl.ONE : gl.ONE_MINUS_SRC_COLOR); gl.uniform1f(stone.at('Q'), 4);
      for (const s of all) if (s.form) { const b = load(s); within(b.x0 - .17 * g, b.water - .10 * g - b.reach * .3, b.x1 + .17 * g, b.water + .10 * g + b.reach * .3); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.blendEquation(gl.FUNC_ADD);
      for (const s of all) {
        if (s.scrub) {
          const [x, y, a, b] = s.scrub, [X, Y] = place(x, y, s.left); gl.useProgram(scrub.program); gl.uniform4f(scrub.at('A0'), X, Y, a * g, b * g); gl.uniform1f(scrub.at('seed'), s.seed);
          within(X - a * g * 1.6, Y - b * g * 1.6, X + a * g * 1.6, Y + b * g * 1.6); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          for (const i of [0, 1]) { onto(i); gl.uniform1f(scrub.at('Q'), i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
          gl.useProgram(stone.program); continue;
        }
        const b = load(s), q = v => gl.uniform1f(stone.at('Q'), v);
        within(b.x0 - .07 * g, b.water - b.reach * .3, b.x1 + .09 * g, b.y1 + .07 * g); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE);
        onto(0); q(2); gl.drawArrays(gl.TRIANGLES, 0, 3); onto(1); q(3); gl.drawArrays(gl.TRIANGLES, 0, 3);
        within(b.x0 - b.pad, b.water - b.reach * .3, b.x1 + b.pad, b.y1 + b.pad);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); onto(0); q(0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); onto(1); q(1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (morning) { // feel for the top of the summit under the goat's feet
        const [x] = place(GOAT.x, 0), column = new Uint8Array(h * 4), top = dx => { onto(0); gl.readPixels(Math.min(w - 1, Math.max(0, Math.round((x + dx * GOAT.size * g) * h))), 0, 1, h, gl.RGBA, gl.UNSIGNED_BYTE, column); let y = h - 1; while (y > 0 && column[y * 4 + 3] < 128) y--; return y / h; };
        const front = (top(-.24) + top(-.20)) / 2, rear = (top(.26) + top(.31)) / 2, base = (front + rear) / 2; stand = [x, base, (front - base) / g / GOAT.size, (rear - base) / g / GOAT.size];
      }
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const layout = () => {
      const box = canvas.getBoundingClientRect(), dpr = density || Math.min(devicePixelRatio || 1, 2);
      const k = dpr * Math.min(1, Math.sqrt(budget / (box.width * box.height * dpr * dpr)));
      const W = Math.round(box.width * k), Y = Math.round(box.height * k);
      if ((W === w && Y === h) || !W || !Y) return;
      w = canvas.width = W; h = canvas.height = Y;
      const wide = w / h, g = morning ? Math.min(1, Math.max(.74, .30 + wide * .56)) : Math.min(1, Math.max(.56, .30 + wide * .56)), low = .17; // on a narrow screen the rocks shrink towards the foot of the picture
      late = wide < 1 ? .6 : 0; set = wide * (wide < 1 ? .40 : .55); arc = wide * (wide < 1 ? .07 : .11);
      G = g; gl.viewport(0, 0, w, h);
      for (const { program, at } of [stone, scrub, stars, beast, sea].filter(Boolean)) {
        gl.useProgram(program); gl.uniform2f(at('R'), w, h); gl.uniform1f(at('G'), g); gl.uniform1f(at('D'), Math.max(k, .85));
        gl.uniform2f(at('eve'), morning ? wide - .85 * g : set, horizon + (morning ? .05 : .024)); gl.uniform2f(at('morn'), morning ? wide - 1.3 : set - arc * 2, horizon + (morning ? 1.0 : .7));
      }
      const E = new Float32Array(16); SPRAY.forEach(([x, y, size, seed], i) => E.set([x < 0 ? wide + x * g : x * g, low + (y - low) * g, size * g, seed], i * 4));
      gl.uniform1f(sea.at('H'), horizon); gl.uniform1f(sea.at('X0'), set); gl.uniform4fv(sea.at('E'), E); gl.uniform1i(sea.at('K'), 0); gl.uniform1i(sea.at('K2'), 1);
      gl.useProgram(stars.program); gl.uniform1f(stars.at('H'), horizon); gl.uniform1f(stars.at('X1'), Math.max(set, .34)); gl.uniform1f(stars.at('F'), morning ? 1 : 0); gl.uniform1i(stars.at('K'), 0);
      const words = [...canvas.parentNode.querySelectorAll('h1, h2, .mail, .links')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }), unit = box.height;
      if (words.length) gl.uniform4f(stars.at('B'), (Math.min(...words.map(r => r.left)) - box.left) / unit, (box.bottom - Math.max(...words.map(r => r.bottom))) / unit, (Math.max(...words.map(r => r.right)) - box.left) / unit, (box.bottom - Math.min(...words.map(r => r.top))) / unit);
      layers.forEach((texture, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [name, value] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + name], gl[value]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frames[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      });
      carve(wide, g, low, morning ? Math.max(0, .10 - .25 * Math.max(0, wide - .46)) : 0);
    };
    return {
      draw(t) {
        if (!w) layout(); if (!w) return;
        const { east, height, ...light } = day(opens, t), { at } = sea, sun = [set - arc * (1 + east), horizon + height];
        if (morning) { light.Y = ease(.012, .066, height); light.M = ease(-.86, -.35, east); const up = Math.max(0, height); sun[1] = horizon + height + 9 * up * up; sun[0] = Math.max(w / h - .74, .13) - .9 * (sun[1] - horizon); } // it goes down between the hills and the headland, or behind the hills on a narrow screen
        gl.useProgram(sea.program); gl.uniform1f(at('T'), t); gl.uniform2f(at('sun'), ...sun);
        for (const name in light) gl.uniform1f(at(name), light[name]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (light.N >= .72) {
          const phase = (opens + t / DAY) % 1; // the stars are added over the finished picture, behind the rocks and the clouds
          gl.useProgram(stars.program); gl.uniform1f(stars.at('T'), t); gl.uniform1f(stars.at('N'), light.N); gl.uniform1f(stars.at('L'), (HOUR + late + (phase - .5) / .28 * TURNS) / 24 * TURN);
          use(lights, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, sky.length / 4); gl.disable(gl.BLEND); use(sheet, 2);
        }
        if (morning) {
          const { at } = beast, [x, y] = stand, hush = (a, b, every, off) => { const u = ((t + off) % every); return ease(0, a, u) * (1 - ease(b, b + a, u)); };
          gl.useProgram(beast.program); gl.uniform1f(at('T'), t); for (const name in light) gl.uniform1f(at(name), light[name]);
          gl.uniform4f(at('at'), ...stand); gl.uniform3f(at('pose'), .10 * Math.sin(t * .23) + .92 * hush(1.6, 7, 34, 14), Math.max(0, Math.sin(t * 7)) * hush(.2, 1.1, 9.7, 3), Math.sin(t * 16) * hush(.2, .9, 13.3, 6));
          const m = light.M, l = [-.62 * (1 - m) - .50 * m, .16 * (1 - m) + .62 * m, .34 * (1 - m) + .60 * m], n = Math.hypot(...l); gl.uniform3f(at('L'), ...l.map(v => v / n));
          const k = GOAT.size * G * h; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x * h - k), Math.floor(y * h - k * .3), Math.ceil(k * 2), Math.ceil(k * 1.7)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
        }
      },
      fit: layout,
      lighten() { if (budget > 7e5) { budget /= 2; layout(); } },
      cost(t) { const start = performance.now(); this.draw(t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - start; }, // reading a pixel back waits for the drawing to finish
      get size() { return [w, h]; },
    };
  };

  // Each painting moves only while it is on screen, and holds still for people who ask for less motion.
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), seas = [], button = document.querySelector('[data-pause]');
  let paused = calm.matches;
  const start = canvas => {
    let painter, visible = false, running = false, time = calm.matches && canvas.dataset.sea === 'morning' ? 14 : 2.4, last = 0, frames = 0, spent = 0;
    const open = () => {
      try { painter = paint(canvas, canvas.dataset.sea === 'morning'); painter.draw(time); canvas.classList.add('ready'); }
      catch (error) { console.warn('Showing a still picture of the sea:', error.message); canvas.replaceWith(Object.assign(new Image(), { src: canvas.dataset.still, alt: '' })); painter = null; }
    };
    const tick = now => {
      if (!painter || !visible || paused) { running = false; return; }
      requestAnimationFrame(tick);
      const gap = now - last; if (gap < 30) return; last = now; // about 30 drawings a second
      if (gap < 1500) time += gap / 1000; // real time, so the sun keeps its pace even when the browser draws rarely
      if (gap < 500) { frames++; spent += gap; }
      if (frames === 45) { if (spent / frames > 48 && painter.cost(time) > 20) painter.lighten(); frames = spent = 0; } // slow machine, not just a window in the background: paint fewer pixels
      painter.draw(time);
    };
    const wake = () => { if (visible && !paused && !running) { running = true; last = 0; requestAnimationFrame(tick); } };
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !painter) open(); wake(); }, { rootMargin: '15% 0px' }).observe(canvas);
    let settle; new ResizeObserver(() => { clearTimeout(settle); settle = setTimeout(() => { if (painter) { painter.fit(); painter.draw(time); } }, 140); }).observe(canvas); // sculpting takes a moment, so wait until the size settles
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); painter = null; });
    canvas.addEventListener('webglcontextrestored', () => { open(); wake(); });
    seas.push(wake);
  };
  const setPaused = value => { paused = value; if (button) button.textContent = paused ? 'Let the sea move' : 'Still the sea'; seas.forEach(wake => wake()); };
  document.querySelectorAll('canvas[data-sea]').forEach(start);
  if (button) { button.hidden = false; button.addEventListener('click', () => setPaused(!paused)); }
  calm.addEventListener('change', () => setPaused(calm.matches));
  setPaused(paused);
})();
