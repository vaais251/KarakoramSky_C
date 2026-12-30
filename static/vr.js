import * as THREE from './vendor/three.module.min.js'

// XR poses use metres. Keep the user's tracking origin at zero and move the
// landscape around it. Only a deliberate selection changes the viewpoint.
export async function present({renderer,session,terrain,sky,site,ground,onExit}){
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(70,1,.07,95000)
  const globe=sky.clone()
  globe.scale.setScalar(1040)
  scene.add(globe)
  const material=terrain.material.clone()
  const mountains=new THREE.Mesh(terrain.geometry,material)
  scene.add(mountains)
  const ray=new THREE.Raycaster(),direction=new THREE.Vector3()
  const controls=[],buttons=[]
  let aerial=false,closed=false
  function position(){
    const [x,y,z]=ground
    const angle=aerial?site.angle:Math.atan2(x,z)
    // In aerial mode the landscape becomes a room-sized relief model.
    const eye=aerial?new THREE.Vector3(Math.sin(angle)*site.range,site.level+3.4,Math.cos(angle)*site.range):new THREE.Vector3(x,y,z)
    material.uniforms.eye.value.copy(eye)
    mountains.rotation.y=-angle
    mountains.scale.setScalar(aerial?.55:1000)
    mountains.position.copy(eye).applyQuaternion(mountains.quaternion).multiplyScalar(-mountains.scale.x)
  }
  function button(text,x,width,action){
    const canvas=document.createElement('canvas')
    canvas.width=512
    canvas.height=144
    const ctx=canvas.getContext('2d')
    const texture=new THREE.CanvasTexture(canvas)
    texture.colorSpace=THREE.SRGBColorSpace
    const mat=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false})
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(width,.14),mat)
    panel.position.set(x,-.63,-1.6)
    panel.rotation.x=-.32
    panel.renderOrder=4
    function paint(label){
      ctx.clearRect(0,0,512,144)
      ctx.fillStyle='#063156'
      ctx.beginPath()
      ctx.roundRect(3,3,506,138,65)
      ctx.fill()
      ctx.lineWidth=5
      ctx.strokeStyle='#50daff'
      ctx.stroke()
      ctx.fillStyle='#ffffff'
      ctx.textBaseline='middle'
      ctx.textAlign='center'
      ctx.font='600 47px Arial'
      ctx.fillText(label,256,74)
      texture.needsUpdate=true
    }
    paint(text)
    panel.userData={action,paint}
    scene.add(panel)
    buttons.push(panel)
    return panel
  }
  const toggle=button('Aerial view',-.28,.52,()=>{
    aerial=!aerial
    position()
    toggle.userData.paint(aerial?'Ground view':'Aerial view')
  })
  button('Exit VR',.28,.52,()=>session.end())
  position()
  function intersect(controller){
    ray.set(controller.getWorldPosition(ray.ray.origin),direction.set(0,0,-1).transformDirection(controller.matrixWorld))
    return ray.intersectObjects(buttons,false)[0]
  }
  for(let i=0;i<2;i++){
    const controller=renderer.xr.getController(i)
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-1)]),
      new THREE.LineBasicMaterial({color:0x64e4ff,transparent:true,opacity:.86,depthTest:false}))
    line.renderOrder=6
    controller.add(line)
    const select=()=>intersect(controller)?.object.userData.action()
    controller.addEventListener('select',select)
    controls.push({controller,line,select})
    scene.add(controller)
  }
  function finish(){
    if(closed)return
    closed=true
    renderer.setAnimationLoop(null)
    renderer.xr.enabled=false
    for(const {controller,line,select} of controls){
      controller.removeEventListener('select',select)
      controller.remove(line)
      controller.removeFromParent()
      line.geometry.dispose()
      line.material.dispose()
    }
    for(const b of buttons){
      b.geometry.dispose()
      b.material.map.dispose()
      b.material.dispose()
    }
    material.dispose()
    onExit()
  }
  renderer.xr.enabled=true
  renderer.xr.setReferenceSpaceType('local')
  try{
    await renderer.xr.setSession(session)
    session.addEventListener('end',finish,{once:true})
    renderer.setAnimationLoop(()=>{
      buttons.forEach(b=>b.material.color.setHex(0xffffff))
      for(const {controller,line} of controls){
        if(!controller.visible)continue
        controller.updateMatrixWorld()
        const hit=intersect(controller)
        line.scale.z=hit?.distance||.32
        if(hit)hit.object.material.color.setHex(0x67edff)
      }
      renderer.render(scene,camera)
    })
  }catch(error){
    finish()
    throw error
  }
}
