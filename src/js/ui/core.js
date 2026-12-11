/* ===================== UI ===================== */
const $=id=>document.getElementById(id);
let toastT;
/* a refused tap shakes the button that was tapped instead of popping up a message. Only problems with the save itself
   (storage full, a bad file) still use the message strip: there is no button to point at, and losing a save must not be silent. */
let WARN_TAP=null;
function warn(m){
  if(/save|storage|file|export/i.test(String(m||''))){const el=$('toast');if(!el)return;el.textContent=m;el.classList.remove('out');el.hidden=false;el.style.animation='none';void el.offsetWidth;el.style.animation='';clearTimeout(toastT);toastT=setTimeout(()=>{el.classList.add('out');toastT=setTimeout(()=>{el.hidden=true;el.classList.remove('out');},220);},3200);return;}
  const tp=WARN_TAP;if(!tp)return;
  requestAnimationFrame(()=>{let el=tp.el&&tp.el.isConnected?tp.el:null;
    if(!el&&tp.act){const q=`[data-act="${tp.act}"]`+(tp.v!=null?`[data-v="${String(tp.v).replace(/"/g,'\\"')}"]`:'');try{el=document.querySelector(q);}catch(e){/* harmless: a selector that cannot match just means no button to point at */}}
    if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');setTimeout(()=>el.classList.remove('shake'),450);});
}
const LOGO_ICONS={
 lantern:'<path d="M12 1.5a3 3 0 00-3 3h1.4a1.6 1.6 0 013.2 0H15a3 3 0 00-3-3z"/><rect x="8.5" y="5" width="7" height="2" rx=".6"/><path d="M8 8h8l-.8 10H8.8z"/><rect x="9" y="19" width="6" height="2.4" rx=".6"/><path fill="var(--lc)" d="M12 10.2c1.4 1.4 1.8 2.6 1.2 4-.4 1-1.6 1.5-2.4.8-.9-.8-.5-2 .2-2.8.4.6.8.7 1 .5.3-.7.2-1.5 0-2.5z"/>',
 skyline:'<path d="M2 21v-8h3v-3h2.5v3H9V6h2V3h1v3h2v15h1.5v-9H18v-2h2v2h2v9z"/>',
 bell:'<path d="M12 2.5a1.4 1.4 0 011.4 1.4v.7A6.2 6.2 0 0118.4 11v4.2l2.1 2.3v1.1h-17v-1.1l2.1-2.3V11a6.2 6.2 0 015-6.4v-.7A1.4 1.4 0 0112 2.5zM9.6 19.6h4.8a2.4 2.4 0 01-4.8 0z"/>',
 anchor:'<circle cx="12" cy="4.5" r="2" fill="none" stroke="var(--li)" stroke-width="2.2"/><path d="M12 6.5v14.5M7.5 10h9M4.5 13.5a7.5 7.5 0 0015 0" fill="none" stroke="var(--li)" stroke-width="2.4" stroke-linecap="round"/><path d="M3 14l1.5-2.5 2 2.2zM21 14l-1.5-2.5-2 2.2z"/>',
 flame:'<path d="M12 1.8c.9 3.8 6.3 6 6.3 12.3a6.3 6.3 0 01-12.6 0c0-3.1 1.8-5.2 3.2-7.4.1 2.2 1 3.3 2.2 3.5-.4-3.3-.6-5.9.9-8.4z"/><path fill="var(--lc)" d="M12 12.5c1.6 1.6 2.6 3 2.6 4.6a2.6 2.6 0 01-5.2 0c0-1.3.8-2.2 1.5-3 .2.7.6 1 1 1 .1-1 .1-1.7.1-2.6z"/>',
 crown:'<path d="M2.5 18l1-11 5.2 4.6L12 4.5l3.3 7.1L20.5 7l1 11z"/><rect x="2.5" y="19" width="19" height="2.4" rx=".6"/><circle cx="12" cy="3.6" r="1.4"/><circle cx="3.5" cy="6.2" r="1.2"/><circle cx="20.5" cy="6.2" r="1.2"/>',
 fish:'<path d="M1.5 12c3.5-5 11-6.4 16.2-2.3L22 6.5l-1.2 5.5 1.2 5.5-4.3-3.2C12.5 18.4 5 17 1.5 12z"/><circle cx="6.3" cy="10.8" r="1.2" fill="var(--lb)"/><path d="M8 14.2l1.2-1 1.2 1 1.2-1 1.2 1" fill="none" stroke="var(--lb)" stroke-width="1"/>',
 gear:'<path d="M10.3 1.8h3.4l.5 2.7 1.9.8 2.3-1.6 2.4 2.4-1.6 2.3.8 1.9 2.7.5v3.4l-2.7.5-.8 1.9 1.6 2.3-2.4 2.4-2.3-1.6-1.9.8-.5 2.7h-3.4l-.5-2.7-1.9-.8-2.3 1.6-2.4-2.4 1.6-2.3-.8-1.9-2.7-.5v-3.4l2.7-.5.8-1.9-1.6-2.3 2.4-2.4 2.3 1.6 1.9-.8z"/><circle cx="12" cy="12" r="3.6" fill="var(--lb)"/>',
 wind:'<path d="M2.5 8.5h11.5a3 3 0 10-3-3M2.5 13h16a3 3 0 11-3 3M2.5 17.5H10" fill="none" stroke="var(--li)" stroke-width="2.4" stroke-linecap="round"/>',
 mountain:'<path d="M1.5 20.5L9 7l4 6.5 2.8-4L22.5 20.5z"/><path fill="var(--lb)" d="M9 7l2.3 4.1-1.3-.9-1 1.4-1-1.3-1.3.9z"/>',
 star:'<path d="M12 1.8l3 6.7 7.3.7-5.5 4.9 1.6 7.2L12 17.6l-6.4 3.7 1.6-7.2L1.7 9.2 9 8.5z"/>',
 sun:'<circle cx="12" cy="12" r="4.8"/><path d="M12 1.5v3.2M12 19.3v3.2M1.5 12h3.2M19.3 12h3.2M4.6 4.6l2.2 2.2M17.2 17.2l2.2 2.2M4.6 19.4l2.2-2.2M17.2 6.8l2.2-2.2" stroke="var(--li)" stroke-width="2.2" stroke-linecap="round"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4" transform="rotate(12 12 12)"/><g fill="var(--lb)" transform="rotate(12 12 12)"><circle cx="8" cy="8" r="1.7"/><circle cx="16" cy="16" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="16" cy="8" r="1.7"/><circle cx="8" cy="16" r="1.7"/></g>',
 axe:'<path d="M3.5 21l10.8-10.8" stroke="var(--li)" stroke-width="2.6" stroke-linecap="round"/><path d="M11.5 3.2c4.8-.6 9.4 3.6 9.3 8.6l-3.3.9-7.1-7.1z"/>',
 wave:'<path d="M1.5 16.5c3 0 4.5-7.5 10-7.5 3.4 0 4.9 2.4 4.6 4.6-1.8-1.2-4.1-.4-4.1 1.8 0 3.2 4.3 4.3 7.4 2.2 1.5-1 2.4-2.3 3.1-3.2v8.1h-21z"/>',
 foot:'<ellipse cx="12" cy="15.2" rx="5.2" ry="6.6"/><circle cx="6.8" cy="7.4" r="1.6"/><circle cx="9.4" cy="5" r="1.8"/><circle cx="12.6" cy="4.2" r="2"/><circle cx="15.9" cy="5.2" r="1.8"/><circle cx="18" cy="8" r="1.5"/>',
 horns:'<path d="M1.5 5.5c.6 4.2 3.6 7 7.4 7h6.2c3.8 0 6.8-2.8 7.4-7-1.9 2.1-4.3 3.3-7 3.3H8.5c-2.7 0-5.1-1.2-7-3.3z"/><path d="M8 11.5h8l-.8 6.5L12 21.5 8.8 18z"/><circle cx="10.2" cy="14" r=".9" fill="var(--lb)"/><circle cx="13.8" cy="14" r=".9" fill="var(--lb)"/>',
 dome:'<path d="M12 2.2a.9.9 0 01.9.9v1.6A6.4 6.4 0 0118.4 11H5.6a6.4 6.4 0 015.5-6.3V3.1a.9.9 0 01.9-.9z"/><rect x="3.5" y="11.6" width="17" height="1.9" rx=".4"/><rect x="5" y="14.2" width="1.8" height="5"/><rect x="9" y="14.2" width="1.8" height="5"/><rect x="13.2" y="14.2" width="1.8" height="5"/><rect x="17.2" y="14.2" width="1.8" height="5"/><rect x="2.5" y="19.8" width="19" height="2" rx=".4"/>',
 horseshoe:'<path d="M4.5 3.5h4v8.2a3.5 3.5 0 007 0V3.5h4v8.2a7.5 7.5 0 01-15 0z"/><g fill="var(--lb)"><circle cx="6.5" cy="6" r=".8"/><circle cx="6.5" cy="9.5" r=".8"/><circle cx="17.5" cy="6" r=".8"/><circle cx="17.5" cy="9.5" r=".8"/></g>',
 snowflake:'<g stroke="var(--li)" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.8L12 6.2l2.5-2.4M9.5 20.2L12 17.8l2.5 2.4M3.6 10.2l3.3-.9-.8-3.4M20.4 13.8l-3.3.9.8 3.4M3.6 13.8l3.3.9-.8 3.4M20.4 10.2l-3.3-.9.8-3.4"/></g>',
 mask:'<path d="M1.5 7.5c3.2-1.6 6.6-1.5 10.5.8 3.9-2.3 7.3-2.4 10.5-.8-.2 5.6-2.6 9.3-6.5 9.3-1.9 0-3.1-1-4-2.2-.9 1.2-2.1 2.2-4 2.2-3.9 0-6.3-3.7-6.5-9.3z"/><ellipse cx="7.4" cy="11" rx="2.3" ry="1.4" fill="var(--lb)"/><ellipse cx="16.6" cy="11" rx="2.3" ry="1.4" fill="var(--lb)"/><path d="M12 8.3c.6-2.6 2-4.6 4.2-5.8-.8 2.2-1.9 3.9-4.2 5.8z" fill="var(--lc)"/>',
 swords:'<g stroke="var(--li)" stroke-width="2.3" stroke-linecap="round" fill="none"><path d="M4 3l13.5 13.5M20 3L6.5 16.5M14.5 19.5l5-5M4.5 14.5l5 5"/></g><circle cx="19.6" cy="19.6" r="1.6"/><circle cx="4.4" cy="19.6" r="1.6"/>',
 comet:'<circle cx="15.5" cy="8.5" r="5"/><g stroke="var(--li)" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M11.8 12.2L3 21M10.5 9.2L4.5 12.5M14.8 13.6l-3 6"/></g><circle cx="17" cy="7" r="1.5" fill="var(--lb)"/>',
 bridge:'<rect x="5.2" y="2.5" width="2.4" height="19"/><rect x="16.4" y="2.5" width="2.4" height="19"/><rect x="1" y="13.5" width="22" height="2.2"/><path d="M1 12.5c3.2 0 4.2-6.5 5.4-8.5 1.3 2 2.6 8.5 5.6 8.5s4.3-6.5 5.6-8.5c1.2 2 2.2 8.5 5.4 8.5" fill="none" stroke="var(--li)" stroke-width="1.4"/>',
 claw:'<g stroke="var(--li)" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M6.5 2.5c2.2 6 1.4 12.6-2 19M12.2 2c2.3 6.8 2.1 13.6-.9 20M18 2.5c2.2 6.4 2.1 12.8-.9 19"/></g>',
 paw:'<ellipse cx="12" cy="16" rx="5.4" ry="4.4"/><ellipse cx="4.8" cy="10.2" rx="2.1" ry="2.7" transform="rotate(-20 4.8 10.2)"/><ellipse cx="9.3" cy="5.6" rx="2.1" ry="2.8"/><ellipse cx="14.7" cy="5.6" rx="2.1" ry="2.8"/><ellipse cx="19.2" cy="10.2" rx="2.1" ry="2.7" transform="rotate(20 19.2 10.2)"/>',
 anvil:'<path d="M2 6.5h14.5c2.6 0 4.6 1.2 5.5 3.3h-5.5v2.6c0 1.8-1.2 3-3 3h-.8V18h3.8v2.8H7.5V18h3.8v-2.6h-.8c-1.8 0-3-1.2-3-3v-2.2C5 10 2.6 8.8 2 6.5z"/>',
 flag:'<rect x="3" y="2" width="1.9" height="20" rx=".6"/><path d="M5 3h16v11H5z"/><g fill="var(--lb)"><rect x="5" y="3" width="4" height="3.67"/><rect x="13" y="3" width="4" height="3.67"/><rect x="9" y="6.67" width="4" height="3.67"/><rect x="17" y="6.67" width="4" height="3.67"/><rect x="5" y="10.33" width="4" height="3.67"/><rect x="13" y="10.33" width="4" height="3.67"/></g>',
 snake:'<path d="M16.5 4.5c-3.6-.8-6.8.9-6.5 3.8.3 2.9 6.2 3.2 6.2 7.1 0 3.8-5.2 6-10.2 4.4" fill="none" stroke="var(--li)" stroke-width="3.2" stroke-linecap="round"/><path d="M14.2 2.3c2.2-1 5.4-.4 6.5 1.6.8 1.6-.4 3.2-2.4 3.3l-3.2.2z"/><circle cx="18" cy="3.8" r=".7" fill="var(--lb)"/>',
 tornado:'<g stroke="var(--li)" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M2.5 4h19M4.5 8.3h15M7 12.6h10.5M9.5 16.9h6.5M11.5 21h3"/></g>',
 guitar:'<circle cx="8.3" cy="15.7" r="5.4"/><circle cx="12.4" cy="11.6" r="3.6"/><path d="M12.5 11.5L20 4" stroke="var(--li)" stroke-width="2.3" stroke-linecap="round"/><rect x="18.2" y="1.6" width="4" height="3.2" rx=".8" transform="rotate(45 20.2 3.2)"/><circle cx="8.6" cy="15.4" r="1.6" fill="var(--lb)"/>'
};
const logoCache=new Map();
