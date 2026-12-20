const icons={
  articles:'<path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6m-6 4h6"/>',
  tags:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1"/>',
  fish:'<path d="M3 12c3-5 10-6 14 0-4 6-11 5-14 0zm14 0 4-4v8z"/><circle cx="8" cy="11.5" r=".7"/>',
};
// Only fixed internal markup is interpolated here.
export function emptyState(title,icon='articles',copy='',actions='',className=''){
 return `<div class="site-empty ${className}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[icon]}</svg><h2>${title}</h2>${copy?'<p>'+copy+'</p>':''}${actions?'<div class="site-empty-actions '+(className==='site-home-empty'?'site-home-empty-actions':'')+'">'+actions+'</div>':''}</div>`;
}
