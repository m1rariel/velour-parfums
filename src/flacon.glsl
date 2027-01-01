varying vec3 pos;
varying vec3 norm;
varying vec3 eye;
varying vec2 tex;
uniform vec3 tint;
uniform sampler2D garden;
uniform float finish;
uniform float level;

float band(float a, float b, float width) {
  return 1. - smoothstep(0., width, abs(a-b));
}

// Studio strip lights. The ridged metal and the glass share the same softboxes.
vec3 studio(vec3 r) {
  float u = atan(r.x,r.z);
  float v = r.y;
  float k = .02 + .23*band(u,.45,1.1) + 1.4*band(u,-1.17,.43)
    + .8*band(u,1.43,.14) + .9*band(u,2.55,.48)
    + .38*band(u,-.45,.15) + .8*band(u,-2.6,.16)
    + .6*band(v,.8,.2) + .5*band(v,-.87,.09);
  return vec3(k,k*.94,k*.83);
}

void main() {
  vec3 n = normalize(norm);
  vec3 e = normalize(eye);
  vec3 r = reflect(-e,n);
  float f = pow(1.-abs(dot(e,n)),3.);
  vec3 light = studio(r);
  vec3 gold = vec3(1.,.74,.35);
  if (finish > 0.) {
    float a = tex.x*6.283185*84.;
    float rib = finish == 2. ? (.5+.5*sin(a)*(1.-smoothstep(2.,4.,fwidth(a)))) : 0.;
    vec3 c = (light*1.28 + .13 + .018*sin(pos.y*172.) + .15*abs(n.y))*gold;
    c += vec3(.28,.29,.24)*smoothstep(.55,1.2,light.r);
    c *= 1.-.53*rib;
    c += .28*gold*pow(rib,6.);
    gl_FragColor = vec4(c,1.);
    return;
  }

  vec2 p = pos.xy;
  // Distances to the inner cavity and the polished outer rim.
  vec2 d = abs(p) - vec2(.985,1.175);
  float edge = .29 - (length(max(d,0.))+min(max(d.x,d.y),0.));
  float inner = edge-.135-.105*smoothstep(.62,1.33,-p.y);
  float wall = 1.-smoothstep(-.01,.014,inner);
  float meniscus = p.y-level-.035*exp(-24.*max(inner,0.));
  float fill = 1.-smoothstep(-.005,.008,meniscus);
  vec2 uv = vec2(.71,.5) + p*vec2(.17,.19) + r.xy*.14;
  uv.y += .16*exp(-13.*abs(inner)) - .08*band(meniscus,0.,.035);
  vec3 env = texture2D(garden,uv).rgb;
  vec3 glow = mix(vec3(1.,.74,.58),tint,.88);
  float caustic = pow(max(0.,1.-length((p-vec2(.57,-.91))*vec2(.69,.52))),2.);
  vec3 liquid = env*.4 + glow*(.21+caustic*1.25+.29*p.x*p.x);
  liquid += tint*band(inner,.075,.11)*.53;
  liquid *= 1.-.68*band(inner,.005,.056);
  // Refracted atomizer tube.
  float tube = p.x + .16 + .16*sin(p.y*1.4);
  liquid += .115*band(tube,.0,.021) - .08*band(tube,.023,.016);
  vec3 air = env*.64+vec3(.15,.075,.035)+.18*light;
  vec3 c = mix(air,liquid,fill);
  c += .56*gold*band(meniscus,.0,.015)-.13*band(meniscus,-.022,.018);
  c = mix(c,env*.56 + glow*.11 + light*.49,wall);
  c += (vec3(.8,.56,.39)+env*.35) * (
    .66*band(edge,.026,.024)+.34*band(edge,.077,.018)
    + .59*band(inner,-.036,.018)+.37*band(inner,.022,.009));
  c += light*(.15+.48*band(edge,.18,.115)+.7*f);
  c += vec3(1.,.93,.86)*(.56*band(p.x,-1.015,.038)+.23*band(p.x,.98,.022))
    *smoothstep(.01,.19,edge);
  c += vec3(.93,.77,.57)*(.49*band(p.y,-1.34,.038)+.31*band(p.y,1.31,.026));
  gl_FragColor = vec4(c,1.);
}
