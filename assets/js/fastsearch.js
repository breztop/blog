const input = document.getElementById('searchInput')
const list = document.getElementById('searchResults')
const picks = document.getElementById("search-picks")
const zh = document.documentElement.lang.startsWith('zh')
let failed = false
let index
function render() {
  const query = input.value.trim()
  list.replaceChildren()
  picks.hidden = !!query && !failed
  if (!query) return
  if (failed) {
    list.textContent = zh ? '搜索暂时不可用，可以先看看下方推荐。' : 'Search is unavailable. See the suggestions below.'
    return
  }
  if (!index) return
  for (const {item} of index.search(query, {limit: 30})) {
    const row = document.createElement('li')
    row.className = 'post-entry'
    const heading = document.createElement('header')
    heading.className = 'entry-header'
    const start = item.title.toLowerCase().indexOf(query.toLowerCase())
    if (start < 0) heading.textContent = item.title
    else {
      const mark = document.createElement('mark')
      mark.textContent = item.title.slice(start,start+query.length)
      heading.append(item.title.slice(0,start),mark,item.title.slice(start+query.length))
    }
    const link = document.createElement('a')
    link.href = new URL(item.permalink, location.href).pathname
    link.setAttribute('aria-label',item.title)
    row.append(heading,link)
    list.append(row)
  }
  if (!list.children.length) list.textContent = zh ? '没有找到相关文章，试试其他关键词。' : 'No articles found. Try another keyword.'
}
fetch('../index.json').then(r=>{if (!r.ok) throw Error(r.status); return r.json()}).then(data=>{
  index = new Fuse(data,{ignoreLocation:true,threshold:0.32,keys:[{name:'title',weight:3},{name:'tags',weight:2},{name:'series',weight:2},'section','categories','summary','content']})
  render()
}).catch(()=>{failed=true; render()})
input.addEventListener('input',render)
document.getElementById('searchbox').addEventListener('keydown',event=>{
  const items = [input,...list.querySelectorAll('a')]
  const i = items.indexOf(event.target)
  if(event.key==='Escape'){input.value='';render();input.focus()}
  if(event.key==='Enter' && i===0)items[1]?.click()
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault()
    items[i+(event.key==='ArrowDown'?1:-1)]?.focus()
  }
})

render()
