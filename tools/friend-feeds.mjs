import fs from 'node:fs/promises';
import {XMLParser} from 'fast-xml-parser';
const parser=new XMLParser({ignoreAttributes:false,processEntities:false,parseTagValue:false,isArray:(tag)=>tag==='entry'||tag==='item'});
const text=x=>typeof x==='string'?x.trim():String(x?.['#text']??'').trim();
const maxBytes=512_000;
export function parseFriendFeed(xml, metadata) {
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))return [];
 const doc=parser.parse(xml);
 const entries=doc.rss?.channel?.item??doc.feed?.entry;
 if(!Array.isArray(entries))return [];
 const origin=new URL(metadata.site).origin;
 return entries.slice(0,25).flatMap(entry=>{
  const link=Array.isArray(entry.link)?entry.link.find(l=>l['@_rel']==='alternate'||!l['@_rel']):entry.link;
  let url;try{url=new URL(link?.['@_href']??text(link),metadata.site)}catch{return []}
  const date=Date.parse(text(entry.pubDate??entry.published??entry.updated));
  const title=text(entry.title).slice(0,180);
  if(!title||!Number.isFinite(date)||url.origin!==origin||url.username||url.password||url.href.length>2048)return [];
  return [{title,url:url.href,date:new Date(date).toISOString(),name:metadata.name.slice(0,60),site:metadata.site}];
 });
}
async function pull(source) {
 if(!source||typeof source.name!=='string'||!source.name.trim())throw Error('Missing feed name');
 for(const url of [new URL(source.site),new URL(source.feed)]){
  if(url.protocol!=='https:'||url.username||url.password||url.port||!url.hostname.includes('.'))throw Error('Expected an approved HTTPS feed');
 }
 const result=await fetch(source.feed,{redirect:'error',signal:AbortSignal.timeout(5000),headers:{Accept:'application/atom+xml, application/rss+xml, application/xml, text/xml'}});
 if(!result.ok||!result.body||Number(result.headers.get('content-length'))>maxBytes)throw Error('Feed unavailable');
 const chunks=[];let size=0;const reader=result.body.getReader();
 try{while(true){const result=await reader.read();if(result.done)break;size+=result.value.byteLength;if(size>maxBytes){await reader.cancel();throw Error('Feed size limit');}chunks.push(result.value);}}
 finally{reader.releaseLock();}
 return parseFriendFeed(Buffer.concat(chunks).toString('utf8'),source);
}
export async function loadFriendPosts() {
 const feeds=JSON.parse(await fs.readFile('source/_data/friend-circle.json','utf8'));
 if(!Array.isArray(feeds)||feeds.length>30)throw Error('Expect up to 30 maintainer-approved feeds');
 const results=[];
 if(process.env.GITHUB_ACTIONS==='true')for(let i=0;i<feeds.length;i+=5)results.push(...await Promise.allSettled(feeds.slice(i,i+5).map(pull)));
 const posts=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).sort((a,b)=>b.date.localeCompare(a.date));
 if(results.some(r=>r.status==='rejected'))console.warn('A friend feed could not be loaded; the site still builds.');
 return {count:feeds.length,entries:[...new Map(posts.map(p=>[p.url,p])).values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,35)};
}
