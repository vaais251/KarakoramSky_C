import {routes, regionPins} from './routes.js'

const section=document.querySelector('.atlas')
const get=q=>section.querySelector(q)
const viewport=get('.terrain-map'), selector=get('#route-select'), slider=get('#route-progress')
const buttons=get('.stops'), markers=get('.map-markers'), play=get('.map-play')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
let route, position=0, playing=false, region=false, started=false
let shown=-1
let repaint=()=>{}, reset=()=>{}
const initial=new URLSearchParams(location.search).get('route')
if(Object.hasOwn(routes,initial))selector.value=initial

function pause(){
  playing=false
  play.classList.remove('playing')
  play.setAttribute('aria-label',position===route.length-1?'Replay route':'Play route')
}
function progress(n){
  position=clamp(n,0,route.length-1)
  slider.value=position
  const index=Math.floor(position)
  if(shown!==index){
    const text=(index+1)+' / '+route.length+'   ·   '+route[index][0]
    get('.map-player label').textContent=text
    slider.setAttribute('aria-valuetext',text)
    Array.from(buttons.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
    shown=index
  }
  if(position===route.length-1)pause()
  repaint()
}
function seek(n){
  pause()
  if(region)setMode(false)
  progress(n)
}
function setMode(flag){
  region=flag
  get('.map-mode').textContent=region?'Fit journey':'Show region'
  markers.replaceChildren()
  const pins=region?regionPins:route
  pins.forEach(([name,,,slug],index)=>{
    const pin=document.createElement('button')
    pin.textContent=name
    pin.onclick=()=>{
      if(region){selector.value=slug;choose()}
      else seek(index)
    }
    markers.append(pin)
  })
  reset()
}
function choose(){
  const option=selector.selectedOptions[0], data=option.dataset
  route=routes[option.value]
  get('.atlas-photo').src='/static/photos/'+data.photo+'.webp'
  get('.atlas-details small').textContent=data.kind+'  ·  '+route.length+' stops'
  get('.atlas-details h3').textContent=option.textContent
  get('.atlas-details p').textContent=data.season+'  ·  '+data.level
  get('.route-details').href='/journeys/'+option.value
  buttons.replaceChildren()
  route.forEach(([name],i)=>{
    const b=document.createElement('button')
    b.textContent=name
    b.onclick=()=>seek(i)
    buttons.append(b)
  })
  slider.max=route.length-1
  position=0
  shown=-1
  pause()
  setMode(false)
  progress(0)
  if(started&&!reduced)start()
}
function start(){
  if(position>=route.length-1)progress(0)
  playing=true
  play.classList.add('playing')
  play.setAttribute('aria-label','Pause route')
  repaint()
}
selector.onchange=choose
slider.oninput=()=>seek(+slider.value)
play.onclick=()=>playing?pause():start()
get('.map-back').onclick=()=>seek(Math.ceil(position)-1)
get('.map-next').onclick=()=>seek(Math.floor(position)+1)
get('.map-mode').onclick=()=>setMode(!region)
choose()

// Project WGS84 positions into the same zoom-8 Mercator crop as north.bin.
function coordinates([,lat,lon]){
  return [(lon+180)/360*65536-46046.5,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*32768-25433.5]
}
async function init(){
  const T=await import('./vendor/three.module.min.js')
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,1,3000)
  const lines=get('.lines'), ctx=lines.getContext('2d')
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  let renderer=null, relief=null, heights=null
  try{
    const response=await fetch('/static/terrain/north.bin')
    if(!response.ok)throw Error()
    heights=new Uint16Array(await response.arrayBuffer())
    if(heights.length!==768*640)throw Error()
    if(!gl)throw Error()
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
    viewport.prepend(canvas)
    const geometry=new T.PlaneGeometry(767,639,767,639).rotateX(-Math.PI/2)
    geometry.translate(383.5,0,319.5)
    const points=geometry.attributes.position
    for(let i=0;i<heights.length;i++)points.setY(i,heights[i]*.002)
    geometry.computeVertexNormals()
    const material=new T.ShaderMaterial({
      vertexShader:`
        varying vec3 p,n;
        void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec3 p,n;
        void main(){
          vec3 norm=normalize(n);
          float sun=dot(norm,normalize(vec3(-.64,.65,-.42)));
          float h=p.y*.5;
          vec3 tint=mix(vec3(.045,.29,.31),vec3(.15,.32,.49),smoothstep(1.9,4.1,h));
          tint=mix(tint,vec3(.73,.88,1.),smoothstep(4.55,6.15,h+.42*norm.y));
          vec3 color=tint*(.43+.68*max(0.,sun))+.075*sun;
          float contour=smoothstep(.91,1.,fract(h*2.));
          color+=vec3(.02,.05,.08)*contour;
          float edge=min(min(p.x,767.-p.x),min(p.z,639.-p.z));
          gl_FragColor=vec4(mix(vec3(.025,.09,.17),color,smoothstep(0.,35.,edge)),1.);
        }`
    })
    relief=new T.Mesh(geometry,material)
    scene.add(relief)
  }catch{
    heights=null
    renderer=null
    get('.map-help').textContent='Route diagram · 3D unavailable'
    viewport.classList.add('flat')
  }
  const vec=new T.Vector3()
  let width,height,focusX,focusZ,span,zoom=1,yaw=0,pitch=1,visible=false
  let frame=0,last=0,dirty=true,path=[],pins=[],trail=[],factor=1
  const samplesPerLeg=28
  const dpr=Math.min(1.5,devicePixelRatio)
  function resize(){
    width=viewport.clientWidth
    height=viewport.clientHeight
    lines.width=Math.floor(width*dpr)
    lines.height=Math.floor(height*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    if(renderer){
      renderer.setPixelRatio(Math.min(dpr,1400/width))
      renderer.setSize(width,height,false)
    }
    dirty=true
    repaint()
  }
  function elevation(x,z){
    if(!heights)return 0
    const u=clamp(x,0,766.99),v=clamp(z,0,638.99)
    const i=Math.floor(v)*768+Math.floor(u)
    const mix=T.MathUtils.lerp
    return mix(mix(heights[i],heights[i+1],u%1),mix(heights[i+768],heights[i+769],u%1),v%1)*.002*factor
  }
  function project([x,z]){
    vec.set(x,elevation(x,z),z).project(camera)
    return [(vec.x+1)*width/2,(1-vec.y)*height/2]
  }
  function updateCamera(){
    const points=(region?regionPins:route).map(coordinates)
    const extents=i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]
    const [x0,x1]=extents(0),[z0,z1]=extents(1)
    focusX=(x0+x1)/2
    focusZ=(z0+z1)/2
    const usableX=Math.max(width*.52,width-175), usableY=height-208
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))
    const scale=Math.min(usableX/Math.max(20,c*(x1-x0)+s*(z1-z0)),usableY/Math.max(32,(s*(x1-x0)+c*(z1-z0))*Math.sin(pitch)+14))
    span=width/(scale*zoom)
    factor=clamp(span/190,.64,2.4)
    if(relief)relief.scale.y=factor
    const v=span*height/width
    Object.assign(camera,{left:-span/2,right:span/2,top:v*.46,bottom:-v*.54})
    camera.updateProjectionMatrix()
    const distance=1000*Math.cos(pitch)
    camera.position.set(focusX+Math.sin(yaw)*distance,8*factor+1000*Math.sin(pitch),focusZ+Math.cos(yaw)*distance)
    camera.lookAt(focusX,8*factor,focusZ)
    camera.updateMatrixWorld()
    renderer?.render(scene,camera)
    const stops=route.map(coordinates)
    path=stops.map(project)
    // Smooth the transitions between approximate stops in map space, then
    // sample the relief again so the animated line follows camera rotation.
    const curve=new T.CatmullRomCurve3(stops.map(([x,z])=>new T.Vector3(x,0,z)),false,'catmullrom',.32)
    trail=curve.getPoints((path.length-1)*samplesPerLeg).map(p=>project([p.x,p.z]))
    pins=region?points.map(project):path
    dirty=false
  }
  function pointAt(t){
    const i=Math.floor(t), a=trail[i], b=trail[i+1]||a
    return a.map((v,j)=>v+(b[j]-v)*(t-i))
  }
  function pinLabels(){
    const taken=[]
    const priority=region?[0,1,2,3,4,5]:[Math.floor(position),0,route.length-1,...route.keys()]
    for(const i of new Set(priority)){
      const b=markers.children[i], [x,y]=pins[i]
      b.hidden=false
      const w=b.offsetWidth
      b.hidden=true
      if(x<0||x>width||y<0||y>height)continue
      const locations=[[x-w/2,y-42],[x-w-12,y-15],[x+12,y-15],[x-w/2,y+12],[x-w+4,y-44],[x-4,y+12]]
      for(const [left,top] of locations){
        if(left<4||left+w>width-4||top<52||top>height-118||(left+w>width-57&&top<165))continue
        if(taken.some(([l,t,r])=>left<r+5&&left+w>l-5&&Math.abs(top-t)<32))continue
        if(pins.some(([u,v])=>u>left-7&&u<left+w+7&&v>top-7&&v<top+36))continue
        b.hidden=false
        b.style.transform='translate('+left+'px,'+top+'px)'
        b.classList.toggle('here',!region&&i===Math.floor(position))
        taken.push([left,top,left+w])
        break
      }
    }
  }
  function draw(){
    ctx.clearRect(0,0,width,height)
    ctx.lineJoin='round'
    ctx.lineCap='round'
    function stroke(points,color,weight){
      ctx.beginPath()
      points.forEach(([x,y])=>ctx.lineTo(x,y))
      ctx.lineWidth=weight
      ctx.strokeStyle=color
      ctx.stroke()
    }
    const cursor=pointAt(position*samplesPerLeg)
    ctx.setLineDash([])
    stroke(trail,'#031427b5',6)
    ctx.setLineDash([5,6])
    stroke(trail,'#c3f4ff',2)
    ctx.setLineDash([])
    const passed=trail.slice(0,Math.floor(position*samplesPerLeg)+1).concat([cursor])
    ctx.shadowColor='#20dfff'
    ctx.shadowBlur=13
    stroke(passed,'#40f3ff',3.6)
    ctx.shadowBlur=0
    function dot([x,y],r,color){
      ctx.beginPath()
      ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fillStyle=color
      ctx.fill()
    }
    for(const p of pins){dot(p,6,'#052138');dot(p,4,'#c3f5ff')}
    dot(cursor,14,'#ffb95d63')
    dot(cursor,8,'#ffb65d')
    dot(cursor,4,'#fff')
  }
  let lastStop=-1
  function paint(now){
    frame=0
    if(!visible||document.hidden||document.querySelector('dialog[open]'))return
    const refresh=dirty
    if(dirty)updateCamera()
    const dt=Math.min(70,now-last)
    last=now
    if(playing)progress(position+dt/2200)
    if(refresh||lastStop!==Math.floor(position)){
      pinLabels()
      lastStop=Math.floor(position)
    }
    draw()
  }
  repaint=()=>{if(!frame&&visible)frame=requestAnimationFrame(paint)}
  function move(){
    dirty=true
    repaint()
  }
  reset=()=>{yaw=0;pitch=1.03;zoom=1;move()}
  function changeZoom(by){
    zoom=clamp(zoom*by,.55,3)
    move()
  }
  get('[data-cam=in]').onclick=()=>changeZoom(1.25)
  get('[data-cam=out]').onclick=()=>changeZoom(.8)
  get('[data-cam=reset]').onclick=reset
  let drag
  viewport.onpointerdown=e=>{
    if(e.target.closest('button')||!e.isPrimary)return
    viewport.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw,pitch}
  }
  viewport.onlostpointercapture=()=>{drag=null}
  viewport.onpointermove=e=>{
    if(!drag||!e.isPrimary)return
    yaw=drag.yaw-(e.clientX-drag.x)*.007
    pitch=clamp(drag.pitch+(e.clientY-drag.y)*.004,.45,1.52)
    move()
  }
  viewport.onkeydown=e=>{
    const keys={ArrowRight:()=>yaw+=.15,ArrowLeft:()=>yaw-=.15,ArrowUp:()=>pitch=Math.min(1.52,pitch+.12),ArrowDown:()=>pitch=Math.max(.45,pitch-.12),'+':()=>changeZoom(1.25),'-':()=>changeZoom(.8)}
    if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();move()}
  }
  document.addEventListener('visibilitychange',repaint)
  document.addEventListener('close',repaint,true)
  new ResizeObserver(resize).observe(viewport)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible&&!started){
      started=true
      if(!reduced&&position===0)start()
    }
    repaint()
  },{threshold:.2}).observe(viewport)
  resize()
  reset()
  get('.map-load').hidden=true
}
const observer=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return
  observer.disconnect()
  init().catch(()=>get('.map-load').textContent='Map unavailable. Explore the stops below.')
},{rootMargin:'320px'})
observer.observe(section)
