import * as T from 'three'

// Keep depth alongside colour so the fence and walls still occlude moving residents.
export function backdrop(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  buildings: T.Group,
  people: T.Group,
) {
  const target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const size = new T.Vector2()
  const previous = new T.Matrix4(),
    projection = new T.Matrix4()
  const copy = makeCopy(target)
  function refresh() {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    people.visible = false
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    previous.copy(camera.matrixWorld)
    projection.copy(camera.projectionMatrix)
    people.visible = true
  }
  function render() {
    camera.updateMatrixWorld()
    if (
      renderer.shadowMap.needsUpdate ||
      !previous.equals(camera.matrixWorld) ||
      !projection.equals(camera.projectionMatrix) ||
      target.width !== renderer.domElement.width ||
      target.height !== renderer.domElement.height
    )
      refresh()
    const background = scene.background
    renderer.render(copy, camera)
    renderer.autoClear = false
    buildings.visible = false
    scene.background = null
    renderer.render(scene, camera)
    renderer.autoClear = true
    scene.background = background
    buildings.visible = true
  }
  return {
    render,
    dispose() {
      copy.geometry.dispose()
      copy.material.dispose()
      target.dispose()
    },
  }
}

function makeCopy(target: T.WebGLRenderTarget) {
  const copy = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { picture: { value: target.texture }, depth: { value: target.depthTexture } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D picture,depth;

    void main(){
      gl_FragColor=texelFetch(picture,ivec2(gl_FragCoord.xy),0);
      gl_FragDepth=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
      #include <colorspace_fragment>
    }`,
    }),
  )
  copy.frustumCulled = false
  return copy
}
