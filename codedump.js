/**THIS IS MY CODE DUMP OR CODE RECYCLING BIN */
//DO NOT CLOSE THIS WITHOUT SAVING IT!
var database = {levels:[]}

database.levels.push({fold:"bold"});

console.log(database.levels[0].fold);

var string = "custom67";
switch(true){
case string.length>7 : alert(Number(string.slice(7, 8))); break;
default: alert(100)
}

toasty.style.minWidth='80px';
toasty.style.lineHeight='50px';
toasty.style.height='50px';
toasty.style.display='block';
toasty.style.verticalAlign='middle';
toasty.style.transition='opacity 0.5s linear, font-size 0.1s linear';
toasty.style.textAlign='center';
toasty.style.position='fixed';
toasty.style.zIndex= '10000';
toasty.style.right='10px';
toasty.style.border='2px solid var(--black)';
toasty.style.fontSize='20px';
toasty.style.fontFamily='ddt';
toasty.style.paddingLeft= '20px';
toasty.style.paddingRight= '20px';
toasty.style.bottom='75px';
toasty.style.opacity='0%';
toasty.style.background='var(--white)';

				/*toasty.style = {
					width:'100px',
					height:'60px',
					display:'block',
					padding:'10px',
					verticalAlign:'middle',
					transition:'opacity 2s linear, transform 2s linear',
					textAlign:'center',
					position:'fixed',
					left:'calc(50% - 50px)',
					bottom:'0',
					opacity:'0%',
					boxShadow:'-2px 0 0px 0px #82bf6f',
					background:'#ffffff'
				}
				*/
				            /*
            let ballhit = new BABYLON.Sound("bounce", "assets/bounce.wav", scene, null, {
                spatialSound:true,
                autoplay:false
            });
            */


				<div style="display: inline-block; height: 50px; width: 100px; vertical-align:middle; font-size: 16px; line-height: 50px;">Metamask</div>
							
		/*	async function loaded(evt) {
				//IF USER IS LOGGED IN
				let fname = ge('replacer').innerHTML;
				let fileBinary = evt.target.result;
				console.log(fileBinary)
				
				if(Moralis.User.current()){
					const dFile = new Moralis.File(fname, fileBinary);
					var lll = showToast('Loading...', 3, 5000, function(){lll=showToast('Loading...', 3, 10000)});
					await dFile.saveIPFS().then(function(){
						lll.remove();
						cc=dFile.ipfs();
						reloader();
						
						// Save file reference to Moralis
						const fileInfo = new Moralis.Object('Files');
						fileInfo.set('name', fname.slice(0, fname.lastIndexOf(".")));
						fileInfo.set('owner_name', Moralis.User.current().get("username"));
						fileInfo.set('ethAddress', Moralis.User.current().get("ethAddress"));
						fileInfo.set('ipfs', dFile.ipfs());
						fileInfo.set('hash', dFile.hash());
						fileInfo.save();
						
						showToast('FileSaved', 1, 3000);
						console.log(dFile.ipfs());
					}, function(error){
						showToast("Not Saved", 2, 3000);
					});
				}
				else{
					
				}
			}
					.coursex:hover{
			
			
		}
				.courbot{
			
		}
			*/

			                    /* if(newGame == true){
                        const gamenft = filename;
                        //document.getElementsByTagName("body")[0].appendChild(nft_h);
                        ge("nftask").style.display="block";
                    }else{
                        const gamenft = "free";
                    }*/

					engine.dispose();
					setTimeout(function(){
						window.initFunction = async function() {
							var asyncEngineCreation = async function() {
								try {
									return createDefaultEngine();
								} catch(e) {
									console.log("the available createEngine function failed. Creating the default engine instead");
									return createDefaultEngine();
								}
							}
							
							window.engine = await asyncEngineCreation();
							if (!engine) throw 'engine should not be null.';
							window.scene = createScene();}
							initFunction().then(() => {sceneToRender = scene    
								engine.hideLoadingUI();    
								engine.runRenderLoop(function () {
									if (sceneToRender && sceneToRender.activeCamera) {
										sceneToRender.render();
									}
								});
							});
						}, 100);
						
						var courseloc;
						async function reup(){
							//courseloc = await Moralis.Cloud.run("overKill", {random_name: random_name, url:cc});
							/*
							var request = await new XMLHttpRequest();
							request.open('GET', cc, true);
							request.send(null);
							request.onreadystatechange = function (){
								if (request.readyState === 4 && request.status === 200) {
									var type = request.getResponseHeader('Content-Type');
									if (type.indexOf("text") !== 1) {
										let uiox = new Blob([request.responseText], {type:"model/gltf-binary"})
										const rrf = new Moralis.File(random_name, uiox);
										rrf.save().then(function(){courseloc=rrf.url()}, function(error){console.log(error); toasty("Error: Reload", 2, 5000, function(){reloader()})})
									}
								}
							}*/
						}
						reup();
						
						//console.log(courseloc);
			



						let lastpos = sessionStorage.getItem('checkpoint');
                        console.log(JSON.parse(lastpos));

                        if(ball.intersectsMesh(water, false)){
							console.log('touchhhhhhed');
                            //THE BALL WILL BE PUT IN THE PREVIOUS POSITION
                            setTimeout(
                                function(){
                                    let lasttt = JSON.parse(lastpos);
                                    //ball.physicsImpostor.setLinearVelocity(new BABYLON.Vector3.Zero())
                                    ball.position.x=lasttt.x;
                                    ball.position.y=lasttt.y;
                                    ball.position.z=lasttt.z;
                                    showToast("Ball Revived", 2, 2000);
                                }, 2000
                                )
                            }


							 if(Moralis.User.Current()){
                            const games = new Moralis.Object.extend('games');
                            const start = new Moralis.Query(games);
                            start.get(random_name).then(function(current_game){
                                const sT = current_game.createdAt;
                                const eT = current_game.updatedAt;
                                const tT = eT - sT;
                                current_game.set("totalTime", tT)
                            });
                            /*
                            start.equalTo("uniqueC", random_name);
                            const results = ();

                            results[0].Created_At();
                            */
                            
                             let finishTime = Moralis.set("finish", true)}
                        else{
                            const finishTime = (Date.now() - Number(ls.getItem("Time"))).toString() + ' mins';;
                            current_game.set("totalTime", finishTime);
                        }


						                       
                        const totalTT = aju.get("Created_At") - aju.get('finish');

                        
                        pauses.forEach(function(value, index, array){
                            //add each pause time.
                            pausetime+=pauses[index];
                        })
        

									unloadedcs = false;
				//check under the files table
				const users_courses = new Moralis.Query('Courses');
				const results = await query.find();
				for(let num = 0; num<results.length; num++){
					cere.innerHTML = '<div class="courside" ></div> <div class="mirrorer" onfocus="validategame();">'+
						'<img class="courseximg" src="'+results.img+'"/>'+
						'<div class="courseinfo">'+results.description+'</div></div>'+
						'<div class="oler"><button class="namecc">'+results.name+'</button><button class="favcc"></button></div>';
						cere.onclick = check(results.uniqueID);
						//append a coursex element for each files... in both the user minitab and the community minitab
						ge("usergames").appendChild(cere);
					}
					//Now we query public courses for community tab
					const public_courses = new Moralis.Query('pCourses');
					const p_results = await public_courses.find();
					for(let pc = 0; pc<p_results.length; pc++){
						cere.innerHTML = '<div class="courside"></div> <div class="mirrorer" onfocus="validategame();">'+
							'<img class="courseximg" src="'+p_results.img+'"/>'+
							'<div class="courseinfo">'+p_results.description+'</div></div>'+
							'<div class="oler"><button class="namecc">'+p_results.name+'</button><button class="favcc"></button></div>';
							cere.onclick = check(p_results.uniqueID);
							ge("communitygames").appendChild(cere);
						}

						                                
                                //file info in JSON for NFT marketplace.
                                const jsoninfo = {name:random_name, ipfsurl:cc, date_created:new Date.now(), owner:Parse.User.current().get("ethAddress")};
                                
                                //Save To localStorage
                                const nftinfo = new Parse.File(random_name, {JSON:jsoninfo});
                                nftinfo.saveIPFS().then(function(){});



