const $ = (q, root=document) => root.querySelector(q)
const sound = $('.sound')
const toggle = $('.sound-toggle')
const panel = $('#sound-menu')
const player = new Audio()
player.loop = true
player.volume = .32
const options = [...panel.querySelectorAll('button')]
let track = 'off'
let audioRequest = 0
function menu(open) {
  if(open && $('.menu').getAttribute('aria-expanded')==='true') $('.menu').click()
  panel.hidden = !open
  toggle.setAttribute('aria-expanded',open)
}
toggle.onclick = () => menu(panel.hidden)
document.addEventListener('click',e=>{
  if(!sound.contains(e.target))menu(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden){menu(false);toggle.focus()}
})
$('input',panel).oninput = e=>player.volume=e.target.value/100
async function playTrack(id){
  const seq=++audioRequest
  player.pause()
  $('small',panel).textContent=''
  if(id!=='off'){
    player.src='/static/sound/'+id+'.mp3'
    try{await player.play()}
    catch{
      if(seq!==audioRequest)return
      $('small',panel).textContent='Audio unavailable. Try again.'
      id='off'
    }
  }
  if(seq!==audioRequest)return
  track=id
  options.forEach(b=>b.setAttribute('aria-pressed',b.dataset.sound===id))
  toggle.classList.toggle('on',id!=='off')
  toggle.title=id==='off'?'Mountain sounds':'Mountain sounds · '+$('[data-sound='+id+']').textContent
}
options.forEach(b=>b.onclick=()=>playTrack(b.dataset.sound))
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)player.pause()
  else if(track!=='off')player.play().catch(()=>playTrack('off'))
})

const hero=$('.hero')
if(hero && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  const weather=$('.climate')
  for(let i=0;i<38;i++){
    const flake=document.createElement('i')
    flake.className='flurry'
    flake.style.cssText='left:'+Math.random()*116+'%;--fall:'+(8+Math.random()*12)+'s;--delay:-'+Math.random()*20+'s;--alpha:'+(Math.random()*.4+.12)+';scale:'+(Math.random()*.9+.3)
    weather.append(flake)
  }
  new IntersectionObserver(([entry])=>hero.classList.toggle('away',!entry.isIntersecting)).observe(hero)
}
const designer=$('#designer')
if(designer){
  const suggestion=$('#suggestion')
  const proposal=$('.proposal')
  const choices=$('#match-choices')
  const status=$('[role=status]',designer)
  const submit=$('button',designer)
  const field=name=>designer.elements.namedItem(name)
  let version=0
  designer.oninput=()=>{
    version++
    proposal.hidden=true
    status.textContent='Match your trip again to use your latest preferences.'
  }
  function recommend(plan,data){
    const winter=plan.winter
    const results=winter?[{name:'Winter journey',level:'Valley stays',photo:'winter',season:'November – February',
      reason:'The high treks fall outside their usual season. Ask about a private winter stay in Hunza or Skardu, subject to road access, heating and local conditions.'}]:plan.results
    choices.replaceChildren()
    const show=(trip,index)=>{
      $('.eyebrow',proposal).textContent=trip.level+' · '+trip.season
      $('h3',proposal).textContent=trip.name
      $('p',proposal).textContent=trip.reason
      $('img',suggestion).src='/static/photos/'+trip.photo+'.webp'
      $('img',suggestion).alt=trip.name
      $('.map-match').hidden=winter
      $('.map-match').href='/map?route='+trip.slug
      $('.carry').href='/plan?journey='+encodeURIComponent(trip.name)
      $('.carry').onclick=()=>{
        const currentMonth=new Date()
        const year=currentMonth.getFullYear()+(data.month<currentMonth.getMonth()+1?1:0)
        const month=data.month?year+'-'+String(data.month).padStart(2,'0'):''
        const message=[data.interests.join(', '),data.notes,trip.route?'Suggested route: '+trip.route.join(' → '):''].filter(Boolean).join('\n')
        try{sessionStorage.setItem('route-draft',JSON.stringify({month,ability:data.ability,message,journey:trip.name}))}catch{}
      }
      Array.from(choices.children).forEach((b,i)=>b.setAttribute('aria-pressed',index===i))
    }
    if(results.length>1){
      results.forEach((trip,i)=>{
        const button=document.createElement('button')
        button.textContent=trip.name
        button.onclick=()=>show(trip,i)
        choices.append(button)
      })
    }
    show(results[0],0)
    proposal.hidden=false
    if(innerWidth<961)suggestion.scrollIntoView({block:'start'})
    suggestion.focus({preventScroll:true})
  }
  designer.onsubmit=async e=>{
    e.preventDefault()
    const request=++version
    const data={month:+field('month').value,ability:+field('ability').value,notes:field('notes').value.trim(),interests:new FormData(designer).getAll('interests')}
    submit.disabled=true
    status.textContent='Comparing your preferences…'
    try{
      const response=await fetch('/api/design',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      const result=await response.json()
      if(request!==version)return
      if(!response.ok){status.textContent=result.error;return}
      recommend(result,data)
      status.textContent='Check your suggested route and adjust the details with our team. The travel month defaults to its next occurrence.'
    }catch{status.textContent='Could not match your trip. Try again or contact us directly.'}
    finally{submit.disabled=false}
  }
}
const planner=$('#planner')
if(planner){
  try{
    const draft=JSON.parse(sessionStorage.getItem('route-draft'))
    sessionStorage.removeItem('route-draft')
    if(draft && draft.journey===planner.elements.journey.value){
      planner.elements.message.value=draft.message.slice(0,800)
      planner.elements.month.value=draft.month
      planner.elements.fitness.selectedIndex=Math.min(2,draft.ability)
    }
  }catch{}
}
