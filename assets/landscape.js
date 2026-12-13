(() => {
  const host = document.getElementById('landscape')
  const {rng,cycle,elapsed,mount} = host.scenery
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const compact = matchMedia('(max-width:720px)')
  const isStill = () => reduced.matches || host.dataset.mode === 'still'
  const {sin,cos,PI} = Math
  function paint(ctx,fill,d) {
    ctx.fillStyle=fill
    ctx.fill(new Path2D(d))
  }
  function line(ctx,stroke,width,d) {
    ctx.lineWidth=width
    ctx.strokeStyle=stroke
    ctx.stroke(new Path2D(d))
  }
  function dot(ctx,color,x,y,w,h=w,angle=0) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,angle,0,PI*2)
    ctx.fill()
  }
  function layer(parent, moving=false) {
    const canvas = document.createElement('canvas')
    parent.append(canvas)
    // One drawing plane for every 1600 x 900 landscape.
    const density = Math.min(devicePixelRatio, moving ? 1 : 1.25, (moving ? 1152 : 1760)/innerWidth, (moving ? 720 : 1080)/innerHeight)
    canvas.width = Math.round(innerWidth*density)
    canvas.height = Math.round(innerHeight*density)
    const ctx = canvas.getContext('2d')
    ctx.scale(canvas.width/1600,canvas.height/900)
    return ctx
  }
  // Reuse a few branching silhouettes instead of parsing thousands of paths per visit.
  const pines = Array.from({length:6},(_,index)=>{
    const random=rng(327+index*79)
    const shape=new Path2D()
    for(let j=0;j<12;j++){
      const y=-102+j*6, w=3+j*1.65
      for(const side of [-1,1]){
        const reach=w*side*(.7+random()*.6)
        shape.moveTo(0,y)
        shape.quadraticCurveTo(reach*.44,y+9,reach,y+13)
        shape.lineTo(reach*.63,y+12)
        shape.lineTo(reach*.63+2,y+15)
        shape.lineTo(0,y+9)
        shape.closePath()
      }
    }
    return shape
  })
  function decorate(scene) {
    const {id,node} = scene
    node.querySelectorAll('canvas').forEach(c=>c.remove())
    const c = layer(node)
    const style = getComputedStyle(node)
    const color = key=>style.getPropertyValue('--'+key).trim()
    const rand = rng(scene.seed)
    const night = document.documentElement.dataset.theme==='dark'
    const near=color('near'), pine=color('pine'), gold=color('gold')
    scene.night=night
    scene.ink={near,pine,gold,foam:color('foam'),rock:color('rock')}
    // Short strokes and layered silhouettes are painted only on scene changes.
    c.save()
    for(let i=0;i<(compact.matches?450:1350);i++){
      const x=rand()*1600, y=rand()*900
      c.globalAlpha=.025+rand()*.035
      dot(c,rand()>.5?'#ffffff':near,x,y,1+rand()*4,.6,-.3)
    }
    if(night || id===3){
      for(let i=0;i<150;i++){
        c.globalAlpha=.2+rand()*.7
        dot(c,'#fff6e1',rand()*1600,rand()*305,.4+rand()*1.1)
      }
    }
    function tree(x,y,h,shade,autumn) {
      c.save()
      c.translate(x,y)
      c.scale(h/100,h/100)
      c.fillStyle=near
      c.fillRect(-1.6,-86,3.2,88)
      if(autumn){
        for(let j=0;j<12;j++){
          const side=j%2?1:-1, a=side*(8+rand()*21), b=-36-rand()*58
          line(c,near,1.3,'M0 -22 Q0 '+b+' '+a+' '+b)
          for(let k=0;k<9;k++)dot(c,k%3===0?gold:shade,a+rand()*18-9,b+rand()*14-7,5+rand()*6,4+rand()*5)
        }
      }else{
        c.fillStyle=shade
        c.fill(pines[Math.floor(rand()*pines.length)])
      }
      c.restore()
    }
    for(let side=0;side<2;side++){
      c.save()
      if(side){c.translate(1600,0);c.scale(-1,1)}
      if(id!==1){
        for(let i=0;i<60;i++){
          const x=rand()*340
          c.globalAlpha=.42+rand()*.4
          const y=id===2?518:id===3?458+x*.28:482+x*.4
          tree(x,y,12+rand()*49,pine,false)
        }
      }
      if(id===2 || id===3){
        const autumn=id===2
        for(let i=0;i<13;i++){
          c.globalAlpha=.84
          const x=i*17
          const h=70+rand()*130+(i===0?130:0)
          const y=810+rand()*72
          tree(x,y,h,autumn?([pine,night?'#8a453d':'#b94e2e',gold][i%3]):near,autumn)
        }
      }
      for(let i=0;i<410;i++){
        const x=rand()*358,y=835+rand()*75+x*.11
        c.globalAlpha=.5+rand()*.5
        dot(c,rand()>.5?near:pine,x,y,1+rand()*2,6+rand()*20,rand()-.5)
        if(i%11===0)dot(c,rand()>.5?gold:color('foam'),x,y-14,2.5,1.9)
      }
      c.restore()
    }
    c.restore()
    scene.events = {train:324+rand()*54, meteor:371+rand()*77, birds:304+rand()*70}
    scene.motion=layer(node,true)
    scene.blades=Array.from({length:compact.matches?36:90},()=>[rand()*265,rand()*54,rand()*58+18,rand()*6])
    scene.ripples=Array.from({length:compact.matches?20:68},()=>[rand()*300,rand(),rand()*6,4+rand()*28])
  }
  function flock(c,x,y,t,n,ink) {
    c.strokeStyle=ink;c.lineWidth=1.6;c.lineCap='round'
    c.beginPath()
    for(let i=0;i<n;i++){
      const a=x-24*i, b=y+i*5+sin(i*4+t*.45)*9, w=6+sin(i*4)*2
      const lift=sin(t*4+i)*5
      c.moveTo(a-w,b-lift);c.quadraticCurveTo(a-w/3,b-3,a,b+1)
      c.quadraticCurveTo(a+w/3,b-3,a+w,b-lift)
    }
    c.stroke()
  }
  function sail(c,x,y,t,ink,sea) {
    c.save();c.translate(x,y+sin(t*1.8)*1.8)
    c.globalAlpha=.45
    for(let j=0;j<6;j++)dot(c,ink.foam,-j*10,7+sin(t+j)*2,10+j*1.6,.85)
    c.globalAlpha=1
    c.rotate(sin(t*1.5)*.035)
    paint(c,ink.rock,'M-32 -5Q0 1 34 -6L24 5H-23Z')
    line(c,ink.gold,1.8,'M-30 -4Q0 1 32 -5')
    if(sea){
      line(c,ink.rock,1.8,'M-3 -1V-72')
      paint(c,'#ffefd1','M0 -69Q18 -34 23 -12L0 -8Z')
      paint(c,'#ca6d42','M-6 -57L-25 -10L-6 -11Z')
      paint(c,'#f9b860','M-4 -72l-16 4 16 4Z')
    }else{
      paint(c,ink.pine,'M-21 -5Q-18 -33 5 -20Q12 -12 12 -4Z')
      dot(c,'#ffc579',16,-12,3,5)
      line(c,ink.rock,1.4,'M16 -18V-4')
    }
    c.restore()
  }
  function train(c,x) {
    c.save();c.translate(x,522)
    for(let i=0;i<4;i++){
      c.translate(i?-60:0,0)
      c.fillStyle='#ab4a31';c.fillRect(-57,-22,56,21)
      c.fillStyle='#343e46';c.fillRect(-58,-25,56,4)
      c.fillStyle='#f8dc96'
      for(let j=0;j<5;j++)c.fillRect(-52+j*10,-19,7,9)
      c.fillRect(-56,-8,54,2)
      dot(c,'#343e46',-47,0,4);dot(c,'#343e46',-9,0,4)
    }
    c.restore()
  }
  function draw(scene,time) {
    const {motion:c,ink,id,night} = scene
    const t=time+scene.seed%51
    const gust=1+.35*sin(t*.08)+.3*sin(time*PI/150)
    c.clearRect(0,0,1600,900)
    c.save()
    // Vary light across the entire ten-minute cycle.
    c.globalAlpha=.055+.045*sin(time*PI/300)
    c.fillStyle=night?'#8b8add':'#ffbf60'
    c.fillRect(0,0,1600,900)
    // Keep clouds diffuse above the ridgelines, leaving the light source clear.
    for(let i=0;i<4;i++){
      const k=i*2.3
      const x=(i%2?1460:100)+sin(t*.018+k)*126
      const y=114+34*i+sin(t*.03+i)*8
      c.globalAlpha=night ? .045 : .17
      dot(c,ink.foam,x,y,108,5)
      dot(c,ink.foam,x-32,y-6,52,10)
      dot(c,ink.foam,x-13,y-12,24,13)
      dot(c,ink.foam,x+52,y-3,26,8)
    }
    c.globalAlpha=.75
    if(id!==2){
      const level=[627,470,0,540][id]
      scene.ripples.forEach(([x,y,phase,w],i)=>{
        const h=level+y*(id===0?70:144)
        const a=x+sin(t*.6+phase)*9
        c.globalAlpha=.18+sin(t*1.3+phase)*.15
        dot(c,i%6===0?ink.gold:ink.foam,i%2?1600-a:a,h,w*(.8+.22*cos(t+phase)),.88)
      })
      c.globalAlpha=.95
      const x=(t*4.3)%385-64
      if(id===1)sail(c,1600-x,536,t,ink,true)
      if(id===3)sail(c,x,625,t,ink,false)
      if(id===0 && time>137 && time<234)sail(c,1600-(time-137)*4+60,646,t,ink,false)
    }else{
      for(let i=0;i<7;i++){
        const k=(t*.25+i/7)%1
        c.globalAlpha=(1-k)*.32
        dot(c,ink.foam,1467-43*k+sin(t+k*3)*4,561-84*k,4+k*8)
      }
      const passing=time-scene.events.train
      if(passing>0 && passing<55){c.globalAlpha=1;train(c,passing*36)}
    }
    c.globalAlpha=.72
    const flight=(t%119)/119
    flock(c,-50+flight*1840,238+sin(flight*PI*2)*82,t,5,night?ink.foam:ink.rock)
    const crossing=time-scene.events.birds
    if(crossing>0 && crossing<88)flock(c,1650-crossing*20,320+sin(t/11)*26,t,8,ink.rock)
    const meteor=time-scene.events.meteor
    if(id===3 && meteor>0 && meteor<4){
      const a=meteor/4
      c.globalAlpha=sin(a*PI)
      c.strokeStyle='#fff7d4';c.beginPath();c.moveTo(1550-a*330,45+a*198);c.lineTo(1490-a*330,81+a*198);c.stroke()
    }
    for(let i=0;i<2;i++){
      c.save()
      if(i){c.translate(1600,0);c.scale(-1,1)}
      c.globalAlpha=.8;c.strokeStyle=ink.near;c.lineWidth=1.55
      c.beginPath()
      scene.blades.forEach(([x,y,h,k])=>{
        const b=870+y+x*.1, s=h*.17*gust*sin(t*1.35+k*.22+i)
        c.moveTo(x,b);c.quadraticCurveTo(x+3,b-h*.65,x+s+sin(k)*18,b-h)
      })
      c.stroke()
      for(let j=0;j<(compact.matches?4:12);j++){
        const k=j*3.72+i*12
        if(night || id===3){
          c.globalAlpha=.4+.36*sin(t*1.2+k)
          const x=112+sin(t*.25+k)*98, y=675+cos(t*.42+k*2)*120
          dot(c,'#fff7a0',x,y,1.9);c.globalAlpha*=.14;dot(c,'#ffec9b',x,y,6)
        }else{
          const u=(t*.026+k)%1
          c.globalAlpha=.68*sin(u*PI)
          const x=108+cos(t*.41+k)*96,y=u*780+110
          dot(c,j%3===0?ink.gold:ink.pine,x,y,6,2.3,t*.84+k)
        }
      }
      c.restore()
    }
    c.restore()
  }
  const active = new Map()
  function ensure(slot) {
    if (active.has(slot)) return
    const {initial} = host.scenery
    const scene = initial?.slot===slot ? initial : mount(slot)
    if(initial && scene!==initial) initial.node.remove()
    host.scenery.initial=null
    const svg = scene.node.querySelector('svg')
    scene.fog=svg.querySelector('.fog')
    scene.bamboo=svg.querySelector('.bamboo')
    scene.beam=svg.querySelector('.beam')
    decorate(scene)
    scene.node.append(scene.glaze)
    active.set(slot,scene)
  }
  function update() {
    if(document.hidden)return
    const seconds=elapsed(),slot=Math.floor(seconds/cycle),time=seconds%cycle
    ensure(slot)
    const fading=!isStill() && time>=594
    if(fading)ensure(slot+1)
    for(const [i,scene] of active){
      if(i!==slot && !(fading && i===slot+1)){
        scene.node.remove();active.delete(i)
        continue
      }
      const local=isStill()?80:Math.max(0,seconds-i*cycle)
      const mix=i===slot?1:(time-594)/6
      scene.node.style.opacity=String(mix)
      const ridge = isStill()?0:-Math.min(38,Math.round(scrollY*.038))
      if (ridge!==scene.ridge) {
        scene.ridge=ridge
        scene.node.style.setProperty('--ridge',ridge+'px')
      }
      if(scene.fog)scene.fog.style.transform='translateX('+sin(local*.036)*75+'px)'
      if(scene.bamboo)scene.bamboo.style.transform='skewX('+sin(local*.9)*.9+'deg)'
      if(scene.beam)scene.beam.style.opacity=String(.03+.35*Math.pow(.5+.5*sin(local*.7),8))
      draw(scene,local)
    }
  }
  let animation, last=0, scrollingUntil=0
  window.addEventListener("scroll",()=>{scrollingUntil=performance.now()+100},{passive:true})
  function tick(now){
    const fps=compact.matches || host.dataset.mode!=='full' ? 15 : 24
    if(now>=scrollingUntil && now-last>=1000/fps-1){update();last=now}
    animation=requestAnimationFrame(tick)
  }
  function resume(){
    cancelAnimationFrame(animation)
    if(document.hidden)return
    update()
    if(!isStill())animation=requestAnimationFrame(tick)
  }
  function refresh() {
    for(const scene of active.values()){
      decorate(scene)
      scene.node.append(scene.glaze)
    }
    resume()
  }
  let resizeTimer
  window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer)
    resizeTimer=setTimeout(refresh,160)
  })
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  reduced.addEventListener('change',resume)
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()})
  window.addEventListener('pagehide',()=>cancelAnimationFrame(animation))
  // Keep the first paint and interactions free of canvas setup.
  if ('requestIdleCallback' in window) requestIdleCallback(resume,{timeout:250})
  else requestAnimationFrame(resume)
})()
