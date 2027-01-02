//////
/////
/////

///////////////OFFICIAL SHIPPED GAME VERSION, COMPLETE WITH MUSIC AND SOUNDS//////////////// WILL MAKE MORE DESTRUCTIBLES LATER
////////ADDING TIMED MODE FOR RUSH FUN..... HONESTLY LIL KIDS THESE DAYS JUST EANT THE DOPAMIN HIT SO......
/////
/////
//////
//////

let canvas = document.getElementById("renderCanvas");
var engine = null;
var scene = null;
var sceneToRender = null;
let loader = null;
let loadtype;
var strr = BABYLON.Vector3.Zero();
let stoppedx = false;
let file;
let ximg;
let xyz = 0
let courseloc;
let kicked = 0;
let blinkk = 1;
let intid = null;
let userusername;
let ball;
let importedmeshes = [];
let rend;
let failsafe = 0;
let animswitch = 0;
let resetalready = false;
let startloc;
let startsize;
let threshholdz = [[], [], [], [], []];
let unq1;
let attm = 0;
let tpulse = 0;
let startbbx = 1;
const pspeed = 0.05;
const pamp = 0.1;
const totalCountr = 20;
let taggedM = [];
let strtloc2;
let state = new Map();
state.set('kicks', 3);
let initialkicks = 3;
let isRELOAD = false;
let isOfficial = false;
let courseAggregates = [];
let courseExtras = []; // Holds voxel destructibles, glass shard systems, etc.
let wateragg = null;
let nol = null;
let hitANY;
let idle = 1 / 30;
let idle2 = 1000 / 30;
let currentrate;
let isHolding = false;
let isMobile = isMobileDevice();
let maxlow = startbbx / 0.5;
let rate = maxlow / 10;//ten levels of reaching lowest level of hitting, this one allows for more angular shots
let hitheight = 0;
let levelshower = 0;
let realputterh;
let pointerObserver = null;
let ballCollisionObserver = null;
let gravity = new BABYLON.Vector3(0, -10, 0);
const tempPos = new BABYLON.Vector3();
let distfr = 0;
let disball = ge('disball');
let actt = false;
let dyCamera = false;
const t_score = 500;
let waterhit = false;
let timed = false;
let tick = false;
let timeup = false;
let timeset;
let xtrrx = 0;

const color1 = new BABYLON.Color3(0.0, 1.0, 0.1);//green
const color2 = new BABYLON.Color3(1.0, 0.9, 0.0);//yellow
const color3 = new BABYLON.Color3(1.0, 0.05, 0.05);//red
const baseColors = [color1, color2, color3];
const golfballmass = 0.07;



let musicA;

//this loads sound... hopefully an be called outside the whole function
function setTime(y) {
    let x = y;
    let timeQ = 0;
    timed = true;
    if (x) {
        //set given time. only allows minutes
        timeQ = x * 60 * 1000;//to milliseconds
        state.set('timed', timeQ)
    }
    else {
        const randomMinutes = Number((Math.random() * 2.5 + 0.5).toFixed(1));
        timeQ = randomMinutes * 60 * 1000;
        state.set('timed', timeQ);
        x = randomMinutes;
    }
    showToast('Complete the course in ' + x.toString() + 'minutes', 2, 2000)
}

