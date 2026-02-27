// ============================================
// SHADOW STRIKE - Particle & Effects System
// Muzzle flash, bullet trails, blood, zombie effects
// ============================================

class ParticleManager {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.trails = [];
        this.decals = [];
        this.maxParticles = 600;
        this.maxTrails = 20;
        this.maxDecals = 60;
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                if (p.mesh.geometry) p.mesh.geometry.dispose();
                if (p.mesh.material) p.mesh.material.dispose();
                this.particles.splice(i, 1);
                continue;
            }
            const lifeRatio = p.life / p.maxLife;
            p.velocity.y -= (p.gravity || 9.8) * dt;
            p.mesh.position.add(p.velocity.clone().multiplyScalar(dt));
            if (p.mesh.material.opacity !== undefined) {
                p.mesh.material.opacity = lifeRatio * p.startOpacity;
            }
            if (p.shrink) {
                const scale = lifeRatio * p.startScale;
                p.mesh.scale.setScalar(Math.max(0.01, scale));
            }
            if (p.rotationSpeed) {
                p.mesh.rotation.x += p.rotationSpeed.x * dt;
                p.mesh.rotation.y += p.rotationSpeed.y * dt;
                p.mesh.rotation.z += p.rotationSpeed.z * dt;
            }
            if (p.colorEnd && p.mesh.material.color) {
                p.mesh.material.color.lerp(p.colorEnd, dt * 2);
            }
            if (p.mesh.position.y < 0.05) {
                p.mesh.position.y = 0.05;
                p.velocity.y *= -0.3;
                p.velocity.x *= 0.7;
                p.velocity.z *= 0.7;
            }
        }

        for (let i = this.trails.length - 1; i >= 0; i--) {
            const trail = this.trails[i];
            trail.life -= dt;
            if (trail.life <= 0) {
                this.scene.remove(trail.mesh);
                if (trail.mesh.geometry) trail.mesh.geometry.dispose();
                if (trail.mesh.material) trail.mesh.material.dispose();
                this.trails.splice(i, 1);
                continue;
            }
            const lifeRatio = trail.life / trail.maxLife;
            trail.mesh.material.opacity = lifeRatio * 0.6;
        }
    }

    createMuzzleFlash(position) {
        const flashGeo = new THREE.PlaneGeometry(1.5, 1.5);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0xffaa44, transparent: true, opacity: 1.0,
            side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(position);
        flash.lookAt(position.clone().add(new THREE.Vector3(0, 0, 1)));
        this.scene.add(flash);
        this.particles.push({
            mesh: flash, velocity: new THREE.Vector3(0, 0, 0),
            life: 0.08, maxLife: 0.08, startOpacity: 1.0, startScale: 1.5, gravity: 0, shrink: true
        });

        for (let i = 0; i < 5; i++) {
            const sparkGeo = new THREE.SphereGeometry(0.03, 4, 4);
            const sparkMat = new THREE.MeshBasicMaterial({
                color: 0xffcc44, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending
            });
            const spark = new THREE.Mesh(sparkGeo, sparkMat);
            spark.position.copy(position);
            this.scene.add(spark);
            this.particles.push({
                mesh: spark, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 8, Math.random() * 3 + 1, (Math.random() - 0.5) * 8
                ), life: Utils.random(0.1, 0.25), maxLife: 0.25,
                startOpacity: 1.0, startScale: 1, gravity: 15, shrink: true
            });
        }

        const light = new THREE.PointLight(0xffaa33, 3, 10);
        light.position.copy(position);
        this.scene.add(light);
        setTimeout(() => this.scene.remove(light), 50);
    }

    createBulletTrail(start, end) {
        const direction = end.clone().sub(start);
        const length = direction.length();
        direction.normalize();
        const trailGeo = new THREE.CylinderGeometry(0.01, 0.01, length, 3);
        const trailMat = new THREE.MeshBasicMaterial({
            color: 0xffddaa, transparent: true, opacity: 0.6,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        const trail = new THREE.Mesh(trailGeo, trailMat);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        trail.position.copy(mid);
        trail.lookAt(end);
        trail.rotateX(Math.PI / 2);
        this.scene.add(trail);
        this.trails.push({ mesh: trail, life: 0.3, maxLife: 0.3 });

        const smokeCount = Math.min(15, Math.floor(length / 10));
        for (let i = 0; i < smokeCount; i++) {
            const t = i / smokeCount;
            const pos = start.clone().lerp(end, t);
            pos.x += (Math.random() - 0.5) * 0.3;
            pos.y += (Math.random() - 0.5) * 0.3;
            pos.z += (Math.random() - 0.5) * 0.3;
            this.createSmoke(pos, 0.1 + Math.random() * 0.2);
        }
    }

    createImpact(position, normal) {
        for (let i = 0; i < 8; i++) {
            const size = Utils.random(0.03, 0.1);
            const debrisGeo = new THREE.BoxGeometry(size, size, size);
            const debrisMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color().setHSL(0.08, 0.2, Utils.random(0.15, 0.35)),
                roughness: 0.9, transparent: true, opacity: 1.0
            });
            const debris = new THREE.Mesh(debrisGeo, debrisMat);
            debris.position.copy(position);
            this.scene.add(debris);
            const speed = Utils.random(2, 8);
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 1,
                (Math.random() - 0.5) * speed
            );
            if (normal) vel.add(normal.clone().multiplyScalar(speed * 0.5));
            this.particles.push({
                mesh: debris, velocity: vel, life: Utils.random(0.5, 1.5), maxLife: 1.5,
                startOpacity: 1.0, startScale: 1, gravity: 12, shrink: false,
                rotationSpeed: new THREE.Vector3(Utils.random(-10, 10), Utils.random(-10, 10), Utils.random(-10, 10))
            });
        }
        for (let i = 0; i < 4; i++) {
            const dustPos = position.clone().add(new THREE.Vector3(
                (Math.random() - 0.5) * 0.5, Math.random() * 0.3, (Math.random() - 0.5) * 0.5
            ));
            this.createSmoke(dustPos, Utils.random(0.3, 0.8));
        }
        this.createDecal(position);
    }

    createBloodEffect(position, isHeadshot) {
        const count = isHeadshot ? 20 : 10;
        for (let i = 0; i < count; i++) {
            const size = Utils.random(0.02, isHeadshot ? 0.08 : 0.05);
            const bloodGeo = new THREE.SphereGeometry(size, 4, 4);
            const bloodMat = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(0, Utils.random(0.7, 1), Utils.random(0.15, 0.3)),
                transparent: true, opacity: 1.0
            });
            const blood = new THREE.Mesh(bloodGeo, bloodMat);
            blood.position.copy(position);
            this.scene.add(blood);
            const speed = isHeadshot ? Utils.random(3, 10) : Utils.random(2, 6);
            this.particles.push({
                mesh: blood, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed * 0.5 + 1,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(0.3, 0.8), maxLife: 0.8,
                startOpacity: 1.0, startScale: 1, gravity: 12, shrink: false,
                colorEnd: new THREE.Color(0x1a0000)
            });
        }
        if (isHeadshot) {
            for (let i = 0; i < 6; i++) {
                const mistGeo = new THREE.SphereGeometry(Utils.random(0.2, 0.5), 6, 6);
                const mistMat = new THREE.MeshBasicMaterial({
                    color: 0x880000, transparent: true, opacity: 0.5, blending: THREE.NormalBlending
                });
                const mist = new THREE.Mesh(mistGeo, mistMat);
                mist.position.copy(position);
                this.scene.add(mist);
                this.particles.push({
                    mesh: mist, velocity: new THREE.Vector3(
                        (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3
                    ), life: Utils.random(0.4, 1.0), maxLife: 1.0,
                    startOpacity: 0.5, startScale: 1, gravity: 1, shrink: false,
                    colorEnd: new THREE.Color(0x220000)
                });
            }
        }
    }

    // ---- Zombie-specific effects ----

    createZombieBlood(position, isHeadshot) {
        const count = isHeadshot ? 25 : 12;
        for (let i = 0; i < count; i++) {
            const size = Utils.random(0.02, isHeadshot ? 0.1 : 0.06);
            const bloodGeo = new THREE.SphereGeometry(size, 4, 4);
            // Greenish-dark blood for zombies
            const bloodMat = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(Utils.random(0.25, 0.35), Utils.random(0.5, 0.8), Utils.random(0.1, 0.25)),
                transparent: true, opacity: 1.0
            });
            const blood = new THREE.Mesh(bloodGeo, bloodMat);
            blood.position.copy(position);
            this.scene.add(blood);
            const speed = isHeadshot ? Utils.random(4, 12) : Utils.random(2, 7);
            this.particles.push({
                mesh: blood, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed * 0.5 + 1.5,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(0.4, 1.0), maxLife: 1.0,
                startOpacity: 1.0, startScale: 1, gravity: 12, shrink: false,
                colorEnd: new THREE.Color(0x0a1a00)
            });
        }

        // Toxic mist for headshots
        if (isHeadshot) {
            for (let i = 0; i < 8; i++) {
                const mistGeo = new THREE.SphereGeometry(Utils.random(0.2, 0.6), 6, 6);
                const mistMat = new THREE.MeshBasicMaterial({
                    color: 0x338833, transparent: true, opacity: 0.4, blending: THREE.NormalBlending
                });
                const mist = new THREE.Mesh(mistGeo, mistMat);
                mist.position.copy(position);
                this.scene.add(mist);
                this.particles.push({
                    mesh: mist, velocity: new THREE.Vector3(
                        (Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3
                    ), life: Utils.random(0.6, 1.4), maxLife: 1.4,
                    startOpacity: 0.4, startScale: 1, gravity: -0.3, shrink: false,
                    colorEnd: new THREE.Color(0x112211)
                });
            }
        }
    }

    createZombieExplosion(position) {
        // Core flash - green/orange
        const flashGeo = new THREE.SphereGeometry(2.5, 8, 8);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0x88cc22, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(position);
        this.scene.add(flash);
        this.particles.push({
            mesh: flash, velocity: new THREE.Vector3(0, 0.5, 0),
            life: 0.4, maxLife: 0.4, startOpacity: 1.0, startScale: 2.5, gravity: 0, shrink: false
        });

        // Toxic fire particles
        for (let i = 0; i < 30; i++) {
            const size = Utils.random(0.2, 0.9);
            const fireGeo = new THREE.SphereGeometry(size, 6, 6);
            const hue = Utils.random(0.05, 0.35);
            const fireMat = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(hue, 1, 0.5),
                transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending
            });
            const fire = new THREE.Mesh(fireGeo, fireMat);
            fire.position.copy(position);
            this.scene.add(fire);
            const speed = Utils.random(5, 18);
            this.particles.push({
                mesh: fire, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(0.3, 1.2), maxLife: 1.2,
                startOpacity: 0.9, startScale: size, gravity: 5, shrink: true,
                colorEnd: new THREE.Color(0x112200)
            });
        }

        // Zombie chunks
        for (let i = 0; i < 20; i++) {
            const size = Utils.random(0.05, 0.25);
            const chunkGeo = new THREE.BoxGeometry(size, size, size);
            const isGreen = Math.random() > 0.5;
            const chunkMat = new THREE.MeshStandardMaterial({
                color: isGreen ? new THREE.Color().setHSL(0.3, 0.6, Utils.random(0.1, 0.25))
                               : new THREE.Color().setHSL(0, 0, Utils.random(0.1, 0.3)),
                roughness: 0.9, transparent: true, opacity: 1.0
            });
            const chunk = new THREE.Mesh(chunkGeo, chunkMat);
            chunk.position.copy(position);
            this.scene.add(chunk);
            const speed = Utils.random(5, 22);
            this.particles.push({
                mesh: chunk, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 4,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(1, 3), maxLife: 3,
                startOpacity: 1.0, startScale: 1, gravity: 15, shrink: false,
                rotationSpeed: new THREE.Vector3(Utils.random(-15, 15), Utils.random(-15, 15), Utils.random(-15, 15))
            });
        }

        // Toxic gas cloud
        for (let i = 0; i < 12; i++) {
            const delay = i * 0.04;
            setTimeout(() => {
                const gasPos = position.clone();
                gasPos.y += i * 0.4;
                gasPos.x += (Math.random() - 0.5) * 3;
                gasPos.z += (Math.random() - 0.5) * 3;
                this.createToxicSmoke(gasPos, Utils.random(0.5, 1.8));
            }, delay * 1000);
        }

        // Explosion light
        const light = new THREE.PointLight(0x88cc22, 6, 35);
        light.position.copy(position);
        this.scene.add(light);
        const startTime = Date.now();
        const fadeLight = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            if (elapsed < 0.6) {
                light.intensity = 6 * (1 - elapsed / 0.6);
                requestAnimationFrame(fadeLight);
            } else {
                this.scene.remove(light);
            }
        };
        fadeLight();
    }

    createToxicSmoke(position, size) {
        const smokeGeo = new THREE.SphereGeometry(size, 6, 6);
        const smokeMat = new THREE.MeshBasicMaterial({
            color: 0x448844, transparent: true, opacity: 0.35, depthWrite: false
        });
        const smoke = new THREE.Mesh(smokeGeo, smokeMat);
        smoke.position.copy(position);
        this.scene.add(smoke);
        this.particles.push({
            mesh: smoke, velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 0.8, Utils.random(0.5, 1.8), (Math.random() - 0.5) * 0.8
            ), life: Utils.random(1.0, 2.5), maxLife: 2.5,
            startOpacity: 0.35, startScale: size, gravity: -0.4, shrink: false,
            colorEnd: new THREE.Color(0x223322)
        });
    }

    createSpitterImpact(position) {
        // Green splat
        for (let i = 0; i < 10; i++) {
            const size = Utils.random(0.05, 0.15);
            const splatGeo = new THREE.SphereGeometry(size, 4, 4);
            const splatMat = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(0.3, Utils.random(0.6, 1), Utils.random(0.2, 0.4)),
                transparent: true, opacity: 0.8
            });
            const splat = new THREE.Mesh(splatGeo, splatMat);
            splat.position.copy(position);
            this.scene.add(splat);
            const speed = Utils.random(2, 6);
            this.particles.push({
                mesh: splat, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed * 0.5 + 1,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(0.5, 1.2), maxLife: 1.2,
                startOpacity: 0.8, startScale: 1, gravity: 10, shrink: false,
                colorEnd: new THREE.Color(0x112211)
            });
        }
        this.createToxicSmoke(position, 0.5);
    }

    createPowerUpEffect(position, color) {
        // Sparkle ring rising
        for (let i = 0; i < 15; i++) {
            const angle = (i / 15) * Math.PI * 2;
            const sparkGeo = new THREE.SphereGeometry(0.06, 4, 4);
            const sparkMat = new THREE.MeshBasicMaterial({
                color: color, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending
            });
            const spark = new THREE.Mesh(sparkGeo, sparkMat);
            spark.position.copy(position);
            this.scene.add(spark);
            this.particles.push({
                mesh: spark, velocity: new THREE.Vector3(
                    Math.cos(angle) * 3, Utils.random(3, 6), Math.sin(angle) * 3
                ), life: Utils.random(0.5, 1.0), maxLife: 1.0,
                startOpacity: 1.0, startScale: 1, gravity: 2, shrink: true
            });
        }

        // Central glow
        const glowGeo = new THREE.SphereGeometry(0.8, 8, 8);
        const glowMat = new THREE.MeshBasicMaterial({
            color: color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending
        });
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.position.copy(position);
        glow.position.y += 1;
        this.scene.add(glow);
        this.particles.push({
            mesh: glow, velocity: new THREE.Vector3(0, 2, 0),
            life: 0.6, maxLife: 0.6, startOpacity: 0.6, startScale: 0.8, gravity: 0, shrink: true
        });
    }

    createSmoke(position, size) {
        const smokeGeo = new THREE.SphereGeometry(size, 6, 6);
        const smokeMat = new THREE.MeshBasicMaterial({
            color: 0x888888, transparent: true, opacity: 0.4, depthWrite: false
        });
        const smoke = new THREE.Mesh(smokeGeo, smokeMat);
        smoke.position.copy(position);
        this.scene.add(smoke);
        this.particles.push({
            mesh: smoke, velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 0.5, Utils.random(0.5, 1.5), (Math.random() - 0.5) * 0.5
            ), life: Utils.random(0.8, 2), maxLife: 2,
            startOpacity: 0.4, startScale: size, gravity: -0.5, shrink: false,
            colorEnd: new THREE.Color(0x444444)
        });
    }

    createDecal(position) {
        if (this.decals.length >= this.maxDecals) {
            const old = this.decals.shift();
            this.scene.remove(old);
            if (old.geometry) old.geometry.dispose();
            if (old.material) old.material.dispose();
        }
        const decalGeo = new THREE.CircleGeometry(Utils.random(0.1, 0.3), 8);
        const decalMat = new THREE.MeshBasicMaterial({
            color: 0x1a1a1a, transparent: true, opacity: 0.6, depthWrite: false
        });
        const decal = new THREE.Mesh(decalGeo, decalMat);
        decal.position.copy(position);
        decal.position.y = 0.02;
        decal.rotation.x = -Math.PI / 2;
        this.scene.add(decal);
        this.decals.push(decal);
    }

    createExplosion(position) {
        const flashGeo = new THREE.SphereGeometry(2, 8, 8);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0xffaa22, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(position);
        this.scene.add(flash);
        this.particles.push({
            mesh: flash, velocity: new THREE.Vector3(0, 0.5, 0),
            life: 0.3, maxLife: 0.3, startOpacity: 1.0, startScale: 2, gravity: 0, shrink: false
        });

        for (let i = 0; i < 25; i++) {
            const size = Utils.random(0.2, 0.8);
            const fireGeo = new THREE.SphereGeometry(size, 6, 6);
            const fireMat = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(Utils.random(0.02, 0.1), 1, 0.5),
                transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending
            });
            const fire = new THREE.Mesh(fireGeo, fireMat);
            fire.position.copy(position);
            this.scene.add(fire);
            const speed = Utils.random(5, 15);
            this.particles.push({
                mesh: fire, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(0.3, 1.0), maxLife: 1.0,
                startOpacity: 0.9, startScale: size, gravity: 5, shrink: true,
                colorEnd: new THREE.Color(0x220000)
            });
        }

        for (let i = 0; i < 15; i++) {
            const size = Utils.random(0.05, 0.2);
            const debrisGeo = new THREE.BoxGeometry(size, size, size);
            const debrisMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color().setHSL(0, 0, Utils.random(0.1, 0.3)),
                roughness: 0.9, transparent: true, opacity: 1.0
            });
            const debris = new THREE.Mesh(debrisGeo, debrisMat);
            debris.position.copy(position);
            this.scene.add(debris);
            const speed = Utils.random(5, 20);
            this.particles.push({
                mesh: debris, velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 3,
                    (Math.random() - 0.5) * speed
                ), life: Utils.random(1, 3), maxLife: 3,
                startOpacity: 1.0, startScale: 1, gravity: 15, shrink: false,
                rotationSpeed: new THREE.Vector3(Utils.random(-15, 15), Utils.random(-15, 15), Utils.random(-15, 15))
            });
        }

        for (let i = 0; i < 10; i++) {
            const delay = i * 0.05;
            setTimeout(() => {
                const smokePos = position.clone();
                smokePos.y += i * 0.5;
                smokePos.x += (Math.random() - 0.5) * 2;
                smokePos.z += (Math.random() - 0.5) * 2;
                this.createSmoke(smokePos, Utils.random(0.5, 1.5));
            }, delay * 1000);
        }

        const light = new THREE.PointLight(0xff6622, 5, 30);
        light.position.copy(position);
        this.scene.add(light);
        const startTime = Date.now();
        const fadeLight = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            if (elapsed < 0.5) {
                light.intensity = 5 * (1 - elapsed / 0.5);
                requestAnimationFrame(fadeLight);
            } else {
                this.scene.remove(light);
            }
        };
        fadeLight();
    }

    createShellCasing(position, direction) {
        const shellGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.08, 6);
        const shellMat = new THREE.MeshStandardMaterial({
            color: 0xccaa44, roughness: 0.3, metalness: 0.7
        });
        const shell = new THREE.Mesh(shellGeo, shellMat);
        shell.position.copy(position);
        this.scene.add(shell);
        const ejectDir = new THREE.Vector3(1, 1, 0).applyQuaternion(
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), direction)
        );
        this.particles.push({
            mesh: shell, velocity: ejectDir.multiplyScalar(3).add(new THREE.Vector3(0, 2, 0)),
            life: 3, maxLife: 3, startOpacity: 1.0, startScale: 1, gravity: 12, shrink: false,
            rotationSpeed: new THREE.Vector3(Utils.random(-20, 20), Utils.random(-20, 20), Utils.random(-20, 20))
        });
    }

    cleanup() {
        for (const p of this.particles) {
            this.scene.remove(p.mesh);
            if (p.mesh.geometry) p.mesh.geometry.dispose();
            if (p.mesh.material) p.mesh.material.dispose();
        }
        for (const t of this.trails) {
            this.scene.remove(t.mesh);
            if (t.mesh.geometry) t.mesh.geometry.dispose();
            if (t.mesh.material) t.mesh.material.dispose();
        }
        for (const d of this.decals) {
            this.scene.remove(d);
            if (d.geometry) d.geometry.dispose();
            if (d.material) d.material.dispose();
        }
        this.particles = [];
        this.trails = [];
        this.decals = [];
    }
}
