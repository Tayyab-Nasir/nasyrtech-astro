// Evaluate light in deck coordinates (metres), after instancing. The same
// window spacing and centre line drive the mouldings and the projected light.
export const windowBay={first:-25.5,spacing:.99,centre:1.38};

export const cabinUniforms = `
  uniform vec2 uDeck;

  float windowLightAt(vec3 point, float slope, float spread) {
    float d = max(0.,point.x + 3.30);
    float along = point.z + d * slope - (${windowBay.first});
    float z = mod(along + .495, ${windowBay.spacing}) - .495;
    float y = point.y - ${windowBay.centre} + d*.156;
    vec2 q = vec2(z / .228, y / .337);
    float feather = min(1.48, spread + d*.157);
    return 1.-smoothstep(1.-feather,1.+feather,length(q));
  }

  float pool(vec2 delta, vec2 scale) {
    vec2 v=delta*scale;
    return exp(-dot(v,v));
  }
`;

export const cabinLighting = `
  vec3 room = vCabin - vec3(0.,uDeck.x,0.);
  vec3 normalWorld = inverseTransformDirection(normal,viewMatrix);
  float side = abs(room.x);
  float y = room.y;
  // Soft floor bounce and the occlusion under the seat pans are also
  // visible in the two deck plans.
  float under = smoothstep(.02,.86,y);
  float facingUp = max(0.,normalWorld.y);
  outgoingLight *= mix(vec3(.42,.45,.53),vec3(1.),under*.84+.16*facingUp);
  if (uDeck.y > .5) {
    float distanceToWall = max(0.,3.16-side);
    float ceiling = smoothstep(1.87,2.02,y);
    float wall = smoothstep(3.02,3.16,side);
    float lightFacing = max(0.,dot(normalWorld,vec3(-.814,.134,.565)));
    vec3 albedo = diffuseColor.rgb*(1.-metalnessFactor*.86);

    // Directional light through the left-hand oval panes, softer cloud
    // return from the opposite side, with a penumbra that opens across the aisle.
    float direct = windowLightAt(room,.69,.18) * exp(-.39*max(0.,room.x+3.23));
    float bounce = windowLightAt(vec3(-room.x,room.y,room.z),-.42,.82) * exp(-distanceToWall*1.5);
    float daylight = exp(-distanceToWall*1.55) * exp(-abs(y-1.38)*2.3);
    vec3 illumination = vec3(1.,.726,.419) * direct*(.28+3.7*lightFacing)
      + vec3(.47,.735,1.) * (bounce*.67+daylight*.48);
    outgoingLight += albedo * illumination;
    outgoingLight += vec3(.28,.47,.68)*daylight*wall*.38;

    // An amber ribbon in the baggage-bin recess, cooler skylight along
    // the centre of the arch, and individual reading-light pools.
    float inner = pool(vec2(side-1.65,y-2.27),vec2(3.35,6.2));
    float outer = pool(vec2(side-3.13,y-1.967),vec2(3.55,6.35));
    float overhead = pool(vec2(side-1.18,y-2.34),vec2(4.1,6.3));
    float led = exp(-length(vec2(side-1.665,y-2.248))*20.);
    float fixture = mod(room.z+25.38+.775,1.55)-.775;
    float spot = pool(vec2(side-2.39,fixture+.075),vec2(4.6,2.65));
    float cove = inner*1.37+outer*.91+overhead*.68;
    vec3 amber = vec3(1.,.565,.221);
    outgoingLight *= mix(vec3(1.),vec3(.53,.62,.81),ceiling);
    outgoingLight += albedo * (amber * (cove + .42 * spot * ceiling)
      + vec3(.19,.26,.51) * smoothstep(1.86,2.48,y));
    outgoingLight += amber * (led*1.8 + .12*cove);
    // Individual fibre tips follow the upper arch. Limit their contrast at
    // grazing angles and at the far end of the cabin to prevent flicker.
    if (uDeck.x>1. && y>2.36 && side<1.52){
      vec2 grid=room.xz*7.;
      vec2 cell=floor(grid);
      vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      vec3 star=fract((seed.xxy+seed.yzz)*seed.zyx);
      float r=length(fract(grid)-.18-star.xy*.64);
      float dotLight=(1.-smoothstep(.012,.060,r))+.093*(1.-smoothstep(.04,.26,r));
      float visibility=(1.-smoothstep(1.24,1.52,side))*(1.-smoothstep(2.,6.,length(vViewPosition)));
      outgoingLight+=vec3(.72,.86,1.)*dotLight*star.z*visibility*1.72;
    }
  }
`;
