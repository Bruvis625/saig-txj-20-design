const $=id=>document.getElementById(id),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let timer
function say(v){$('note').textContent=v;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}

const jobs=[
['招牌海报','鱼籽炸酱面','拌开一碗热气，挑起满筷酱香。',0],
['搭配海报','今天吃哪碗','浓汤牛肉，还是酸甜番茄？',1],
['门店菜单','面馆食单','当日在售与价格，以店内为准。',2],
['01 封面','过早，拌碗面','一碗面，从拌开的酱香开始。今天来陶仙居，看看四种面各有什么滋味。',0],
['02 招牌','鱼籽与炸酱','把酱拌匀，挑起裹满鱼籽的面。你习惯一上来就拌，还是先尝一口鱼籽？',0],
['03 汤面','牛肉慢慢炖','想喝一口热汤，就选红烧牛肉面。牛肉、青菜和面条，轮流来一口。',1],
['04 酸甜','番茄遇上蛋','番茄的微酸遇上鸡蛋的柔软。今天想吃得清淡些，就从这一碗开始吧。',2],
['05 香辣','拌一筷红油','辣油裹着面条，花生碎添了脆香。喜欢辣味的朋友，记得从碗底往上翻。',3],
['06 收尾','留点胃口','面条之外，还可以配一碟拍黄瓜、一颗卤蛋。你心里的一碗好面，要配什么小菜？',0]]
const originalJobs=jobs.map(x=>x.slice())
function setTheme(){jobs[active][4]=$('palette').value;update()}
function resetPage(){
 if(!confirm('恢复本页的标题、文案和配色？'))return
 jobs[active]=originalJobs[active].slice();selectJob(active);update()
}
let menu=[],pageNo=0,rev=0,loaded=false,saving=false,dirty=false,pending
let active=0,imgs=Array(9).fill('')
function state(){
 return {brand:$('brand').value,prices:menu,jobs:jobs.map((j,i)=>({headline:j[1],caption:j[2],palette:j[4]||'',image:imgs[i],original:showOriginal.has(i)}))}
}
function statusText(msg,error=false){$('status').textContent=msg;$('status').classList.toggle('error',error)}
function changed(){
 paint()
 if(!loaded)return
 dirty=true;statusText('正在保存…');clearTimeout(pending);pending=setTimeout(save,400)
}
async function save(){
 if(!loaded||saving||!dirty)return
 saving=true;dirty=false
 try{
  const res=await fetch('api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev,data:state()})})
  const data=await res.json()
  if(!res.ok)throw Error(data.error)
  rev=data.rev;statusText('已保存')
 }catch(e){dirty=true;statusText('未保存 · 重试',true);say(e.message||'网络异常，请重试');saving=false;return}
 saving=false
 if(dirty)save()
}
function retrySave(){if(!loaded)location.reload();else if(dirty)save();else say('当前浏览器的设计已存入本应用数据库')}
window.addEventListener('beforeunload',e=>{if(dirty||saving){e.preventDefault();e.returnValue=''}})
const samplePrices=[{"name":"鱼籽炸酱面","price":2200},{"name":"红烧牛肉面","price":2600},{"name":"番茄鸡蛋面","price":1600},{"name":"红油拌面","price":1500},{"name":"拍黄瓜","price":800},{"name":"卤蛋","price":300},{"name":"酱牛肉","price":1800},{"name":"酸梅汤","price":600},{"name":"豆浆","price":500},{"name":"葱油拌面","price":1400},{"name":"香菇肉酱面","price":1900},{"name":"酸辣牛肉面","price":2800},{"name":"凉拌木耳","price":900},{"name":"花生米","price":600},{"name":"柠檬红茶","price":700},{"name":"脆皮烤肠","price":500},{"name":"香卤豆干","price":400},{"name":"海带丝","price":600},{"name":"煎荷包蛋","price":400},{"name":"香酥鸡排","price":1200},{"name":"雪菜肉丝面","price":1800},{"name":"麻辣鸡丝拌面","price":2000},{"name":"青菜豆腐汤面","price":1500},{"name":"桂花冰粉","price":800},{"name":"冰绿茶","price":600},{"name":"橙汁","price":800},{"name":"矿泉水","price":300}]
function setPrices(reset=false){
 if(reset){
  if(!confirm('恢复示例菜单？仅重置图文中的菜名和价格。'))return
  menu=samplePrices
 }else{
  const rows=$('priceSheet').value.trim().split(/\n/).map(line=>line.trim().match(/^(.{1,12}?)\s+[¥￥]?(\d{1,4}(?:\.\d{1,2})?)$/))
  if(rows.length>90||rows.some(m=>!m||+m[2]<=0)||new Set(rows.map(m=>m[1])).size!==rows.length)return say('每行填不重复的菜名（12 字以内）和正数价格，最多 90 道')
  menu=rows.map(m=>({name:m[1],price:Math.round(+m[2]*100)}))
 }
 pageNo=0;sync();selectJob(2);changed();say('菜单已更新')
}
function sync(){
 $('priceSheet').value=menu.map(m=>m.name+' '+m.price/100).join('\n')
 $('count').textContent=menu.length+' 道 · '+pages()+' 页'
}
const builtin=i=>'dish-'+(i+1)+'.png'
const assets=new Map()
async function embed(i){
 if(imgs[i]!==builtin(i))return
 await Promise.all([embedAsset(imgs[i]),useSauce(i)&&embedAsset(sauceFile(i))])
}
async function embedAsset(src){
 if(assets.has(src))return
 const res=await fetch(src)
 if(!res.ok)throw Error('图片载入失败')
 const blob=await res.blob()
 const url=await new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)
 })
 assets.set(src,url)
}
async function originalPhotoForPage(){
 const i=active
 if(imgs[i]&&!confirm('恢复本页默认配图？'))return
 imgs[i]=builtin(i);showOriginal.delete(i);changed()
}
// Boundaries are traced on the 1254 px originals. Feather the boundary only.
// Uploaded store photos always bypass the reference layer.
const roeZones={
 0:[.85,'M286 539 Q305 436 380 425 Q429 381 532 368 L682 359 Q765 384 791 492 L850 604 Q867 680 789 755 L702 804 L636 846 L584 875 L505 842 L422 809 L332 787 L289 713 L296 624 Z'],
 2:[.84,'M432 443 L477 388 L448 349 L493 310 L582 244 L649 220 L754 278 L838 363 L888 381 L944 463 L938 552 L893 619 L851 704 L827 796 L755 832 L689 887 L577 955 L492 938 L448 867 L433 799 L420 741 L448 707 L386 678 L365 596 Z'],
 3:[.78,'M204 617 L267 555 L379 512 L425 461 L495 425 L647 430 L761 461 L861 514 L914 637 L797 615 L751 658 L821 700 L930 774 L875 813 L785 778 L656 742 L554 712 L463 735 L426 671 L369 702 L305 621 Z M286 710 L340 662 L392 697 L369 742 L288 750 Z'],
 4:[.81,'M281 377 L364 349 L510 351 L555 405 L517 493 L520 548 L584 580 L624 621 L688 632 L756 687 L855 765 L927 709 L987 663 L1047 732 L1013 782 L928 798 L859 863 L767 871 L667 817 L575 765 L550 701 L454 696 L367 671 L341 594 L392 505 L447 480 L386 454 L328 485 Z M557 249 L605 198 L658 151 L707 155 L736 123 L777 151 L795 186 L727 176 L689 260 L634 284 Z M363 837 L398 813 L419 850 L392 879 L355 864 Z']
}
// Keep natural pockets of the original golden roe visible through the darker sauce.
const roeDetails={
 0:'M360 491 Q421 409 513 401 L566 440 L520 497 L465 492 L403 542 Z M501 550 L572 474 L685 494 L713 558 L642 606 L605 583 L581 653 L510 638 Z M398 705 L509 680 L552 753 L448 776 Z M621 692 L678 630 L744 696 L690 747 Z',
 2:'M456 414 L570 335 L679 351 L644 418 L561 469 L519 502 Z M389 552 L443 493 L475 546 L430 611 Z M534 542 L705 421 L759 502 L652 604 L538 621 Z M643 695 L786 599 L802 721 L713 788 Z M464 806 L520 737 L623 772 L579 867 L489 887 Z',
 3:'M372 583 L471 505 L543 543 L506 633 L406 662 Z M524 472 L626 452 L668 498 L583 549 Z M682 520 L745 481 L777 568 L699 602 Z M491 675 L557 628 L631 685 L565 738 Z M303 702 L361 675 L378 721 L319 745 Z',
 4:'M395 456 L439 383 L486 420 L457 472 Z M389 624 L495 536 L574 602 L535 674 L426 664 Z M568 727 L644 678 L688 741 L635 770 Z M716 807 L814 747 L869 796 L799 868 Z M561 255 L600 221 L626 270 Z'
}
const showOriginal=new Set()
const hasRoe=i=>!!roeZones[i]&&imgs[i]===builtin(i)
const useSauce=i=>hasRoe(i)&&!showOriginal.has(i)
const sauceFile=i=>'dish-'+(i+1)+'-sauce.png'
function toggleRoe(){
 if(showOriginal.has(active))showOriginal.delete(active)
 else showOriginal.add(active)
 changed()
}
function roeLayer(i,r,y,preview){
 if(!useSauce(i))return ''
 const [opacity,outline]=roeZones[i],src=preview?sauceFile(i):assets.get(sauceFile(i))
 const bounds=`x="${540-r}" y="${y-r}" width="${2*r}" height="${2*r}"`
 return `<defs>
 <filter id="edgeSoft"><feGaussianBlur stdDeviation="10"/></filter>
 <filter id="roeFeather" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="13"/></filter>
 <mask id="sauce" maskUnits="userSpaceOnUse" ${bounds}>
 <g transform="translate(${540-r} ${y-r}) scale(${2*r/1254})"><path d="${outline}" fill="white" filter="url(#edgeSoft)"/><path d="${roeDetails[i]}" fill="black" opacity=".87" filter="url(#roeFeather)"/></g>
 </mask></defs>
 <image class="sauceOverlay" href="${src}" ${bounds} clip-path="url(#dish)" mask="url(#sauce)" opacity="${opacity}" pointer-events="none"/>`
}
function picture(i,r,y,ink,spot,preview){
 const frame=[1,3,8].includes(i)?'<rect x="'+(540-r)+'" y="'+(y-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="46"/>':'<circle cx="540" cy="'+y+'" r="'+r+'"/>'
 const src=preview?imgs[i]:assets.get(imgs[i])||imgs[i]
 const base='<circle cx="540" cy="'+y+'" r="'+r+'" fill="none" stroke="'+ink+'" stroke-width="3" stroke-dasharray="14 12" opacity=".45"/>'
 const content=imgs[i]?
  '<clipPath id="dish">'+frame+'</clipPath><image id="baseDish" href="'+src+'" x="'+(540-r)+'" y="'+(y-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#dish)"/>'+roeLayer(i,r,y,preview):
  preview?base+'<text x="540" y="'+(y+11)+'" fill="'+ink+'" font-size="'+(i===2?26:40)+'" text-anchor="middle">＋ 添加图片</text>':''
 return preview?'<g data-slot="1"><circle cx="540" cy="'+y+'" r="'+r+'" fill="transparent"/>'+content+'</g>':content
}
$('poster').onclick=e=>{if(e.target.closest('[data-slot]'))$('photoFile').click()}
$('photoFile').onchange=async e=>{
 const file=e.target.files[0],i=active;e.target.value=''
 if(!file)return
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>18*1024*1024)return say('请选择 18 MB 以内的 JPG、PNG 或 WebP')
 try{
  const img=await createImageBitmap(file)
  if(img.width*img.height>36000000){img.close();return say('请使用 3600 万像素以内的图片')}
  const canvas=document.createElement('canvas'),side=Math.min(img.width,img.height)
  canvas.width=canvas.height=Math.min(2400,side)
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,canvas.width,canvas.height);img.close()
  let url=canvas.toDataURL('image/jpeg',.94)
  if(url.length>=4500000)url=canvas.toDataURL('image/jpeg',.8)
  if(url.length>=4500000||!url.startsWith('data:image/jpeg'))return say('请缩小图片后重试')
  imgs[i]=url;showOriginal.delete(i);changed()
 }catch{say('无法读取图片，请检查文件和可用内存')}
}
function removePhoto(){
 if(!imgs[active]||!confirm('移除当前版面的图片？'))return
 imgs[active]='';changed()
}
function pages(){return Math.max(1,Math.ceil(menu.length/18))}
function layout(i,pg=pageNo,preview=false){let [kind,h,c,p]=jobs[i],a=i<3,H=a?1527.43:1440,[bg,ink,spot]=[['#9b2216','#fff2c9','#f6ad32'],['#153e36','#fff1cd','#eda94b'],['#fff1cd','#722717','#bf4925']][['0','1','2'].includes(jobs[i][4])?Number(jobs[i][4]):i%3],r=i===2?166:414,y=i===2?478:805
function t(v,x,y,s,color=ink,anchor='middle'){return '<text text-anchor="'+anchor+'" x="'+x+'" y="'+y+'" fill="'+color+'" font-weight="bold" font-size="'+s+'">'+esc(v)+'</text>'}
return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(a?'420mm':'1080')+'" height="'+(a?'594mm':'1440')+'" viewBox="0 0 1080 '+H+'" font-family="Microsoft YaHei, sans-serif"><rect width="1080" height="'+H+'" fill="'+bg+'"/><rect x="32" y="32" width="1016" height="'+(H-64)+'" fill="none" stroke="'+ink+'" stroke-width="3"/>'+t($('brand').value,84,122,48,ink,'start')+t(i===2?'菜单   /   '+(pg+1)+' · '+pages():'',994,118,32,ink,'end')+t(h,540,i===2?255:305,Math.min(148,896/Math.max(h.length,1)))+picture(i,r,y,ink,spot,preview)+(i===2?menu.slice(pg*18,pg*18+18).map((v,k)=>{
 const x=80+500*Math.floor(k/9),y=740+79*(k%9)
 return t(v.name,x,y,Math.min(36,260/v.name.length),ink,'start')+t('¥'+(v.price/100),x+420,y,28,ink,'end')
}).join(''):t(c.split(/[。？\n]/)[0].slice(0,26),540,1310,Math.min(39,908/Math.max(1,c.split(/[。？\n]/)[0].slice(0,26).length)),ink))+(imgs[i]?t('AI 生成示意图   ·   以门店实物为准',540,H-64,26):'')+'</svg>'}
function paint(){
 $('viewTitle').textContent=jobs[active][0]
 $('roeView').hidden=!hasRoe(active)
 $('roeView').textContent=useSauce(active)?'对比原图':'查看调整版'
 $('poster').innerHTML=layout(active,pageNo,true)
 $('slotState').textContent='图片 '+imgs.filter(Boolean).length+' / 9'
 $('uploadPhoto').textContent=imgs[active]?'更换图片':'添加图片'
 $('clearPhoto').hidden=!imgs[active];$('originalPhoto').hidden=imgs[active]===builtin(active)
 Array.from($('tabs').children).forEach((el,i)=>el.classList.toggle('ready',!!imgs[i]))
 $('pages').innerHTML=active===2&&pages()>1?Array.from({length:pages()},(_,i)=>'<button aria-pressed="'+(pageNo===i)+'" onclick="pageNo='+i+';paint()">第 '+(i+1)+' 页</button>').join(''):''
 const issue=check(active)
 $('notice').textContent=issue||'✓ 已标注 AI 生成 · '+(active<3?'印制前请核对菜品与价格':'发布时请保留完整标识')
 $('notice').classList.toggle('warn',!!issue)
}
function check(i){
 const [,headline,caption]=jobs[i]
 if(!imgs[i])return '请补齐配图再导出'
 if(!$('brand').value.trim()||!headline.trim()||!caption.trim())return '请补齐店名、标题和文案'
 const words=[$('brand').value,headline,caption,...menu.map(m=>m.name)].join('').normalize('NFKC').replace(/[\s\p{P}\u200b-\u200f]/gu,'')
 if(/最正宗|第一|第1|顶级|全网最|全市最|最好|最佳|唯一|绝对|国家级|世界级|首屈一指|No1|销量冠军|治疗|养胃|降压|降血|补血|减肥|功效|治病|抗癌|包治|有效率|美容养颜|排毒|增强免疫|祛湿|通便|消炎|疗效|减脂|保健|滋补|降糖/i.test(words))return '请删除极限词或功效描述后导出'
 if(i===2)return ''
 const missing=['拍黄瓜','卤蛋','鱼籽炸酱面','红烧牛肉面','番茄鸡蛋面','红油拌面'].find(n=>!menu.some(m=>m.name===n)&&(headline+caption).includes(n))
 return missing?'菜单中缺少「'+missing+'」，请核对文案':''
}
function allowed(all=false){
 for(const [i,j] of jobs.entries()){
  if(!all&&i!==active)continue
  const issue=check(i);if(issue){say(j[0]+' · '+issue);return false}
 }
 return true
}
function selectJob(i){active=i;$('promptField').hidden=true;$('palette').value=jobs[i][4]||'';$('tabs').innerHTML=jobs.map((j,k)=>'<button class="'+(i===k?'primary':'')+'" onclick="selectJob('+k+')">'+j[0]+'</button>').join('');$('headline').value=jobs[i][1];$('caption').value=jobs[i][2];$('size').textContent=i<3?'A2 竖版 · 420 × 594 mm':'社交图 · 1080 × 1440 px';paint()}
function update(){jobs[active][1]=$('headline').value;jobs[active][2]=$('caption').value;changed()}
function output(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function copyCaption(e){
 e.preventDefault()
 if(!allowed())return
 try{await navigator.clipboard.writeText(jobs[active][1]+'\n'+jobs[active][2]+'\n配图为 AI 生成示意图，以门店实物为准。');say('文案已复制')}
 catch{$('caption').select();say('已选中文案，请手动复制')}
}
async function download(){
 if(!allowed())return
 const i=active,k=pageNo
 try{await embed(i);output(new Blob([layout(i,k)],{type:'image/svg+xml'}),title(i,k)+'.svg')}
 catch{say('底图载入失败，请重试')}
}
function title(i,k){return jobs[i][0]+(i===2&&pages()>1?'-'+(k+1):'')}
async function raster(i,k=0){
 await embed(i)
 const el=new Image()
 el.src=URL.createObjectURL(new Blob([layout(i,k)],{type:'image/svg+xml'}))
 try{
  await el.decode()
  const canvas=document.createElement('canvas')
  canvas.width=i<3?4961:1080;canvas.height=i<3?7016:1440
  canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height)
  return await new Promise((ok,fail)=>canvas.toBlob(blob=>{canvas.width=canvas.height=1;blob?ok(blob):fail()}))
 }finally{URL.revokeObjectURL(el.src)}
}
async function png(){
 if(!allowed())return
 const i=active,k=pageNo
 try{say('正在渲染…');output(await raster(i,k),title(i,k)+'.png');say('已导出 PNG')}
 catch{say('导出失败，请重试或下载 SVG')}
}
async function pack(){
 if(!allowed(true))return
 document.querySelector('main').inert=true
 try{
  const zip=new JSZip()
  for(let i=0;i<jobs.length;i++){
   say('正在打包 '+(i+1)+' / 9…');await embed(i)
   for(let k=0;k<(i===2?pages():1);k++){
    zip.file(title(i,k)+'.svg',layout(i,k))
    if(i>=3)zip.file(title(i,k)+'.png',await (await raster(i,k)).arrayBuffer())
   }
  }
  zip.file('文案.txt',jobs.map(j=>j.slice(0,3).join(' / ')+'\n配图为 AI 生成示意图，以门店实物为准。').join('\n\n'))
  output(await zip.generateAsync({type:'blob'}),'陶仙居图文.zip');say('已打包 A2 源文件、社交图与文案')
 }catch{say('打包失败，请检查底图与设备可用内存')}
 finally{document.querySelector('main').inert=false}
}
async function init(){
 document.querySelector('main').inert=true
 const res=await fetch('api/state')
 if(!res.ok)throw Error()
 const entry=await res.json(),data=entry.data
 rev=entry.rev;menu=data.prices;$('brand').value=data.brand
 data.jobs.forEach(({headline,caption,palette,image,original},i)=>{
  jobs[i][1]=headline;jobs[i][2]=caption;jobs[i][4]=palette
  imgs[i]=image;if(original)showOriginal.add(i)
 })
 loaded=true;sync();selectJob(0);statusText('已保存');document.querySelector('main').inert=false
}
init().catch(()=>{statusText('读取失败 · 重试',true);say('未能读取设计，请点击重试')})