/*

												<div class="coursex">
					<div class="courside"></div>
					<div class="mirrorer" onfocus="validategame();">
						<img class="courseximg" src="svgs/igo.png"/>
						<div class="courseinfo"></div>
					</div>
					<div class="oler"><button class="namecc">Ace 55</button><button class="favcc"></button></div>
				</div>
				
				<div class="coursex" >
					<div class="courside" ></div>
					<div class="mirrorer" onfocus="validategame();">
					<img class="courseximg" src="svgs/igo.png"/>
					<div class="courseinfo"></div>
					</div>
					<div class="oler"><button class="namecc"></button><button class="favcc"></button></div>
					<div></div>
				</div>

				*/


				for(var v=start; v<end; v++){
			const query = new Parse.Query('Courses');
			query.get("course"+v).then((specs) => {
				// The object was retrieved successfully.
				const name = specs.get("name");
				const owner_name = specs.get("owner_name");
				const thumbmail = specs.get("thumbmail");
				
				let courses = document.createElement("div");
				courses.innerHTML = "<div class=''></div>";
				
				ge("coursex").appendChild(courses);
			}, (error) => {
				// The object was not retrieved successfully.
				// error is a Parse.Error with an error code and message.
			});
		}


		// Access the underlying Ammo.js rigid body
