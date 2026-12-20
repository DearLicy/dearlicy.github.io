import fs from 'node:fs/promises';
export async function refreshGithubProfile() {
try {
  const api=await fetch('https://api.github.com/users/DearLicy',{headers:{Accept:'application/vnd.github+json','User-Agent':'DearLicy-Pages'},redirect:'error',signal:AbortSignal.timeout(4500)});
  if(!api.ok)throw Error('GitHub profile unavailable');
  const me=await api.json();
  const avatar=new URL(me.avatar_url);
  if(me.id!==113395685||me.login.toLowerCase()!=='dearlicy'||avatar.origin!=='https://avatars.githubusercontent.com'||avatar.pathname!=='/u/113395685')throw Error('Unexpected profile identity');
  try {
  avatar.searchParams.set('s','320');
  const picture=await fetch(avatar,{redirect:'error',signal:AbortSignal.timeout(4500)});
  if(!picture.ok||!picture.headers.get('content-type')?.startsWith('image/jpeg'))throw Error('GitHub avatar unavailable');
  const bytes=new Uint8Array(await picture.arrayBuffer());
  if(bytes.length<100||bytes.length>400000||bytes[0]!==255||bytes[1]!==216)throw Error('Invalid GitHub avatar');
  await fs.writeFile('public/art/avatar.jpg',bytes);
  } catch { console.warn('Could not refresh the GitHub avatar; retaining the bundled image.'); }
  console.log('Updated the confirmed DearLicy public profile snapshot for this build.');
  return {login:'DearLicy',name:me.name,bio:me.bio,public_repos:me.public_repos,followers:me.followers,following:me.following};
} catch {
  console.warn('Could not refresh the public GitHub profile; using the versioned snapshot.');
}
}
