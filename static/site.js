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
  if(hero && !reduced && scrollY<hero.offsetHeight*1.2){
    $('.scenery').style.transform='translateY('+scrollY*.23+'px)'
    $('.marker').style.translate='0 '+scrollY*.23+'px'
  }
}
scrollState()
addEventListener('scroll',scrollState,{passive:true})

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
  all('.block h2,.card,.split>img,.place,.season,.steps>div,.land .wrap').forEach(el=>observer.observe(el))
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
    if(explorer.open)viewer.start(button.dataset.view)
  }catch{
    $('.loading').textContent='The 3D viewer couldn’t load. Check your connection and reopen it.'
  }
})
if(hero && !reduced && 'IntersectionObserver' in window && 'ResizeObserver' in window && !navigator.connection?.saveData){
  const section=$('.land')
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    observer.disconnect()
    import('./terrain.js').then(mod=>mod.preview(section)).catch(()=>{/* keep photographic backdrop */})
  },{rootMargin:'340px'})
  observer.observe(section)
}
