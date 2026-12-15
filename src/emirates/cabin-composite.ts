import * as T from 'three';

// One HDR render supplies both the finished colour and the depth for ambient
// occlusion. All distances below are in metres in the passenger's view space.
const vertexShader=`
  varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`;
const depthFunctions=`
  varying vec2 coord;
  uniform sampler2D depthMap;
  uniform mat4 inverseLens;
  uniform vec2 pixel;
  vec3 positionAt(vec2 p){
    vec4 v=inverseLens*vec4(p*2.-1.,textureLod(depthMap,p,0.).r*2.-1.,1.);
    return v.xyz/v.w;
  }`;

const contacts=depthFunctions+`
  uniform float focal;
  uniform float reach;

  // Keep the normal on this surface at silhouettes and at the edges of
  // thin parts such as the latch. Differencing across the gap causes halos.
  vec3 tangentAt(vec3 p, vec2 stepUV) {
    vec3 a=positionAt(coord+stepUV)-p;
    vec3 b=p-positionAt(coord-stepUV);
    return abs(a.z)<abs(b.z)?a:b;
  }

  void main(){
    vec3 p=positionAt(coord);
    if(p.z < -45.){gl_FragColor=vec4(0.);return;}
    vec3 n=normalize(cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y))));
    float angle=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 spiral=vec2(cos(angle),sin(angle));
    float radius=min(102.,focal*reach/-p.z);
    float total=0.;
    for (int i=0;i<16;i++){
      float t=(float(i)+.65)/16.;
      vec2 offset=round(spiral*(1.5+radius*t*t))*pixel;
      vec3 dir=positionAt(coord+offset)-p;
      float d=max(length(dir),.00001);
      float inside=max(0.,dot(n,dir)/d-.062);
      total+=inside*(1.-smoothstep(.015,reach,d));
      spiral=mat2(-.73737,.67549,-.67549,-.73737)*spiral;
    }
    gl_FragColor=vec4(min(1.,total*.208),0.,0.,1.);
  }`;

const finish=depthFunctions+`
  uniform sampler2D radiance;
  uniform sampler2D occlusion;
  uniform vec2 stride;
  void main(){
    float z=positionAt(coord).z;
    float sum=0.,weight=0.;
    // Bilateral reconstruction prevents shadow from bleeding onto the sky
    // or onto the upholstery in front of a darker panel.
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 pos=coord+vec2(float(i),float(j))*stride;
      float delta=abs(z-positionAt(pos).z);
      float w=1./(1.+delta*74./max(1.,-z));
      sum+=texture2D(occlusion,pos).r*w;
      weight+=w;
    }
    float ao=sum/weight;
    vec3 light=texture2D(radiance,coord).rgb;
    light*=exp(-vec3(1.42,1.33,1.21)*ao);
    vec2 field=coord-.5;
    light*=1.055-.49*dot(field,field);
    gl_FragColor=vec4(light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function cabinComposite(renderer:T.WebGLRenderer) {
  // Keep the normal renderer available on devices lacking float targets.
  if(!renderer.extensions.has('EXT_color_buffer_float'))return;
  const context=renderer.getContext() as WebGL2RenderingContext;
  const counts=context.getInternalformatParameter(context.RENDERBUFFER,context.RGBA16F,context.SAMPLES) as Int32Array;
  const size=new T.Vector2(),pixel=new T.Vector2(),stride=new T.Vector2();
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
  const hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:depth});
  const ao=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false});
  const uniforms={
    depthMap:{value:depth},inverseLens:{value:new T.Matrix4()},pixel:{value:pixel},
    stride:{value:stride},focal:{value:1},reach:{value:1},
    radiance:{value:hdr.texture},occlusion:{value:ao.texture},
  };
  const pass=(fragmentShader:string)=>new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,
  });
  const contactPass=pass(contacts),grade=pass(finish);
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),contactPass);
  screen.frustumCulled=false;
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);

  return (scene:T.Scene,camera:T.PerspectiveCamera,seated:boolean)=>{
    renderer.getDrawingBufferSize(size);
    // Limit the multisample attachments to a bounded memory budget.
    const pixels=size.x*size.y;
    const samples=pixels<2100000&&counts.includes(4)?4:0;
    if(hdr.samples!==samples){hdr.dispose();hdr.samples=samples;}
    hdr.setSize(size.x,size.y);
    const scale=Math.min(.75,Math.sqrt(870000/pixels));
    ao.setSize(Math.max(1,Math.floor(size.x*scale)),Math.max(1,Math.floor(size.y*scale)));
    pixel.set(1/size.x,1/size.y);stride.set(1/ao.width,1/ao.height);
    uniforms.inverseLens.value.copy(camera.projectionMatrixInverse);
    uniforms.focal.value=camera.projectionMatrix.elements[5]*size.y*.5;
    uniforms.reach.value=seated?.206:.64;
    renderer.setRenderTarget(hdr);renderer.render(scene,camera);
    renderer.setRenderTarget(ao);screen.material=contactPass;renderer.render(screen,lens);
    renderer.setRenderTarget(null);screen.material=grade;renderer.render(screen,lens);
  };
}
