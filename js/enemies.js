// ============================================
// SHADOW STRIKE - Zombie Enemy AI System
// Multiple zombie types with horde AI behavior
// ============================================

const ZOMBIE_TYPES = {
    walker: {
        name: 'Walker',
        health: 80,
        speed: 1.8,
        runSpeed: 3.0,
        damage: 10,
        attackRange: 3.0,
        attackRate: 1.5,
        detectionRange: 40,
        bodyColor: 0x4a6a3a,
        headColor: 0x6a8a5a,
        limbColor: 0x3a5a2a,
        points: 100,
        xpValue: 10,
        scale: 1.0,
        dropChance: 0.1
    },
    runner: {
        name: 'Runner',
        health: 50,
        speed: 5.5,
        runSpeed: 8.0,
        damage: 8,
        attackRange: 2.5,
        attackRate: 0.8,
        detectionRange: 55,
        bodyColor: 0x7a4a3a,
        headColor: 0x9a6a5a,
        limbColor: 0x5a3a2a,
        points: 150,
        xpValue: 15,
        scale: 0.9,
        dropChance: 0.15
    },
    brute: {
        name: 'Brute',
        health: 350,
        speed: 1.2,
        runSpeed: 2.0,
        damage: 25,
        attackRange: 4.0,
        attackRate: 2.0,
        detectionRange: 35,
        bodyColor: 0x3a3a4a,
        headColor: 0x5a5a4a,
        limbColor: 0x2a2a3a,
        points: 300,
        xpValue: 30,
        scale: 1.5,
        dropChance: 0.25
    },
    spitter: {
        name: 'Spitter',
        health: 60,
        speed: 2.2,
        runSpeed: 3.5,
        damage: 12,
        attackRange: 30,
        attackRate: 2.5,
        detectionRange: 50,
        bodyColor: 0x3a7a3a,
        headColor: 0x5aaa5a,
        limbColor: 0x2a5a2a,
        points: 200,
        xpValue: 20,
        scale: 1.0,
        dropChance: 0.15,
        isRanged: true,
        projectileSpeed: 15
    },
    exploder: {
        name: 'Exploder',
        health: 40,
        speed: 3.5,
        runSpeed: 5.0,
        damage: 40,
        attackRange: 5.0,
        attackRate: 0,
        detectionRange: 45,
        bodyColor: 0x8a4a2a,
        headColor: 0xaa6a3a,
        limbColor: 0x6a3a1a,
        points: 250,
        xpValue: 25,
        scale: 1.1,
        dropChance: 0.2,
        explosionRadius: 8,
        isExploder: true
    }
};

class Zombie {
    constructor(scene, position, type, id) {
        this.scene = scene;
        this.id = id;
        this.alive = true;
        this.type = type;
        const config = ZOMBIE_TYPES[type];

        this.health = config.health;
        this.maxHealth = config.health;
        this.position = position.clone();
        this.rotation = Math.random() * Math.PI * 2;

        this.state = 'wander';
        this.previousState = this.state;

        this.speed = config.speed;
        this.runSpeed = config.runSpeed;
        this.turnSpeed = type === 'runner' ? 5.0 : 3.0;
        this.velocity = new THREE.Vector3();
        this.wanderTarget = null;
        this.wanderTimer = 0;

        this.detectionRange = config.detectionRange;
        this.attackRange = config.attackRange;
        this.damage = config.damage;
        this.attackRate = config.attackRate;
        this.attackTimer = 0;
        this.isAttacking = false;
        this.attackAnimTimer = 0;

        this.isRanged = config.isRanged || false;
        this.projectileSpeed = config.projectileSpeed || 0;

        this.isExploder = config.isExploder || false;
        this.explosionRadius = config.explosionRadius || 0;
        this.isExploding = false;
        this.explodeTimer = 0;

        this.points = config.points;
        this.xpValue = config.xpValue;
        this.dropChance = config.dropChance;
        this.scale = config.scale;

        this.animTime = Math.random() * 10;
        this.walkCycle = 0;
        this.deathTimer = 0;
        this.hitFlashTimer = 0;

        this.hordeOffset = new THREE.Vector3(
            (Math.random() - 0.5) * 6, 0, (Math.random() - 0.5) * 6
        );

        this.staggerTimer = 0;
        this.isStaggered = false;

        this.mesh = null;
        this.createMesh(config);
    }

