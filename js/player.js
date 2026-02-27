// ============================================
// SHADOW STRIKE - Player Controller
// First-person camera, movement, input handling
// ============================================

class Player {
    constructor(camera) {
        this.camera = camera;
        
        // Position & physics
        this.position = new THREE.Vector3(0, 0, -100);
        this.velocity = new THREE.Vector3();
        this.height = 1.7;
        this.crouchHeight = 1.0;
        this.currentHeight = this.height;
        this.radius = 0.4;
        
        // Rotation
        this.yaw = 0;
        this.pitch = 0;
        this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
        
        // Movement settings
        this.walkSpeed = 5.0;
        this.sprintSpeed = 8.5;
        this.crouchSpeed = 2.5;
        this.acceleration = 25;
        this.deceleration = 12;
        this.sensitivity = 0.002;
        
        // State
        this.isSprinting = false;
        this.isCrouching = false;
        this.isMoving = false;
        
        // Health
        this.health = 100;
        this.maxHealth = 100;
        this.healthRegen = 2; // per second after delay
        this.healthRegenDelay = 5; // seconds
        this.lastDamageTime = 0;
        
        // Stamina
        this.stamina = 100;
        this.maxStamina = 100;
        this.staminaDrain = 20; // per second while sprinting
        this.staminaRegen = 15; // per second while not sprinting
        
        // Input
        this.keys = {};
        this.mouseDown = { left: false, right: false };
        this.mouseLocked = false;
        
        // Head bob
        this.bobTime = 0;
        this.bobIntensity = 0;
        this.bobSpeed = 0;
        
        // Screen shake
        this.shakes = [];
        
        // View effects
        this.damageFlashTimer = 0;
        this.fovTarget = 75;
        this.currentFov = 75;
        
        // Footstep
        this.footstepTimer = 0;
        this.footstepInterval = 0.5;
        
        // Score tracking  
        this.score = 0;
        this.kills = 0;
        this.headshots = 0;
        
        this.setupInput();
    }

