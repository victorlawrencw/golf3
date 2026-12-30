async function createVoxelDestructible(scene, source, options) {
    const o = Object.assign({
        voxelSize: 0.22,       // voxel edge length
        fitTo: null,           // number => rescale the source so its largest side equals this, centre it on x/z, rest it on y = 0
        // null   => keep the source exactly where it is in world space
        solid: true,           // fill the inside
        fillDepth: Infinity,   // fill only this many layers below the surface (2-3 = much cheaper, hollow core)
        flipV: false,          // flip texture V when sampling colours
        chunkVoxels: 90,       // average voxels per large chunk
        subChunkVoxels: 14,    // average voxels per fragment when a chunk shatters (0 = chunks never shatter)
        shatterSpeed: 12,      // m/s: a hit faster than this shatters a chunk instead of pushing it whole
        shatterDecel: 8,       // m/s lost within one frame (landing / slamming into something) shatters a moving chunk (0 = off)
        voxelMass: 0.3,        // mass per voxel; a chunk weighs voxelMass x its voxel count
        collider: 0.9,         // collider size relative to the visual voxels (<1 leaves a gap so resting contacts don't fight)
        friction: 0.8,
        restitution: 0,
        sampleSpacing: 0.6,    // surface sampling step in voxels (must stay < 0.7 to keep the shell closed)
        sensorMargin: 0.5,     // proximity sensors: how far (in voxels) beyond a watched mesh chunks get activated
        restLinear: 0.35,      // m/s: a loose chunk slower than this (and not spinning faster than restAngular) is "calm"
        restAngular: 1.0,
        restTime: 0.4,         // seconds of calm before a loose chunk is put to rest (static)
        wakeSpeed: 2.5,        // loose chunks faster than this (m/s) wake resting chunks they touch
        chainSpeed: 7,         // loose chunks faster than this (m/s) knock intact chunks loose too (null = off)
        collapse: true,        // chunks that are no longer connected to the ground through intact chunks fall
        supportContact: 2,     // two chunks only hold each other up if they share at least this many voxel faces (higher = thin necks snap)
        anchorHeight: 1.5,     // chunks reaching within this many voxels of the model's lowest point are anchored to the ground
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
    let voxMesh = null, mats = null, disposed = false, N = 0;
    let X, Y, Z, C, cells, cA, cB, cC, L0, L1;      // per voxel (final, chunk-ordered): world pos, colour, grid cell, offsets from chunk centroids
    let grid, gx0, gy0, gz0, nx, ny, nz;
    let chunks = [];
    // chunk states: 0 intact (static body)  1 loose (dynamic)  2 resting (static)  3 shattered (replaced by fragments)  4 dormant fragment
    const loose = new Set(), sensors = new Set(), pending = new Map();   // pending: unsupported chunks -> seconds until they let go
    let supportDirty = false;
    const vA = new BABYLON.Vector3(), vB = new BABYLON.Vector3(), ZERO = BABYLON.Vector3.Zero(), tmpR = new BABYLON.Matrix();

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

    // ---------- fracture: connected, irregular chunks by randomised region growing ----------
    // partition(ids, K) splits a set of voxels into ~K connected regions. Seeds are spread out (best-candidate sampling);
    // regions then grow face to face, each at its own random speed, which gives jagged, varied chunk shapes.
    let mark, lab, stamp = 0;
    function partition(ids, K) {
        const n = ids.length;
        if (K <= 1 || n < 2) return [ids.slice()];
        const strides = [ny * nz, -ny * nz, nz, -nz, 1, -1], setId = ++stamp;
        for (const v of ids) { mark[v] = setId; lab[v] = -1; }
        const seeds = [ids[(Math.random() * n) | 0]];
        while (seeds.length < K) {
            let best = -1, bd = 0;
            for (let t = 0; t < 6; t++) {
                const v = ids[(Math.random() * n) | 0]; let md = 1e9;
                for (const s of seeds) { const dx = X[v] - X[s], dy = Y[v] - Y[s], dz = Z[v] - Z[s]; md = Math.min(md, dx * dx + dy * dy + dz * dz); }
                if (md > bd) { bd = md; best = v; }
            }
            if (best < 0) break;
            seeds.push(best);
        }
        const speed = []; let frontier = [], remaining = n, labels = 0;
        const addSeed = s => { lab[s] = labels++; speed.push(0.4 + Math.random() * 0.5); frontier.push(s); remaining--; };
        seeds.forEach(addSeed);
        const run = () => {
            for (let guard = 0; frontier.length && guard < 100000; guard++) {
                const next = [];
                for (const v of frontier) {
                    const cell = cells[v], L = lab[v], pr = speed[L]; let blocked = false;
                    for (const st of strides) {
                        const w = grid[cell + st] - 1;
                        if (w < 0 || mark[w] !== setId || lab[w] >= 0) continue;
                        if (Math.random() < pr) { lab[w] = L; remaining--; next.push(w); } else blocked = true;
                    }
                    if (blocked) next.push(v);
                }
                frontier = next;
            }
        };
        run();
        while (remaining > 0) {             // pieces not connected to any seed get their own region
            let s = -1; for (const v of ids) if (lab[v] < 0) { s = v; break; }
            if (s < 0) break;
            frontier = []; addSeed(s); run();
        }
        let regions = Array.from({ length: labels }, () => []);
        for (const v of ids) regions[lab[v]].push(v);
        const minSize = Math.max(3, Math.floor(n / Math.max(1, K) * 0.25));     // fold tiny slivers into a neighbour
        for (let r = 0; r < regions.length; r++) {
            const reg = regions[r]; if (!reg.length || reg.length >= minSize) continue;
            const cnt = new Map();
            for (const v of reg) for (const st of strides) {
                const w = grid[cells[v] + st] - 1;
                if (w >= 0 && mark[w] === setId && lab[w] !== r) cnt.set(lab[w], (cnt.get(lab[w]) || 0) + 1);
            }
            let tgt = -1, bc = 0; for (const [l, c] of cnt) if (c > bc) { bc = c; tgt = l; }
            if (tgt < 0) continue;
            for (const v of reg) { lab[v] = tgt; regions[tgt].push(v); }
            regions[r] = [];
        }
        return regions.filter(r => r.length);
    }

    function fracture() {
        mark = new Int32Array(N).fill(-1); lab = new Int32Array(N).fill(-1); stamp = 0;
        const all = new Array(N); for (let i = 0; i < N; i++) all[i] = i;
        const coarse = partition(all, Math.max(1, Math.round(N / o.chunkVoxels)));
        const groups = coarse.map(r => (o.subChunkVoxels > 0 && r.length > o.subChunkVoxels * 1.6) ? partition(r, Math.round(r.length / o.subChunkVoxels)) : [r]);
        // reorder voxels so every chunk (coarse and fragment) owns one contiguous range of the instance buffer
        const order = new Int32Array(N); let k = 0;
        for (const gs of groups) for (const g of gs) for (const v of g) order[k++] = v;
        const X2 = new Float32Array(N), Y2 = new Float32Array(N), Z2 = new Float32Array(N), C2 = new Float32Array(N * 3);
        cA = new Int16Array(N); cB = new Int16Array(N); cC = new Int16Array(N);
        const sx = ny * nz;
        for (let i = 0; i < N; i++) {
            const v = order[i], c = cells[v];
            X2[i] = X[v]; Y2[i] = Y[v]; Z2[i] = Z[v]; C2[i * 3] = C[v * 3]; C2[i * 3 + 1] = C[v * 3 + 1]; C2[i * 3 + 2] = C[v * 3 + 2];
            cC[i] = c % nz; cB[i] = ((c / nz) | 0) % ny; cA[i] = (c / sx) | 0;
        }
        // which coarse chunks touch which (shared voxel faces): the structural support graph
        const coarseOf = new Int32Array(N), nbMaps = coarse.map(() => new Map()), strd = [sx, -sx, nz, -nz, 1, -1];
        coarse.forEach((r, gi) => { for (const v of r) coarseOf[v] = gi; });
        coarse.forEach((r, gi) => {
            for (const v of r) for (const st of strd) {
                const w = grid[cells[v] + st] - 1;
                if (w >= 0 && coarseOf[w] !== gi) nbMaps[gi].set(coarseOf[w], (nbMaps[gi].get(coarseOf[w]) || 0) + 1);
            }
        });
        X = X2; Y = Y2; Z = Z2; C = C2; grid = null; mark = lab = null;
        L0 = new Float32Array(N * 3); L1 = new Float32Array(N * 3);
        chunks = [];
        const mk = (level, start, count, parent) => {
            let cx = 0, cy = 0, cz = 0;
            for (let j = start; j < start + count; j++) { cx += X[j]; cy += Y[j]; cz += Z[j]; }
            cx /= count; cy /= count; cz /= count;
            let r2 = 0; for (let j = start; j < start + count; j++) r2 = Math.max(r2, (X[j] - cx) ** 2 + (Y[j] - cy) ** 2 + (Z[j] - cz) ** 2);
            const L = level === 0 ? L0 : L1;
            for (let j = start; j < start + count; j++) { L[j * 3] = X[j] - cx; L[j * 3 + 1] = Y[j] - cy; L[j * 3 + 2] = Z[j] - cz; }
            return {
                id: chunks.length, level, start, count, parent, kids: [], cx, cy, cz, rad: Math.sqrt(r2) + V * 0.87, ox: 0, oy: 0, oz: 0,
                state: level === 0 ? 0 : 4, nb: [], anchored: false, pinned: false, node: null, body: null, shape: null, calm: 0, age: 0, px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, vx: 0, vy: 0, vz: 0
            };
        };
        let cur = 0; const fineSpecs = [];
        for (const gs of groups) {
            const start = cur, cnt = gs.reduce((a, g) => a + g.length, 0);
            const c = mk(0, start, cnt, -1); chunks.push(c);
            if (gs.length > 1) for (const g of gs) { fineSpecs.push([cur, g.length, c.id]); cur += g.length; } else cur += cnt;
        }
        const anchorY = S.mn[1] + V * o.anchorHeight;
        chunks.forEach((c, gi) => {
            c.nb = Array.from(nbMaps[gi]);
            let minY = 1e9; for (let j = c.start; j < c.start + c.count; j++) minY = Math.min(minY, Y[j] - V / 2);
            c.anchored = minY <= anchorY;
        });
        // a connected group of chunks with no ground contact at all (a floating object) is held in place by design
        const seen = new Uint8Array(chunks.length);
        for (const root of chunks) {
            if (seen[root.id]) continue;
            const comp = [root], stack = [root]; seen[root.id] = 1; let anchored = root.anchored;
            while (stack.length) for (const [id, f] of stack.pop().nb) if (f >= o.supportContact && !seen[id]) { seen[id] = 1; comp.push(chunks[id]); stack.push(chunks[id]); anchored = anchored || chunks[id].anchored; }
            if (!anchored) for (const c of comp) c.pinned = true;
        }
        for (const [st, cn, pid] of fineSpecs) {
            const f = mk(1, st, cn, pid), c = chunks[pid];
            f.ox = f.cx - c.cx; f.oy = f.cy - c.cy; f.oz = f.cz - c.cz;
            chunks.push(f); c.kids.push(f.id);
        }
    }

    // ---------- chunk colliders: voxels merged into as few boxes as possible, as one compound shape ----------
    function buildShape(c) {
        let a0 = 1e9, b0 = 1e9, c0 = 1e9, a1 = -1e9, b1 = -1e9, c1 = -1e9;
        for (let j = c.start; j < c.start + c.count; j++) {
            a0 = Math.min(a0, cA[j]); a1 = Math.max(a1, cA[j]); b0 = Math.min(b0, cB[j]); b1 = Math.max(b1, cB[j]); c0 = Math.min(c0, cC[j]); c1 = Math.max(c1, cC[j]);
        }
        const da = a1 - a0 + 1, db = b1 - b0 + 1, dc = c1 - c0 + 1, occ = new Uint8Array(da * db * dc);
        const at = (a, b, cc) => (a * db + b) * dc + cc;
        for (let j = c.start; j < c.start + c.count; j++) occ[at(cA[j] - a0, cB[j] - b0, cC[j] - c0)] = 1;
        const shape = new BABYLON.PhysicsShapeContainer(scene);
        const gap = (1 - o.collider) * V;
        for (let a = 0; a < da; a++) for (let b = 0; b < db; b++) for (let cc = 0; cc < dc; cc++) {
            if (occ[at(a, b, cc)] !== 1) continue;
            let e = cc; while (e + 1 < dc && occ[at(a, b, e + 1)] === 1) e++;
            let f = b;
            for (let ok = true; ok && f + 1 < db;) { for (let k = cc; k <= e; k++) if (occ[at(a, f + 1, k)] !== 1) { ok = false; break; } if (ok) f++; }
            let g = a;
            for (let ok = true; ok && g + 1 < da;) { for (let j = b; j <= f && ok; j++) for (let k = cc; k <= e; k++) if (occ[at(g + 1, j, k)] !== 1) { ok = false; break; } if (ok) g++; }
            for (let i = a; i <= g; i++) for (let j = b; j <= f; j++) for (let k = cc; k <= e; k++) occ[at(i, j, k)] = 2;
            const wx = (gx0 + a0 + (a + g + 1) / 2) * V - c.cx, wy = (gy0 + b0 + (b + f + 1) / 2) * V - c.cy, wz = (gz0 + c0 + (cc + e + 1) / 2) * V - c.cz;
            const box = new BABYLON.PhysicsShapeBox(new BABYLON.Vector3(wx, wy, wz), BABYLON.Quaternion.Identity(),
                new BABYLON.Vector3((g - a + 1) * V - gap, (f - b + 1) * V - gap, (e - cc + 1) * V - gap), scene);
            box.material = { friction: o.friction, restitution: o.restitution };
            shape.addChild(box);
        }
        return shape;
    }
    function makeBody(c, type, x, y, z, q) {
        if (!c.shape) c.shape = buildShape(c);
        const node = new BABYLON.TransformNode("chunk", scene);
        node.position.set(x, y, z); node.rotationQuaternion = q ? q.clone() : BABYLON.Quaternion.Identity();
        node.computeWorldMatrix(true);
        const body = new BABYLON.PhysicsBody(node, type, false, scene);
        body.shape = c.shape;
        c.node = node; c.body = body;
        if (type === BABYLON.PhysicsMotionType.DYNAMIC) dynamicProps(c);
    }
    function dynamicProps(c) {
        c.body.setMassProperties({ mass: c.count * o.voxelMass });
        c.body.setLinearDamping(0.05); c.body.setAngularDamping(0.5);
    }
    function freeChunk(c) {
        if (c.body) { c.body.dispose(); c.node.dispose(); c.body = c.node = null; }
        if (c.shape) { c.shape.dispose(); c.shape = null; }
    }

    function build() {
        for (const c of chunks) freeChunk(c);
        loose.clear(); pending.clear(); supportDirty = false;
        if (voxMesh) voxMesh.dispose();
        voxelize(); fracture();
        voxMesh = BABYLON.MeshBuilder.CreateBox("voxels", { size: V }, scene);   // VOXEL-sized => instance matrices need no scale
        voxMesh.material = vmat; voxMesh.alwaysSelectAsActiveMesh = true; voxMesh.isPickable = false; voxMesh.doNotSyncBoundingInfo = true;
        mats = new Float32Array(N * 16);
        const cols = new Float32Array(N * 4), m = new BABYLON.Matrix();
        for (let i = 0; i < N; i++) {
            BABYLON.Matrix.TranslationToRef(X[i], Y[i], Z[i], m); m.copyToArray(mats, i * 16);
            cols[i * 4] = C[i * 3]; cols[i * 4 + 1] = C[i * 3 + 1]; cols[i * 4 + 2] = C[i * 3 + 2]; cols[i * 4 + 3] = 1;
        }
        voxMesh.thinInstanceSetBuffer("matrix", mats, 16, false);   // we write chunk poses into this buffer ourselves
        voxMesh.thinInstanceSetBuffer("color", cols, 4, true);
        if (o.shadowGenerator) o.shadowGenerator.addShadowCaster(voxMesh);
        for (const c of chunks) if (c.level === 0) makeBody(c, BABYLON.PhysicsMotionType.STATIC, c.cx, c.cy, c.cz, null);   // intact chunks: static
    }

    // write the chunk's pose into its voxels' instance matrices
    function writeChunk(c) {
        const p = c.node.position; BABYLON.Matrix.FromQuaternionToRef(c.node.rotationQuaternion, tmpR);
        const m = tmpR.asArray(), m0 = m[0], m1 = m[1], m2 = m[2], m4 = m[4], m5 = m[5], m6 = m[6], m8 = m[8], m9 = m[9], m10 = m[10];
        const L = c.level === 0 ? L0 : L1;
        for (let j = c.start, e = c.start + c.count; j < e; j++) {
            const lx = L[j * 3], ly = L[j * 3 + 1], lz = L[j * 3 + 2], q = j * 16;
            mats[q] = m0; mats[q + 1] = m1; mats[q + 2] = m2; mats[q + 3] = 0;
            mats[q + 4] = m4; mats[q + 5] = m5; mats[q + 6] = m6; mats[q + 7] = 0;
            mats[q + 8] = m8; mats[q + 9] = m9; mats[q + 10] = m10; mats[q + 11] = 0;
            mats[q + 12] = p.x + lx * m0 + ly * m4 + lz * m8; mats[q + 13] = p.y + lx * m1 + ly * m5 + lz * m9; mats[q + 14] = p.z + lx * m2 + ly * m6 + lz * m10; mats[q + 15] = 1;
        }
    }
    // does any voxel centre of the chunk satisfy test(x, y, z)?
    function chunkHit(c, test) {
        const p = c.node.position; BABYLON.Matrix.FromQuaternionToRef(c.node.rotationQuaternion, tmpR);
        const m = tmpR.asArray(), L = c.level === 0 ? L0 : L1;
        for (let j = c.start, e = c.start + c.count; j < e; j++) {
            const lx = L[j * 3], ly = L[j * 3 + 1], lz = L[j * 3 + 2];
            if (test(p.x + lx * m[0] + ly * m[4] + lz * m[8], p.y + lx * m[1] + ly * m[5] + lz * m[9], p.z + lx * m[2] + ly * m[6] + lz * m[10])) return true;
        }
        return false;
    }

    // ---------- activation: static -> dynamic, shattering ----------
    // how much of a foreign mesh's speed a chunk picks up; a kinematic mesh (no body => infinite mass) hands over its full speed
    const transfer = (m, count) => isFinite(m) ? Math.min(0.8, 1.6 * m / (m + count * o.voxelMass)) : 1.05;
    function setLoose(c, vx, vy, vz) {
        const p = c.node.position, q = c.node.rotationQuaternion;
        c.state = 1; c.calm = 0; c.age = 0;
        c.px = p.x; c.py = p.y; c.pz = p.z; c.qx = q.x; c.qy = q.y; c.qz = q.z; c.qw = q.w; c.vx = vx; c.vy = vy; c.vz = vz;
        loose.add(c);
    }
    function launch(c, vx, vy, vz) {                       // intact / resting chunk -> loose
        if (c.state !== 0 && c.state !== 2) return;
        if (c.state === 0 && o.collapse) supportDirty = true;       // an intact chunk is leaving the structure
        c.body.setMotionType(BABYLON.PhysicsMotionType.DYNAMIC); dynamicProps(c);
        c.body.setLinearVelocity(vA.set(vx, vy, vz));
        c.body.setAngularVelocity(vB.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4));
        setLoose(c, vx, vy, vz);
        wakeAbove(c.node.position.x, c.node.position.y, c.node.position.z, c.rad, c);
    }
    function wakeAbove(x, y, z, rad, except) {            // resting chunks sitting on top of something that just moved fall too
        for (const j of chunks) {
            if (j === except || j.state !== 2) continue;
            const p = j.node.position;
            if (p.y < y + 0.05) continue;
            const dx = p.x - x, dy = p.y - y, dz = p.z - z, r = (rad + j.rad) * 0.8;
            if (dx * dx + dy * dy + dz * dz < r * r) launch(j, 0, 0, 0);
        }
    }
    // coarse chunk -> its fragments, inheriting the parent's motion. velFn(x, y, z) adds the impulse for the fragment at that position.
    function shatter(c, velFn) {
        const p = c.node.position, q = c.node.rotationQuaternion.clone(), px = p.x, py = p.y, pz = p.z, rad = c.rad;
        let lx = 0, ly = 0, lz = 0, ax = 0, ay = 0, az = 0;
        if (c.state === 1) {
            const lv = c.body.getLinearVelocity(), av = c.body.getAngularVelocity();
            lx = lv.x; ly = lv.y; lz = lv.z; ax = av.x; ay = av.y; az = av.z; loose.delete(c);
        }
        if (c.state === 0 && o.collapse) supportDirty = true;
        freeChunk(c); c.state = 3;
        BABYLON.Matrix.FromQuaternionToRef(q, tmpR); const m = tmpR.asArray();
        for (const id of c.kids) {
            const k = chunks[id];
            const rx = k.ox * m[0] + k.oy * m[4] + k.oz * m[8], ry = k.ox * m[1] + k.oy * m[5] + k.oz * m[9], rz = k.ox * m[2] + k.oy * m[6] + k.oz * m[10];
            makeBody(k, BABYLON.PhysicsMotionType.DYNAMIC, px + rx, py + ry, pz + rz, q);
            const imp = velFn(px + rx, py + ry, pz + rz);
            const vx = lx + (ay * rz - az * ry) + imp[0], vy = ly + (az * rx - ax * rz) + imp[1], vz = lz + (ax * ry - ay * rx) + imp[2];
            k.body.setLinearVelocity(vA.set(vx, vy, vz));
            k.body.setAngularVelocity(vB.set(ax + (Math.random() - 0.5) * 5, ay + (Math.random() - 0.5) * 5, az + (Math.random() - 0.5) * 5));
            setLoose(k, vx, vy, vz);
        }
        wakeAbove(px, py, pz, rad, c);
    }
    // a foreign mesh with velocity (vx, vy, vz) and mass m hits chunk c
    function hitChunk(c, vx, vy, vz, m) {
        const sp = Math.hypot(vx, vy, vz);
        if (c.kids.length && sp > o.shatterSpeed) {
            const f = transfer(m, o.subChunkVoxels);
            shatter(c, () => [vx * f + (Math.random() - 0.5) * 3, vy * f + Math.random() * 2, vz * f + (Math.random() - 0.5) * 3]);
        } else {
            const f = transfer(m, c.count);
            launch(c, vx * f + (Math.random() - 0.5) * 1.5, vy * f + Math.random(), vz * f + (Math.random() - 0.5) * 1.5);
        }
    }
    function settle(c) {
        c.body.setLinearVelocity(ZERO); c.body.setAngularVelocity(ZERO);
        c.body.setMotionType(BABYLON.PhysicsMotionType.STATIC);
        c.state = 2; loose.delete(c);
    }

    // ---------- proximity sensors ----------
    // A watched mesh carries ONE inflated bounding volume (swept along its velocity) and is tested against the chunks'
    // bounding spheres, then against their voxels. Nothing is computed while no foreign mesh is near.
    function segDist2(px, py, pz, ax, ay, az, bx, by, bz) {
        const abx = bx - ax, aby = by - ay, abz = bz - az, l2 = abx * abx + aby * aby + abz * abz;
        let t = l2 > 1e-9 ? ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = ax + abx * t - px, dy = ay + aby * t - py, dz = az + abz * t - pz;
        return dx * dx + dy * dy + dz * dz;
    }
    function sense(sn, dt) {
        const m = sn.mesh; m.computeWorldMatrix(true);
        const bb = m.getBoundingInfo().boundingBox, c = bb.centerWorld;
        let vx = 0, vy = 0, vz = 0;
        if (sn.body) { const v = sn.body.getLinearVelocity(); vx = v.x; vy = v.y; vz = v.z; }
        else if (sn.pc) { vx = (c.x - sn.pc[0]) / dt; vy = (c.y - sn.pc[1]) / dt; vz = (c.z - sn.pc[2]) / dt; }
        sn.pc = sn.pc || [0, 0, 0]; sn.pc[0] = c.x; sn.pc[1] = c.y; sn.pc[2] = c.z;
        const sx = vx * dt, sy = vy * dt, sz = vz * dt, pad = V * 0.5 + o.sensorMargin * V + (sn.radius || 0), pad2 = pad * pad;
        let x0, y0, z0, x1, y1, z1;
        if (sn.radius) { x0 = c.x; y0 = c.y; z0 = c.z; x1 = c.x; y1 = c.y; z1 = c.z; }
        else { x0 = bb.minimumWorld.x; y0 = bb.minimumWorld.y; z0 = bb.minimumWorld.z; x1 = bb.maximumWorld.x; y1 = bb.maximumWorld.y; z1 = bb.maximumWorld.z; }
        x0 = Math.min(x0, x0 + sx) - pad; x1 = Math.max(x1, x1 + sx) + pad;
        y0 = Math.min(y0, y0 + sy) - pad; y1 = Math.max(y1, y1 + sy) + pad;
        z0 = Math.min(z0, z0 + sz) - pad; z1 = Math.max(z1, z1 + sz) + pad;
        const test = sn.radius ? (x, y, z) => segDist2(x, y, z, c.x, c.y, c.z, c.x + sx, c.y + sy, c.z + sz) <= pad2
            : (x, y, z) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1;
        let any = false;
        const kin = !sn.body, sp = Math.hypot(vx, vy, vz);
        for (const k of chunks) {
            if (k.state !== 0 && k.state !== 2 && !(kin && k.state === 1)) continue;
            const p = k.node.position;
            if (p.x + k.rad < x0 || p.x - k.rad > x1 || p.y + k.rad < y0 || p.y - k.rad > y1 || p.z + k.rad < z0 || p.z - k.rad > z1) continue;   // broad phase
            if (!chunkHit(k, test)) continue;                                                                                                  // narrow phase
            if (k.state === 1) {      // already loose: a kinematic mesh can't be outrun, so carry the chunk along at least as fast as the mesh moves
                if (sp < 0.01) continue;
                const lv = k.body.getLinearVelocity(), dx = vx / sp, dy = vy / sp, dz = vz / sp, add = sp * 1.05 - (lv.x * dx + lv.y * dy + lv.z * dz);
                if (add > 0) { k.body.setLinearVelocity(vA.set(lv.x + dx * add, lv.y + dy * add, lv.z + dz * add)); k.calm = 0; }
                continue;
            }
            hitChunk(k, vx, vy, vz, sn.mass); any = true;
        }
        if (any && sn.body) sn.body.setLinearVelocity(vA.set(vx * 0.92, vy * 0.92, vz * 0.92));
    }

    // ---------- loose chunks: write poses, detect rest, shatter on slams, wake neighbours ----------
    function stepLoose(dt) {
        const inv = 1 / dt, load = 1 + loose.size / 100, rl = o.restLinear * load, ra = o.restAngular * load, ws2 = o.wakeSpeed ** 2, cs2 = o.chainSpeed ? o.chainSpeed ** 2 : Infinity;
        for (const c of loose) {
            const p = c.node.position, q = c.node.rotationQuaternion;
            const vx = (p.x - c.px) * inv, vy = (p.y - c.py) * inv, vz = (p.z - c.pz) * inv, sp2 = vx * vx + vy * vy + vz * vz;
            const dot = Math.abs(q.x * c.qx + q.y * c.qy + q.z * c.qz + q.w * c.qw), ang = 2 * Math.sqrt(2 * Math.max(0, 1 - dot)) * inv;
            writeChunk(c); dirty = true; c.age++;
            if (o.shatterDecel && c.kids.length && c.age > 3) {                       // slammed into something: big chunks burst
                const dx = vx - c.vx, dy = vy - c.vy, dz = vz - c.vz;
                if (dx * dx + dy * dy + dz * dz > o.shatterDecel ** 2) {
                    const sp = Math.sqrt(c.vx * c.vx + c.vy * c.vy + c.vz * c.vz), cx = p.x, cy = p.y, cz = p.z;
                    shatter(c, (kx, ky, kz) => { const ex = kx - cx, ey = ky - cy + 0.01, ez = kz - cz, l = Math.hypot(ex, ey, ez) || 1, f = sp * 0.3; return [ex / l * f, ey / l * f, ez / l * f]; });
                    continue;
                }
            }
            c.px = p.x; c.py = p.y; c.pz = p.z; c.qx = q.x; c.qy = q.y; c.qz = q.z; c.qw = q.w; c.vx = vx; c.vy = vy; c.vz = vz;
            if (sp2 < rl * rl && ang < ra) { c.calm += dt; if (c.calm >= o.restTime) settle(c); continue; }
            c.calm = 0;
            if (sp2 > ws2) {                                                           // fast chunk: wake what it touches, break intact neighbours if very fast
                const mass = c.count * o.voxelMass;
                for (const j of chunks) {
                    if (j.state !== 0 && j.state !== 2) continue;
                    const jp = j.node.position, dx = jp.x - p.x, dy = jp.y - p.y, dz = jp.z - p.z, r = (c.rad + j.rad) * 0.75;
                    if (dx * dx + dy * dy + dz * dz > r * r) continue;
                    if (j.state === 2) launch(j, vx * 0.5, vy * 0.5, vz * 0.5);
                    else if (sp2 > cs2) hitChunk(j, vx, vy, vz, mass);
                }
            }
        }
    }

    // ---------- structural support ----------
    // Everything still intact that is connected to an anchored chunk (through intact chunks sharing enough faces) stays up.
    // The rest lets go after a short random delay, so collapses ripple instead of dropping in one frame.
    function supportCheck() {
        const seen = new Uint8Array(chunks.length), stack = [];
        for (const c of chunks) if (c.level === 0 && c.state === 0 && (c.anchored || c.pinned)) { seen[c.id] = 1; stack.push(c); }
        while (stack.length) for (const [id, f] of stack.pop().nb) {
            const n = chunks[id];
            if (f >= o.supportContact && n.state === 0 && !seen[id]) { seen[id] = 1; stack.push(n); }
        }
        for (const c of chunks) if (c.level === 0 && c.state === 0 && !seen[c.id] && !pending.has(c)) pending.set(c, 0.05 + Math.random() * 0.35);
    }

    let dirty = false;
    function update() {
        if (disposed || (!sensors.size && !loose.size && !pending.size && !supportDirty)) return;   // idle: nothing is near and nothing moves
        const dt = Math.min(Math.max(scene.getEngine().getDeltaTime() / 1000, 1 / 240), 0.1);
        for (const sn of sensors) sense(sn, dt);
        if (supportDirty) { supportDirty = false; supportCheck(); }
        for (const [c, t] of pending) {
            if (c.state !== 0) { pending.delete(c); continue; }
            if (t - dt > 0) pending.set(c, t - dt);
            else { pending.delete(c); launch(c, (Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); }
        }
        if (loose.size) stepLoose(dt);
        if (dirty) { voxMesh.thinInstanceBufferUpdated("matrix"); dirty = false; }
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
        // explosion: chunks within `radius` of `center` burst into fragments that fly outwards
        blast(center, radius, force = 14, lift = 4) {
            const r2 = radius * radius, test = (x, y, z) => (x - center.x) ** 2 + (y - center.y) ** 2 + (z - center.z) ** 2 <= r2;
            for (const c of chunks) {
                if (c.state !== 0 && c.state !== 2) continue;
                const p = c.node.position, dx = p.x - center.x, dy = p.y - center.y, dz = p.z - center.z, r = radius + c.rad;
                if (dx * dx + dy * dy + dz * dz > r * r || !chunkHit(c, test)) continue;
                const vel = (x, y, z) => {
                    const ex = x - center.x, ey = y - center.y, ez = z - center.z, l = Math.hypot(ex, ey, ez) || 1;
                    const f = force * (0.75 + Math.random() * 0.5) * Math.max(0.3, 1 - l / (radius * 2));
                    return [ex / l * f, ey / l * f + lift, ez / l * f];
                };
                if (c.kids.length) shatter(c, vel); else { const v = vel(p.x, p.y, p.z); launch(c, v[0], v[1], v[2]); }
            }
        },
        // one-off hit: chunks within `radius` of `center` are hit by something moving at `velocity` (a Vector3) with the given mass
        impact(center, radius, velocity, mass = 5) {
            const r2 = radius * radius, test = (x, y, z) => (x - center.x) ** 2 + (y - center.y) ** 2 + (z - center.z) ** 2 <= r2;
            for (const c of chunks) {
                if (c.state !== 0 && c.state !== 2) continue;
                const p = c.node.position, dx = p.x - center.x, dy = p.y - center.y, dz = p.z - center.z, r = radius + c.rad;
                if (dx * dx + dy * dy + dz * dz > r * r || !chunkHit(c, test)) continue;
                hitChunk(c, velocity.x, velocity.y, velocity.z, mass);
            }
        },
        // Proximity sensor for ANY foreign mesh: chunks near its (inflated, velocity-swept) bounding volume are released.
        //   opts.body   physics body to read velocity from (otherwise velocity is estimated from the mesh's motion)
        //   opts.radius treat the mesh as a sphere of this radius (tighter than its bounding box)
        //   opts.mass   how heavy the mesh is, for momentum transfer (default: the body's mass; with no body the mesh is
        //               treated as kinematic / unstoppable: it hands chunks its full speed and keeps carrying loose chunks it overlaps)
        // Works for kinematic / animated meshes with no physics body at all. Returns a function that removes the sensor.
        watch(mesh, opts) {
            let mass = opts && opts.mass;
            if (!mass && opts && opts.body) { try { mass = opts.body.getMassProperties().mass; } catch (e) { /* older versions */ } }
            const hasBody = !!(opts && opts.body);
            const sn = { mesh, body: opts && opts.body, radius: opts && opts.radius, mass: mass || (hasBody ? 5 : Infinity), pc: null }; sensors.add(sn);
            return () => sensors.delete(sn);
        },
        addImpactor(mesh, physicsBody, radius) { return this.watch(mesh, { body: physicsBody, radius }); },
        reset() { build(); },
        stats() {
            const s = { total: N, intact: 0, moving: 0, resting: 0, bodies: 0 };
            for (const c of chunks) {
                if (c.body) s.bodies++;
                if (c.state === 0) s.intact += c.count; else if (c.state === 1) s.moving += c.count; else if (c.state === 2) s.resting += c.count;
            }
            return s;
        },
        dispose() {
            disposed = true; scene.onBeforeRenderObservable.remove(observer); sensors.clear(); loose.clear();
            for (const c of chunks) freeChunk(c);
            if (voxMesh) voxMesh.dispose();
            vmat.dispose();
        },
    };
}


function genClouds(scene, shadowGenerator) {
    //THIS CLOUD WILL LOOK MORE BOXY THAN POLYGONAL, MORE TO FIT STYLE, HOPE E WORK O
    const incl = BABYLON.MeshBuilder.CreateBox("cloudHolder", { width: 500, depth: 500, height: 10 }, scene);

    incl.isVisible = false;
    incl.position = new BABYLON.Vector3(-130, 70, -80);
    incl.isPickable = false;

    const box = BABYLON.MeshBuilder.CreateBox("cloudy", { width: 4, height: 3, depth: 7 }, scene);

    box.setPivotMatrix(BABYLON.Matrix.Translation(0, 0.5, 0), false);
    box.isPickable = false;

    box.parent = incl;

    const mat = new BABYLON.StandardMaterial("maty", scene);
    mat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.95);
    mat.alpha = 0.5;
    box.material = mat;

    // Cloud settings
    const numPatches = 50;
    const boxesPerPatch = 3;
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
    invish.isPickable = false;

    const box = BABYLON.MeshBuilder.CreateBox("box", { width: 0.9, height: 1.5, depth: 0.9 }, scene);
    box.setPivotMatrix(BABYLON.Matrix.Translation(0, 0.5, 0), false);

    box.parent = invish;

    const mat = new BABYLON.StandardMaterial("mat", scene);
    mat.diffuseColor = new BABYLON.Color3(0, 0, 0); // Solid green
    mat.specularColor = new BABYLON.Color3(0.054, 0.17, 0.0048);
    mat.specularPower = 0;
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
    box.isPickable = false;
    shadowGenerator.addShadowCaster(box);

    genBoxes.box = box;
    genBoxes.matrices = matrices;
}

genBoxes.check = function (scene, ccoust) {
    //this checks if the thin instances touch the course and disposes them
    // Implementation for checking touch and disposing instances
    const box = genBoxes.box;
    if (!box || !genBoxes.matrices.length || !ccoust) return;

    ccoust.computeWorldMatrix(true);
    const bounds = ccoust.getBoundingInfo().boundingBox;

    const position = new BABYLON.Vector3();
    const rayOrigin = new BABYLON.Vector3();
    const rayDirection = new BABYLON.Vector3(0, -1, 0); // Pointing straight down
    const ray = new BABYLON.Ray(rayOrigin, rayDirection, 100);

    const startY = bounds.maximumWorld.y + 10;

    const survivingMatrices = genBoxes.matrices.filter((matrix) => {
        matrix.getTranslationToRef(position);

        if (
            position.x < bounds.minimumWorld.x || position.x > bounds.maximumWorld.x ||
            position.z < bounds.minimumWorld.z || position.z > bounds.maximumWorld.z
        ) {
            return true; // Safe to keep
        }

        ray.origin.set(position.x, startY, position.z);
        const hit = ray.intersectsMesh(ccoust);

        return !hit.hit;
    });

    if (survivingMatrices.length !== genBoxes.matrices.length) {
        genBoxes.matrices = survivingMatrices;

        const buffer = new Float32Array(genBoxes.matrices.length * 16);
        genBoxes.matrices.forEach((mat, index) => {
            mat.copyToArray(buffer, index * 16);
        });

        box.thinInstanceSetBuffer("matrix", buffer, 16);
    }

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

    return expag
}



class WaterWavePlugin extends BABYLON.MaterialPluginBase {
    constructor(material, spacing) {
        super(material, "WaterWave", 200, { WATERWAVE: false });
        this.spacing = spacing;
        this._enable(true);
    }
    getClassName() { return "WaterWavePlugin"; }
    prepareDefines(defines) { defines.WATERWAVE = true; }
    getUniforms() {
        return {
            ubo: [{ name: "waveTime", size: 1, type: "float" },
                  { name: "waveStep", size: 1, type: "float" }],
            vertex: "uniform float waveTime; uniform float waveStep;"
        };
    }
    bindForSubMesh(ubo) {
        ubo.updateFloat("waveTime", performance.now() * 0.0015);
        ubo.updateFloat("waveStep", this.spacing);
    }
    getCustomCode(type) {
        if (type !== "vertex") return null;
        return {
            CUSTOM_VERTEX_DEFINITIONS: `
                float waveH(float x, float z) {
                    return 0.3 * (sin(x * 0.5 + waveTime) + cos(z * 0.4 + waveTime * 0.8));
                }`,
            CUSTOM_VERTEX_UPDATE_POSITION: `
                positionUpdated.y = waveH(position.x, position.z);`,
            CUSTOM_VERTEX_UPDATE_NORMAL: `
                float s = waveStep;
                normalUpdated = normalize(vec3(
                    (waveH(position.x - s, position.z) - waveH(position.x + s, position.z)) / (2.0 * s),
                    1.0,
                    (waveH(position.x, position.z - s) - waveH(position.x, position.z + s)) / (2.0 * s)));`
        };
    }
}




// Helper: Get all AnimationGroups affecting a mesh (or its parent TransformNode)
function getAnimationGroupsForMesh(mesh, animationGroups) {
    return animationGroups.filter((group) =>
        group.targetedAnimations.some(
            (ta) => ta.target === mesh || ta.target === mesh.parent
        )
    );
}

// Helper: Full check for AnimationGroups, direct animations, or skeleton animations
function isMeshAnimated(mesh, animationGroups) {
    // 1. Targeted by any AnimationGroup (directly or via parent TransformNode)
    const inGroup = animationGroups.some((group) =>
        group.targetedAnimations.some(
            (ta) => ta.target === mesh || ta.target === mesh.parent
        )
    );

    // 2. Direct animations on the mesh or its parent
    const hasDirectAnimations =
        (mesh.animations && mesh.animations.length > 0) ||
        (mesh.parent && mesh.parent.animations && mesh.parent.animations.length > 0);

    // 3. Skeletal / bone animation
    const hasSkeletonAnimation =
        mesh.skeleton !== null &&
        ((mesh.skeleton.animations && mesh.skeleton.animations.length > 0) ||
            mesh.skeleton.bones.some((bone) => bone.animations && bone.animations.length > 0) ||
            animationGroups.some((group) =>
                group.targetedAnimations.some((ta) =>
                    mesh.skeleton.bones.includes(ta.target)
                )
            ));

    return inGroup || hasDirectAnimations || hasSkeletonAnimation;
}