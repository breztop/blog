const lang = document.documentElement.lang
const zh = lang === 'zh'
const base = '/' + lang + '/'
const journal = document.querySelector('.journal')
const peek = journal.querySelector('#peek')
const random = document.querySelector('#random')
const resume = document.querySelector('#resume')

async function request(url, signal) {
  const response = await fetch(url, {signal})
  if (!response.ok) throw new Error(response.statusText)
  return response
}

function enablePreviews(container) {
  if (typeof peek.showModal !== 'function') return
  container.querySelectorAll('[data-preview]').forEach(button => button.hidden = false)
}
enablePreviews(journal)
let reading
peek.addEventListener('close', () => reading?.abort())
peek.addEventListener('click', event => {
  if (event.target !== peek) return
  const r = peek.getBoundingClientRect()
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) peek.close()
})
journal.addEventListener('click', async event => {
  const button = event.target.closest('[data-preview]')
  if (!button) return
  const link = button.closest('.story').querySelector('h3 a')
  const excerpt = peek.querySelector('p')
  peek.querySelector('h2').textContent = link.textContent
  peek.querySelector('a').href = link.href
  excerpt.textContent = zh ? '正在读取摘录…' : 'Loading preview…'
  peek.showModal()
  peek.scrollTop = 0
  reading = new AbortController()
  const {signal} = reading
  try {
    const response = await request(button.dataset.preview, signal)
    const text = await response.text()
    if (!signal.aborted) excerpt.textContent = text
  } catch {
    if (!signal.aborted) excerpt.textContent = zh ? '摘录暂时无法加载，可以直接打开全文。' : 'Preview unavailable. Open the full article below.'
  }
})

if (random) {
  random.hidden = false
  random.onclick = async () => {
    random.disabled = true
    try {
      const response = await request(random.dataset.index)
      const routes = await response.json()
      location.assign(routes[Math.floor(Math.random()*routes.length)])
    } catch {
      location.assign(base + 'articles/')
    }
  }
}
if (resume) {
  const path = localStorage.getItem('last-post:' + lang)
  if (path?.startsWith(base) && !path.includes('\\')) {
    resume.href = path + '#resume-reading'
    resume.textContent = (zh ? '继续阅读 · ' : 'Continue reading · ') + localStorage.getItem('last-title:' + lang)
    resume.hidden = false
  }
}

const controls = document.querySelector('.wing-controls')
if (controls) {
  const wide = matchMedia('(min-width:1280px)')
  const toggles = [...controls.querySelectorAll('[aria-controls]')]
  const focusButton = controls.querySelector('#focus-mode')
  const focusLabel = focusButton.textContent
  function show(button, open) {
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open
    button.setAttribute('aria-expanded',String(open))
    focusButton.textContent = toggles.every(t=>t.getAttribute('aria-expanded')==='false') ? focusButton.dataset.expand : focusLabel
  }
  function arrange() {
    toggles.forEach(button=>show(button,wide.matches))
  }
  controls.hidden = false
  arrange()
  wide.addEventListener('change',arrange)
  toggles.forEach(button=>button.onclick=()=>{
    const open = button.getAttribute('aria-expanded') !== 'true'
    if (!wide.matches) arrange()
    show(button,open)
  })
  focusButton.onclick=()=>{
    const open = toggles.every(button=>button.getAttribute('aria-expanded')==='false')
    toggles.forEach(button=>show(button,open))
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !wide.matches) arrange()
  })
}

