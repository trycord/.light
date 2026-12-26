import api from './api.js';
const host=document.querySelector('#products');
const text=(tag,cls,content)=>{const n=document.createElement(tag);n.className=cls;n.textContent=content;return n;};
try{
 const result=await api.products();
 const products=result.products||[];
 host.replaceChildren();
 for(const product of products){
   const item=text('article','panel','');
   item.append(text('div','eyebrow',product.category||'Hosting'),text('h3','',product.name||product.slug||'Hosting product'),text('p','muted',product.description||'View available configurations and pricing.'));
   const a=text('a','button','View product');
   a.href=product.slug?'/product/'+encodeURIComponent(product.slug):'/hosting';
   item.append(a);host.append(item);
 }
 if(!products.length)host.append(text('p','muted','No products are currently listed.'));
}catch{host.replaceChildren(text('p','muted','The catalogue is temporarily unavailable.'));const a=text('a','button','Browse hosting');a.href='/hosting';host.append(a);}
