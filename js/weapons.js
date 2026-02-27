// ============================================
// SHADOW STRIKE - Weapon System
// Sniper Rifle + Sidearm with realistic mechanics
// ============================================

class WeaponManager {
    constructor() {
        this.weapons = {
            sniper: {
                name: 'M24 SWS',
                fireMode: 'BOLT ACTION',
                damage: 100,
                headshotMultiplier: 3.0,
                magSize: 5,
                reserveAmmo: 25,
                currentAmmo: 5,
                fireRate: 1.2, // seconds between shots
                reloadTime: 3.0,
                bulletSpeed: 400,
                bulletDrop: 9.8,
                recoilAmount: 0.08,
                recoilRecovery: 0.03,
                scopeZoom: 4.0,
                scopeZoomMax: 8.0,
                accuracy: 0.998,
                scopedAccuracy: 1.0,
                range: 500,
                sway: 0.003,
                breathSway: 0.0008,
                penetration: 0.8,
                windAffect: 1.0,
            },
            pistol: {
                name: 'M9 BERETTA',
                fireMode: 'SEMI-AUTO',
                damage: 35,
                headshotMultiplier: 2.0,
                magSize: 15,
                reserveAmmo: 60,
                currentAmmo: 15,
                fireRate: 0.2,
                reloadTime: 1.8,
                bulletSpeed: 250,
                bulletDrop: 15,
                recoilAmount: 0.03,
                recoilRecovery: 0.05,
                scopeZoom: 1.0,
                scopeZoomMax: 1.0,
                accuracy: 0.97,
                scopedAccuracy: 0.97,
                range: 80,
                sway: 0.001,
                breathSway: 0.0004,
                penetration: 0.3,
                windAffect: 0.3,
            }
        };

        this.currentWeapon = 'sniper';
        this.isScoped = false;
        this.isReloading = false;
        this.canFire = true;
        this.lastFireTime = 0;
        this.recoilOffset = { x: 0, y: 0 };
        this.currentRecoil = 0;
        this.swayTime = 0;
        this.breathHeld = false;
        this.breathTimer = 0;
        this.breathMaxTime = 5.0;
        this.breathRechargeRate = 0.5;
        this.breathCooldown = false;
        this.shotsFired = 0;
        this.shotsHit = 0;
        this.isFireCooldown = false;
        this.switchingWeapon = false;
        this.switchTime = 0.5;
        this.switchTimer = 0;

        // Bullet trail tracking
        this.activeTrails = [];

        // Wind simulation
        this.wind = {
            speed: Utils.random(1, 5),
            direction: Math.random() * Math.PI * 2,
            gustTimer: 0,
            gustInterval: Utils.random(3, 8)
        };
    }

    get weapon() {
        return this.weapons[this.currentWeapon];
    }

    switchWeapon(weaponName) {
        if (this.isReloading || this.switchingWeapon) return;
        if (weaponName === this.currentWeapon) return;
        if (!this.weapons[weaponName]) return;
        
        this.switchingWeapon = true;
        this.switchTimer = this.switchTime;
        this.isScoped = false;
        
        setTimeout(() => {
            this.currentWeapon = weaponName;
            this.switchingWeapon = false;
            this.updateHUD();
        }, this.switchTime * 500);
    }

    canShoot() {
        if (this.isReloading || this.switchingWeapon || this.isFireCooldown) return false;
        if (this.weapon.currentAmmo <= 0) return false;
        return true;
    }