    setupInput() {
        // Keyboard
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            
            if (e.code === 'KeyR') {
                if (window.game && window.game.weaponManager) {
                    window.game.weaponManager.reload();
                }
            }
            if (e.code === 'Digit1') {
                if (window.game && window.game.weaponManager) {
                    window.game.weaponManager.switchWeapon('sniper');
                }
            }
            if (e.code === 'Digit2') {
                if (window.game && window.game.weaponManager) {
                    window.game.weaponManager.switchWeapon('pistol');
                }
            }
            if (e.code === 'KeyQ') {
                if (window.game && window.game.weaponManager) {
                    window.game.weaponManager.holdBreath(true);
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            
            if (e.code === 'KeyQ') {
                if (window.game && window.game.weaponManager) {
                    window.game.weaponManager.holdBreath(false);
                }
            }
        });

        // Mouse
        document.addEventListener('mousemove', (e) => {
            if (!this.mouseLocked) return;
            
            const movementX = e.movementX || 0;
            const movementY = e.movementY || 0;
            
            this.yaw -= movementX * this.sensitivity;
            this.pitch -= movementY * this.sensitivity;
            this.pitch = Utils.clamp(this.pitch, -Math.PI / 2 + 0.1, Math.PI / 2 - 0.1);
        });

        document.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouseDown.left = true;
            if (e.button === 2) this.mouseDown.right = true;
        });
        
        document.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouseDown.left = false;
            if (e.button === 2) {
                this.mouseDown.right = false;
            }
        });

        // Context menu prevention
        document.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Pointer lock
        document.addEventListener('pointerlockchange', () => {
            this.mouseLocked = document.pointerLockElement !== null;
        });
    }

    update(dt, terrainManager, weaponManager) {
        if (!this.mouseLocked) return;
        
        // Movement direction
        const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
        const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
        
        let moveDir = new THREE.Vector3();
        this.isMoving = false;
        
        if (this.keys['KeyW'] || this.keys['ArrowUp']) { moveDir.add(forward); this.isMoving = true; }
        if (this.keys['KeyS'] || this.keys['ArrowDown']) { moveDir.sub(forward); this.isMoving = true; }
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) { moveDir.sub(right); this.isMoving = true; }
        if (this.keys['KeyD'] || this.keys['ArrowRight']) { moveDir.add(right); this.isMoving = true; }
        
        if (moveDir.length() > 0) moveDir.normalize();
        
        // Sprint
        this.isSprinting = this.keys['ShiftLeft'] && this.isMoving && this.stamina > 0 && !this.isCrouching;
        if (weaponManager && weaponManager.isScoped) this.isSprinting = false;
        
        // Crouch
        const wantCrouch = this.keys['ControlLeft'] || this.keys['KeyC'];
        if (wantCrouch && !this.isCrouching) {
            this.isCrouching = true;
        } else if (!wantCrouch && this.isCrouching) {
            this.isCrouching = false;
        }
        
        // Speed calculation
        let speed = this.walkSpeed;
        if (this.isSprinting) speed = this.sprintSpeed;
        if (this.isCrouching) speed = this.crouchSpeed;
        if (weaponManager && weaponManager.isScoped) speed *= 0.5;
        
        // Apply movement with acceleration
        const targetVelocity = moveDir.multiplyScalar(speed);
        const accel = this.isMoving ? this.acceleration : this.deceleration;
        this.velocity.x = Utils.lerp(this.velocity.x, targetVelocity.x, accel * dt);
        this.velocity.z = Utils.lerp(this.velocity.z, targetVelocity.z, accel * dt);
        
        // New position
        const newPos = this.position.clone().add(this.velocity.clone().multiplyScalar(dt));
        
        // Collision check
        if (terrainManager) {
            const collision = terrainManager.checkCollision(newPos, this.radius);
            if (!collision) {
                this.position.copy(newPos);
            } else {
                // Slide along wall
                if (collision.type === 'box') {
                    const centerX = (collision.min.x + collision.max.x) / 2;
                    const centerZ = (collision.min.z + collision.max.z) / 2;
                    const dx = newPos.x - centerX;
                    const dz = newPos.z - centerZ;
                    
                    if (Math.abs(dx) > Math.abs(dz)) {
                        newPos.x = this.position.x;
                        if (!terrainManager.checkCollision(newPos, this.radius)) {
                            this.position.copy(newPos);
                        }
                    } else {
                        newPos.z = this.position.z;
                        if (!terrainManager.checkCollision(newPos, this.radius)) {
                            this.position.copy(newPos);
                        }
                    }
                } else {
                    this.velocity.multiplyScalar(-0.3);
                }
            }
        } else {
            this.position.copy(newPos);
        }
        
        // Clamp to map bounds
        const mapLimit = 280;
        this.position.x = Utils.clamp(this.position.x, -mapLimit, mapLimit);
        this.position.z = Utils.clamp(this.position.z, -mapLimit, mapLimit);
        
        // Height  
        let targetHeight = this.isCrouching ? this.crouchHeight : this.height;
        this.currentHeight = Utils.lerp(this.currentHeight, targetHeight, 8 * dt);
        this.position.y = this.currentHeight;
        
        // Stamina
        if (this.isSprinting) {
            this.stamina = Math.max(0, this.stamina - this.staminaDrain * dt);
        } else {
            this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegen * dt);
        }
        
        // Health regeneration
        const timeSinceDamage = (Date.now() / 1000) - this.lastDamageTime;
        if (timeSinceDamage > this.healthRegenDelay && this.health < this.maxHealth) {
            this.health = Math.min(this.maxHealth, this.health + this.healthRegen * dt);
        }
        
        // Head bob
        if (this.isMoving && !weaponManager?.isScoped) {
            this.bobSpeed = this.isSprinting ? 12 : this.isCrouching ? 4 : 7;
            this.bobIntensity = this.isSprinting ? 0.06 : this.isCrouching ? 0.02 : 0.035;
            this.bobTime += dt * this.bobSpeed;
            
            // Footstep sounds
            this.footstepTimer += dt;
            this.footstepInterval = this.isSprinting ? 0.3 : 0.5;
            if (this.footstepTimer >= this.footstepInterval) {
                this.footstepTimer = 0;
                audioManager.playFootstep();
            }
        } else {
            this.bobTime = 0;
            this.bobIntensity *= 0.9;
        }
        
        // Apply recoil from weapon
        let recoilX = 0, recoilY = 0;
        if (weaponManager) {
            const sway = weaponManager.getSwayOffset();
            recoilX = weaponManager.recoilOffset.x + sway.x;
            recoilY = weaponManager.recoilOffset.y + sway.y;
        }
        
        // Update camera
        const bobX = Math.sin(this.bobTime) * this.bobIntensity * 0.3;
        const bobY = Math.abs(Math.cos(this.bobTime)) * this.bobIntensity;
        
        // Screen shake offset
        let shakeX = 0, shakeY = 0;
        for (let i = this.shakes.length - 1; i >= 0; i--) {
            const offset = Utils.getShakeOffset(this.shakes[i], dt);
            shakeX += offset.x;
            shakeY += offset.y;
            if (!this.shakes[i].active) {
                this.shakes.splice(i, 1);
            }
        }
        
        this.camera.position.set(
            this.position.x + bobX + shakeX,
            this.position.y + bobY + shakeY,
            this.position.z
        );
        
        this.euler.set(this.pitch + recoilY, this.yaw + recoilX, 0, 'YXZ');
        this.camera.quaternion.setFromEuler(this.euler);
        
        // FOV adjustment
        if (weaponManager) {
            if (weaponManager.isScoped) {
                this.fovTarget = 75 / weaponManager.weapon.scopeZoom;
            } else if (this.isSprinting) {
                this.fovTarget = 82;
            } else {
                this.fovTarget = 75;
            }
        }
        this.currentFov = Utils.lerp(this.currentFov, this.fovTarget, 8 * dt);
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
        
        // Damage flash decay
        if (this.damageFlashTimer > 0) {
            this.damageFlashTimer -= dt;
        }
        
        // Update HUD
        this.updateHUD();
    }

    takeDamage(amount, fromPos) {
        this.health -= amount;
        this.lastDamageTime = Date.now() / 1000;
        this.damageFlashTimer = 0.4;
        
        // Damage overlay
        const overlay = document.getElementById('damage-overlay');
        if (overlay) {
            overlay.classList.add('active');
            setTimeout(() => overlay.classList.remove('active'), 300);
        }
        
        // Screen shake
        this.shakes.push(Utils.createScreenShake(0.15, 0.3));
        
        audioManager.playHurt();
        
        // Critical health warning
        if (this.health <= 25 && this.health > 0) {
            if (overlay) overlay.classList.add('critical');
        } else {
            if (overlay) overlay.classList.remove('critical');
        }
        
        if (this.health <= 0) {
            this.health = 0;
            return true; // dead
        }
        return false;
    }

    addScore(points) {
        this.score += points;
    }

    updateHUD() {
        // Health
        const healthBar = document.getElementById('health-bar');
        const healthValue = document.getElementById('health-value');
        if (healthBar) healthBar.style.width = `${this.health}%`;
        if (healthValue) healthValue.textContent = Math.ceil(this.health);
        
        // Stamina
        const staminaBar = document.getElementById('stamina-bar');
        if (staminaBar) staminaBar.style.width = `${this.stamina}%`;
        
        // Score
        const killCount = document.getElementById('kill-count');
        const headshotCount = document.getElementById('headshot-count');
        const scoreValue = document.getElementById('score-value');
        if (killCount) killCount.textContent = this.kills;
        if (headshotCount) headshotCount.textContent = this.headshots;
        if (scoreValue) scoreValue.textContent = this.score;
    }

    updateCompass() {
        const compass = document.getElementById('compass-strip');
        if (!compass) return;
        
        // Map yaw to compass strips position
        const deg = Utils.radToDeg(this.yaw) % 360;
        const offset = -(deg / 360) * compass.scrollWidth * 0.5;
        compass.style.transform = `translateX(${offset}px)`;
    }

    updateMinimap(ctx, terrainManager) {
        if (!ctx) return;
        
        ctx.clearRect(0, 0, 180, 180);
        
        // Background
        ctx.fillStyle = 'rgba(0, 10, 0, 0.5)';
        ctx.fillRect(0, 0, 180, 180);
        
        // Draw terrain colliders
        const mapScale = 0.8;
        if (terrainManager) {
            ctx.fillStyle = 'rgba(100, 100, 80, 0.4)';
            for (const collider of terrainManager.colliders) {
                if (collider.type === 'box') {
                    const relX = (collider.min.x - this.position.x) * mapScale + 90;
                    const relZ = (collider.min.z - this.position.z) * mapScale + 90;
                    const w = (collider.max.x - collider.min.x) * mapScale;
                    const h = (collider.max.z - collider.min.z) * mapScale;
                    
                    if (relX + w > 0 && relX < 180 && relZ + h > 0 && relZ < 180) {
                        ctx.fillRect(relX, relZ, w, h);
                    }
                }
            }
        }
        
        // Player direction indicator
        ctx.strokeStyle = '#44aaff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(90, 90);
        ctx.lineTo(
            90 + Math.sin(this.yaw) * 15,
            90 - Math.cos(this.yaw) * 15
        );
        ctx.stroke();
        
        // North indicator
        const northX = 90 + Math.sin(-this.yaw) * 80;
        const northZ = 90 - Math.cos(-this.yaw) * 80;
        if (northX > 0 && northX < 180 && northZ > 0 && northZ < 180) {
            ctx.fillStyle = '#ff4444';
            ctx.font = '10px Orbitron';
            ctx.fillText('N', northX - 4, northZ + 4);
        }
    }

    reset() {
        this.position.set(0, this.height, -100);
        this.velocity.set(0, 0, 0);
        this.yaw = 0;
        this.pitch = 0;
        this.health = this.maxHealth;
        this.stamina = this.maxStamina;
        this.score = 0;
        this.kills = 0;
        this.headshots = 0;
        this.shakes = [];
        this.isSprinting = false;
        this.isCrouching = false;
        this.currentHeight = this.height;
        
        const overlay = document.getElementById('damage-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            overlay.classList.remove('critical');
        }
    }
}
