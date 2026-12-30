import * as THREE from './vendor/three.module.min.js'
import { sites, landscape, material, sky } from './terrain.js'

// This camera is independent of the full-screen and headset cameras.
export function createPreview(section, reduced) {
  const surface = section.querySelector('.land-scene')
  const pin = section.querySelector('.land-pin')
  const controls = section.querySelector('.land-controls')
  const hint = section.querySelector('.land-hint')
  const motion = section.querySelector('.land-motion')
  const cycle = section.querySelector('.cycle')
  const lights = [...section.querySelectorAll('[data-light]')]
  const dialog = document.querySelector('#explorer')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha:false, antialias:true })
  if (!context) return null

  const output = new THREE.WebGLRenderer({ canvas, context })
  const stage = new THREE.Scene()
  const lens = new THREE.PerspectiveCamera(42, 1, .05, 140)
  const stone = material.clone()
  const atmosphere = sky.clone()
  atmosphere.material = sky.material.clone()
  stage.add(atmosphere)
  const summit = new THREE.Vector3()
  const projection = new THREE.Vector3()
  let mountain, region, request, visible = false
  let phase = 0, light = 0, offset = 0, bearing = 0, time = 0
  let running = !reduced, frame = 0, previous = 0, progress = .5, travel = .5
  let cycling = false, elapsed = 0, selected = 0
  let drag = null, width, height
  const clamp = THREE.MathUtils.clamp
  const defaults = { k2:.5, hunza:3.42, fairy:2.97, skardu:1.8 }
  const ready = () => visible && !document.hidden && !dialog.open && mountain && !canvas.hidden
  function queue() {
    if (!frame && ready()) frame = requestAnimationFrame(paint)
  }
  function paint(now) {
    frame = 0
    if (!ready()) return
    if ((running || cycling) && now - previous < 32) { queue(); return }
    const dt = clamp((now - previous) / 1000, .001, .08)
    previous = now
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 8)
    if (running) time += dt
    if (cycling) {
      elapsed += dt
      light = 1 - Math.cos(elapsed * Math.PI / 16)
      if (selected !== Math.round(light)) markLight(Math.round(light))
    }
    phase += (light - phase) * ease
    bearing += (offset - bearing) * ease
    travel += (progress - travel) * ease
    const turn = defaults[region] + bearing + (travel - .5) * 1.7 + .46 * Math.sin(time * .15)
    const size = sites[region].range * (1.02 + (.5 - travel) * .39 + .045 * Math.sin(time * .24))
    const altitude = region === 'skardu' ? 9 : summit.y + 1.1 + (.5 - travel) * 2.8
    lens.position.set(Math.sin(turn) * size, altitude, Math.cos(turn) * size)
    lens.lookAt(summit)
    lens.updateMatrixWorld()
    atmosphere.position.copy(lens.position)
    atmosphere.material.uniforms.breeze.value = time
    stone.uniforms.lightPhase.value = atmosphere.material.uniforms.lightPhase.value = phase
    output.render(stage, lens)
    projection.copy(summit).project(lens)
    pin.style.left = (projection.x + 1) * width / 2 + 'px'
    pin.style.top = (1 - projection.y) * height / 2 + 'px'
    if (running || cycling || Math.abs(light - phase) + Math.abs(offset - bearing) + Math.abs(travel - progress) > .001) queue()
  }
  function scroll() {
    if (!visible || !running) return
    const box = surface.getBoundingClientRect()
    progress = clamp((innerHeight - box.top) / (innerHeight + box.height), 0, 1)
    queue()
  }
  function resize() {
    width = surface.clientWidth
    height = surface.clientHeight
    if (!width || !height) return
    const compact = width <= 860
    lens.fov = compact ? 47 : 39
    lens.setViewOffset(width, height, compact ? 0 : -width * .21, height * (compact ? .11 : .17), width, height)
    output.setPixelRatio(Math.min(devicePixelRatio, 1.35, 1560 / width, Math.sqrt(1250000 / (width * height))))
    output.setSize(width, height, false)
    queue()
  }
  function setRunning(next) {
    running = next
    motion.classList.toggle('paused', !running)
    motion.title = running ? 'Pause orbit' : 'Play orbit'
    motion.setAttribute('aria-label', motion.title)
    // Freeze the current camera immediately, without jumping back on resume.
    if (!running) progress = travel
    scroll()
    queue()
  }
  motion.onclick = () => setRunning(!running)
  function markLight(index) {
    selected = index
    lights.forEach((b,i) => b.setAttribute('aria-pressed',i === index))
  }
  function setCycle(enabled) {
    cycling = enabled
    if (enabled) elapsed = Math.acos(1-clamp(phase,0,2))*16/Math.PI
    else light = selected
    cycle.setAttribute('aria-pressed', enabled)
    cycle.title = enabled ? 'Stop day to night' : 'Play day to night'
    cycle.setAttribute('aria-label', cycle.title)
    queue()
  }
  cycle.onclick = () => setCycle(!cycling)
  lights.forEach(button => button.onclick = () => {
    setCycle(false)
    light = Number(button.dataset.light)
    markLight(light)
    queue()
  })
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return
    drag = { id:event.pointerId, x:event.clientX, start:offset }
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointerover = event => {
    if (event.pointerType === 'mouse' && !drag) hint.style.opacity = 1
  }
  canvas.onpointermove = event => {
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    if (Math.abs(dx) < 3) return
    if (running) setRunning(false)
    hint.style.opacity = 0
    offset = drag.start - dx * 5 / width
    queue()
  }
  canvas.onlostpointercapture = () => { drag = null }
  section.addEventListener('keydown', event => {
    if (!mountain || !event.target.matches('[data-place],.land-pin')) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      setRunning(false)
      offset += event.key === 'ArrowLeft' ? -.22 : .22
      queue()
    }
  })
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    scroll()
    queue()
  }).observe(surface)
  new ResizeObserver(resize).observe(surface)
  window.addEventListener('scroll', scroll, {passive:true})
  document.addEventListener('visibilitychange', queue)
  dialog.addEventListener('close', queue)
  setRunning(running)
  resize()

  return async function show(id) {
    request?.abort()
    const controller = request = new AbortController()
    const site = sites[id]
    const response = await fetch('/static/terrain/' + id + '.bin', {signal:controller.signal})
    const data = await response.arrayBuffer()
    if (controller.signal.aborted) return
    if (!response.ok || data.byteLength !== 512 * 512 * 2) throw new Error('Incomplete terrain')
    const samples = new Uint16Array(data)
    const geometry = landscape(samples, site.span)
    if (mountain) {
      stage.remove(mountain)
      mountain.geometry.dispose()
    }
    mountain = new THREE.Mesh(geometry, stone)
    stage.add(mountain)
    stone.uniforms.size.value = site.span
    stone.uniforms.ice.value = id === 'k2' ? 1 : 0
    // Aim the camera at the local summit, or at the centre of the Skardu valley.
    let focus = 256 * 512 + 256
    if (id !== 'skardu') {
      for (let y = 247; y <= 265; y++) {
        for (let x = 247; x <= 265; x++) {
          const index = y * 512 + x
          if (samples[index] > samples[focus]) focus = index
        }
      }
    }
    summit.fromBufferAttribute(geometry.attributes.position, focus)
    region = id
    offset = bearing = time = 0
    drag = null
    pin.querySelector('b').textContent = site.name
    pin.querySelector('small').textContent = site.coords.replace(/ +(?=\d+\.)/, ' · ')
    pin.setAttribute('aria-label', 'Explore ' + site.name + ' in 3D and VR')
    surface.append(canvas)
    canvas.hidden = pin.hidden = controls.hidden = hint.hidden = false
    hint.style.opacity = 1
    if (!reduced) canvas.animate([{opacity:.25},{opacity:1}], {duration:500,easing:'ease-out'})
    queue()
  }
}
