import * as T from './vendor/three.module.min.js';

// Sample the live scene depth for room corners and object contact. Both the editor
// and its exports use the same lighting and color pipeline.
export function interiorRenderer(renderer,viewWidth){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return null;
  const buffer=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,
    samples:Math.min(renderer.capabilities.maxSamples,viewWidth<660?2:4),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  });
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{
      beauty:{value:buffer.texture}, depth:{value:buffer.depthTexture},
      inverseProjection:{value:new T.Matrix4()}, projectionScale:{value:new T.Vector2()},
      texel:{value:new T.Vector2(1,1)},
    },
    vertexShader:`
      varying vec2 screenUV;
      void main(){
        screenUV=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D beauty, depth;
      uniform mat4 inverseProjection;
      uniform vec2 projectionScale, texel;
      varying vec2 screenUV;
      vec3 positionAt(vec2 uv,float z){
        vec4 p=inverseProjection*vec4(uv*2.-1.,z*2.-1.,1.);
        return p.xyz/p.w;
      }
      float occlusion(vec2 uv,vec3 center,vec3 normal){
        float z=texture2D(depth,uv).r;
        if(z>=.99998)return 0.;
        vec3 ray=positionAt(uv,z)-center;
        float lengthRay=length(ray);
        if(lengthRay>.52||lengthRay<.018)return 0.;
        float facing=max(dot(normal,ray/lengthRay)-.14,0.);
        return facing*(1.-smoothstep(.11,.52,lengthRay));
      }
      void main(){
        vec3 linearColor=texture2D(beauty,screenUV).rgb;
        float z=texture2D(depth,screenUV).r;
        vec3 center=positionAt(screenUV,z);
        // Forward differences are inexpensive. The nearest depth neighbor on
        // either side is used at a silhouette instead of crossing the edge.
        vec3 left=positionAt(screenUV-vec2(texel.x,0.),texture2D(depth,screenUV-vec2(texel.x,0.)).r);
        vec3 right=positionAt(screenUV+vec2(texel.x,0.),texture2D(depth,screenUV+vec2(texel.x,0.)).r);
        vec3 lower=positionAt(screenUV-vec2(0.,texel.y),texture2D(depth,screenUV-vec2(0.,texel.y)).r);
        vec3 upper=positionAt(screenUV+vec2(0.,texel.y),texture2D(depth,screenUV+vec2(0.,texel.y)).r);
        vec3 dx=abs(right.z-center.z)<abs(left.z-center.z)?right-center:center-left;
        vec3 dy=abs(upper.z-center.z)<abs(lower.z-center.z)?upper-center:center-lower;
        vec3 normal=normalize(cross(dx,dy)+vec3(0.,0.,1e-8));
        vec2 radius=projectionScale*.31/max(-center.z,.45);
        float shade=0.;
        if(z<.99998){
          for(int i=0;i<8;i++){
            float angle=float(i)*.78539816;
            vec2 shift=vec2(cos(angle),sin(angle))*radius;
            float scale=mod(float(i),2.)>.5?.65:1.;
            shade+=occlusion(clamp(screenUV+shift*scale,texel,vec2(1.)-texel),center,normal);
          }
        }
        gl_FragColor=vec4(linearColor*(1.-min(shade*.105,.27)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const screen=new T.Scene();
  const output=new T.Mesh(new T.PlaneGeometry(2,2),material);
  output.frustumCulled=false;
  screen.add(output);
  const screenCamera=new T.Camera();
  const size=new T.Vector2();
  return (scene,camera)=>{
    renderer.getDrawingBufferSize(size);
    const cap=Math.min(1,1536/Math.max(size.x,size.y));
    const width=Math.max(2,Math.floor(size.x*cap)),height=Math.max(2,Math.floor(size.y*cap));
    if(buffer.width!==width||buffer.height!==height)buffer.setSize(width,height);
    material.uniforms.texel.value.set(1/width,1/height);
    material.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
    material.uniforms.projectionScale.value.set(camera.projectionMatrix.elements[0]/2,camera.projectionMatrix.elements[5]/2);
    renderer.setRenderTarget(buffer);
    try{renderer.render(scene,camera);}
    finally{renderer.setRenderTarget(null);}
    renderer.render(screen,screenCamera);
  };
}