if (Parse.User.current()) {
    //if we have user logged in
    userusername = Parse.User.current().get('username')
}
function biasedRandom(min, max, power = 2) {
    return min + Math.pow(Math.random(), power) * (max - min);
}
function curveAroundMid(val, curve = 1.6) {
    const normalized = (val - 2) / 2;
    const curved = Math.sign(normalized) * Math.pow(Math.abs(normalized), curve);

    return (curved * 2) + 2;
}
function sch(key, val, exec) {
    const prev = state.get(key);

    if (Array.isArray(prev) && Array.isArray(val)) {
        const isSame = prev.length === val.length && prev.every((v, i) => v === val[i]);
        if (isSame) return true;
    } else if (prev === val) {
        return true;
    }

    //if the state has change, execute the value
    state.set(key, Array.isArray(val) ? [...val] : val);
    if (exec) exec();
    return false;
}
var createDefaultEngine = function () { return new BABYLON.Engine(canvas, graphicz !== 'High Fidelity', { preserveDrawingBuffer: true, stencil: true, disableWebGL2Support: false }); };
var createScene = async function () {
    //await audioEngine = new BABYLON.AudioEngine();
    const audioEngine = await BABYLON.CreateAudioEngineAsync();
    await document.fonts.load('bold 80px "ddt"');


    BABYLON.Effect.ShadersStore["cupFillVertexShader"] = `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 worldViewProjection;
  varying vec2 vUV;
  void main(void) {
    vUV = uv;
    gl_Position = worldViewProjection * vec4(position, 1.0);
  }
`;

    BABYLON.Effect.ShadersStore["cupFillFragmentShader"] = `
  precision highp float;
  varying vec2 vUV;
  uniform float fill;         // 0.0 (empty) to 1.0 (full)
  uniform float time;         // Surface ripple animation
  uniform vec4 fillColor;     // Changed from vec3 to vec4
  uniform vec4 bgColor;       // Changed from vec3 to vec4

  void main(void) {
    // Subtle sine wave at the liquid surface
    float wave = sin(vUV.x * 10.0 + time * 4.0) * 0.015;
    float activeWave = wave * smoothstep(0.0, 0.05, fill) * (1.0 - smoothstep(0.95, 1.0, fill));
    float surfaceLevel = fill + activeWave;

    // Anti-aliased horizontal cutoff
    float edge = smoothstep(surfaceLevel - 0.005, surfaceLevel + 0.005, vUV.y);
    
    // Mix full RGBA values directly
    gl_FragColor = mix(fillColor, bgColor, edge);
  }
`;

    BABYLON.Effect.ShadersStore["waterWaveVertexShader"] = `
    precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    uniform float time;
    varying float vHeight;

    void main(void) {
        vec3 pos = position;
        float wave1 = sin(pos.x * 0.5 + time) * 0.4;
        float wave2 = cos(pos.z * 0.4 + time * 0.8) * 0.4;
        pos.y = wave1 + wave2;
        vHeight = pos.y;
        gl_Position = worldViewProjection * vec4(pos, 1.0);
    }
`;

    BABYLON.Effect.ShadersStore["waterWaveFragmentShader"] = `
    precision highp float;
    varying float vHeight;
    uniform vec3 baseColor;
    uniform vec3 crestColor;

    void main(void) {
        // Subtle color shift between wave troughs (-0.8) and crests (+0.8)
        float factor = clamp((vHeight + 0.8) / 1.6, 0.0, 1.0);
        vec3 color = mix(baseColor, crestColor, factor * 0.35);
        gl_FragColor = vec4(color, 1.0);
    }
`;


    const ease = new BABYLON.CubicEase();
    ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEINOUT);


    BABYLON.SceneLoader.ShowLoadingScreen = false;
    engine.enableOfflineSupport = false;
    //engine.setHardwareScalingLevel(isMobile ? 2.0 : Math.max(0.75, 1 / window.devicePixelRatio));//high res test

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    engine.setHardwareScalingLevel(1 / dpr);

    const phs = { mass: golfballmass, restitution: 0.1, friction: 40 }; //Almost the mass of a real golf


    let baseVOL;
    if (localStorage.getItem('sound') == 'true') baseVOL = 1;
    else baseVOL = 0;

    // Scene
    let scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color3(0.54, 0.77, 0.98)
    scene.collisionsEnabled = true;

    const hvk = await HavokPhysics();
    const hk = new BABYLON.HavokPlugin(true, hvk);

    scene.enablePhysics(new BABYLON.Vector3(0, -10, 0), hk);
    scene.getPhysicsEngine().setTimeStep(idle);
    scene.getPhysicsEngine().setSubTimeStep(idle2)

    //timesstep
    // };

    /*
    let helper = scene.createDefaultEnvironment({ enableGroundShadow: false, createGround: false, skyboxSize: 300 });
    helper.setMainColor(new BABYLON.Color3(0.1, 0.61, 0.9));*/


    //let skybox = scene.getMeshByName("BackgroundSkybox");
    //skybox.scaling = new BABYLON.Vector3(10, 1, 10);
    //skybox.isPickable = false;

    //quickly round up the vectors
    function rvec(vec) {
        let xx = (vec.x).toFixed(4);
        let xy = (vec.y).toFixed(4);
        let xz = (vec.z).toFixed(4);

        let vecr = { 'x': xx, 'y': xy, 'z': xz };
        return vecr
    }

    const pH = new BABYLON.PhysicsHelper(scene);

    // Camera
    //const camera = new BABYLON.FollowCamera("mainCam", new BABYLON.Vector3(0,0,0), scene, null);
    const camera = new BABYLON.ArcRotateCamera("mainCam", 0, 1, 10, new BABYLON.Vector3(0, 0, 0), scene, null);

    camera.radius = 11;
    camera.maxCameraSpeed = 20;
    camera.noRotationConstraint = false;
    camera.cameraAcceleration = 0.007;
    camera.lowerHeightOffsetLimit = 1;
    camera.upperHeightOffsetLimit = 20;
    camera.attachControl(canvas, true);
    camera.checkCollisions = true;
    camera.collisionRadius = new BABYLON.Vector3(0.5, 0.5, 0.5);
    camera.upperRadiusLimit = 13;
    camera.lowerRadiusLimit = 7;
    camera.useAutoRotationBehavior = true;
    const arb = camera.autoRotationBehavior;

    if (arb) {
        arb.idleRotationSpeed = 0.1;
        arb.idleRotationWaitTime = 1000;
        arb.idleRotationSpinupTime = 4000;
        arb.zoomStopsAnimation = true;
    }

    const freecam = new BABYLON.FreeCamera('free cam', BABYLON.Vector3.Zero(), scene);


    const pipeline = new BABYLON.DefaultRenderingPipeline("miniaturePipeline", true, scene, []);

    pipeline.depthOfFieldEnabled = true;
    pipeline.depthOfFieldBlurLevel = BABYLON.DepthOfFieldEffectBlurLevel.Medium;
    pipeline.depthOfField.fStop = 1.9;
    pipeline.depthOfField.focalLength = 10;

    pipeline.samples = 2;
    //pipeline.fxaaEnabled = true;

    pipeline.imageProcessing.imageProcessingConfiguration = new BABYLON.ImageProcessingConfiguration();
    pipeline.imageProcessingEnabled = true;
    const imgProc = pipeline.imageProcessing;
    imgProc.toneMappingEnabled = true;
    imgProc.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
    imgProc.contrast = 1.25;
    imgProc.exposure = 1.05;

    imgProc.colorCurvesEnabled = true;
    if (imgProc.colorCurves) {
        imgProc.colorCurves.globalSaturation = 35;
    }

    imgProc.vignetteEnabled = true;
    imgProc.vignetteWeight = 1.8;
    imgProc.vignetteStretch = 0.5;
    imgProc.vignetteColor = new BABYLON.Color4(0.05, 0.02, 0.1, 0);

    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.95;
    pipeline.bloomWeight = 0.1;
    pipeline.bloomKernel = 32;
    pipeline.bloomScale = 0.1;

    pipeline.grainEnabled = true;
    pipeline.grain.intensity = 2;
    pipeline.grain.animated = false;

    pipeline.chromaticAberrationEnabled = true;
    pipeline.chromaticAberration.aberrationAmount = 5;

    const snapcam = new BABYLON.ArcRotateCamera('snapcam', 0, 0.8, 10, new BABYLON.Vector3(0, 0, 0), scene);
    snapcam.useAutoRotationBehavior = true;
    var arbsc = snapcam.autoRotationBehavior;
    arbsc.idleRotationSpeed = 4;
    arbsc.idleRotationSpinupTime = 700;
    arbsc.idleRotationWaitTime = 0;




    /* const p2 = new BABYLON.DefaultRenderingPipeline("p2", true, scene, []);
 
     {
         //for the main camera and snapcam at high fidelity graphics
         p2.depthOfFieldEnabled = true;
         p2.depthOfFieldBlurLevel = BABYLON.DepthOfFieldEffectBlurLevel.Medium;
         p2.depthOfField.fStop = 1.9;
         p2.depthOfField.focalLength = 10;
 
         p2.samples = 3;
         p2.fxaaEnabled = true;
 
         p2.imageProcessing.imageProcessingConfiguration = new BABYLON.ImageProcessingConfiguration();
         p2.imageProcessingEnabled = true;
         const iP2 = p2.imageProcessing;
         iP2.toneMappingEnabled = true;
         iP2.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
         iP2.contrast = 1.25;
         iP2.exposure = 1.05;
 
         iP2.colorCurvesEnabled = true;
         if (iP2.colorCurves) {
             iP2.colorCurves.globalSaturation = 35;
         }
 
         iP2.vignetteEnabled = true;
         iP2.vignetteWeight = 1.8;
         iP2.vignetteStretch = 0.5;
         iP2.vignetteColor = new BABYLON.Color4(0.05, 0.02, 0.1, 0);
 
         p2.bloomEnabled = true;
         p2.bloomThreshold = 0.9;
         p2.bloomWeight = 0.35;
         p2.bloomKernel = 64;
         p2.bloomScale = 0.1;
 
         p2.grainEnabled = true;
         p2.grain.intensity = 2;
         p2.grain.animated = false;
 
         p2.chromaticAberrationEnabled = true;
         p2.chromaticAberration.aberrationAmount = 5
     }
     */



    scene.activeCamera = camera;

    if (graphicz === 'High Fidelity') {
        pipeline.bloomScale = 0.05;
        pipeline.samples = 3;
        pipeline.addCamera(camera);
        pipeline.addCamera(snapcam);
        dyCamera = true;
    }
    else if (graphicz === 'Mid-Ware') {
        pipeline.samples = 1;
        dyCamera = true;
    }
    else { // 'Low End'
        dyCamera = false;
    }




    var elight = new BABYLON.DirectionalLight("Light1", new BABYLON.Vector3(1, -2, 1), scene);
    elight.diffuse = new BABYLON.Color3(1, 0.9, 0.8);
    elight.specular = new BABYLON.Color3(0.79, 0.79, 1);
    elight.position = new BABYLON.Vector3(-25, 80, -25);
    elight.autoCalcShadowZBounds = true;

    if (lightingx == 'natural') elight.intensity = 5;
    else if (lightingx == 'bright') elight.intensity = 7;
    else if (lightingx == 'normal') elight.intensity = 1;
    else if (lightingx == 'Sunny Asf') elight.intensity = 13;

    var elight2 = new BABYLON.HemisphericLight("Light2", new BABYLON.Vector3(-1, -1, -1), scene);
    elight2.diffuse = new BABYLON.Color3(0.9, 0.9, 0.9);
    elight2.specular = new BABYLON.Color3(1, 0.75, 0.66);
    elight2.intensity = 0.8;

    var elight3 = new BABYLON.HemisphericLight("Light3", new BABYLON.Vector3(1, -1, -1), scene);
    elight3.diffuse = new BABYLON.Color3(0.9, 0.9, 0.9);
    elight3.specular = new BABYLON.Color3(1, 0.75, 0.66);
    elight3.intensity = 0.7;



    var matt = new BABYLON.StandardMaterial("matt", scene);
    matt.diffuseColor = new BABYLON.Color3(1, 1, 1);
    matt.emissiveColor = new BABYLON.Color3(0.2, 0.2, 0.2);
    matt.disableLighting = true;

    const puttMats = [color1, color2, color3].map((col, idx) => {
        const m = new BABYLON.StandardMaterial("puttMat" + idx, scene);
        m.diffuseColor = col;
        m.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12); // Subtle highlight, no white glare
        m.ambientColor = col.scale(0.3); // Keeps shaded faces rich instead of muddy grey
        m.emissiveColor = col.scale(0.18)
        return m;
    });


    function updatePuttContrast(lightingMode) {
        // Scale down diffuse reflectivity as sun intensity increases
        let diffuseScale = 0.85;
        if (lightingMode === 'natural') diffuseScale = 0.35;
        else if (lightingMode === 'bright') diffuseScale = 0.25;
        else if (lightingMode === 'Sunny Asf') diffuseScale = 0.14;

        puttMats.forEach((m, idx) => {
            m.diffuseColor = baseColors[idx].scale(diffuseScale);
        });
    }

    // Call once on scene startup using your current lightingx
    updatePuttContrast(lightingx);

    var ballmat = new BABYLON.StandardMaterial("ballmat", scene);
    ballmat.specularColor = new BABYLON.Color3(.1, .1, .1);
    ballmat.specularPower = 0.3;
    ballmat.ambientColor = new BABYLON.Color3(.1, .1, .1);
    ballmat.diffuseColor = new BABYLON.Color3(.9, .9, .9);

    var altBallMat = new BABYLON.PBRMaterial("Plastic", scene);
    altBallMat.metallic = 0.1;
    altBallMat.roughness = 0.9;
    altBallMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    altBallMat.emissiveIntensity = 0.8;
    altBallMat.sheen.isEnabled = true;
    altBallMat.sheen.intensity = 0.8;
    altBallMat.reflectivityColor = new BABYLON.Color3(1, 1, 1);
    altBallMat.baseColor = new BABYLON.Color3(.98, .98, .98);

    var pullmat = new BABYLON.StandardMaterial("null", scene);
    pullmat.alpha = 0;

    var inmat = new BABYLON.StandardMaterial("nullx", scene);
    inmat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.2);

    var blmat = new BABYLON.StandardMaterial("nullxy", scene);
    blmat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.2);
    blmat.alpha = 0;

    // 4. Enable needAlphaBlending for alpha support
    const fillMat = new BABYLON.ShaderMaterial("fillMat", scene, "cupFill", {
        attributes: ["position", "uv"],
        uniforms: ["worldViewProjection", "fill", "time", "fillColor", "bgColor"],
        needAlphaBlending: true,
    });

    // 5. Set Color4 values (R, G, B, A)
    fillMat.setColor4("fillColor", new BABYLON.Color4(0.15, 0.65, 0.95, 0.9));  // Semi-transparent blue
    fillMat.setColor4("bgColor", new BABYLON.Color4(0.8, 0.8, 0.8, 0.5));
    fillMat.setFloat("fill", 0.0);
    fillMat.setFloat("time", 0.0);



    const nol = new BABYLON.SelectionOutlineLayer('outlay', scene);
    nol.outlineColor = BABYLON.Color3.White();
    nol.outlineThickness = 1;
    nol.occlusionStrength = 0.1;
    nol.occlusionThreshold = 0.0001;

    const dynTex = new BABYLON.DynamicTexture("discTex", { width: 256, height: 256 }, scene, true);
    dynTex.hasAlpha = true;

    const dytextmat = new BABYLON.StandardMaterial("discMat", scene);
    dytextmat.diffuseTexture = dynTex;
    dytextmat.emissiveTexture = dynTex;
    dytextmat.specularPower = 0.1;
    dytextmat.useAlphaFromDiffuseTexture = true;
    dytextmat.disableLighting = true;
    dytextmat.backFaceCulling = false;

    var shadowmat = new BABYLON.StandardMaterial('shadow', scene);
    shadowmat.diffuseColor = new BABYLON.Color3(.2, .2, .2);//this shadow mat will change colors if the put type is set to 'fill' type(upcoming type)
    shadowmat.specularColor = new BABYLON.Color3(0, 0, 0);
    shadowmat.specularPower = 0.05;
    shadowmat.alpha = 0.2;

    var water = BABYLON.MeshBuilder.CreateBox('water', { width: 500, height: 0.5, depth: 500 }, scene);
    water.position.y = 0;
    water.isPickable = false;
    water.isVisible = false;
    water.visibility = 0;


    let waterground = BABYLON.MeshBuilder.CreateGround('wave', { width: 300, height: 300, subdivisions: isMobile ? 12 : 25, updatable: true }, scene);
    waterground.receiveShadows = true;
    waterground.isPickable = false;

    const horizonplaner = BABYLON.MeshBuilder.CreateDisc('HORIZON', { radius: 700, tessellation: 32, updatable: false }, scene)
    horizonplaner.rotation.x = Math.PI / 2;
    horizonplaner.isPickable = false;

    /*const pureColorMat = new BABYLON.StandardMaterial("waveMat", scene);
    pureColorMat.diffuseColor = new BABYLON.Color3(0.0075, 0.0388, 0.25);//BEST COLOR POSSIBLE
    pureColorMat.specularColor = new BABYLON.Color3(0, 0, 0);
    pureColorMat.ambientColor = new BABYLON.Color3(0.031, 0.05, 0.26);
    pureColorMat.emissiveColor = new BABYLON.Color3(0.3375, 0.3375, 0.75);
    pureColorMat.specularPower = 0;
    waterground.material = pureColorMat*/


    const pureColorMat = new BABYLON.StandardMaterial("waveMat", scene);
    pureColorMat.diffuseColor = new BABYLON.Color3(0.0075, 0.0388, 0.25);//BEST COLOR POSSIBLE
    pureColorMat.specularColor = new BABYLON.Color3(0, 0, 0);
    pureColorMat.ambientColor = new BABYLON.Color3(0.031, 0.05, 0.26);
    pureColorMat.emissiveColor = new BABYLON.Color3(0.3375, 0.3375, 0.75);
    pureColorMat.specularPower = 0;
    horizonplaner.material = pureColorMat

    // Clone pureColorMat for the animated water so horizonplaner stays flat
    const waterWaveMat = pureColorMat.clone("waterWaveMat");

    const waterWavePlugin = new WaterWavePlugin(waterWaveMat, 300 / (isMobile ? 12 : 25));
    waterground.material = waterWaveMat;

    ge('lighth').onclick = changelight;
    ge('lightbtn').onclick = changelight;


    function changelight() {
        let newlight = toggler(ls.getItem('lighting'), lightrange);
        ls.setItem('lighting', newlight);
        lightingx = newlight;

        //toggle lighting and mention what light is set
        showToast(lightingx + ' lighting', 2, 1000);

        if (lightingx == 'natural') elight.intensity = 5;
        else if (lightingx == 'bright') elight.intensity = 7;
        else if (lightingx == 'normal') elight.intensity = 1;
        else if (lightingx == 'Sunny Asf') elight.intensity = 13;

        updatePuttContrast(lightingx)
    }


    ////CREATING A REDUNDANT SUN, BECAUSE MY LIL BRO WOULD LIKE IT THERE HAHA
    const sun = BABYLON.MeshBuilder.CreateSphere('THE_SUN', { diameter: 10, segments: 32 }, scene);
    sun.position = new BABYLON.Vector3(-100, 90, -100);
    sun.isPickable = false;
    const sunmat = new BABYLON.StandardMaterial('sunmat', scene);
    sunmat.emissiveColor = BABYLON.Color3.White();
    sunmat.disableLighting = true;
    sun.material = sunmat;

    const gll = new BABYLON.GlowLayer('glow', scene, { mainTextureFixedSize: isMobile ? 256 : 512, blurKernelSize: isMobile ? 64 : 128 });
    gll.intensity = 1.5;
    gll.addIncludedOnlyMesh(sun);

    gll.customEmissiveColorSelector = function (mesh, submesh, material, result) { if (mesh === sun) { result.set(1.0, 0.75, 0.1, 1.0) } }


    const shadowGenerator = new BABYLON.CascadedShadowGenerator(isMobile ? 1024 : 2048, elight);
    shadowGenerator.numCascades = isMobile ? 3 : 4;
    shadowGenerator.lambda = 0.7;                 // more resolution near the camera
    shadowGenerator.stabilizeCascades = true;     // reduces shimmering
    shadowGenerator.autoCalcDepthBounds = false;
    shadowGenerator.shadowMaxZ = 150;
    shadowGenerator.filter = BABYLON.ShadowGenerator.FILTER_PCF;
    shadowGenerator.filteringQuality = isMobile ? BABYLON.ShadowGenerator.QUALITY_MEDIUM : BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.02;
    shadowGenerator.transparencyShadow = true;
    shadowGenerator.enableSoftTransparentShadow = true;
    shadowGenerator.useOpacityTextureForTransparentShadow = true;


    scene.environmentLighting = 0.6;



    const generateRandomString = (length = 10) => Math.random().toString(20).substr(2, length);
    const random_name = generateRandomString(200) + '.glb';



    //CREATE RANDOM PATCHES OF BOXES TO SIMULATE LOW POLY GRASSES AND CLOUDS
    genBoxes(scene, shadowGenerator);
    genClouds(scene, shadowGenerator);


    //ADDS ALL THE KICKS INDICATORS
    {
        ge('infoblock').innerHTML = '';
        const kxnum = 3;
        for (let opx = 0; opx < kxnum; opx++) {
            let dud = document.createElement('button');
            dud.className = 'buttons duds';
            ge('infoblock').appendChild(dud);
        }
        checkkicks()
    }


    horizonplaner.position.y = -1;

    // Freeze static environment meshes
    horizonplaner.freezeWorldMatrix();
    sun.freezeWorldMatrix();





    //LOAD ALL IMPORTANT GAME ASSETS
    //LOADING THE VOXEL BALL, IT IS ONLY 3KB
    const loaded = await BABYLON.SceneLoader.ImportMeshAsync("mesh", "https://golf3.onrender.com/assets/", "nomatball.glb", scene);
    const voxelBALL = loaded.meshes[1];
    voxelBALL.setParent(null)
    loaded.meshes[0].dispose();
    voxelBALL.material = ballmat;


    voxelBALL.computeWorldMatrix(true);
    const vBounds = voxelBALL.getBoundingInfo().boundingBox;
    voxelBALL.bakeTransformIntoVertices(
        BABYLON.Matrix.Translation(-vBounds.center.x, -vBounds.center.y, -vBounds.center.z)
    );
    voxelBALL.refreshBoundingInfo();

    //voxelBALL.bakeCurrentTransformIntoVertices();
    //voxelBALL.scaling.setAll(1);

    voxelBALL.isVisible = false;
    voxelBALL.isPickable = false;
    const voxb = voxelBALL.clone('voxelball');

    const realputterx = await BABYLON.SceneLoader.ImportMeshAsync("mesh", "https://golf3.onrender.com/assets/", "golfputter.glb", scene);
    let realputter = realputterx.meshes[1];
    realputter.isPickable = false;
    realputter.setParent(null);
    realputterx.meshes[0].dispose();
    shadowGenerator.addShadowCaster(realputter);

    realputter.rotation = BABYLON.Vector3.Zero();
    realputter.rotationQuaternion = null;
    realputter.computeWorldMatrix(true);

    const pBounds = realputter.getBoundingInfo().boundingBox;
    realputter.bakeTransformIntoVertices(
        BABYLON.Matrix.Translation(-pBounds.center.x, -pBounds.maximum.y, -pBounds.center.z)
    );
    realputter.refreshBoundingInfo();

    const pivotNode = new BABYLON.TransformNode('pivotp', scene);
    pivotNode.position = new BABYLON.Vector3(0, 1.5, 0);//just a little to the top
    realputter.setEnabled(false);

    let tempClone = realputter.clone('putter');
    tempClone.setEnabled(false);




    ///////IMPORTED MESH ASSETS END






    //load all sound tracks
    const [hardhit, norhit, impactx, waterplop, stretched, playclick, readytoplay, sclick, music] = await Promise.all([
        BABYLON.CreateSoundAsync('hardshot', 'assets/metal-shot.wav'),
        BABYLON.CreateSoundAsync('normalshot', 'assets/ballhit.wav'),
        BABYLON.CreateSoundAsync('impact', 'assets/mixkit-light-impact-on-the-ground-2070.wav'),
        BABYLON.CreateSoundAsync('water plop', 'assets/freesound_community-water-splash-80537.mp3'),
        BABYLON.CreateSoundAsync('stretched', 'assets/stretch.wav'),
        BABYLON.CreateSoundAsync('click', 'assets/sounds/mixkit-camera-shutter-click-1133.wav'),
        BABYLON.CreateSoundAsync('ready', 'assets/Readyplay.wav'),
        BABYLON.CreateSoundAsync('sclick', 'assets/sounds/mixkit-single-classic-click-1116.wav'),
        BABYLON.CreateSoundAsync('music', 'assets/pripac-cozy-game-beats-323490.mp3', { autoplay: true, loop: true })
    ]);




    ///////////////ALL ASSETS LOADED


    //USER ASSETS LOADER
    let assetsManager = new BABYLON.AssetsManager(scene);
    assetsManager.useDefaultLoadingScreen = false;

    assetsManager.autoHideLoadingUI = false;

    window.addEventListener('pointerdown', () => {
        audioEngine.unlockAsync();
        if (BABYLON.Engine.audioEngine) {
            BABYLON.Engine.audioEngine.unlock();
            music.play()
        }
    }, { once: true });


    //makes a clicking sound when buttons are click
    document.addEventListener('click', (evx) => {
        const crrr = evx.target.closest('button:not(:disabled), input[type="button"]:not(:disabled), input[type="submit"]:not(:disabled)');
        const crr2 = evx.target.closest('.toasty');
        if (crrr) {
            playclick.volume = 0.7;
            playclick.play()
        }
        if (crr2) {
            sclick.volume = 0.7;
            sclick.play()
        }
    });


    assetsManager.reset();

    //load default course :)
    if (courseloc == undefined) { courseloc = 'https://golf3.onrender.com/boredApes.glb/' }

    if (courseloc.indexOf('/') > -1) {
        var rooturl = courseloc.slice(0, courseloc.lastIndexOf('/'));
        var filename = courseloc.slice(courseloc.lastIndexOf('/') + 1);
        assetsManager.addMeshTask("NEWSCENE", "", rooturl, filename);
        loadtype = 'url';
        assetsManager.load();
    }
    else {
        courseloc = cc;
        var filename = courseloc.slice(courseloc.lastIndexOf('/') + 1);
        assetsManager.addMeshTask("NEWSCENE", "", courseloc, filename);
        loadtype = 'url';
        assetsManager.load();
    }

    // Fog
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    //BABYLON.Scene.FOGMODE_LINEAR;

    scene.fogColor = new BABYLON.Color3(0.47, 0.71, 0.96);
    scene.fogDensity = 0.005;

    let positions = waterground.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const numberOfVertices = positions.length / 3;
    let timerr = 0;


    //CAN BE SELECTED MESH FOR BOXES AND CLASSIC... //expert mode will have an additional ui showing hit point
    const guix = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('UI');


    const pulser = new BABYLON.GUI.Ellipse('circle');
    pulser.width = '100px';
    pulser.height = '100px'
    pulser.color = 'white';
    pulser.thickness = 5;
    pulser.background = 'transparent';
    pulser.isPointerBlocker = false;
    pulser.isVisible = false;

    guix.addControl(pulser);

    //create expert mode ui
    const emm = new BABYLON.GUI.Rectangle('rect1');//this will cntrol the height hit of the putter
    emm.width = '20px';
    emm.height = '100px';
    emm.color = 'white';
    emm.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    emm.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_BOTTOM;
    emm.left = '10px';
    emm.bottom = '200px';

    emm.thickness = 5;
    emm.isPointerBlocker = true;
    emm.background = 'transparent';//this one is clickable when it is enabled
    emm.isVisible = false;//disable at first

    const lshgui = new BABYLON.GUI.Rectangle('rect1');
    lshgui.width = '20px';
    lshgui.height = '0px';
    lshgui.background = '#ffffff';
    lshgui.thickness = 0;
    lshgui.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;

    emm.addControl(lshgui);


    emm.onPointerDownObservable.add(function () {
        isHolding = true
    })

    emm.onPointerUpObservable.add(function () {
        isHolding = false
    })

    guix.addControl(emm);

    if (em === 'true') {
        emm.isVisible = true;
    }

    const labelPlane = BABYLON.MeshBuilder.CreatePlane("labelPlane", { width: 2, height: 2, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    labelPlane.material = dytextmat;
    labelPlane.setEnabled(false);
    labelPlane.renderingGroupId = 2;
    //scene.setRenderingAutoClearDepthStencil(1, false, false, false);

    labelPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    const aimHelper = BABYLON.CreateGreasedLine('dsh', {
        points: [new BABYLON.Vector3(0, 0, -0.2), new BABYLON.Vector3(0, 0, -0.4)], ribbonOptions: {
            directions: new BABYLON.Vector3(1, 0, 0),
            facesMode: BABYLON.GreasedLineRibbonFacesMode.FACES_MODE_DOUBLE_SIDED
        }
    },
        {
            width: 0.1,
            useDash: true,
            dashCount: 10,
            dashRatio: 0.2,
            color: BABYLON.Color3.White()
        }, scene);

    aimHelper.isPickable = false;
    aimHelper.isVisible = false;
    aimHelper.renderingGroupId = 1;

    /*if (em == 'true') aimHelper.setEnabled(false);
    else aimHelper.setEnabled(true);*/
    aimHelper.setEnabled(false);





    let taggedMeshes = gT('courseCHILD');
    const particleCount = 5;

    const SPS = new BABYLON.SolidParticleSystem("SPSx", scene);
    const boxModelx = BABYLON.MeshBuilder.CreateBox("boxxxx", { size: 0.1 }, scene);

    SPS.addShape(boxModelx, particleCount);
    boxModelx.dispose(); // Dispose original template mesh

    const spsMesh = SPS.buildMesh();
    const boxMat = new BABYLON.StandardMaterial("boxMat", scene);
    boxMat.specularColor = new BABYLON.Color3(0, 0, 0);
    spsMesh.material = boxMat;

    const maxDistance = 1.2;
    const emitSpeed = 0.03;


    // 3. Helper function to spawn/reset a particle under the sphere
    SPS.recycleParticle = (particle) => {
        // Spawn slightly below the sphere's current center
        let ranpso = BABYLON.Vector3.Zero();
        if (gM('ball')) ranpso = gM('ball').getAbsolutePosition();

        particle.position.copyFrom(ranpso);

        const theta = Math.random() * Math.PI * 1;
        const phi = Math.acos((Math.random() * 2) - 1);

        particle.velocity.x = Math.sin(phi) * Math.cos(theta) * emitSpeed;
        particle.velocity.y = Math.sin(phi) * Math.sin(theta) * emitSpeed;
        particle.velocity.z = Math.cos(phi) * emitSpeed;

        particle.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );
        particle.scaling.setAll(1);

        if (hitANY) particle.color = new BABYLON.Color3(0.6, 0.43, 0.41);
        //else if(waterhit) particle.color = new BABYLON.Color3(1, 1, 1);
        else particle.color = new BABYLON.Color3(1, 1, 1);
    };

    SPS.initParticles = () => {
        for (let p = 0; p < SPS.nbParticles; p++) {
            const particle = SPS.particles[p];
            SPS.recycleParticle(particle);

            const randomStep = Math.random() * (maxDistance / emitSpeed);
            particle.position.addInPlace(particle.velocity.scale(randomStep));
        }
    };

    SPS.updateParticle = (particle) => {
        if (!ball) return;

        const origin = ball.getAbsolutePosition();
        const dist = BABYLON.Vector3.Distance(particle.position, origin);

        if (dist >= maxDistance) {
            SPS.recycleParticle(particle);
            return particle;
        }

        particle.position.addInPlace(particle.velocity);
        particle.rotation.x += 0.02;
        particle.rotation.y += 0.02;

        const lifeRatio = 1 - (dist / maxDistance);
        particle.scaling.setAll(Math.max(0.01, lifeRatio));

        return particle;
    };

    SPS.initParticles();
    SPS.setParticles();
    spsMesh.setEnabled(false);


    function genBoxTrail(stop) {
        if (stop == 0) {
            //disable the spsmesh
            if (spsMesh.isEnabled() == true) spsMesh.setEnabled(false);
        }
        else {
            if (spsMesh.isEnabled() == false) spsMesh.setEnabled(true);
        }
    }





    let counterwater = 0;
    scene.registerBeforeRender(() => {
        const dt = engine.getDeltaTime() / (1000 / 60);
        tpulse += pspeed * dt;
        const scale = 1 + Math.sin(tpulse) * pamp;

        pulser.scaleX = scale;
        pulser.scaleY = scale;

        /*if (++counterwater % 2 === 0) {
            timerr += 0.025 * dt;
            for (let i = 0; i < numberOfVertices; i++) {
                const x = positions[i * 3];
                const z = positions[i * 3 + 2];

                const wave1 = Math.sin(x * 0.5 + timerr) * 0.3;
                const wave2 = Math.cos(z * 0.4 + timerr * 0.8) * 0.3;

                positions[i * 3 + 1] = wave1 + wave2;
            }

            waterground.updateVerticesData(BABYLON.VertexBuffer.PositionKind, positions);
            waterground.refreshBoundingInfo();

            const indices = waterground.getIndices();
            let normals = waterground.getVerticesData(BABYLON.VertexBuffer.NormalKind);
            BABYLON.VertexData.ComputeNormals(positions, indices, normals);
            waterground.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
        }*/

        waterWavePlugin.time = timerr;


        //SPS PARTICLES EFFECT ANIMATION HERE
        if (spsMesh.isEnabled() == true) { SPS.setParticles() }
        if (dyCamera) {
            //dynamic motion to camera -- should also work simply, when te ball moves
            if (ball && (camera.radius != distfr * 2 && camera.radius != 10) && stoppedx == false) {
                if (dyCamera && ball && !stoppedx) {
                    const targetRadius = distfr < 5 ? Math.max(distfr, 1.5) * 2 : 10;
                    camera.radius = BABYLON.Scalar.Lerp(camera.radius, targetRadius, 0.05 * dt);

                    const closeness = distfr < 5 ? 1 - (Math.max(distfr, 1.5) - 1.5) / 3.5 : 0;
                    const targetBeta = BABYLON.Scalar.Lerp(1.0, 1.25, closeness);
                    camera.beta = BABYLON.Scalar.Lerp(camera.beta, targetBeta, 0.05 * dt);
                }
                //capture distance from hole and multiply its distance by 2... which becomes its new radius... simple really
                if (distfr < 5) camera.radius = Math.max(distfr, 1.5) * 2;
                else camera.radius = 10;
            }
        }

        gll.isEnabled = camera.isInFrustum(sun) || scene.activeCamera !== camera;
    });


    function gM(name) {
        let gmm = scene.getMeshByName(name);
        return gmm;
    }

    function gT(name) {
        let gts = scene.getMeshesByTags(name);
        return gts;
    }

    function getBoxStates(farthestBoxPos, minThreshold = 0, maxThreshold = 4) {
        const boxCount = 5;
        const spacing = 1;
        const states = [];
        const stagger = 0.25

        for (let i = 0; i < boxCount; i++) {
            const distanceBehindFarthest = (boxCount - 1 - i) * spacing;
            const boxPos = farthestBoxPos - distanceBehindFarthest * stagger;

            const rawProgress = (boxPos - minThreshold) / (maxThreshold - minThreshold);
            const progress = Math.max(0, Math.min(1, rawProgress));

            let state = 0;//STATE 1(0) is GREEN
            if (progress >= 0.66) {
                state = 2; // State 3(2) (e.g., Red / Max)
            } else if (progress >= 0.33) {
                state = 1; // State 2(1) (e.g., Yellow / Mid)
            }

            states.push(state);
        }

        return states;
    }

    function updateImpulse(newText, multp = 1) {
        let mol = (multp / 4) * 60;
        if (mol < 40) mol = 40;

        const ctx = dynTex.getContext();
        ctx.clearRect(0, 0, 256, 256);

        //ctx.fillStyle = "rgba(30, 30, 30, 0)";
        //ctx.fillRect(0, 0, 512, 512);

        dynTex.drawText(
            newText,
            null, // null centers horizontally
            212,  // Y coordinate
            'bold ' + mol.toString() + 'px "dd"',
            "black",
            "transparent",
            true
        );
    }


    function tension(val, lastbox) {
        //4 is the limit... the value is a float
        //0-4 both the boxes and the distance
        //let me write it mathematically and plainly first... this is still hard to understand

        const xcd = getBoxStates(val);
        const outveri = [];

        sch('stretch', xcd, () => {
            //play stretch sound here
            stretched.setVolume(0.5);
            if (xcd[0] == 1) stretched.setVolume(0.7)
            else if (xcd[0] == 2) stretched.setVolume(0.9)
            stretched.play();
        })

        const puttzz = state.get('puttzz');

        if (putted == 'Boxes') {
            for (let nmx = 0; nmx < 5; nmx++) {

                //for each putt box. if nmx = 0; 0x4
                let echx = puttzz[nmx];

                const scd = xcd[nmx]; //this will choose the specific position of the box itself, will compare states next
                echx.material = puttMats[scd];
            }
        }
        else if (putted == "Classic") {
            //I forgot what classic is again...
            let impval = xtrrx;
            updateImpulse(impval.toFixed(2), val);
        }
        else if (putted == "Fill") {
            //for fill, fill up the circle and change its color
            const t = Math.max(0, Math.min(1, (val / 4)));

            // Hue in degrees: 120 = Green, 60 = Yellow, 0 = Red
            const hue = (1 - t) * 120;
            const saturation = 1.0;
            const value = 1.0;

            alpha = 0.9;

            // Convert HSV to Color3, then attach alpha for Color4
            const rgb = BABYLON.Color3.FromHSV(hue, saturation, value);
            fillMat.setColor4('fillColor', new BABYLON.Color4(rgb.r, rgb.g, rgb.b, alpha));
            if (val > 3.9) {
                stretched.volume = 0.9;
                stretched.play()
            }
        }
        else if (putted == "Standard") {
            //will put something here later
            let impval = xtrrx;
            updateImpulse(impval.toFixed(2), val);
        }
    }






    //BALL DECONSTRUCTING
    function deconstruct() {
        const cdde = BABYLON.MeshBuilder.CreateBox('decon', { size: startsize }, scene);
        cdde.position = gM('ball').getAbsolutePosition();
        const mmatrix = [];

        for (let y = 0; y < 4; y++) {
            const x = (Math.random()) + 0.05;
            const z = (Math.random()) + 0.09;

            const mattr = BABYLON.Matrix.Compose(
                new BABYLON.Vector3(0.5, 0.5, 0.5),
                BABYLON.Quaternion.Identity(),
                new BABYLON.Vector3(x, 0, z)
            )
            mmatrix.push(mattr);
        }
        cdde.thinInstanceAdd(mmatrix);

        //NOW ANIMATE
        BABYLON.Animation.CreateAndStartAnimation('decons', cdde, 'position', 60, 30, cdde.position.clone(), ((cdde.position).add(new BABYLON.Vector3(0, 0.9, 0))),
            BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, ease).onAnimationEnd = () => { cdde.dispose() }
    }

    function setSize(mesh, axis, targetSize) {
        mesh.computeWorldMatrix(true);
        const bbi = mesh.getBoundingInfo();
        const size = bbi.boundingBox.maximumWorld.subtract(bbi.boundingBox.minimumWorld);
        const currentSize = size[axis];
        if (currentSize === 0) return;

        const factor = targetSize / currentSize;
        mesh.scaling.scaleInPlace(factor);
        mesh.computeWorldMatrix(true);
        return mesh.getBoundingInfo().boundingBox.extendSizeWorld.y * 2
    }


    function swingPutter(pivot, startAngle, endAngle, scene, onComplete) {
        const fps = 60;
        const totalFrames = 10; // 0.5 seconds

        // Ease-in gives acceleration toward the bottom of the arc (impact)
        const ease = new BABYLON.QuadraticEase();
        ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEIN);

        BABYLON.Animation.CreateAndStartAnimation(
            "puttSwing",
            pivot,
            "rotation.x",
            fps,
            totalFrames,
            startAngle,
            endAngle,
            BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, // Play once, no loop/ping-pong
            ease,
            onComplete
        );
    }


    state.set('puttzz', [])
    let puttzz = state.get('puttzz');

    ge('fullscreen').onclick = function () {
        engine.switchFullscreen(true)
        showToast('fullscreen-ed', 1, 2000);
    }


    var position_disk = BABYLON.MeshBuilder.CreateDisc('disc_putt', { tessellation: 6, radius: 1 }, scene);
    //position_disk.rotation.x = Math.PI/2;
    position_disk.enableEdgesRendering();
    position_disk.edgesColor = new BABYLON.Color4(1, 1, 1, 1);
    position_disk.isVisible = false;
    position_disk.material = shadowmat;



    var pulling_disk = BABYLON.MeshBuilder.CreateDisc('holder', { tessellation: 8, radius: 100 }, scene);
    pulling_disk.material = pullmat;
    pulling_disk.rotation.x = Math.PI / 2;
    pulling_disk.position.z = -0.1;
    position_disk.parent = pulling_disk;
    pulling_disk.material = blmat;
    position_disk.renderingGroupId = 1;



    var inpointer = BABYLON.MeshBuilder.CreateBox("inpointer", { size: 0.13 }, scene);
    inpointer.parent = pulling_disk;
    inpointer.isPickable = false;
    inpointer.material = inmat;
    inpointer.isVisible = false;

    var spect = BABYLON.MeshBuilder.CreateBox("boxx", { size: 0.1 }, scene);
    spect.material = pullmat;
    spect.isPickable = false;



    for (var x = 0; x < 5; x++) {
        var putt = BABYLON.MeshBuilder.CreateBox("putt" + x.toString(), { size: 0.09, flat: true, updatable: false }, scene);
        putt.material = puttMats[0];
        putt.isVisible = false;
        putt.isPickable = false;
        putt.parent = spect;
        putt.scaling.x = 1.9;
        putt.scaling.z = 2;
        putt.scaling.y = 1.4;
        putt.renderOverlay = false;
        putt.overlayAlpha = 1;
        putt.renderingGroupId = 1;
        puttzz.push(putt);
    }

    aimHelper.setParent(spect);




    ge('expertbtn').onclick = function () {
        settingsswitch('expert_mode', 'expertbtn');
        em = ls.getItem('expert_mode');
        if (em === 'true') {
            emm.isVisible = true;
            aimHelper.setEnabled(false);
        }
        else { emm.isVisible = false; aimHelper.setEnabled(true) }
    }


    ge('showinfo').onclick = function () {
        //toggle camera if user wants to look around, also disables picking, no ball playing on freecam
        if (scene.activeCamera == camera) {
            freecam.position = camera.position;
            scene.activeCamera = freecam;
            camera.detachControl(canvas)
            freecam.attachControl(canvas, true);
            freecam.target = gM('ball').getAbsolutePosition();
            pipeline.bloomScale = 0.1;

            pipeline.addCamera(freecam);
            showToast('Wander your eyes', 1, 2000);
            if (putted == 'Boxes') { pulser.isVisible = false }
            pulling_disk.setEnabled(false)
        }
        else {
            showToast('Gaze upon thy ball!', 1, 2000);
            if (putted == 'Boxes') { pulser.isVisible = true }
            pipeline.removeCamera(freecam);
            pipeline.bloomScale = 0.05;
            scene.activeCamera = camera;
            freecam.detachControl(canvas)
            camera.attachControl(canvas, true);
            pulling_disk.setEnabled(true)
        }
    }



    function onBallCollision(collision) {
        const colvalue = typeof collision.impulse === "number"
            ? collision.impulse
            : collision.impulse?.length() ?? 0;

        if (collision.collidedAgainst?.transformNode?.name?.toLowerCase().includes('course')) {
            if (colvalue > 2) {
                ball.outlineWidth = 0.09;
                impactx.volume = Math.min(colvalue / 15, 1.0);
                impactx.play();
                setTimeout(() => { if (ball) ball.outlineWidth = 0.05; }, 80);
            }
        }
    }

    function spawnOrUpdateBall(position) {
        if (ball) {
            if (ball.physicsBody) {
                if (ballCollisionObserver) {
                    ball.physicsBody.getCollisionObservable().remove(ballCollisionObserver);
                    ballCollisionObserver = null;
                }
                if (ball.physicsBody.shape) {
                    ball.physicsBody.shape.dispose();
                }
                ball.physicsBody.dispose();
            }
            ball.dispose();
            ball = null;
        }

        switch (gshape) {
            case "Box":
                ball = BABYLON.MeshBuilder.CreateBox("ball", { size: startbbx }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.BOX, phs, scene);
                break;
            case "Cylinder":
                ball = BABYLON.MeshBuilder.CreateCylinder("ball", {
                    diameter: startbbx,
                    tessellation: 3,
                    height: startbbx * 0.3
                }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.CYLINDER, phs, scene);
                break;
            case "Sphere":
                ball = BABYLON.MeshBuilder.CreateGoldberg("ball", { size: startbbx }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                break;
            case "Voxel":
                ball = voxelBALL.clone("ball");
                ball.scaling.setAll(startbbx);
                ball.isVisible = true;
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                break;
            default: // null / IcoSphere
                ball = BABYLON.MeshBuilder.CreateIcoSphere("ball", {
                    radius: startbbx / 2,
                    subdivisions: 4,
                    flat: true
                }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                break;
        }

        ball.position.copyFrom(position);
        ball.physicsBody.disablePreStep = true;
        ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
        ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());
        ball.physicsBody.linearDamping = 5;
        ball.physicsBody.angularDamping = 5;

        ball.material = ballmat;
        ball.checkCollisions = true;
        ball.isPickable = false;
        shadowGenerator.addShadowCaster(ball);
        nol.addSelection(ball);
        camera.lockedTarget = ball;

        ball.physicsBody.setCollisionCallbackEnabled(true);
        ballCollisionObserver = ball.physicsBody.getCollisionObservable().add(onBallCollision);
    }




    assetsManager.onTaskSuccessObservable.add(async function (task) {
        //disable ball physics for a while
        scene.physicsEnabled = false;
        const bwhite = BABYLON.Color3.White();
        task.loadedMeshes[0].computeWorldMatrix(true);
        task.loadedMeshes.forEach(xf => xf.computeWorldMatrix(true));
        ge("play").disabled = true;
        ge("pauseb").disabled = true;
        ge("captureb").disabled = true;

        if (!isRELOAD && loadtype == 'file') {
            initialkicks = 3;
            resetGameState(3)
        }

        //still dont understand why I did this, removed their parent, and set positions to their own positions???
        /*if (courseloc == 'https://golf3.onrender.com/boredApes.glb/') {
            for (var rt = 0; rt < task.loadedMeshes.length; rt++) {
                task.loadedMeshes[rt].parent = null;
                task.loadedMeshes[rt].position = task.loadedMeshes[rt].position
            }
        }*/

        //task.loadedMeshes[0].position = task.loadedMeshes[0].position
        //const root = task.loadedMeshes;
        //root.computeWorldMatrix(true);


        let checkerx = [];

        task.loadedMeshes.forEach((nmesh) => {
            checkerx.push(((nmesh.name).toLowerCase()).slice(0, 6));
        });

        if (checkerx.indexOf("start") == -1 || checkerx.indexOf("end") == -1 || checkerx.indexOf("course") == -1) {
            //IF YOU DIDN'T LABEL A START OR A END FOR THE GOLF COURSE
            //dispose the import and tell the viewer he is a brokie
            task.loadedMeshes[0].dispose(false, true);

            let ydw = showToast('No GAME... your import does not contain a start,end, or a course', 1, 5000, function () {
                ydw.innerHTML = '<a href="info.html">Wanna learn to make a basic course</a>', 1, 5000
            });
            ydw.style.right = "auto";
            ydw.style.left = "10px";
            console.error("No GAME : your game has no start or finish marked, watch BASIC GOLF course modeling on <a src='https://'>https</a>");
            return;
        }
        else {
            let stmesh = gM("start");
            stmesh.computeWorldMatrix(true);
            startloc = stmesh.getAbsolutePosition().clone();
            tempPos.copyFrom(startloc);

            if (putted == 'Boxes') pulser.isVisible = true;

            let bbx;
            let bby;
            let bbz;
            const gitcourse = gM("course");

            if (scene.getNodeByName("course").getChildMeshes().length == 0) {
                bbx = gitcourse.getBoundingInfo().boundingBox.maximumWorld.x;
                bby = gitcourse.getBoundingInfo().boundingBox.maximumWorld.y;
                bbz = gitcourse.getBoundingInfo().boundingBox.maximumWorld.z;
            }
            else {
                bbx = gitcourse.getBoundingInfo().boundingBox.maximumWorld.x;
                bby = gitcourse.getBoundingInfo().boundingBox.maximumWorld.y;
                bbz = gitcourse.getBoundingInfo().boundingBox.maximumWorld.z;
            }


            startbbx = (stmesh.getBoundingInfo().boundingBox.extendSizeWorld.y * 1.7);//almost full start mesh height. *2 is full height
            startsize = startbbx;

            //realputter.scaling.setAll(startbbx * 20);//set imported putter size

            xyz = 0;
            let bbxz;
            if (bbx > bbz) {
                bbxz = bbx + (gitcourse.scaling.x * 0)
            }
            else {
                bbxz = bbz + (gitcourse.scaling.z * 0)
            }

            //THE WATER IS RIGHT BELOW THE COURSE, ONCE THE BALL HITS THE MESH IT WILL RESET THE BALL... while the helper ground will show the shadow. this setup will increase performance
            const { min } = gitcourse.getHierarchyBoundingVectors(true);
            //rootNode.position.y -= min.y;

            water.position.y = (min.y);//the most lowest meshes' end, this ensures the ball hits the limit fast enough
            gM('grassHolder').position.y = min.y;
            waterground.position.y = (min.y + (startbbx));
            horizonplaner.unfreezeWorldMatrix();
            horizonplaner.position.y = min.y - 2;
            horizonplaner.freezeWorldMatrix();

            //camera.radius = bbxz;
            camera.lowerBetaLimit = 0.02;
            camera.upperBetaLimit = Math.PI / 2.7;

            snapcam.radius = bbxz;
            snapcam.lowerRadiusLimit = bbxz - (bbxz * 0.25);
            snapcam.upperRadiusLimit = bbxz + (bbxz * 0.25);


            if (gM('ball') == null) {
                pivotNode.setParent(null);
                realputter.setParent(null);
                //set the size and height once!!!!
                realputterh = setSize(realputter, 'y', startbbx * 18);
                pivotNode.setParent(spect);
                pivotNode.position = new BABYLON.Vector3(0, realputterh, 0);

                realputter.setParent(pivotNode);
                realputter.position = new BABYLON.Vector3(0, 0, 0); // Adjust Y if the mesh origin is at its center vs bottom


                realputter.rotation = new BABYLON.Vector3(Math.PI, 0, 0);

                setSize(voxelBALL, 'y', startbbx);//set imported ball size

                switch (gshape) {
                    case null:
                        ball = BABYLON.MeshBuilder.CreateIcoSphere("ball", { radius: (startbbx / 2), subdivisions: 4, flat: true }, scene);
                        ball.position.copyFrom(startloc);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                        break;
                    case "Box":
                        ball = BABYLON.MeshBuilder.CreateBox("ball", { size: startbbx }, scene);
                        ball.position.copyFrom(startloc);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.BOX, phs, scene);
                        break;
                    case "Cylinder":
                        ball = BABYLON.MeshBuilder.CreateCylinder("ball", { diameter: startbbx, tessellation: 3, height: (startbbx * 0.3) }, scene);
                        ball.position.copyFrom(startloc);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.CYLINDER, phs, scene);
                        break;
                    case "Sphere":
                        ball = BABYLON.MeshBuilder.CreateGoldberg("ball", { size: startbbx }, scene);
                        ball.position.copyFrom(startloc);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                        break;
                    case "Voxel":
                        ball = voxelBALL.clone('ball');
                        ball.isVisible = true;
                        ball.position.copyFrom(startloc);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                        break;
                }


                ball.physicsBody.disablePreStep = true;
                ball.physicsBody.setLinearVelocity(new BABYLON.Vector3(0, 0, 0));


                nol.addSelection(ball);

                ball.material = ballmat;
                //trail.material = trailM;
                ball.checkCollisions = true;

                ball.isPickable = false;
                shadowGenerator.addShadowCaster(ball);

                camera.lockedTarget = ball;
            }
            else {
                //get unique id and dispose appropriate meshes
                await fullreset();
                importedmeshes = [];

                ball.physicsBody.disablePreStep = true;
                ball.rotationQuaternion = null;
                ball.rotation.set(0, 0, 0);
                ball.scaling.setAll(1);

                const targetY = (gshape === "Cylinder") ? (startbbx * 0.3) : startbbx;
                setSize(ball, 'y', targetY);

                if (ball.physicsBody.shape) {
                    ball.physicsBody.shape.dispose();
                }

                let newShape;
                if (gshape === "Box") {
                    newShape = new BABYLON.PhysicsShapeBox(
                        BABYLON.Vector3.Zero(),
                        BABYLON.Quaternion.Identity(),
                        new BABYLON.Vector3(startbbx, startbbx, startbbx),
                        scene
                    );
                } else if (gshape === "Cylinder") {
                    newShape = new BABYLON.PhysicsShapeCylinder(
                        new BABYLON.Vector3(0, -(startbbx * 0.15), 0),
                        new BABYLON.Vector3(0, (startbbx * 0.15), 0),
                        startbbx / 2,
                        scene
                    );
                } else {
                    newShape = new BABYLON.PhysicsShapeSphere(
                        BABYLON.Vector3.Zero(),
                        startbbx / 2,
                        scene
                    );
                }

                newShape.material = phs;
                ball.physicsBody.shape = newShape;

                // 3. Re-position at the new start location
                ball.position.copyFrom(startloc);
                ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
                ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());
                ball.isVisible = true;
                camera.lockedTarget = ball;

                if (!isRELOAD) {
                    pivotNode.setParent(null);
                    pivotNode.position = new BABYLON.Vector3(0, 1.5, 0);
                    //create a new realputter from its hidden clone.. clone the clone and do the thing!
                    spawnOrUpdateBall(startloc);

                    realputter = tempClone.clone('realputter');//becomes the new real putter
                    realputter.setEnabled(false);
                    realputter.setParent(null);

                    realputterh = setSize(realputter, 'y', startbbx * 18);
                    pivotNode.setParent(spect);
                    pivotNode.position = new BABYLON.Vector3(0, realputterh, 0);

                    realputter.setParent(pivotNode);
                    realputter.position = new BABYLON.Vector3(0, 0, 0); // Adjust Y if the mesh origin is at its center vs bottom


                    realputter.rotation = new BABYLON.Vector3(Math.PI, 0, 0);

                    shadowGenerator.addShadowCaster(realputter);

                    setSize(voxelBALL, 'y', startbbx);//set imported ball size
                }
            }
            //scene.debugLayer.show();

            state.set('checkpoint', rvec(startloc));
            stmesh.isVisible = false;
            gM("end").isVisible = true;

            for (let ms = 0; ms < task.loadedMeshes.length; ms++) {
                //WILL DEFINATELY ATTEND TO THIS LATER!
                let m = task.loadedMeshes[ms];
                let mname = m.name.toLowerCase();
                importedmeshes.push(m.uniqueId);
                m.isPickable = false;

                const groups = getAnimationGroupsForMesh(m, task.loadedAnimationGroups);
                const animated = isMeshAnimated(m, task.loadedAnimationGroups);

                //ALL EXPLOSIVES WILL BE VISIBLE, and They give out a radial explosion
                //The variable are as follows: radius(0-9), strength(0-9) and Countdown(0-9 seconds) eg explosive34 ... the origin equals the position of the explosive itself
                //This will also include some normal variables... not realy important
                if (mname == '__root__') {
                    //dunno what to use this for yet
                }
                if (mname.indexOf("explosive") > -1) {
                    {
                        //EXPLOSIVES with countdown
                        let iom = mname.indexOf("explosive");
                        let explosivex = m;
                        let origin = explosivex.getAbsolutePosition();
                        let radius = 2;
                        let strength = 0.7;
                        let cdx = 0;
                        if (mname.length > iom + 9) radius = Number(mname.slice(iom + 9, iom + 10));
                        if (mname.length > iom + 10) strength = Number(mname.slice(iom + 10, iom + 11)) * 0.1;
                        if (mname.length > iom + 11) cdx = Number(mname.slice(iom + 11, iom + 12)) * 1000;


                        const expag = new BABYLON.PhysicsAggregate(explosivex, BABYLON.PhysicsShapeType.MESH, { mass: 1, restitution: 0, friction: 0 }, scene);
                        expag.setCollisionCallbackEnabled(true);
                        explosivex.physicsBody.getCollisionObservable().add(function (collision) {
                            //if it collided against ball, it will explode
                            if (collision.collidedAgainst.transformNode.name == 'ball') { explode(origin, strength, radius, cdx, explosivex); explosivex.dispose() }
                        });
                        courseAggregates.push(expag);

                        m.renderOutline = true;
                        m.outlineWidth = 0.06;
                        m.outlineColor = bwhite
                        shadowGenerator.addShadowCaster(m);
                        m.receiveShadows = true;
                    }
                }
                else if (mname.indexOf("glass") > -1) {
                    //The imported GLASS will be replaced by SPS or PCS with its corresponding shape - this one might be hard
                    //WILL BE IMPLEMENTED LATER... IMPLEMENTED NOW, NOT TESTED YET
                    let iom = mname.indexOf("glass");

                    let thr = 3;
                    let massx = 1;

                    if (mname.length > iom + 5) thr = Number(mname.slice(iom + 5, iom + 6));
                    if (mname.length > iom + 6) massx = Number(mname.slice(iom + 6, iom + 7));

                    const shardexp = await createShards(m, { mass: massx, threshhold: thr });

                    shadowGenerator.addShadowCaster(m);
                    courseAggregates.push(shardexp);
                    courseExtras.push(m);

                    m.receiveShadows = true;
                    m.renderOutline = true;
                    m.outlineWidth = 0.05;
                    m.outlineColor = bwhite

                }
                else if (mname.indexOf('breakable') > -1) {
                    let mass = 3;
                    let iom = mname.indexOf("glass");
                    if (mname.length > iom + 5) mass = Number(mname.slice(iom + 9, iom + 6));

                    //create voxels for the breakable, experimental
                    const vox = await createVoxelDestructible(scene, [m], {
                        voxelSize: 0.25, fitTo: 6, shadowGenerator: shadowGenerator, fillDepth: 3, voxelMass: (0.25 / mass)
                    });
                    vox.watch(ball);
                    courseExtras.push(vox);

                    //vox.addImpactor(ball);
                    vox.renderOutline = true;
                    vox.outlineWidth = 0.06;
                    vox.outlineColor = new BABYLON.Color3(1, 1, 1);
                    vox.receiveShadows = true;
                }

                else if (mname.indexOf("bouncer") > -1) {
                    {
                        let iom = mname.indexOf("bouncer");
                        let bouncerx = m;
                        let mass = 1;
                        let restitution = 3;
                        if (mname.length > iom + 7) mass = Number(mname.slice(iom + 7, iom + 8)) * 0.1;
                        if (mname.length > iom + 8) restitution = Number(mname.slice(iom + 8, iom + 9)) * 10;
                        let baggg = new BABYLON.PhysicsAggregate(bouncerx, BABYLON.PhysicsShapeType.CONVEX_HULL, { mass: 1, restitution: restitution, friction: 0 }, scene);
                        m.renderOutline = true;
                        m.outlineWidth = 0.04;
                        m.outlineColor = bwhite
                        shadowGenerator.addShadowCaster(m);
                        m.receiveShadows = true;

                        courseAggregates.push(baggg);

                    }
                }

                else if (mname.indexOf("custom") > -1) {
                    {
                        let iom = mname.indexOf("custom");
                        //Will be executed in the order of MASS, RESTITUTION, FRICTION --- MASS is required
                        let mass = Number(mname.slice(iom + 6, iom + 7)) * 0.1;
                        let restitution = 0;
                        let friction = 0.5;
                        if (mname.length == 6) mass = 1;
                        if (mname.length > iom + 7) restitution = Number(mname.slice(iom + 7, iom + 8)) * 0.1;
                        if (mname.length > iom + 8) friction = Number(mname.slice(iom + 8, iom + 9)) * 0.1;

                        /*
                        const physh = new BABYLON.PhysicsShapesConvexHull(m, scene);
                        physh.material = { friction: friction, restitution: restitution };

                        const bodyp = new BABYLON.PhysicsBody(m, BABYLON.PhysicsMotionType.ANIMATED, false, scene);
                        bodyp.shape = physh;
                        bodyp.setMassProperties({ mass: mass });
                        bodyp.disablePreStep = false;*/

                        if (animated) {
                            const agg = new BABYLON.PhysicsAggregate(
                                m,
                                BABYLON.PhysicsShapeType.CONVEX_HULL,
                                { mass: mass, friction: friction, restitution: restitution },
                                scene
                            );
                            agg.body.setMotionType(BABYLON.PhysicsMotionType.ANIMATED);
                            agg.body.disablePreStep = false;
                            courseAggregates.push(agg);
                        } else {
                            const agg = new BABYLON.PhysicsAggregate(
                                m,
                                BABYLON.PhysicsShapeType.CONVEX_HULL,
                                { mass: mass, friction: friction, restitution: restitution },
                                scene
                            );
                            courseAggregates.push(agg);
                        }

                        /*DOESNT USE AGGREGATES ANYMORE
                        let customAggregate = new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.CONVEX_HULL, { mass: mass, restitution: restitution, friction: friction }, scene);
                        customAggregate.body.setMotionType(BABYLON.PhysicsMotionType.ANIMATED);
                        courseAggregates.push(customAggregate);*/
                        shadowGenerator.addShadowCaster(m);
                        m.receiveShadows = true;

                        m.renderOutline = true;
                        m.outlineWidth = 0.06;
                        m.outlineColor = bwhite

                    }
                }
                else if (mname.indexOf("start") > -1) {
                    {
                        strtloc2 = m.position;
                        m.isVisible = false;
                    }
                }
                else if (mname.indexOf("end") > -1) {
                    {
                        //Sets a new finish point
                        finishPoint = m;
                        m.material.alpha = 0;
                        m.isVisible = false;
                        console.log('end added: ' + m.uniqueId)
                        m.visibility = 0
                    }
                }
                else if (mname == "water") {
                    //DONT KNOW WHTA TO DO WITH THIS YET
                }
                else if (mname.indexOf("course") > -1) {
                    {
                        let iom = mname.indexOf("course");
                        let coursex = m;
                        coursex.computeWorldMatrix(true);

                        let restitution = 0;
                        let friction = 400;
                        coursex.isPickable = false;
                        if (mname.length > iom + 7) restitution = Number(mname.slice(iom + 7, iom + 8)) * 0.1;
                        if (mname.length > iom + 8) friction = Number(mname.slice(iom + 8, iom + 9)) * 0.1;
                        let basephy = { restitution: restitution, friction: friction };

                        if (m.getChildMeshes().length == 0) {
                            //HE HAS NO CHILD... CHILDLESS.... Cant make a good joke out of this

                            //const baseShape = new BABYLON.PhysicsBody(coursex, BABYLON.PhysicsMotionType.DYNAMIC, false, scene);
                            //baseShape.setMassProperties({ mass: 0 });
                            //baseShape.material = basephy;

                            const aggrecou = new BABYLON.PhysicsAggregate(coursex, BABYLON.PhysicsShapeType.MESH, basephy, scene);
                            BABYLON.Tags.AddTagsTo(coursex, 'courseCHILD');
                            courseAggregates.push(aggrecou);
                            taggedM.push(coursex);

                            /*const clonedc = m.clone('shadowcourse', null, false, false);
                            clonedc.position.y = m.getAbsolutePosition().y + 0.5;
                            clonedc.visibility = 0;
                            shadowGenerator.addShadowCaster(clonedc);*/

                            coursex.receiveShadows = true;
                            shadowGenerator.addShadowCaster(coursex);

                            m.renderOutline = true;
                            m.outlineWidth = 0.06;
                            m.outlineColor = bwhite

                        }
                        else {
                            //if it does have child meshes inside it
                            const parentNode = coursex;

                            const parentBody = new BABYLON.PhysicsBody(
                                parentNode,
                                BABYLON.PhysicsMotionType.STATIC,
                                false,
                                scene
                            );

                            const containerShape = new BABYLON.PhysicsShapeContainer(scene);
                            let childSh = []

                            parentNode.getChildMeshes().forEach((childMesh) => {
                                if (childMesh.getTotalVertices() > 0) {
                                    const childShape = new BABYLON.PhysicsShapeConvexHull(childMesh, scene);
                                    containerShape.addChildFromParent(parentNode, childShape, childMesh);
                                    childSh.push(childShape);
                                    shadowGenerator.addShadowCaster(childMesh);
                                    childMesh.receiveShadows = true;
                                    childMesh.isPickable = false;

                                    BABYLON.Tags.AddTagsTo(childMesh, 'courseCHILD');
                                    taggedM.push(childMesh);

                                    childMesh.renderOutline = true;
                                    childMesh.outlineWidth = 0.06;
                                    childMesh.outlineColor = new BABYLON.Color3(1, 1, 1);
                                }
                            });

                            //Assigning the compound shape and mass to the parent body
                            parentBody.shape = containerShape;
                            parentBody.shape.material = basephy;
                            parentBody.setMassProperties({ mass: 0 });

                            courseExtras.push({
                                dispose: () => {
                                    childSh.forEach(shape => shape.dispose());
                                    containerShape.dispose();
                                    parentBody.dispose();
                                }
                            });
                        }
                    }
                }
                else if (mname.indexOf("kicks") > -1) {
                    state.set('kicks', mname.slice(5));
                    ge('infoblock').innerHTML = '';
                    initialkicks = parseInt(mname.slice(5));

                    //ADDS ALL THE KICKS INDICATORS
                    const knum = parseInt(mname.slice(5));
                    for (let opx = 0; opx < knum; opx++) {
                        let dud = document.createElement('button');
                        dud.className = 'buttons duds';
                        ge('infoblock').appendChild(dud);
                    }
                    checkkicks();
                    m.isVisible = false
                }
                else if (mname.indexOf("deco") > -1) {
                    //DECO
                    //WILL BE USED LATER
                    shadowGenerator.addShadowCaster(m);
                    m.receiveShadows = true;

                    if (mname.length < 5) {
                        //ENABLE OUTLINE
                        m.renderOutline = true;
                        m.outlineWidth = 0.04;
                        m.outlineColor = bwhite
                    }

                }
                else if (mname == "background") {
                    {
                        let mybackground = String(mname.slice(10));
                        if (mybackground.startsWith('#') == false) { mybackground = "#" + mybackground }
                        scene.clearColor = BABYLON.Color3.FromHexString(mybackground);
                        m.dispose();
                    }
                }

                if (m.isVisible == true) { }
                let game_mat = scene.getMaterialByName("__GLTFLoader._default");
                if (game_mat) {
                    game_mat.emissiveColor = new BABYLON.Color3(.9, 0.45, 0.45);
                    game_mat.metallic = 0.02;
                    game_mat.roughness = 0.9;
                    game_mat.alpha = 1;

                }

                //m.position = m.position;

                if (mname.indexOf('course') > -1 || mname.indexOf('end') > -1 || mname.indexOf('bouncer') > -1 || mname.indexOf('explosive') > -1 || mname.indexOf('glass') > -1) {
                    m.freezeWorldMatrix();
                }

                if (ms == (task.loadedMeshes.length - 1) && failsafe == 1) {

                    if (putted == 'Classic' || putted == "Standard") labelPlane.position = ball.getAbsolutePosition().add(new BABYLON.Vector3(0, 1.5, 0));

                    //this is the last mesh or node in the loaded task..
                    failsafe = 0;
                }
                if (ms == (task.loadedMeshes.length - 1)) {
                    ball.disablePreStep = true;
                    ball.position.copyFrom(startloc);
                    ball.position.y += 0.2;
                    ball.computeWorldMatrix(true);

                    ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
                    ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());
                    camera.lockedTarget = ball;


                    // Re-enable physics sync on the next frame
                    scene.onBeforeRenderObservable.addOnce(() => {
                        if (ball && ball.physicsBody) {
                            ball.physicsBody.disablePreStep = false;
                            distfr = ball.getAbsolutePosition().subtract(gM('end').getAbsolutePosition()).length();
                            disball.innerHTML = distfr.toFixed(2) + ' units<br><sup> to hole</sup>';

                            ge("play").disabled = false;
                            ge("pauseb").disabled = false;
                            ge("captureb").disabled = false;


                            taggedMeshes = gT('courseCHILD');
                            gT('courseCHILD').forEach(m => genBoxes.check(scene, m));
                        }
                    });

                    scene.physicsEnabled = true;
                    gravity = scene.getPhysicsEngine().gravity;

                    finishedsetup()
                }
            }

            task.loadedAnimationGroups.forEach((animGroup) => {
                animGroup.start(true); // true = loop continuously
            });
        }


        //CHECK IF BALL COLLIDES WITH PHYSICAL MATERIAL TO PLAY SOUND
        ball.physicsBody.setCollisionCallbackEnabled(true);
        ballCollisionObserver = ball.physicsBody.getCollisionObservable().add(function (collision) {
            //if it collided against the course itself
            const colvalue =
                typeof collision.impulse === "number"
                    ? collision.impulse
                    : collision.impulse?.length() ?? 0;

            if ((collision.collidedAgainst.transformNode.name.toLowerCase()).indexOf('course') > -1) {

                if (colvalue > 2) {
                    //when ball hits a surface hard
                    ball.outlineWidth = 0.09;
                    impactx.volume = Math.min(colvalue / 15, 1.0);
                    impactx.play();

                    //basically a short flash on hard impact
                    setTimeout(() => { ball.outlineWidth = 0.05 }, 80)
                    //identifier... function for alerting the user of the ball hit... some sort of assurance when sound is disabled. Already implemented hehe
                }
            }

        });



        spect.position.copyFrom(ball.getAbsolutePosition());
        position_disk.edgesWidth = 2 + startbbx;

        maxlow = startbbx * 0.5;
        rate = maxlow / 10;

        //HERE CHECKPOINT!
        if (putted == 'Fill') {
            position_disk.material = null;
            position_disk.material = fillMat;
        }
        else if (putted == "Classic") {
            labelPlane.setEnabled(true);
            updateImpulse('0');
        }
        else if (putted == "Standard") {
            labelPlane.setEnabled(true);
            updateImpulse('0');
            realputter.setEnabled(true)
        }



        const absposf = ball.getAbsolutePosition();
        pulling_disk.position.set(absposf.x, absposf.y - (startbbx / 2), absposf.z);
        labelPlane.position = absposf.add(new BABYLON.Vector3(0, 1.5, 0));
        pivotNode.position.z = startbbx * 2;
        //pivotNode.setParent(puttzz[1]);//IT SHOULD FOLLOW THE LAST PUTT WHEN MOVING, SO PUTT IS THE PARENT




        ball.physicsBody.setLinearVelocity(new BABYLON.Vector3(0, 0, 0));
        ball.physicsBody.linearDamping = 5;
        ball.physicsBody.angularDamping = 5;


        {
            if (ls.getItem('sound') == "false") {
                audioEngine.volume = 0
            }
            else {
                audioEngine.volume = 1
            }
        }




        ge('putt').onclick = changedputt;
        ge('puth').onclick = changedputt;
        ge('resetball').onclick = resetBALL;
        ge('ball').onclick = changedball;

        function changedputt() {

            let newPutt = toggler(ls.getItem('puttz'), puttz);

            ge('xyzz3').innerHTML = newPutt;
            ge('xyzz2').innerHTML = newPutt;

            ls.setItem('puttz', newPutt);
            putted = ls.getItem('puttz')

            if (putted == 'Classic') {
                //the boxes and the stuffs here
                position_disk.isVisible = true;
                labelPlane.setEnabled(true);
                realputter.setEnabled(false);
                pulser.isVisible = false;
                for (var pn = 0; pn < 5; pn++) {
                    puttzz[pn].isVisible = false;
                }
            }
            else if (putted == 'Boxes') {
                labelPlane.setEnabled(false);
                position_disk.isVisible = false;
                realputter.setEnabled(false);
            }
            else if (putted == 'Fill') {
                labelPlane.setEnabled(false);
                position_disk.material = fillMat;
                position_disk.isVisible = true;
                realputter.setEnabled(false);
                pulser.isVisible = false;
                for (var pn = 0; pn < 5; pn++) {
                    puttzz[pn].isVisible = false;
                }
            }
            else if (putted == "Standard") {
                position_disk.isVisible = false;
                labelPlane.setEnabled(true);
                updateImpulse('0');
                realputter.setEnabled(true);
                pulser.isVisible = false;
                for (var pn = 0; pn < 5; pn++) {
                    puttzz[pn].isVisible = false;
                }
            }
        }


        function resetBALL() {
            let resetpos = state.get('checkpoint');
            disablepuller();
            ball.physicsBody.disablePreStep = true;
            ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
            ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());

            ball.position.set(resetpos.x, resetpos.y, resetpos.z);
            ball.computeWorldMatrix(true);

            scene.onBeforeRenderObservable.addOnce(() => {
                if (ball && ball.physicsBody) {
                    ball.physicsBody.disablePreStep = false;
                }
            });


            enablepuller();

            //labelPlane.position = ball.getAbsolutePosition().add(new BABYLON.Vector3(0, 1.5, 0));
            showToast('Ball reset', 1, 3000);
            spect.position.copyFrom(ball.getAbsolutePosition());
            /*tempPos.set(resetpos.x, resetpos.y, resetpos.z);
            spect.position.copyFrom(ball.getAbsolutePosition())*/
        }


        function changedball() {
            let newBall = toggler(ge('xyzz').innerHTML, shapez);
            ge('xyzz').innerHTML = newBall;
            ls.setItem('golf_shape', newBall);
            gshape = newBall;

            //change the ball in the scene itself
            //First discard the existing ball
            let oldballpos = ball.getAbsolutePosition();
            spawnOrUpdateBall(oldballpos);

            //then position it at the position last one was removed
            resetBALL()
        }

        ge('graphicsbtn').onclick = function () {
            let newgra = toggler(ls.getItem('graphics'), extras);

            ge('xyzz5').innerHTML = newgra;
            ls.setItem('graphics', newgra);
            graphicz = ls.getItem('graphics');


            //now we change graphics
            pipeline.removeCamera(camera);
            pipeline.removeCamera(snapcam);
            pipeline.removeCamera(freecam);

            if (graphicz === 'High Fidelity') {
                pipeline.bloomScale = 0.05;
                pipeline.samples = 3;
                pipeline.addCamera(camera);
                pipeline.addCamera(snapcam);
                dyCamera = true;
            }
            else if (graphicz === 'Mid-Ware') {
                pipeline.samples = 1;
                dyCamera = true;
            }
            else { // 'Low End'
                dyCamera = false;
            }

            // Re-attach freecam if the user is currently in free-look mode
            if (scene.activeCamera === freecam) {
                pipeline.bloomScale = 0.1;
                pipeline.samples = 4;
                pipeline.addCamera(freecam);
            }
        }


        const binfo = ge('Binfo');
        const angvel = ge('angvel');
        const endx = gM("end");
        const playbutt = ge("play");
        const wonEl = ge('won');
        const cttt = ge('timecounter');
        let frameCounter = 0;
        let fctemp = 0;
        let isEND = false;


        const havokRayResult = new BABYLON.PhysicsRaycastResult();
        const rayStart = new BABYLON.Vector3();
        const rayEnd = new BABYLON.Vector3();
        let prevBallPos = new BABYLON.Vector3();
        const tempVel = new BABYLON.Vector3();
        const tempAngVel = new BABYLON.Vector3();



        let torad = 0;
        const flatMask = new BABYLON.Vector3(1, 0, 1);
        const pullDelta = new BABYLON.Vector3();
        const startlinex = new BABYLON.Vector3(0, 0, -0.2);
        const sttdj = new BABYLON.Vector3();

        let pickedval;
        let grR = isMobile ? 1.4 : 1.0;
        let nupperadd = new BABYLON.Vector3();


        if (timed) {
            //countdown
            timeset = state.get('timed') + Date.now();
        }

        const waterbounds = water.getBoundingInfo().boundingBox.extendSizeWorld.y + water.getAbsolutePosition().y;//outermost top of the 



        /****** SPECIAL SECTION ******/
        rend = scene.onBeforeRenderObservable.add(async () => {
            //pipeline.depthOfField.focusDistance = camera.radius * 1000;//might not work
            if (failsafe == 1) return
            else if (failsafe == 0 && scene.physicsEnabled == false) scene.physicsEnabled = true;


            let bv = ball.physicsBody.getLinearVelocity();
            let avl = ball.physicsBody.getAngularVelocity();
            let t_v = bv.length();
            const newVEL = 'v = ' + (t_v).toFixed(2) + 'm/s';
            const newANG = 'w = ' + (avl.length()).toFixed(2) + 'm/s';

            if (tick) {
                //countdown, starts when tick is true at play button
                //if saved time =>set time
                let diff = timeset - Date.now();

                if (diff <= 0) {
                    timeup = true;
                    tick = false;
                    cttt.innerHTML = '00:00';
                }
                else { timeup = false; if (++frameCounter % 4 === 0) { cttt.innerHTML = String((diff / 1000) / 60).padStart(2, '0') + ':' + String((diff / 1000) % 60).padStart(2, '0') } }
            }

            if (++frameCounter % 4 === 0) {
                binfo.innerHTML = newVEL;
                angvel.innerHTML = newANG;
                distfr = ball.getAbsolutePosition().subtract(endx.getAbsolutePosition()).length();
                isEND = ball.intersectsMesh(endx, false);
            }

            let getkicks = state.get('kicks');


            const ballPos = ball.getAbsolutePosition();
            const ballRadius = startbbx;

            // Initialize prevBallPos on the first frame
            if (prevBallPos.lengthSquared() === 0) {
                prevBallPos.copyFrom(ballPos);
            }

            if (t_v > 2) {
                // Cast from slightly above the previous position down to the bottom of the current position
                rayStart.set(prevBallPos.x, prevBallPos.y + ballRadius, prevBallPos.z);
                rayEnd.set(ballPos.x, ballPos.y - ballRadius, ballPos.z);

                havokRayResult.reset();
                scene.getPhysicsEngine().raycastToRef(rayStart, rayEnd, havokRayResult);

                if (havokRayResult.hasHit) {
                    const hitBody = havokRayResult.body;
                    const hitName = hitBody?.transformNode?.name?.toLowerCase() || "";

                    // Ignore hits against the ball itself or the water trigger
                    if (hitName !== "ball" && hitName !== "water") {
                        const surfaceY = havokRayResult.hitPointWorld.y;
                        const ballBottomY = ballPos.y - ballRadius;

                        // If the bottom of the ball penetrated below the Havok surface
                        if (ballBottomY < surfaceY - 0.1) {
                            if (kicked != 0) {
                                ball.position.y = surfaceY + ballRadius + 0.01;
                                if (bv.y < 0) {
                                    tempVel.set(bv.x, 0, bv.z);
                                    ball.physicsBody.setLinearVelocity(tempVel);
                                }
                            }
                            else { ball.position = startloc; console.log('revived') }
                        }
                    }
                }
            }

            // Save current position for the next frame
            prevBallPos.copyFrom(ball.getAbsolutePosition());


            if ((kicked != 0 && getkicks == 0 && isEND == false && stoppedx === true && xyz == 0) || timeup == true) {

                //USER LOST

                //verify loss again!
                if (ball.intersectsMesh(endx, true) == true && timeup == false) {
                    //do nothing at all
                }
                else {
                    xyz = 1;
                    let score = (t_score - (distfr * 10)).toFixed(0);

                    setTimeout(() => {
                        genExplosion(ball.getAbsolutePosition(), scene);
                    }, 500);

                    setTimeout(() => {

                        music.setVolume(1);
                        ge('losewinin').innerHTML = "YOU LOSE";
                        ge('losewinin').style.color = "var(--pink)";
                        camera.useAutoRotationBehavior = true;

                        if (engine.isFullscreen) {
                            engine.exitFullscreen();
                        }

                        showToast('YOU LOST, BRO!', 2, 5000);
                        ge("gameMenu").style.display = "none";
                        ge("won").style.display = "flex";
                        //Calculate finish time
                        const stt = parseInt(sessionStorage.getItem('start time'));
                        const endtime = ((Date.now() - stt) / 1000).toFixed(2);


                        ge('wintime').innerHTML = 'Time : ' + endtime + 's, Distance From hole: ' + distfr.toFixed(2) + ' units';

                        //Save to SERVER if user is logged in!
                        if (Parse.User.current()) {
                            const levels = Parse.Object.extend("record");
                            const lve = new levels();
                            lve.save({ creator: userusername, time: endtime, strikes: getkicks, stat: 'lost', score: score }).then((levels) => {
                                console.log('saved info');
                            },
                                (error) => {
                                    console.log(error)
                                }
                            )
                        }
                    }, 2000)
                }

            }
            else if (isEND == true && xyz == 0 && kicked != 0) {
                //VERIFY AGAIN
                if (ball.intersectsMesh(endx, true) == false) {
                    //do nothing at all
                }

                else {
                    tick = false;//you won bro, now it stops ticking
                    xyz = 1;
                    setTimeout(() => {
                        let chp = state.get('checkpoint');
                        const exp = genExplosion(new BABYLON.Vector3(chp.x, chp.y, chp.z), scene);
                        exp.scaling.multiplyInPlace(new BABYLON.Vector3(2, 2, 2)); //BIGGER EXPLOSION
                    }, 500);

                    //USER WIN

                    //Calculate finish time
                    const stt = parseInt(sessionStorage.getItem('start time'));
                    const endtime = ((Date.now() - stt) / 1000).toFixed(2);

                    setTimeout(() => {
                        music.setVolume(1);
                        ge('losewinin').innerHTML = "YOU WIN";
                        ge('losewinin').style.color = "var(--green)";
                        ge("won").style.display = "flex";
                        camera.useAutoRotationBehavior = true;


                        ge('wintime').innerHTML = 'Time :- ' + endtime + ' seconds';

                        //ask if user wants to replay or go to menu to load a new course


                        //Save to SERVER if user is logged in!
                        if (Parse.User.current()) {
                            const levels = Parse.Object.extend("record");
                            const lve = new levels();
                            lve.save({ creator: userusername, time: endtime, strikes: getkicks, stat: 'won', score: '500' }).then((levels) => {
                                console.log('saved info');
                            },
                                (error) => {
                                    console.log(error)
                                }
                            );
                        }
                    }, 2000)
                }
            }
            else {
                //Break the funtion if its already a win or a loss
                if (wonEl.style.display == 'flex') return
                //NO WIN YET                                            


                //let this calc the difference in position of the ball.
                let lastpos = state.get('checkpoint');
                if (frameCounter % 4 === 0) {
                    hitANY = taggedMeshes.some((target) => ball.intersectsMesh(target, true));
                }

                if (ball.getAbsolutePosition().y - ballRadius <= waterbounds && kicked != 0) {
                    //dispose the ball first... or rather make it invisible +the trail
                    ball.isVisible = false;
                    spsMesh.isVisible = false;//replced trailmesh


                    if (camera.lockedTarget != null) {
                        const hitposs = camera.lockedTarget.getAbsolutePosition().clone();
                        camera.lockedTarget = null;
                        camera.target = hitposs;
                        waterplop.volume = 0.5;
                        waterplop.play();
                        deconstruct()
                    }

                    //THE BALL WILL BE PUT IN THE PREVIOUS POSITION

                    if (resetalready == false) {
                        setTimeout(
                            function () {
                                disablepuller()
                                //ball.physicsBody.disablePreStep = true;
                                ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
                                ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());

                                ball.position.x = lastpos.x;
                                ball.position.y = lastpos.y;
                                ball.position.z = lastpos.z;
                                ball.isVisible = true;
                                resetalready = true;


                                if (animswitch == 0) {
                                    animswitch = 1;
                                    setTimeout(() => {
                                        BABYLON.Animation.CreateAndStartAnimation('camerapan', camera, 'target', 60, 30, camera.target.clone(), ball.position,
                                            BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, ease).onAnimationEnd = () => {
                                                camera.lockedTarget = ball;
                                                spsMesh.isVisible = true;
                                                ball.isVisible = true;
                                                animswitch = 0;
                                                //ball.physicsBody.disablePreStep = false;
                                                enablepuller();
                                                resetalready = false;
                                                if (putted == "Boxes") {
                                                    if (spect.isVisible == false) { position_disk.isVisible = false; spect.isVisible = true; pulser.isVisible = false; }
                                                }
                                            };

                                    }, 200);
                                    pulling_disk.setEnabled(true)
                                }
                                showToast("Ball Revived", 2, 2000);
                                //PLAY minus 1 kinda sound
                            }, 100
                        )
                    }
                }
                else if (t_v < 0.01 && actt == false) {
                    if (!stoppedx) {
                        enablepuller();
                        stoppedx = true;

                        //aimHelper.isVisible = true;
                        //aimHelper.setPoints([startlinex, new BABYLON.Vector3(0, 0, -0.4)]);
                    }
                }
                else if (t_v > 0.03) {
                    if (stoppedx == true) {
                        disablepuller();
                    }
                    if (frameCounter % 4 === 0) { disball.innerHTML = distfr.toFixed(2) + ' units<br><sup> to hole</sup>' }
                    stoppedx = false;
                }
                if (t_v < 4 && t_v > 0.05) {
                    //slows the ball more when it is slow -- so it doesnt take ages to stop
                    ball.physicsBody.getAngularVelocityToRef(tempAngVel);
                    tempAngVel.scaleInPlace(0.85);
                    ball.physicsBody.setAngularVelocity(tempAngVel);
                }

                if (t_v < 0.05 && putted == 'Classic' && actt == false) {
                    //WHEN THE BALL IS MOVING FAST ENOUGH, ILL ADD CUSTOM CUBIC TRAILS HERE
                    attm += scene.getEngine().getDeltaTime() * 0.001;

                    let floff = Math.sin(attm * 2) * 0.1;//this plays float like anim
                    labelPlane.position.y = ball.getAbsolutePosition().y + 1.5 + floff;
                }
            }



            if (isHolding === true) {
                if (++fctemp % 10 === 0) {
                    if (hitheight != maxlow) {
                        //increase the hit height... WHICH IS ALSO DEACREASING HIT HEIGHT
                        hitheight += rate;
                        //set ui do display the level on ball
                        levelshower += 1;
                        lshgui.height = (levelshower * 10).toString() + 'px';
                    }
                }
            }
            else if (levelshower != 0 && isHolding === false) {
                fctemp = 0;
                levelshower = 0;
                lshgui.height = '0px';
                //keep holding for a few milliseconds more
                if (putted == 'Standard') setTimeout(() => { hitheight = 0 }, 500)
            }

        });


        function enablepuller() {
            // Snap residual micro-movement to a clean stop
            ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
            ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());

            genBoxTrail(0);
            readytoplay.play();
            scene.getPhysicsEngine().setSubTimeStep(1000 / 30);

            const abspos = ball.getAbsolutePosition();
            labelPlane.position.copyFrom(abspos).addInPlaceFromFloats(0, 1.5, 0);
            pulling_disk.position.set(abspos.x, abspos.y - (startbbx / 2), abspos.z);
            spect.position.copyFrom(abspos);

            binfo.innerHTML = 'v = 0m/s';
            angvel.innerHTML = 'w = 0m/s';

            tempPos.copyFrom(ball.getAbsolutePosition());

            if (hitANY) {
                if (putted == "Classic") {
                    if (!position_disk.isVisible) {
                        labelPlane.setEnabled(true);
                        updateImpulse('0');
                        position_disk.isVisible = true;
                    }
                    position_disk.scaling.setAll(1);
                    inmat.alpha = 1;
                } else if (putted == "Boxes") {
                    if (!pulser.isVisible && scene.activeCamera == camera) {
                        if (playbutt.disabled == true) pulser.isVisible = false;
                        else pulser.isVisible = true;
                    }
                } else if (putted == 'Fill') {
                    if (!position_disk.isVisible) position_disk.isVisible = true;
                    fillMat.setFloat("fill", 0.0);
                } else if (putted == "Standard") {
                    labelPlane.setEnabled(true);
                    updateImpulse('0');
                    pivotNode.position.z = startbbx * 2;
                }
            }
            if (!pulling_disk.isEnabled()) {
                pulling_disk.setEnabled(true);
            }
            if (distfr < 8) {
                camera.lowerRadiusLimit = 3;
            }
            else {
                camera.lowerRadiusLimit = 6;
            }
        }

        function disablepuller() {
            genBoxTrail(1, ball.getAbsolutePosition());
            inpointer.isVisible = false;

            if (pulling_disk.isEnabled() == true) {
                pulling_disk.setEnabled(false);
                position_disk.isVisible = false;
            }

            if (putted == 'Boxes') {
                for (var pn = 0; pn < 5; pn++) {
                    puttzz[pn].isVisible = false;
                }
            }
            aimHelper.isVisible = false;
        }

        let nupper = 0;
        let scaleup = 0;


        pointerObserver = scene.onPointerObservable.add((pointerInfo) => {
            switch (pointerInfo.type) {
                case BABYLON.PointerEventTypes.POINTERDOWN:
                    pickedval = scene.pick(scene.pointerX, scene.pointerY);
                    if (pickedval.hit && BABYLON.Vector3.Distance(pickedval.pickedPoint, ball.position) < grR) {
                        actt = true;
                    }
                    break;

                case BABYLON.PointerEventTypes.POINTERMOVE:
                    if (!actt) return;
                    const thepick = scene.pick(scene.pointerX, scene.pointerY, (mesh) => mesh === pulling_disk);
                    if (thepick.hit && BABYLON.Vector3.Distance(thepick.pickedPoint, pulling_disk.position) < 30) {
                        scene.activeCamera.detachControl(canvas);
                        mousemovef(thepick);
                    }
                    break;

                case BABYLON.PointerEventTypes.POINTERUP:
                    upolo();
                    break;
            }
        });




        const TOTAL_POINTS = 25; // Fixed vertex count for the aiming line
        const DASH_SPACING = 0.2;


        const initialPoints = Array.from(
            { length: TOTAL_POINTS },
            (_, i) => new BABYLON.Vector3(0, 0, i * 0.001)
        );

        const aimingLine = BABYLON.CreateGreasedLine(
            "aimingArc",
            {
                points: initialPoints,
                updatable: true,
                ribbonOptions: {
                    directions: new BABYLON.Vector3(1, 0, 0),
                    facesMode: BABYLON.GreasedLineRibbonFacesMode.FACES_MODE_DOUBLE_SIDED,
                }
            },
            {
                width: 0.1,
                color: BABYLON.Color3.White(),
                useDash: true,
                dashCount: 10,
                dashRatio: 0.2,
            },
            scene
        );
        if (em == 'true') aimingLine.setEnabled(false);
        else aimingLine.setEnabled(true);
        aimingLine.isPickable = false;
        aimingLine.alwaysSelectAsActiveMesh = true;
        aimingLine.isVisible = false;


        function updateAimingArc(impulseVector) {
            aimingLine.position.copyFrom(tempPos);
            aimingLine.rotation.y = Math.atan2(impulseVector.x, impulseVector.z);

            const horizontalImpulse = Math.hypot(impulseVector.x, impulseVector.z);
            const v0Forward = horizontalImpulse / golfballmass;
            const v0Up = impulseVector.y / golfballmass;

            const a = 0.5 * gravity.y;
            const totalFlightTime = Math.max(0.2, -v0Up / a);
            const previewDuration = totalFlightTime * 0.5;
            const timeStep = previewDuration / (TOTAL_POINTS - 1);

            const offsets = [];
            let arcLength = 0;
            let prevY = 0;
            let prevZ = 0;

            for (let i = 0; i < TOTAL_POINTS; i++) {
                const t = i * timeStep;
                const y = v0Up * t + 0.5 * gravity.y * t * t;
                const z = v0Forward * t;
                const zOffset = z - (i * 0.001);

                offsets.push(0, y, zOffset, 0, y, zOffset);

                if (i > 0) {
                    arcLength += Math.hypot(y - prevY, z - prevZ);
                }
                prevY = y;
                prevZ = z;
            }

            aimingLine.offsets = offsets;
            aimingLine.greasedLineMaterial.dashCount = Math.max(1, arcLength / DASH_SPACING);
        }



        //NORMALIZE PICKER POSITION.
        function mousemovef(pickResult) {
            if (!pickResult.hit || !pickResult.pickedPoint) return;
            var distance = BABYLON.Vector3.Distance(pickResult.pickedPoint, pulling_disk.position);

            var diffX = pickResult.pickedPoint.x - pulling_disk.position.x;
            var diffY = pickResult.pickedPoint.z - pulling_disk.position.z;

            const angx = Math.atan2(diffX, diffY);
            pulling_disk.rotation.y = angx;

            spect.rotation.y = Math.atan2(diffX, diffY);

            if (pulser.isVisible == true) pulser.isVisible = false;

            pickResult.pickedPoint.subtract(ball.position);
            inpointer.setAbsolutePosition(pickResult.pickedPoint);

            //all i have to do is set a limit
            let xtrr = inpointer.getAbsolutePosition();

            ball.position.subtractToRef(xtrr, pullDelta);
            pullDelta.multiplyInPlace(flatMask);

            const pullLen = pullDelta.length();
            if (pullLen > 0.0001) {
                const clampedLen = BABYLON.Scalar.Clamp(pullLen, 0.01, 9);
                pullDelta.scaleToRef((clampedLen / pullLen) * Math.max(0.2, Math.pow((clampedLen - 0.01) / 8.99, 2) * 2), strr);
            } else {
                strr.set(0, 0, 0);
            }

            xtrrx = strr.length();

            if (pickResult.hit) {
                if (distance <= 5) {

                    if (putted == "Classic") {
                        //THIS WHOLE SECTION NEEDS A REVAMP -- REVAMPED
                        position_disk.rotation.z = Math.PI / 2;
                        position_disk.scaling.setAll(distance);

                        if (position_disk.isVisible == false) { position_disk.isVisible = true; pulser.isVisible = false; }
                        //This can be used for the pull instead of spect mesh
                    }
                    else if (putted == "Boxes") {
                        if (spect.isVisible == false) { position_disk.isVisible = false; spect.isVisible = true; pulser.isVisible = false; }
                        for (var pn = 0; pn < 5; pn++) {
                            if (puttzz[pn].position.z > (startbbx + 0.1)) puttzz[pn].isVisible = true;
                            else puttzz[pn].isVisible = false
                            //IF PN = 0; 0+1=1; X0.18=0.18//MAX IS 3.6(z).  EACH MUST HAVE SAME MAX AS THE FURTHEST
                        }
                    }
                    else if (putted == 'Fill') {
                        //d
                        if (position_disk.isVisible == true && spect.isVisible == true) { position_disk.isVisible = true; spect.isVisible = false }
                        fillMat.setFloat("fill", (distance / 4));
                        position_disk.scaling.setAll(distance);
                    }
                    else if (putted == "Standard") {
                        if (realputter.isEnabled() == false) realputter.setEnabled(true);

                        //here we give it movement
                        pivotNode.position.z = startbbx + (distance * 0.1);//first distance
                        torad = -BABYLON.Tools.ToRadians((distance / 4) * 60);;
                        pivotNode.rotation.x = torad;
                    }

                    for (var pn = 0; pn < 5; pn++) {//DIFFERENCE IS JUST 1... THIS SHOULD BE SIMPLE TO USE
                        puttzz[pn].position.z = distance * (0.18 * (pn + 1));
                    }
                    tension(distance, puttzz[4].position.z)

                    if (xtrrx > 2) addup = 2;
                    else addup = 1;

                    if (levelshower == 0) {//if not in expert mode with already having hitheight on hoold
                        //Use the xtrr to also calculate hit point, high power will hit lower on the ball for more range[3.8max]
                        hitheight = (xtrrx / 4) * (startbbx * 0.75);//the lowest it can hit is center-bottom of the ball; 0.something

                        nupper = curveAroundMid(xtrrx) * 0.1 * addup;
                    }
                    else {
                        nupper = curveAroundMid(xtrrx) * (hitheight * 10) * addup;
                    }
                    nupperadd.set(0, nupper, 0);

                    const strrf = strr.add(nupperadd);

                    if (aimingLine.isEnabled() == true) {

                        updateAimingArc(strrf);

                        if (/*!aimHelper.isVisible || */!aimingLine.isVisible) {
                            //aimHelper.isVisible = true; 
                            aimingLine.isVisible = true;
                        }

                        /*if (aimHelper.isVisible == true) {
                            sttdj.set(0, 0, -(distance * 1.7));
                            //calc the length
                            let newpoints = [
                                startlinex,
                                startlinex.add(sttdj)
                            ];
                            aimHelper.setPoints(newpoints);
                        }*/
                    }
                }


                inmat.alpha = 1;
            }
        }


        function upolo(t_v) {
            actt = false;
            var thx = scene.pick(scene.pointerX, scene.pointerY);
            var thxc = thx.hit;

            scene.activeCamera.attachControl(canvas, true);
            aimHelper.isVisible = false;
            aimingLine.isVisible = false;

            if (puttzz[4].position.z > 0.15) {
                //set as new checkpoint as well :)
                let newpos = rvec(ball.position);
                state.set('checkpoint', newpos);

                //increase checking to prevent tunneling
                if (xtrrx > 3.5) scene.getPhysicsEngine().setSubTimeStep(1000 / 60);
                else scene.getPhysicsEngine().setSubTimeStep(1000 / 30);


                const strrf = strr.add(nupperadd);

                if (putted == 'Standard') {
                    pivotNode.position.z = startbbx * 2;
                    swingPutter(pivotNode, torad, 0, scene, () => {
                        torad = 0;
                        //applies impulse once swing is done
                        ball.physicsBody.applyImpulse(strrf, (ball.getAbsolutePosition().subtract(new BABYLON.Vector3(0, hitheight, 0))));
                    });
                } else {
                    //APPLY IMPULSE ON THE BALL WHEN THE ePUTT IS BEING RELEASED WITH MORE OR EQUAL TO THE MINIMUM THRESHOLD!
                    ball.physicsBody.applyImpulse(strrf, (ball.getAbsolutePosition().subtract(new BABYLON.Vector3(0, hitheight, 0))))
                }
                //use impulse to adjust volume or hit sound
                if (xtrrx < 2.5) { norhit.volume = Math.min(xtrrx / 4, 0.5); norhit.play() }
                else { hardhit.volume = Math.min(xtrrx / 4, 1); hardhit.play() }

                kicked++;
                state.set('kicks', (state.get('kicks') - 1));
                //now we remove one indicator
                if (ge('infoblock').childNodes.length > 0) {
                    ge('infoblock').childNodes[0].remove();
                }
                document.getElementById('kicked').innerHTML = 'played ' + kicked + ' times';
                checkkicks();
                hitheight = 0
            }
            else {
                // Usage:
                if (putted == "Standard") {
                    if (torad != 0) {
                        swingPutter(pivotNode, torad, 0, scene, () => {
                            torad = 0;
                        })
                    }
                    pivotNode.position.z = startbbx * 2;
                }
                //PULL THRESHOLD IS NOT REACHED
                if (thxc == true) {
                    //call4thaputt();
                    if (t_v) {
                        //make a pulling disk

                    }

                    //position_disk.isVisible = false;
                    inmat.alpha = 0;
                    if (putted == 'Boxes' && scene.activeCamera == camera) pulser.isVisible = true;
                    //removed code here
                }
            }

            inpointer.position = new BABYLON.Vector3(0, 0, 0);

            for (var pn = 0; pn < 5; pn++) {
                puttzz[pn].position.z = 0;
                puttzz[pn].isVisible = false;
            }
            if (putted == 'Classic') { updateImpulse('0'); position_disk.scaling.setAll(1) }
            if (putted == "Shadow") {
                shadower.isVisible = false;
            }
            if (putted == 'Fill') {
                fillMat.setFloat("fill", 0.0);
                fillMat.setColor4("fillColor", new BABYLON.Color4(0.15, 0.65, 0.95, 0.9));
                position_disk.scaling.setAll(1)
            }
        }

    });

    assetsManager.onTaskErrorObservable.add(function (task) {
        console.log('task failed', task.errorObject.message, task.errorObject.exception);
    });

    // Radial explosion
    function explode(origin, strength, radius, cdx, orm) {
        genExplosion(origin, scene, orm);

        setTimeout(function (or = origin, str = strength, rad = radius) {
            let event = pH.applyRadialExplosionImpulse( // or .applyRadialExplosionForce
                or,
                {
                    radius: rad,
                    strength: str,
                    falloff: BABYLON.PhysicsRadialImpulseFalloff.Linear, // or BABYLON.PhysicsRadialImpulseFalloff.Constant
                }
            );

            // Debug
            let eventData = event.getData();
            console.log(eventData)
        }, cdx);
    }


    //LOADERS
    //CONTROLLING AN ENCLOSED CODE FROM THE OUTSIDE
    ge('large-importer').onchange = function (evt) {
        isRELOAD = !evt.isTrusted;

        for (const key in BABYLON.FilesInput.FilesToLoad) {
            if (Object.prototype.hasOwnProperty.call(BABYLON.FilesInput.FilesToLoad, key)) {
                delete BABYLON.FilesInput.FilesToLoad[key];
            }
        }

        if (evt.isTrusted && evt.target.files && evt.target.files[0]) {
            file = evt.target.files[0];
        }
        if (!file) {
            showToast('No file found to load', 2, 3000);
            return;
        }


        //let fileI = new BABYLON.FilesInput(engine, null, scene);
        assetsManager.reset();
        loadtype = 'file';

        //CHANGE THE ELEMENTS THERE
        var filename = file.name;
        ge('large-importer').style.display = 'none';
        ge('replacer').innerHTML = filename;
        ge('replacer').style.display = 'block';
        //assetsManager.reset();

        var blob = new Blob([file]);
        //console.log(blob);
        courseloc = blob;

        BABYLON.FilesInput.FilesToLoad[filename.toLowerCase()] = blob;
        //const cou = URL.createObjectURL(file[0]);

        const newCOURSE = assetsManager.addMeshTask("NEWSCENE", "", 'file:', filename);

        newCOURSE.onSuccess = async function (task) {
            console.log('mesh loaded')
        }
        newCOURSE.onError = function (task) {
            console.log("tis a bust")
        }
        assetsManager.load();
    }

    document.getElementById("urlinput").onsubmit = async function (e) {
        e.preventDefault();
        initialkicks = 3;
        isRELOAD = false;
        resetGameState(4);
        await urlOpener();
    }

    async function urlOpener(urlx) {
        let urldata;

        if (urlx == undefined) urldata = document.getElementById("inputz").value;
        else urldata = urlx;

        assetsManager.reset();

        let rooturl = urldata.slice(0, urldata.lastIndexOf('/'));
        let filename = urldata.slice(urldata.lastIndexOf('/') + 1);
        const newCOURSE = assetsManager.addMeshTask("NEWSCENE", "", rooturl, filename);

        newCOURSE.onSuccess = async function (task) {
            console.log('mesh loaded')
        }
        newCOURSE.onError = function (task) {
            console.log("tis a bust");
            showToast('Invalid Link', 2, 3000)
        }

        assetsManager.load();
        loadtype = 'url';
        courseloc = urldata;

        loader = showToast("", 3, 100000, function () { });
        if (!isRELOAD) loader.innerHTML = "URL Loading...";
    }

    async function fullreset() {
        failsafe = 1;

        if (rend) {
            scene.onBeforeRenderObservable.remove(rend);
            rend = null;
        }
        if (pointerObserver) {
            scene.onPointerObservable.remove(pointerObserver);
            pointerObserver = null;
        }

        if (ballCollisionObserver && ball?.physicsBody) {
            ball.physicsBody.getCollisionObservable().remove(ballCollisionObserver);
            ballCollisionObserver = null;
        }

        courseAggregates.forEach(agg => {
            if (agg) agg.dispose();
        });
        courseAggregates.length = 0;

        courseExtras.forEach(extra => {
            if (extra && typeof extra.dispose === 'function') {
                extra.dispose();
            }
        });

        courseExtras.length = 0;

        importedmeshes.forEach(function (im) {
            if (scene.getMeshByUniqueId(im) != null) {

                const tmesh = scene.getMeshByUniqueId(im);
                if (tmesh.physicsBody && !tmesh.physicsBody.isDisposed) {
                    if (tmesh.physicsBody.shape) {
                        tmesh.physicsBody.shape.dispose();
                    }
                    tmesh.physicsBody.dispose();
                    tmesh.physicsBody = null;
                }
                scene.getMeshByUniqueId(im).dispose()
            }
        });


        taggedM.length = 0;
        stoppedx = false;
    }

    scene.onNewMeshAddedObservable.add((mesh) => {
        if (mesh.isDisposed()) {
            console.warn(`Blocked disposed mesh "${mesh.name}" (ID: ${mesh.uniqueId}) from re-entering the scene.`);
            console.trace('main cause');
            unq1 = mesh.uniqueId;
            console.log(unq1)

            //queueMicrotask(() => { scene.removeMesh(mesh, true); })
        }
    });


    assetsManager.onProgress = function (remaining, totalC) {
        let percentage = ((totalC - remaining) / totalC) * 100;
        if (loader == null) { loader = showToast("Loading..." + percentage.toFixed(2) + "%", 3, 10000, function () { }); }
        else {
            if (percentage != 100) loader.innerHTML = "Loading..." + percentage.toString() + "%";
            else loader.click()
        }
    }

    function finishedsetup() {
        if (isRELOAD) {
            isRELOAD = false;
            const tmd = state.get('timed');
            if (timed && tmd) {
                timeup = false;
                timeset = tmd + Date.now();
                tick = true;
                ge('timecounter').innerHTML = String((tmd / 1000) / 60).padStart(2, '0') + ':' + String((tmd / 1000) % 60).padStart(2, '0');
            }//starts ticking straight after reload is done completely
            if (loader) loader.click();

            return
        }

        const nrn = random_name;
        //WHEN THE WHOLE SCENE HAS BEEN SET COMPLETELY
        if (courseloc != 'https://golf3.onrender.com/boredApes.glb/' && loadtype == 'file' && !isRELOAD) {
            loader.innerHTML = "Capturing Preview";
            //FAST 10 secs SCREENSHOT FOR GOLF COURSE SHOWCASE... this will be useful when other users are looking for a particular course.
            if (gT('courseCHILD').length > 0) {
                console.log('course exists');
                let imgT = 0;
                let frames = [];
                console.log('before interval');
                let snapper = setInterval(function () {
                    if (imgT < 10) {
                        console.log('rendering.....');

                        BABYLON.Tools.CreateScreenshot(engine, snapcam, 1600, function (gif) {
                            frames.push(gif);
                        });
                        imgT++
                    }
                    else {
                        clearInterval(snapper);
                        console.log(frames);
                        loader.innerHTML = "Loaded :)";
                        setTimeout(function () { loader.click() }, 3000);


                        //process the image and save the image with the course itself
                        //ximg = processed gif
                        gifshot.createGIF({
                            images: frames,
                            gifWidth: 800,
                            interval: 0.5,
                        }, function (obj) {
                            frames.length = 0;
                            if (!obj.error) {
                                let nim = obj.image;
                                console.log(nim);
                                const splitimg = nim.split('1')[1];
                                const thegif = new Parse.File(nrn + '.gif', { base64: nim }, 'image/gif');
                                thegif.save().then(function () {
                                    ximg = thegif.url();



                                    //STORE the file on user request
                                    showToast("Save Course&quest;", 3, 5000, function () {
                                        //maybe i should show a naming box
                                        if (!Parse.User.current()) {
                                            let ggv = showToast("You have to login first", 1, 3000, function () { ge('logger').click() });
                                            ggv.style.left = '0px';
                                        }
                                        else {
                                            ///const myexport = btoa(JSON.stringify(BABYLON.SceneSerializer.SerializeMesh()));

                                            //const dFile = new Parse.File(random_name, {base64:myexport});
                                            const dFile = new Parse.File(nrn + '.glb', file);
                                            let lll = showToast('Saving...', 3, 5000, function () { lll = showToast('Patience Maaaam...', 3, 10000) });
                                            dFile.save().then(function () {
                                                lll.remove();
                                                cc = dFile.url();

                                                // Save file reference to Parse ------ this will be read to append courses
                                                const fileInfo = new Parse.Object('Courses');
                                                fileInfo.set('name', nrn + '.glb');
                                                fileInfo.set('owner_name', Parse.User.current().get("username"));
                                                //Will change it to server time later
                                                fileInfo.set('file', dFile);
                                                fileInfo.set('thumbnail', ximg);
                                                fileInfo.set('url', cc);

                                                fileInfo.save();

                                                var ioj = showToast('Saved. Copy link?', 1, 1000, function () { let link = dFile.url(); navigator.clipboard.writeText(link); showToast('Copied', 1, 1000) });
                                                ioj.style.left = '0px';
                                                ioj.style.top = '62px';

                                                ls.setItem('current_course', cc)
                                            }, function (error) {
                                                showToast("ERROR: Not Saved", 2, 3000);
                                            })
                                        }
                                    })
                                })
                            }
                            else { console.log('error capture'); alert('error capturing course'); }
                        });


                    }

                }, 1000);

                //ALSO SAVE THE COURSE AS WELL

            }
        }
        else if (loadtype == 'url' && !isRELOAD) {
            //will use later

        }
        if (loader) loader.click()
        if (ge('titlecard').style.display != 'none') ge('titlecard').style.display = 'none';
    }


    document.addEventListener("keydown", function (opk) {
        let keyc = opk.code;
        //let keyn = opk.key;
        if (opk.repeat) return;

        if (keyc == "ControlLeft") {
            //i dont know wtf to use this for yet.//
            //change camera maybe?
            ge('showinfo').click()
        }
        else if (keyc == "Escape") {
            //a back button of some sort... but mainly for in-pause.
            if (ge("menu").style.display == 'none' && ge("gameMenu").style.display == "none") pauseGame();
        }
        else if (keyc == 'Space' && ls.getItem('expert_mode') == 'true') {
            isHolding = true
        }
    });

    document.addEventListener('keyup', (key) => { if (key.code == 'Space') { isHolding = false; hitheight = 0 } })


    function resetGameState(xs) {
        if (!xs) isRELOAD = true;
        //Reset win/loss and movement flags
        //timer doesnt reset unless you go back to menu and try playing again
        xyz = 0;
        kicked = 0;
        stoppedx = false;
        resetalready = false;
        animswitch = 0;

        ge('infoblock').innerHTML = '';
        ge('timecounter').innerHTML = '';
        state.set('kicks', initialkicks);

        for (let i = 0; i < initialkicks; i++) {
            let dud = document.createElement('button');
            dud.className = 'buttons duds';
            ge('infoblock').appendChild(dud);
        }
        checkkicks();

        sessionStorage.setItem('start time', Date.now());
        ge('kicked').innerHTML = 'played 0 times';

        torad = 0;
        if (scene && pivotNode) {
            scene.stopAnimation(pivotNode);
            pivotNode.rotation.x = 0;
        }


        //if (ball && ball.physicsBody && startloc) {
        ball.physicsBody.disablePreStep = true;
        ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
        ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());
        ball.position = startloc;
        ball.isVisible = true;
        camera.lockedTarget = ball;
        ball.physicsBody.disablePreStep = false;
        //}

        taggedM.length = 0
    }

    ///////PLAY BUTTON HERE
    ge('play').onclick = function () {
        ge('menu').style.opacity = '0';
        setTimeout(function () {
            ge('menu').style.display = 'none';
            ge('ingamemenu').style.display = 'flex'
        }, 200);
        music.setVolume(0.7);

        //transition the rotation speed.
        let auttr = setInterval(function () {
            if (camera.autoRotationBehavior.idleRotationSpeed <= 0) { camera.autoRotationBehavior.idleRotationSpeed = 0.1; camera.useAutoRotationBehavior = false; clearInterval(auttr); return }

            camera.autoRotationBehavior.idleRotationSpeed -= 0.005;
        }, 20);

        sessionStorage.setItem('start time', Date.now());

        //get if any time was set
        if (timed) {
            showToast('TIME STARTS NOW', 1, 1000);
            timeset = state.get('timed') + Date.now();
            tick = true
        }
    }

    ge('replaycl').onclick = function () {
        resetGameState()
        if (loadtype === 'url') {
            //reload the course through url
            urlOpener(courseloc)
        }
        else {
            //reload the course through already uploaded file
            const eventx = new Event('change', { bubbles: true });
            ge('large-importer').dispatchEvent(eventx)
        }
        //close the opened menu afterwards
        ge('won').style.display = 'none';
        let auttr = setInterval(function () {
            if (camera.autoRotationBehavior.idleRotationSpeed <= 0) { camera.autoRotationBehavior.idleRotationSpeed = 0.1; camera.useAutoRotationBehavior = false; clearInterval(auttr); return }

            camera.autoRotationBehavior.idleRotationSpeed -= 0.005;
        }, 20)
    }

    ge('resumer').onclick = function () {
        ge("gameMenu").style.display = "none";
        scene.getPhysicsEngine().setTimeStep(1 / 60);
        camera.useAutoRotationBehavior = false;
    }

    //PAUSE THE GAME... LIKE A BOSS.
    ge('pauseb').onclick = pauseGame;

    function pauseGame() {
        music.setVolume(1);
        ge("gameMenu").style.display = "block";
        ge('timeelapsed').innerHTML = "Total time: <div style='color:var(--blue)'>" + ((Date.now() - parseInt(sessionStorage.getItem('start time'))) / 1000).toFixed(2) + 's </div>';
        ge('kicked').innerHTML = 'Kicked: <div style="color:var(--green)">' + kicked + ' times</div>';
        ge('remains').innerHTML = "remaining <div style='color:var(--pink)'>" + state.get('kicks') + " kicks</div>";
        //physics engine must slow down & the counter must do the same, or rather counter completely and ball completely
        //also make it smooth slow mo both for the ball and camera. real smooth
        scene.getPhysicsEngine().setTimeStep(1 / 50000);
        camera.useAutoRotationBehavior = true
    }


    ge("captureb").onclick = async function () {
        BABYLON.Tools.CreateScreenshot(engine, scene.activeCamera, { precision: 3 }, async function (png) {
            try {
                const response = await fetch(png);
                const blob = await response.blob();
                const blobUrl = URL.createObjectURL(blob);


                const linkim = document.createElement('a');
                linkim.href = blobUrl;
                linkim.download = 'snapshotxyz.png';

                document.body.appendChild(linkim);
                linkim.click();
                document.body.removeChild(linkim);

                // Clean up memory after the download triggers
                setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
            } catch (error) {
                console.error('Download failed:', error);
            }

        }, true);

    }


    function checkkicks() {
        //if(intid != null) clearInterval(intid);
        if (state.get('kicks') == 1) {
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds red'
            })
        }
        else if (state.get('kicks') == 2) {
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds yellow'
            })
        }
        else {
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds green'
            })
        }
    }

    ge('homer').onclick = GoHome;
    ge('homer2').onclick = GoHome;

    function GoHome() {
        ge('won').style.display = 'none';
        ge('ingamemenu').style.display = 'none';
        ge('gameMenu').style.display = 'none';

        ge('menu').style.display = 'block';
        ge('menu').style.opacity = '1';
        ge('menu').style.pointerEvents = 'auto';

        resetGameState(4);

        timed = false;//resets timer when you go back to main menu
        tick = false;
        timeup = false;
        state.set('timed', null)

        if (loadtype === 'url') {
            urlOpener(courseloc);
        } else if (loadtype === 'file') {
            const eventx = new Event('change', { bubbles: true });
            ge('large-importer').dispatchEvent(eventx);
        }

        camera.useAutoRotationBehavior = true;
        if (camera.autoRotationBehavior) {
            camera.autoRotationBehavior.idleRotationSpeed = 0.1;
        }
    }



    return scene;
}


window.initFunction = async function () {
    var asyncEngineCreation = async function () {
        try {
            return createDefaultEngine();
        } catch (e) {
            console.log("the available createEngine function failed. Creating the default engine instead");
            return createDefaultEngine();
        }
    }

    window.engine = await asyncEngineCreation();
    //BABYLON.Effect.ShadersStore["shadowsFragmentFunctions"] = "precision highp sampler2DShadow;\n" + BABYLON.Effect.ShadersStore["shadowsFragmentFunctions"];
    console.log('windows innit')
    if (!engine) throw 'engine should not be null.';
    window.scene = await createScene();
    //BABYLON.Effect.ShadersStore["shadowsFragmentFunctions"] = "precision highp sampler2DShadow;\n" + BABYLON.Effect.ShadersStore["shadowsFragmentFunctions"];
}
initFunction().then(() => {
    sceneToRender = scene
    engine.hideLoadingUI();
    engine.runRenderLoop(function () {
        if (sceneToRender && sceneToRender.activeCamera) {
            sceneToRender.render()
        }
    });
});
// Resize
window.addEventListener("resize", function () {
    ge('pp_input').style.height = (Number(ge('pp?').clientHeight) - 20).toString() + "px";
    engine.resize();
});