    fire(camera, terrainManager, enemyManager, particleManager) {
        if (!this.canShoot()) {
            if (this.weapon.currentAmmo <= 0 && !this.isReloading) {
                audioManager.playEmpty();
                if (this.weapon.reserveAmmo > 0) {
                    this.reload();
                }
            }
            return null;
        }

        this.weapon.currentAmmo--;
        this.shotsFired++;
        this.isFireCooldown = true;
        
        // Play sound
        if (this.currentWeapon === 'sniper') {
            audioManager.playShot();
            // Bolt action delay
            setTimeout(() => {
                audioManager.playBoltAction();
            }, 300);
        } else {
            audioManager.playPistolShot();
        }

        // Apply recoil
        this.currentRecoil = this.weapon.recoilAmount;
        this.recoilOffset.y += this.weapon.recoilAmount;
        this.recoilOffset.x += (Math.random() - 0.5) * this.weapon.recoilAmount * 0.3;

        // Fire cooldown
        setTimeout(() => {
            this.isFireCooldown = false;
        }, this.weapon.fireRate * 1000);

        // Calculate shot
        const result = this.calculateShot(camera, terrainManager, enemyManager);
        
        // Muzzle flash
        if (particleManager) {
            const muzzlePos = camera.position.clone().add(
                new THREE.Vector3(0.3, -0.1, -0.5).applyQuaternion(camera.quaternion)
            );
            particleManager.createMuzzleFlash(muzzlePos);
            
            // Bullet trail
            if (result.hitPoint) {
                particleManager.createBulletTrail(muzzlePos, result.hitPoint);
            }
        }

        // Auto-reload if empty
        if (this.weapon.currentAmmo <= 0 && this.weapon.reserveAmmo > 0) {
            setTimeout(() => this.reload(), 500);
        }

        this.updateHUD();
        return result;
    }

    calculateShot(camera, terrainManager, enemyManager) {
        const result = { 
            hit: false, 
            enemy: null, 
            headshot: false, 
            distance: 0, 
            hitPoint: null, 
            damage: 0 
        };

        // Get aim direction with accuracy/sway applied
        const direction = new THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(camera.quaternion);
        
        // Apply accuracy spread
        const accuracy = this.isScoped ? this.weapon.scopedAccuracy : this.weapon.accuracy;
        const spread = (1 - accuracy) * (this.breathHeld ? 0.1 : 1);
        direction.x += (Math.random() - 0.5) * spread;
        direction.y += (Math.random() - 0.5) * spread;
        direction.z += (Math.random() - 0.5) * spread;
        direction.normalize();

        const origin = camera.position.clone();
        const raycaster = new THREE.Raycaster(origin, direction, 0.1, this.weapon.range);

        // Check enemy hits
        if (enemyManager) {
            const enemies = enemyManager.getAliveEnemies();
            
            for (const enemy of enemies) {
                if (!enemy.mesh) continue;
                
                // Check body hit (bounding box approach)
                const enemyPos = enemy.mesh.position.clone();
                const toEnemy = enemyPos.clone().sub(origin);
                const dist = toEnemy.length();
                
                if (dist > this.weapon.range) continue;
                
                // Project enemy position onto ray
                const projection = toEnemy.dot(direction);
                if (projection < 0) continue;
                
                const closestPoint = origin.clone().add(direction.clone().multiplyScalar(projection));
                const perpDist = closestPoint.distanceTo(enemyPos);
                
                // Calculate bullet drop at distance
                const travelTime = dist / this.weapon.bulletSpeed;
                const drop = 0.5 * this.weapon.bulletDrop * travelTime * travelTime;
                
                // Wind drift
                const windDrift = this.wind.speed * this.weapon.windAffect * travelTime * 0.3;
                
                // Body hitbox size
                const bodyRadius = 1.0;
                const headRadius = 0.5;
                const headHeight = enemyPos.y + 2.5;
                
                // Adjust for drop
                const adjustedClosest = closestPoint.clone();
                adjustedClosest.y -= drop;
                
                // Check head hit
                const headPos = new THREE.Vector3(enemyPos.x, headHeight, enemyPos.z);
                const headDist = adjustedClosest.distanceTo(headPos);
                
                if (headDist < headRadius) {
                    result.hit = true;
                    result.enemy = enemy;
                    result.headshot = true;
                    result.distance = dist;
                    result.hitPoint = closestPoint;
                    result.damage = this.weapon.damage * this.weapon.headshotMultiplier;
                    break;
                }
                
                // Check body hit
                const bodyDist2D = Math.sqrt(
                    (adjustedClosest.x - enemyPos.x) ** 2 + 
                    (adjustedClosest.z - enemyPos.z) ** 2
                );
                
                if (bodyDist2D < bodyRadius && 
                    adjustedClosest.y > enemyPos.y && 
                    adjustedClosest.y < enemyPos.y + 3) {
                    result.hit = true;
                    result.enemy = enemy;
                    result.headshot = false;
                    result.distance = dist;
                    result.hitPoint = closestPoint;
                    result.damage = this.weapon.damage;
                    break;
                }
            }
        }

        // If no enemy hit, raycast against terrain/structures
        if (!result.hit) {
            const maxDist = this.weapon.range;
            const hitPoint = origin.clone().add(direction.clone().multiplyScalar(maxDist));
            
            // Simple drop/wind calculation for end point
            const travelTime = maxDist / this.weapon.bulletSpeed;
            hitPoint.y -= 0.5 * this.weapon.bulletDrop * travelTime * travelTime;
            
            result.hitPoint = hitPoint;
            result.distance = maxDist;
        }

        return result;
    }

