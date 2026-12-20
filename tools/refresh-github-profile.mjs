import fs from 'node:fs/promises';
const headers={Accept:'application/vnd.github+json','User-Agent':'DearLicy-Pages'};
const request=path=>fetch('https://api.github.com'+path,{headers,redirect:'error',signal:AbortSignal.timeout(4500)});
const n=value=>Number.isSafeInteger(value)&&value>=0;
const names=['dramora','jmora'];
export async function refreshGithubProjectStats(userId,expectedRepos) {
  const releases=Promise.all(names.map(async slug=>{
    try {
      const r=await request('/repos/DearLicy/'+slug+'/releases/latest');
      if(r.status===404)return [slug,null];
      if(!r.ok)return [slug,undefined];
      const x=await r.json();
      return [slug,typeof x.tag_name==='string'&&x.tag_name.trim()&&!x.draft&&!x.prerelease?x.tag_name.trim().slice(0,64):undefined];
    } catch {return [slug,undefined];}
  }));
  const projects={};
  let public_stars;
  try {
    if(!n(expectedRepos)||expectedRepos>500)throw Error('Unexpected repository count');
    const pages=await Promise.all(Array.from({length:Math.max(1,Math.ceil(expectedRepos/100))},(_,i)=>
      request('/users/DearLicy/repos?type=owner&sort=full_name&per_page=100&page='+(i+1)).then(r=>{
        if(!r.ok)throw Error('Repository list unavailable');return r.json();
      })
    ));
    if(!pages.every(Array.isArray))throw Error('Unexpected repository response');
    const rows=pages.flat().filter(x=>x?.owner?.id===userId&&x.private===false&&n(x.stargazers_count));
    for(const x of rows){
      const slug=typeof x.name==='string'?x.name.toLowerCase():'';
      if(names.includes(slug)&&n(x.forks_count))projects[slug]={stars:x.stargazers_count,forks:x.forks_count};
    }
    if(rows.length===expectedRepos&&new Set(rows.map(x=>x.id)).size===expectedRepos){
      public_stars=rows.reduce((total,x)=>total+x.stargazers_count,0);
    }
  } catch {console.warn('Could not refresh GitHub repository counters; retaining the snapshot.');}
  for(const [slug,release] of await releases)if(release!==undefined)(projects[slug]??={}).release=release;
  return {...(n(public_stars)?{public_stars}:{}),projects};
}
export async function refreshGithubProfile() {
try {
  const api=await request('/users/DearLicy');
  if(!api.ok)throw Error('GitHub profile unavailable');
  const me=await api.json();
  const avatar=new URL(me.avatar_url);
  if(me.id!==113395685||me.login.toLowerCase()!=='dearlicy'||avatar.origin!=='https://avatars.githubusercontent.com'||avatar.pathname!=='/u/113395685')throw Error('Unexpected profile identity');
  const stats=refreshGithubProjectStats(me.id,me.public_repos);
  try {
  avatar.searchParams.set('s','320');
  const picture=await fetch(avatar,{redirect:'error',signal:AbortSignal.timeout(4500)});
  if(!picture.ok||!picture.headers.get('content-type')?.startsWith('image/jpeg'))throw Error('GitHub avatar unavailable');
  const bytes=new Uint8Array(await picture.arrayBuffer());
  if(bytes.length<100||bytes.length>400000||bytes[0]!==255||bytes[1]!==216)throw Error('Invalid GitHub avatar');
  await fs.writeFile('public/art/avatar.jpg',bytes);
  } catch { console.warn('Could not refresh the GitHub avatar; retaining the bundled image.'); }
  console.log('Updated the confirmed DearLicy public profile snapshot for this build.');
  return {login:'DearLicy',name:me.name,bio:me.bio,public_repos:me.public_repos,followers:me.followers,following:me.following,...await stats};
} catch {
  console.warn('Could not refresh the public GitHub profile; using the versioned snapshot.');
}
}
