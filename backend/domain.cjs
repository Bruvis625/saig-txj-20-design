const seed=require('./template.json')
exports.seed=()=>structuredClone(seed)
const text=(value,max)=>typeof value==='string'&&value.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)
const validImage=(image,i)=>image===''||image==='dish-'+(i+1)+'.png'||(
 typeof image==='string'&&image.length<4500000&&/^data:image\/jpeg;base64,\/9j\/[\w+/]+={0,2}$/.test(image))
exports.update=({data})=>{
 if(!data||!text(data.brand,8)||!Array.isArray(data.jobs)||data.jobs.length!==9||
 !Array.isArray(data.prices)||!data.prices.length||data.prices.length>90)return null
 const {brand,jobs,prices}=data
 if(!jobs.every((j,i)=>j&&text(j.headline,9)&&text(j.caption,250)&&['','0','1','2'].includes(j.palette)&&validImage(j.image,i)&&typeof j.original==='boolean'))return null
 if(!prices.every(p=>p&&text(p.name,12)&&p.name.trim()===p.name&&p.name&&Number.isInteger(p.price)&&p.price>0&&p.price<=999999)||new Set(prices.map(p=>p.name)).size!==prices.length)return null
 return {brand,jobs:jobs.map(({headline,caption,palette,image,original})=>({headline,caption,palette,image,original})),prices:prices.map(({name,price})=>({name,price}))}
}