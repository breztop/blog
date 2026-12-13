(() => {
 const $ = s => document.querySelector(s)
 const root = document.documentElement
 const lang = root.lang
 const zh = lang === 'zh'
 const track = event => window.goatcounter?.count?.({path:'event/'+event,event:true})
 const counts=new IntersectionObserver(entries=>entries.forEach(async e=>{
   if(!e.isIntersecting)return
   counts.unobserve(e.target)
   try{
     const path=e.target.dataset.goatcounterPath.replace(/^\/|\/$/g,'')
     const r=await fetch('https://stats.brez.top/counter/'+path+'.json')
     if(r.ok){e.target.textContent=(await r.json()).count+(zh?' 次阅读':' views');e.target.hidden=false}
   }catch{}
 }))
 document.querySelectorAll('.goatcounter-count').forEach(el=>counts.observe(el))
 const progress=$("#reading")
 if(progress){
   const key='pos:'+location.pathname
   if(location.hash==='#resume-reading')scrollTo(0,Number(localStorage.getItem(key)))
   const update=()=>progress.value=scrollY/Math.max(1,root.scrollHeight-innerHeight)
   update();addEventListener('scroll',update,{passive:true})
   addEventListener('pagehide',()=>{
     if(progress.hasAttribute('data-archived'))return
     localStorage.setItem(key,scrollY)
     localStorage.setItem('last-post:' + lang,location.pathname)
     localStorage.setItem('last-title:' + lang,$('h1').innerText)
   })
   const wide=matchMedia('(min-width:1350px)')
   const toc=$('.toc details')
   if(toc){toc.open=wide.matches;wide.onchange=()=>toc.open=wide.matches}
 }
 function expand(){
   const target=document.getElementById(decodeURIComponent(location.hash.slice(1)))
   const details=target?.closest('details')
   if(details){details.open=true;target.scrollIntoView()}
 }
 expand();addEventListener('hashchange',expand)
 async function copy(el,value){
   try{
     await navigator.clipboard.writeText(value)
     const label=el.querySelector('[data-label]') || el
     if(!label.dataset.original) label.dataset.original=label.textContent
     label.textContent=el.dataset.name?(zh?'已复制':'Copied'):'✓'
     setTimeout(()=>label.textContent=label.dataset.original,1400)
   }catch{prompt('复制 / Copy',value)}
 }
 document.querySelectorAll('.source').forEach(block=>{
   const code=block.querySelector('pre code')
   if(!code)return
   const wrap=block.querySelector('.wrap-lines')
   const button=block.querySelector('.copy-source')
   wrap.hidden=button.hidden=false
   wrap.onclick=()=>wrap.setAttribute('aria-pressed',String(block.classList.toggle('wrapped')))
   button.onclick=()=>copy(button,code.textContent)
 })
 document.addEventListener('click',e=>{
   const link=e.target.closest('a')
   if(link&&link.hostname!==location.hostname)track(link.protocol==='mailto:'?'contact':link.hostname+link.pathname)
   if(link?.classList.contains('anchor'))copy(link,link.href)
   const action=e.target.closest('[data-name]')
   if(action){track(action.dataset.name.includes('@')?'email-copy':'wechat');copy(action,action.dataset.name)}
   if(e.target.id==='copy-url')copy(e.target,$('link[rel=canonical]').href)
 })
 document.querySelectorAll('.post-content img').forEach(img=>{
   if(img.closest('a'))return
   img.tabIndex=0
   img.onclick=()=>{
     const d=document.createElement('dialog')
     d.append(img.cloneNode());document.body.append(d)
     d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
   }
   img.onkeydown=e=>{if(e.key==='Enter')img.click()}
 })
})()

// Older shared links used a query string for topic selection.
const topic = new URL(location.href).searchParams.get('topic')
if (topic && location.pathname === '/' + document.documentElement.lang + '/articles/') {
  const target = [...document.querySelectorAll('.filters a')].find(a=>a.pathname===topic)
  if (target && target.pathname!==location.pathname) location.replace(target.href)
}
document.querySelectorAll('.notice button').forEach(button => {
  button.onclick = () => button.closest('.notice').remove()
})
