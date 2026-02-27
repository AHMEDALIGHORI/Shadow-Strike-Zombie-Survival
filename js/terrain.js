// ============================================
// SHADOW STRIKE - Terrain & Environment Generator
// Procedural 3D world using Three.js
// ============================================

class TerrainManager {
    constructor(scene, quality) {
        this.scene = scene;
        this.quality = quality || 'medium';
        this.objects = [];
        this.colliders = [];
        this.coverPoints = [];
        this.patrolPoints = [];
        this.spawnPoints = [];
        this.mapSize = 300;
        this.buildings = [];
    }

    generate() {
        this.createSkybox();
        this.createGround();
        this.createTerrain();
        this.createBuildings();
        this.createCover();
        this.createVegetation();
        this.createProps();
        this.createLighting();
        this.generatePatrolPoints();
        this.generateSpawnPoints();
    }

    createSkybox() {
        // Dark atmospheric sky gradient
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0, '#0a0a1a');
        gradient.addColorStop(0.3, '#1a1a3a');
        gradient.addColorStop(0.5, '#2a2a4a');
        gradient.addColorStop(0.7, '#3a3025');
        gradient.addColorStop(1.0, '#4a3520');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 512);
        
        const texture = new THREE.CanvasTexture(canvas);
        const skyGeo = new THREE.SphereGeometry(500, 16, 16);
        const skyMat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide });
        const sky = new THREE.Mesh(skyGeo, skyMat);
        this.scene.add(sky);
        
        // Fog for depth
        this.scene.fog = new THREE.FogExp2(0x1a1a2e, 0.006);
    }

    createGround() {
        // Main ground plane with texture
        const size = this.mapSize * 2;
        const segments = this.quality === 'ultra' ? 128 : this.quality === 'high' ? 96 : 64;
        const geo = new THREE.PlaneGeometry(size, size, segments, segments);
        
        // Deform terrain slightly
        const vertices = geo.attributes.position.array;
        for (let i = 0; i < vertices.length; i += 3) {
            const x = vertices[i];
            const y = vertices[i + 1];
            // Create gentle hills
            vertices[i + 2] = 
                Math.sin(x * 0.02) * 2 + 
                Math.cos(y * 0.015) * 3 + 
                Math.sin(x * 0.05 + y * 0.03) * 1.2 +
                (Math.random() - 0.5) * 0.5;
            
            // Flatten center area for gameplay
            const dist = Math.sqrt(x * x + y * y);
            if (dist < 80) {
                const flatFactor = Math.max(0, 1 - dist / 80);
                vertices[i + 2] *= (1 - flatFactor * 0.8);
            }
        }
        geo.computeVertexNormals();
        
        // Ground material
        const mat = new THREE.MeshStandardMaterial({
            color: 0x3a3520,
            roughness: 0.95,
            metalness: 0.0,
            flatShading: this.quality === 'low'
        });
        
        const ground = new THREE.Mesh(geo, mat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        ground.userData.isGround = true;
        this.scene.add(ground);
        this.ground = ground;
    }

    createTerrain() {
        // Add dirt paths
        this.createPath([
            new THREE.Vector3(-100, 0.02, 0),
            new THREE.Vector3(-50, 0.02, 20),
            new THREE.Vector3(0, 0.02, 10),
            new THREE.Vector3(50, 0.02, -15),
            new THREE.Vector3(100, 0.02, 0)
        ], 5);
        
        this.createPath([
            new THREE.Vector3(0, 0.02, -80),
            new THREE.Vector3(10, 0.02, -40),
            new THREE.Vector3(-5, 0.02, 0),
            new THREE.Vector3(15, 0.02, 40),
            new THREE.Vector3(0, 0.02, 80)
        ], 4);

        // Add rocks scattered around
        for (let i = 0; i < 30; i++) {
            this.createRock(
                Utils.random(-this.mapSize, this.mapSize),
                Utils.random(-this.mapSize, this.mapSize),
                Utils.random(1, 4)
            );
        }
    }

    createPath(points, width) {
        const shape = new THREE.Shape();
        shape.moveTo(-width / 2, 0);
        shape.lineTo(width / 2, 0);
        shape.lineTo(width / 2, 1);
        shape.lineTo(-width / 2, 1);
        
        const pathGeo = new THREE.PlaneGeometry(width, 1, 1, 1);
        const pathMat = new THREE.MeshStandardMaterial({
            color: 0x4a4030,
            roughness: 1.0,
            metalness: 0
        });

        for (let i = 0; i < points.length - 1; i++) {
            const start = points[i];
            const end = points[i + 1];
            const dist = start.distanceTo(end);
            const segGeo = new THREE.PlaneGeometry(width, dist);
            const segment = new THREE.Mesh(segGeo, pathMat);
            
            const mid = new THREE.Vector3().lerpVectors(start, end, 0.5);
            segment.position.copy(mid);
            segment.position.y = 0.05;
            segment.rotation.x = -Math.PI / 2;
            segment.rotation.z = -Math.atan2(end.z - start.z, end.x - start.x) + Math.PI / 2;
            segment.receiveShadow = true;
            this.scene.add(segment);
        }
    }

    createRock(x, z, size) {
        const segments = Math.max(4, Math.floor(size * 2));
        const geo = new THREE.DodecahedronGeometry(size, 1);
        
        // Deform to look natural
        const verts = geo.attributes.position.array;
        for (let i = 0; i < verts.length; i += 3) {
            verts[i] += (Math.random() - 0.5) * size * 0.3;
            verts[i + 1] += (Math.random() - 0.5) * size * 0.3;
            verts[i + 2] += (Math.random() - 0.5) * size * 0.3;
        }
        geo.computeVertexNormals();
        
        const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.08, 0.1, 0.2 + Math.random() * 0.15),
            roughness: 0.9,
            metalness: 0.05,
            flatShading: true
        });
        
        const rock = new THREE.Mesh(geo, mat);
        rock.position.set(x, size * 0.4, z);
        rock.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.3);
        rock.castShadow = true;
        rock.receiveShadow = true;
        this.scene.add(rock);
        
        if (size > 2) {
            this.colliders.push({
                type: 'sphere',
                center: rock.position.clone(),
                radius: size * 0.8,
                object: rock
            });
            this.coverPoints.push(rock.position.clone());
        }
    }

    createBuildings() {
        const buildingConfigs = [
            // Main compound buildings
            { x: 40, z: -30, w: 20, h: 12, d: 15, floors: 2, type: 'compound' },
            { x: 60, z: -20, w: 12, h: 8, d: 10, floors: 1, type: 'small' },
            { x: 25, z: -50, w: 15, h: 10, d: 12, floors: 2, type: 'compound' },
            
            // Warehouse area
            { x: -40, z: 40, w: 25, h: 8, d: 15, floors: 1, type: 'warehouse' },
            { x: -20, z: 50, w: 18, h: 7, d: 12, floors: 1, type: 'warehouse' },
            
            // Guard towers
            { x: 70, z: 30, w: 5, h: 15, d: 5, floors: 3, type: 'tower' },
            { x: -60, z: -40, w: 5, h: 15, d: 5, floors: 3, type: 'tower' },
            
            // Scattered structures
            { x: -80, z: -20, w: 10, h: 6, d: 8, floors: 1, type: 'small' },
            { x: 80, z: 60, w: 12, h: 7, d: 10, floors: 1, type: 'small' },
            { x: -30, z: -70, w: 14, h: 9, d: 11, floors: 2, type: 'compound' },
            { x: 50, z: 50, w: 16, h: 8, d: 12, floors: 1, type: 'warehouse' },
        ];

        buildingConfigs.forEach(cfg => {
            this.createBuilding(cfg);
        });
    }

    createBuilding(config) {
        const { x, z, w, h, d, floors, type } = config;
        const group = new THREE.Group();
        
        // Wall color based on type
        const wallColor = type === 'warehouse' ? 0x5a5a5a : 
                          type === 'tower' ? 0x4a4a3a : 0x6a6050;
        
        // Main structure
        const wallMat = new THREE.MeshStandardMaterial({
            color: wallColor,
            roughness: 0.85,
            metalness: 0.05
        });
        
        const roofMat = new THREE.MeshStandardMaterial({
            color: 0x3a3a3a,
            roughness: 0.7,
            metalness: 0.1
        });

        // Walls
        const boxGeo = new THREE.BoxGeometry(w, h, d);
        const building = new THREE.Mesh(boxGeo, wallMat);
        building.position.set(0, h / 2, 0);
        building.castShadow = true;
        building.receiveShadow = true;
        group.add(building);

        // Roof
        if (type === 'warehouse') {
            // Angled roof
            const roofGeo = new THREE.CylinderGeometry(0, w * 0.52, 3, 4);
            const roof = new THREE.Mesh(roofGeo, roofMat);
            roof.position.set(0, h + 1.5, 0);
            roof.rotation.y = Math.PI / 4;
            roof.castShadow = true;
            group.add(roof);
        } else {
            // Flat roof with edge
            const roofGeo = new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5);
            const roof = new THREE.Mesh(roofGeo, roofMat);
            roof.position.set(0, h + 0.25, 0);
            roof.castShadow = true;
            group.add(roof);
        }

        // Windows
        const windowMat = new THREE.MeshStandardMaterial({
            color: 0x1a2a3a,
            roughness: 0.3,
            metalness: 0.4,
            emissive: 0x0a1520,
            emissiveIntensity: 0.3
        });
        
        const windowsPerSide = Math.max(1, Math.floor(w / 5));
        for (let f = 0; f < floors; f++) {
            const floorY = (f + 0.5) * (h / floors) + 1;
            for (let i = 0; i < windowsPerSide; i++) {
                const wx = -w / 2 + (i + 1) * (w / (windowsPerSide + 1));
                
                // Front windows
                const winGeo = new THREE.PlaneGeometry(1.5, 2);
                const win1 = new THREE.Mesh(winGeo, windowMat);
                win1.position.set(wx, floorY, d / 2 + 0.01);
                group.add(win1);
                
                // Back windows
                const win2 = new THREE.Mesh(winGeo, windowMat);
                win2.position.set(wx, floorY, -d / 2 - 0.01);
                win2.rotation.y = Math.PI;
                group.add(win2);
            }
        }

        // Door
        const doorMat = new THREE.MeshStandardMaterial({
            color: 0x3a2a1a,
            roughness: 0.8
        });
        const doorGeo = new THREE.PlaneGeometry(2, 3);
        const door = new THREE.Mesh(doorGeo, doorMat);
        door.position.set(0, 1.5, d / 2 + 0.02);
        group.add(door);

        group.position.set(x, 0, z);
        this.scene.add(group);
        this.buildings.push(group);
        
        // Collider
        this.colliders.push({
            type: 'box',
            min: new THREE.Vector3(x - w / 2 - 0.5, 0, z - d / 2 - 0.5),
            max: new THREE.Vector3(x + w / 2 + 0.5, h, z + d / 2 + 0.5),
            object: building
        });

        // Cover points around building
        const coverOffsets = [
            { dx: w / 2 + 1, dz: 0 },
            { dx: -w / 2 - 1, dz: 0 },
            { dx: 0, dz: d / 2 + 1 },
            { dx: 0, dz: -d / 2 - 1 },
            { dx: w / 2 + 1, dz: d / 2 + 1 },
            { dx: -w / 2 - 1, dz: -d / 2 - 1 },
        ];
        coverOffsets.forEach(off => {
            this.coverPoints.push(new THREE.Vector3(x + off.dx, 0, z + off.dz));
        });
    }

    createCover() {
        // Sandbag walls
        const sandbagPositions = [
            { x: 20, z: 10, rot: 0 },
            { x: -15, z: -25, rot: Math.PI / 4 },
            { x: 45, z: 15, rot: Math.PI / 2 },
            { x: -50, z: 30, rot: -Math.PI / 6 },
            { x: 30, z: -60, rot: Math.PI / 3 },
            { x: -20, z: 70, rot: 0 },
            { x: 70, z: -10, rot: Math.PI / 4 },
            { x: -70, z: -50, rot: Math.PI / 2 },
        ];

        sandbagPositions.forEach(pos => {
            this.createSandbagWall(pos.x, pos.z, pos.rot);
        });

        // Concrete barriers
        const barrierPositions = [
            { x: 10, z: -15 },
            { x: -30, z: 5 },
            { x: 55, z: -40 },
            { x: -45, z: -60 },
            { x: 35, z: 35 },
            { x: -60, z: 20 },
        ];

        barrierPositions.forEach(pos => {
            this.createBarrier(pos.x, pos.z, Math.random() * Math.PI);
        });

        // Wooden crates
        for (let i = 0; i < 20; i++) {
            const cx = Utils.random(-this.mapSize * 0.6, this.mapSize * 0.6);
            const cz = Utils.random(-this.mapSize * 0.6, this.mapSize * 0.6);
            this.createCrate(cx, cz, Utils.random(1, 2.5));
        }
    }

    createSandbagWall(x, z, rotation) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
            color: 0x8a7a5a,
            roughness: 1.0,
            metalness: 0
        });
        
        // Stack of sandbags
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 4; col++) {
                const bagGeo = new THREE.BoxGeometry(1.2, 0.5, 0.6);
                const bag = new THREE.Mesh(bagGeo, mat);
                bag.position.set(
                    col * 1.1 - 1.65,
                    row * 0.45 + 0.25,
                    (row % 2) * 0.1
                );
                bag.scale.set(
                    1 + (Math.random() - 0.5) * 0.1,
                    1 + (Math.random() - 0.5) * 0.15,
                    1 + (Math.random() - 0.5) * 0.1
                );
                bag.castShadow = true;
                bag.receiveShadow = true;
                group.add(bag);
            }
        }
        
        group.position.set(x, 0, z);
        group.rotation.y = rotation;
        this.scene.add(group);
        
        this.colliders.push({
            type: 'box',
            min: new THREE.Vector3(x - 3, 0, z - 1),
            max: new THREE.Vector3(x + 3, 1.5, z + 1),
            object: group
        });
        this.coverPoints.push(new THREE.Vector3(x, 0, z));
    }

    createBarrier(x, z, rotation) {
        const geo = new THREE.BoxGeometry(3, 1.2, 0.5);
        const mat = new THREE.MeshStandardMaterial({
            color: 0x888888,
            roughness: 0.7,
            metalness: 0.1
        });
        const barrier = new THREE.Mesh(geo, mat);
        barrier.position.set(x, 0.6, z);
        barrier.rotation.y = rotation;
        barrier.castShadow = true;
        barrier.receiveShadow = true;
        this.scene.add(barrier);
        
        this.colliders.push({
            type: 'box',
            min: new THREE.Vector3(x - 1.8, 0, z - 0.5),
            max: new THREE.Vector3(x + 1.8, 1.2, z + 0.5),
            object: barrier
        });
        this.coverPoints.push(new THREE.Vector3(x, 0, z));
    }

    createCrate(x, z, size) {
        const geo = new THREE.BoxGeometry(size, size, size);
        const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.08, 0.4, 0.25 + Math.random() * 0.1),
            roughness: 0.9,
            metalness: 0
        });
        const crate = new THREE.Mesh(geo, mat);
        crate.position.set(x, size / 2, z);
        crate.rotation.y = Math.random() * Math.PI;
        crate.castShadow = true;
        crate.receiveShadow = true;
        this.scene.add(crate);

        // Metal bands on crate
        const bandMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.5, metalness: 0.3 });
        [-0.3, 0.3].forEach(offset => {
            const bandGeo = new THREE.BoxGeometry(size + 0.05, 0.08, size + 0.05);
            const band = new THREE.Mesh(bandGeo, bandMat);
            band.position.y = offset * size;
            crate.add(band);
        });
        
        this.colliders.push({
            type: 'box',
            min: new THREE.Vector3(x - size / 2, 0, z - size / 2),
            max: new THREE.Vector3(x + size / 2, size, z + size / 2),
            object: crate
        });
    }

    createVegetation() {
        // Dead/sparse trees
        for (let i = 0; i < 40; i++) {
            const tx = Utils.random(-this.mapSize * 0.9, this.mapSize * 0.9);
            const tz = Utils.random(-this.mapSize * 0.9, this.mapSize * 0.9);
            
            // Avoid placing on buildings
            let tooClose = false;
            for (const c of this.colliders) {
                if (c.type === 'box') {
                    if (tx > c.min.x - 3 && tx < c.max.x + 3 && tz > c.min.z - 3 && tz < c.max.z + 3) {
                        tooClose = true;
                        break;
                    }
                }
            }
            if (tooClose) continue;
            
            this.createTree(tx, tz);
        }

        // Bushes / grass clumps
        for (let i = 0; i < 80; i++) {
            const bx = Utils.random(-this.mapSize * 0.8, this.mapSize * 0.8);
            const bz = Utils.random(-this.mapSize * 0.8, this.mapSize * 0.8);
            this.createBush(bx, bz);
        }
    }

    createTree(x, z) {
        const group = new THREE.Group();
        const height = Utils.random(6, 14);
        
        // Trunk
        const trunkGeo = new THREE.CylinderGeometry(0.15, 0.3, height, 6);
        const trunkMat = new THREE.MeshStandardMaterial({
            color: 0x4a3520,
            roughness: 0.95,
            metalness: 0
        });
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = height / 2;
        trunk.castShadow = true;
        group.add(trunk);
        
        // Sparse foliage (some trees are dead)
        if (Math.random() > 0.3) {
            const leafColor = new THREE.Color().setHSL(
                Utils.random(0.2, 0.35),
                Utils.random(0.15, 0.35),
                Utils.random(0.15, 0.25)
            );
            const leafMat = new THREE.MeshStandardMaterial({
                color: leafColor,
                roughness: 0.9,
                metalness: 0,
                flatShading: true
            });
            
            for (let i = 0; i < 3; i++) {
                const leafSize = Utils.random(2, 4);
                const leafGeo = new THREE.DodecahedronGeometry(leafSize, 0);
                const leaf = new THREE.Mesh(leafGeo, leafMat);
                leaf.position.set(
                    (Math.random() - 0.5) * 2,
                    height - 1 + i * 1.5,
                    (Math.random() - 0.5) * 2
                );
                leaf.castShadow = true;
                group.add(leaf);
            }
        }
        
        // Add some branches to dead trees
        for (let i = 0; i < Utils.randomInt(2, 4); i++) {
            const branchGeo = new THREE.CylinderGeometry(0.03, 0.08, Utils.random(2, 4), 4);
            const branch = new THREE.Mesh(branchGeo, new THREE.MeshStandardMaterial({ color: 0x3a2a15, roughness: 1 }));
            const by = Utils.random(height * 0.4, height * 0.8);
            const angle = Math.random() * Math.PI * 2;
            branch.position.set(Math.cos(angle) * 0.8, by, Math.sin(angle) * 0.8);
            branch.rotation.z = Math.random() * 0.8 - 0.4;
            branch.rotation.x = Math.random() * 0.5;
            group.add(branch);
        }

        group.position.set(x, 0, z);
        this.scene.add(group);
        
        this.colliders.push({
            type: 'sphere',
            center: new THREE.Vector3(x, 0, z),
            radius: 0.5,
            object: group
        });
    }

    createBush(x, z) {
        const size = Utils.random(0.5, 1.5);
        const geo = new THREE.DodecahedronGeometry(size, 0);
        const verts = geo.attributes.position.array;
        for (let i = 0; i < verts.length; i += 3) {
            verts[i] += (Math.random() - 0.5) * size * 0.4;
            verts[i + 1] = Math.max(0, verts[i + 1]) * 0.7;
            verts[i + 2] += (Math.random() - 0.5) * size * 0.4;
        }
        geo.computeVertexNormals();
        
        const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(Utils.random(0.2, 0.35), 0.3, Utils.random(0.12, 0.2)),
            roughness: 1.0,
            metalness: 0,
            flatShading: true
        });
        const bush = new THREE.Mesh(geo, mat);
        bush.position.set(x, size * 0.3, z);
        bush.castShadow = true;
        this.scene.add(bush);
    }

    createProps() {
        // Barrels
        const barrelPositions = [
            { x: 35, z: -25 }, { x: 37, z: -24 }, { x: -42, z: 35 },
            { x: -38, z: 38 }, { x: 55, z: -35 }, { x: 22, z: -48 },
            { x: -65, z: -35 }, { x: 72, z: 25 }, { x: -25, z: -72 },
        ];
        
        barrelPositions.forEach(pos => {
            this.createBarrel(pos.x, pos.z);
        });

        // Vehicles (destroyed)
        this.createVehicle(15, -35, Math.PI / 6);
        this.createVehicle(-55, -15, Math.PI / 2);
        this.createVehicle(65, 45, -Math.PI / 4);

        // Fences/walls
        this.createFenceLine(-80, -80, 80, -80);
        this.createFenceLine(80, -80, 80, 80);
    }

    createBarrel(x, z) {
        const geo = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 8);
        const isRusted = Math.random() > 0.5;
        const mat = new THREE.MeshStandardMaterial({
            color: isRusted ? 0x6a4030 : 0x2a5a2a,
            roughness: 0.8,
            metalness: 0.2
        });
        const barrel = new THREE.Mesh(geo, mat);
        barrel.position.set(x, 0.6, z);
        if (Math.random() > 0.7) {
            barrel.rotation.x = Utils.random(0.1, 0.4);
            barrel.position.y = 0.45;
        }
        barrel.castShadow = true;
        barrel.receiveShadow = true;
        this.scene.add(barrel);
        
        this.colliders.push({
            type: 'sphere',
            center: new THREE.Vector3(x, 0, z),
            radius: 0.7,
            object: barrel
        });
    }

    createVehicle(x, z, rot) {
        const group = new THREE.Group();
        
        // Body
        const bodyGeo = new THREE.BoxGeometry(5, 1.5, 2.5);
        const bodyMat = new THREE.MeshStandardMaterial({
            color: 0x4a5a3a,
            roughness: 0.85,
            metalness: 0.15
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 1;
        body.castShadow = true;
        group.add(body);
        
        // Cabin
        const cabinGeo = new THREE.BoxGeometry(2.5, 1, 2.3);
        const cabin = new THREE.Mesh(cabinGeo, bodyMat);
        cabin.position.set(-0.5, 2, 0);
        cabin.castShadow = true;
        group.add(cabin);
        
        // Wheels
        const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 8);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9, metalness: 0 });
        [[-1.5, -1.3], [-1.5, 1.3], [1.5, -1.3], [1.5, 1.3]].forEach(([wx, wz]) => {
            const wheel = new THREE.Mesh(wheelGeo, wheelMat);
            wheel.position.set(wx, 0.5, wz);
            wheel.rotation.x = Math.PI / 2;
            group.add(wheel);
        });

        group.position.set(x, 0, z);
        group.rotation.y = rot;
        this.scene.add(group);
        
        this.colliders.push({
            type: 'box',
            min: new THREE.Vector3(x - 3, 0, z - 2),
            max: new THREE.Vector3(x + 3, 2.5, z + 2),
            object: group
        });
        
        this.coverPoints.push(new THREE.Vector3(x + 3, 0, z));
        this.coverPoints.push(new THREE.Vector3(x - 3, 0, z));
    }

    createFenceLine(x1, z1, x2, z2) {
        const dist = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
        const posts = Math.floor(dist / 8);
        const angle = Math.atan2(z2 - z1, x2 - x1);
        
        const postMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9, metalness: 0 });
        const wireMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.5, metalness: 0.3 });
        
        for (let i = 0; i <= posts; i++) {
            const t = i / posts;
            const px = x1 + (x2 - x1) * t;
            const pz = z1 + (z2 - z1) * t;
            
            // Post
            const postGeo = new THREE.CylinderGeometry(0.1, 0.1, 2.5, 4);
            const post = new THREE.Mesh(postGeo, postMat);
            post.position.set(px, 1.25, pz);
            post.castShadow = true;
            this.scene.add(post);
            
            // Wire between posts
            if (i < posts) {
                const nextT = (i + 1) / posts;
                const nx = x1 + (x2 - x1) * nextT;
                const nz = z1 + (z2 - z1) * nextT;
                const wireDist = Math.sqrt((nx - px) ** 2 + (nz - pz) ** 2);
                
                [0.8, 1.5, 2.2].forEach(h => {
                    const wireGeo = new THREE.CylinderGeometry(0.02, 0.02, wireDist, 2);
                    const wire = new THREE.Mesh(wireGeo, wireMat);
                    wire.position.set((px + nx) / 2, h, (pz + nz) / 2);
                    wire.rotation.z = Math.PI / 2;
                    wire.rotation.y = -angle;
                    this.scene.add(wire);
                });
            }
        }
    }

    createLighting() {
        // Ambient light - dim
        const ambient = new THREE.AmbientLight(0x2a2a3a, 0.4);
        this.scene.add(ambient);
        
        // Directional light - moonlight effect
        const dirLight = new THREE.DirectionalLight(0x8888aa, 0.6);
        dirLight.position.set(-50, 80, -30);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = this.quality === 'ultra' ? 4096 : this.quality === 'high' ? 2048 : 1024;
        dirLight.shadow.mapSize.height = dirLight.shadow.mapSize.width;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 300;
        dirLight.shadow.camera.left = -120;
        dirLight.shadow.camera.right = 120;
        dirLight.shadow.camera.top = 120;
        dirLight.shadow.camera.bottom = -120;
        dirLight.shadow.bias = -0.001;
        this.scene.add(dirLight);
        this.dirLight = dirLight;

        // Warm fill light from opposite side (sunset residual)
        const fillLight = new THREE.DirectionalLight(0xaa6633, 0.2);
        fillLight.position.set(40, 30, 50);
        this.scene.add(fillLight);

        // Point lights near buildings (camp fires / lights)
        const lightPositions = [
            { x: 40, z: -30, color: 0xff6622, intensity: 0.8 },
            { x: -40, z: 40, color: 0xffaa44, intensity: 0.5 },
            { x: 25, z: -50, color: 0xff8833, intensity: 0.4 },
            { x: 70, z: 30, color: 0xff4422, intensity: 0.6 },
        ];

        lightPositions.forEach(lp => {
            const light = new THREE.PointLight(lp.color, lp.intensity, 30);
            light.position.set(lp.x, 4, lp.z);
            if (this.quality !== 'low') {
                light.castShadow = true;
                light.shadow.mapSize.width = 512;
                light.shadow.mapSize.height = 512;
            }
            this.scene.add(light);
        });

        // Hemisphere light for sky/ground color blending
        const hemiLight = new THREE.HemisphereLight(0x3a3a5a, 0x2a2a1a, 0.3);
        this.scene.add(hemiLight);
    }

    generatePatrolPoints() {
        // Generate patrol routes around buildings and key areas
        const routes = [
            // Around main compound
            [
                new THREE.Vector3(30, 0, -20),
                new THREE.Vector3(50, 0, -20),
                new THREE.Vector3(50, 0, -40),
                new THREE.Vector3(30, 0, -40)
            ],
            // Around warehouses
            [
                new THREE.Vector3(-50, 0, 30),
                new THREE.Vector3(-30, 0, 30),
                new THREE.Vector3(-30, 0, 55),
                new THREE.Vector3(-50, 0, 55)
            ],
            // Perimeter
            [
                new THREE.Vector3(60, 0, 20),
                new THREE.Vector3(80, 0, 40),
                new THREE.Vector3(60, 0, 60),
                new THREE.Vector3(40, 0, 40)
            ],
            // Central area
            [
                new THREE.Vector3(-10, 0, -10),
                new THREE.Vector3(20, 0, -10),
                new THREE.Vector3(20, 0, 20),
                new THREE.Vector3(-10, 0, 20)
            ],
            // South area
            [
                new THREE.Vector3(-40, 0, -60),
                new THREE.Vector3(-20, 0, -60),
                new THREE.Vector3(-20, 0, -80),
                new THREE.Vector3(-40, 0, -80)
            ],
        ];
        this.patrolPoints = routes;
    }

    generateSpawnPoints() {
        this.spawnPoints = [
            new THREE.Vector3(50, 0, -25),
            new THREE.Vector3(35, 0, -45),
            new THREE.Vector3(65, 0, -15),
            new THREE.Vector3(-35, 0, 45),
            new THREE.Vector3(-25, 0, 55),
            new THREE.Vector3(-55, 0, 35),
            new THREE.Vector3(75, 0, 35),
            new THREE.Vector3(-55, 0, -35),
            new THREE.Vector3(85, 0, 55),
            new THREE.Vector3(-25, 0, -65),
            new THREE.Vector3(55, 0, 45),
            new THREE.Vector3(-70, 0, -45),
            new THREE.Vector3(30, 0, 30),
            new THREE.Vector3(-15, 0, -30),
            new THREE.Vector3(60, 0, 10),
        ];
    }

    getHeightAt(x, z) {
        // Approximate terrain height
        return Math.sin(x * 0.02) * 2 + Math.cos(z * 0.015) * 3 + 
               Math.sin(x * 0.05 + z * 0.03) * 1.2;
    }

    checkCollision(position, radius) {
        for (const collider of this.colliders) {
            if (collider.type === 'box') {
                const expanded = {
                    min: new THREE.Vector3(
                        collider.min.x - radius,
                        collider.min.y,
                        collider.min.z - radius
                    ),
                    max: new THREE.Vector3(
                        collider.max.x + radius,
                        collider.max.y,
                        collider.max.z + radius
                    )
                };
                if (position.x >= expanded.min.x && position.x <= expanded.max.x &&
                    position.z >= expanded.min.z && position.z <= expanded.max.z) {
                    return collider;
                }
            } else if (collider.type === 'sphere') {
                const dx = position.x - collider.center.x;
                const dz = position.z - collider.center.z;
                const dist = Math.sqrt(dx * dx + dz * dz);
                if (dist < collider.radius + radius) {
                    return collider;
                }
            }
        }
        return null;
    }

    getNearestCoverPoint(position, maxDist) {
        let nearest = null;
        let nearestDist = maxDist || Infinity;
        
        for (const point of this.coverPoints) {
            const dist = Utils.distance2D(position, point);
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = point;
            }
        }
        return nearest;
    }
}
