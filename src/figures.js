// Road scenes seen from above, drawn as SVG. Right-hand traffic.
const C={blue:'#1663b0',yellow:'#ffc61a',red:'#d8232a'};
const car=(x,y,a,c)=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-11" y="-20" width="22" height="40" rx="6" fill="${C[c]}" stroke="#fff" stroke-width="1.5"/><path d="M-8-8Q0-13 8-8L7-1H-7ZM-7 9H7L8 14Q0 17-8 14Z" fill="#17212b"/></g>`;
const path=(d,c)=>`<path d="${d}" fill="none" stroke="${C[c]}" stroke-width="5" stroke-dasharray="9 6" marker-end="url(#h-${c})"/>`;
const heads=Object.keys(C).map(c=>`<marker id="h-${c}" markerWidth="4" markerHeight="4" refX="1.5" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="${C[c]}"/></marker>`).join('');
const wrap=(w,h,b,t)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${t}"><defs>${heads}</defs>${b}</svg>`;
const grass='#7fb069',tar='#8b9197';
const cross=`<rect width="300" height="300" fill="${grass}"/><path d="M110 0h80v300h-80zM0 110h300v80H0z" fill="${tar}"/><g stroke="#fff" stroke-width="3" stroke-dasharray="14 10"><path d="M150 0V104M150 196V300M0 150H104M196 150H300"/></g>`;
const route={s:'M170 214V',l:'M170 214V160Q170 130 140 130H62',r:'M170 214V190Q170 170 190 170H238'};
const from={s:0,w:90,n:180,e:270};
const go=(f,to,c)=>`<g transform="rotate(${from[f]} 150 150)">${path(to=='s'?route.s+'62':route[to],c)}${car(170,242,0,c)}</g>`;
export function figure(id,signs,T){
 const w=(b,x=300,y=300)=>wrap(x,y,b,T('figure'));
 const img=(code,x,y,s)=>`<image href="${signs(code)}" x="${x}" y="${y}" width="${s}" height="${s}"/>`;
 if(id=='right')return w(cross+go('s','s','blue')+go('e','s','yellow'));
 if(id=='three')return w(cross+go('s','s','blue')+go('e','s','yellow')+go('w','s','red'));
 if(id=='giveway')return w(cross+`<g fill="#fff">${[0,1,2].map(i=>`<path d="M${154+i*12} 204h10l-5-10z"/>`).join('')}</g>`+go('s','s','blue')+go('w','s','yellow')+img('3.02',200,206,46));
 if(id=='leftturn')return w(cross+go('s','l','blue')+go('n','s','yellow')+img('3.03',200,206,44));
 if(id=='cyclist')return w(`<rect width="300" height="300" fill="${grass}"/><path d="M100 0h100v300H100zM200 110h100v80H200z" fill="${tar}"/><path d="M142 0V300" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/><path d="M180 0V300" stroke="#ffc61a" stroke-width="3" stroke-dasharray="12 8"/><path d="M206 150H300" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/>`
  +path('M161 204V190Q161 170 180 170H250','blue')+car(161,232,0,'blue')+path('M190 224V60','red')+`<g transform="translate(190 250)"><path d="M0-15V15" stroke="#17212b" stroke-width="4" stroke-linecap="round"/><path d="M-7-7H7" stroke="#17212b" stroke-width="3"/><circle r="6" cy="1" fill="${C.red}" stroke="#fff"/></g>`);
 if(id=='roundabout')return w(`<rect width="300" height="300" fill="${grass}"/><path d="M116 0h68v300h-68zM0 116h300v68H0z" fill="${tar}"/><circle cx="150" cy="150" r="92" fill="${tar}"/><circle cx="150" cy="150" r="40" fill="${grass}" stroke="#fff" stroke-width="3"/><g stroke="#fff" stroke-width="3" stroke-dasharray="10 8"><path d="M150 0V50M150 250V300M0 150H50M250 150H300"/></g><g fill="#fff">${[0,1].map(i=>`<path d="M${155+i*13} 250h10l-5-10z"/>`).join('')}</g>`
  +path('M88 176Q104 216 150 216Q206 212 214 158','yellow')+car(84,146,176,'yellow')+car(167,275,0,'blue')+img('2.41.1',200,222,34)+img('3.02',200,258,34));
 if(id=='lines')return w(`<rect width="300" height="170" fill="${grass}"/><rect y="25" width="300" height="120" fill="${tar}"/><path d="M0 81H300" stroke="#fff" stroke-width="4"/><path d="M0 90H300" stroke="#fff" stroke-width="4" stroke-dasharray="26 18"/>`+car(210,52,270,'yellow')+car(90,118,90,'blue'),300,170);
 if(id=='rescue')return w(`<rect width="300" height="300" fill="${grass}"/><path d="M40 0h230v300H40z" fill="${tar}"/><path d="M48 0V300M224 0V300" stroke="#fff" stroke-width="4"/><path d="M106 0V300M165 0V300" stroke="#fff" stroke-width="3" stroke-dasharray="20 16"/>`
  +[40,120,200,275].map((y,i)=>car(63,y,0,i%2?'blue':'yellow')+car(144,y+8,0,i%2?'red':'blue')+car(200,y,0,i%2?'yellow':'red')).join('')
  +`<g transform="translate(101 210)"><rect x="-13" y="-26" width="26" height="52" rx="4" fill="#fff" stroke="#17212b"/><path d="M-9-16H9V-8H-9Z" fill="#17212b"/><path d="M-3-1H3V5H9V11H3V17H-3V11H-9V5H-3Z" fill="${C.red}"/><path d="M-9-22H9" stroke="#1663b0" stroke-width="5"/></g><path d="M101 172V50" stroke="#fff" stroke-width="6" stroke-dasharray="12 8"/><path d="M91 52L101 32L111 52Z" fill="#fff"/>`);
 if(id=='stopping')return w(`<rect width="360" height="150" fill="${grass}"/><rect y="38" width="360" height="62" fill="${tar}"/>${car(26,69,90,'blue')}<rect x="48" y="62" width="112" height="14" fill="#ffc61a"/><rect x="160" y="62" width="188" height="14" fill="${C.red}"/><g font-size="17" font-weight="700" fill="#17212b"><text x="48" y="126">${T('react')}</text><text x="348" y="126" text-anchor="end">${T('brake')}</text><text x="12" y="26">50 km/h</text><text x="348" y="26" text-anchor="end">40 m</text></g>`,360,150);
 return '';
}
