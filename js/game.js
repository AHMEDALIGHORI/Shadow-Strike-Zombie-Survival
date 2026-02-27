// ============================================
// SHADOW STRIKE: ZOMBIE SURVIVAL - Main Game Engine
// Wave-based zombie survival with combos, power-ups & upgrades
// ============================================

class Game {
    constructor() {
        this.state = 'loading';
        this.mode = 'survival';

        // Three.js
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.clock = new THREE.Clock();

        // Managers
        this.terrainManager = null;
        this.weaponManager = null;
        this.enemyManager = null;
        this.particleManager = null;
        this.player = null;

        // Game state
        this.wave = 0;
        this.waveTimer = 0;
        this.waveCooldown = 6;
        this.isWaveActive = false;
        this.gameTime = 0;
        this.totalZombieKills = 0;

        // Combo system
        this.combo = 0;
        this.comboTimer = 0;
        this.comboTimeout = 4.0;
        this.maxCombo = 0;
        this.comboMultiplier = 1;

        // Power-ups
        this.activePowerUps = [];
        this.powerUpDrops = [];

        // Upgrades
        this.currency = 0;
        this.upgrades = {
            damage:      { level: 0, maxLevel: 5, baseCost: 500,  desc: 'Damage +15%',       icon: '💥' },
            reloadSpeed: { level: 0, maxLevel: 5, baseCost: 400,  desc: 'Reload Speed +12%',  icon: '⚡' },
            maxHealth:   { level: 0, maxLevel: 5, baseCost: 600,  desc: 'Max Health +20',      icon: '❤️' },
            ammoCapacity:{ level: 0, maxLevel: 4, baseCost: 350,  desc: 'Reserve Ammo +25%',   icon: '🔫' },
            critChance:  { level: 0, maxLevel: 5, baseCost: 550,  desc: 'Crit Chance +8%',     icon: '🎯' },
            armor:       { level: 0, maxLevel: 4, baseCost: 700,  desc: 'Damage Reduction +10%',icon: '🛡️' },
        };
        this.armorReduction = 0;
        this.critChance = 0;

        // Settings
        this.settings = {
            sensitivity: 5,
            volume: 70,
            quality: 'medium',
            fov: 75
        };

        this.minimapCtx = null;
        this.shopOpen = false;

        this.init();
    }

    init() {
        this.simulateLoading();
        this.setupRenderer();
        this.setupScene();
        this.setupManagers();
        this.setupUI();
    }

    simulateLoading() {
        const loadingBar = document.getElementById('loading-bar');
        const loadingText = document.getElementById('loading-text');
        const stages = [
            { progress: 12, text: 'Initializing engine...' },
            { progress: 25, text: 'Generating terrain...' },
            { progress: 38, text: 'Loading weapon systems...' },
            { progress: 50, text: 'Spawning zombie horde...' },
            { progress: 65, text: 'Preparing power-ups...' },
            { progress: 78, text: 'Loading audio assets...' },
            { progress: 90, text: 'Calibrating scope...' },
            { progress: 100, text: 'Ready to deploy.' },
        ];

        let stageIndex = 0;
        const loadInterval = setInterval(() => {
            if (stageIndex < stages.length) {
                const stage = stages[stageIndex];
                if (loadingBar) loadingBar.style.width = stage.progress + '%';
                if (loadingText) loadingText.textContent = stage.text;
                stageIndex++;
            } else {
                clearInterval(loadInterval);
                setTimeout(() => this.showMenu(), 500);
            }
        }, 350);
    }

