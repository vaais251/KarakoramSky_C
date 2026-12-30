const $ = (q, root=document) => root.querySelector(q)
const all = (q, root=document) => [...root.querySelectorAll(q)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const header = $('header'), menu=$('.menu'), hero=$('.hero')
function toggleMenu(show) {
  header.classList.toggle('open',show)
  menu.setAttribute('aria-expanded',show)
}
menu.onclick=()=>toggleMenu(!header.classList.contains('open'))
document.addEventListener('click',event=>{if(!header.contains(event.target))toggleMenu(false)})
document.addEventListener('keydown',event=>{if(event.key==='Escape')toggleMenu(false)})
function scrollState(){
  header.classList.toggle('scrolled',scrollY>40)
  document.body.classList.toggle('past',scrollY>innerHeight*.65)
  if(hero && innerWidth<=760){
    const bounds=$('.land').getBoundingClientRect()
    document.body.classList.toggle('over-terrain',bounds.top<innerHeight && bounds.bottom>innerHeight-90)
  }
  if(hero && !reduced && scrollY<hero.offsetHeight*1.2){
    $('.scenery').style.transform='translateY('+scrollY*.23+'px)'
    $('.marker').style.translate='0 '+scrollY*.23+'px'
  }
}
scrollState()
addEventListener('scroll',scrollState,{passive:true})
addEventListener('resize',scrollState)

if(hero){
  const slides=[
    ['Karakoram','Sky','cover','k2','K2','8,611 m','Tailor-made treks and private journeys through the mountains of northern Pakistan.','Illustration of K2 glowing at dawn above a glacier',''],
    ['Hunza','Valley','hunza','hunza','Rakaposhi','Nagar','Follow the Karakoram Highway past village orchards, ancient forts and the blue waters of Attabad Lake.','Hunza Valley in northern Pakistan','hunza-rakaposhi'],
    ['Fairy','Meadows','fairy','fairy','Nanga Parbat','Raikot','Walk through pine forests and stay in a mountain cottage beneath Nanga Parbat.','Nanga Parbat from Fairy Meadows','fairy-meadows'],
    ['Skardu','& Deosai','skardu','skardu','Skardu','Baltistan','Discover lakes, cold desert and the summer wildflowers of the Deosai plains.','Lower Kachura Lake in Skardu','skardu-deosai']
  ]
  const thumbs=all('.thumb'), marker=$('.marker'), copy=$('.hero-copy'), scene=$('#scene')
  let current=0, token=0
  async function selectSlide(index){
    current=(index+slides.length)%slides.length
    const [title,accent,src,region,name,location,intro,alt,path]=slides[current]
    const key=++token
    const preload=new Image()
    preload.src='/static/photos/'+src+'.webp'
    thumbs.forEach((t,i)=>t.setAttribute('aria-pressed',i===current))
    $('.count b').textContent='0'+(current+1)
    $('.count').style.setProperty('--progress',(current+1)*25+'%')
    try{await preload.decode()}catch{}
    if(key!==token)return
    hero.classList.toggle('alternate',current!==0)
    scene.src=preload.src
    scene.alt=alt
    $('h1 span').textContent=title
    $('h1 strong').textContent=accent
    $('p',copy).textContent=intro
    $('#discover span').textContent=current?'See Journey':'Explore Journeys'
    $('#discover').href=current?'/journeys/'+path:'#journeys'
    $('[data-view]',copy).dataset.view=marker.dataset.view=region
    marker.setAttribute('aria-label','Explore '+name+' in 3D')
    $('b',marker).textContent=name
    $('small',marker).textContent=location
    $('.caption a').textContent=current?'Photo credits':'K2 cover · AI illustration'
    if(!reduced){
      scene.animate([{opacity:.35,scale:1.05},{opacity:1,scale:1}],{duration:900,easing:'ease-out'})
      copy.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:520,easing:'ease-out'})
    }
  }
  thumbs.forEach((t,i)=>t.onclick=()=>selectSlide(i))
  $('.prev').onclick=()=>selectSlide(current-1)
  $('.next').onclick=()=>selectSlide(current+1)
  let touch
  hero.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true})
  hero.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-touch.clientX
    if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(e.changedTouches[0].clientY-touch.clientY))selectSlide(current-Math.sign(dx))
  })
  if(!reduced){
    for(let i=0;i<90;i++){
      const star=document.createElement('i')
      const size=Math.random()*1.6+.6+'px'
      Object.assign(star.style,{width:size,height:size,top:Math.random()*44+'%',left:Math.random()*100+'%',animationDelay:-Math.random()*5+'s'})
      $('.stars').append(star)
    }
    if(matchMedia('(pointer:fine)').matches){
      hero.onpointermove=e=>{
        const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5
        scene.style.transform='scale(1.012) translate('+x*-10+'px,'+y*-7+'px)'
      }
      hero.onpointerleave=()=>scene.style.transform=''
    }
  }
}
for(const b of all('[data-season]')){
  b.onclick=()=>{
    all('[data-season]').forEach(el=>el.setAttribute('aria-pressed',el===b))
    all('.season').forEach((el,i)=>el.hidden=i!==Number(b.dataset.season))
    if(!reduced){
      const active=$('.season:not([hidden])')
      $('img',active).animate([{scale:1.1,opacity:.6},{scale:1,opacity:1}],{duration:950,easing:'ease-out'})
      $('div',active).animate([{translate:'0 16px',opacity:0},{translate:'none',opacity:1}],{duration:500,easing:'ease-out'})
    }
  }
}
if(!reduced && matchMedia('(hover:hover) and (pointer:fine)').matches){
  for(const card of all('.card')){
    card.onpointermove=event=>{
      const bounds=card.getBoundingClientRect()
      const x=(event.clientX-bounds.left)/bounds.width-.5
      const y=(event.clientY-bounds.top)/bounds.height-.5
      card.style.setProperty('--tilt-x',-y*7+'deg')
      card.style.setProperty('--tilt-y',x*9+'deg')
      card.style.setProperty('--shine',100*(x+.5)+'% '+100*(y+.5)+'%')
    }
  }
}
for(const b of all('[data-filter]')){
  b.onclick=()=>{
    all('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',el===b))
    all('.card').forEach(el=>el.hidden=!['All','Private',el.dataset.kind].includes(b.dataset.filter))
  }
}
if(!reduced && 'IntersectionObserver' in window){
  const observer=new IntersectionObserver(items=>items.forEach(item=>{
    if(!item.isIntersecting)return
    item.target.animate([{opacity:.07,transform:'translateY(36px) perspective(900px) rotateX(4deg)'},{opacity:1,transform:'none'}],{duration:720,easing:'cubic-bezier(.2,.7,.3,1)'})
    observer.unobserve(item.target)
  }),{threshold:.04})
  all('.block h2,.card,.split>img,.place,.season,.steps>div,.land-intro').forEach(el=>observer.observe(el))
}
const form=$('#planner')
if(form)form.onsubmit=async e=>{
  e.preventDefault()
  const submit=$('button',form),error=$('.error'),thanks=$('#thanks')
  submit.disabled=true
  error.hidden=true
  const data=Object.fromEntries(new FormData(form))
  data.consent=form.elements.consent.checked
  try{
    const response=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    const result=await response.json()
    if(!response.ok){error.hidden=false;error.textContent=result.error;return}
    $('b',thanks).textContent=result.reference
    $('a',thanks).href=result.whatsapp
    form.hidden=true
    thanks.hidden=false
    thanks.focus()
    thanks.scrollIntoView({block:'center'})
    window.open(result.whatsapp,'_blank','noopener,noreferrer')
  }catch{
    error.hidden=false
    error.textContent='We couldn’t confirm your enquiry. Please check your connection or message us directly on WhatsApp.'
  }finally{submit.disabled=false}
}
const explorer=$('#explorer')
$('.exit').onclick=()=>explorer.close()
all('[data-view]').forEach(button=>button.onclick=async()=>{
  explorer.showModal()
  $('.loading').textContent='Loading terrain…'
  try{
    const viewer=await import('./terrain.js')
    const light=button.closest('.land')?.querySelector('.land-controls:not([hidden]) [data-light][aria-pressed=true]')
    if(explorer.open)viewer.start(button.dataset.view,Number(light?.dataset.light ?? 1))
  }catch{
    $('.loading').textContent='The 3D viewer couldn’t load. Check your connection and reopen it.'
  }
})
if(hero){
  const section=$('.land')
  const places=all('[data-place]',section)
  const status=$('.land-status',section)
  const surface=$('.land-scene',section)
  let active='k2', show, revision=0
  async function choose(id){
    active=id
    const version=++revision
    places.forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===id))
    all('[data-view]',section).forEach(b=>b.dataset.view=id)
    surface.style.backgroundImage='url(/static/photos/'+id+'.webp)'
    if(!show)return
    status.textContent='Loading terrain…'
    $('.land-pin').hidden=true
    try{
      await show(id)
    }catch{
      if(version!==revision)return
      all('canvas,.land-controls,.land-hint,.land-pin',section).forEach(el=>el.hidden=true)
    }finally{
      if(version===revision)status.textContent=''
    }
  }
  places.forEach(b=>b.onclick=()=>choose(b.dataset.place))
  if('IntersectionObserver' in window && 'ResizeObserver' in window && !navigator.connection?.saveData){
    const observer=new IntersectionObserver(async ([entry])=>{
      if(!entry.isIntersecting)return
      observer.disconnect()
      try{
        const {createPreview}=await import('./mountains.js')
        show=createPreview(section,reduced)
        if(show)choose(active)
      }catch{ /* The photo selector and full viewer still work independently. */ }
    },{rootMargin:'380px'})
    observer.observe(section)
  }
}
