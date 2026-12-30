import * as THREE from './vendor/three.module.min.js'

const dialog=document.querySelector('#explorer')
const find=q=>dialog.querySelector(q)
const world=find('.world')
const menu=[...dialog.querySelectorAll('[data-region]')]
const loading=find('.loading')
const headset=find('.headset'), options=find('.vr-info'), motion=find('.motion'), launch=find('.launch')
const notice=find('.vr-status')
let xr=null, sensor=null, sensorTimer=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const sites={
  k2:{name:'K2',coords:'35.88° N   76.52° E',span:31.71,angle:.41,level:6.6,range:10.5,journey:'k2-base-camp'},
  hunza:{name:'Rakaposhi',coords:'36.14° N   74.49° E',span:31.6,angle:3.42,level:5.3,range:11.6,journey:'hunza-rakaposhi'},
  fairy:{name:'Nanga Parbat',coords:'35.24° N   74.59° E',span:31.96,angle:2.97,level:5.8,range:11.8,journey:'fairy-meadows'},
  skardu:{name:'Skardu',coords:'35.30° N   75.63° E',span:63.88,angle:1.8,level:2.6,range:15.2,journey:'skardu-deosai'}
}
// Local kilometres east and south of the centre, followed by initial pitch.
const viewpoints=new Map([
  [sites.k2,[.65,9,.22]],[sites.hunza,[-4.9,-10.2,.26]],
  [sites.fairy,[.1,-11.7,.22]],[sites.skardu,[-.5,1.3,.10]]
])
const clamp=THREE.MathUtils.clamp
let renderer, mesh, site, heights, seq=0, frame, fly=false, fallback=false, last=0
const camera=new THREE.PerspectiveCamera(45,1,.04,140)
const scene=new THREE.Scene()
const target=new THREE.Vector3(), aim=new THREE.Vector3()
const pointers=new Map()
const view={yaw:0,tilt:.18,distance:10}, goal={...view}
const ray=new THREE.Raycaster()
let inside=false
const modes=document.createElement('div')
modes.className='modes'
const viewpoint=document.createElement('button')
viewpoint.className='fly'
viewpoint.textContent='Ground view'
const flight=document.createElement('button')
flight.className='fly'
flight.textContent='Fly around'
modes.append(viewpoint,flight)
find('.hint').before(modes)
const material=new THREE.ShaderMaterial({
 uniforms:{size:{value:32},ice:{value:0},eye:{value:new THREE.Vector3()},lightPhase:{value:1}},
 vertexShader:`
  varying vec3 p;
  varying vec3 n;
  varying float sun;
  attribute float light;
  void main(){
    p=position;
    n=normal;
    sun=light;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
 fragmentShader:`
  varying vec3 p;
  varying vec3 n;
  varying float sun;
  uniform float size;
  uniform float ice;
  uniform vec3 eye;
  uniform float lightPhase;
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  void main(){
    vec2 uv=p.xz+vec2(.33,.18)*p.y;
    float grit=noise(uv*38.)*.55+noise(uv*123.)*.3+noise(uv*372.)*.15-.5;
    float fissure=noise(uv*vec2(14.,7.))-.5;
    vec3 N=normalize(n);
    float slope=N.y+grit*.22+fissure*.14;
    float snow=smoothstep(4.65,5.3,p.y+grit*.35+ice*.3)
                 *smoothstep(.76,.92,slope+(p.y-5.)*.092);
    float light=max(0.,dot(N,normalize(vec3(-.85,.66,.31)))+grit*.24+fissure*.15)*sun;
    vec3 rock=mix(vec3(.07,.16,.26),vec3(.29,.31,.36),smoothstep(2.5,7.,p.y));
    rock=mix(rock,vec3(.22,.35,.27),smoothstep(.75,1.,slope)*(1.-smoothstep(2.55,3.9,p.y)));
    vec3 shade=mix(rock*.53,vec3(.27,.48,.73),snow);
    vec3 sunny=mix(rock*vec3(2.4,1.96,1.6),vec3(1.16,1.10,1.04),snow);
    vec3 col=mix(shade,sunny,pow(light,.82));
    col*=1.+(grit*.32+fissure*.14)*(1.-snow*.65);
    float dist=distance(eye.y>0.?eye:cameraPosition,p);
    float fog=smoothstep(4.,size*.94,dist)*.75;
    float edge=smoothstep(.375,.5,max(abs(p.x),abs(p.z))/size);
    col=mix(col,vec3(.61,.8,.98),fog);
    col=mix(col,vec3(.82,.914,1.),edge);
    if(lightPhase<1.){
      float crest=smoothstep(4.2,7.7,p.y+.7*fissure);
      float glow=smoothstep(.1,.85,light)*(.10+.9*crest);
      vec3 blue=mix(vec3(.025,.08,.17),vec3(.32,.58,.87),snow);
      vec3 frost=mix(blue*(.43+.68*light+.4*grit+.24*fissure),
                     mix(vec3(.95,.48,.28),vec3(1.2,.85,.61),snow),glow);
      frost+=vec3(.06,.12,.18)*smoothstep(3.,7.,p.y)*light;
      frost=mix(frost,vec3(.4,.61,.89),fog*.87);
      col=mix(mix(frost,vec3(.82,.75,.79),edge),col,lightPhase);
    }else if(lightPhase>1.){
      vec3 night=col*vec3(.14,.29,.57)+vec3(0.,.025,.07);
      night+=vec3(.14,.28,.36)*snow*max(0.,dot(N,vec3(.63,.3,-.45)));
      col=mix(col,mix(night,vec3(.12,.24,.43),edge),lightPhase-1.);
    }
    gl_FragColor=vec4(col,1.);
  }`
})
const sky=new THREE.Mesh(new THREE.SphereGeometry(80,36,24),new THREE.ShaderMaterial({
 uniforms:{lightPhase:{value:1},breeze:{value:0}},
 side:THREE.BackSide,depthWrite:false,
 vertexShader:`
 varying vec3 dir;
 void main(){
   dir=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 dir;
 uniform float lightPhase;
 uniform float breeze;
 float skyHash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
   q+=dot(q,q.yzx+19.19);
   return fract((q.x+q.y)*q.z);
 }
 float vapor(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(skyHash(i),skyHash(i+vec2(1.,0.)),f.x),
              mix(skyHash(i+vec2(0.,1.)),skyHash(i+vec2(1.)),f.x),f.y);
 }
 void main(){
   vec3 d=normalize(dir);
   float t=max(0.,d.y+.055);
   vec3 color=mix(vec3(.82,.914,1.),vec3(.22,.51,.78),smoothstep(.0,.24,t));
   color=mix(color,vec3(.01,.08,.20),smoothstep(.17,.57,t));
   if(lightPhase==1.){gl_FragColor=vec4(color,1.);return;}
   float latitude=d.y+.13;
   vec3 dawn=mix(vec3(1.,.71,.52),vec3(.31,.5,.77),smoothstep(-.045,.15,latitude));
   dawn=mix(dawn,vec3(.028,.09,.22),smoothstep(.09,.28,latitude));
   vec3 night=mix(vec3(.12,.24,.43),vec3(.005,.035,.11),smoothstep(-.12,.23,t));
   vec2 wind=vec2(dot(d.xz,vec2(.92,-.56))*6.+breeze*.027,d.y*32.);
   float cloud=vapor(wind)*.5+vapor(wind*2.14)*.27+vapor(wind*4.31)*.15+vapor(wind*9.93)*.08;
   dawn=mix(dawn,vec3(1.,.72,.61),smoothstep(.46,.82,cloud)*.55*(1.-smoothstep(.04,.28,latitude)));
   vec2 point=vec2(atan(d.x,d.z),asin(d.y))*310.;
   vec2 cell=floor(point);
   float star=fract(sin(dot(cell,vec2(18.3,71.9)))*4154.3);
   float sparkle=step(.976,star)*(1.-smoothstep(.02,.34,length(fract(point)-.5)));
   night+=sparkle*.93;
   dawn+=sparkle*smoothstep(.09,.28,latitude)*.48;
   color=mix(dawn,color,min(1.,lightPhase));
   color=mix(color,night,max(0.,lightPhase-1.));
   gl_FragColor=vec4(color,1.);
 }`
}))
scene.add(sky)

// Samples are unsigned elevations in metres, ordered west to east, north to south.
function buildTerrain(){
  const geometry=landscape(heights,site.span)
  material.uniforms.size.value=site.span
  material.uniforms.ice.value=site===sites.k2?1:0
  mesh=new THREE.Mesh(geometry,material)
  scene.add(mesh)
}
function landscape(heights,size){
  const geometry=new THREE.PlaneGeometry(size,size,511,511).rotateX(-Math.PI/2)
  const position=geometry.attributes.position
  const sunlight=new Float32Array(heights.length)
  for(let i=0;i<heights.length;i++){
    position.setY(i,heights[i]/1000)
    const x=i%512,z=i>>9
    let shade=1
    for(let dx=2;dx<Math.min(x,110);dx+=2){
      const y=z+Math.round(dx*.365)
      if(y>511)break
      const diff=heights[y*512+x-dx]-heights[i]-dx*size/511*775
      if(diff>0)shade=Math.min(shade,Math.max(.08,1-diff/125))
      if(shade<=.08)break
    }
    sunlight[i]=shade
  }
  geometry.setAttribute('light',new THREE.BufferAttribute(sunlight,1))
  geometry.computeVertexNormals()
  return geometry
}
function terrainHeight(x,z){
  const u=clamp((x/site.span+.5)*511,0,510.99), v=clamp((z/site.span+.5)*511,0,510.99)
  const i=Math.floor(v)*512+Math.floor(u)
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(heights[i],heights[i+1],u%1),
    THREE.MathUtils.lerp(heights[i+512],heights[i+513],u%1),v%1)/1000
}
function resize(){
  if(!renderer||!dialog.open||xr)return
  const w=world.clientWidth,h=world.clientHeight
  camera.aspect=w/h
  camera.fov=w<h?57:46
  camera.updateProjectionMatrix()
  renderer.setSize(w,h,false)
  wake()
}
function draw(t){
  frame=0
  if(!dialog.open||!mesh||xr)return
  const dt=clamp((t-last)/1000,.001,.06)
  last=t
  if(fly)goal.yaw+=dt*.16
  const factor=reduced?1:1-Math.exp(-dt*8)
  let more=fly
  for(const k in goal){
    view[k]+=(goal[k]-view[k])*factor
    if(Math.abs(goal[k]-view[k])>.0002)more=true
  }
  target.lerp(aim,factor)
  if(aim.distanceTo(target)>.001)more=true
  camera.fov=inside?view.distance:(camera.aspect<1?57:46)
  camera.updateProjectionMatrix()
  if(inside){
    camera.position.copy(target)
    if(sensor?.ready)camera.quaternion.copy(sensor.pose)
    else camera.lookAt(target.x-Math.sin(view.yaw)*Math.cos(view.tilt),
      target.y+Math.sin(view.tilt),target.z-Math.cos(view.yaw)*Math.cos(view.tilt))
    sky.position.copy(camera.position)
    renderer.render(scene,camera)
    if(more)wake()
    return
  }
  const radius=view.distance*Math.cos(view.tilt)
  const x=target.x+Math.sin(view.yaw)*radius,z=target.z+Math.cos(view.yaw)*radius
  let y=target.y+view.distance*Math.sin(view.tilt)
  // Keep both the camera and its line of sight above intervening ridges.
  for(let i=2;i<=24;i++){
    const f=i/24
    const ground=terrainHeight(target.x+(x-target.x)*f,target.z+(z-target.z)*f)
    if(f>.42)y=Math.max(y,target.y+(ground-target.y+.16)/f)
  }
  camera.position.set(x,y,z)
  camera.lookAt(target)
  sky.position.copy(camera.position)
  renderer.render(scene,camera)
  if(more)wake()
}
function wake(){if(!frame && dialog.open && mesh && !xr)frame=requestAnimationFrame(draw)}
function setFlight(state){
  fly=state
  flight.textContent=fly?'Pause':inside?'Pan 360°':'Fly around'
  flight.setAttribute('aria-pressed',fly)
  wake()
}
flight.onclick=()=>sensor?stopMotion():setFlight(!fly)
function reset(enter=false){
  stopMotion()
  inside=false
  viewpoint.textContent='Ground view'
  find('.hint').textContent='Drag to orbit · Double-click to focus · Pinch or scroll to zoom'
  setFlight(false)
  aim.set(0,site.level,0)
  Object.assign(goal,{yaw:site.angle,tilt:site===sites.skardu?.46:.17,distance:site.range})
  if(enter || reduced){
    Object.assign(view,goal)
    target.copy(aim)
    if(!reduced){view.yaw-=.25;view.distance*=1.23;view.tilt+=.14}
  }
  wake()
}
viewpoint.onclick=()=>{
  if(inside){reset(true);return}
  inside=true
  setFlight(false)
  viewpoint.textContent='Aerial view'
  find('.hint').textContent='Drag to look around · Pinch or scroll to zoom'
  const [x,z,tilt]=viewpoints.get(site)
  aim.set(x,terrainHeight(x,z)+.045,z)
  target.copy(aim)
  Object.assign(goal,{yaw:Math.atan2(x,z),tilt,distance:camera.aspect<1?76:62})
  Object.assign(view,goal)
  if(!reduced)world.animate([{opacity:.35},{opacity:1}],{duration:450})
  wake()
}
function zoom(factor){
  if(!sensor)setFlight(false)
  goal.distance=inside?clamp(goal.distance*factor,26,92):clamp(goal.distance*factor,2.8,site.span*.49)
  wake()
}
function rotate(dx,dy){
  stopMotion()
  setFlight(false)
  goal.yaw+=dx*(inside?.005:-.007)
  goal.tilt=clamp(goal.tilt+dy*.005,inside?-.55:-.12,1.46)
  wake()
}
world.onpointerdown=e=>{
  if(!mesh)return
  setFlight(false)
  world.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,e)
}
function gap(){
  const [a,b]=pointers.values()
  return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
}
world.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const prev=pointers.get(e.pointerId)
  const distance=pointers.size===2?gap():0
  pointers.set(e.pointerId,e)
  if(distance)zoom(clamp(distance/(gap()||1),.7,1.4))
  else rotate(e.clientX-prev.clientX,e.clientY-prev.clientY)
}
world.onpointerup=world.onpointercancel=world.onlostpointercapture=e=>pointers.delete(e.pointerId)
world.onwheel=e=>{
  if(!mesh)return
  e.preventDefault()
  zoom(Math.exp(clamp(e.deltaY,-120,120)*.0016))
}
world.ondblclick=e=>{
  if(!mesh||inside)return
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  const hit=ray.intersectObject(mesh)[0]
  if(!hit)return
  const {x,y,z}=hit.point
  if(Math.max(Math.abs(x),Math.abs(z))>site.span*.34)return
  aim.set(x,y+.4,z)
  goal.tilt=Math.max(goal.tilt,.3)
  zoom(.72)
}
dialog.onkeydown=e=>{
  if(!mesh||options.open||xr)return
  const action={ArrowLeft:()=>rotate(-22,0),ArrowRight:()=>rotate(22,0),ArrowUp:()=>rotate(0,20),ArrowDown:()=>rotate(0,-20),'+':()=>zoom(.8),'=':()=>zoom(.8),'-':()=>zoom(1.25)}[e.key]
  if(action){e.preventDefault();action()}
}
find('[data-tool=reset]').onclick=()=>reset()
find('[data-tool=plus]').onclick=()=>zoom(.75)
find('[data-tool=minus]').onclick=()=>zoom(1.33)
function dispose(){
  stopMotion()
  setFlight(false)
  if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh=null}
  cancelAnimationFrame(frame)
  frame=0
  pointers.clear()
}
dialog.addEventListener('close',()=>{seq++;if(options.open)options.close();xr?.end();dispose()})
addEventListener('resize',resize)
menu.forEach(b=>b.onclick=()=>start(b.dataset.region,material.uniforms.lightPhase.value))
export async function start(region,lightPhase=1){
  const version=++seq
  dispose()
  world.focus({preventScroll:true})
  site=sites[region]
  material.uniforms.lightPhase.value=sky.material.uniforms.lightPhase.value=lightPhase
  headset.hidden=modes.hidden=find('.tools').hidden=find('.hint').hidden=true
  menu.forEach(el=>el.setAttribute('aria-pressed',el.dataset.region===region))
  find('.hud h2').textContent=site.name
  find('.location').textContent=site.coords
  find('.related').href='/journeys/'+site.journey
  loading.textContent='Loading terrain…'
  if(!renderer && !fallback){
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
      world.append(renderer.domElement)
    }catch{fallback=true}
  }
  if(fallback){
    loading.textContent='Photo preview · 3D requires WebGL 2'
    world.style.background='center / cover url(/static/photos/'+region+'.webp)'
    return
  }
  renderer.clear()
  try{
    const response=await fetch('/static/terrain/'+region+'.bin')
    const samples=await response.arrayBuffer()
    if(version!==seq||!dialog.open)return
    if(!response.ok||samples.byteLength!==524288)throw new Error('Missing terrain')
    heights=new Uint16Array(samples)
    buildTerrain()
    headset.hidden=modes.hidden=find('.tools').hidden=find('.hint').hidden=false
    reset(true)
    resize()
    loading.textContent=''
  }catch{
    if(version===seq)loading.textContent='This terrain couldn’t load. Select a place to retry.'
  }
}
function stopMotion(){
  if(!sensor)return
  clearTimeout(sensorTimer)
  removeEventListener('deviceorientation',orient)
  sensor=null
  setFlight(false)
  find('.hint').textContent='Drag to look around · Pinch or scroll to zoom'
}
function orient(e){
  if(!sensor||e.alpha==null||e.beta==null||e.gamma==null)return
  const rad=Math.PI/180
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ'))
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2))
  const angle=screen.orientation?.angle??window.orientation??0
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-angle*rad))
  if(!sensor.ready){
    clearTimeout(sensorTimer)
    sensor.basis=new THREE.Quaternion().setFromEuler(new THREE.Euler(view.tilt,view.yaw,0,'YXZ')).multiply(q.clone().invert())
    sensor.ready=true
  }
  sensor.pose.copy(sensor.basis).multiply(q)
  wake()
}
find('.dismiss').onclick=()=>options.close()
find('.look').onclick=()=>{
  options.close()
  if(!inside)viewpoint.click()
  world.focus()
}
motion.onclick=async()=>{
  try{
    if(typeof DeviceOrientationEvent.requestPermission==='function' && await DeviceOrientationEvent.requestPermission()!=='granted'){
      notice.textContent='Motion access is off. You can still look around by dragging.'
      return
    }
    if(!options.open)return
    find('.look').click()
    setFlight(false)
    sensor={pose:new THREE.Quaternion(),ready:false}
    flight.textContent='Stop motion'
    find('.hint').textContent='Turn your phone to look around'
    addEventListener('deviceorientation',orient)
    sensorTimer=setTimeout(()=>{
      if(sensor&&!sensor.ready){
        stopMotion()
        find('.hint').textContent='No motion signal · Drag to look around'
      }
    },3500)
  }catch{notice.textContent='Your browser couldn’t start motion tracking. Use the 360° view instead.'}
}
headset.onclick=async()=>{
  stopMotion()
  setFlight(false)
  options.showModal()
  launch.hidden=true
  motion.hidden=!('DeviceOrientationEvent' in window && navigator.maxTouchPoints && isSecureContext)
  notice.textContent='Checking headset support…'
  let available=false
  try{available=await navigator.xr?.isSessionSupported('immersive-vr')}catch{}
  launch.hidden=!available
  notice.textContent=available?
    'Start at ground level. Look down slightly and point a controller at Aerial view or Exit VR. Select with the trigger.':
    'No WebXR headset detected. For immersive VR, open this site over HTTPS in a compatible headset browser. On this screen, drag to look around in 360°.'
}
launch.onclick=async()=>{
  if(!mesh||xr)return
  const version=seq
  let session
  launch.disabled=true
  try{
    session=await navigator.xr.requestSession('immersive-vr')
    if(version!==seq||!dialog.open){await session.end();return}
    xr=session
    const {present}=await import('./vr.js')
    if(version!==seq||!dialog.open){xr=null;await session.end();return}
    options.close()
    const [x,z]=viewpoints.get(site)
    await present({renderer,session,terrain:mesh,sky,site,
      ground:[x,terrainHeight(x,z)+.018,z],
      onExit:()=>{xr=null;resize();wake()}
    })
  }catch{
    if(session)await session.end().catch(()=>{})
    xr=null
    if(dialog.open){
      if(!options.open)options.showModal()
      notice.textContent='VR could not start. Check headset permissions and connection, or try the 360° view.'
      wake()
    }
  }finally{launch.disabled=false}
}

export { sites, landscape, material, sky }