const ammoBody = ballImpostor.physicsBody;

// Start CCD if the ball moves more than 10% of its radius in one frame
ammoBody.setCcdMotionThreshold(ballRadius * 0.1);

// Use a swept sphere slightly smaller than the visual ball
ammoBody.setCcdSweptSphereRadius(ballRadius * 0.8);






// Run physics at 240Hz (1/240) instead of the default 60Hz (1/60)
ammoPlugin.setTimeStep(1 / 240); 
// Or allow up to 10 substeps per frame
ammoPlugin.setMaxSteps(10); 

scene.enablePhysics(new BABYLON.Vector3(0, -9.81, 0), ammoPlugin);



/*
    if(parseInt(sessionStorage.getItem('kicks')<2)){//1left
        intid = setInterval(() => {
        //blinker
        if(blinkk == 1){
            blinkk = 0;
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds red'
            })
        }
        else{
            blinkk = 1;
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds'
            })

        }
    }, 300)}
    else if(parseInt(sessionStorage.getItem('kicks')<3)){//2left
        intid = setInterval(() => {
        //blinker
        if(blinkk == 1){
            blinkk = 0;
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds yellow'
            })
        }
        else{
            blinkk = 1;
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds'
            })
        }
    }, 1000)
    }
    else{
        intid = setInterval(() => {
        //blinker
        if(blinkk == 1){
            blinkk = 0;
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds green'
            })
        }
        else{
            blinkk = 1;
            let cho = ge('infoblock');
            Array.from(cho.children).forEach((e) => {
                e.className = 'buttons duds green'
            })
        }
        console.log(blinkk)
    }, 1500) 
    }*/



	    /*
    const light = new BABYLON.HemisphericLight("Lightx", new BABYLON.Vector3(1, 1, 0), scene);
    light.specularPower=0.3;
    light.intensity=0.9;
    light.specular=new BABYLON.Color3(0.3,0.3,0.2);
    light.diffuse=new BABYLON.Color3(1,1,1);
    */

    /*
    const light2 = new BABYLON.DirectionalLight("Lightx1", new BABYLON.Vector3(0, 1, 0), scene);
    //light2.specularPower=0.1;
    light2.intensity=0.8;
    light2.specular=new BABYLON.Color3(0.5,0.5,0.5);
    light2.diffuse=new BABYLON.Color3(1,1,1);
    light2.position = new BABYLON.Vector3(0, -1, 0);
    
    const light3 = new BABYLON.DirectionalLight("Lightx2", new BABYLON.Vector3(0, 0, 1), scene);
    //light3.specularPower=0.1;
    light3.intensity=0.9562;
    light3.specular=new BABYLON.Color3(0.5,0.5,0.5);
    light3.diffuse=new BABYLON.Color3(1,1,1);
    light3.position = new BABYLON.Vector3(0, 0, -1);
    
    const light4 = new BABYLON.DirectionalLight("Lightx3", new BABYLON.Vector3(0, 0, -1), scene);
    //light4.specularPower=0.1;
    light4.intensity=0.9562;
    light4.specular=new BABYLON.Color3(0.5,0.5,0.5);
    light4.diffuse=new BABYLON.Color3(1,1,1);
    light4.position = new BABYLON.Vector3(0, 0, 1);
    
    const light5 = new BABYLON.DirectionalLight("Lightx4", new BABYLON.Vector3(1, 0, 0), scene);
    //light5.specularPower=0.1;
    light5.intensity=0.9562;
    light5.specular=new BABYLON.Color3(0.5,0.5,0.5);
    light5.diffuse=new BABYLON.Color3(1,1,1);
    light5.position = new BABYLON.Vector3(-1, 0, 0);
    
    const light6 = new BABYLON.DirectionalLight("Lightx5", new BABYLON.Vector3(-1, 0, 0), scene);
    //light6.specularPower=0.1;
    light6.intensity=0.9562;
    light6.specular=new BABYLON.Color3(0.5,0.5,0.5);
    light6.diffuse=new BABYLON.Color3(1,1,1);
    light6.position = new BABYLON.Vector3(1, 0, 0);
    */

	    function tpl() {
        var light = new BABYLON.DirectionalLight("keyL", new BABYLON.Vector3(1, 0, 0), scene)
    }


	
  // If no user is stored locally, redirect to login (if on a protected page)
  if (!currentUser) {
	console.log('user logged out, stop code here')

    return;
  }


  scene.meshes.slice().forEach((mesh) => {
    //if(mesh.name != 'ball' || mesh.name != 'pulling disk' || mesh.name == 'water' ||mesh.name) mesh.dispose();
    if(mesh.name.indexOf('course')>-1 || mesh.name.indexOf('end')>-1){
        //will add more mesh type instances to this later
        mesh.dispose();
    }
    
})


    //if the rounded up number is EQUAL to 1, GIVE EM THE COLOR
    if(runx == 1 ){
    
    }
    //else assign the lesser color
    else{

    }



    
