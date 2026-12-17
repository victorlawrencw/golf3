assetsManager.onTaskSuccessObservable.add(async function (task) {
    scene.physicsEnabled = false;

    // 1. Cache DOM elements & meshes ONCE outside loops
    const dom = {
        play: ge("play"),
        pauseb: ge("pauseb"),
        captureb: ge("captureb"),
        bInfo: ge("Binfo"),
        angVel: ge("angvel"),
        won: ge("won"),
        loseWinIn: ge("losewinin"),
        winTime: ge("wintime"),
        infoBlock: ge("infoblock"),
        kicked: document.getElementById("kicked"),
        xyzz2: ge("xyzz2"),
        xyzz3: ge("xyzz3")
    };

    let shadower = null;
    if (putted === "Shadow") {
        const puttLight = new BABYLON.DirectionalLight("shadowmaker", new BABYLON.Vector3(0, -1, 0), scene);
        shadower = BABYLON.MeshBuilder.CreateSphere("shadower", { segments: 16, radius: 0.1 }, scene);
        puttLight.includedOnlyMeshes = [shadower];
        shadower.isVisible = false;
        shadower.isPickable = false;
    }

    if (courseloc === 'https://onrender.com') {
        for (let rt = 0; rt < task.loadedMeshes.length; rt++) {
            task.loadedMeshes[rt].parent = null;
        }
    }

    const startMesh = gM("start");
    const endMesh = gM("end");
    const courseMesh = gM("course");

    // 2. Validate required course meshes cleanly using a Set
    const meshPrefixes = new Set(task.loadedMeshes.map(m => m.name.toLowerCase().slice(0, 6)));
    if (!meshPrefixes.has("start") || !meshPrefixes.has("end") || !meshPrefixes.has("course")) {
        let ydw = showToast('No GAME... your import does not contain a start, end, or a course', 1, 5000, function () {
            ydw.innerHTML = '<a href="info.html">Wanna learn to make a basic course</a>';
        });
        ydw.style.right = "auto";
        ydw.style.left = "10px";
        console.error("No GAME: your game has no start or finish marked.");
        return;
    }

    const startbbx = startMesh.getBoundingInfo().boundingBox.extendSize.y * startMesh.scaling.y;
    startsize = startbbx;

    dom.play.disabled = false;
    dom.pauseb.disabled = false;
    dom.captureb.disabled = false;
    if (putted === 'Boxes') pulser.isVisible = true;

    const courseMax = courseMesh.getBoundingInfo().boundingBox.maximumWorld;
    const bbxz = Math.max(courseMax.x, courseMax.z);
    xyz = 0;

    // 3. Setup Water & Camera Bounds
    wateragg = new BABYLON.PhysicsAggregate(water, BABYLON.PhysicsShapeType.BOX, { restitution: 0, friction: 15, mass: 0 }, scene);
    const { min } = courseMesh.getHierarchyBoundingVectors(true);

    wateragg.body.setPrestepType(BABYLON.PhysicsPrestepType.TELEPORT);
    water.position.y = min.y;
    gM('grassHolder').position.y = min.y;
    waterground.position.y = min.y + startbbx;

    camera.lowerBetaLimit = 0.1;
    camera.upperBetaLimit = Math.PI / 3;

    snapcam.radius = bbxz;
    snapcam.lowerRadiusLimit = bbxz * 0.75;
    snapcam.upperRadiusLimit = bbxz * 1.25;

    // 4. Create or Reset Ball
    if (gM('ball') === null) {
        switch (gshape) {
            case "Box":
                ball = BABYLON.MeshBuilder.CreateBox("ball", { size: startbbx * 2 }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.BOX, phs, scene);
                break;
            case "Cylinder":
                ball = BABYLON.MeshBuilder.CreateCylinder("ball", { diameter: startbbx * 2, tessellation: 3, height: startbbx * 0.2 }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.CYLINDER, phs, scene);
                break;
            case "Sphere":
                ball = BABYLON.MeshBuilder.CreateIcoSphere("ball", { radius: startbbx, subdivisions: 1, flat: true }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                break;
            default:
                ball = BABYLON.MeshBuilder.CreateIcoSphere("ball", { radius: startbbx, subdivisions: 4, flat: true }, scene);
                new BABYLON.PhysicsAggregate(ball, BABYLON.PhysicsShapeType.SPHERE, phs, scene);
                break;
        }

        const nol = new BABYLON.SelectionOutlineLayer('outlay', scene);
        nol.outlineColor = BABYLON.Color3.White();
        nol.outlineThickness = 1;
        nol.occlusionStrength = 0.1;
        nol.occlusionThreshold = 0.0001;
        nol.addSelection(ball);

        ball.material = ballmat;
        ball.checkCollisions = true;
        ball.isPickable = false;
        shadowGenerator.addShadowCaster(ball);
        camera.lockedTarget = ball;
    } else {
        await fullreset();
        importedmeshes = [];
    }

    startMesh.isVisible = false;
    endMesh.isVisible = true;
    startloc = startMesh.getAbsolutePosition();

    // Shared white outline color (avoid allocating new Color3 in loop)
    const whiteColor = new BABYLON.Color3(1, 1, 1);

    // 5. Process Loaded Meshes Synchronously/Properly (Removed broken setTimeout loop)
    for (let ms = 0; ms < task.loadedMeshes.length; ms++) {
        const m = task.loadedMeshes[ms];
        const mname = m.name.toLowerCase();
        importedmeshes.push(m.uniqueId);

        if (mname.includes("explosive")) {
            const iom = mname.indexOf("explosive");
            const origin = m.getAbsolutePosition();
            const radius = mname.length > iom + 9 ? Number(mname.slice(iom + 9, iom + 10)) : 2;
            const strength = mname.length > iom + 10 ? Number(mname.slice(iom + 10, iom + 11)) * 0.1 : 0.7;
            const cdx = mname.length > iom + 11 ? Number(mname.slice(iom + 11, iom + 12)) * 1000 : 0;

            const expag = new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.MESH, { mass: 1, restitution: 0, friction: 0 }, scene);
            expag.setCollisionCallbackEnabled(true);
            m.physicsBody.getCollisionObservable().add((collision) => {
                if (collision.collidedAgainst.transformNode.name === 'ball') {
                    explode(origin, strength, radius, cdx, m);
                    m.dispose();
                }
            });
            applyMeshVisuals(m, 0.06, whiteColor, shadowGenerator);

        } else if (mname.includes("glass")) {
            const iom = mname.indexOf("glass");
            const thr = mname.length > iom + 5 ? Number(mname.slice(iom + 5, iom + 6)) : 3;
            const massx = mname.length > iom + 6 ? Number(mname.slice(iom + 6, iom + 7)) : 1;

            await createShards(m, { mass: massx, threshhold: thr });
            applyMeshVisuals(m, 0.05, whiteColor, shadowGenerator);

        } else if (mname.includes("breakable")) {
            const vox = await createVoxelDestructible(scene, [m], {
                voxelSize: 0.25, fitTo: 6, shadowGenerator: shadowGenerator, fillDepth: 3
            });
            vox.addImpactor(ball);
            applyMeshVisuals(vox, 0.06, whiteColor, shadowGenerator);

        } else if (mname.includes("bouncer")) {
            const iom = mname.indexOf("bouncer");
            const restitution = mname.length > iom + 7 ? Number(mname.slice(iom + 7, iom + 8)) * 0.1 : 3;
            new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.CONVEX_HULL, { mass: 1, restitution, friction: 0 }, scene);
            applyMeshVisuals(m, 0.04, whiteColor, shadowGenerator);

        } else if (mname.includes("custom")) {
            const iom = mname.indexOf("custom");
            const mass = mname.length === 6 ? 1 : Number(mname.slice(iom + 6, iom + 7)) * 0.1;
            const restitution = mname.length > iom + 7 ? Number(mname.slice(iom + 7, iom + 8)) * 0.1 : 0;
            const friction = mname.length > iom + 8 ? Number(mname.slice(iom + 8, iom + 9)) * 0.1 : 0.5;
            new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.CONVEX_HULL, { mass, restitution, friction }, scene);
            applyMeshVisuals(m, 0.06, whiteColor, shadowGenerator);

        } else if (mname.includes("start")) {
            ball.physicsBody.disablePreStep = false;
            state.set('checkpoint', rvec(startloc));
            ball.position.copyFrom(startloc);
            m.dispose();
            if (putted === 'Classic') {
                labelPlane.position.copyFrom(ball.getAbsolutePosition()).addInPlaceFromFloats(0, 1.5, 0);
            }

        } else if (mname.includes("end")) {
            finishPoint = m;
            if (m.material) m.material.alpha = 0;
            m.isVisible = false;
            m.visibility = 0;

        } else if (mname.includes("course")) {
            const iom = mname.indexOf("course");
            m.isPickable = false;
            const restitution = mname.length > iom + 7 ? Number(mname.slice(iom + 7, iom + 8)) * 0.1 : 0;
            const friction = mname.length > iom + 8 ? Number(mname.slice(iom + 8, iom + 9)) * 0.1 : 400;
            const basephy = { restitution, friction };

            const childMeshes = m.getChildMeshes();
            if (childMeshes.length === 0) {
                new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.MESH, basephy, scene);
                BABYLON.Tags.AddTagsTo(m, 'courseCHILD');

                if (m.material?.name === '__GLTFLoader._default' || scene.getMaterialByName("__GLTFLoader._default")) {
                    shadowGenerator.forceBackFacesOnly = true;
                    m.receiveShadows = true;
                }

                const clonedc = m.clone('shadowcourse', null, false, false);
                clonedc.position.y = m.getAbsolutePosition().y + 0.5;
                clonedc.visibility = 0;
                shadowGenerator.addShadowCaster(clonedc);

                m.renderOutline = true;
                m.outlineWidth = 0.06;
                m.outlineColor = whiteColor;
            } else {
                const parentBody = new BABYLON.PhysicsBody(m, BABYLON.PhysicsMotionType.DYNAMIC, false, scene);
                const containerShape = new BABYLON.PhysicsShapeContainer(scene);

                childMeshes.forEach((childMesh) => {
                    if (childMesh.getTotalVertices() > 0) {
                        const childShape = new BABYLON.PhysicsShapeConvexHull(childMesh, scene);
                        containerShape.addChildFromParent(m, childShape, childMesh);
                        BABYLON.Tags.AddTagsTo(childMesh, 'courseCHILD');
                        applyMeshVisuals(childMesh, 0.06, whiteColor, shadowGenerator);
                    }
                });
                parentBody.shape = containerShape;
                parentBody.shape.material = basephy;
                parentBody.setMassProperties({ mass: 0 });
            }
            ball.physicsBody.disablePreStep = true;
            ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
            ball.physicsBody.setCollisionCallbackEnabled(true);
            ball.physicsBody.getCollisionObservable().add((collision) => {
                const colvalue = typeof collision.impulse === "number" ? collision.impulse : collision.impulse?.length() ?? 0;
                if (colvalue > 2 && collision.collidedAgainst.transformNode.name.toLowerCase().includes('course')) {
                    ball.outlineWidth = 0.09;
                    impactx.volume = Math.min(colvalue / 15, 1.0);
                    impactx.play();
                    setTimeout(() => { ball.outlineWidth = 0.05; }, 80);
                }
            });
        } else if (mname.includes("kicks")) {
            const knum = parseInt(mname.slice(5));
            state.set('kicks', knum);
            dom.infoBlock.innerHTML = '';
            const frag = document.createDocumentFragment();
            for (let opx = 0; opx < knum; opx++) {
                const dud = document.createElement('button');
                dud.className = 'buttons duds';
                frag.appendChild(dud);
            }
            dom.infoBlock.appendChild(frag);
            checkkicks();
            m.dispose();
        } else if (mname === "deco") {
            applyMeshVisuals(m, 0.04, whiteColor, shadowGenerator);
        } else if (mname.startsWith("background")) {
            let mybackground = String(mname.slice(10));
            if (!mybackground.startsWith('#')) mybackground = "#" + mybackground;
            scene.clearColor = BABYLON.Color3.FromHexString(mybackground);
            m.dispose();
        }
    }
    // Apply default GLTF material adjustments ONCE outside the loop
    const game_mat = scene.getMaterialByName("__GLTFLoader._default");
    if (game_mat) {
        game_mat.emissiveColor = new BABYLON.Color3(0.9, 0.45, 0.45);
        game_mat.metallic = 0.02;
        game_mat.roughness = 0.9;
        game_mat.alpha = 1;
    }
    if (failsafe === 1) {
        scene.physicsEnabled = true;
        failsafe = 0;
    }
    finishedsetup();
    // Helper to avoid repetitive mesh setup
    function applyMeshVisuals(mesh, outlineWidth, color, shadowGen) {
        shadowGen.addShadowCaster(mesh);
        mesh.receiveShadows = true;
        mesh.renderOutline = true;
        mesh.outlineWidth = outlineWidth;
        mesh.outlineColor = color;
    }
    // 6. UI Event Listeners
    ge('resetball').onclick = function () {
        const resetpos = state.get('checkpoint');
        ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
        ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());
        ball.position.set(resetpos.x, resetpos.y, resetpos.z);
        labelPlane.position.copyFrom(ball.getAbsolutePosition()).addInPlaceFromFloats(0, 1.5, 0);
        showToast('Ball reset', 1, 3000);
    };
    ge('fullscreen').onclick = function () {
        engine.switchFullscreen(true);
        showToast('fullscreen-ed', 1, 2000);
    };
    // 7. Putt Visuals Setup
    const pullmat = new BABYLON.StandardMaterial("null", scene);
    pullmat.alpha = 0;
    const inmat = new BABYLON.StandardMaterial("nullx", scene);
    inmat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.2);
    const blmat = new BABYLON.StandardMaterial("nullxy", scene);
    blmat.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.2);
    blmat.alpha = 0;
    const position_disk = BABYLON.MeshBuilder.CreateDisc('disc_putt', { tessellation: 6, radius: startbbx * 5 }, scene);
    position_disk.enableEdgesRendering();
    position_disk.edgesWidth = 2 / startbbx;
    position_disk.edgesColor = new BABYLON.Color4(1, 1, 1, 1);
    position_disk.isVisible = false;
    position_disk.material = shadowmat;
    position_disk.renderingGroupId = 1;
    const pulling_disk = BABYLON.MeshBuilder.CreateDisc('holder', { tessellation: 8, radius: 100 }, scene);
    pulling_disk.rotation.x = Math.PI / 2;
    pulling_disk.position.copyFrom(ball.position);
    pulling_disk.material = blmat;
    position_disk.parent = pulling_disk;
    const fillMat = new BABYLON.ShaderMaterial("fillMat", scene, "cupFill", {
        attributes: ["position", "uv"],
        uniforms: ["worldViewProjection", "fill", "time", "fillColor", "bgColor"],
        needAlphaBlending: true,
    });
    fillMat.setColor4("fillColor", new BABYLON.Color4(0.15, 0.65, 0.95, 0.9));
    fillMat.setColor4("bgColor", new BABYLON.Color4(0.15, 0.15, 0.18, 0.8));
    fillMat.setFloat("fill", 0.0);
    if (putted === 'Fill') position_disk.material = fillMat;
    if (putted === "Classic") {
        labelPlane.setEnabled(true);
        updateImpulse('0');
    }
    if (putted === "Shadow" && shadower) {
        shadower.parent = pulling_disk;
        shadower.material = pullmat;
    }
    const inpointer = BABYLON.MeshBuilder.CreateBox("inpointer", { size: 0.13 }, scene);
    inpointer.parent = pulling_disk;
    inpointer.isPickable = false;
    inpointer.material = inmat;
    inpointer.isVisible = false;
    const spect = BABYLON.MeshBuilder.CreateBox("boxx", { size: 0.1 }, scene);
    spect.material = pullmat;
    spect.isPickable = false;
    spect.position.copyFrom(ball.position);
    // Cache putt meshes in an array instead of calling gM("putt" + pn) every frame
    const puttMeshes = [];
    for (let x = 0; x < 5; x++) {
        const putt = BABYLON.MeshBuilder.CreateBox("putt" + x, { size: 0.09, flat: true, updatable: false }, scene);
        putt.material = matt;
        putt.isVisible = false;
        putt.isPickable = false;
        putt.parent = spect;
        putt.scaling.set(2.2, 1.7, 2.3);
        putt.renderOverlay = true;
        putt.overlayAlpha = 0.5;
        putt.renderingGroupId = 1;
        puttMeshes.push(putt);
    }
    let actt = false;
    ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
    ball.physicsBody.linearDamping = 15;
    ball.physicsBody.angularDamping = 15;
    audioEngine.volume = ls.getItem('sound') === "false" ? 0 : 1;
    ge('putt').onclick = changedputt;
    ge('puth').onclick = changedputt;
    function changedputt() {
        const newPutt = toggler(ls.getItem('puttz'), puttz);
        dom.xyzz3.innerHTML = newPutt;
        dom.xyzz2.innerHTML = newPutt;
        ls.setItem('puttz', newPutt);
        putted = newPutt;
        if (putted === 'Classic') {
            position_disk.isVisible = true;
            labelPlane.setEnabled(true);
        } else if (putted === 'Boxes') {
            labelPlane.setEnabled(false);
            position_disk.isVisible = false;
            puttMeshes.forEach(p => p.isVisible = true);
        } else if (putted === 'Fill') {
            labelPlane.setEnabled(false);
            position_disk.material = fillMat;
            position_disk.isVisible = true;
            puttMeshes.forEach(p => p.isVisible = false);
        }
    }
    // 8. Optimized Render Loop (Zero allocations, cached meshes, throttled DOM updates)
    const courseChildren = gT('courseCHILD'); // Cache tagged meshes once!
    const tmpAngVel = new BABYLON.Vector3();
    let frameCounter = 0;
    scene.onBeforeRenderObservable.add(() => {
        if (failsafe === 1) return;
        if (failsafe === 0 && !scene.physicsEnabled) scene.physicsEnabled = true;
        const bv = ball.physicsBody.getLinearVelocity();
        const avl = ball.physicsBody.getAngularVelocity();
        const t_v = bv.length(); // Much faster than Vector3.Distance(bv, Vector3.Zero())
        // Update UI text every 4 frames instead of every single frame to save DOM reflows
        if (++frameCounter % 4 === 0) {
            dom.bInfo.textContent = 'v = ' + t_v.toFixed(2) + 'm/s';
            dom.angVel.textContent = 'w = ' + avl.length().toFixed(2) + 'm/s';
        }
        const getkicks = parseInt(state.get('kicks'));
        const inEndZone = ball.intersectsPoint(endMesh.position, true);
        if (kicked !== 0 && getkicks === 0 && !inEndZone && t_v < 0.05 && xyz === 0) {
            xyz = 1; // Set immediately to prevent multiple setTimeout triggers!
            setTimeout(() => {
                const chp = state.get('checkpoint');
                const exp = genExplosion(new BABYLON.Vector3(chp.x, chp.y, chp.z));
                exp.scaling.scaleInPlace(3);
            }, 500);
            setTimeout(() => {
                dom.loseWinIn.textContent = "YOU LOSE";
                dom.loseWinIn.style.color = "var(--pink)";
                camera.useAutoRotationBehavior = true;
                if (engine.isFullscreen) engine.exitFullscreen();
                showToast('YOU LOST, BRO!', 2, 5000);
                dom.won.style.display = "flex";
                const endtime = ((Date.now() - parseInt(sessionStorage.getItem('start time'))) / 1000).toFixed(2);
                dom.winTime.textContent = 'Time : ' + endtime + 's';
                if (Parse.User.current()) {
                    const Levels = Parse.Object.extend("record");
                    new Levels().save({ creator: userusername, time: endtime, strikes: getkicks, stat: 'lost' })
                        .then(() => console.log('saved info'))
                        .catch(err => console.log(err));
                }
            }, 2000);
        } else if (inEndZone && xyz === 0) {
            xyz = 1;
            showToast('WINNNNNNNN!', 2, 5000);
            const endtime = ((Date.now() - parseInt(sessionStorage.getItem('start time'))) / 1000).toFixed(2);
            dom.loseWinIn.textContent = "YOU WIN";
            dom.loseWinIn.style.color = "var(--green)";
            dom.won.style.display = "flex";
            camera.useAutoRotationBehavior = true;
            dom.winTime.textContent = 'Time :- ' + endtime + ' seconds';
            if (Parse.User.current()) {
                const Levels = Parse.Object.extend("record");
                new Levels().save({ creator: userusername, time: endtime, strikes: getkicks, stat: 'won' })
                    .then(() => console.log('saved info'))
                    .catch(err => console.log(err));
            }
        } else {
            if (dom.won.style.display === 'flex') return;
            // Only check mesh intersections when ball is slow enough to stop
            if (ball.intersectsMesh(water, false) && kicked !== 0) {
                ball.isVisible = false;
                spsMesh.isVisible = false;
                if (camera.lockedTarget !== null) {
                    const hitposs = camera.lockedTarget.getAbsolutePosition().clone();
                    camera.lockedTarget = null;
                    camera.target = hitposs;
                    waterplop.volume = 0.5;
                    waterplop.play();
                    deconstruct();
                }
                if (!resetalready) {
                    resetalready = true;
                    const lastpos = state.get('checkpoint');
                    setTimeout(() => {
                        ball.physicsBody.setLinearVelocity(BABYLON.Vector3.Zero());
                        ball.physicsBody.setAngularVelocity(BABYLON.Vector3.Zero());
                        ball.position.set(lastpos.x, lastpos.y, lastpos.z);
                        ball.isVisible = true;
                        if (animswitch === 0) {
                            animswitch = 1;
                            setTimeout(() => {
                                BABYLON.Animation.CreateAndStartAnimation(
                                    'camerapan', camera, 'target', 60, 30, camera.target.clone(), ball.position,
                                    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, ease
                                ).onAnimationEnd = () => {
                                    camera.lockedTarget = ball;
                                    spsMesh.isVisible = true;
                                    animswitch = 0;
                                    resetalready = false;
                                };
                            }, 200);
                        }
                        showToast("Ball Revived", 2, 2000);
                    }, 100);
                }
            } else if (t_v < 0.05 && !actt && !stoppedx) {
                // Only run course collision check when ball is nearly stopped
                const hitAny = courseChildren.some((target) => ball.intersectsMesh(target, false));
                if (hitAny) {
                    genBoxTrail(0);
                    readytoplay.play();
                    scene.getPhysicsEngine().setSubTimeStep(1000 / 120);
                    stoppedx = true;
                    if (putted === "Classic") {
                        if (!pulling_disk.isEnabled() || !position_disk.isVisible) {
                            labelPlane.setEnabled(true);
                            labelPlane.position.copyFrom(ball.getAbsolutePosition()).addInPlaceFromFloats(0, 1.5, 0);
                            updateImpulse('0');
                            pulling_disk.setEnabled(true);
                            position_disk.isVisible = true;
                        }
                        inpointer.isVisible = true;
                        position_disk.scaling.setAll(1);
                        inmat.alpha = 1;
                    } else if (putted === "Boxes") {
                        if (!pulling_disk.isEnabled() || !pulser.isVisible) {
                            pulling_disk.setEnabled(true);
                            if (!dom.play.disabled) pulser.isVisible = true;
                        }
                        puttMeshes.forEach(p => p.isVisible = true);
                    } else if (putted === 'Fill') {
                        if (!pulling_disk.isEnabled() || !position_disk.isVisible) {
                            pulling_disk.setEnabled(true);
                            position_disk.isVisible = true;
                        }
                        fillMat.setFloat("fill", 0.0);
                    }
                }
            } else if (t_v > 0.07 && stoppedx) {
                genBoxTrail(1, ball.getAbsolutePosition());
                stoppedx = false;
                if (pulling_disk.isEnabled()) {
                    pulling_disk.setEnabled(false);
                    position_disk.isVisible = false;
                }
                inpointer.isVisible = false;
                if (putted === 'Boxes') puttMeshes.forEach(p => p.isVisible = false);
            }
            if (t_v < 5 && t_v > 0.1) {
                avl.scaleToRef(0.92, tmpAngVel);
                ball.physicsBody.setAngularVelocity(tmpAngVel);
            }
            if (t_v < 0.05 && putted === 'Classic' && !actt) {
                attm += scene.getEngine().getDeltaTime() * 0.001;
                labelPlane.position.y = ball.getAbsolutePosition().y + 1.5 + Math.sin(attm * 2) * 0.1;
            }
        }
        // Update helper positions without allocating new Vector3s
        pulling_disk.position.set(ball.position.x, ball.position.y - 0.1, ball.position.z);
        spect.position.copyFrom(ball.position);
        if (putted === "Shadow" && shadower) shadower.position.y = ball.position.y;
    });
    // 9. Optimized Pointer Controls (Single pick per event, zero setTimeout spam)
    const clampMin = new BABYLON.Vector3(-9, 0, -9);
    const clampMax = new BABYLON.Vector3(9, 0, 9);
    function handleDrag(pickResult) {
        if (!pickResult.hit || !pickResult.pickedPoint) return;
        const pickedPoint = pickResult.pickedPoint;
        const distance = BABYLON.Vector3.Distance(pickedPoint, pulling_disk.position);
        const diffX = pickedPoint.x - pulling_disk.position.x;
        const diffZ = pickedPoint.z - pulling_disk.position.z;
        const angx = Math.atan2(diffX, diffZ);
        pulling_disk.rotation.y = angx;
        spect.rotation.y = angx;
        if (pulser.isVisible) pulser.isVisible = false;
        if (distance <= 4) {
            if (putted === "Classic") {
                position_disk.isVisible = true;
                position_disk.rotation.z = Math.PI / 2;
                position_disk.scaling.setAll(distance * 0.95);
            } else if (putted === "Boxes") {
                if (!spect.isVisible) {
                    position_disk.isVisible = false;
                    spect.isVisible = true;
                }
                puttMeshes.forEach(p => p.isVisible = true);
            } else if (putted === 'Fill') {
                if (position_disk.isVisible || spect.isVisible) {
                    position_disk.isVisible = false;
                    spect.isVisible = false;
                }
                fillMat.setFloat("fill", distance / 4);
            } else if (shadower) {
                shadower.position.z = distance * 0.8;
                shadower.scaling.setAll(1 + distance * 0.5);
            }
            for (let pn = 0; pn < 5; pn++) {
                puttMeshes[pn].position.z = distance * (0.18 * (pn + 1));
            }
            tension(distance, puttMeshes[4].position.z);
        }
        inpointer.setAbsolutePosition(pickedPoint);
        const xtrr = inpointer.getAbsolutePosition();
        strr = ball.position.subtract(xtrr);
        strr.y = 0;
        BABYLON.Vector3.ClampToRef(strr, clampMin, clampMax, strr);
        inmat.alpha = 1;
    }
    scene.onPointerDown = function () {
        const pick = scene.pick(scene.pointerX, scene.pointerY);
        if (pick.hit && BABYLON.Vector3.Distance(pick.pickedPoint, ball.position) < 1) {
            actt = true;
            scene.activeCamera.detachControl(canvas);
        }
    };
    scene.onPointerMove = function () {
        if (!actt) return; // Exit immediately if not dragging!
        const pick = scene.pick(scene.pointerX, scene.pointerY);
        if (pick.hit && BABYLON.Vector3.Distance(pick.pickedPoint, pulling_disk.position) < 30) {
            handleDrag(pick);
        }
    };
    scene.onPointerUp = function () {
        if (!actt) return;
        actt = false;
        scene.activeCamera.attachControl(canvas, true);
        const impulseMag = strr ? strr.length() : 0;
        if (puttMeshes[4].position.z > 0.5 && impulseMag > 0.01) {
            state.set('checkpoint', rvec(ball.position));
            if (impulseMag > 3.5) scene.getPhysicsEngine().setSubTimeStep(1000 / 60);
            ball.physicsBody.applyImpulse(strr, ball.getAbsolutePosition());
            if (impulseMag < 2.5) {
                norhit.volume = Math.min(impulseMag / 4, 1);
                norhit.play();
            } else {
                hardhit.volume = Math.min(impulseMag / 4, 1);
                hardhit.play();
            }
            kicked++;
            state.set('kicks', state.get('kicks') - 1);
            if (dom.infoBlock.firstChild) dom.infoBlock.firstChild.remove();
            dom.kicked.textContent = 'played ' + kicked + ' times';
            checkkicks();
        } else {
            inmat.alpha = 0;
            if (putted === 'Boxes') pulser.isVisible = true;
        }
        inpointer.position.set(0, 0, 0);
        puttMeshes.forEach(p => {
            p.position.z = 0;
            p.isVisible = false;
        });
        if (putted === 'Classic') updateImpulse('0');
        if (putted === "Shadow" && shadower) shadower.isVisible = false;
    };
    // Properly set gravity on the physics engine
    if (scene.getPhysicsEngine()) {
        scene.getPhysicsEngine().setGravity(new BABYLON.Vector3(0, -9.8, 0));
    }
});