    setupRenderer() {
        const canvas = document.getElementById('game-canvas');
        this.renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: this.settings.quality !== 'low',
            alpha: false
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.settings.quality === 'ultra' ? 2 : 1.5));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = this.settings.quality === 'ultra' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.8;
        this.renderer.outputEncoding = THREE.sRGBEncoding;

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(
            this.settings.fov,
            window.innerWidth / window.innerHeight,
            0.1, 1000
        );
        this.camera.position.set(0, 1.7, -100);
    }

    setupManagers() {
        this.terrainManager = new TerrainManager(this.scene, this.settings.quality);
        this.terrainManager.generate();

        this.weaponManager = new WeaponManager();
        this.enemyManager = new EnemyManager(this.scene);
        this.particleManager = new ParticleManager(this.scene);
        this.player = new Player(this.camera);

        const minimapCanvas = document.getElementById('minimap-canvas');
        if (minimapCanvas) {
            this.minimapCtx = minimapCanvas.getContext('2d');
        }
    }

    setupUI() {
        // Menu buttons
        document.getElementById('btn-campaign')?.addEventListener('click', () => {
            this.mode = 'campaign';
            this.showBriefing();
        });
        document.getElementById('btn-survival')?.addEventListener('click', () => {
            this.mode = 'survival';
            this.showBriefing();
        });
        document.getElementById('btn-settings')?.addEventListener('click', () => this.showSettings());
        document.getElementById('btn-back-settings')?.addEventListener('click', () => this.hideSettings());
        document.getElementById('btn-start-mission')?.addEventListener('click', () => this.startGame());
        document.getElementById('btn-resume')?.addEventListener('click', () => this.resumeGame());
        document.getElementById('btn-restart')?.addEventListener('click', () => this.restartGame());
        document.getElementById('btn-quit')?.addEventListener('click', () => this.quitToMenu());
        document.getElementById('btn-retry')?.addEventListener('click', () => this.restartGame());
        document.getElementById('btn-menu')?.addEventListener('click', () => this.quitToMenu());

        // Settings sliders
        const sensitivity = document.getElementById('sensitivity');
        const sensValue = document.getElementById('sens-value');
        if (sensitivity) {
            sensitivity.addEventListener('input', (e) => {
                this.settings.sensitivity = parseInt(e.target.value);
                if (sensValue) sensValue.textContent = e.target.value;
                if (this.player) this.player.sensitivity = this.settings.sensitivity * 0.0004;
            });
        }
        const volume = document.getElementById('volume');
        const volValue = document.getElementById('vol-value');
        if (volume) {
            volume.addEventListener('input', (e) => {
                this.settings.volume = parseInt(e.target.value);
                if (volValue) volValue.textContent = e.target.value;
                audioManager.setVolume(this.settings.volume / 100);
            });
        }
        const fov = document.getElementById('fov');
        const fovValue = document.getElementById('fov-value');
        if (fov) {
            fov.addEventListener('input', (e) => {
                this.settings.fov = parseInt(e.target.value);
                if (fovValue) fovValue.textContent = e.target.value;
            });
        }

        // Key bindings
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Escape') {
                if (this.shopOpen) {
                    this.closeShop();
                } else if (this.state === 'playing') {
                    this.pauseGame();
                } else if (this.state === 'paused') {
                    this.resumeGame();
                }
            }
            // B key to open shop between waves
            if (e.code === 'KeyB' && this.state === 'playing' && !this.isWaveActive && !this.shopOpen) {
                this.openShop();
            }
        });

        // Mouse click
        document.addEventListener('mousedown', (e) => {
            if (this.state !== 'playing' || this.shopOpen) return;
            if (e.button === 0) this.handleFire();
            if (e.button === 2) this.weaponManager.toggleScope();
        });

        this.animate();
    }

    // ---- Menu / state management ----

    showMenu() {
        this.state = 'menu';
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('main-menu').style.display = 'flex';
        document.body.style.cursor = 'default';
    }

    showSettings() {
        this.state = 'settings';
        document.getElementById('settings-panel').style.display = 'flex';
    }

    hideSettings() {
        document.getElementById('settings-panel').style.display = 'none';
        if (this.state === 'settings') this.state = 'menu';
    }

    showBriefing() {
        this.state = 'briefing';
        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('mission-briefing').style.display = 'flex';

        const title = document.getElementById('mission-title');
        const desc = document.getElementById('mission-desc');
        const objList = document.getElementById('mission-objectives-list');

        if (this.mode === 'survival') {
            if (title) title.textContent = 'OPERATION: DEAD ZONE';
            if (desc) desc.textContent = 'The dead have risen. An endless horde of zombies is converging on your position. ' +
                'Each wave brings more dangerous abominations — runners, spitters, brutes, and worse. ' +
                'Survive as long as you can. Earn currency from kills to upgrade your weapons and abilities between waves.';
            if (objList) objList.innerHTML =
                '<li>Eliminate zombie hordes wave by wave</li>' +
                '<li>Earn currency to buy upgrades (B key between waves)</li>' +
                '<li>Build combos for score multipliers</li>' +
                '<li>Collect power-ups dropped by zombies</li>' +
                '<li>Survive. How long can you last?</li>';
        } else {
            if (title) title.textContent = 'OPERATION: PATIENT ZERO';
            if (desc) desc.textContent = 'Intel reports a massive zombie outbreak centered on an abandoned compound. ' +
                'Eliminate the infected targets before the horde spreads beyond containment. Precision is key.';
            if (objList) objList.innerHTML =
                '<li>Eliminate all zombie targets</li>' +
                '<li>Prioritize headshots for bonus damage</li>' +
                '<li>Survive the infection zone</li>';
        }
    }

    startGame() {
        this.state = 'playing';

        document.getElementById('mission-briefing').style.display = 'none';
        document.getElementById('game-hud').style.display = 'block';
        document.getElementById('game-over').style.display = 'none';

        audioManager.init();
        audioManager.setVolume(this.settings.volume / 100);
        audioManager.startAmbient();

        // Reset all state
        this.wave = 0;
        this.gameTime = 0;
        this.isWaveActive = false;
        this.waveTimer = 2;
        this.totalZombieKills = 0;
        this.combo = 0;
        this.comboTimer = 0;
        this.maxCombo = 0;
        this.comboMultiplier = 1;
        this.currency = 0;
        this.activePowerUps = [];
        this.shopOpen = false;
        this.armorReduction = 0;
        this.critChance = 0;

        // Reset upgrades
        for (const key in this.upgrades) {
            this.upgrades[key].level = 0;
        }

        // Clean up power-up drops
        for (const pu of this.powerUpDrops) {
            if (pu.mesh) this.scene.remove(pu.mesh);
        }
        this.powerUpDrops = [];

        this.player.reset();
        this.player.sensitivity = this.settings.sensitivity * 0.0004;
        this.weaponManager.reset();
        this.enemyManager.reset();
        this.particleManager.cleanup();

        this.updateCurrencyHUD();
        this.updateComboHUD();

        document.body.style.cursor = 'none';
        document.getElementById('game-canvas').requestPointerLock();
        this.clock.start();
    }

    // ---- Combat ----

    handleFire() {
        if (this.state !== 'playing') return;

        const result = this.weaponManager.fire(
            this.camera, this.terrainManager, this.enemyManager, this.particleManager
        );
        if (!result) return;

        // Screen shake
        this.player.shakes.push(Utils.createScreenShake(
            this.weaponManager.currentWeapon === 'sniper' ? 0.12 : 0.04,
            this.weaponManager.currentWeapon === 'sniper' ? 0.5 : 0.15
        ));

        // Shell casing
        const casingPos = this.camera.position.clone().add(
            new THREE.Vector3(0.3, -0.1, -0.3).applyQuaternion(this.camera.quaternion)
        );
        this.particleManager.createShellCasing(casingPos, this.player.yaw);

        // Crosshair recoil
        const crosshair = document.getElementById('crosshair');
        if (crosshair && !this.weaponManager.isScoped) {
            crosshair.classList.add('crosshair-recoil');
            setTimeout(() => crosshair.classList.remove('crosshair-recoil'), 400);
        }

        if (result.hit && result.enemy) {
            this.handleEnemyHit(result);
        } else if (result.hitPoint) {
            this.particleManager.createImpact(result.hitPoint, new THREE.Vector3(0, 1, 0));
            audioManager.playImpact();
        }
    }

    handleEnemyHit(result) {
        const enemy = result.enemy;
        this.weaponManager.shotsHit++;

        // Apply crit chance bonus
        let damage = result.damage;
        let isCrit = false;
        if (this.critChance > 0 && Math.random() < this.critChance) {
            damage *= 1.5;
            isCrit = true;
        }

        // Apply damage upgrade multiplier
        const dmgLevel = this.upgrades.damage.level;
        if (dmgLevel > 0) damage *= (1 + dmgLevel * 0.15);

        // Check for damage power-up
        if (this.hasPowerUp('doubleDamage')) damage *= 2;

        enemy.takeDamage(damage, result.headshot, this.player.position);

        // Zombie blood (green) instead of normal
        const bloodPos = result.hitPoint || enemy.mesh.position.clone();
        bloodPos.y = enemy.mesh.position.y + (result.headshot ? 2.3 : 1.5);
        this.particleManager.createZombieBlood(bloodPos, result.headshot);

        // Hit marker
        this.showHitMarker(result.headshot);

        if (result.headshot) {
            audioManager.playHeadshot();
        } else {
            audioManager.playHitMarker();
        }

        // Score with combo multiplier
        let points = 100;
        if (result.headshot) points += 150;
        if (isCrit) points += 75;
        if (result.distance > 100) points += Math.floor(result.distance);
        points = Math.floor(points * this.comboMultiplier);
        this.player.addScore(points);

        // Kill check
        if (!enemy.alive) {
            this.player.kills++;
            this.totalZombieKills++;
            if (result.headshot) this.player.headshots++;
            this.enemyManager.registerKill(enemy, result.headshot, result.distance);

            // Combo
            this.addCombo();

            // Currency earned
            let earned = 50 + this.wave * 5;
            if (result.headshot) earned += 30;
            if (enemy.type === 'brute') earned += 40;
            if (enemy.type === 'exploder') earned += 20;
            if (enemy.isBoss) earned += 100;
            earned = Math.floor(earned * this.comboMultiplier);
            this.currency += earned;
            this.updateCurrencyHUD();

            // Type-specific effects
            if (enemy.type === 'exploder') {
                const pos = enemy.mesh.position.clone();
                this.particleManager.createZombieExplosion(pos);
                // Damage nearby zombies
                this.enemyManager.enemies.forEach(other => {
                    if (other !== enemy && other.alive) {
                        const d = other.mesh.position.distanceTo(pos);
                        if (d < 6) {
                            other.takeDamage(80 * (1 - d / 6), false, pos);
                        }
                    }
                });
            }

            // Power-up drop chance
            this.tryDropPowerUp(enemy.mesh.position.clone());

            // Kill feed
            this.addKillFeed(result, enemy);

            // Notifications
            if (result.headshot) this.showNotification('HEADSHOT!', 'bonus');
            if (isCrit) this.showNotification('CRITICAL HIT!', 'bonus');
            if (result.distance > 150) this.showNotification(`LONG SHOT! ${Math.floor(result.distance)}m`, 'bonus');
            if (this.combo >= 5 && this.combo % 5 === 0) {
                this.showNotification(`${this.combo}x COMBO!`, 'combo');
            }
            if (enemy.isBoss) this.showNotification('BOSS ELIMINATED!', 'bonus');

            const scopeDist = document.getElementById('scope-distance');
            if (scopeDist) scopeDist.textContent = Math.floor(result.distance);
        }

        this.player.updateHUD();
    }

    // ---- Combo System ----

    addCombo() {
        this.combo++;
        this.comboTimer = this.comboTimeout;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;

        // Multiplier tiers
        if (this.combo >= 20) this.comboMultiplier = 4;
        else if (this.combo >= 15) this.comboMultiplier = 3;
        else if (this.combo >= 10) this.comboMultiplier = 2.5;
        else if (this.combo >= 5) this.comboMultiplier = 2;
        else if (this.combo >= 3) this.comboMultiplier = 1.5;
        else this.comboMultiplier = 1;

        if (this.combo === 5 || this.combo === 10 || this.combo === 15 || this.combo === 20) {
            audioManager.playComboMilestone();
        }
        this.updateComboHUD();
    }

    updateCombo(dt) {
        if (this.combo > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.combo = 0;
                this.comboMultiplier = 1;
                this.comboTimer = 0;
                this.updateComboHUD();
            } else {
                // Pulse effect
                const comboMeter = document.getElementById('combo-fill');
                if (comboMeter) {
                    comboMeter.style.width = (this.comboTimer / this.comboTimeout * 100) + '%';
                }
            }
        }
    }

    updateComboHUD() {
        const comboCount = document.getElementById('combo-count');
        const comboMult = document.getElementById('combo-multiplier');
        const comboContainer = document.getElementById('combo-container');
        const comboFill = document.getElementById('combo-fill');

        if (comboContainer) {
            comboContainer.style.display = this.combo > 0 ? 'block' : 'none';
        }
        if (comboCount) comboCount.textContent = this.combo;
        if (comboMult) comboMult.textContent = this.comboMultiplier + 'x';
        if (comboFill) comboFill.style.width = (this.comboTimer / this.comboTimeout * 100) + '%';
    }

    // ---- Power-ups ----

    tryDropPowerUp(position) {
        // ~15% chance to drop a power-up
        if (Math.random() > 0.15) return;
        if (this.powerUpDrops.length >= 5) return;

        const types = [
            { type: 'doubleDamage', color: 0xff4444, label: '2x DMG',  duration: 15 },
            { type: 'rapidFire',    color: 0xffaa22, label: 'RAPID',   duration: 12 },
            { type: 'heal',         color: 0x44ff44, label: 'HEAL',    duration: 0  },
            { type: 'ammo',         color: 0x4488ff, label: 'AMMO',    duration: 0  },
            { type: 'slowMotion',   color: 0xaa44ff, label: 'SLOW-MO', duration: 8  },
        ];
        const pu = types[Math.floor(Math.random() * types.length)];

        // Create floating pickup mesh
        const geo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
        const mat = new THREE.MeshStandardMaterial({
            color: pu.color, emissive: pu.color, emissiveIntensity: 0.5,
            roughness: 0.3, metalness: 0.5, transparent: true, opacity: 0.9
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.position.y = 0.8;
        this.scene.add(mesh);

        // Glow
        const glowGeo = new THREE.SphereGeometry(0.9, 8, 8);
        const glowMat = new THREE.MeshBasicMaterial({
            color: pu.color, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending
        });
        const glow = new THREE.Mesh(glowGeo, glowMat);
        mesh.add(glow);

        this.powerUpDrops.push({
            ...pu, mesh, lifetime: 20 // Disappears after 20 seconds
        });
    }

    updatePowerUps(dt) {
        // Animate & check pickup of dropped power-ups
        for (let i = this.powerUpDrops.length - 1; i >= 0; i--) {
            const pu = this.powerUpDrops[i];
            pu.lifetime -= dt;
            pu.mesh.rotation.y += dt * 2;
            pu.mesh.position.y = 0.8 + Math.sin(Date.now() * 0.003) * 0.2;

            // Check player proximity
            const dist = pu.mesh.position.distanceTo(this.player.position);
            if (dist < 2.5) {
                this.collectPowerUp(pu);
                this.scene.remove(pu.mesh);
                this.powerUpDrops.splice(i, 1);
                continue;
            }

            if (pu.lifetime <= 0) {
                // Fade out
                this.scene.remove(pu.mesh);
                this.powerUpDrops.splice(i, 1);
            }
        }

        // Tick active power-up durations
        for (let i = this.activePowerUps.length - 1; i >= 0; i--) {
            const ap = this.activePowerUps[i];
            ap.remaining -= dt;
            if (ap.remaining <= 0) {
                this.deactivatePowerUp(ap);
                this.activePowerUps.splice(i, 1);
            }
        }

        this.updatePowerUpHUD();
    }

    collectPowerUp(pu) {
        audioManager.playPowerUp();
        this.particleManager.createPowerUpEffect(pu.mesh.position.clone(), pu.color);
        this.showNotification(`${pu.label} COLLECTED!`, 'powerup');

        if (pu.type === 'heal') {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + 50);
            this.player.updateHUD();
            return;
        }
        if (pu.type === 'ammo') {
            this.weaponManager.weapons.sniper.reserveAmmo = Math.min(40,
                this.weaponManager.weapons.sniper.reserveAmmo + 15);
            this.weaponManager.weapons.pistol.reserveAmmo = Math.min(90,
                this.weaponManager.weapons.pistol.reserveAmmo + 30);
            this.weaponManager.updateHUD();
            return;
        }

        // Timed power-ups
        // Remove existing of same type
        this.activePowerUps = this.activePowerUps.filter(ap => ap.type !== pu.type);

        if (pu.type === 'rapidFire') {
            this.weaponManager.weapons.sniper.fireRate *= 0.5;
            this.weaponManager.weapons.pistol.fireRate *= 0.5;
        }

        this.activePowerUps.push({
            type: pu.type, label: pu.label, color: pu.color,
            remaining: pu.duration, duration: pu.duration
        });
    }

    deactivatePowerUp(ap) {
        if (ap.type === 'rapidFire') {
            // Restore original fire rates
            this.weaponManager.weapons.sniper.fireRate = 1.2;
            this.weaponManager.weapons.pistol.fireRate = 0.2;
        }
    }

    hasPowerUp(type) {
        return this.activePowerUps.some(ap => ap.type === type);
    }

    updatePowerUpHUD() {
        const container = document.getElementById('powerup-indicators');
        if (!container) return;

        container.innerHTML = '';
        for (const ap of this.activePowerUps) {
            const div = document.createElement('div');
            div.className = 'powerup-indicator';
            div.style.borderColor = '#' + ap.color.toString(16).padStart(6, '0');
            const pct = (ap.remaining / ap.duration) * 100;
            div.innerHTML = `<span class="pu-label">${ap.label}</span>
                <div class="pu-timer-bar"><div class="pu-timer-fill" style="width:${pct}%;background:#${ap.color.toString(16).padStart(6,'0')}"></div></div>`;
            container.appendChild(div);
        }
    }

    // ---- Upgrade Shop ----

    openShop() {
        this.shopOpen = true;
        document.exitPointerLock();
        document.body.style.cursor = 'default';

        const shop = document.getElementById('upgrade-shop');
        if (!shop) return;
        shop.style.display = 'flex';

        this.renderShopItems();
    }

    closeShop() {
        this.shopOpen = false;
        const shop = document.getElementById('upgrade-shop');
        if (shop) shop.style.display = 'none';
        document.body.style.cursor = 'none';
        document.getElementById('game-canvas').requestPointerLock();
    }

    renderShopItems() {
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = '';

        for (const [key, upg] of Object.entries(this.upgrades)) {
            const cost = this.getUpgradeCost(key);
            const maxed = upg.level >= upg.maxLevel;
            const canAfford = this.currency >= cost;

            const card = document.createElement('div');
            card.className = 'shop-card' + (maxed ? ' maxed' : '') + (!canAfford && !maxed ? ' locked' : '');
            card.innerHTML = `
                <div class="shop-icon">${upg.icon}</div>
                <div class="shop-name">${key.replace(/([A-Z])/g, ' $1').toUpperCase()}</div>
                <div class="shop-desc">${upg.desc}</div>
                <div class="shop-level">LVL ${upg.level}/${upg.maxLevel}</div>
                <div class="shop-cost">${maxed ? 'MAXED' : '$' + cost}</div>
            `;

            if (!maxed && canAfford) {
                card.addEventListener('click', () => this.purchaseUpgrade(key));
            }
            grid.appendChild(card);
        }

        const currencyEl = document.getElementById('shop-currency');
        if (currencyEl) currencyEl.textContent = '$' + this.currency;
    }

    getUpgradeCost(key) {
        const upg = this.upgrades[key];
        return Math.floor(upg.baseCost * (1 + upg.level * 0.5));
    }

    purchaseUpgrade(key) {
        const cost = this.getUpgradeCost(key);
        if (this.currency < cost) return;
        if (this.upgrades[key].level >= this.upgrades[key].maxLevel) return;

        this.currency -= cost;
        this.upgrades[key].level++;

        audioManager.playUpgrade();
        this.applyUpgrade(key);
        this.updateCurrencyHUD();
        this.renderShopItems();
    }

    applyUpgrade(key) {
        const level = this.upgrades[key].level;
        switch (key) {
            case 'damage':
                // Applied dynamically in handleEnemyHit
                break;
            case 'reloadSpeed':
                this.weaponManager.weapons.sniper.reloadTime = 3.0 * (1 - level * 0.12);
                this.weaponManager.weapons.pistol.reloadTime = 1.8 * (1 - level * 0.12);
                break;
            case 'maxHealth':
                this.player.maxHealth = 100 + level * 20;
                this.player.health = Math.min(this.player.health + 20, this.player.maxHealth);
                this.player.updateHUD();
                break;
            case 'ammoCapacity':
                // Extra reserve
                this.weaponManager.weapons.sniper.reserveAmmo += 5;
                this.weaponManager.weapons.pistol.reserveAmmo += 10;
                this.weaponManager.updateHUD();
                break;
            case 'critChance':
                this.critChance = level * 0.08;
                break;
            case 'armor':
                this.armorReduction = level * 0.10;
                break;
        }
    }

    updateCurrencyHUD() {
        const el = document.getElementById('currency-value');
        if (el) el.textContent = '$' + this.currency;
    }

    // ---- HUD helpers ----

    showHitMarker(isHeadshot) {
        const hitMarker = document.getElementById('hit-marker');
        if (!hitMarker) return;
        hitMarker.style.display = 'block';
        if (isHeadshot) hitMarker.classList.add('headshot');
        else hitMarker.classList.remove('headshot');
        setTimeout(() => { hitMarker.style.display = 'none'; }, 200);
    }

    addKillFeed(result, enemy) {
        const killFeed = document.getElementById('kill-feed');
        if (!killFeed) return;

        const entry = document.createElement('div');
        const typeName = enemy.type ? enemy.type.toUpperCase() : 'ZOMBIE';
        const method = result.headshot ? '🎯 HEADSHOT' : '💀 ELIMINATED';
        const dist = Math.floor(result.distance) + 'm';
        entry.className = 'kill-entry' + (result.headshot ? ' headshot' : '');
        entry.textContent = `${method} ${typeName} — ${dist}`;

        killFeed.prepend(entry);
        while (killFeed.children.length > 5) killFeed.removeChild(killFeed.lastChild);
        setTimeout(() => { if (entry.parentNode) entry.parentNode.removeChild(entry); }, 5000);
    }

    showNotification(text, type) {
        const area = document.getElementById('notification-area');
        if (!area) return;
        const notif = document.createElement('div');
        notif.className = 'notification' + (type ? ' ' + type : '');
        notif.textContent = text;
        area.appendChild(notif);
        setTimeout(() => { if (notif.parentNode) notif.parentNode.removeChild(notif); }, 2500);
    }

    // ---- Game flow ----

    pauseGame() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        document.getElementById('pause-menu').style.display = 'flex';
        document.exitPointerLock();
        document.body.style.cursor = 'default';
    }

    resumeGame() {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        document.getElementById('pause-menu').style.display = 'none';
        document.body.style.cursor = 'none';
        document.getElementById('game-canvas').requestPointerLock();
    }

    restartGame() {
        document.getElementById('pause-menu').style.display = 'none';
        document.getElementById('game-over').style.display = 'none';
        this.startGame();
    }

    quitToMenu() {
        this.state = 'menu';
        document.getElementById('pause-menu').style.display = 'none';
        document.getElementById('game-over').style.display = 'none';
        document.getElementById('game-hud').style.display = 'none';
        document.getElementById('main-menu').style.display = 'flex';
        document.exitPointerLock();
        document.body.style.cursor = 'default';

        this.enemyManager.reset();
        this.particleManager.cleanup();
        for (const pu of this.powerUpDrops) { if (pu.mesh) this.scene.remove(pu.mesh); }
        this.powerUpDrops = [];
    }

    gameOver() {
        this.state = 'gameover';
        document.getElementById('game-hud').style.display = 'none';
        document.getElementById('game-over').style.display = 'flex';
        document.exitPointerLock();
        document.body.style.cursor = 'default';

        const scopeOverlay = document.getElementById('scope-overlay');
        if (scopeOverlay) scopeOverlay.style.display = 'none';

        const goTitle = document.getElementById('gameover-title');
        const goKills = document.getElementById('go-kills');
        const goHeadshots = document.getElementById('go-headshots');
        const goAccuracy = document.getElementById('go-accuracy');
        const goLongest = document.getElementById('go-longest');
        const goScore = document.getElementById('go-score');
        const goWave = document.getElementById('go-wave');
        const goCombo = document.getElementById('go-combo');

        if (goTitle) goTitle.textContent = this.wave > 5 ? 'YOU SURVIVED' : 'OVERRUN';
        if (goKills) goKills.textContent = this.totalZombieKills;
        if (goHeadshots) goHeadshots.textContent = this.player.headshots;
        if (goAccuracy) goAccuracy.textContent = this.weaponManager.getAccuracy() + '%';
        if (goLongest) goLongest.textContent = Math.floor(this.enemyManager.longestShot) + 'm';
        if (goScore) goScore.textContent = this.player.score;
        if (goWave) goWave.textContent = this.wave;
        if (goCombo) goCombo.textContent = this.maxCombo;
    }

    // ---- Main update loop ----

    updateGame(dt) {
        if (this.state !== 'playing') return;
        if (this.shopOpen) return;

        this.gameTime += dt;

        // Slow-motion power-up
        let gameDt = dt;
        if (this.hasPowerUp('slowMotion')) {
            gameDt = dt * 0.4;
        }

        this.player.update(gameDt, this.terrainManager, this.weaponManager);
        this.weaponManager.update(gameDt);

        // Update enemies & get combat results
        const combatResults = this.enemyManager.update(gameDt, this.player.position, this.terrainManager);

        for (const result of combatResults) {
            if (result.type === 'melee' && result.hit) {
                let dmg = result.damage;
                if (this.armorReduction > 0) dmg *= (1 - this.armorReduction);
                const isDead = this.player.takeDamage(dmg, result.from);
                if (isDead) { this.gameOver(); return; }
            }
            if (result.type === 'projectile' && result.hit) {
                let dmg = result.damage;
                if (this.armorReduction > 0) dmg *= (1 - this.armorReduction);
                const isDead = this.player.takeDamage(dmg, result.from);
                if (isDead) { this.gameOver(); return; }
                this.particleManager.createSpitterImpact(this.player.position.clone());
            }
            if (result.type === 'explosion' && result.hit) {
                const distToExplosion = result.position.distanceTo(this.player.position);
                if (distToExplosion < result.radius) {
                    let dmg = result.damage * (1 - distToExplosion / result.radius);
                    if (this.armorReduction > 0) dmg *= (1 - this.armorReduction);
                    const isDead = this.player.takeDamage(dmg, result.from);
                    if (isDead) { this.gameOver(); return; }
                    this.player.shakes.push(Utils.createScreenShake(0.2, 0.6));
                }
                this.particleManager.createZombieExplosion(result.position);
            }
        }

        this.particleManager.update(gameDt);
        this.updateCombo(gameDt);
        this.updatePowerUps(gameDt);
        this.updateWaves(gameDt);

        this.player.updateCompass();

        // Update wave counter on HUD
        const waveCount = document.getElementById('wave-count');
        if (waveCount) waveCount.textContent = this.wave;

        const zombieCount = document.getElementById('zombie-count');
        if (zombieCount) zombieCount.textContent = this.totalZombieKills;

        if (this.minimapCtx) {
            this.player.updateMinimap(this.minimapCtx, this.terrainManager);
            this.enemyManager.updateMinimap(this.minimapCtx, this.player.position, 0.8);
        }
    }

    updateWaves(dt) {
        const aliveCount = this.enemyManager.getAliveCount();

        if (!this.isWaveActive) {
            this.waveTimer -= dt;

            // Show shop hint
            const shopHint = document.getElementById('shop-hint');
            if (shopHint) {
                shopHint.style.display = this.wave > 0 ? 'block' : 'none';
                if (this.wave > 0) {
                    const t = Math.max(0, Math.ceil(this.waveTimer));
                    shopHint.textContent = `Next wave in ${t}s — Press B for upgrades`;
                }
            }

            if (this.waveTimer <= 0) {
                this.wave++;
                this.isWaveActive = true;
                this.enemyManager.spawnWave(this.terrainManager, this.wave);
                this.showWaveNotification(this.wave);

                if (shopHint) shopHint.style.display = 'none';
                if (this.shopOpen) this.closeShop();
            }
        } else {
            const shopHint = document.getElementById('shop-hint');
            if (shopHint) shopHint.style.display = 'none';

            if (aliveCount === 0) {
                this.isWaveActive = false;
                this.waveTimer = this.waveCooldown;

                const waveBonus = this.wave * 500;
                this.player.addScore(waveBonus);
                this.currency += Math.floor(this.wave * 150);
                this.updateCurrencyHUD();

                this.showNotification(`WAVE ${this.wave} CLEARED! +${waveBonus} pts`, 'bonus');

                // Heal between waves
                const healAmount = 20 + this.upgrades.maxHealth.level * 5;
                this.player.health = Math.min(this.player.maxHealth, this.player.health + healAmount);

                // Resupply
                const ammoBonus = 1 + this.upgrades.ammoCapacity.level * 0.25;
                this.weaponManager.weapons.sniper.reserveAmmo = Math.min(
                    25 + this.upgrades.ammoCapacity.level * 5,
                    this.weaponManager.weapons.sniper.reserveAmmo + Math.floor(10 * ammoBonus)
                );
                this.weaponManager.weapons.pistol.reserveAmmo = Math.min(
                    60 + this.upgrades.ammoCapacity.level * 10,
                    this.weaponManager.weapons.pistol.reserveAmmo + Math.floor(15 * ammoBonus)
                );
                this.weaponManager.updateHUD();
                this.player.updateHUD();
            }
        }
    }

    showWaveNotification(wave) {
        const waveNotif = document.getElementById('wave-notification');
        const waveText = document.getElementById('wave-text');
        const waveSubText = document.getElementById('wave-sub-text');

        if (waveNotif && waveText) {
            const isBoss = wave % 5 === 0;
            waveText.textContent = isBoss ? `BOSS WAVE ${wave}` : `WAVE ${wave}`;
            if (waveSubText) {
                const types = this.enemyManager.getZombieTypesForWave(wave);
                const typeNames = types.map(t => t.toUpperCase());
                waveSubText.textContent = typeNames.join(' + ');
            }
            waveNotif.style.display = 'block';
            waveNotif.className = isBoss ? 'wave-boss' : '';
            setTimeout(() => { waveNotif.style.display = 'none'; }, 3000);
        }
    }

    // ---- Render loop ----

    animate() {
        requestAnimationFrame(() => this.animate());
        const dt = Math.min(this.clock.getDelta(), 0.05);

        if (this.state === 'playing') {
            this.updateGame(dt);
        }

        this.renderer.render(this.scene, this.camera);
    }
}

// ============================================
// INITIALIZE GAME
// ============================================
window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
