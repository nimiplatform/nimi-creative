import * as THREE from 'three'

const noise = `
float hash(vec2 p) {
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
 mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float fbm(vec2 p) {
 return .55*noise(p)+.26*noise(p*2.1)+.13*noise(p*4.35)+.06*noise(p*8.53);
}
`
const vertexShader = `
varying vec3 world;
void main(){
  world = (modelMatrix*vec4(position,1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}
`
const skyShader =
  noise +
  `
uniform float night;
varying vec3 world;
void main(){
 vec3 dir=normalize(world-cameraPosition);
 float h=max(0.,dir.y+.017);
 float west=smoothstep(-1.,.4,-dir.x);
 vec3 mist=mix(vec3( .67,.79,.81),vec3(1.,.71,.51),west);
 vec3 sky=mix(mist,vec3(.052,.297,.62),smoothstep(0.,.264,h));
 sky=mix(sky,vec3(.078,.185,.34)*exp(-8.*h)+vec3(.003,.011,.045),night);
 vec2 stars=dir.xy*278.;
 float star=step(.987,hash(floor(stars)))*(1.-smoothstep(0.,.24,length(fract(stars)-.5)));
 sky+=night*star*vec3(.63,.79,1.);
 vec2 cloud=dir.xz/(h+.06);
 float vapor=fbm(cloud*vec2(.74,1.1)+1.33)+.14*fbm(cloud*4.9);
 vec3 cream=mix(vec3(1.,.97,.82),vec3(1.,.74,.56),west);
 sky=mix(sky,mix(cream,vec3(.025,.076,.159),night),smoothstep(.51,.74,vapor)*smoothstep(.0,.092,h)*.83);
 float moon=distance(dir,normalize(vec3(-.46,.118,-.88)));
 sky+=night*vec3(.8,.94,1.)*(1.-smoothstep(.016,.017,moon)+.15*exp(-moon*13.));
 float theta=atan(dir.x,dir.z);
 float ridge=.012+.078*fbm(vec2(theta*9.,1.3))-.033*sin(theta*6.);
 vec3 farland=mix(vec3(.20,.39,.48),mist,.35+h*1.92);
 sky=mix(sky,mix(farland,vec3(.023,.062,.115),night),1.-smoothstep(ridge-.002,ridge+.001,h));
 float cape=.045*fbm(vec2(theta*21.,10.8))+.036*sin(theta*4.-1.);
 vec3 nearland=mix(vec3(.083,.225,.305),mist,.22+2.8*h);
 sky=mix(sky,mix(nearland,vec3(.011,.036,.082),night),1.-smoothstep(cape-.001,cape+.001,h));
 sky=mix(mix(vec3(.65,.78,.79),vec3(.048,.121,.23),night),sky,smoothstep(.0,.006,h));
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
}
`
const seaShader =
  noise +
  `
uniform sampler2D coast;
uniform sampler2D mirror;
uniform mat4 reflectView;
uniform float time;
uniform float night;
varying vec3 world;
void main(){
 vec3 eye=normalize(cameraPosition-world);
 vec2 p=world.xz;
 float dist=distance(cameraPosition,world);
 float t=time*.39;
 float surge=fbm(p*vec2(.83,1.35)+vec2(t*.24,t*.47));
 float ridge=noise(p*vec2(1.83,4.24)+t+surge*3.);
 float ripple=fbm(p*vec2(3.7,8.12)-vec2(-t,t*.45)+2.*surge);
 float wrinkle=noise(p*vec2(5.,19.)+ridge*1.2+t*.61);
 float swell=(.52*ridge+.28*ripple+.2*wrinkle-.5);
 vec2 waves=vec2(ripple-.5,swell);
 vec3 depths=texture2D(coast,(p+waves*.51)/32.+.5).rgb;
 float shelf=smoothstep(.004,.44,depths.g);
 vec3 foam=vec3(.77,.94,.90);
 vec3 sea=mix(vec3(.009,.136,.20),vec3(.033,.435,.41),shelf);
 sea*=.48+.93*surge+.62*swell;
 sea*=mix(vec3(1.),vec3(.2,.14,.246),night);
 foam*=mix(vec3(1.),vec3(.103,.228,.396),night);
 vec4 clip=reflectView*vec4(world,1.);
 vec2 uv=clip.xy/clip.w*.5+.5;
 vec2 reflected=clamp(uv+waves*vec2(.031,.14),.001,.999);
 vec3 reflection=texture2D(mirror,reflected).rgb;
 float fresnel=pow(clamp(1.-eye.y+.26*swell,0.,1.),3.);
 sea=mix(sea,reflection,.118+fresnel*.587);
 vec3 normal=normalize(vec3(.43*waves.x,1.,.57*waves.y));
 vec3 glint=reflect(-eye,normal);
 float highlight=pow(max(0.,dot(glint,normalize(vec3(-.81,.34,-.66)))),185.);
 sea+=mix(vec3(1.,.84,.61),vec3(.27,.58,1.)*.45,night)*highlight;
 float breaker=(depths.b+.18*depths.r)+.32*(ridge+ripple-.9);
 float wash=(1.-smoothstep(.33,.8,breaker))*smoothstep(.012,.15,breaker)*smoothstep(.04,.21,depths.r);
 sea=mix(sea,foam,wash*(.35+wrinkle*.6));
 sea+=foam*smoothstep(.82,.98,ridge*.45+wrinkle*.38+ripple*.17)*.44;
 sea=mix(sea,mix(vec3(.65,.78,.79),vec3(.048,.121,.23),night),smoothstep(44.,334.,dist));
 gl_FragColor=vec4(sea,1.);
 #include <colorspace_fragment>
}
`

export function makeCoast(scene: THREE.Scene, shore: THREE.Texture) {
  const night = { value: 0 }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: { night },
      vertexShader,
      fragmentShader: skyShader,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  )
  const camera = new THREE.PerspectiveCamera()
  const buffer = new THREE.WebGLRenderTarget(512, 256)
  const reflectView = new THREE.Matrix4()
  const uniforms = {
    night,
    time: { value: 0 },
    coast: { value: shore },
    mirror: { value: buffer.texture },
    reflectView: { value: reflectView },
  }
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(850, 850),
    new THREE.ShaderMaterial({ vertexShader, fragmentShader: seaShader, uniforms }),
  )
  water.rotation.x = -Math.PI / 2
  scene.add(sky, water)
  // Keep the reflected image when only wave phase changes.
  function reflect(renderer: THREE.WebGLRenderer, view: THREE.PerspectiveCamera, target: THREE.Vector3) {
    camera.copy(view)
    camera.position.y *= -1
    camera.up.y = -1
    camera.lookAt(target.x, -target.y, target.z)
    camera.updateMatrixWorld()
    reflectView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    water.visible = false
    renderer.setRenderTarget(buffer)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    water.visible = true
  }
  return { reflect, time: uniforms.time, night, buffer }
}