function altyy(runx) {
    //alternate shameless method... FORGIVE ME
    //COLORED IN BUNDLES IF NEED BE
    for (let nmx; nmx < 5; nmx++) {
        let echx = gM('putt' + nmx);
        let echb = echx.material;
    }
    switch (runx) {
        case runx > 3.6: {
            //MAX PULL ----- ALL GREEN
            for (let nmx; nmx < 5; nmx++) {
                let echx = gM('putt' + nmx);
                let echb = echx.material;
                echb.color = givenColor.color1;
            }
        }
            break;
        case runx > 3: {
            //4 GREEN ONE YELLOW
            for (let nmx; nmx < 5; nmx++) {
                let echx = gM('putt' + nmx);
                let echb = echx.material;
                echb.color = givenColor.color1;
            }
            gM('putt0').material.color = givenColor.color2;
        }
            break;
        case runx > 2: {
            //1 GREEN 4 YELLOW
            echb.color = givenColor.color3
            for (let nmx; nmx < 4; nmx++) {
                let echx = gM('putt' + nmx);
                let echb = echx.material;
                echb.color = givenColor.color1;
            }
            gM('putt4').material.color = givenColor.color2;
        }
            break;
        case runx > 1:
            //ALL YELLOW
            for (let nmx; nmx < 5; nmx++) {
                let echx = gM('putt' + nmx);
                let echb = echx.material;
                echb.color = givenColor.color2;
            }
            break;
        case runx > 0.5:
            //4 REDS 1 YELLOW
            for (let nmx; nmx < 4; nmx++) {
                let echx = gM('putt' + nmx);
                let echb = echx.material;
                echb.color = givenColor.color3;
            }
            break;

        default: {
            //LOWEST ---- ALL RED
            for (let nmx; nmx < 5; nmx++) {
                let echx = gM('putt' + nmx);
                let echb = echx.material;
                echb.color = givenColor.color3;
            }

        }
            break;
    }

}



    const thresholdz = { 'nm1': [0, 2], 'nm2': {}, 'nm3': {}, 'nm4': {}, 'nm5': {} }

    const randco = {
        randx(x) {
            return 'logger' + x
        },
        randy(y) {
            console.log('logger');
            return 'logged' + y
        }
    }
    randco.randx();



            function tension(val, lastbox) {
            //4 is the limit... the value is a float
            //0-4 both the boxes and the distance
            //let me write it mathematically and plainly first... this is still hard to understand
            const runx = (val.toFixed());//rounds up the value. val can only be 0<4 float, results in int

            for (let nmx=0; nmx < 5; nmx++) {
                const pow = 5 - nmx;//the furher the putt, the lower the value
                const prima = val * (0.18 * (nmx + 1));

                //for each putt box. if nmx = 0; 0x4
                let echx = gM('putt' + (nmx).toString());
                let echb = echx.material;
                let zpos = echx.position.z;
                const diff = pow * zpos;
                const lbx = lastbox / zpos;//divide will make the number smaller the farther its pulled... i think

                //it will be runx x distance so it will apply to those below when pulled completely
                //threshhold for all of them is different as well
                //SEEMS I WILL SCRAP THIS FOR A MORE DETERMINED NO-MATHS APPROACH. Would just get Z of the boxes and process appropriately
                //const scaled = scaleAndClamp(zpos);
                const scd = scaleCeilingDecimal(zpos, val); //moves closer to the val hehe
                switch (scd) {
                    case scd >= 2.9: {
                        //green
                        console.log('green');
                        echb.diffuseColor = givenColor.color1
                    }
                        break;
                    case scd >= 1 & scd < 2.9: {
                        //yellow
                        console.log('yellow');
                        echb.diffuseColor = givenColor.color2
                    }
                        break;
                    case scd < 1: {
                        //red
                        console.log('red');
                        echb.diffuseColor = givenColor.color3
                    }
                        break;

                    default: {
                        echb.diffuseColor = new BABYLON.Color3(1,1,1)
                    }
                        break;
                }


            }


        }


        
                //console.log(strr); xtrr.multiply(new BABYLON.Vector3(0.9,0,0.9)).negate()
                //new BABYLON.Vector3(0,0,0).normalize();
                //strr = new BABYLON.Vector3.Clamp(pickResult.pickedPoint.divide(new BABYLON.Vector3(10,1,10)), new BABYLON.Vector3(-2, 0, -3), new BABYLON.Vector3(2,0,3)).negate();


                 bbx = scene.getNodeByName("course").getBoundingInfo().boundingBox.maximumWorld.x;
                bby = scene.getNodeByName("course").getBoundingInfo().boundingBox.maximumWorld.y;
                bbz = scene.getNodeByName("course").getBoundingInfo().boundingBox.maximumWorld.z;


                                /*

                ball.physicsBody.registerOnPhysicsCollide(gM('water').aggregrate.body, function(main, collided) {
                    //THE BALL WILL BE PUT IN THE PREVIOUS POSITION
                    resetBall();
                    ball.physicsBody.unregisterOnPhysicsCollide(gM('water').aggregrate.body, function(){});
                });
            	
*/

                    position_disk = BABYLON.MeshBuilder.CreateDisc('disc_putt', { tessellation: 8, radius: distance * 0.95, arc: distance / 2, sideOrientation: 2 }, scene);
                    position_disk.parent = pulling_disk;

                    
                    position_disk.material = shadowmat;
                    position_disk.enableEdgesRendering();
                    position_disk.edgesWidth = 2 / startbbx;
                    position_disk.isPickable = false;
                    position_disk.edgesColor = new BABYLON.Color4(1, 1, 1, 1);


                    
                position_disk.isVisible = true;
                position_disk.dispose();
                position_disk = BABYLON.MeshBuilder.CreateDisc('disc_putt', { tessellation: 8, radius: startbbx * 5, sideOrientation: 2 }, scene);
                position_disk.parent = pulling_disk;
                position_disk.material = shadowmat;
                position_disk.enableEdgesRendering();
                position_disk.edgesWidth = 2 / startbbx;
                position_disk.isPickable = false;
                position_disk.edgesColor = new BABYLON.Color4(1, 1, 1, 1);
                position_disk.rotation.z = Math.PI / 2;


                position_disk.isVisible == false || pulling_disk.isVisible == false



                
                    position_disk.dispose();
                    position_disk = BABYLON.MeshBuilder.CreateDisc('disc_putt', { tessellation: 8, radius: startbbx * 5, sideOrientation: 2 }, scene);
                    position_disk.parent = pulling_disk;
                    position_disk.material = shadowmat;
                    position_disk.enableEdgesRendering();
                    position_disk.edgesWidth = 2 / startbbx;
                    position_disk.isPickable = false;
                    position_disk.edgesColor = new BABYLON.Color4(1, 1, 1, 1);
                    position_disk.rotation.z = Math.PI / 2;






























                    // 1. Create a standard full disc once