    reload() {
        if (this.isReloading) return;
        if (this.weapon.currentAmmo >= this.weapon.magSize) return;
        if (this.weapon.reserveAmmo <= 0) return;

        this.isReloading = true;
        this.isScoped = false;
        audioManager.playReload();

        // Show reload indicator
        const reloadIndicator = document.getElementById('reload-indicator');
        const reloadCircle = document.getElementById('reload-circle');
        if (reloadIndicator) reloadIndicator.style.display = 'block';

        const reloadTime = this.weapon.reloadTime * 1000;
        const startTime = Date.now();
        
        const updateReload = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / reloadTime, 1);
            
            if (reloadCircle) {
                reloadCircle.style.strokeDashoffset = 283 * (1 - progress);
            }
            
            if (progress < 1 && this.isReloading) {
                requestAnimationFrame(updateReload);
            } else {
                this.finishReload();
            }
        };
        
        requestAnimationFrame(updateReload);
    }

    finishReload() {
        const needed = this.weapon.magSize - this.weapon.currentAmmo;
        const available = Math.min(needed, this.weapon.reserveAmmo);
        this.weapon.currentAmmo += available;
        this.weapon.reserveAmmo -= available;
        this.isReloading = false;
        
        const reloadIndicator = document.getElementById('reload-indicator');
        if (reloadIndicator) reloadIndicator.style.display = 'none';
        
        this.updateHUD();
    }

    toggleScope() {
        if (this.isReloading || this.switchingWeapon) return;
        if (this.currentWeapon === 'pistol') return;
        
        this.isScoped = !this.isScoped;
        audioManager.playScopeZoom();
        
        const scopeOverlay = document.getElementById('scope-overlay');
        const crosshair = document.getElementById('crosshair');
        
        if (this.isScoped) {
            if (scopeOverlay) scopeOverlay.style.display = 'block';
            if (crosshair) crosshair.style.display = 'none';
        } else {
            if (scopeOverlay) scopeOverlay.style.display = 'none';
            if (crosshair) crosshair.style.display = 'block';
        }
    }

    holdBreath(hold) {
        if (!this.isScoped) return;
        if (this.breathCooldown && hold) return;
        this.breathHeld = hold;
        
        const breathContainer = document.getElementById('breath-container');
        if (breathContainer) {
            breathContainer.style.display = hold ? 'block' : 'none';
        }
    }

    update(dt) {
        // Update sway
        this.swayTime += dt;
        
        // Recoil recovery
        if (this.currentRecoil > 0) {
            this.currentRecoil -= this.weapon.recoilRecovery * dt * 60;
            if (this.currentRecoil < 0) this.currentRecoil = 0;
        }
        
        this.recoilOffset.x *= (1 - dt * 5);
        this.recoilOffset.y *= (1 - dt * 5);
        
        // Breath management
        if (this.breathHeld) {
            this.breathTimer += dt;
            if (this.breathTimer >= this.breathMaxTime) {
                this.breathHeld = false;
                this.breathCooldown = true;
                this.breathTimer = this.breathMaxTime;
                
                const breathContainer = document.getElementById('breath-container');
                if (breathContainer) breathContainer.style.display = 'none';
                
                setTimeout(() => {
                    this.breathCooldown = false;
                    this.breathTimer = 0;
                }, 3000);
            }
            
            // Update breath circle
            const breathCircle = document.getElementById('breath-circle');
            if (breathCircle) {
                const remaining = 1 - (this.breathTimer / this.breathMaxTime);
                breathCircle.style.strokeDashoffset = 283 * (1 - remaining);
            }
        } else if (!this.breathCooldown) {
            this.breathTimer = Math.max(0, this.breathTimer - dt * this.breathRechargeRate);
        }

        // Update wind
        this.wind.gustTimer += dt;
        if (this.wind.gustTimer > this.wind.gustInterval) {
            this.wind.gustTimer = 0;
            this.wind.gustInterval = Utils.random(3, 8);
            this.wind.speed = Utils.lerp(this.wind.speed, Utils.random(1, 6), 0.3);
            this.wind.direction += (Math.random() - 0.5) * 0.5;
        }

        // Weapon switch timer
        if (this.switchingWeapon) {
            this.switchTimer -= dt;
            if (this.switchTimer <= 0) {
                this.switchingWeapon = false;
            }
        }

        // Update scope info
        this.updateScopeInfo();
    }

    getSwayOffset() {
        const weapon = this.weapon;
        const swayAmount = this.breathHeld ? weapon.breathSway : weapon.sway;
        const speed = this.breathHeld ? 0.5 : 1.5;
        
        return {
            x: Math.sin(this.swayTime * speed * 1.3) * swayAmount + 
               Math.sin(this.swayTime * speed * 2.7) * swayAmount * 0.3,
            y: Math.cos(this.swayTime * speed) * swayAmount + 
               Math.cos(this.swayTime * speed * 1.8) * swayAmount * 0.4
        };
    }

    updateScopeInfo() {
        const windSpeedEl = document.getElementById('scope-wind-speed');
        const windDirEl = document.getElementById('scope-wind-dir');
        
        if (windSpeedEl) windSpeedEl.textContent = this.wind.speed.toFixed(1);
        if (windDirEl) {
            const angle = this.wind.direction;
            const dirs = ['→', '↗', '↑', '↖', '←', '↙', '↓', '↘'];
            const idx = Math.round(angle / (Math.PI / 4)) % 8;
            windDirEl.textContent = dirs[Math.abs(idx) % 8];
        }
    }

    updateHUD() {
        const weapon = this.weapon;
        
        const nameEl = document.getElementById('weapon-name');
        const currentEl = document.getElementById('ammo-current');
        const reserveEl = document.getElementById('ammo-reserve');
        const modeEl = document.getElementById('fire-mode');
        const ammoContainer = document.getElementById('ammo-container');
        
        if (nameEl) nameEl.textContent = weapon.name;
        if (currentEl) currentEl.textContent = weapon.currentAmmo;
        if (reserveEl) reserveEl.textContent = weapon.reserveAmmo;
        if (modeEl) modeEl.textContent = weapon.fireMode;
        
        // Low ammo warning
        if (ammoContainer) {
            if (weapon.currentAmmo <= 2 && weapon.currentAmmo > 0) {
                ammoContainer.classList.add('ammo-low');
            } else {
                ammoContainer.classList.remove('ammo-low');
            }
        }
    }

    getAccuracy() {
        if (this.shotsFired === 0) return 0;
        return Math.round((this.shotsHit / this.shotsFired) * 100);
    }

    reset() {
        this.weapons.sniper.currentAmmo = this.weapons.sniper.magSize;
        this.weapons.sniper.reserveAmmo = 25;
        this.weapons.pistol.currentAmmo = this.weapons.pistol.magSize;
        this.weapons.pistol.reserveAmmo = 60;
        this.currentWeapon = 'sniper';
        this.isScoped = false;
        this.isReloading = false;
        this.shotsFired = 0;
        this.shotsHit = 0;
        this.currentRecoil = 0;
        this.recoilOffset = { x: 0, y: 0 };
        this.breathTimer = 0;
        this.breathHeld = false;
        this.breathCooldown = false;
        this.updateHUD();
    }
}
