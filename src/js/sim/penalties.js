/* ===== penalty enforcement: one rule-aware routine for every foul =====
   st = the situation at the snap {pos, yl (from the possessing team's own goal), down, togo}; f describes the foul:
     off   the foul is on the team that had the ball      yds   the distance
     spot  where it is enforced from (default: the previous spot; pass the spot of the foul where the rules use it)
     auto  automatic first down      lod  loss of down      dpi  a spot foul: the ball goes to the spot, not half the distance
     ns    a foul during a return by the team that took possession: no line to gain, a new series starts where it is enforced
   Half the distance to the goal line applies to every foul; a down is replayed unless the rules say otherwise; the line to
   gain stays where it was, so 1st & 10 + 10 yards replayed is 1st & 20 and a defensive foul that reaches the line is a first down */
function penEnforce(st,f){
  const ltg=st.yl+st.togo,base=f.spot!=null&&!f.dpi?f.spot:st.yl;let y;
  if(f.ns){
    if(f.off){y=Math.min(f.yds,Math.floor(base/2));if(y<1)return null;const yl=base-y;return {pos:st.pos,yl,down:1,togo:Math.min(10,100-yl),y,fd:true,to:false,ns:true};}
    y=Math.min(f.yds,Math.floor((100-base)/2));if(y<1)return null;const yl=base+y;return {pos:st.pos,yl,down:1,togo:Math.min(10,100-yl),y,fd:true,to:false,ns:true};}
  if(f.off){
    y=Math.min(f.yds,Math.floor(base/2));if(y<1)return null;const yl=base-y;
    if(yl>=ltg)return {pos:st.pos,yl,down:1,togo:Math.min(10,100-yl),y,fd:true,to:false};
    const nd=st.down+(f.lod?1:0);
    if(nd>4){const ny=Math.max(1,Math.min(99,100-yl));return {pos:1-st.pos,yl:ny,down:1,togo:Math.min(10,100-ny),y,fd:false,to:true};}
    return {pos:st.pos,yl,down:nd,togo:Math.min(ltg,100)-yl,y,fd:false,to:false};}
  y=f.dpi!=null?Math.min(f.dpi,99-st.yl):Math.min(f.yds,Math.floor((100-base)/2));if(y<1){if(!f.auto)return null;y=0;}   /* at the 1 the ball can't move, but an automatic first down still stands */
  const yl=base+y;
  if(f.auto||yl>=ltg)return {pos:st.pos,yl,down:1,togo:Math.min(10,100-yl),y,fd:true,to:false};
  return {pos:st.pos,yl,down:st.down,togo:ltg-yl,y,fd:false,to:false};}
