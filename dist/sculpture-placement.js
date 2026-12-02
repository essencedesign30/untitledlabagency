const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};

export function heroRefractionBlend(canvas,headline,hero,viewportHeight) {
  const x=Math.min(canvas.right,headline.right,hero.right)-Math.max(canvas.left,headline.left,hero.left,0);
  const y=Math.min(canvas.bottom,headline.bottom,hero.bottom,viewportHeight)-Math.max(canvas.top,headline.top,hero.top,0);
  return smooth(Math.min(x,y)/24);
}

export function sculpturePlacement(layout,scroll) {
  const stop=Math.max(1,layout.dockY-layout.heroY);
  const progress=Math.max(0,Math.min(1,scroll/stop));
  const scale=1+(layout.dockSize/layout.side-1)*smooth(progress);
  const x=layout.heroX+(layout.dockX-layout.heroX)*smooth(progress);
  // Stay at one screen height until the document's dock catches the object.
  const y=Math.min(layout.heroY,layout.dockY-scroll);
  return {progress,scale,x,y,left:x-layout.side*scale/2,top:y-layout.side*scale/2};
}