    createMesh(config) {
        const group = new THREE.Group();
        const s = this.scale;

        const bodyGeo = new THREE.BoxGeometry(0.8 * s, 1.2 * s, 0.5 * s);
        const bodyMat = new THREE.MeshStandardMaterial({
            color: config.bodyColor,
            roughness: 0.95,
            metalness: 0.0,
            emissive: this.isExploder ? 0x331100 : (this.isRanged ? 0x002200 : 0x000000),
            emissiveIntensity: this.isExploder ? 0.3 : (this.isRanged ? 0.2 : 0)
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 1.4 * s;
        body.castShadow = true;
        group.add(body);
        this.bodyMesh = body;

        const headGeo = new THREE.SphereGeometry(0.25 * s, 8, 8);
        const headMat = new THREE.MeshStandardMaterial({
            color: config.headColor, roughness: 0.85, metalness: 0
        });
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 2.3 * s;
        head.castShadow = true;
        group.add(head);
        this.headMesh = head;

        const eyeGeo = new THREE.SphereGeometry(0.04 * s, 6, 6);
        const eyeColor = this.isExploder ? 0xff4400 : (this.isRanged ? 0x00ff44 : 0xffcc00);
        const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor, transparent: true, opacity: 0.9 });
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.08 * s, 2.35 * s, 0.22 * s);
        group.add(leftEye);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.08 * s, 2.35 * s, 0.22 * s);
        group.add(rightEye);
        this.leftEye = leftEye;
        this.rightEye = rightEye;

        const legGeo = new THREE.BoxGeometry(0.25 * s, 0.8 * s, 0.3 * s);
        const legMat = new THREE.MeshStandardMaterial({ color: config.limbColor, roughness: 0.9, metalness: 0 });
        this.leftLeg = new THREE.Mesh(legGeo, legMat);
        this.leftLeg.position.set(-0.2 * s, 0.4 * s, 0);
        this.leftLeg.castShadow = true;
        group.add(this.leftLeg);
        this.rightLeg = new THREE.Mesh(legGeo, legMat);
        this.rightLeg.position.set(0.2 * s, 0.4 * s, 0);
        this.rightLeg.castShadow = true;
        group.add(this.rightLeg);

        const armGeo = new THREE.BoxGeometry(0.2 * s, 0.7 * s, 0.25 * s);
        const armMat = new THREE.MeshStandardMaterial({ color: config.limbColor, roughness: 0.9, metalness: 0 });
        this.leftArm = new THREE.Mesh(armGeo, armMat);
        this.leftArm.position.set(-0.55 * s, 1.5 * s, 0.15 * s);
        this.leftArm.rotation.x = -0.5;
        this.leftArm.castShadow = true;
        group.add(this.leftArm);
        this.rightArm = new THREE.Mesh(armGeo, armMat);
        this.rightArm.position.set(0.55 * s, 1.5 * s, 0.15 * s);
        this.rightArm.rotation.x = -0.5;
        this.rightArm.castShadow = true;
        group.add(this.rightArm);

        if (this.type === 'brute') {
            const shoulderGeo = new THREE.BoxGeometry(1.2 * s, 0.4 * s, 0.6 * s);
            const shoulder = new THREE.Mesh(shoulderGeo, bodyMat);
            shoulder.position.y = 2.05 * s;
            shoulder.castShadow = true;
            group.add(shoulder);
        }

        if (this.isExploder) {
            const bellyGeo = new THREE.SphereGeometry(0.45 * s, 8, 8);
            const bellyMat = new THREE.MeshStandardMaterial({
                color: 0xff6622, emissive: 0xff4400,
                emissiveIntensity: 0.5, transparent: true, opacity: 0.8
            });
            const belly = new THREE.Mesh(bellyGeo, bellyMat);
            belly.position.y = 1.3 * s;
            belly.position.z = 0.15 * s;
            group.add(belly);
            this.bellyMesh = belly;
        }

        if (this.isRanged) {
            const sacGeo = new THREE.SphereGeometry(0.3 * s, 8, 8);
            const sacMat = new THREE.MeshStandardMaterial({
                color: 0x44cc44, emissive: 0x22aa22,
                emissiveIntensity: 0.3, transparent: true, opacity: 0.7
            });
            const sac = new THREE.Mesh(sacGeo, sacMat);
            sac.position.set(0, 1.6 * s, -0.35 * s);
            group.add(sac);
        }

        const hpBgGeo = new THREE.PlaneGeometry(1.0 * s, 0.08 * s);
        const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
        const hpBg = new THREE.Mesh(hpBgGeo, hpBgMat);
        hpBg.position.y = 2.8 * s;
        group.add(hpBg);

        const hpFillGeo = new THREE.PlaneGeometry(1.0 * s, 0.08 * s);
        const hpColor = this.isExploder ? 0xff6622 : (this.isRanged ? 0x44cc44 : (this.type === 'brute' ? 0x8844ff : 0xff3333));
        const hpFillMat = new THREE.MeshBasicMaterial({ color: hpColor, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
        this.hpFillMesh = new THREE.Mesh(hpFillGeo, hpFillMat);
        this.hpFillMesh.position.y = 2.8 * s;
        group.add(this.hpFillMesh);
        this.hpBarWidth = 1.0 * s;

        group.position.copy(this.position);
        group.rotation.y = this.rotation;
        this.mesh = group;
        this.scene.add(group);
    }

    takeDamage(amount, isHeadshot, attackerPos) {
        if (!this.alive) return;
        this.health -= amount;
        this.hitFlashTimer = 0.15;

        const flashMat = new THREE.MeshStandardMaterial({
            color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.8
        });
        const origMat = this.bodyMesh.material;
        this.bodyMesh.material = flashMat;
        setTimeout(() => { if (this.bodyMesh) this.bodyMesh.material = origMat; }, 100);

        if (amount > 50 && this.type !== 'brute') {
            this.isStaggered = true;
            this.staggerTimer = 0.5;
        }

        const hpRatio = Math.max(0, this.health / this.maxHealth);
        if (this.hpFillMesh) {
            this.hpFillMesh.scale.x = hpRatio;
            this.hpFillMesh.position.x = -(this.hpBarWidth * (1 - hpRatio)) / 2;
        }

        if (this.health <= 0) {
            this.die(isHeadshot);
        } else {
            this.state = 'chase';
        }
    }

    die(isHeadshot) {
        this.alive = false;
        this.state = 'dead';
        this.deathTimer = 0;
        audioManager.playZombieDeath();

        if (this.isExploder && !this.isExploding) {
            this.isExploding = true;
            this.explodeTimer = 0.5;
            return;
        }

        if (isHeadshot) {
            this.headMesh.material = new THREE.MeshStandardMaterial({
                color: 0x4a2020, roughness: 0.9, metalness: 0
            });
            this.deathVelocity = new THREE.Vector3(
                (Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3
            );
        } else {
            this.deathVelocity = new THREE.Vector3(
                (Math.random() - 0.5), 0.5, (Math.random() - 0.5)
            );
        }
    }

    update(dt, playerPos, terrainManager) {
        if (!this.mesh) return null;
        this.animTime += dt;

        if (this.isExploding) {
            this.explodeTimer -= dt;
            if (this.bellyMesh) {
                this.bellyMesh.material.emissiveIntensity = 1.0 + Math.sin(this.animTime * 30) * 0.5;
                this.bellyMesh.scale.setScalar(1 + (0.5 - this.explodeTimer) * 0.5);
            }
            if (this.explodeTimer <= 0) {
                this.alive = false;
                this.state = 'dead';
                // Remove mesh
                if (this.mesh) {
                    this.mesh.traverse(child => {
                        if (child.geometry) child.geometry.dispose();
                        if (child.material) child.material.dispose();
                    });
                    this.mesh.parent?.remove(this.mesh);
                    this.mesh = null;
                }
                return { type: 'explosion', hit: true, position: this.position.clone(), radius: this.explosionRadius, damage: this.damage, from: this.position.clone() };
            }
            this.mesh.position.copy(this.position);
            return null;
        }

        if (this.state === 'dead') {
            this.updateDeath(dt);
            return null;
        }

        if (this.isStaggered) {
            this.staggerTimer -= dt;
            if (this.staggerTimer <= 0) this.isStaggered = false;
            this.walkCycle *= 0.8;
            this.mesh.position.copy(this.position);
            this.mesh.rotation.y = this.rotation;
            return null;
        }

        const distToPlayer = Utils.distance2D(this.position, playerPos);
        const dirToPlayer = new THREE.Vector3(
            playerPos.x - this.position.x, 0, playerPos.z - this.position.z
        ).normalize();
        const angleToPlayer = Math.atan2(dirToPlayer.x, dirToPlayer.z);

        let result = null;
        switch (this.state) {
            case 'idle':
                if (distToPlayer < this.detectionRange) {
                    this.state = 'chase';
                    audioManager.playZombieAlert();
                }
                break;
            case 'wander':
                this.updateWander(dt, distToPlayer);
                break;
            case 'chase':
                result = this.updateChase(dt, playerPos, distToPlayer, dirToPlayer, angleToPlayer, terrainManager);
                break;
            case 'attack':
                result = this.updateAttack(dt, playerPos, distToPlayer, angleToPlayer);
                break;
        }

        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.rotation;
        this.updateAnimation(dt);

        if (this.leftEye && this.rightEye) {
            const glow = 0.7 + Math.sin(this.animTime * 3) * 0.3;
            this.leftEye.material.opacity = glow;
            this.rightEye.material.opacity = glow;
        }

        return result;
    }

    updateWander(dt, distToPlayer) {
        if (distToPlayer < this.detectionRange) {
            this.state = 'chase';
            audioManager.playZombieAlert();
            return;
        }

        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0 || !this.wanderTarget) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Utils.random(10, 30);
            this.wanderTarget = new THREE.Vector3(
                this.position.x + Math.cos(angle) * dist, 0,
                this.position.z + Math.sin(angle) * dist
            );
            this.wanderTimer = Utils.random(3, 8);
        }

        const dir = new THREE.Vector3(
            this.wanderTarget.x - this.position.x, 0,
            this.wanderTarget.z - this.position.z
        );
        const dist = dir.length();

        if (dist > 2) {
            dir.normalize();
            const targetAngle = Math.atan2(dir.x, dir.z);
            this.rotation = this.lerpAngle(this.rotation, targetAngle, dt * this.turnSpeed * 0.5);
            const moveDir = new THREE.Vector3(Math.sin(this.rotation), 0, Math.cos(this.rotation));
            this.position.add(moveDir.multiplyScalar(this.speed * 0.5 * dt));
            this.walkCycle += dt * 3;
        } else {
            this.wanderTarget = null;
        }

        if (Math.random() < 0.002) audioManager.playZombieGroan();
    }

    updateChase(dt, playerPos, distToPlayer, dirToPlayer, angleToPlayer, terrainManager) {
        this.rotation = this.lerpAngle(this.rotation, angleToPlayer, dt * this.turnSpeed);

        const targetPos = playerPos.clone().add(this.hordeOffset);
        const useSpeed = distToPlayer < 20 ? this.runSpeed : this.speed;
        const moveDir = new THREE.Vector3(Math.sin(this.rotation), 0, Math.cos(this.rotation));
        const newPos = this.position.clone().add(moveDir.multiplyScalar(useSpeed * dt));

        if (!terrainManager || !terrainManager.checkCollision(newPos, 0.5)) {
            this.position.copy(newPos);
        }

        this.walkCycle += dt * (distToPlayer < 20 ? 10 : 6);

        if (distToPlayer < this.attackRange) {
            if (this.isExploder) {
                this.isExploding = true;
                this.explodeTimer = 0.5;
                audioManager.playZombieAlert();
                return null;
            }
            this.state = 'attack';
            this.attackTimer = 0;
        }

        if (Math.random() < 0.005) audioManager.playZombieGroan();

        if (this.isRanged && distToPlayer < this.attackRange && distToPlayer > 5) {
            this.attackTimer += dt;
            if (this.attackTimer >= this.attackRate) {
                this.attackTimer = 0;
                audioManager.playZombieSpit();
                return {
                    type: 'projectile',
                    from: this.position.clone(),
                    to: playerPos.clone(),
                    damage: this.damage,
                    speed: this.projectileSpeed
                };
            }
        }

        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.rotation;
        this.updateAnimation(dt);
        return null;
    }

    updateAttack(dt, playerPos, distToPlayer, angleToPlayer) {
        this.rotation = this.lerpAngle(this.rotation, angleToPlayer, dt * this.turnSpeed * 2);
        this.attackTimer += dt;
        this.isAttacking = true;
        this.attackAnimTimer += dt;

        if (this.leftArm) this.leftArm.rotation.x = -1.2 + Math.sin(this.attackAnimTimer * 10) * 0.5;
        if (this.rightArm) this.rightArm.rotation.x = -1.2 - Math.sin(this.attackAnimTimer * 10) * 0.5;

        if (this.attackTimer >= this.attackRate) {
            this.attackTimer = 0;
            this.isAttacking = false;
            this.attackAnimTimer = 0;

            if (distToPlayer < this.attackRange + 1) {
                audioManager.playZombieAttack();
                this.mesh.position.copy(this.position);
                this.mesh.rotation.y = this.rotation;
                return { type: 'melee', hit: true, damage: this.damage, from: this.position.clone() };
            }
        }

        if (distToPlayer > this.attackRange + 3) {
            this.state = 'chase';
            this.isAttacking = false;
            this.attackAnimTimer = 0;
        }

        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.rotation;
        return null;
    }

    updateDeath(dt) {
        this.deathTimer += dt;
        if (this.deathTimer < 0.8) {
            if (this.deathVelocity) {
                this.deathVelocity.y -= 9.8 * dt;
                this.mesh.position.y += this.deathVelocity.y * dt;
                this.mesh.position.x += this.deathVelocity.x * dt;
                this.mesh.position.z += this.deathVelocity.z * dt;
            }
            this.mesh.rotation.x += dt * 3;
            this.mesh.rotation.z += dt * 1.5;
            if (this.mesh.position.y < 0) {
                this.mesh.position.y = 0;
                if (this.deathVelocity) {
                    this.deathVelocity.y = 0;
                    this.deathVelocity.x *= 0.5;
                    this.deathVelocity.z *= 0.5;
                }
            }
        } else {
            this.mesh.rotation.x = Math.PI / 2;
            this.mesh.position.y = 0.3;
        }

        if (this.deathTimer > 6) {
            this.mesh.traverse(child => {
                if (child.material) {
                    child.material.transparent = true;
                    child.material.opacity = Math.max(0, 1 - (this.deathTimer - 6) / 2);
                }
            });
            if (this.deathTimer > 8) {
                this.scene.remove(this.mesh);
                this.mesh = null;
            }
        }
    }

    updateAnimation(dt) {
        if (!this.alive) return;
        const walkAmount = Math.sin(this.walkCycle);
        const zombieShuffle = this.type === 'walker' || this.type === 'brute';

        if (this.leftLeg) this.leftLeg.rotation.x = walkAmount * (zombieShuffle ? 0.2 : 0.4);
        if (this.rightLeg) this.rightLeg.rotation.x = -walkAmount * (zombieShuffle ? 0.2 : 0.4);

        if (!this.isAttacking) {
            if (this.leftArm) {
                this.leftArm.rotation.x = -0.5 + Math.sin(this.animTime * 1.5) * 0.15;
                this.leftArm.rotation.z = 0.1;
            }
            if (this.rightArm) {
                this.rightArm.rotation.x = -0.5 - Math.sin(this.animTime * 1.3) * 0.15;
                this.rightArm.rotation.z = -0.1;
            }
        }

        if (this.bodyMesh && this.walkCycle > 0.1) {
            this.bodyMesh.rotation.z = Math.sin(this.walkCycle * 0.5) * (zombieShuffle ? 0.08 : 0.03);
            this.bodyMesh.position.y = (1.4 * this.scale) + Math.abs(Math.sin(this.walkCycle * 2)) * 0.05;
        }

        if (this.headMesh) {
            this.headMesh.rotation.z = Math.sin(this.animTime * 2) * 0.05;
            this.headMesh.rotation.x = Math.sin(this.animTime * 1.7) * 0.03;
        }
    }

    lerpAngle(a, b, t) {
        let diff = b - a;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return a + diff * Math.min(1, t);
    }

    alertNearbyZombies(zombies, playerPos) {
        for (const other of zombies) {
            if (other === this || !other.alive) continue;
            const dist = Utils.distance2D(this.position, other.position);
            if (dist < 30) {
                if (other.state === 'wander' || other.state === 'idle') {
                    other.state = 'chase';
                }
            }
        }
    }
}

