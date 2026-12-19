/* ==========================================================================
   Creative Canvas Script
   - 60FPS Generative Motion Graphics Canvas Engine (Fluid Ribbons, Click Ripples)
   - Interactive Bezier Vector Curve Tool (Live UI/UX Vector Computation)
   - Draggable Desk Cards with Spring Inertia & 3D Tilt Parallax
   - Minimal Mascot with Eye-Tracking & Interactions
   ========================================================================== */

(function () {
    'use strict';

    // ── 1. 60FPS Generative Motion Graphics Canvas (Fluid Wave Ribbons) ──
    const motionCanvas = document.getElementById('motionCanvas');
    if (motionCanvas) {
        const ctx = motionCanvas.getContext('2d');
        let width = 0, height = 0, dpr = 1;
        let animationFrameId;
        let isVisible = true;
        let time = 0;

        // Mouse interaction state
        const mouse = {
            x: -9999,
            y: -9999,
            vx: 0,
            vy: 0,
            lastX: 0,
            lastY: 0,
            isDown: false
        };

        // Shockwave ripples on click
        const ripples = [];

        function resize() {
            const rect = motionCanvas.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            motionCanvas.width = width * dpr;
            motionCanvas.height = height * dpr;
            ctx.scale(dpr, dpr);
        }

        window.addEventListener('resize', resize, { passive: true });
        resize();

        // Mouse listeners
        const deskContainer = document.getElementById('hero-desk') || window;
        deskContainer.addEventListener('pointermove', (e) => {
            const rect = motionCanvas.getBoundingClientRect();
            const curX = e.clientX - rect.left;
            const curY = e.clientY - rect.top;
            mouse.vx = curX - mouse.lastX;
            mouse.vy = curY - mouse.lastY;
            mouse.x = curX;
            mouse.y = curY;
            mouse.lastX = curX;
            mouse.lastY = curY;
        }, { passive: true });

        deskContainer.addEventListener('pointerleave', () => {
            mouse.x = -9999;
            mouse.y = -9999;
        }, { passive: true });

        // Trigger dynamic ripple on click
        deskContainer.addEventListener('pointerdown', (e) => {
            // Only trigger if clicking canvas or background, not interactive links/inputs
            if (e.target.closest('a, button, input')) return;
            const rect = motionCanvas.getBoundingClientRect();
            ripples.push({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                radius: 0,
                maxRadius: Math.min(width, height) * 0.65,
                strength: 22,
                age: 0
            });
            if (ripples.length > 5) ripples.shift();
        });

        // 3 Multi-layered flowing vector ribbons — cloud whites and sky blues
        // (no ribbon near the base of the sky, so no flat “horizon” line)
        const ribbons = [
            { baseY: 0.28, amp: 26, freq: 0.0035, speed: 0.016, color: 'rgba(255, 255, 255, 0.55)', width: 2.2 },
            { baseY: 0.48, amp: 34, freq: 0.0028, speed: 0.012, color: 'rgba(126, 170, 208, 0.30)', width: 2.0 },
            { baseY: 0.70, amp: 28, freq: 0.0032, speed: 0.018, color: 'rgba(168, 205, 232, 0.35)', width: 1.8 }
        ];

        function render() {
            if (!isVisible) return;
            time += 1;
            ctx.clearRect(0, 0, width, height);

            // 1. Update and draw ripples
            for (let r = ripples.length - 1; r >= 0; r--) {
                const rp = ripples[r];
                rp.age += 1;
                rp.radius += 4.5;
                rp.strength *= 0.96;

                // Subtle ripple ring
                ctx.beginPath();
                ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(74, 124, 166, ${Math.max(0, (rp.strength / 22) * 0.3)})`;
                ctx.lineWidth = 1.5;
                ctx.stroke();

                if (rp.radius >= rp.maxRadius || rp.strength < 0.2) {
                    ripples.splice(r, 1);
                }
            }

            // 2. Draw flowing generative ribbons
            ribbons.forEach((ribbon, idx) => {
                ctx.beginPath();
                ctx.strokeStyle = ribbon.color;
                ctx.lineWidth = ribbon.width;
                ctx.lineCap = 'round';

                const baseLine = height * ribbon.baseY;
                const points = 36;
                const step = width / points;

                for (let i = 0; i <= points; i++) {
                    const x = i * step;
                    // Natural sinusoidal oscillation
                    let y = baseLine + Math.sin(x * ribbon.freq + time * ribbon.speed + idx) * ribbon.amp
                                     + Math.cos(x * ribbon.freq * 0.6 - time * ribbon.speed * 0.7) * (ribbon.amp * 0.4);

                    // Magnetic mouse displacement
                    const dx = x - mouse.x;
                    const dy = y - mouse.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const mouseRadius = 200;
                    if (dist < mouseRadius) {
                        const force = (1 - dist / mouseRadius);
                        // Pull towards or push with soft spring tension
                        y += (mouse.y - y) * force * 0.35;
                    }

                    // Shockwave ripple displacement
                    ripples.forEach(rp => {
                        const rx = x - rp.x;
                        const ry = y - rp.y;
                        const rDist = Math.sqrt(rx * rx + ry * ry);
                        const waveDist = Math.abs(rDist - rp.radius);
                        if (waveDist < 60) {
                            const waveFactor = Math.sin((waveDist / 60) * Math.PI) * (1 - waveDist / 60);
                            y += Math.sin(rDist * 0.08) * rp.strength * waveFactor;
                        }
                    });

                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        // Smooth bezier interpolator
                        ctx.lineTo(x, y);
                    }

                    // Draw subtle vector nodes near cursor
                    if (dist < 140 && i % 3 === 0) {
                        ctx.fillStyle = ribbon.color;
                        ctx.fillRect(x - 2, y - 2, 4, 4);
                    }
                }
                ctx.stroke();
            });

            animationFrameId = requestAnimationFrame(render);
        }

        // Pause animation when hero leaves viewport OR while voyage intro gate covers screen
        let heroVisible = true;
        const gateClosed = () => document.documentElement.classList.contains('bloom-open');
        const syncMotionCanvas = () => {
            isVisible = heroVisible && !gateClosed();
            cancelAnimationFrame(animationFrameId);
            animationFrameId = 0;
            if (isVisible) {
                animationFrameId = requestAnimationFrame(render);
            }
        };
        const observer = new IntersectionObserver(([entry]) => {
            heroVisible = entry.isIntersecting;
            syncMotionCanvas();
        }, { threshold: 0.1 });
        observer.observe(motionCanvas);
        new MutationObserver(syncMotionCanvas).observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        });
    }

    // ── 2. Paper planes: rounded, continuous flights across the homepage ──
    const pageFlight = (() => {
        const hero = document.getElementById('hero-desk');
        const content = document.querySelector('.content-section');
        const plane = document.getElementById('stickerPlane');
        if (!hero || !content || !plane || !window.ResizeObserver) return null;

        const scene = document.createElement('div');
        scene.className = 'page-flight-scene';
        scene.setAttribute('aria-hidden', 'true');
        const routeCanvas = document.createElement('canvas');
        routeCanvas.className = 'page-flight-routes';
        scene.appendChild(routeCanvas);
        document.body.appendChild(scene);

        const carrier = document.createElement('div');
        carrier.className = 'page-flight-plane';
        const rotator = document.createElement('div');
        rotator.className = 'page-flight-plane-rot';
        carrier.appendChild(rotator);
        scene.appendChild(carrier);
        const planeArt = plane.querySelector('svg');
        planeArt.setAttribute('viewBox', '35 4 60 62');
        rotator.appendChild(plane);
        plane.dataset.rot = '0';
        document.body.classList.add('has-plane-flight');

        const ctx = routeCanvas.getContext('2d');
        const svgNS = 'http://www.w3.org/2000/svg';
        const measurePath = document.createElementNS(svgNS, 'path');
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        const desktop = window.matchMedia('(min-width: 901px)');
        let reduceMotion = reduced.matches;
        const startingPhase = () => desktop.matches ? 0.032 : 0.04;
        let phase = startingPhase();
        let duration = 36000;
        const SAMPLE_STEP = 2;

        function smoothOpenPath(pts) {
            const n = pts.length;
            const t = 0.14;
            let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
            for (let i = 0; i < n - 1; i++) {
                const p0 = i > 0 ? pts[i - 1] : [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]];
                const p1 = pts[i];
                const p2 = pts[i + 1];
                const p3 = i + 2 < n ? pts[i + 2] : [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]];
                const c1x = p1[0] + (p2[0] - p0[0]) * t;
                const c1y = p1[1] + (p2[1] - p0[1]) * t;
                const c2x = p2[0] - (p3[0] - p1[0]) * t;
                const c2y = p2[1] - (p3[1] - p1[1]) * t;
                d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
            }
            return d;
        }
        let sceneWidth = 0, sceneHeight = 0, sceneDpr = 1;
        let readTop = 99999, readLeft = 0, readRight = 99999;
        let contentPadLeft = 0, contentPadRight = 0;
        let routeData = null;
        let frame = 0, previousTime = 0, releaseTimer = 0, readingFrame = 0;
        let hovering = false, settling = false;
        const activeDrags = new Set();

        const isStill = () => reduceMotion || document.documentElement.dataset.motion === 'off';
        const gateOpen = () => document.documentElement.classList.contains('bloom-open');
        const canFly = () => !document.hidden && !gateOpen() && !isStill() && !hovering && !activeDrags.size && !settling;
        const wrap = (value, length) => (value % length + length) % length;
        const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

        function readingMaskAlpha(x, y, feather) {
            if (y <= readTop) return 1;
            const topVis = 1 - clamp01((y - readTop) / 28);
            let sideVis = 0;
            if (x < readLeft) sideVis = clamp01((readLeft - x) / feather);
            else if (x > readRight) sideVis = clamp01((x - readRight) / feather);
            return Math.max(topVis, sideVis);
        }

        function samplePass(pass, dist) {
            const d = Math.max(0, Math.min(pass.length, dist));
            const idxF = d / pass.step;
            const maxIdx = pass.count - 1;
            const i0 = Math.min(maxIdx - 1, Math.floor(idxF));
            const i1 = i0 + 1;
            const t = idxF - i0;
            return {
                x: pass.xs[i0] + (pass.xs[i1] - pass.xs[i0]) * t,
                y: pass.ys[i0] + (pass.ys[i1] - pass.ys[i0]) * t,
            };
        }

        function resolvePassAt(totalDist) {
            const wrapped = wrap(totalDist, routeData.totalLength);
            for (let i = 0; i < routeData.passes.length; i++) {
                const pass = routeData.passes[i];
                if (wrapped <= pass.end || i === routeData.passes.length - 1) {
                    return { pass, dist: wrapped - pass.start };
                }
            }
            const last = routeData.passes[routeData.passes.length - 1];
            return { pass: last, dist: last.length };
        }

        function drawPassDashedArc(c, pass, startDist, endDist, dashLen, gapLen) {
            const aClamped = Math.max(0, startDist);
            const bClamped = Math.min(pass.length, endDist);
            if (bClamped <= aClamped + 0.15) return;
            const period = dashLen + gapLen;
            const step = pass.step;
            c.beginPath();
            for (let s = Math.floor(aClamped / period) * period; s < bClamped; s += period) {
                const a = Math.max(s, aClamped);
                const b = Math.min(s + dashLen, bClamped);
                if (b <= a + 0.15) continue;
                const p0 = samplePass(pass, a);
                c.moveTo(p0.x, p0.y);
                for (let d = a + step; d < b; d += step) {
                    const p = samplePass(pass, d);
                    c.lineTo(p.x, p.y);
                }
                const pEnd = samplePass(pass, b);
                c.lineTo(pEnd.x, pEnd.y);
            }
            c.stroke();
        }

        function paint() {
            if (!ctx || !sceneWidth || !sceneHeight || !routeData || !routeData.totalLength) return;
            const still = isStill();
            const isDesktop = desktop.matches;
            const feather = isDesktop ? 24 : 8;
            const strokeW = isDesktop ? 1.8 : 1.4;
            const dash = isDesktop ? 7 : 5;
            const gap = isDesktop ? 14 : 11;

            ctx.setTransform(sceneDpr, 0, 0, sceneDpr, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
            ctx.clearRect(0, 0, sceneWidth, sceneHeight);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = strokeW;

            const progress = still ? startingPhase() : phase;
            const { pass, dist } = resolvePassAt(routeData.totalLength * progress);
            const point = samplePass(pass, dist);
            const ahead = samplePass(pass, dist + 3);
            const behind = samplePass(pass, dist - 3);
            const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180 / Math.PI + 45;
            const baseOp = still ? 0.7 : 0.88;
            const maskOp = readingMaskAlpha(point.x, point.y, feather);
            carrier.style.transform = `translate3d(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px, 0)`;
            carrier.style.opacity = (baseOp * maskOp).toFixed(3);
            rotator.style.transform = `rotate(${angle.toFixed(2)}deg)`;

            // Short, softly tapering dashed wake right behind the plane within the active pass.
            ctx.strokeStyle = '#7fa9c9';
            const wake = isDesktop ? 200 : 130;
            const endDist = dist - 24;
            const startDist = endDist - wake;
            const bands = 5;
            const bandLen = wake / bands;
            const baseWakeAlpha = still ? 0.42 : 0.72;
            ctx.save();
            for (let i = 0; i < bands; i++) {
                const a = startDist + i * bandLen;
                const b = a + bandLen;
                ctx.globalAlpha = baseWakeAlpha * ((i + 1) / bands);
                drawPassDashedArc(ctx, pass, a, b, dash, gap);
            }
            ctx.restore();

            // Soft reading-area erase inside canvas so scrolling triggers zero CSS mask repaints
            if (readTop < sceneHeight && readRight > readLeft) {
                const x0 = Math.max(0, readLeft - feather);
                const x1 = Math.min(sceneWidth, readRight + feather);
                const y0 = Math.max(0, readTop);
                const yCore = Math.min(sceneHeight, y0 + 28);
                if (x1 > x0 && sceneHeight > y0) {
                    ctx.save();
                    ctx.globalCompositeOperation = 'destination-out';
                    // Core body below the top 28px fade: erase horizontally with feather
                    if (sceneHeight > yCore) {
                        const coreX0 = Math.max(x0, readLeft);
                        const coreX1 = Math.min(x1, readRight);
                        if (coreX1 > coreX0) {
                            ctx.fillStyle = '#000';
                            ctx.fillRect(coreX0, yCore, coreX1 - coreX0, sceneHeight - yCore);
                        }
                        if (readLeft > x0) {
                            const gL = ctx.createLinearGradient(x0, 0, readLeft, 0);
                            gL.addColorStop(0, 'rgba(0,0,0,0)');
                            gL.addColorStop(1, 'rgba(0,0,0,1)');
                            ctx.fillStyle = gL;
                            ctx.fillRect(x0, yCore, readLeft - x0, sceneHeight - yCore);
                        }
                        if (x1 > readRight) {
                            const gR = ctx.createLinearGradient(readRight, 0, x1, 0);
                            gR.addColorStop(0, 'rgba(0,0,0,1)');
                            gR.addColorStop(1, 'rgba(0,0,0,0)');
                            ctx.fillStyle = gR;
                            ctx.fillRect(readRight, yCore, x1 - readRight, sceneHeight - yCore);
                        }
                    }
                    // Top 28px transition strip: fade gently vertically
                    if (yCore > y0 && readRight > readLeft) {
                        const gT = ctx.createLinearGradient(0, y0, 0, yCore);
                        gT.addColorStop(0, 'rgba(0,0,0,0)');
                        gT.addColorStop(1, 'rgba(0,0,0,1)');
                        ctx.fillStyle = gT;
                        ctx.fillRect(readLeft, y0, readRight - readLeft, yCore - y0);
                    }
                    ctx.restore();
                }
            }
        }

        function tick(now) {
            frame = 0;
            if (!canFly()) return;
            const delta = previousTime ? Math.min(now - previousTime, 64) : 0;
            previousTime = now;
            phase = (phase + delta / duration) % 1;
            paint();
            frame = requestAnimationFrame(tick);
        }

        function sync() {
            cancelAnimationFrame(frame);
            frame = 0;
            previousTime = 0;
            scene.dataset.flightState = isStill() ? 'still' : canFly() ? 'flying' : 'paused';
            paint();
            if (canFly()) frame = requestAnimationFrame(tick);
        }

        function updateReadingArea() {
            readingFrame = 0;
            const bounds = content.getBoundingClientRect();
            const origin = scene.getBoundingClientRect();
            readTop = Math.max(-28, Math.min(origin.height, bounds.top - origin.top - 20));
            readLeft = bounds.left + contentPadLeft - 4;
            readRight = bounds.right - contentPadRight + 4;
            if (!canFly()) paint();
        }

        function queueReadingArea() {
            if (!readingFrame) readingFrame = requestAnimationFrame(updateReadingArea);
        }

        function layout() {
            const w = scene.clientWidth;
            const h = scene.clientHeight;
            if (!w || !h) return;
            sceneWidth = w;
            sceneHeight = h;
            sceneDpr = Math.min(window.devicePixelRatio || 1, 2);
            const cStyle = getComputedStyle(content);
            contentPadLeft = parseFloat(cStyle.paddingLeft) || 0;
            contentPadRight = parseFloat(cStyle.paddingRight) || 0;
            routeCanvas.width = Math.round(w * sceneDpr);
            routeCanvas.height = Math.round(h * sceneDpr);

            // Independent cross-screen trajectories entering and exiting off-screen
            // from varied edges (horizontal, steep diagonal, bottom-up, reverse swoop)
            // so the path stays unpatterned without circular loops.
            const passDefs = desktop.matches
                ? [
                    [[-60, h * 0.28], [w * 0.24, h * 0.24], [w * 0.56, h * 0.13], [w * 0.84, h * 0.22], [w + 170, h * 0.10]],
                    [[w * 0.28, -60], [w * 0.35, h * 0.34], [w * 0.49, h * 0.74], [w * 0.58, h + 170]],
                    [[-60, h * 0.86], [w * 0.24, h * 0.65], [w * 0.54, h * 0.34], [w * 0.68, -170]],
                    [[w + 60, h * 0.38], [w * 0.83, h * 0.27], [w * 0.69, h * 0.56], [w * 0.87, h * 0.84], [w * 0.64, h + 170]],
                    [[w * 0.88, h + 60], [w * 0.62, h * 0.76], [w * 0.28, h * 0.60], [-170, h * 0.52]],
                ]
                : [
                    [[-50, h * 0.20], [w * 0.46, h * 0.11], [w + 150, h * 0.26]],
                    [[w * 0.26, -50], [w * 0.58, h * 0.46], [w * 0.38, h + 150]],
                    [[-50, h * 0.78], [w * 0.48, h * 0.52], [w * 0.78, -150]],
                    [[w + 50, h * 0.36], [w * 0.76, h * 0.62], [-150, h * 0.82]],
                    [[w * 0.78, h + 50], [w * 0.44, h * 0.64], [-150, h * 0.38]],
                ];

            const passes = [];
            let totalLength = 0;
            for (const pts of passDefs) {
                measurePath.setAttribute('d', smoothOpenPath(pts));
                const len = measurePath.getTotalLength();
                const count = Math.max(2, Math.ceil(len / SAMPLE_STEP));
                const step = len / (count - 1);
                const xs = new Float32Array(count);
                const ys = new Float32Array(count);
                for (let i = 0; i < count; i++) {
                    const pt = measurePath.getPointAtLength(Math.min(len, i * step));
                    xs[i] = pt.x;
                    ys[i] = pt.y;
                }
                passes.push({ length: len, count, step, xs, ys, start: totalLength, end: totalLength + len });
                totalLength += len;
            }
            duration = Math.max(30000, Math.min(54000, Math.round(totalLength / (desktop.matches ? 0.175 : 0.105))));
            routeData = { totalLength, passes };

            updateReadingArea();
            paint();
        }

        plane.addEventListener('pointerenter', () => { hovering = desktop.matches; sync(); });
        plane.addEventListener('pointerleave', () => { hovering = false; sync(); });
        reduced.addEventListener('change', event => { reduceMotion = event.matches; sync(); });
        desktop.addEventListener('change', () => { hovering = false; layout(); sync(); });
        document.addEventListener('visibilitychange', sync);
        window.addEventListener('blur', () => { hovering = false; sync(); });
        new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', 'class'] });
        new ResizeObserver(layout).observe(scene);
        const readingObserver = new ResizeObserver(queueReadingArea);
        readingObserver.observe(content);
        readingObserver.observe(hero);
        window.addEventListener('scroll', queueReadingArea, { passive: true });
        document.fonts.ready.then(layout);
        layout();
        sync();

        return {
            grab(el) {
                activeDrags.add(el);
                if (el === plane) { clearTimeout(releaseTimer); settling = false; }
                sync();
            },
            release(el) {
                activeDrags.delete(el);
                if (el === plane) {
                    settling = true;
                    // The draggable child returns gently while its flight carrier stays still.
                    requestAnimationFrame(() => { plane.style.transform = 'translate(0, 0) rotate(0deg)'; });
                    releaseTimer = setTimeout(() => { settling = false; sync(); }, 320);
                }
                sync();
            }
        };
    })();

    // ── 3. Draggable Desk Elements (Pointer Physics & Velocity Tilt) ──
    // Bind once, but check the live breakpoint so resizing does not strand a plane.
    {
        const dragMedia = window.matchMedia('(min-width: 901px)');
        let maxZ = 40;
        const draggables = document.querySelectorAll('.desk-item');

        // Natural resting rotation for each draggable note / sticker
        const baseRotation = (el) => {
            if (el.dataset.rot !== undefined) return Number(el.dataset.rot) || 0;
            if (el.classList.contains('note-main-quote')) return -1.5;
            if (el.classList.contains('note-polaroid-card')) return 3;
            if (el.classList.contains('note-exp-card')) return -3.5;
            if (el.classList.contains('note-strengths-card')) return 2;
            if (el.classList.contains('note-about-brief')) return 1.4;
            return 0;
        };

        draggables.forEach(el => {
            let dragging = false;
            let activePointerId = null;
            let startX, startY;
            let currentX = 0, currentY = 0;
            let lastMoveX = 0;
            let velocityX = 0;

            el.addEventListener('pointerdown', (e) => {
                if (!dragMedia.matches || dragging || e.button !== 0 || e.target.closest('a, button, input')) return;

                dragging = true;
                activePointerId = e.pointerId;
                pageFlight?.grab(el);
                el.classList.add('is-dragging');
                el.style.zIndex = ++maxZ;

                startX = e.clientX;
                startY = e.clientY;
                lastMoveX = e.clientX;

                const style = window.getComputedStyle(el);
                const matrix = new DOMMatrixReadOnly(style.transform);
                currentX = matrix.m41;
                currentY = matrix.m42;

                el.setPointerCapture(e.pointerId);
                e.preventDefault();
            });

            el.addEventListener('pointermove', (e) => {
                if (!dragging || e.pointerId !== activePointerId) return;
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;

                // Calculate horizontal drag velocity for dynamic tilt
                velocityX = (e.clientX - lastMoveX) * 0.35;
                lastMoveX = e.clientX;

                // Natural card resting rotation
                const dynamicRot = baseRotation(el) + Math.max(-12, Math.min(12, velocityX));
                el.style.transform = `translate(${currentX + dx}px, ${currentY + dy}px) rotate(${dynamicRot}deg) scale(1.03)`;
            });

            const stopDrag = (e) => {
                if (!dragging || (e?.pointerId !== undefined && e.pointerId !== activePointerId)) return;
                dragging = false;
                const pointerId = activePointerId;
                activePointerId = null;
                el.classList.remove('is-dragging');

                // Smooth spring settle
                const style = window.getComputedStyle(el);
                const matrix = new DOMMatrixReadOnly(style.transform);
                el.style.transform = `translate(${matrix.m41}px, ${matrix.m42}px) rotate(${baseRotation(el)}deg) scale(1)`;

                try { el.releasePointerCapture(pointerId); } catch(err) {}
                pageFlight?.release(el);
            };

            el.addEventListener('pointerup', stopDrag);
            el.addEventListener('pointercancel', stopDrag);
            el.addEventListener('lostpointercapture', stopDrag);
            window.addEventListener('blur', stopDrag);
            document.addEventListener('visibilitychange', () => { if (document.hidden) stopDrag(); });
            dragMedia.addEventListener('change', () => { if (!dragMedia.matches) stopDrag(); });
        });
    }

    // ── 4. Hand-drawn Profile Mascot (little hellos & a curious face) ──
    const duckMascot = document.getElementById('duckMascot');
    const duckBubble = document.getElementById('duckBubble');
    const duckLive = document.getElementById('duckLive');

    const mascotGreetings = [
        "hi!",
        "are you enjoying the scroll?",
        "did you look at that project?",
        "psst — the notes are draggable.",
        "just checking in. you're doing great.",
        "that case study is my favourite.",
        "take your time. i'm not going anywhere.",
        "you've got lovely taste.",
        "tiny break? stretch your shoulders.",
        "want to see my brush strokes?"
    ];
    const mascotReactions = [
        "ooh, did you look at that?",
        "nice move!",
        "i saw that.",
        "careful — it's paper."
    ];

    if (duckMascot && duckBubble) {
        let bubbleTimer;
        let bubbleOpen = false;
        let lastReaction = 0;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const bubbleText = duckBubble.querySelector('.mascot-bubble-text') || duckBubble;
        const bubbleSvg = duckBubble.querySelector('.mascot-cloud-svg');
        const SVG_NS = 'http://www.w3.org/2000/svg';

        // Smooth storybook thought-cloud contours (compact for "hi!", full for multi-word thoughts)
        const CLOUD_SHAPES = {
            compact: {
                viewBox: '0 0 130 76',
                path: 'M 32 66 C 14 66, 8 52, 14 38 C 16 26, 28 20, 40 24 C 44 8, 68 4, 82 16 C 98 12, 114 22, 112 38 C 124 44, 122 66, 100 66 C 90 72, 74 72, 66 66 C 56 73, 40 72, 32 66 Z',
                puffs: [[86, 80, 4.5], [92, 91, 2.8]],
            },
            wide: {
                viewBox: '0 0 220 108',
                path: 'M 44 92 C 18 92, 8 76, 12 56 C 14 38, 30 28, 44 33 C 44 14, 68 6, 86 16 C 102 1, 140 2, 154 20 C 174 14, 196 24, 196 42 C 214 52, 212 90, 180 92 C 166 102, 146 102, 134 94 C 120 105, 98 105, 86 94 C 72 102, 52 102, 44 92 Z',
                puffs: [[154, 113, 5.6], [162, 126, 3.3]],
            },
        };

        const makeEl = (tag, attrs) => {
            const el = document.createElementNS(SVG_NS, tag);
            for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
            return el;
        };

        const renderCloudShape = (isCompact) => {
            if (!bubbleSvg) return;
            duckBubble.classList.toggle('is-compact', isCompact);
            const spec = isCompact ? CLOUD_SHAPES.compact : CLOUD_SHAPES.wide;
            if (bubbleSvg.dataset.shape === (isCompact ? 'compact' : 'wide')) return;
            bubbleSvg.dataset.shape = isCompact ? 'compact' : 'wide';
            bubbleSvg.setAttribute('viewBox', spec.viewBox);
            bubbleSvg.textContent = '';

            const buildGroup = (fill, stroke) => {
                const g = makeEl('g', { fill, stroke, 'stroke-width': '2', 'stroke-linejoin': 'round' });
                g.appendChild(makeEl('path', { d: spec.path }));
                for (const [cx, cy, r] of spec.puffs) g.appendChild(makeEl('circle', { cx, cy, r }));
                return g;
            };

            const shadow = buildGroup('var(--sky-600)', 'var(--sky-600)');
            shadow.setAttribute('transform', 'translate(3, 5)');
            const cloud = buildGroup('#ffffff', 'var(--ink)');
            bubbleSvg.append(shadow, cloud);
        };

        const say = (msg, ms = 3600) => {
            bubbleText.textContent = msg;
            renderCloudShape(msg.trim().length <= 10);
            duckBubble.classList.add('is-visible');
            if (duckLive) duckLive.textContent = msg;
            duckMascot.classList.add('is-chatty');
            clearTimeout(bubbleTimer);
            setTimeout(() => duckMascot.classList.remove('is-chatty'), 420);
            bubbleOpen = true;
            bubbleTimer = setTimeout(() => {
                duckBubble.classList.remove('is-visible');
                bubbleOpen = false;
            }, ms);
        };

        const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];
        const greet = () => say(randomFrom(mascotGreetings));

        duckMascot.addEventListener('click', (e) => {
            e.preventDefault();
            greet();
        });
        duckMascot.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                greet();
            }
        });

        // Small reactions when a note or sticker is picked up (throttled)
        document.querySelectorAll('.desk-item').forEach(el => {
            el.addEventListener('pointerdown', () => {
                const now = Date.now();
                if (now - lastReaction < 42000) return;
                lastReaction = now;
                setTimeout(() => {
                    if (!document.hidden) say(randomFrom(mascotReactions), 3000);
                }, 650);
            }, { passive: true });
        });

        // Occasional gentle hellos while the page is open
        const autoHello = () => {
            if (document.hidden || bubbleOpen) return;
            say(randomFrom(mascotGreetings), 4200);
        };
        // First greeting is always a simple "hi!"
        setTimeout(() => {
            if (!document.hidden && !bubbleOpen) say("hi!", 4200);
        }, 5200);
        setInterval(autoHello, 34000);

        // The face follows the cursor a little
        if (!reduced) {
            window.addEventListener('pointermove', (e) => {
                const rect = duckMascot.getBoundingClientRect();
                const dx = (e.clientX - (rect.left + rect.width / 2)) / window.innerWidth;
                const dy = (e.clientY - (rect.top + rect.height * 0.45)) / window.innerHeight;
                const x = Math.max(-2.6, Math.min(2.6, dx * 12));
                const y = Math.max(-2, Math.min(2, dy * 8));
                duckMascot.style.setProperty('--look-x', `${x.toFixed(1)}px`);
                duckMascot.style.setProperty('--look-y', `${y.toFixed(1)}px`);
            }, { passive: true });
            window.addEventListener('blur', () => {
                duckMascot.style.setProperty('--look-x', '0px');
                duckMascot.style.setProperty('--look-y', '0px');
            });
        }
    }

})();
