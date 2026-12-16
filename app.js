/**
 * Determines the state (0, 1, or 2) for each of the 5 boxes.
 * @param {number} farthestBoxPos - Current axis position of the farthest box (index 4).
 * @param {number} minThreshold   - Axis position where State 1 begins.
 * @param {number} maxThreshold   - Axis position where State 2 (final state) is reached.
 * @returns {number[]} Array of 5 states [nearest ... farthest]
 */


let canvas = document.getElementById("renderCanvas");
var engine = null;
var scene = null;
var sceneToRender = null;
let loader = null;
let loadtype;
var strr;
let stoppedx;
let file;
let ximg;
let xyz = 0
let courseloc;
let kicked = 0;
let blinkk = 1;
let intid = null;
sessionStorage.setItem('kicks', 3);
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
const pspeed = 0.05;
const pamp = 0.1;
const totalCountr = 20;
let state = new Map();

const color1 = new BABYLON.Color3(0.1, 0.9, 0.1);//green
const color2 = new BABYLON.Color3(0.9, 0.9, 0.1);//yellow
const color3 = new BABYLON.Color3(1, 0.1, 0.1);//red

const givenColor = { color1, color2, color3 };

const color3array = [color1, color2, color3];


let musicA;

//this loads sound... hopefully an be called outside the whole function

if (Parse.User.current()) {
    //if we have user logged in
    userusername = Parse.User.current().get('username')
}

function scalePower(x, multiplier = 2.5, exponent = 0.5) {
    return Math.round(Math.pow(x, exponent) * multiplier);
}
function scaleAndClamp(x, max = 4) {
    const scaled = Math.sqrt(x) * 2;
    return Math.min(scaled, max);
}

