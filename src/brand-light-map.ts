let shared:Promise<Uint16Array<ArrayBuffer>>|undefined;
export function readStudioRoom(){
  return shared??=decode().catch(error=>{shared=undefined;throw error;});
}
async function decode(){
  const url=new URL('./assets/studio-room-128.webp',import.meta.url);
  const res=await fetch(url,{signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw new Error('Studio light map unavailable');
  const bitmap=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  try{
    const width=384,height=512;
    if(bitmap.width!==width || bitmap.height!==height)throw new Error('Unexpected studio light map dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)throw new Error('Light map decoder unavailable');
    ctx.drawImage(bitmap,0,0);const source=ctx.getImageData(0,0,width,height).data;
    const pixels=new Uint16Array(source.length);
    for(let row=0;row<height;row++){
      let value=0;
      for(let column=0;column<width;column++){
        const i=4*(row*width+column),delta=source[i]|source[i+1]<<8;
        value+=(delta>>>1)^-(delta&1);
        pixels[i]=pixels[i+1]=pixels[i+2]=value;pixels[i+3]=0x3c00;
      }
    }
    return pixels;
  }finally{bitmap.close();}
}
