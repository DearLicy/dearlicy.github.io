'use strict';
// Render explicitly reviewed status through AnZhiYu's native lost-contact style.
function normalize(href) {
  const url=new URL(href);
  if(url.protocol!=='https:'||url.username||url.password||url.hash||url.search||url.port)throw new Error('友链状态必须填写已收录的 HTTPS 主页');
  return url.href;
}
function partition(groups, reviewed) {
  if(!Array.isArray(groups)||!Array.isArray(reviewed))throw new Error('友链状态配置必须是网址数组');
  const needsMove=new Set(reviewed.map(normalize));
  if(needsMove.size!==reviewed.length)throw new Error('重复的失联友链');
  const inactive=[], active=[];
  for(const group of groups) {
    const link_list=[];
    for(const item of group.link_list) {
      const key=normalize(item.link);
      if(needsMove.has(key)) { inactive.push(item); needsMove.delete(key); }
      else link_list.push(item);
    }
    if(link_list.length)active.push({...group,link_list});
  }
  if(needsMove.size)throw new Error('失联状态只能标记友人帐已经收录的网址');
  return [...active,{class_name:'失联友链 💔',class_desc:inactive.length?
    '以下链接经复核后暂列在这里。网站恢复或迁站，欢迎在原申请中告诉我。':
    '暂无确认失联的友链。短时打不开或出现访问限制，不会自动移入这里。',flink_style:'anzhiyu',lost_contact:true,link_list:inactive}];
}
module.exports={partition,normalize};