function scaleCeilingDecimal(x, max = 3.6, steepness = 0.04) {
    const result = max * (x / (x + steepness));
    return Number(result.toFixed(2));
}
function biasedRandom(min, max, power = 2) {
    return min + Math.pow(Math.random(), power) * (max - min);
}
function sch(key, val, exec){
    if(state.get(key) == val){
        return true
    }
    state.set(key, val);
    if(exec) exec();
    return false;
}
var createDefaultEngine = function () { return new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, disableWebGL2Support: false }); };
var createScene = async function () {
    //await audioEngine = new BABYLON.AudioEngine();
    const audioEngine = await BABYLON.CreateAudioEngineAsync();
    await document.fonts.load('bold 80px "ddt"');

    window.addEventListener('pointerdown', () => {
        audioEngine.unlockAsync();
        if (BABYLON.Engine.audioEngine) {
            BABYLON.Engine.audioEngine.unlock();
        }
    }, { once: true });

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


    const ease = new BABYLON.CubicEase();
    ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEINOUT);


    BABYLON.SceneLoader.ShowLoadingScreen = false;
    engine.enableOfflineSupport = false;
    engine.setHardwareScalingLevel(1 / window.devicePixelRatio);

    const phs = { mass: 0.3, restitution: 0.1, friction: 40 };


    let baseVOL;
    if (localStorage.getItem('sound') == 'true') baseVOL = 1;
    else baseVOL = 0;

    // Scene
    let scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color3(0.1, 0.61, 0.9);
    scene.collisionsEnabled = true;

    const hvk = await HavokPhysics();
    const hk = new BABYLON.HavokPlugin(true, hvk);

    scene.enablePhysics(new BABYLON.Vector3(0, -10, 0), hk);
    scene.getPhysicsEngine().setTimeStep(1 / 120);
    scene.getPhysicsEngine().setSubTimeStep(1000 / 120)
    //timesstep
    // };

    let helper = scene.createDefaultEnvironment({ enableGroundShadow: true, createGround: false, skyboxSize: 300 });
    helper.setMainColor(new BABYLON.Color3(0.1, 0.61, 0.9));


    let skybox = scene.getMeshByName("BackgroundSkybox");
    //skybox.scaling = new BABYLON.Vector3(10, 1, 10);
    skybox.isPickable = false;

    //quickly round up the vectors
    function rvec(vec) {
        let xx = (vec.x).toFixed(4);
        let xy = (vec.y).toFixed(4);
        let xz = (vec.z).toFixed(4);

        let vecr = { 'x': xx, 'y': xy, 'z': xz };
        return vecr
    }

    const pH = new BABYLON.PhysicsHelper(scene);
    //arcCam();

    // Camera
    function arcCam() {
        const camera = new BABYLON.ArcRotateCamera("camera", 0, 1, 10, new BABYLON.Vector3(0, 0, 0), scene);
        camera.minZ = 0.03;
        camera.lowerBetaLimit = 0.4;
        camera.upperBetaLimit = 1.2;
        camera.wheelDeltaPercentage = 0.01;
        camera.checkCollisions = true;
        camera.collisionRadius = 1;
        camera.allowUpsideDown = false;
        camera.useAutoRotationBehavior = true;
        camera.idleRotationSpeed = 1;
        camera.idleRotationSpinupTime = 100;
        camera.idleRotationWaitTime = 10000;
        camera.ellipsoid = new BABYLON.Vector3(1, 1, 1);
        //camera.attachControl(canvas, true);
    }

    //function followCam(){
    //const camera = new BABYLON.FollowCamera("mainCam", new BABYLON.Vector3(0,0,0), scene, null);
    const camera = new BABYLON.ArcRotateCamera("mainCam", 0, 1, 10, new BABYLON.Vector3(0, 0, 0), scene, null);

    camera.radius = 15;
    camera.maxCameraSpeed = 20;
    camera.noRotationConstraint = false;
    camera.cameraAcceleration = 0.007;
    camera.lowerHeightOffsetLimit = 1;
    camera.upperHeightOffsetLimit = 20;
    camera.attachControl(canvas, true);
    camera.upperRadiusLimit = 20;
    camera.lowerRadiusLimit = 10;
    camera.useAutoRotationBehavior = true;
    const arb = camera.autoRotationBehavior;

    if (arb) {
        arb.idleRotationSpeed = 0.1;
        arb.idleRotationWaitTime = 1000;
        arb.idleRotationSpinupTime = 4000;
        arb.zoomStopsAnimation = true;
    }
    //}


    const pipeline = new BABYLON.DefaultRenderingPipeline("miniaturePipeline", true, scene, [camera]);

    pipeline.depthOfFieldEnabled = true;
    pipeline.depthOfFieldBlurLevel = BABYLON.DepthOfFieldEffectBlurLevel.Medium;
    pipeline.depthOfField.fStop = 1.4; // lower fStop = narrower sharp band
    pipeline.depthOfField.focalLength = 85; // longer lens strengthens blur falloff


    const snapcam = new BABYLON.ArcRotateCamera('snapcam', 0, 0.8, 10, new BABYLON.Vector3(0, 0, 0), scene);
    snapcam.useAutoRotationBehavior = true;
    var arbsc = snapcam.autoRotationBehavior;
    arbsc.idleRotationSpeed = 4;
    arbsc.idleRotationSpinupTime = 700;
    arbsc.idleRotationWaitTime = 0;

    scene.activeCamera = camera;

    //LIGHT
    /*
    const dlight = new BABYLON.DirectionalLight("Lightx", new BABYLON.Vector3(0, -1, 0), scene);
    light.specularPower=0.1;
    light.intensity=0.9;
    light.specular=new BABYLON.Color3(0.5,0.5,0.5);
    light.diffuse=new BABYLON.Color3(1,1,1);
    light.direction=new BABYLON.Vector3(1,0,1)
    light.position = new BABYLON.Vector3(0, 10, 0);
    */

    var elight = new BABYLON.DirectionalLight("Light1", new BABYLON.Vector3(1, -1, 1), scene);
    elight.diffuse = new BABYLON.Color3(1, 0.9, 0.8);
    elight.specular = new BABYLON.Color3(0.79, 1, 0.79);

    var elight2 = new BABYLON.DirectionalLight("Light2", new BABYLON.Vector3(-1, -1, -1), scene);
    elight2.diffuse = new BABYLON.Color3(0.9, 0.9, 0.9);
    elight2.specular = new BABYLON.Color3(1, 0.75, 0.66);

    var elight3 = new BABYLON.DirectionalLight("Light3", new BABYLON.Vector3(1, -1, -1), scene);
    elight3.diffuse = new BABYLON.Color3(0.9, 0.9, 0.9);
    elight3.specular = new BABYLON.Color3(1, 0.75, 0.66);
    elight3.intensity = 0.4;



    var matt = new BABYLON.StandardMaterial("matt", scene);
    matt.diffuseColor = new BABYLON.Color3(1, 1, 1);

    var ballmat = new BABYLON.StandardMaterial("ballmat", scene);
    ballmat.specularColor = new BABYLON.Color3(.3, .3, .3);
    ballmat.specularPower = 1;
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

    var watermat = new BABYLON.StandardMaterial('water', scene);
    watermat.diffuseColor = new BABYLON.Color3(0.1, 0.61, 0.9);
    watermat.specularColor = new BABYLON.Color3(0, 0, 0);
    watermat.specularPower = 0.2;
    watermat.backfaceCulling = false;
    watermat.alpha = 0;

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
    //water.scaling = new BABYLON.Vector3(10, .001, 10);
    water.position.y = 0;
    water.material = watermat;
    water.receiveShadows = true;

    let waterground = BABYLON.MeshBuilder.CreateGround('wave', { width: 300, height: 300, subdivisions: 50, updatable: true }, scene);
    waterground.receiveShadows = true;

    const pureColorMat = new BABYLON.StandardMaterial("waveMat", scene);
    pureColorMat.diffuseColor = new BABYLON.Color3(0, 0.71, 1);
    pureColorMat.specularColor = new BABYLON.Color3(0, 0, 0);
    pureColorMat.specularPower = 0.3;
    waterground.material = pureColorMat;


    const shadowGenerator = new BABYLON.CascadedShadowGenerator(2048, elight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM;
    shadowGenerator.useContactHardeningShadow = false;
    shadowGenerator.lambda = 0.9;
    shadowGenerator.bias = 0.005;
    shadowGenerator.normalBias = 0.02;
    shadowGenerator.transparencyShadow = true;
    shadowGenerator.enableSoftTransparentShadow = true;

    /*  shadowGenerator.usePercentageCloserFiltering = false;
  shadowGenerator.useContactHardeningShadow = false;
  shadowGenerator.numCascades = 4;
  shadowGenerator.shadowMaxZ = 50; // Keep as low as your scene allows
  shadowGenerator.lambda = 0.9;*/



    const generateRandomString = (length = 10) => Math.random().toString(20).substr(2, length);
    const random_name = generateRandomString(200) + '.glb';


    let musicManager = new BABYLON.AssetsManager(scene);
    musicManager.useDefaultLoadingScreen = false;

    let assetsManager = new BABYLON.AssetsManager(scene);
    assetsManager.useDefaultLoadingScreen = false;

    assetsManager.autoHideLoadingUI = false;



    //CREATE RANDOM PATCHES OF BOXES TO SIMULATE LOW POLY GRASSES
    genBoxes();
    genClouds();


    sessionStorage.setItem('kicks', 3);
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

    //load all sound tracks
    const [hardhit, norhit, impactx, waterplop, stretched, playclick, readytoplay, sclick] = await Promise.all([
        BABYLON.CreateSoundAsync('hardshot', 'assets/metal-shot.wav'),
        BABYLON.CreateSoundAsync('normalshot', 'assets/ballhit.wav'),
        BABYLON.CreateSoundAsync('impact', 'assets/mixkit-light-impact-on-the-ground-2070.wav'),
        BABYLON.CreateSoundAsync('water plop', 'assets/freesound_community-water-splash-80537.mp3'),
        BABYLON.CreateSoundAsync('stretched', 'assets/stretch.wav'),
        BABYLON.CreateSoundAsync('click', 'assets/sounds/mixkit-camera-shutter-click-1133.wav'),
        BABYLON.CreateSoundAsync('ready', 'assets/Readyplay.wav'),
        BABYLON.CreateSoundAsync('sclick', 'assets/sounds/mixkit-single-classic-click-1116.wav')
    ]);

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
        courseloc == cc;
        var filename = courseloc.slice(courseloc.lastIndexOf('/') + 1);
        assetsManager.addMeshTask("NEWSCENE", "", courseloc, filename);
        loadtype = 'url';
        assetsManager.load();
    }

    // Fog
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    //BABYLON.Scene.FOGMODE_LINEAR;

    scene.fogColor = new BABYLON.Color3(0.9, 0.8, 0.8);
    scene.fogDensity = 0.006;

    let positions = waterground.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const numberOfVertices = positions.length / 3;
    let timerr = 0;


    //CAN BE SELECTED MESH FOR BOXES AND CLASSIC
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



    const labelPlane = BABYLON.MeshBuilder.CreatePlane("labelPlane", { width: 2, height: 2, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    labelPlane.material = dytextmat;
    labelPlane.setEnabled(false);
    labelPlane.renderingGroupId = 2;
    //scene.setRenderingAutoClearDepthStencil(1, false, false, false);

    labelPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;











    const spsbb = new BABYLON.SolidParticleSystem("boxtrail", scene);

    const boxMsps = BABYLON.MeshBuilder.CreateBox("box", { size: 0.2 }, scene);
    spsbb.addShape(boxMsps, totalCountr);
    boxMsps.dispose();

    const spsbbMesh = spsbb.buildMesh();

    spsbbMesh.hasVertexAlpha = false;
    //spsbbMesh.position = ballpos;//this is the ball's position now

    const spsbbMaterialx = new BABYLON.StandardMaterial("emberMat", scene);
    spsbbMaterialx.diffuseColor = new BABYLON.Color3(1, 1, 1);
    spsbbMaterialx.specularColor = new BABYLON.Color3(0, 0, 0);
    spsbbMaterialx.emissiveColor = new BABYLON.Color3(0.5, 0.5, 0.5);
    spsbbMesh.material = spsbbMaterialx;

    spsbb.computeParticleColor = true;

    const trailPoolsp1 = [];
    let visibleCountb;

    function spawnTrailSegment(x, y, z, baseScale, color) {
        const seg = trailPoolsp1.pop();
        if (!seg) return;

        seg.position.set(x, y, z);
        seg.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );
        let randsc = Math.min(Math.random() * 10, 3);
        seg.startScale = baseScale * 0.75 * randsc;
        seg.scaling.setAll(seg.startScale);
        seg.color.copyFrom(color);
        seg.life = 1.0;
        seg.isVisible = true;
    }

    spsbb.beforeUpdateParticles = function () {
        visibleCountb = 0;
    };

    spsbb.updateParticle = function (particle) {
        if (!particle.isVisible) return;

        if (stoppedx == false) {//ball has not stopped, might not work
            if (particle.isTrailSegment) {
                particle.life -= 0.04;
                if (particle.life <= 0) {
                    particle.isVisible = false;
                    trailPoolsp1.push(particle);
                } else {
                    particle.scaling.setAll(particle.startScale * particle.life);
                    visibleCountb++;
                }
                return;
            }

            let intercol = new BABYLON.Color4(0.7, 0.7, 0.7, 1);


            spawnTrailSegment(
                particle.position.x,
                particle.position.y,
                particle.position.z,
                particle.outlierScale,
                intercol
            );


            visibleCountb++;
        }//ball has stopped 
    };

    spsbb.initParticles = function () {
        trailPoolsp1.length = 0;

        for (let p = 0; p < spsbb.nbParticles; p++) {
            const particle = spsbb.particles[p];
            particle.isTrailSegment = true;
            particle.isVisible = false;
            trailPoolsp1.push(particle);
        }
    };

    spsbb.initParticles();
    spsbb.setParticles();
    spsbbMesh.setEnabled(false);//hide it first and keep animating below the hood
    //WILL REMOVE THE TRAILMESH ITSELF LATER(removed already, testing left), THIS IS MORE DYNAMIC AND BETTER.... I THINK









    function genBoxTrail(stop, ballpos) {
        if (stop == 0) {
            //disable the spsmesh
            if (spsbbMesh.isEnabled() == true) spsbbMesh.setEnabled(false);
        }
        else {
            if (spsbbMesh.isEnabled() == false) spsbbMesh.setEnabled(true);
            spsbbMesh.position = ballpos;//update the particles position
        }
    }






    scene.registerBeforeRender(() => {
        timerr += 0.05;
        tpulse += pspeed;
        const scale = 1 + Math.sin(tpulse) * pamp;

        pulser.scaleX = scale;
        pulser.scaleY = scale;

        for (let i = 0; i < numberOfVertices; i++) {
            const x = positions[i * 3];
            const z = positions[i * 3 + 2];

            const wave1 = Math.sin(x * 0.5 + timerr) * 0.4;
            const wave2 = Math.cos(z * 0.4 + timerr * 0.8) * 0.4;

            positions[i * 3 + 1] = wave1 + wave2;
        }

        waterground.updateVerticesData(BABYLON.VertexBuffer.PositionKind, positions);

        const indices = waterground.getIndices();
        let normals = waterground.getVerticesData(BABYLON.VertexBuffer.NormalKind);
        BABYLON.VertexData.ComputeNormals(positions, indices, normals);
        waterground.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);



        //SPS PARTICLES EFFECT ANIMATION HERE
        spsbb.setParticles();
        /*if (visibleCountb === 0) {
            trailPoolsp1.length = 0;
            spsbb.dispose();
        }*/
    });


    /*
    //BALL TRACK
    var soundTask = musicManager.addBinaryFileTask(
        "bounce sound",
        "assets/sounds/bounce.wav"
        );
        //SCENE MUSIC... I think
        
        var TaskB = musicManager.addBinaryFileTask(
            "bounce sound",
            "assets/sounds/trackA.wav"
            );
            
            soundTask.onSuccess = function(task){
                ballhit = new BABYLON.Sound("bounce", task.data, scene, null, {spatialSound:true, autoplay:false});
                ballhit.attachToMesh(ball);
            }
            TaskB.onSuccess = function(task){
                musicA = new BABYLON.Sound("musicA", task.data, scene, null, {spatialSound:true, autoplay:true, loop:true});
                ballhit.attachToMesh(ball);
            }
            */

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
            // Farthest box is index 4; nearest box (index 0) is 4 units behind it
            const distanceBehindFarthest = (boxCount - 1 - i) * spacing;
            const boxPos = farthestBoxPos - distanceBehindFarthest * stagger;

            // Normalize position to a 0.0 - 1.0 progress value
            const rawProgress = (boxPos - minThreshold) / (maxThreshold - minThreshold);
            const progress = Math.max(0, Math.min(1, rawProgress));

            // Divide 0.0 - 1.0 into 3 states (0, 1, 2)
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

    //creating color/material function
    function tension(val, lastbox) {
        //4 is the limit... the value is a float
        //0-4 both the boxes and the distance
        //let me write it mathematically and plainly first... this is still hard to understand

        const xcd = getBoxStates(val);
        const outveri = [];

        sch('stretch', xcd, ()=>{
            //play stretch sound here
            stretched.setVolume(0.5);
            if(xcd[0] == 1) stretched.setVolume(0.7)
            else if(xcd[0] == 2) stretched.setVolume(0.9)
            stretched.play();
        })

        if (putted == 'Boxes') {
            for (let nmx = 0; nmx < 5; nmx++) {
                //for each putt box. if nmx = 0; 0x4
                let echx = gM('putt' + (nmx).toString());

                const scd = xcd[nmx]; //this will choose the specific position of the box itself, will compare states next
                echx.overlayColor = color3array[scd]
                outveri.push(color3array[scd]);
            }
        }
        else if (putted == "Classic") {
            //I forgot what classic is again...
            let impval = BABYLON.Vector3.Distance(BABYLON.Vector3.Clamp(gM('ball').position.subtract(gM('inpointer').getAbsolutePosition()).multiply(new BABYLON.Vector3(1, 0, 1)), 0.01, 9), BABYLON.Vector3.Zero());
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
            scene.getMaterialByName('fillMat').setColor4('fillColor', new BABYLON.Color4(rgb.r, rgb.g, rgb.b, alpha));
            if (val > 3.9) {
                stretched.volume = 0.9;
                stretched.play()
            }
        }
    }


    function genClouds() {
        const incl = BABYLON.MeshBuilder.CreateBox("cloudHolder", { width: 500, depth: 500, height: 10 }, scene);

        incl.isVisible = false;
        incl.position = new BABYLON.Vector3(-130, 70, -80);

        const box = BABYLON.MeshBuilder.CreateBox("cloudy", { width: 4, height: 3, depth: 7 }, scene);

        box.setPivotMatrix(BABYLON.Matrix.Translation(0, 0.5, 0), false);

        box.parent = incl;

        const mat = new BABYLON.StandardMaterial("maty", scene);
        mat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.95);
        mat.alpha = 0.5;
        box.material = mat;

        // Cloud settings
        const numPatches = 100;
        const boxesPerPatch = 10;
        const count = numPatches * boxesPerPatch;
        const fieldSize = 500;
        const patchRadius = 4;

        // Dynamic instance data
        const matricesData = new Float32Array(16 * count);
        const matrices = [];
        const instances = [];
        const patches = [];

        // Wind direction and speed
        const wind = new BABYLON.Vector3(0.07, 0, 0.04);

        // Create moving cloud patches
        for (let p = 0; p < numPatches; p++) {
            const patch = {
                position: new BABYLON.Vector3(
                    (Math.random() - 0.5) * fieldSize,
                    Math.random() * 3,
                    (Math.random() - 0.5) * fieldSize
                ),

                speed: 0.7 + Math.random() * 0.7,
                phase: Math.random() * Math.PI * 2,
                size: 0.8 + Math.random() * 0.5
            };

            patches.push(patch);

            for (let b = 0; b < boxesPerPatch; b++) {
                const angle = Math.random() * Math.PI * 2;
                const distance = Math.sqrt(Math.random()) * patchRadius;

                const instance = {
                    patch,
                    localPosition: new BABYLON.Vector3(
                        Math.cos(angle) * distance,
                        (Math.random() - 0.5) * 1.5,
                        Math.sin(angle) * distance
                    ),

                    scale: new BABYLON.Vector3(
                        4.5 + Math.random() * 2,
                        1.8 + Math.random() * 1.5,
                        3.5 + Math.random() * 2
                    ),

                    rotation: new BABYLON.Vector3(
                        0,
                        Math.random() * Math.PI * 2,
                        0
                    ),

                    phase: Math.random() * Math.PI * 2,
                    sway: 0.4 + Math.random() * 0.8
                };

                instances.push(instance);

                const matrix = BABYLON.Matrix.Compose(
                    instance.scale,
                    BABYLON.Quaternion.FromEulerAngles(
                        instance.rotation.x,
                        instance.rotation.y,
                        instance.rotation.z
                    ),
                    patch.position.add(instance.localPosition)
                );

                matrices.push(matrix);
            }
        }

        // Use a dynamic thin-instance buffer
        box.thinInstanceSetBuffer(
            "matrix",
            matricesData,
            16,
            false
        );

        shadowGenerator.addShadowCaster(box);

        // Update cloud movement
        let cloudTime = 0;

        scene.onBeforeRenderObservable.add(() => {
            const deltaTime = engine.getDeltaTime() * 0.001;
            cloudTime += deltaTime;

            for (const patch of patches) {
                // Main wind movement
                patch.position.x += wind.x * patch.speed;
                patch.position.z += wind.z * patch.speed;

                // Gentle vertical movement for each cloud patch
                patch.position.y =
                    Math.sin(cloudTime * 0.35 + patch.phase) * 1.2;

                // Wrap patches around the cloud field
                if (patch.position.x > fieldSize / 2) {
                    patch.position.x = -fieldSize / 2;
                }

                if (patch.position.z > fieldSize / 2) {
                    patch.position.z = -fieldSize / 2;
                }
            }

            for (let i = 0; i < instances.length; i++) {
                const cloud = instances[i];
                const patch = cloud.patch;

                // Individual puff turbulence
                const swayX =
                    Math.sin(cloudTime * 0.7 + cloud.phase) *
                    cloud.sway;

                const swayY =
                    Math.sin(cloudTime * 0.45 + cloud.phase * 2) *
                    0.45;

                const swayZ =
                    Math.cos(cloudTime * 0.6 + cloud.phase) *
                    cloud.sway;

                const position = patch.position.add(
                    new BABYLON.Vector3(
                        cloud.localPosition.x + swayX,
                        cloud.localPosition.y + swayY,
                        cloud.localPosition.z + swayZ
                    )
                );

                // Slight rolling motion, like soft floating cloud fragments
                const rotation = BABYLON.Quaternion.FromEulerAngles(
                    Math.sin(cloudTime * 0.35 + cloud.phase) * 0.08,
                    cloud.rotation.y +
                    Math.sin(cloudTime * 0.2 + cloud.phase) * 0.15,
                    Math.cos(cloudTime * 0.3 + cloud.phase) * 0.08
                );

                const scale = cloud.scale.clone();

                // Subtle breathing or volume change
                const breathing =
                    1 + Math.sin(cloudTime * 0.5 + cloud.phase) * 0.04;

                scale.x *= breathing;
                scale.y *= breathing;
                scale.z *= breathing;

                const matrix = BABYLON.Matrix.Compose(
                    scale,
                    rotation,
                    position
                );

                matrix.copyToArray(matricesData, i * 16);
            }

            // Tell Babylon.js that the dynamic instance buffer changed
            box.thinInstanceBufferUpdated("matrix");
        });

    }

    function genBoxes() {
        //main holder
        const invish = BABYLON.MeshBuilder.CreateBox('grassHolder', { width: 500, depth: 500, height: 0.5 }, scene);
        invish.isVisible = false;

        const box = BABYLON.MeshBuilder.CreateBox("box", { width: 0.7, height: 1.5, depth: 0.7 }, scene);
        box.setPivotMatrix(BABYLON.Matrix.Translation(0, 0.5, 0), false);

        box.parent = invish;

        const mat = new BABYLON.StandardMaterial("mat", scene);
        mat.diffuseColor = new BABYLON.Color3(0.2, 0.7, 0.3); // Solid green
        mat.specularColor = new BABYLON.Color3(0, 0, 0);
        mat.specularPower = 0.2;
        box.material = mat;

        const numPatches = 50;
        const boxesPerPatch = 20;
        const fieldSize = 200;
        const patchRadius = 7.0;

        const matrices = [];

        for (let p = 0; p < numPatches; p++) {
            const patchX = (Math.random() - 0.5) * fieldSize;
            const patchZ = (Math.random() - 0.5) * fieldSize;

            for (let b = 0; b < boxesPerPatch; b++) {
                const angle = Math.random() * Math.PI * 2;
                const dist = Math.random() * patchRadius;

                const x = patchX + Math.cos(angle) * dist;
                const z = patchZ + Math.sin(angle) * dist;
                const height = 0.3 + Math.random() * 0.8;

                const matrix = BABYLON.Matrix.Compose(
                    new BABYLON.Vector3(0.2, height, 0.2),
                    BABYLON.Quaternion.Identity(),
                    new BABYLON.Vector3(x, 0, z)
                );

                matrices.push(matrix);
            }
        }

        box.thinInstanceAdd(matrices);
        shadowGenerator.addShadowCaster(box);


    }













    //ONE OFF USE EXPLOSIONS
    function genExplosion(exploc) {
        const mainCount = 70;
        const trailSegmentCount = 70;
        const totalCount = mainCount + trailSegmentCount;

        const sps = new BABYLON.SolidParticleSystem("solidBoxParticles", scene);

        const boxModel = BABYLON.MeshBuilder.CreateBox("box", { size: 0.2 }, scene);
        sps.addShape(boxModel, totalCount);
        boxModel.dispose();

        const spsMesh = sps.buildMesh();

        spsMesh.hasVertexAlpha = false;
        spsMesh.position = exploc;//set the explosion position

        const spsMaterial = new BABYLON.StandardMaterial("emberMat", scene);
        spsMaterial.diffuseColor = new BABYLON.Color3(1, 1, 1);
        spsMaterial.specularColor = new BABYLON.Color3(0, 0, 0);
        spsMaterial.emissiveColor = new BABYLON.Color3(0.5, 0.5, 0.5);
        spsMesh.material = spsMaterial;

        sps.computeParticleColor = true;


        const trailPool = [];


        const colorCharcoal = new BABYLON.Color4(0.12, 0.12, 0.14, 1.0);
        const colorRed = new BABYLON.Color4(0.95, 0.15, 0.05, 1.0);
        const colorYellow = new BABYLON.Color4(1.00, 0.85, 0.10, 1.0);
        const colorAsh = new BABYLON.Color4(0.2, 0.2, 0.2, 1.0);

        const spawnRadius = 0.05;
        const maxHeight = 5.0;
        const maxDistance = 10.0;
        const baseSpread = 0.1;
        let visibleCount;
        let outlierGravity = 0.012;


        function spawnTrailSegment(x, y, z, baseScale, color) {
            const seg = trailPool.pop();
            if (!seg) return;

            seg.position.set(x, y, z);
            seg.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            let randsc = Math.min(Math.random() * 10, 3);
            seg.startScale = baseScale * 0.75 * randsc;
            seg.scaling.setAll(seg.startScale);
            seg.color.copyFrom(color);
            seg.life = 1.0;
            seg.isVisible = true;
        }

        sps.beforeUpdateParticles = function () {
            visibleCount = 0;
        };

        sps.recycleParticle = function (particle) {
            const angle = BABYLON.Scalar.RandomRange(0, Math.PI * 2);

            // 10% chance of outlier
            const isOutlier = Math.random() < 0.10;

            particle.isHorizontal = isOutlier;

            let upwardSpeed, outwardSpeed;

            particle.position.x = BABYLON.Scalar.RandomRange(-spawnRadius, spawnRadius);
            particle.position.y = BABYLON.Scalar.RandomRange(-0.3, -0.1);
            particle.position.z = BABYLON.Scalar.RandomRange(-spawnRadius, spawnRadius);


            if (isOutlier) {
                particle.position.y = BABYLON.Scalar.RandomRange(0.2, 0.3);

                //10 deg to 65deg
                const launchElevation = BABYLON.Scalar.RandomRange(0.15, 1.15); // radians

                const burstPower = biasedRandom(0.15, 0.35, 2.2);

                particle.velocity.x = Math.cos(angle) * Math.cos(launchElevation) * burstPower;
                particle.velocity.y = Math.sin(launchElevation) * burstPower;
                particle.velocity.z = Math.sin(angle) * Math.cos(launchElevation) * burstPower;

                particle.gravity = BABYLON.Scalar.RandomRange(0.002, 0.005);
                particle.drag = BABYLON.Scalar.RandomRange(0.992, 0.999); // Slows outward burst smoothly

                particle.outlierScale = biasedRandom(0.25, 0.9, 2.0);
                particle.rotSpeed = new BABYLON.Vector3(
                    BABYLON.Scalar.RandomRange(-0.15, 0.15),
                    BABYLON.Scalar.RandomRange(-0.15, 0.15),
                    BABYLON.Scalar.RandomRange(-0.15, 0.15)
                );


            } else {
                // Normal vertical particles
                upwardSpeed = BABYLON.Scalar.RandomRange(0.05, 0.2);
                outwardSpeed = upwardSpeed * 0.4 * BABYLON.Scalar.RandomRange(0.2, 1.0);


                particle.velocity.x = Math.cos(angle) * outwardSpeed;
                particle.velocity.y = upwardSpeed;
                particle.velocity.z = Math.sin(angle) * outwardSpeed;
            }

            if (!isOutlier) {
                particle.scaling.setAll(6);
                const isW = Math.random() < 0.10;
                particle.whitish = isW;
            }

            particle.color.copyFrom(colorCharcoal);
            particle.isVisible = true;
        };

        sps.updateParticle = function (particle) {
            if (!particle.isVisible) return;
            const horizontalDist = Math.hypot(particle.position.x, particle.position.z);


            if (particle.isTrailSegment) {
                particle.life -= 0.04;
                if (particle.life <= 0) {
                    particle.isVisible = false;
                    trailPool.push(particle);
                } else {
                    particle.scaling.setAll(particle.startScale * particle.life);
                    visibleCount++;
                }
                return;
            }

            if (particle.position.y > maxHeight) {
                particle.isVisible = false
                return;
            }

            if (particle.isHorizontal) {

                if (horizontalDist >= maxDistance || particle.position.y < spsMesh.position.y) {
                    particle.isVisible = false;
                    return;
                }

                particle.velocity.y -= particle.gravity;
                particle.velocity.x *= particle.drag;
                particle.velocity.z *= particle.drag;

                particle.position.addInPlace(particle.velocity);
                particle.rotation.addInPlace(particle.rotSpeed);

                particle.scaling.setAll(particle.outlierScale);
                let intercol = new BABYLON.Color4(0, 0, 0);

                BABYLON.Color4.LerpToRef(particle.color, colorCharcoal, 0.95, intercol);

                spawnTrailSegment(
                    particle.position.x,
                    particle.position.y,
                    particle.position.z,
                    particle.outlierScale,
                    intercol
                );

                let horpr = Math.min(Math.max(horizontalDist / maxDistance, 0), 1);
                if (horpr < 0.40) {
                    const t = horpr / 0.30;
                    BABYLON.Color3.LerpToRef(colorCharcoal, colorRed, t, particle.color);
                } else if (horpr < 0.75) {
                    const t = (horpr - 0.30) / 0.35;
                    BABYLON.Color3.LerpToRef(colorRed, colorYellow, t, particle.color);
                } else {
                    const t = (horpr - 0.65) / 0.35;
                    BABYLON.Color3.LerpToRef(colorRed, colorCharcoal, t, particle.color);
                }

            }
            visibleCount++;

            if (!particle.isHorizontal) {
                particle.position.addInPlace(particle.velocity);
                const verticalProgress = Math.min(Math.max(particle.position.y / maxHeight, 0), 1);
                const steepProgress = Math.pow((0.1 + verticalProgress), 4);

                let currentScale = 2.5 + (Math.min((verticalProgress * 10), 2) * 1.25);
                if (!particle.whitish) currentScale = 2.5 + (steepProgress * 4);
                particle.scaling.setAll(currentScale);

                //lets randomize a bit to get more variant
                if (!particle.whitish) {
                    if (verticalProgress < 0.25) {
                        const t = verticalProgress / 0.25;
                        BABYLON.Color3.LerpToRef(colorCharcoal, colorCharcoal, t, particle.color);
                    }
                    else if (verticalProgress < 0.50 && verticalProgress > 0.2) {
                        const t = verticalProgress / 0.25;
                        BABYLON.Color3.LerpToRef(colorCharcoal, colorRed, t, particle.color);
                    } else if (verticalProgress < 0.75) {
                        const t = (verticalProgress - 0.50) / 0.25;
                        BABYLON.Color3.LerpToRef(colorRed, colorYellow, t, particle.color);
                    } else {
                        let t = (verticalProgress - 0.75) / 0.25;
                        if (t > 0.5) t = 1;
                        BABYLON.Color3.LerpToRef(colorYellow, colorRed, t, particle.color);
                    }
                }
                else {
                    BABYLON.Color4.LerpToRef(colorRed, colorCharcoal, 0.8, particle.color);
                }
            }
        };

        sps.initParticles = function () {
            trailPool.length = 0;

            for (let p = 0; p < sps.nbParticles; p++) {
                const particle = sps.particles[p];
                if (p < mainCount) {
                    particle.isTrailSegment = false;
                    sps.recycleParticle(particle);
                } else {
                    particle.isTrailSegment = true;
                    particle.isVisible = false;
                    trailPool.push(particle);
                }
            }
        };

        sps.initParticles();
        sps.setParticles();

        const renderOB = scene.registerBeforeRender(() => {
            sps.setParticles();
            if (visibleCount === 0) {
                trailPool.length = 0;

                scene.onBeforeRenderObservable.remove(renderOB);
                sps.dispose();
            }
        }, -1, true);
    }
    //END EXPLOSION PARTICLES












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



    assetsManager.onTaskSuccessObservable.add(async function (task) {
        //disable ball physics for a while
        scene.physicsEnabled = false;


        //TYPES OF BALL AVAILABLE FOR USER                
        if (putted == "Shadow") {
            let puttLight = new BABYLON.DirectionalLight("shadowmaker", new BABYLON.Vector3(0, -1, 0), scene);
            let shadower = BABYLON.MeshBuilder.CreateSphere("shadower", { segments: 16, radius: 0.1 }, scene);
            puttLight.includedOnlyMeshes = [shadower];
            shadower.isVisible = false;
            shadower.isPickable = false;
        }

        //still dont understand why I did this, removed their parent, and set positions to their own positions???

        if (courseloc == 'https://golf3.onrender.com/boredApes.glb/') {
            for (var rt = 0; rt < task.loadedMeshes.length; rt++) {
                task.loadedMeshes[rt].parent = null;
                task.loadedMeshes[rt].position = task.loadedMeshes[rt].position
            }
        }

        //task.loadedMeshes[0].position = task.loadedMeshes[0].position
        //const root = task.loadedMeshes;
        //root.computeWorldMatrix(true);


        let startbbx = (gM("start").getBoundingInfo().boundingBox.extendSize.y * gM("start").scaling.y);
        startsize = startbbx;

        let checkerx = []

        task.loadedMeshes.forEach((nmesh) => {
            checkerx.push(((nmesh.name).toLowerCase()).slice(0, 6));
        });

        if (checkerx.indexOf("start") == -1 || checkerx.indexOf("end") == -1 || checkerx.indexOf("course") == -1) {
            //IF YOU DIDN'T LABEL A START OR A END FOR THE GOLF COURSE
            let ydw = showToast('No GAME... your import does not contain a start,end, or a course', 1, 5000, function () {
                ydw.innerHTML = '<a href="info.html">Wanna learn to make a basic course</a>', 1, 5000
            });
            ydw.style.right = "auto";
            ydw.style.left = "10px";
            console.error("No GAME : your game has no start or finish marked, watch BASIC GOLF course modeling on <a src='https://'>https</a>");
            return;
        }
        else {
            ge("play").disabled = false;
            ge("pauseb").disabled = false;
            ge("captureb").disabled = false;
            if (putted == 'Boxes') pulser.isVisible = true;

            let bbx;
            let bby;
            let bbz;

            if (scene.getNodeByName("course").getChildMeshes().length == 0) {
                bbx = gM("course").getBoundingInfo().boundingBox.maximumWorld.x;
                bby = gM("course").getBoundingInfo().boundingBox.maximumWorld.y;
                bbz = gM("course").getBoundingInfo().boundingBox.maximumWorld.z;
            }
            else {
                bbx = gM("course").getBoundingInfo().boundingBox.maximumWorld.x;
                bby = gM("course").getBoundingInfo().boundingBox.maximumWorld.y;
                bbz = gM("course").getBoundingInfo().boundingBox.maximumWorld.z;
            }


            xyz = 0;
            let bbxz;
            if (bbx > bbz) {
                bbxz = bbx + (gM("course").scaling.x * 0)
            }
            else {
                bbxz = bbz + (gM("course").scaling.z * 0)
            }

            //THE WATER IS RIGHT BELOW THE COURSE, ONCE THE BALL HITS THE MESH IT WILL RESET THE BALL... while the helper ground will show the shadow. this setup will increase performance
            wateragg = new BABYLON.PhysicsAggregate(water, BABYLON.PhysicsShapeType.BOX, { restitution: 0, friction: 15, mass: 0 }, scene);

            const { min } = gM('course').getHierarchyBoundingVectors(true);
            //rootNode.position.y -= min.y;


            wateragg.body.setPrestepType(BABYLON.PhysicsPrestepType.TELEPORT);
            water.position.y = (min.y - (startbbx * 2));
            gM('grassHolder').position.y = min.y
            waterground.position.y = (min.y + (startbbx));

            //camera.radius = bbxz;
            camera.lowerBetaLimit = 0.1;
            camera.upperBetaLimit = Math.PI / 3;

            snapcam.radius = bbxz;
            snapcam.lowerRadiusLimit = bbxz - (bbxz * 0.25);
            snapcam.upperRadiusLimit = bbxz + (bbxz * 0.25);

            if (gM('ball') == null) {
                switch (gshape) {
                    case null:
                        ball = BABYLON.MeshBuilder.CreateIcoSphere("ball", { radius: startbbx, subdivisions: 4, flat: true }, scene);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                        break;
                    case "Box":
                        ball = BABYLON.MeshBuilder.CreateBox("ball", { size: (startbbx * 2) }, scene);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.BOX, phs, scene);
                        break;
                    case "Cylinder":
                        ball = BABYLON.MeshBuilder.CreateCylinder("ball", { diameter: (startbbx * 2), tessellation: 3, height: (startbbx * 0.2) }, scene);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.CYLINDER, phs, scene);
                        break;
                    case "Sphere":
                        ball = BABYLON.MeshBuilder.CreateIcoSphere("ball", { radius: (startbbx), subdivisions: 1, flat: true }, scene);
                        new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                        break;
                }

                //let trail = new BABYLON.TrailMesh('trail', ball, scene, startbbx, 20, true);


                let trailM = new BABYLON.StandardMaterial('trailm', scene);
                trailM.diffuseColor = new BABYLON.Color3(0.8, 0.7, 0.7); //A PERFECT GRAY!
                trailM.alpha = 0.08; //SWEET IN THE MIDDLE

                ball.enableEdgesRendering(0.99);
                ball.edgesColor = new BABYLON.Color4(0.2, 0.2, 0.2, 0.5);
                ball.edgesWidth = 0.7;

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
            }
            //scene.debugLayer.show();

            gM("start").isVisible = false;
            gM("end").isVisible = true;


            startloc = (gM("start").getAbsolutePosition());

            for (let ms = 0; ms < task.loadedMeshes.length; ms++) {
                setTimeout(function () {
                    //WILL DEFINATELY ATTEND TO THIS LATER!
                    let m = task.loadedMeshes[ms];
                    let mname = m.name.toLowerCase();
                    importedmeshes.push(m.uniqueId)

                    //ALL EXPLOSIVES WILL BE VISIBLE, and They give out a radial explosion
                    //The variable are as follows: radius(0-9), strength(0-9) and Countdown(0-9) eg explosive34 ... the origin equals the position of the explosive itself
                    //This will also include some normal variables... not realy important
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
                            if (mname.length > iom + 11) cdx = Number(mname.slice(iom + 11, iom + 12)) * 0.1;


                            const expag = new BABYLON.PhysicsAggregate(explosivex, BABYLON.PhysicsShapeType.MESH, { mass: 1, restitution: 0, friction: 0 }, scene);
                            expag.setCollisionCallbackEnabled(true);
                            (explosivex.physicsBody.getCollisionObservable).add(function (collision) {
                                //if it collided against ball, it will explode
                                if (collision.collidedAgainst.transformNode.name == 'ball') { explode(origin, strength, radius, cdx); explosivex.dispose() }
                            })
                        }
                    }
                    else if (mname.indexOf("glass") > -1) {
                        //The imported GLASS will be replaced by SPS or PCS with its corresponding shape - this one might be hard
                        //WILL BE IMPLEMENTED LATER... IMPLEMENTED NOW, NOT TESTED YET
                        let iom = mname.indexOf("glass");
                        m.computeWorldMatrix(true);
                        m.bakeCurrentTransformIntoVertices();
                        const sps = new BABYLON.SolidParticleSystem('BREAKABLE GLASS', { particleIntersection: true }, scene);
                        sps.digest(m, { facetNb: 4, delta: 2 });

                        const spsm = sps.buildMesh();
                        spsm.material = m.material;
                        spsm.setEnabled(false);

                        let broken = false;
                        let thr = 3;
                        if (mname.length > iom + 5) thr = Number(mname.slice(iom + 5, iom + 7))

                        const expag = new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.CONVEX_HULL, { mass: 1, restitution: 0, friction: 0 }, scene);
                        expag.setCollisionCallbackEnabled(true);
                        (m.physicsBody.getCollisionObservable).add(function (collision) {
                            if (collision.collidedAgainst.transformNode.name == 'ball') {
                                //break the glass hehehehehe
                                if (broken == true) return;

                                if (collision.impulse < thr) return

                                htpt = collision.point || m.getAbsolutePosition();
                                htnm = collision.normal || new BABYLON.Vector3(0, 1, 0);
                                breakit(htpt, htnm, collision.impulse);
                            }
                        })


                        function breakit(hitPoint, hitNormal, impactForce) {
                            broken = true;

                            m.setEnabled(false);
                            expag.dispose();

                            spsm.position.copyFrom(m.position);
                            spsm.rotationQuaternion = m.rotationQuaternion?.clone();
                            spsm.setEnabled(true);

                            const power = Math.min(impactForce * 0.05, 0.5); // Cap max explosion speed

                            for (let p = 0; p < sps.nbParticles; p++) {
                                const particle = sps.particles[p];

                                const shardWorldPos = particle.position.add(spsm.position);

                                const blastDir = shardWorldPos.subtract(hitPoint);
                                const distance = Math.max(blastDir.length(), 0.1);
                                blastDir.normalize();

                                const falloff = 1 / (1 + distance * 0.5);
                                particle.velocity = blastDir
                                    .scale(power * falloff)
                                    .add(hitNormal.scale(-power * 0.5)) // Push along the hit direction
                                    .add(new BABYLON.Vector3(
                                        (Math.random() - 0.5) * 0.05, // Slight natural jitter
                                        Math.random() * 0.08,
                                        (Math.random() - 0.5) * 0.05
                                    ));

                                particle.rotationVelocity = new BABYLON.Vector3(
                                    (Math.random() - 0.5) * 0.25,
                                    (Math.random() - 0.5) * 0.25,
                                    (Math.random() - 0.5) * 0.25
                                );
                            }

                            sps.setParticles();
                        }

                        const gravity = -0.015;
                        sps.updateParticle = (particle) => {
                            if (!broken) return;

                            particle.velocity.y += gravity;
                            particle.position.addInPlace(particle.velocity);
                            particle.rotation.addInPlace(particle.rotationVelocity);

                            // Floor bounce at y = 0
                            if (particle.position.y + spsm.position.y < 0) {
                                particle.position.y = -spsm.position.y;
                                particle.velocity.y *= -0.3;
                                particle.velocity.x *= 0.7;
                                particle.velocity.z *= 0.7;
                                particle.rotationVelocity.scaleInPlace(0.6);
                            }
                        };
                    }

                    else if (mname.indexOf("bouncer") > -1) {
                        {
                            let iom = mname.indexOf("bouncer");
                            let bouncerx = m;
                            let restitution = 3;
                            if (mname.length > iom + 7) restitution = Number(mname.slice(iom + 7, iom + 8)) * 0.1;
                            new BABYLON.PhysicsAggregate(bouncerx, BABYLON.PhysicsShapeType.MESH, { mass: 1, restitution: restitution, friction: 0 }, scene)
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
                            new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.CONVEXHULL, { mass: mass, restitution: restitution, friction: friction }, scene)
                        }
                    }
                    else if (mname.indexOf("start") > -1) {
                        {
                            ball.physicsBody.disablePreStep = false;
                            //Starting point
                            let startpoint = m.position;


                            sessionStorage.setItem('checkpoint', JSON.stringify(rvec(startloc)));
                            ball.position = startloc;

                            m.dispose();

                            if (putted == 'Classic') labelPlane.position = ball.getAbsolutePosition().add(new BABYLON.Vector3(0, 1.5, 0));

                        }
                    }
                    else if (mname.indexOf("end") > -1) {
                        {
                            //Sets a new finish point
                            finishPoint = m;
                            m.material.alpha = 0;
                            m.isVisible = false;
                            m.visibility = 0
                        }
                    }
                    else if (mname == "water") {
                        let water = m;
                    }
                    else if (mname.indexOf("course") > -1) {
                        {
                            let iom = mname.indexOf("course");
                            let coursex = m;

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

                                if (coursex.material.name == '__GLTFLoader._default' || scene.getMaterialByName("__GLTFLoader._default")) {
                                    let newdefault = new BABYLON.StandardMaterial("newdefault", scene);

                                    newdefault.specularColor = new BABYLON.Color3(.3, .3, .3);
                                    newdefault.specularPower = 1;
                                    newdefault.ambientColor = new BABYLON.Color3(.1, .1, .1);
                                    newdefault.diffuseColor = new BABYLON.Color3(.9, .9, .9);
                                    //coursex.material = newdefault;

                                    shadowGenerator.forceBackFacesOnly = true;

                                    shadowGenerator.addShadowCaster(coursex);
                                    coursex.receiveShadows = true;
                                }
                                else {/*load normal material*/ }

                            }
                            else {
                                //if it does have child meshes inside it
                                const parentNode = coursex;

                                const parentBody = new BABYLON.PhysicsBody(
                                    parentNode,
                                    BABYLON.PhysicsMotionType.DYNAMIC,
                                    false,
                                    scene
                                );

                                const containerShape = new BABYLON.PhysicsShapeContainer(scene);

                                parentNode.getChildMeshes().forEach((childMesh) => {
                                    if (childMesh.getTotalVertices() > 0) {
                                        const childShape = new BABYLON.PhysicsShapeConvexHull(childMesh, scene);
                                        containerShape.addChildFromParent(parentNode, childShape, childMesh);
                                        shadowGenerator.addShadowCaster(childMesh);
                                        childMesh.receiveShadows = true;
                                        BABYLON.Tags.AddTagsTo(childMesh, 'courseCHILD')
                                    }
                                });

                                //Assigning the compound shape and mass to the parent body
                                parentBody.shape = containerShape;
                                parentBody.shape.material = basephy;
                                parentBody.setMassProperties({ mass: 0 });
                            }



                            ball.physicsBody.disablePreStep = true;
                            ball.physicsBody.setLinearVelocity(new BABYLON.Vector3(0, 0, 0));

                            //CHECK IF BALL COLLIDES WITH PHYSICAL MATERIAL TO PLAY SOUND
                            ball.physicsBody.setCollisionCallbackEnabled(true);
                            ball.physicsBody.getCollisionObservable().add(function (collision) {
                                //if it collided against the course itself
                                const colvalue =
                                    typeof collision.impulse === "number"
                                        ? collision.impulse
                                        : collision.impulse?.length() ?? 0;

                                if ((collision.collidedAgainst.transformNode.name.toLowerCase()).indexOf('course') > -1) {

                                    if (colvalue > 2) {
                                        //when ball hits a surface hard
                                        const tmm = scene.getMaterialByName('trailm');
                                        tmm.diffuseColor = new BABYLON.Color3(1, 1, 1);
                                        impactx.volume = Math.min(colvalue / 15, 1.0);
                                        impactx.play();

                                        //basically a short flash on hard impact
                                        setTimeout(() => { tmm.diffuseColor = new BABYLON.Color3(0.8, 0.7, 0.7) }, 50)
                                        //identifier... function for alerting the user of the ball hit... some sort of assurance when sound is disabled. Already implemented hehe
                                    }
                                }

                            });

                        }
                    }
                    else if (mname.indexOf("kicks") > -1) {
                        sessionStorage.setItem('kicks', mname.slice(5));
                        ge('infoblock').innerHTML = '';

                        //ADDS ALL THE KICKS INDICATORS
                        const knum = parseInt(mname.slice(5));
                        for (let opx = 0; opx < knum; opx++) {
                            let dud = document.createElement('button');
                            dud.className = 'buttons duds';
                            ge('infoblock').appendChild(dud);
                        }
                        checkkicks();
                        m.dispose()
                    }
                    else if (mname == "deco") {
                        //DECO
                        //WILL BE USED LATER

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

                    m.position = m.position;
                    m.enableEdgesRendering(0.007);
                    m.edgesColor = new BABYLON.Color4(0.2, 0.2, 0.2, 0.5);
                    m.edgesWidth = 1;

                    if (ms == (task.loadedMeshes.length - 1) && failsafe == 1) {
                        //this is the last mesh or node in the loaded task..
                        scene.physicsEnabled = true;
                        failsafe = 0;
                    }
                    if (ms == (task.loadedMeshes.length - 1)) finishedsetup()

                }, 10);
            }
        }



        ge('resetball').onclick = function () {
            let resetpos = JSON.parse(sessionStorage.getItem('checkpoint'));
            let bal = gM('ball');
            bal.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
            bal.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());

            bal.position.x = resetpos.x;
            bal.position.y = resetpos.y;
            bal.position.z = resetpos.z;
            showToast('Ball reset', 1, 3000)
        }
        ge('fullscreen').onclick = function () {
            engine.switchFullscreen(true)
            showToast('fullscreen-ed', 1, 2000);
        }

        var pullmat = new BABYLON.StandardMaterial("null", scene);
        pullmat.alpha = 0;

        var inmat = new BABYLON.StandardMaterial("nullx", scene);
        inmat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.2);

        var blmat = new BABYLON.StandardMaterial("nullxy", scene);
        blmat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.2);
        blmat.alpha = 0;

        var position_disk = BABYLON.MeshBuilder.CreateDisc('disc_putt', { tessellation: 6, radius: startbbx * 5 }, scene);
        //position_disk.rotation.x = Math.PI/2;
        position_disk.enableEdgesRendering();
        position_disk.edgesWidth = 2 / startbbx;
        position_disk.edgesColor = new BABYLON.Color4(1, 1, 1, 1);
        position_disk.isVisible = false;
        position_disk.material = shadowmat;
        position_disk.renderingGroupId = 1;
        scene.setRenderingAutoClearDepthStencil(1, false, false, false);



        var pulling_disk = BABYLON.MeshBuilder.CreateDisc('holder', { tessellation: 8, radius: 100 }, scene);
        pulling_disk.material = pullmat;
        pulling_disk.rotation.x = Math.PI / 2;
        pulling_disk.position.z = -0.1;
        pulling_disk.position = ball.position;
        position_disk.parent = pulling_disk;
        pulling_disk.material = blmat;


        // 4. Enable needAlphaBlending for alpha support
        const fillMat = new BABYLON.ShaderMaterial("fillMat", scene, "cupFill", {
            attributes: ["position", "uv"],
            uniforms: ["worldViewProjection", "fill", "time", "fillColor", "bgColor"],
            needAlphaBlending: true,
        });

        // 5. Set Color4 values (R, G, B, A)
        fillMat.setColor4("fillColor", new BABYLON.Color4(0.15, 0.65, 0.95, 0.9));  // Semi-transparent blue
        fillMat.setColor4("bgColor", new BABYLON.Color4(0.15, 0.15, 0.18, 0.8));
        fillMat.setFloat("fill", 0.0);
        //HERE CHECKPOINT!
        if (putted == 'Fill') {
            position_disk.material = fillMat;
        }
        if (putted == "Classic") {
            labelPlane.setEnabled(true);
            updateImpulse('0');
        }
        if (putted == "Shadow") {
            shadower.parent = pulling_disk;
            shadower.material = pullmat;
        }


        var inpointer = BABYLON.MeshBuilder.CreateBox("inpointer", { size: 0.13 }, scene);
        inpointer.parent = pulling_disk;
        inpointer.isPickable = false;
        inpointer.material = inmat;
        inpointer.isVisible = false;

        var spect = BABYLON.MeshBuilder.CreateBox("boxx", { size: 0.1 }, scene);
        spect.material = pullmat;
        spect.isPickable = false;
        spect.position = ball.position;


        for (var x = 0; x < 5; x++) {
            var putt = BABYLON.MeshBuilder.CreateBox("putt" + x.toString(), { size: 0.09, flat: true, updatable: false }, scene);
            putt.material = matt;
            putt.isVisible = false;
            putt.isPickable = false;
            putt.parent = spect;
            putt.scaling.x = 2.2;
            putt.scaling.z = 2.3;
            putt.scaling.y = 1.7;
            putt.renderOverlay = true;
            putt.overlayAlpha = 0.5
        }


        var actt = false;



        ball.physicsBody.setLinearVelocity(new BABYLON.Vector3(0, 0, 0));
        ball.physicsBody.linearDamping = 15;
        ball.physicsBody.angularDamping = 15;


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
            }
            else if (putted == 'Boxes') {
                labelPlane.setEnabled(false);
                position_disk.isVisible = false;
                for (var pn = 0; pn < 5; pn++) {
                    gM("putt" + pn.toString()).isVisible = true;
                }
            }
            else if (putted == 'Fill') {
                labelPlane.setEnabled(false);
                position_disk.material = fillMat;
                position_disk.isVisible = true;
                for (var pn = 0; pn < 5; pn++) {
                    gM("putt" + pn.toString()).isVisible = false;
                }
            }
        }




        /****** SPECIAL SECTION ******/
        scene.onBeforeRenderObservable.add(() => {
            pipeline.depthOfField.focusDistance = camera.radius * 1000;//might not work
            if (failsafe == 1) return
            else if (failsafe == 0 && scene.physicsEnabled == false) scene.physicsEnabled = true;

            let bv = ball.physicsBody.getLinearVelocity();
            let avl = ball.physicsBody.getAngularVelocity();
            let t_v = BABYLON.Vector3.Distance(bv, BABYLON.Vector3.Zero());

            ge('Binfo').innerHTML = (t_v).toFixed(2) + 'm/s';
            ge('angvel').innerHTML = (BABYLON.Vector3.Distance(avl, BABYLON.Vector3.Zero())).toFixed(2) + 'm/s';

            let getkicks = parseInt(sessionStorage.getItem('kicks'));

            if (kicked != 0 && getkicks == 0 && ball.intersectsPoint(gM("end").position, true) == false && t_v < 0.05 && xyz == 0) {
                //USER LOST
                //ge("loseimage").style.display = "block";
                ge('losewinin').innerHTML = "YOU LOSE";
                ge('losewinin').style.color = "var(--pink)";
                camera.useAutoRotationBehavior = true;
                if (engine.isFullscreen) {
                    engine.exitFullscreen();
                }

                showToast('YOU LOST, BRO!', 2, 5000);
                ge("won").style.display = "flex";
                //Calculate finish time
                const stt = parseInt(sessionStorage.getItem('start time'));
                const endtime = ((Date.now() - stt) / 1000).toFixed(2);


                ge('wintime').innerHTML = 'Time : ' + endtime + 's';
                xyz = 1

                //Save to SERVER if user is logged in!
                if (Parse.User.current()) {
                    const levels = Parse.Object.extend("record");
                    const lve = new levels();
                    lve.save({ creator: userusername, time: endtime, strikes: getkicks, stat: 'lost' }).then((levels) => {
                        console.log('saved info');
                    },
                        (error) => {
                            console.log(error)
                        }
                    );
                }

            }

            else if (ball.intersectsPoint(gM("end").position, true) == true && xyz == 0) {
                showToast('WINNNNNNNN!', 2, 5000);
                //USER WIN
                //Calculate finish time
                const stt = parseInt(sessionStorage.getItem('start time'));
                const endtime = ((Date.now() - stt) / 1000).toFixed(2);

                //ge("won").style.display = "block";
                //ge("winimage").style.display = "block";
                ge('losewinin').innerHTML = "YOU WIN";
                ge('losewinin').style.color = "var(-green)";
                ge("won").style.display = "flex";
                camera.useAutoRotationBehavior = true;


                ge('wintime').innerHTML = 'Time :- ' + endtime + ' seconds';

                //GET AND SET DATA FOR WIN ON SERVER SIDE AND CLIENT SIDE
                /*let dB = JSON.parse(ls.getItem('dB'));
                if (dB.levels.findIndex(d => d.link == courseloc) == -1) { dB.levels.push({ link: courseloc, score: stoppedx, finishTime: finishTime }) }
                else {
                    dB.levels.find(d => d.link == courseloc) = { link: courseloc, score: stoppedx, finishTime: finishTime }
                }
                ls.setItem('dB', JSON.stringify(dB));*/
                xyz = 1;

                //ask if user wants to replay or go to menu to load a new course


                //Save to SERVER if user is logged in!
                if (Parse.User.current()) {
                    const levels = Parse.Object.extend("record");
                    const lve = new levels();
                    lve.save({ creator: userusername, time: endtime, strikes: getkicks, stat: 'won' }).then((levels) => {
                        console.log('saved info');
                    },
                        (error) => {
                            console.log(error)
                        }
                    );
                }
            }
            else {
                //Break the funtion if its already a win or a loss
                if (ge('won').style.display == 'flex') return
                //NO WIN YET                                            


                //let this calc the difference in position of the ball.
                let lastpos = JSON.parse(sessionStorage.getItem('checkpoint'));
                const taggedMeshes = gT('courseCHILD');
                const hitAny = taggedMeshes.some((target) => ball.intersectsMesh(target, true));

                // if(unq1 == null||unq1 == undefined){}
                //else{if(scene.getMeshByUniqueId(unq1).isDisposed() == false)scene.getMeshByUniqueId(unq1).dispose()}

                if (ball.intersectsMesh(water, true) && kicked != 0) {
                    const trail = gM('trail');
                    //dispose the ball first... or rather make it invisible +the trail
                    ball.isVisible = false;
                    spsbbMesh.isVisible = false;//replced trailmesh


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
                                ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
                                ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());

                                ball.position.x = lastpos.x;
                                ball.position.y = lastpos.y;
                                ball.position.z = lastpos.z;
                                ball.isVisible = true;
                                resetalready = true;
                                console.log('ball reset ' + Date.now())


                                if (animswitch == 0) {
                                    animswitch = 1;
                                    console.log('anim starts ' + Date.now());
                                    setTimeout(() => {
                                        BABYLON.Animation.CreateAndStartAnimation('camerapan', camera, 'target', 60, 30, camera.target.clone(), ball.position,
                                            BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, ease).onAnimationEnd = () => {
                                                camera.lockedTarget = ball;
                                                spsbbMesh.isVisible = true;
                                                animswitch = 0;
                                                resetalready = false;
                                                console.log(resetalready + ' animation done ' + Date.now())
                                            };

                                    }, 200);
                                }
                                showToast("Ball Revived", 2, 2000);
                                //PLAY minus 1 kinda sound
                            }, 100
                        )
                    }
                }
                else if (t_v < 0.05 && hitAny && actt == false && stoppedx == false) {
                    //ALLOW DRAG FUNCTION... stoppedx is a switcher for knwing if ball has stopped, actt is for knowing to enable drag
                    if (stoppedx == false) {
                        genBoxTrail(0);
                        readytoplay.play();
                        scene.getPhysicsEngine().setSubTimeStep(1000 / 120);
                    }

                    stoppedx = true;

                    if (putted == "Classic") {

                        if (pulling_disk.isEnabled() == false || position_disk.isVisible == false) { labelPlane.setEnabled(true); labelPlane.position = ball.getAbsolutePosition().add(new BABYLON.Vector3(0, 1.5, 0)); updateImpulse('0'); pulling_disk.setEnabled(true); position_disk.isVisible = true; }
                        gM('inpointer').isVisible = true;
                        position_disk.scaling.setAll(1);
                        inmat.alpha = 1;

                    }
                    else if (putted == "Boxes") {
                        if (pulling_disk.isEnabled() == false || pulser.isVisible == false) { pulling_disk.setEnabled(true); if (ge("play").disabled == false) { pulser.isVisible = true } }

                        for (var pn = 0; pn < 5; pn++) {
                            gM("putt" + pn.toString()).isVisible = true;
                        }
                    }
                    else if (putted == 'Fill') {
                        //all reset to base self
                        if (pulling_disk.isEnabled() == false || position_disk.isVisible == false) { pulling_disk.setEnabled(true); position_disk.isVisible = true }
                        fillMat.setFloat("fill", 0.0);
                    }

                }
                else if (t_v > 0.07) {
                    if (stoppedx == true) {
                        genBoxTrail(1, gM('ball').getAbsolutePosition());
                    }//1 means enable spsmesh, just run once here
                    stoppedx = false;

                    if (pulling_disk.isEnabled() == true) {
                        pulling_disk.setEnabled(false);
                        position_disk.isVisible = false
                    }
                    gM('inpointer').isVisible = false;

                    if (putted == 'Boxes') {
                        for (var pn = 0; pn < 5; pn++) {
                            gM("putt" + pn.toString()).isVisible = false;
                        }
                    }
                    //console.log('is movin'+t_v);
                }

                if (t_v < 5 && t_v > 0.1) {
                    //slows the ball more when it is slow
                    const anlv = ball.physicsBody.getAngularVelocity();
                    ball.physicsBody.setAngularVelocity(anlv.scale(0.92));
                }

                if (t_v < 0.05 && putted == 'Classic' && actt == false) {
                    //WHEN THE BALL IS MOVING FAST ENOUGH, ILL ADD CUSTOM CUBIC TRAILS HERE
                    attm += scene.getEngine().getDeltaTime() * 0.001;

                    let floff = Math.sin(attm * 2) * 0.1;//this plays float like anim
                    labelPlane.position.y = ball.getAbsolutePosition().y + 1.5 + floff;
                }
            }

            pulling_disk.position = ball.position.add(new BABYLON.Vector3(0, -0.1, 0));
            spect.position = ball.position;
            if (putted == "Shadow") {
                shadower.position.y = ball.position.y;
            }
            castRay();

            //check if the putt was chamged on the menu or the pause

        });


        //NORMALIZE PICKER POSITION.
        function mousemovef() {
            var pickResult = scene.pick(scene.pointerX, scene.pointerY);
            var distance = BABYLON.Vector3.Distance(pickResult.pickedPoint, pulling_disk.position);

            var diffX = pickResult.pickedPoint.x - pulling_disk.position.x;
            var diffY = pickResult.pickedPoint.z - pulling_disk.position.z;

            const angx = Math.atan2(diffX, diffY);
            pulling_disk.rotation.y = angx;

            spect.rotation.y = Math.atan2(diffX, diffY);

            if (pulser.isVisible == true) pulser.isVisible = false;

            if (pickResult.hit) {
                if (distance <= 4) {

                    if (putted == "Classic") {
                        position_disk.isVisible = true;
                        //THIS WHOLE SECTION NEEDS A REVAMP

                        position_disk.rotation.z = Math.PI / 2;
                        position_disk.scaling.setAll(distance * 0.95);

                        if (position_disk.isVisible == false) { position_disk.isVisible = true; pulser.isVisible = false; }
                        //This can be used for the pull instead of spect mesh
                    }
                    else if (putted == "Boxes") {
                        if (spect.isVisible == false) { position_disk.isVisible = false; spect.isVisible = true; pulser.isVisible = false; }
                        for (var pn = 0; pn < 5; pn++) {
                            gM("putt" + pn.toString()).isVisible = true;
                            //IF PN = 0; 0+1=1; X0.18=0.18//MAX IS 3.6(z).  EACH MUST HAVE SAME MAX AS THE FURTHEST
                        }
                    }
                    else if (putted == 'Fill') {
                        //d
                        if (position_disk.isVisible == true && spect.isVisible == true) { position_disk.isVisible = false; spect.isVisible = false }
                        fillMat.setFloat("fill", (distance / 4))
                    }
                    else {
                        shadower.position.z = distance * 0.8;
                        shadower.scaling.scaleInPlace(1 + (distance * 0.5))
                    }


                    for (var pn = 0; pn < 5; pn++) {//DIFFERENCE IS JUST 1... THIS SHOULD BE SIMPLE TO USE
                        gM("putt" + pn.toString()).position.z = distance * (0.18 * (pn + 1));
                    }
                    tension(distance, gM("putt4").position.z)

                    //sessionStorage.setItem('pull', pullpos);
                    //console.log(pickResult.pickedPoint);    
                }
                else {
                    //strr = new BABYLON.Vector3().divide(new BABYLON.Vector3(2,2,2)).negate();
                }
                //ball.position.normalize();
                pickResult.pickedPoint.subtract(ball.position);
                inpointer.setAbsolutePosition(pickResult.pickedPoint);
                //inpointer.position.y=distance;
                //all i have to do is set a limit
                let xtrr = inpointer.getAbsolutePosition();
                let pull = pickResult.pickedPoint.subtract(ball.position);

                strr = BABYLON.Vector3.Clamp(ball.position.subtract(xtrr).multiply(new BABYLON.Vector3(1, 0, 1)), 0.01, 9);
                inmat.alpha = 1;
            }
        }

        scene.onPointerDown = function () {
            if (scene.pick(scene.pointerX, scene.pointerY).hit == true) {
                if (BABYLON.Vector3.Distance(scene.pick(scene.pointerX, scene.pointerY).pickedPoint, ball.position) < 1) {
                    actt = true;
                }
            }
        }
        scene.onPointerUp = upolo;

        function upolo(t_v) {
            actt = false;
            var thx = scene.pick(scene.pointerX, scene.pointerY);
            var thxc = thx.hit;

            camera.attachControl(canvas, true);

            if (gM("putt4").position.z > 0.5) {
                //set as new checkpoint as well :)
                let newpos = rvec(ball.position);
                sessionStorage.setItem('checkpoint', JSON.stringify(newpos));
                if (strr > 3.5) { scene.getPhysicsEngine().setSubTimeStep(1000 / 60) }
                //APPLY IMPULSE ON THE BALL WHEN THE ePUTT IS BEING RELEASED WITH MORE OR EQUAL TO THE MINIMUM THRESHOLD!
                ball.physicsBody.applyImpulse(strr, ball.getAbsolutePosition());
                //use impulse to adjust volume or hit sound
                if (strr < 2.5) { norhit.volume = Math.min(strr / 4); norhit.play() }
                else { hardhit.volume = Math.min(strr / 4); hardhit.play() }

                kicked++;
                sessionStorage.setItem('kicks', parseInt(sessionStorage.getItem('kicks')) - 1);
                //now we remove one indicator
                ge('infoblock').childNodes[0].remove();
                document.getElementById('kicked').innerHTML = 'played ' + kicked + ' times';
                checkkicks()
            }
            else {
                //PULL THRESHOLD IS NOT REACHED
                if (thxc == true) {
                    //call4thaputt();
                    if (t_v) {
                        //make a pulling disk

                    }

                    //position_disk.isVisible = false;
                    inmat.alpha = 0;
                    if (putted == 'Boxes') pulser.isVisible = true;
                    //removed code here
                }
            }

            gM("inpointer").position = new BABYLON.Vector3(0, 0, 0);

            for (var pn = 0; pn < 5; pn++) {
                gM("putt" + pn.toString()).position.z = 0;
                gM("putt" + pn.toString()).isVisible = false;
            }
            if (putted == 'Classic') { updateImpulse('0') }
            if (putted == "Shadow") {
                shadower.isVisible = false;
            }
        }


        scene.onPointerMove = function () {
            var pickResultx = scene.pick(scene.pointerX, scene.pointerY);
            if (actt == true) {
                var distancex = BABYLON.Vector3.Distance(pickResultx.pickedPoint, pulling_disk.position);
                if (distancex < 30) setTimeout(function () { camera.detachControl(canvas); mousemovef() }, 0);
            }
            else { }
        }
        scene.setGravity = new BABYLON.Vector3(0, -9.8, 0);

        function vecToLocal(vector, mesh) {
            var m = mesh.getWorldMatrix();
            var v = BABYLON.Vector3.TransformCoordinates(vector, m);
            return v;
        }

        function castRay() {
            var origin = pulling_disk.position;

            var forward = new BABYLON.Vector3(0, 0, 1);
            forward = vecToLocal(forward, pulling_disk);

            var direction = forward.subtract(origin);
            direction = BABYLON.Vector3.Normalize(direction);

            var length = 100;

            var ray = new BABYLON.Ray(origin, direction, length);

            var hit = scene.pickWithRay(ray);

            if (hit.pickedMesh) {
                //hit.pickedMesh.scaling.y += 0.01;
            }
        }

    });

    assetsManager.onTaskErrorObservable.add(function (task) {
        console.log('task failed', task.errorObject.message, task.errorObject.exception);
    });

    // Radial explosion
    function explode(origin, strength, radius, cdx) {
        genExplosion(origin);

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
        file = (evt.target.files)[0];
        //let fileI = new BABYLON.FilesInput(engine, null, scene);
        //const newGame = true;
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
        loader.innerHTML = "URL Loading";
    }

    async function fullreset() {
        failsafe = 1;
        scene.onBeforeRenderObservable.remove(rend);
        importedmeshes.forEach(function (im) {
            if (scene.getMeshByUniqueId(im) != null) {

                const tmesh = scene.getMeshByUniqueId(im);
                if (tmesh.physicsBody) {
                    if (tmesh.physicsBody.shape) {
                        tmesh.physicsBody.shape.dispose();
                    }
                    tmesh.physicsBody.dispose();
                    tmesh.physicsBody = null;
                }
                scene.getMeshByUniqueId(im).dispose()
            }
        });
        gM("boxx").dispose();
        gM('inpointer').dispose();
        gM('disc_putt').dispose();
        gM('holder').dispose(false, true);
        stoppedx = false;
    }

    scene.onNewMeshAddedObservable.add((mesh) => {
        if (mesh.isDisposed()) {
            console.warn(`Blocked disposed mesh "${mesh.name}" (ID: ${mesh.uniqueId}) from re-entering the scene.`);
            console.trace('main cause');
            unq1 = mesh.uniqueId;

            queueMicrotask(() => { scene.removeMesh(mesh, true); })
        }
    });


    assetsManager.onProgress = function (remaining, totalC) {
        let percentage = ((totalC - remaining) / totalC) * 100;
        loader = showToast("", 3, 100000, function () { });
        loader.innerHTML = loader.innerHTML + "Loading..." + percentage.toString() + "%";
    }

    function finishedsetup() {
        const nrn = random_name;
        //WHEN THE WHOLE SCENE HAS BEEN SET COMPLETELY
        if (courseloc != 'https://golf3.onrender.com/boredApes.glb/' && loadtype == 'file') {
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
        else {
            loader.click();
        }


    }


    document.addEventListener("keydown", function (opk) {
        let keyc = opk.keyCode;
        let keyn = opk.key;
        if (keyn == "control") {
            //i dont know wtf to use this for yet.//

        }
        else if (keyn == "escape") {
            //a back button of some sort... but mainly for in-pause.
            if (ge("menu").style.display == 'false') ge('play').click();
        }
    });


    ///////PLAY BUTTON HERE
    ge('play').onclick = function () {
        ge('menu').style.opacity = '0';
        setTimeout(function () {
            ge('menu').style.display = 'none';
            ge('ingamemenu').style.display = 'flex'
        }, 200);
        sessionStorage.setItem('start time', Date.now());
        //transition the rotation speed.
        let auttr = setInterval(function () {
            if (camera.autoRotationBehavior.idleRotationSpeed <= 0) { camera.autoRotationBehavior.idleRotationSpeed = 0.1; camera.useAutoRotationBehavior = false; clearInterval(auttr); return }

            camera.autoRotationBehavior.idleRotationSpeed -= 0.005;
        }, 20)
    }

    ge('replaycl').onclick = function () {
        if (loadtype = 'url') {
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
        scene.getPhysicsEngine().setTimeStep(1 / 120);
        camera.useAutoRotationBehavior = false;
    }

    //PAUSE THE GAME... LIKE A BOSS.
    ge('pauseb').onclick = function () {
        ge("gameMenu").style.display = "block";
        ge('timeelapsed').innerHTML = "Total time: <div style='color:var(--blue)'>" + ((Date.now() - parseInt(sessionStorage.getItem('start time'))) / 1000).toFixed(2) + 's </div>';
        ge('kicked').innerHTML = 'Kicked: <div style="color:var(--green)">' + kicked + ' times</div>';
        ge('remains').innerHTML = "remaining <div style='color:var(--pink)'>" + sessionStorage.getItem('kicks') + " kicks</div>";
        //physics engine must slow down & the counter must do the same, or rather counter completely and ball completely
        //also make it smooth slow mo both for the ball and camera. real smooth
        scene.getPhysicsEngine().setTimeStep(1 / 50000);
        camera.useAutoRotationBehavior = true
    }


    ge("captureb").onclick = async function () {
        BABYLON.Tools.CreateScreenshot(engine, camera, { precision: 3 }, async function (png) {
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
        if (parseInt(sessionStorage.getItem('kicks')) == 1) {
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds red'
            })
        }
        else if (parseInt(sessionStorage.getItem('kicks')) == 2) {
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

    ge('homer').onclick = function () {
        ge('won').style.display = 'none';
        ge('menu').style.display = 'block';
        ge('menu').style.pointerEvents = 'auto';

        if (loadtype) replayGame();
        camera.useAutoRotationBehavior = true;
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