// ============================================
// Enemy Manager - Zombie Horde Edition
// ============================================

class EnemyManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this.maxEnemies = 50;
        this.enemyIdCounter = 0;
        this.wave = 0;
        this.enemiesPerWave = 8;
        this.allWaveEnemiesDead = false;
        this.totalKills = 0;
        this.totalHeadshots = 0;
        this.longestShot = 0;
        this.projectiles = [];
    }

    getZombieTypesForWave(wave) {
        const types = ['walker'];
        if (wave >= 2) types.push('runner');
        if (wave >= 3) types.push('spitter');
        if (wave >= 4) types.push('exploder');
        if (wave >= 5) types.push('brute');
        return types;
    }

    spawnWave(terrainManager, wave) {
        this.wave = wave;
        const baseCount = this.enemiesPerWave + Math.floor(wave * 2);
        const count = Math.min(baseCount, this.maxEnemies - this.enemies.length);
        const spawnPoints = terrainManager.spawnPoints;
        const availableTypes = this.getZombieTypesForWave(wave);
        const isBossWave = wave % 5 === 0 && wave > 0;

        for (let i = 0; i < count; i++) {
            const spawnPoint = spawnPoints[i % spawnPoints.length].clone();
            spawnPoint.x += Utils.random(-15, 15);
            spawnPoint.z += Utils.random(-15, 15);

            let type;
            if (isBossWave && i < 3) {
                type = 'brute';
            } else {
                const roll = Math.random();
                if (roll < 0.4) type = 'walker';
                else if (roll < 0.6 && availableTypes.includes('runner')) type = 'runner';
                else if (roll < 0.75 && availableTypes.includes('spitter')) type = 'spitter';
                else if (roll < 0.85 && availableTypes.includes('exploder')) type = 'exploder';
                else if (availableTypes.includes('brute')) type = 'brute';
                else type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
            }

            const zombie = new Zombie(this.scene, spawnPoint, type, this.enemyIdCounter++);
            const waveScale = 1 + (wave - 1) * 0.12;
            zombie.health = Math.floor(zombie.health * waveScale);
            zombie.maxHealth = zombie.health;
            zombie.damage = Math.floor(zombie.damage * (1 + (wave - 1) * 0.08));
            zombie.speed *= (1 + (wave - 1) * 0.03);
            zombie.runSpeed *= (1 + (wave - 1) * 0.03);
            this.enemies.push(zombie);
        }

        if (isBossWave) audioManager.playZombieBossRoar();
    }

    update(dt, playerPos, terrainManager) {
        let allDead = true;
        const combatResults = [];

        for (const enemy of this.enemies) {
            if (!enemy.alive && !enemy.mesh) continue;
            if (enemy.alive) allDead = false;

            const result = enemy.update(dt, playerPos, terrainManager);
            if (result) combatResults.push(result);

            if (enemy.state === 'chase' && enemy.previousState !== 'chase') {
                enemy.alertNearbyZombies(this.enemies, playerPos);
            }
            enemy.previousState = enemy.state;
        }

        this.updateProjectiles(dt, playerPos, combatResults);
        this.allWaveEnemiesDead = allDead && this.enemies.length > 0;
        return combatResults;
    }

    updateProjectiles(dt, playerPos, results) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            proj.life -= dt;
            if (proj.life <= 0) {
                this.scene.remove(proj.mesh);
                proj.mesh.geometry.dispose();
                proj.mesh.material.dispose();
                this.projectiles.splice(i, 1);
                continue;
            }
            proj.mesh.position.add(proj.velocity.clone().multiplyScalar(dt));
            const dist = proj.mesh.position.distanceTo(playerPos);
            if (dist < 1.5) {
                results.push({ type: 'projectile', hit: true, damage: proj.damage, from: proj.mesh.position.clone() });
                this.scene.remove(proj.mesh);
                proj.mesh.geometry.dispose();
                proj.mesh.material.dispose();
                this.projectiles.splice(i, 1);
            }
        }
    }

    createProjectile(from, to, damage, speed) {
        const dir = to.clone().sub(from).normalize();
        const geo = new THREE.SphereGeometry(0.15, 6, 6);
        const mat = new THREE.MeshBasicMaterial({
            color: 0x44ff44, transparent: true, opacity: 0.8
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(from);
        mesh.position.y += 1.5;
        this.scene.add(mesh);
        this.projectiles.push({ mesh, velocity: dir.multiplyScalar(speed), damage, life: 3 });
    }

    getAliveEnemies() {
        return this.enemies.filter(e => e.alive);
    }

    getAliveCount() {
        return this.enemies.filter(e => e.alive).length;
    }

    registerKill(enemy, headshot, distance) {
        this.totalKills++;
        if (headshot) this.totalHeadshots++;
        if (distance > this.longestShot) this.longestShot = distance;
    }

    reset() {
        for (const enemy of this.enemies) {
            if (enemy.mesh) this.scene.remove(enemy.mesh);
        }
        for (const proj of this.projectiles) {
            this.scene.remove(proj.mesh);
            proj.mesh.geometry.dispose();
            proj.mesh.material.dispose();
        }
        this.enemies = [];
        this.projectiles = [];
        this.wave = 0;
        this.totalKills = 0;
        this.totalHeadshots = 0;
        this.longestShot = 0;
        this.enemyIdCounter = 0;
    }

    updateMinimap(ctx, playerPos, mapScale) {
        for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            const relX = (enemy.position.x - playerPos.x) * mapScale + 90;
            const relZ = (enemy.position.z - playerPos.z) * mapScale + 90;
            if (relX < 0 || relX > 180 || relZ < 0 || relZ > 180) continue;

            switch (enemy.type) {
                case 'walker': ctx.fillStyle = '#55cc55'; break;
                case 'runner': ctx.fillStyle = '#ffaa33'; break;
                case 'brute': ctx.fillStyle = '#aa44ff'; break;
                case 'spitter': ctx.fillStyle = '#44ff88'; break;
                case 'exploder': ctx.fillStyle = '#ff4422'; break;
                default: ctx.fillStyle = '#55cc55';
            }

            const dotSize = enemy.type === 'brute' ? 5 : 3;
            ctx.beginPath();
            ctx.arc(relX, relZ, dotSize, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#44ff44';
        for (const proj of this.projectiles) {
            const relX = (proj.mesh.position.x - playerPos.x) * mapScale + 90;
            const relZ = (proj.mesh.position.z - playerPos.z) * mapScale + 90;
            if (relX > 0 && relX < 180 && relZ > 0 && relZ < 180) {
                ctx.beginPath();
                ctx.arc(relX, relZ, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
}
