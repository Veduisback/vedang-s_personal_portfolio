/**
 * Space Effects & WebGL Engine
 * - Fullscreen / Hero GLSL Fragment Shader (Cosmic Plasma & Warp)
 * - Three.js 3D Background Objects (Interactive orientation & mouse response)
 * - Scroll Entrance Animations (Left & Right coming to center)
 * - Custom Space Theme Cursor (Star trail, magnetic reticle, lerp smooth motion)
 */

(function () {
    'use strict';

    // Global mouse tracking state
    const mouse = {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        targetX: window.innerWidth / 2,
        targetY: window.innerHeight / 2,
        normX: 0,
        normY: 0,
        targetNormX: 0,
        targetNormY: 0
    };

    window.addEventListener('mousemove', (e) => {
        mouse.targetX = e.clientX;
        mouse.targetY = e.clientY;
        mouse.targetNormX = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.targetNormY = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    // Smooth lerp mouse coordinates
    function updateMouseLerp() {
        mouse.x += (mouse.targetX - mouse.x) * 0.1;
        mouse.y += (mouse.targetY - mouse.y) * 0.1;
        mouse.normX += (mouse.targetNormX - mouse.normX) * 0.08;
        mouse.normY += (mouse.targetNormY - mouse.normY) * 0.08;
    }


    /* =========================================================
       1. SCROLL-TRIGGERED ENTRANCE ANIMATIONS (RUNS FIRST & REVEALS IMMEDIATELY)
       ========================================================= */

    function initScrollReveal() {
        const revealElements = document.querySelectorAll('[data-scroll-reveal], .reveal-on-scroll');
        if (!revealElements.length) return;

        // Reveal elements that are already inside or near the current viewport on page load
        function checkViewportElements() {
            revealElements.forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
                    el.classList.add('is-visible');
                }
            });
        }

        checkViewportElements();

        const observerOptions = {
            root: null,
            rootMargin: '0px 0px -40px 0px',
            threshold: 0.05
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                }
            });
        }, observerOptions);

        revealElements.forEach(el => {
            observer.observe(el);
        });

        // Backup safety: ensure everything visible after 1 second
        setTimeout(checkViewportElements, 1000);
    }


    /* =========================================================
       2. GLSL FRAGMENT SHADER BACKGROUND (HERO CANVAS)
       ========================================================= */

    function initGLSLShader() {
        const canvas = document.getElementById('glsl-hero-canvas');
        if (!canvas) return;

        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (!gl) {
            console.warn("WebGL not supported for GLSL hero shader.");
            return;
        }

        function resizeCanvas() {
            const parent = canvas.parentElement || document.body;
            canvas.width = parent.clientWidth || window.innerWidth;
            canvas.height = parent.clientHeight || window.innerHeight;
            gl.viewport(0, 0, canvas.width, canvas.height);
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Vertex Shader
        const vsSource = `
            attribute vec2 position;
            void main() {
                gl_Position = vec4(position, 0.0, 1.0);
            }
        `;

        // Fully portable, highly dynamic GLSL Fragment Shader: Cosmic Plasma Nebula
        const fsSource = `
            precision highp float;

            uniform vec2 u_resolution;
            uniform float u_time;
            uniform vec2 u_mouse;

            // Simplex Noise algorithm
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

            float snoise(vec2 v) {
                const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                                 -0.577350269189626, 0.024390243902439);
                vec2 i  = floor(v + dot(v, C.yy) );
                vec2 x0 = v -   i + dot(i, C.xx);
                vec2 i1;
                i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                vec4 x12 = x0.xyxy + C.xxzz;
                x12.xy -= i1;
                i = mod289(i);
                vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
                    + i.x + vec3(0.0, i1.x, 1.0 ));
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
                m = m*m;
                m = m*m;
                vec3 x = 2.0 * fract(p * C.www) - 1.0;
                vec3 h = abs(x) - 0.5;
                vec3 ox = floor(x + 0.5);
                vec3 a0 = x - ox;
                m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                vec3 g;
                g.x  = a0.x  * x0.x  + h.x  * x0.y;
                g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                return 130.0 * dot(m, g);
            }

            void main() {
                vec2 st = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / min(u_resolution.x, u_resolution.y);
                
                // Distort space coordinates with mouse position
                vec2 mouseOffset = (u_mouse / u_resolution - 0.5) * 0.5;
                st += mouseOffset;

                float t = u_time * 0.3;

                // Organic plasma vortex noise layers
                float n1 = snoise(st * 1.6 + vec2(t * 0.35, t * 0.25));
                float n2 = snoise(st * 3.2 - vec2(t * 0.5, n1));
                float n3 = snoise(st * 5.5 + vec2(n2, t * 0.45));

                float nebula = n1 * 0.5 + n2 * 0.3 + n3 * 0.2;

                // Rich palette definition (Dark Space Indigo -> Purple -> Cyan -> Pink energy)
                vec3 darkBg   = vec3(0.03, 0.03, 0.06);
                vec3 purpleCol = vec3(0.54, 0.36, 0.96); // #8b5cf6
                vec3 blueCol   = vec3(0.22, 0.74, 0.97); // #38bdf8
                vec3 pinkCol   = vec3(0.92, 0.28, 0.60); // #ec4899

                vec3 color = mix(darkBg, purpleCol, smoothstep(-0.2, 0.6, nebula));
                color = mix(color, blueCol, smoothstep(0.1, 0.75, n2));
                color = mix(color, pinkCol, pow(max(0.0, n3), 2.2) * 0.6);

                // Portable cosmic grid without derivatives
                vec2 grid = abs(fract(st * 7.0 - 0.5) - 0.5);
                float line = min(grid.x, grid.y);
                float gridPattern = smoothstep(0.035, 0.0, line);
                color += vec3(0.35, 0.25, 0.7) * gridPattern * 0.08;

                // Radial vignette edge blend
                float dist = length(st);
                float alpha = smoothstep(1.9, 0.3, dist);

                gl_FragColor = vec4(color * alpha, alpha * 0.9);
            }
        `;

        function createShader(gl, type, source) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                console.error("Shader Compile Error:", gl.getShaderInfoLog(shader));
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        }

        const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
        const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
        if (!vs || !fs) return;

        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error("Program Link Error:", gl.getProgramInfoLog(program));
            return;
        }

        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
            -1, -1,
             1, -1,
            -1,  1,
            -1,  1,
             1, -1,
             1,  1,
        ]), gl.STATIC_DRAW);

        const positionLocation = gl.getAttribLocation(program, "position");
        const resolutionLoc = gl.getUniformLocation(program, "u_resolution");
        const timeLoc = gl.getUniformLocation(program, "u_time");
        const mouseLoc = gl.getUniformLocation(program, "u_mouse");

        const startTime = performance.now();

        function renderGLSL() {
            updateMouseLerp();
            const currentTime = (performance.now() - startTime) * 0.001;

            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            gl.useProgram(program);
            gl.enableVertexAttribArray(positionLocation);
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

            gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
            gl.uniform1f(timeLoc, currentTime);
            gl.uniform2f(mouseLoc, mouse.x, canvas.height - mouse.y);

            gl.drawArrays(gl.TRIANGLES, 0, 6);

            requestAnimationFrame(renderGLSL);
        }

        renderGLSL();
    }


    /* =========================================================
       3. THREE.JS 3D BACKGROUND OBJECTS (INTERACTIVE ORIENTATION)
       ========================================================= */

    function initThreeJSBackground() {
        const canvas = document.getElementById('three-bg-canvas');
        if (!canvas || typeof THREE === 'undefined') {
            console.warn("Three.js not found or canvas missing.");
            return;
        }

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.z = 15;

        const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const objectsGroup = new THREE.Group();
        scene.add(objectsGroup);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
        scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0x8b5cf6, 2.5, 60);
        pointLight1.position.set(12, 12, 12);
        scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0x38bdf8, 2.5, 60);
        pointLight2.position.set(-12, -12, 12);
        scene.add(pointLight2);

        // 3D Geometries
        const geometries = [
            new THREE.IcosahedronGeometry(1.3, 0),
            new THREE.TorusGeometry(1.1, 0.35, 16, 50),
            new THREE.OctahedronGeometry(1.2, 0),
            new THREE.DodecahedronGeometry(1.1, 0),
            new THREE.TorusKnotGeometry(0.85, 0.28, 64, 16)
        ];

        const createWireframeMat = (colorHex) => new THREE.MeshStandardMaterial({
            color: colorHex,
            wireframe: true,
            roughness: 0.15,
            metalness: 0.85,
            emissive: colorHex,
            emissiveIntensity: 0.25
        });

        const materials = [
            createWireframeMat(0x8b5cf6), // Purple
            createWireframeMat(0x38bdf8), // Cyan
            createWireframeMat(0xec4899), // Pink
            createWireframeMat(0xa78bfa)  // Purple Light
        ];

        const objectsList = [];
        const numObjects = 16;

        for (let i = 0; i < numObjects; i++) {
            const geom = geometries[i % geometries.length];
            const mat = materials[i % materials.length];

            const mesh = new THREE.Mesh(geom, mat);

            // Spread nicely in 3D space
            mesh.position.x = (Math.random() - 0.5) * 34;
            mesh.position.y = (Math.random() - 0.5) * 48;
            mesh.position.z = (Math.random() - 0.5) * 16 - 2;

            mesh.rotation.x = Math.random() * Math.PI;
            mesh.rotation.y = Math.random() * Math.PI;

            const scale = 0.65 + Math.random() * 0.75;
            mesh.scale.set(scale, scale, scale);

            mesh.userData = {
                baseScale: scale,
                rotSpeedX: (Math.random() - 0.5) * 0.018,
                rotSpeedY: (Math.random() - 0.5) * 0.018,
                floatSpeed: 0.0012 + Math.random() * 0.002,
                floatOffset: Math.random() * Math.PI * 2
            };

            objectsGroup.add(mesh);
            objectsList.push(mesh);
        }

        // Particle Starfield
        const particlesCount = 300;
        const particleGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(particlesCount * 3);
        const colors = new Float32Array(particlesCount * 3);

        for (let i = 0; i < particlesCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 45;
            positions[i + 1] = (Math.random() - 0.5) * 55;
            positions[i + 2] = (Math.random() - 0.5) * 22 - 5;

            colors[i] = 0.5 + Math.random() * 0.5;
            colors[i + 1] = 0.6 + Math.random() * 0.4;
            colors[i + 2] = 0.9 + Math.random() * 0.1;
        }

        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const particleMat = new THREE.PointsMaterial({
            size: 0.13,
            vertexColors: true,
            transparent: true,
            opacity: 0.85
        });

        const starField = new THREE.Points(particleGeo, particleMat);
        scene.add(starField);

        // Window Resize
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        const clock = new THREE.Clock();

        function animateThree() {
            requestAnimationFrame(animateThree);

            const elapsedTime = clock.getElapsedTime();

            // Smooth orientation rotation based on cursor position
            const targetGroupRotY = mouse.normX * 0.4;
            const targetGroupRotX = -mouse.normY * 0.4;

            objectsGroup.rotation.y += (targetGroupRotY - objectsGroup.rotation.y) * 0.05;
            objectsGroup.rotation.x += (targetGroupRotX - objectsGroup.rotation.x) * 0.05;

            // Parallax scroll effect
            const scrollY = window.scrollY || window.pageYOffset;
            camera.position.y = -scrollY * 0.007;

            // Rotate floating meshes
            objectsList.forEach((mesh) => {
                const data = mesh.userData;
                mesh.position.y += Math.sin(elapsedTime * 1.5 + data.floatOffset) * data.floatSpeed;
                mesh.rotation.x += data.rotSpeedX;
                mesh.rotation.y += data.rotSpeedY;
                mesh.rotation.z = Math.sin(elapsedTime + data.floatOffset) * 0.15 + mouse.normX * 0.25;
            });

            starField.rotation.y = elapsedTime * 0.02;

            renderer.render(scene, camera);
        }

        animateThree();
    }


    /* =========================================================
       4. CUSTOM SPACE THEME CURSOR
       ========================================================= */

    function initCustomSpaceCursor() {
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            return;
        }

        document.body.classList.add('has-custom-cursor');

        let cursorContainer = document.getElementById('space-cursor-container');
        if (!cursorContainer) {
            cursorContainer = document.createElement('div');
            cursorContainer.id = 'space-cursor-container';
            cursorContainer.innerHTML = `
                <div id="space-cursor-dot"></div>
                <div id="space-cursor-ring">
                    <span class="ring-node node-n"></span>
                    <span class="ring-node node-e"></span>
                    <span class="ring-node node-s"></span>
                    <span class="ring-node node-w"></span>
                </div>
            `;
            document.body.appendChild(cursorContainer);
        }

        const cursorDot = document.getElementById('space-cursor-dot');
        const cursorRing = document.getElementById('space-cursor-ring');

        let ringX = mouse.x, ringY = mouse.y;
        let isHovered = false;

        function updateCursor() {
            cursorDot.style.transform = `translate3d(${mouse.targetX}px, ${mouse.targetY}px, 0)`;

            ringX += (mouse.targetX - ringX) * 0.2;
            ringY += (mouse.targetY - ringY) * 0.2;

            const scale = isHovered ? 1.85 : 1.0;
            cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) scale(${scale})`;

            requestAnimationFrame(updateCursor);
        }

        requestAnimationFrame(updateCursor);

        const interactiveSelector = 'a, button, input, textarea, .btn, .card, .skill-card, .project-card, .about-card, .hero-terminal, .social-icon, .stat';

        document.addEventListener('mouseover', (e) => {
            if (e.target.closest(interactiveSelector)) {
                isHovered = true;
                cursorContainer.classList.add('cursor-hover');
            }
        });

        document.addEventListener('mouseout', (e) => {
            if (e.target.closest(interactiveSelector)) {
                isHovered = false;
                cursorContainer.classList.remove('cursor-hover');
            }
        });

        document.addEventListener('click', (e) => {
            createSpaceSparkles(e.clientX, e.clientY);
        });

        function createSpaceSparkles(x, y) {
            const count = 8;
            for (let i = 0; i < count; i++) {
                const p = document.createElement('div');
                p.className = 'space-particle';
                document.body.appendChild(p);

                const angle = (i / count) * Math.PI * 2;
                const speed = 25 + Math.random() * 35;
                const destX = Math.cos(angle) * speed;
                const destY = Math.sin(angle) * speed;

                p.style.left = `${x}px`;
                p.style.top = `${y}px`;

                const anim = p.animate([
                    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                    { transform: `translate(${destX - 50}%, ${destY - 50}%) scale(0)`, opacity: 0 }
                ], {
                    duration: 500 + Math.random() * 200,
                    easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)'
                });

                anim.onfinish = () => p.remove();
            }
        }
    }


    /* =========================================================
       INITIALIZATION WITH SAFE FALLBACKS
       ========================================================= */

    function boot() {
        try { initScrollReveal(); } catch (e) { console.error('ScrollReveal Error:', e); }
        try { initCustomSpaceCursor(); } catch (e) { console.error('Cursor Error:', e); }
        try { initGLSLShader(); } catch (e) { console.error('GLSL Shader Error:', e); }
        try { initThreeJSBackground(); } catch (e) { console.error('ThreeJS Error:', e); }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

})();
