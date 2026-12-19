  const search = () => {
    if (!GLOBAL_CONFIG.localSearch.preload) dataObj = fetchData(GLOBAL_CONFIG.localSearch.path);
    const input=document.querySelector('#local-search-input input'),box=document.querySelector('#local-search-results');
    function highlight(parent,text,needle){const t=text.toLocaleLowerCase(),q=needle.toLocaleLowerCase();let i=0,k=0;while(q&&(k=t.indexOf(q,i))>=0){parent.append(document.createTextNode(text.slice(i,k)));const span=document.createElement('span');span.className='search-keyword';span.textContent=text.slice(k,k+q.length);parent.append(span);i=k+q.length;}parent.append(document.createTextNode(text.slice(i)));}
    let tick=0;input.addEventListener('input',async()=>{const current=++tick;const query=input.value.trim();box.replaceChildren();if(!query)return;const terms=query.toLowerCase().split(/\s+/);let data;try{data=await dataObj;}catch{box.textContent='搜索索引暂不可用。你仍可通过分类和归档阅读文章。';return;}if(current!==tick)return;
      const list=document.createElement('div');list.className='search-result-list';let n=0;
      for(const record of data){const title=record.title||'',content=record.content||'',lower=(title+' '+content+' '+(record.tags||[]).join(' ')).toLowerCase();if(!terms.every(t=>lower.includes(t)))continue;const url=new URL(record.url,location.origin);if(url.origin!==location.origin)continue;
        const item=document.createElement('div');item.className='local-search__hit-item';const right=document.createElement('div');right.className='search-right';right.style.width='100%';const a=document.createElement('a');a.href=url.pathname;a.className='search-result-title';highlight(a,title,terms[0]);right.append(a);
        const p=document.createElement('p');p.className='search-result';const k=Math.max(0,content.toLowerCase().indexOf(terms[0])-25);highlight(p,(k?'…':'')+content.slice(k,k+115),terms[0]);right.append(p);item.append(right);list.append(item);if(++n>=40)break;}
      if(!n){const p=document.createElement('p');p.id='local-search__hits-empty';p.textContent='未找到与“'+query+'”有关的内容。';list.append(p);}box.replaceChildren(list);document.querySelector('#loading-status').textContent='';if(window.pjax)window.pjax.refresh(box);
    });
  };
