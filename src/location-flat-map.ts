import { Circle, FabricImage, Line, Path, StaticCanvas } from 'fabric';
import { flatProjection, landAsset, studioGeography } from './location-cartography';
import type { AtlasRenderer } from './location-cartography';

export async function createFlatMap(canvas: HTMLCanvasElement, geography = studioGeography): Promise<AtlasRenderer> {
  const source = new Image();
  source.src = landAsset;
  await source.decode();
  const plate = document.createElement('canvas');
  plate.width = 2048; plate.height = 1024;
  const brush = plate.getContext('2d');
  if (!brush) throw new Error('2D rendering unavailable');
  brush.drawImage(source, 0, 0, plate.width, plate.height);
  brush.globalCompositeOperation = 'source-in';
  const ink = brush.createLinearGradient(200, 0, 1050, 1000);
  ink.addColorStop(0, '#6e91fc'); ink.addColorStop(.52, '#3458c8'); ink.addColorStop(1, '#203982');
  brush.fillStyle = ink; brush.fillRect(0, 0, plate.width, plate.height);
  const board = new StaticCanvas(canvas, { enableRetinaScaling: false, renderOnAddRemove: false });
  board.setDimensions({width:'100%',height:'100%'},{cssOnly:true});
  const coast = new FabricImage(plate, { originX:'left', originY:'top', objectCaching:false });
  const gridInk = { stroke:'#86a7ff', opacity:.19, strokeWidth:1, objectCaching:false };
  let width=0, height=0, active: string | undefined;
  return {
    draw(size, _view, selected) {
      if (size.width===width && size.height===height && active===selected) return;
      width=size.width; height=size.height; active=selected;
      const dpr=Math.min(window.devicePixelRatio || 1, 1.65);
      for (const obj of board.getObjects()) {
        board.remove(obj);
        if (obj !== coast) obj.dispose();
      }
      board.setDimensions({width:Math.round(width*dpr),height:Math.round(height*dpr)}, {backstoreOnly:true});
      board.setViewportTransform([dpr,0,0,dpr,0,0]);
      const { originX, originY, unit } = flatProjection(size, geography.world);
      const px=(lon:number)=>originX+lon*unit, py=(lat:number)=>originY-lat*unit;
      coast.set({left:px(-180),top:py(90),scaleX:360*unit/plate.width,scaleY:180*unit/plate.height});
      board.add(coast);
      for (let lon=-165;lon<180;lon+=15) board.add(new Line([px(lon),py(85),px(lon),py(-85)],gridInk));
      for (let lat=-75;lat<=75;lat+=15) board.add(new Line([px(-180),py(lat),px(180),py(lat)],gridInk));
      const home=geography.positions[selected], x=px(home.lon), y=py(home.lat);
      for(const id of geography.routeStops ?? Object.keys(geography.positions)) {
        if(id===selected)continue;
        const city=geography.positions[id];
        const endX=px(city.lon), endY=py(city.lat);
        const peakY=Math.min(y,endY)-Math.min(Math.abs(x-endX)*.22, height*.23);
        board.add(new Path(`M ${x} ${y} Q ${(x+endX)/2} ${peakY} ${endX} ${endY}`, {
          fill:'',stroke:'#c5deff',opacity:.83,strokeWidth:1.35,strokeDashArray:[4,4],objectCaching:false,
        }));
      }
      for (const radius of [12,18]) board.add(new Circle({left:x,top:y,radius,originX:'center',originY:'center',fill:'transparent',stroke:'#c9ddff',strokeWidth:1,opacity:radius===12?.6:.24}));
      board.renderAll();
    },
    dispose() { void board.dispose(); },
  };
}
