async function createVoxelDestructible(scene, source, options) {
    const o = Object.assign({
        voxelSize: 0.22,       // voxel edge length
        fitTo: null,           // number => rescale the source so its largest side equals this, centre it on x/z, rest it on y = 0
        // null   => keep the source exactly where it is in world space
        solid: true,           // fill the inside
        fillDepth: Infinity,   // fill only this many layers below the surface (2-3 = much cheaper, hollow core)
        flipV: false,          // flip texture V when sampling colours
        voxelMass: 0.1,
        collider: 0.9,         // collider size relative to the visual box (<1 leaves a gap so resting contacts don't fight)
        friction: 0.8,
        restitution: 0,
        sampleSpacing: 0.6,    // surface sampling step in voxels (must stay < 0.7 to keep the shell closed)
        restLinear: 0.35,      // speeds under which a loose voxel counts as resting (scaled up automatically under load)
        restAngular: 1.0,
        wakeSpeed: 2.5,        // loose voxels faster than this wake resting voxels they touch
        checksPerFrame: 60,    // loose voxels inspected per frame for resting (raised automatically under load)
        shadowGenerator: null, // optional BABYLON.ShadowGenerator: voxels are added as a caster
        disposeSource: true,   // dispose the source meshes once they are baked
    }, options || {});
    const V = o.voxelSize;
    if (!scene.getPhysicsEngine()) throw new Error("Call scene.enablePhysics(...) with a HavokPlugin before createVoxelDestructible()");

    // ---------- collect + bake the source ----------
    const sources = (Array.isArray(source) ? source : [source]);
    const meshes = [];
    for (const n of sources) {
        if (n.getTotalVertices && n.getTotalVertices() > 0 && !meshes.includes(n)) meshes.push(n);
        for (const c of n.getChildMeshes(false)) if (c.getTotalVertices() > 0 && !meshes.includes(c)) meshes.push(c);
    }
    if (!meshes.length) throw new Error("createVoxelDestructible: source contains no geometry");
    await new Promise(res => scene.executeWhenReady(res)); // materials / textures loaded

    async function readTexture(t, cache) {
        if (!t) return null;
        if (cache.has(t)) return cache.get(t);
        let out = null;
        try {
            if (!t.isReady()) await Promise.race([new Promise(res => t.onLoadObservable.addOnce(res)), new Promise(res => setTimeout(res, 8000))]);
            const px = await t.readPixels(), sz = t.getSize();
            if (px && px.length === sz.width * sz.height * 4) out = { d: px, w: sz.width, h: sz.height };
        } catch (e) { console.warn("Could not read texture, using material colour only", e); }
        cache.set(t, out);
        return out;
    }

    const S = await (async function bake() {
        const data = []; let nv = 0, ni = 0;
        for (const m of meshes) {
            const pos = m.getVerticesData("position"), idx = m.getIndices();
            if (pos && idx) { data.push({ m, pos, idx }); nv += pos.length / 3; ni += idx.length; }
        }
        const P = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), VC = new Float32Array(nv * 3).fill(1);
        const I = new Uint32Array(ni), triMesh = new Uint32Array(ni / 3), infos = [], cache = new Map();
        let vo = 0, io = 0, to = 0; const v = new BABYLON.Vector3();
        for (const { m, pos, idx } of data) {
            m.computeWorldMatrix(true);
            const w = m.getWorldMatrix(), cnt = pos.length / 3;
            let mat = m.material; if (mat && mat.subMaterials && mat.subMaterials.length) mat = mat.subMaterials[0];
            const info = { tex: null, f: [1, 1, 1] };
            if (mat) {
                info.tex = await readTexture(mat.albedoTexture || mat.diffuseTexture || mat.baseTexture, cache);
                if (mat.albedoColor) { const c = mat.albedoColor.toGammaSpace(); info.f = [c.r, c.g, c.b]; }
                else if (mat.diffuseColor) info.f = [mat.diffuseColor.r, mat.diffuseColor.g, mat.diffuseColor.b];
            }
            const uv = m.getVerticesData("uv"), vc = m.getVerticesData("color"), vcs = vc ? vc.length / cnt : 0;
            for (let i = 0; i < cnt; i++) {
                BABYLON.Vector3.TransformCoordinatesFromFloatsToRef(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], w, v);
                P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
                if (uv) { UV[(vo + i) * 2] = uv[i * 2]; UV[(vo + i) * 2 + 1] = uv[i * 2 + 1]; }
                if (vc) { VC[(vo + i) * 3] = vc[i * vcs]; VC[(vo + i) * 3 + 1] = vc[i * vcs + 1]; VC[(vo + i) * 3 + 2] = vc[i * vcs + 2]; }
            }
            for (let k = 0; k < idx.length; k++) I[io + k] = idx[k] + vo;
            for (let t = 0; t < idx.length; t += 3) triMesh[to++] = infos.length;
            infos.push(info); vo += cnt; io += idx.length;
        }
        const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < mn[a]) mn[a] = P[i]; if (P[i] > mx[a]) mx[a] = P[i]; }
        if (o.fitTo) {
            const s = o.fitTo / Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
            const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
            for (let i = 0; i < P.length; i += 3) { P[i] = (P[i] - cx) * s; P[i + 1] = (P[i + 1] - mn[1]) * s; P[i + 2] = (P[i + 2] - cz) * s; }
            for (let a = 0; a < 3; a++) { const c = a === 1 ? mn[1] : (mn[a] + mx[a]) / 2; mn[a] = (mn[a] - c) * s; mx[a] = (mx[a] - c) * s; }
        }
        return { P, I, UV, VC, triMesh, infos, mn, mx };
    })();

    if (o.disposeSource) {
        for (const n of sources) if (!n.isDisposed()) n.dispose(false, true);
        for (const m of meshes) if (!m.isDisposed()) m.dispose(false, true);
    }

    // ---------- state ----------
    const vmat = new BABYLON.StandardMaterial("voxelMat", scene);
    vmat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);
    let voxMesh = null, body = null, mats = null, disposed = false;
    let X, Y, Z, C, cells, state, calm, settledKey, N = 0, released = 0;
    let grid, gx0, gy0, gz0, nx, ny, nz;           // dense grid of INTACT voxels (value = voxel index + 1)
    const loose = []; let cursor = 0;
    const sHash = new Map();                        // resting (static) voxels: spatial hash so they can be woken
    const impactors = new Set();
    const vA = new BABYLON.Vector3(), vB = new BABYLON.Vector3(), ZERO = BABYLON.Vector3.Zero();

    // ---------- voxelisation ----------
    function colorAt(t, u, w) {
        const { I, UV, VC, triMesh, infos } = S;
        const ia = I[t], ib = I[t + 1], ic = I[t + 2], info = infos[triMesh[t / 3]], a = 1 - u - w;
        let r = info.f[0], g = info.f[1], b = info.f[2];
        if (info.tex) {
            let tu = UV[ia * 2] * a + UV[ib * 2] * u + UV[ic * 2] * w, tv = UV[ia * 2 + 1] * a + UV[ib * 2 + 1] * u + UV[ic * 2 + 1] * w;
            tu -= Math.floor(tu); tv -= Math.floor(tv); if (o.flipV) tv = 1 - tv;
            const col = Math.min(info.tex.w - 1, (tu * info.tex.w) | 0), row = Math.min(info.tex.h - 1, (tv * info.tex.h) | 0), k = (row * info.tex.w + col) * 4;
            r *= info.tex.d[k] / 255; g *= info.tex.d[k + 1] / 255; b *= info.tex.d[k + 2] / 255;
        }
        r *= VC[ia * 3] * a + VC[ib * 3] * u + VC[ic * 3] * w;
        g *= VC[ia * 3 + 1] * a + VC[ib * 3 + 1] * u + VC[ic * 3 + 1] * w;
        b *= VC[ia * 3 + 2] * a + VC[ib * 3 + 2] * u + VC[ic * 3 + 2] * w;
        C.push(r, g, b);
    }
    function voxelize() {
        const { P, I } = S;
        gx0 = Math.floor(S.mn[0] / V) - 1; gy0 = Math.floor(S.mn[1] / V) - 1; gz0 = Math.floor(S.mn[2] / V) - 1;
        nx = Math.floor(S.mx[0] / V) + 2 - gx0; ny = Math.floor(S.mx[1] / V) + 2 - gy0; nz = Math.floor(S.mx[2] / V) + 2 - gz0;
        grid = new Int32Array(nx * ny * nz);
        X = []; Y = []; Z = []; C = []; cells = [];
        const step = V * o.sampleSpacing;
        for (let t = 0; t < I.length; t += 3) {
            const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
            const abx = P[b] - P[a], aby = P[b + 1] - P[a + 1], abz = P[b + 2] - P[a + 2];
            const acx = P[c] - P[a], acy = P[c + 1] - P[a + 1], acz = P[c + 2] - P[a + 2];
            const e = Math.max(Math.hypot(abx, aby, abz), Math.hypot(acx, acy, acz), Math.hypot(abx - acx, aby - acy, abz - acz));
            const n = Math.max(1, Math.ceil(e / step));
            for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
                const u = i / n, w = j / n;
                const ix = Math.floor((P[a] + u * abx + w * acx) / V), iy = Math.floor((P[a + 1] + u * aby + w * acy) / V), iz = Math.floor((P[a + 2] + u * abz + w * acz) / V);
                const cell = ((ix - gx0) * ny + (iy - gy0)) * nz + (iz - gz0);
                if (!grid[cell]) {
                    grid[cell] = X.length + 1;
                    X.push((ix + 0.5) * V); Y.push((iy + 0.5) * V); Z.push((iz + 0.5) * V); cells.push(cell);
                    colorAt(t, u, w);
                }
            }
        }
        if (o.solid) fill();
        N = X.length;
        X = Float32Array.from(X); Y = Float32Array.from(Y); Z = Float32Array.from(Z); C = Float32Array.from(C); cells = Int32Array.from(cells);
    }
    // flood the outside from the padded corner, then everything not reached is inside; grow surface colours inwards
    function fill() {
        const total = nx * ny * nz, sx = ny * nz, sy = nz;
        const g = new Uint8Array(total), src = new Int32Array(total).fill(-1), dist = new Uint8Array(total);   // g: 1 shell, 2 outside, 3 inside
        for (let c = 0; c < total; c++) if (grid[c]) { g[c] = 1; src[c] = grid[c] - 1; }
        const each = (c, fn) => {
            const z = c % nz, y = ((c / nz) | 0) % ny, x = (c / sx) | 0;
            if (x > 0) fn(c - sx); if (x < nx - 1) fn(c + sx);
            if (y > 0) fn(c - sy); if (y < ny - 1) fn(c + sy);
            if (z > 0) fn(c - 1); if (z < nz - 1) fn(c + 1);
        };
        const q = new Int32Array(total); let sp = 0;
        q[sp++] = 0; g[0] = 2;
        while (sp) { const c = q[--sp]; each(c, n => { if (g[n] === 0) { g[n] = 2; q[sp++] = n; } }); }
        const maxD = Math.min(o.fillDepth, 254); let qh = 0, qt = 0;
        for (let c = 0; c < total; c++) if (g[c] === 1) q[qt++] = c;
        while (qh < qt) {
            const c = q[qh++], d = dist[c]; if (d >= maxD) continue;
            each(c, n => { if (g[n] === 0) { g[n] = 3; dist[n] = d + 1; src[n] = src[c]; q[qt++] = n; } });
        }
        for (let c = 0; c < total; c++) {
            if (g[c] !== 3) continue;
            const z = c % nz, y = ((c / nz) | 0) % ny, x = (c / sx) | 0, s = src[c] * 3;
            grid[c] = X.length + 1;
            X.push((x + gx0 + 0.5) * V); Y.push((y + gy0 + 0.5) * V); Z.push((z + gz0 + 0.5) * V); cells.push(c);
            C.push(C[s] * 0.8, C[s + 1] * 0.8, C[s + 2] * 0.8);
        }
    }

    function build() {
        if (voxMesh) { if (voxMesh.physicsBody) voxMesh.physicsBody.dispose(); voxMesh.dispose(); }
        voxelize();
        state = new Uint8Array(N); calm = new Uint8Array(N); settledKey = new Int32Array(N);
        released = 0; loose.length = 0; cursor = 0; sHash.clear();
        voxMesh = BABYLON.MeshBuilder.CreateBox("voxels", { size: V }, scene);   // VOXEL-sized => instance matrices need no scale
        voxMesh.material = vmat; voxMesh.alwaysSelectAsActiveMesh = true; voxMesh.isPickable = false; voxMesh.doNotSyncBoundingInfo = true;
        mats = new Float32Array(N * 16);
        const cols = new Float32Array(N * 4), m = new BABYLON.Matrix();
        for (let i = 0; i < N; i++) {
            BABYLON.Matrix.TranslationToRef(X[i], Y[i], Z[i], m); m.copyToArray(mats, i * 16);
            cols[i * 4] = C[i * 3]; cols[i * 4 + 1] = C[i * 3 + 1]; cols[i * 4 + 2] = C[i * 3 + 2]; cols[i * 4 + 3] = 1;
        }
        voxMesh.thinInstanceSetBuffer("matrix", mats, 16, false);   // non-static: Havok writes transforms back here
        voxMesh.thinInstanceSetBuffer("color", cols, 4, true);
        if (o.shadowGenerator) o.shadowGenerator.addShadowCaster(voxMesh);
        body = new BABYLON.PhysicsBody(voxMesh, BABYLON.PhysicsMotionType.STATIC, false, scene);   // one body per instance, static until hit
        const h = V * o.collider;
        body.shape = new BABYLON.PhysicsShapeBox(BABYLON.Vector3.Zero(), BABYLON.Quaternion.Identity(), new BABYLON.Vector3(h, h, h), scene);
        body.shape.material = { friction: o.friction, restitution: o.restitution };
    }

    // ---------- resting voxels registry ----------
    const cellOf = v => Math.max(-120, Math.min(120, Math.floor(v / V)));
    const skey = (a, b, c) => ((a + 128) * 256 + (b + 128)) * 256 + (c + 128);
    function addSettled(i, x, y, z) {
        const k = skey(cellOf(x), cellOf(y), cellOf(z)); settledKey[i] = k;
        let a = sHash.get(k); if (!a) { a = []; sHash.set(k, a); } a.push(i);
    }
    function removeSettled(i) {
        const a = sHash.get(settledKey[i]); if (!a) return;
        const j = a.indexOf(i); if (j >= 0) a.splice(j, 1);
        if (!a.length) sHash.delete(settledKey[i]);
    }
    function nearSettled(x, y, z, r, fn) {
        if (!sHash.size) return;
        let found = null;
        for (let a = cellOf(x - r), a1 = cellOf(x + r); a <= a1; a++) for (let b = cellOf(y - r), b1 = cellOf(y + r); b <= b1; b++) for (let c = cellOf(z - r), c1 = cellOf(z + r); c <= c1; c++) {
            const arr = sHash.get(skey(a, b, c)); if (!arr) continue;
            for (let k = 0; k < arr.length; k++) {
                const i = arr[k], q = i * 16, dx = mats[q + 12] - x, dy = mats[q + 13] - y, dz = mats[q + 14] - z;
                if (dx * dx + dy * dy + dz * dz <= r * r) (found || (found = [])).push(i, dx, dy, dz);
            }
        }
        if (found) for (let k = 0; k < found.length; k += 4) fn(found[k], found[k + 1], found[k + 2], found[k + 3]);
    }
    function settle(i, at) {
        body.setLinearVelocity(ZERO, i); body.setAngularVelocity(ZERO, i);
        body.setMotionType(BABYLON.PhysicsMotionType.STATIC, i);
        state[i] = 2; const q = i * 16; addSettled(i, mats[q + 12], mats[q + 13], mats[q + 14]);
        loose[at] = loose[loose.length - 1]; loose.pop();
    }

    // ---------- breaking / waking ----------
    function activate(i, vx, vy, vz) {
        body.setMotionType(BABYLON.PhysicsMotionType.DYNAMIC, i);
        body.setMassProperties({ mass: o.voxelMass }, i);
        body.setAngularDamping(0.6, i);
        body.setLinearVelocity(vA.set(vx, vy, vz), i);
        body.setAngularVelocity(vB.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6), i);
        loose.push(i); calm[i] = 0;
    }
    function release(i, vx, vy, vz) {          // intact -> loose
        if (state[i] !== 0) return;
        state[i] = 1; released++; grid[cells[i]] = 0;
        activate(i, vx, vy, vz);
        nearSettled(X[i], Y[i] + V, Z[i], V * 0.8, j => wake(j, 0, 0, 0));    // resting voxels that were on top fall too
    }
    function wake(i, vx, vy, vz) {             // resting -> loose
        if (state[i] !== 2) return;
        removeSettled(i); state[i] = 1;
        activate(i, vx, vy, vz);
        const q = i * 16;
        nearSettled(mats[q + 12], mats[q + 13] + V, mats[q + 14], V * 0.8, j => wake(j, 0, 0, 0));
    }
    const hit = (i, vx, vy, vz) => (state[i] === 0 ? release(i, vx, vy, vz) : wake(i, vx, vy, vz));
    function near(x, y, z, r, fn) {            // intact voxels within r, straight from the dense grid
        const a0 = Math.max(0, Math.floor((x - r) / V) - gx0), a1 = Math.min(nx - 1, Math.floor((x + r) / V) - gx0);
        const b0 = Math.max(0, Math.floor((y - r) / V) - gy0), b1 = Math.min(ny - 1, Math.floor((y + r) / V) - gy0);
        const c0 = Math.max(0, Math.floor((z - r) / V) - gz0), c1 = Math.min(nz - 1, Math.floor((z + r) / V) - gz0);
        for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (let c = c0; c <= c1; c++) {
            const i = grid[(a * ny + b) * nz + c] - 1; if (i < 0) continue;
            const dx = X[i] - x, dy = Y[i] - y, dz = Z[i] - z;
            if (dx * dx + dy * dy + dz * dz <= r * r) fn(i, dx, dy, dz);
        }
    }
    function both(x, y, z, r, fn) { near(x, y, z, r, fn); nearSettled(x, y, z, r, fn); }

    // ---------- per-frame ----------
    function update() {
        if (disposed) return;
        for (const imp of impactors) {   // swept radius: reach voxels the impactor touches this frame, so it punches through instead of bouncing off statics
            const p = imp.mesh.getAbsolutePosition(), v = imp.body.getLinearVelocity(), r = imp.r + V + v.length() / 60;
            let any = false;
            both(p.x, p.y, p.z, r, i => { hit(i, v.x * 0.5 + (Math.random() - 0.5) * 3, v.y * 0.5 + Math.random() * 2, v.z * 0.5 + (Math.random() - 0.5) * 3); any = true; });
            if (any) imp.body.setLinearVelocity(v.scale(0.92));
        }
        // Rest system, round-robin. Thresholds and check rate scale with the number of loose voxels.
        const load = 1 + loose.length / 600, rl2 = (o.restLinear * load) ** 2, ra2 = (o.restAngular * load) ** 2, ws2 = o.wakeSpeed ** 2;
        const checks = Math.max(o.checksPerFrame, Math.ceil(loose.length / 8));
        for (let n = 0; n < checks && loose.length; n++) {
            cursor = (cursor + 1) % loose.length;
            const i = loose[cursor], lv = body.getLinearVelocity(i), s2 = lv.lengthSquared();
            if (s2 < rl2 && body.getAngularVelocity(i).lengthSquared() < ra2) {
                if (++calm[i] >= 3) settle(i, cursor);
            } else {
                calm[i] = 0;
                if (s2 > ws2) { const q = i * 16; nearSettled(mats[q + 12], mats[q + 13], mats[q + 14], V * 1.3, j => wake(j, lv.x * 0.5, lv.y * 0.5, lv.z * 0.5)); }
            }
        }
    }
    const observer = scene.onBeforeRenderObservable.add(update);

    build();

    // ---------- public API ----------
    const bounds = {
        min: new BABYLON.Vector3(S.mn[0], S.mn[1], S.mn[2]), max: new BABYLON.Vector3(S.mx[0], S.mx[1], S.mx[2]),
        center: new BABYLON.Vector3((S.mn[0] + S.mx[0]) / 2, (S.mn[1] + S.mx[1]) / 2, (S.mn[2] + S.mx[2]) / 2),
    };
    return {
        get mesh() { return voxMesh; },
        bounds,
        // explosion: voxels within `radius` of `center` fly outwards
        blast(center, radius, force = 9, lift = 4) {
            both(center.x, center.y, center.z, radius, (i, dx, dy, dz) => {
                const l = Math.hypot(dx, dy, dz) || 1, f = force * (0.75 + Math.random() * 0.5);
                hit(i, dx / l * f, dy / l * f + lift, dz / l * f);
            });
        },
        // one-off hit: voxels within `radius` get `velocity` (a Vector3), e.g. from your own projectile code
        impact(center, radius, velocity) {
            both(center.x, center.y, center.z, radius, i => hit(i, velocity.x * 0.5 + (Math.random() - 0.5) * 3, velocity.y * 0.5 + Math.random() * 2, velocity.z * 0.5 + (Math.random() - 0.5) * 3));
        },
        // keep breaking things for as long as this mesh/body moves through it; returns a function that removes it
        addImpactor(mesh, physicsBody, radius) {
            const imp = { mesh, body: physicsBody, r: radius }; impactors.add(imp);
            return () => impactors.delete(imp);
        },
        reset() { build(); },
        stats() { return { total: N, intact: N - released, moving: loose.length, resting: released - loose.length }; },
        dispose() {
            disposed = true; scene.onBeforeRenderObservable.remove(observer); impactors.clear();
            if (voxMesh) { if (voxMesh.physicsBody) voxMesh.physicsBody.dispose(); voxMesh.dispose(); }
            vmat.dispose();
        },
    };
}



    function genClouds(scene, shadowGenerator) {
        //THIS CLOUD WILL LOOK MORE BOXY THAN POLYGONAL, MORE TO FIT STYLE, HOPE E WORK O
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
        const boxesPerPatch = 5;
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
                        1.5 + Math.random() * 2,
                        1.5 + Math.random() * 1.5,
                        4.5 + Math.random() * 2
                    ),

                    rotation: new BABYLON.Vector3(
                        0,
                        0,//Math.random() * Math.PI * 2,//NO ROTATION FOR NOW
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

    function genBoxes(scene, shadowGenerator) {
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
    function genExplosion(exploc, scene, orm) {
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
        //const colorAsh = new BABYLON.Color4(0.2, 0.2, 0.2, 1.0);

        const spawnRadius = 0.05;
        const maxHeight = 5.0;
        const maxDistance = 10.0;
        const baseSpread = 0.1;
        let visibleCount;
        //let outlierGravity = 0.012;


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


        return spsMesh
    }
    //END EXPLOSION PARTICLES




async function createShards(mesh, options, callback) {
    let m = mesh;

    m.computeWorldMatrix(true);
    m.bakeCurrentTransformIntoVertices();
    const sps = new BABYLON.SolidParticleSystem('BREAKABLE GLASS', { particleIntersection: true }, scene);
    sps.digest(m, { facetNb: 4, delta: 2 });

    const spsm = sps.buildMesh();
    spsm.material = m.material;
    spsm.setEnabled(false);

    let broken = false;
    const expag = new BABYLON.PhysicsAggregate(m, BABYLON.PhysicsShapeType.CONVEX_HULL, options, scene);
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
    if (callback) callback()
}