const disc = BABYLON.MeshBuilder.CreateDisc("radialFill", { radius: 1, tessellation: 64 }, scene);

// 2. Define a simple radial fill ShaderMaterial
BABYLON.Effect.ShadersStore["radialFillVertexShader"] = `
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

BABYLON.Effect.ShadersStore["radialFillFragmentShader"] = `
  precision highp float;
  varying vec2 vUV;
  uniform float fill; // 0.0 to 1.0
  uniform vec3 color;
  void main(void) {
    // Center UVs from [0, 1] to [-1, 1]
    vec2 centered = vUV * 2.0 - 1.0;
    // Angle normalized to [0.0, 1.0] starting from the right (+X)
    float angle = fract(atan(centered.y, centered.x) / 6.2831853);
    if (angle > fill) {
      discard;
    }
    gl_FragColor = vec4(color, 1.0);
  }
`;

const fillMat = new BABYLON.ShaderMaterial("fillMat", scene, "radialFill", {
  attributes: ["position", "uv"],
  uniforms: ["worldViewProjection", "fill", "color"],
});

fillMat.setColor3("color", new BABYLON.Color3(0.2, 0.8, 0.4));
fillMat.setFloat("fill", 0.0);
disc.material = fillMat;

// 3. Animate the uniform smoothly in the render loop
let progress = 0;
scene.onBeforeRenderObservable.add(() => {
  progress = (progress + 0.005) % 1.0;
  fillMat.setFloat("fill", progress);
});



















                //scene.getMeshByUniqueId(unq1);
                //(gT('holders')).some((target) => ball.intersectsMesh(target, true));


                        let intr = setInterval(() => {
            if (cdde) cdde.position.y += 0.1
        }, 20);



        
        setTimeout(function () {
            //clearInterval(intr);
            cdde.dispose()
        }, 400)




        BABYLON.CreateSoundAsync('', '', {loop:false})







            const sounds = {
        jump: await BABYLON.CreateSoundAsync("jump", "sounds/jump.wav"),
        click: await BABYLON.CreateSoundAsync("click", "sounds/click.wav"),
        win: await BABYLON.CreateSoundAsync("win", "sounds/win.wav")
    };

    // Helper function to unlock audio on first interaction and play sound
    async function playSfx(name) {
        await audioEngine.unlockAsync();
        if (sounds[name]) {
            sounds[name].play();
        }
    }


    
                                    let ioxd = BABYLON.Vector3.Distance(ball.physicsBody.getLinearVelocity(), BABYLON.Vector3.Zero());

                                    if (ioxd > 5) {
                                        //ballhit.setVolume(1*baseVOL);
                                        //ballhit.play();
                                    }






                                            let pauses = [];
        let pausetime;

        {
            if (stoppedx == 1 && Parse.User.current()) {

                const games = Parse.Object.extend('games');
                //start the time immediately
                const current_game = new games();

                current_game.set("uniqueC", random_name);
                current_game.set("won", false);
                current_game.set("pauses", pauses);
                current_game.save()
            }
            else if (stoppedx && !Parse.User.current()) {
                ls.setItem("Time", Date.now());
            }
        }


        for (let y = 0; y < pauses.length; y++) {
            pausetime += pauses[y];
        }




                        if (scd) {
                    if (scd >= 2.85) {
                        //green
                        echb.diffuseColor = givenColor.color1;
                        stretched.volume = 0.9
                        stretched.play()
                        return
                    }
                    else if (scd >= 0.93 && scd < 2.85) {
                        //yellow
                        echb.diffuseColor = givenColor.color2;
                        //stretched.volume = 0.6
                        //stretched.play()
                        return
                    }
                    else if (scd < 0.93) {
                        //red
                        echb.diffuseColor = givenColor.color3;
                        //stretched.volume = 0.2;
                        //stretched.play()
                        return;
                    }
                    else {
                        echb.diffuseColor = new BABYLON.Color3(1, 1, 1)
                    }
                }










        // 1. Initialize matrices and random velocities
        for (let i = 0; i < count; i++) {
            const pos = new BABYLON.Vector3(
                (Math.random() - 0.5) * 30,
                (Math.random() - 0.5) * 30,
                (Math.random() - 0.5) * 30
            );
            positions.push(pos);

            velocities.push(new BABYLON.Vector3(
                (Math.random() - 0.5) * 0.05,
                (Math.random() - 0.5) * 0.05,
                (Math.random() - 0.5) * 0.05
            ));

            const matrix = BABYLON.Matrix.Translation(pos.x, pos.y, pos.z);
            matrix.copyToArray(matricesData, i * 16);
        }

        box.thinInstanceSetBuffer("matrix", matricesData, 16, false);

        // 2. Update matrices on each frame
        scene.registerBeforeRender(() => {
            for (let i = 0; i < count; i++) {
                positions[i].addInPlace(velocities[i]);

                // Update only the translation part (indices 12, 13, 14) of the 4x4 matrix for speed
                matricesData[i * 16 + 12] = positions[i].x;
                matricesData[i * 16 + 13] = positions[i].y;
                matricesData[i * 16 + 14] = positions[i].z;
            }
            box.thinInstanceBufferUpdated("matrix");

        })





console.log(getBoxStates(1.5)); // [0, 0, 0, 0, 1] -> Only farthest box hits State 1
console.log(getBoxStates(3.0)); // [0, 0, 0, 1, 2] -> Farthest hits State 2, next is State 1
console.log(getBoxStates(4.0)); // [0, 0, 1, 1, 2] -> Staggered wave across the row






















        const incl = BABYLON.MeshBuilder.CreateBox('cloudHolder', { width: 500, depth: 500, height: 10 }, scene);
        incl.isVisible = false;

        const box = BABYLON.MeshBuilder.CreateBox("cloudy", { width: 4, height: 3, depth: 7 }, scene);
        box.setPivotMatrix(BABYLON.Matrix.Translation(0, 0.5, 0), false);

        box.parent = incl;

        const mat = new BABYLON.StandardMaterial("maty", scene);
        mat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.95);
        mat.specularColor = new BABYLON.Color3(0, 0, 0);
        mat.specularPower = 0.2;
        box.material = mat;

        const numPatches = 16;
        const boxesPerPatch = 6;
        const fieldSize = 500;
        const patchRadius = 4.0;

        const matrices = [];

        // 3. Generate Patches
        for (let p = 0; p < numPatches; p++) {
            const patchX = (Math.random() - 0.5) * fieldSize;
            const patchZ = (Math.random() - 0.5) * fieldSize;
            //create an animation for the patches themselves


            for (let b = 0; b < boxesPerPatch; b++) {
                const angle = Math.random() * Math.PI * 2;
                const dist = Math.random() * patchRadius;

                const x = patchX + Math.cos(angle) * dist;
                const z = patchZ + Math.sin(angle) * dist;
                const width = 1 + Math.random() * 0.8;

                const matrix = BABYLON.Matrix.Compose(
                    new BABYLON.Vector3(6, 2, width),
                    BABYLON.Quaternion.Identity(),
                    new BABYLON.Vector3(x, 0, z)
                );

                matrices.push(matrix);
            }
        }

        box.thinInstanceAdd(matrices);
        shadowGenerator.addShadowCaster(box);

        incl.position = new BABYLON.Vector3(-130, 70, -80);
        //the cloud will be animated and move. parent mesh should move itself

        setInterval(
            () => {
                incl.rotation.z += 0.01;
            }
        )




                        //it will be runx x distance so it will apply to those below when pulled completely
                //threshhold for all of them is different as well
                //SEEMS I WILL SCRAP THIS FOR A MORE DETERMINED NO-MATHS APPROACH. Would just get Z of the boxes and process appropriately
                //const scaled = scaleAndClamp(zpos);
                //const scd = scaleCeilingDecimal(zpos, val); //moves closer to the val hehe


                //lets revamp this whole code again, using array this time


                    if (scd === 1) {
                        //yellow
                        echb.diffuseColor = givenColor.color2;
                        //stretched.volume = 0.6
                        //stretched.play()
                        return
                    }
                    else if (scd === 0) {
                        //red
                        echb.diffuseColor = givenColor.color3;
                        //stretched.volume = 0.2;
                        //stretched.play()
                        return;
                    }
                    else {
                        echb.diffuseColor = new BABYLON.Color3(1, 1, 1)
                    }




                    
        function call4thaputt(action) {
            //check for selected puth type and assign the appropriate playing stuffs
            switch (ls.getItem('puttz')) {
                case "Classic": {
                    for (var x = 0; x < 5; x++) {
                        var putt = BABYLON.MeshBuilder.CreateBox("putt" + x.toString(), { size: 0.07, flat: true, updatable: false }, scene);
                        putt.material = matt;
                        putt.isVisible = false;
                        putt.isPickable = false;
                        putt.parent = spect;
                        putt.scaling.x = 1.7;
                        putt.scaling.z = 1.7;
                        putt.scaling.y = 0.9;
                    }
                };
                case "Boxes": {
                    for (var x = 0; x < 5; x++) {
                        var putt = BABYLON.MeshBuilder.CreateBox("putt" + x.toString(), { size: 0.07, flat: true, updatable: false }, scene);
                        putt.material = matt;
                        putt.isVisible = false;
                        putt.isPickable = false;
                        putt.parent = spect;
                        putt.scaling.x = 1.7;
                        putt.scaling.z = 1.7;
                        putt.scaling.y = 0.9;
                    }
                };
                case "Simple": {
                    //THIS WILL HAVE MORE COLOR VARIANTS THAN OTHERS. green-yellow-orange--redish orange-red

                };
                    break;
            }
        }




        
            //store the image under 'pictures taken', which can be used for showcase or flaunting
            /*const simg = new Parse.File('screenshots', png);
            simg.save().then(function(){
                const screenshots = Parse.Object.extend("screenshots");
                screenshots.set("screenshot", simg.url());
                screenshots.save();
                let showimg = showToast(`<img width='200px' src='${simg.url()}'/>`, 1, 3000)
            })
            */
            // console.log(png)







                    //when the mouse is off page/document
        /*document.addEventListener('onmouseout', function () {
            console.log('mouse out of document, pause the game');
            ge('pauseb').click()
        })*/