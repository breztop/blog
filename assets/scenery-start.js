// Render the same terrain before the browser paints the new document.
(() => {
  const host = document.getElementById('landscape')
  const cycle = 600
  const sessionKey = 'breeze.scenery.v1'
  let start = Date.now()
  let seed = Math.floor(Math.random()*2147483647)
  try {
    const state = JSON.parse(sessionStorage.getItem(sessionKey))
    if (state && Number.isFinite(state.start) && Number.isInteger(state.seed)) {
      start = state.start
      seed = state.seed
    } else sessionStorage.setItem(sessionKey, JSON.stringify({start,seed}))
  } catch { /* Storage is optional. */ }
  function rng(n) {
    return () => {
      n = (Math.imul(1664525,n)+1013904223)>>>0
      return n/4294967296
    }
  }
  // Each block visits all four places once. Holding the first slot apart
  // from the previous block's last prevents consecutive identical views.
  function deck(block) {
    const rand = rng(seed+block*7919)
    const order = [0,1,2,3]
    for(let i=3;i>0;i--){
      const j=Math.floor(rand()*(i+1))
      ;[order[i],order[j]]=[order[j],order[i]]
    }
    return order
  }
  function viewAt(slot) {
    const block=Math.floor(slot/4)
    const order=deck(block)
    if(block && order[0]===deck(block-1)[3]) [order[0],order[1]]=[order[1],order[0]]
    return order[slot%4]
  }
  const elapsed = () => Math.max(0,(Date.now()-start)/1000)
  const templates = host.querySelectorAll('template')
  function mount(slot) {
    const id = viewAt(slot)
    const node = document.createElement('div')
    node.className = 'pano'
    node.dataset.view = templates[id].dataset.view
    node.innerHTML = '<div class="light"></div>'
    node.append(templates[id].content.cloneNode(true))
    const glaze = document.createElement('div')
    glaze.className = 'glaze'
    node.append(glaze)
    host.append(node)
    return {slot,id,node,glaze,seed:(seed+slot*2357)>>>0}
  }
  const slot = Math.floor(elapsed()/cycle)
  host.scenery = {rng,cycle,elapsed,mount,initial:mount(slot)}
})()
