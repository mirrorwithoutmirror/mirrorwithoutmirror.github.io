export function startSketch(holderId = 'canvas-holder') {
  const s = (p) => {
    let t = 0;
    p.setup = () => {
      const pr = Math.min(Math.max(window.devicePixelRatio||1,1),2);
      const c = p.createCanvas(p.windowWidth, p.windowHeight, p.WEBGL);
      c.parent(holderId);
      p.pixelDensity(pr);
      p.noStroke();
    };
    p.windowResized = () => p.resizeCanvas(p.windowWidth, p.windowHeight);
    p.draw = () => {
      p.background(10);
      p.rotateY(t * 0.1);
      const grid = 40;
      for (let x=-grid; x<=grid; x++){
        for (let y=-grid; y<=grid; y++){
          const n = p.noise(x*0.07, y*0.07, t)*255;
          p.push();
          p.translate(x*14, y*14, (n-128)*0.9);
          p.fill(40 + n*0.6, 160, 120, 180);
          p.box(8, 8, 8);
          p.pop();
        }
      }
      t += 0.01;
    };
  };
  return new p5(s);
}

// Particle background for generator page
export function createParticleBackground(canvasId) {
  const sketch = (p) => {
    let particles = [];
    const particleCount = 240; // Reduced for better performance
    let prefersReducedMotion = false;

    p.setup = () => {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      
      // Check reduced motion preference once
      prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
      // Initialize particles
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: p.random(p.width),
          y: p.random(p.height),
          size: p.random(2, 3.5),
          color: p.random() > 0.5 ? [35,45,63] : [0,129,112], // RGB arrays for better performance
          noiseOffsetX: p.random(1000),
          noiseOffsetY: p.random(1000),
          speed: p.random(0.3, 0.6) // Vary speed for more organic movement
        });
      }
    };

    p.draw = () => {
      p.background(10, 10, 15); // #0a0a0f
      
      if (prefersReducedMotion) {
        // Just draw static particles if reduced motion is preferred
        particles.forEach(particle => {
          p.noStroke();
          p.fill(particle.color[0], particle.color[1], particle.color[2], 200);
          p.circle(particle.x, particle.y, particle.size);
        });
        return;
      }
      
      // Optimized drawing: batch similar operations
      particles.forEach(particle => {
        // Move using Perlin noise (optimized)
        const noiseX = p.noise(particle.noiseOffsetX) * 2 - 1;
        const noiseY = p.noise(particle.noiseOffsetY) * 2 - 1;
        
        particle.x += noiseX * particle.speed;
        particle.y += noiseY * particle.speed;
        
        particle.noiseOffsetX += 0.003; // Slightly slower for smoother movement
        particle.noiseOffsetY += 0.003;
        
        // Wrap around edges
        if (particle.x < 0) particle.x = p.width;
        if (particle.x > p.width) particle.x = 0;
        if (particle.y < 0) particle.y = p.height;
        if (particle.y > p.height) particle.y = 0;
        
        // Draw particle with subtle glow using fill alpha instead of shadowBlur
        // This is much more performant than shadowBlur
        p.noStroke();
        // Outer glow (larger, more transparent)
        p.fill(particle.color[0], particle.color[1], particle.color[2], 40);
        p.circle(particle.x, particle.y, particle.size * 2.5);
        // Inner particle (bright)
        p.fill(particle.color[0], particle.color[1], particle.color[2], 220);
        p.circle(particle.x, particle.y, particle.size);
      });
    };

    p.windowResized = () => {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
      // Reposition particles if needed
      particles.forEach(particle => {
        if (particle.x > p.width) particle.x = p.width;
        if (particle.y > p.height) particle.y = p.height;
      });
    };
  };

  return new p5(sketch);
}

// Lightning background for main page
export function createLightningBackground(canvasId) {
  const sketch = (p) => {
    let bolts = [];
    const maxBolts = 8; // Number of simultaneous bolts
    
    p.setup = () => {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.background(10, 10, 15);
      p.frameRate(30); // Lighter on performance
    };
    
    p.draw = () => {
      // Fade effect (afterglow)
      p.fill(10, 10, 10, 30);
      p.noStroke();
      p.rect(0, 0, p.width, p.height);
      
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        // Draw static lines instead
        if (bolts.length === 0) {
          for (let i = 0; i < 5; i++) {
            createBolt();
          }
        }
      } else {
        // Add new bolt occasionally
        if (bolts.length < maxBolts && p.random() < 0.05) {
          createBolt();
        }
      }
      
      // Draw and update bolts
      for (let i = bolts.length - 1; i >= 0; i--) {
        bolts[i].update();
        bolts[i].draw();
        
        if (bolts[i].isDead()) {
          bolts.splice(i, 1);
        }
      }
    };
    
    function createBolt() {
      const startX = p.random(p.width);
      const startY = p.random(p.height);
      const angle = p.random(p.TWO_PI);
      const length = p.random(100, 2000); // length of the bolt
      const color = p.random() > 0.5 ? [35,45,63] : [0,129,112]; 
      
      bolts.push(new Bolt(startX, startY, angle, length, color));
    }
    
    class Bolt {
      constructor(x, y, angle, maxLength, color) {
        this.segments = [];
        this.color = color;
        this.alpha = 255;
        this.growing = true;
        this.noiseOffset = p.random(1000);
        
        // Generate path
        let currentX = x;
        let currentY = y;
        let currentAngle = angle;
        let totalLength = 0;
        
        while (totalLength < maxLength) {
          // Add some noise to angle for organic feel
          currentAngle += p.map(p.noise(this.noiseOffset), 0, 1, -0.3, 0.3);
          this.noiseOffset += 0.1;
          
          const segmentLength = p.random(10, 30);
          const newX = currentX + p.cos(currentAngle) * segmentLength;
          const newY = currentY + p.sin(currentAngle) * segmentLength;
          
          this.segments.push({
            x1: currentX,
            y1: currentY,
            x2: newX,
            y2: newY
          });
          
          // Occasional branch (fractal effect)
          if (p.random() < 0.15 && this.segments.length > 3) {
            const branchAngle = currentAngle + p.random(-p.PI/3, p.PI/3);
            const branchLength = p.random(20, 60);
            this.addBranch(currentX, currentY, branchAngle, branchLength);
          }
          
          currentX = newX;
          currentY = newY;
          totalLength += segmentLength;
        }
      }
      
      addBranch(x, y, angle, maxLength) {
        let currentX = x;
        let currentY = y;
        let totalLength = 0;
        
        while (totalLength < maxLength) {
          const segmentLength = p.random(8, 20);
          const newX = currentX + p.cos(angle) * segmentLength;
          const newY = currentY + p.sin(angle) * segmentLength;
          
          this.segments.push({
            x1: currentX,
            y1: currentY,
            x2: newX,
            y2: newY
          });
          
          currentX = newX;
          currentY = newY;
          totalLength += segmentLength;
          angle += p.random(-0.2, 0.2);
        }
      }
      
      update() {
        if (this.growing) {
          this.alpha = 255;
          this.growing = false;
        } else {
          this.alpha -= 3; // Fade out speed
        }
      }
      
      draw() {
        p.stroke(...this.color, this.alpha);
        p.strokeWeight(1);
        
        // Draw glow
        p.drawingContext.shadowBlur = 8;
        p.drawingContext.shadowColor = `rgba(${this.color.join(',')}, ${this.alpha/255})`;
        
        this.segments.forEach(seg => {
          p.line(seg.x1, seg.y1, seg.x2, seg.y2);
        });
        
        p.drawingContext.shadowBlur = 0;
      }
      
      isDead() {
        return this.alpha <= 0;
      }
    }
    
    p.windowResized = () => {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
    };
  };
  
  return new p5(sketch);
}

// Flow trails background with modern aesthetic
export function createFlowTrailsBackground(canvasId) {
  const sketch = (p) => {
    let flowLines = [];
    const maxLines = 12;
    const colors = [
      [35, 45, 63],    // #232D3F
      [0, 91, 65],     // #005B41
      [0, 129, 112]    // #008170
    ];
    let time = 0;

    p.setup = () => {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.background(10, 10, 15);
      p.frameRate(60);
      
      // Initialize flow lines
      for (let i = 0; i < maxLines; i++) {
        createFlowLine();
      }
    };

    p.draw = () => {
      // Subtle fade for trail effect
      p.fill(10, 10, 15, 15);
      p.noStroke();
      p.rect(0, 0, p.width, p.height);

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Update and draw flow lines
      for (let i = flowLines.length - 1; i >= 0; i--) {
        if (!prefersReducedMotion) {
          flowLines[i].update();
        }
        flowLines[i].draw();
        
        if (flowLines[i].isDead()) {
          flowLines.splice(i, 1);
        }
      }

      // Create new lines occasionally
      if (!prefersReducedMotion && flowLines.length < maxLines && p.random() < 0.03) {
        createFlowLine();
      }

      time += 0.01;
    };

    function createFlowLine() {
      const startX = p.random(p.width);
      const startY = p.random(p.height);
      const color = p.random(colors);
      flowLines.push(new FlowLine(startX, startY, color));
    }

    class FlowLine {
      constructor(x, y, color) {
        this.points = [];
        this.color = color;
        this.maxPoints = p.random(40, 80);
        this.life = 0;
        this.maxLife = this.maxPoints + p.random(100, 200);
        this.thickness = p.random(1.5, 3.5);
        this.speed = p.random(1.5, 3);
        this.noiseOffsetX = p.random(1000);
        this.noiseOffsetY = p.random(1000);
        this.noiseScale = p.random(0.003, 0.008);
        
        // Starting position
        this.x = x;
        this.y = y;
        
        // Add initial point
        this.points.push({ x: this.x, y: this.y, alpha: 255 });
      }

      update() {
        this.life++;
        
        // Add new point using flow field
        if (this.points.length < this.maxPoints) {
          const angle = p.noise(
            this.x * this.noiseScale, 
            this.y * this.noiseScale, 
            time
          ) * p.TWO_PI * 2;
          
          this.x += p.cos(angle) * this.speed;
          this.y += p.sin(angle) * this.speed;
          
          // Wrap around edges
          if (this.x < 0) this.x = p.width;
          if (this.x > p.width) this.x = 0;
          if (this.y < 0) this.y = p.height;
          if (this.y > p.height) this.y = 0;
          
          this.points.push({ x: this.x, y: this.y, alpha: 255 });
        }
        
        // Fade out points gradually
        for (let i = 0; i < this.points.length; i++) {
          const fadeSpeed = this.life > this.maxPoints ? 3 : 0;
          this.points[i].alpha -= fadeSpeed;
        }
        
        // Remove dead points
        this.points = this.points.filter(pt => pt.alpha > 0);
      }

      draw() {
        if (this.points.length < 2) return;
        
        p.noFill();
        
        // Draw glow layers
        for (let layer = 0; layer < 2; layer++) {
          const glowSize = layer === 0 ? this.thickness * 4 : this.thickness;
          const glowAlpha = layer === 0 ? 0.15 : 0.8;
          
          p.strokeWeight(glowSize);
          
          for (let i = 0; i < this.points.length - 1; i++) {
            const pt = this.points[i];
            const nextPt = this.points[i + 1];
            
            // Calculate alpha based on position in trail
            const positionFade = p.map(i, 0, this.points.length - 1, 0.3, 1);
            const alpha = pt.alpha * glowAlpha * positionFade;
            
            p.stroke(this.color[0], this.color[1], this.color[2], alpha);
            p.line(pt.x, pt.y, nextPt.x, nextPt.y);
          }
        }
        
        // Draw core line
        p.strokeWeight(this.thickness * 0.5);
        for (let i = 0; i < this.points.length - 1; i++) {
          const pt = this.points[i];
          const nextPt = this.points[i + 1];
          const positionFade = p.map(i, 0, this.points.length - 1, 0.4, 1);
          const alpha = pt.alpha * positionFade;
          
          p.stroke(
            p.min(255, this.color[0] + 40), 
            p.min(255, this.color[1] + 40), 
            p.min(255, this.color[2] + 40), 
            alpha
          );
          p.line(pt.x, pt.y, nextPt.x, nextPt.y);
        }
      }

      isDead() {
        return this.life > this.maxLife && this.points.length === 0;
      }
    }

    p.windowResized = () => {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
    };
  };

  return new p5(sketch);
}

// Simple reliable wave background
export function createSimpleWavesBackground(canvasId) {
  const sketch = (p) => {
    let time = 0;
    const colors = [
      { r: 35, g: 45, b: 63 },    // #232D3F
      { r: 0, g: 91, b: 65 },     // #005B41
      { r: 0, g: 129, b: 112 }    // #008170
    ];
    
    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.noStroke();
    };

    p.draw = function() {
      p.background(10, 10, 15);
      
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduceMotion) {
        time += 0.015;
      }
      
      // Draw three wave layers
      drawWave(p.height * 0.35, 0.015, 60, colors[0], time, 1.0);
      drawWave(p.height * 0.5, 0.02, 80, colors[1], time, 1.3);
      drawWave(p.height * 0.65, 0.018, 70, colors[2], time, 0.8);
    };
    
    function drawWave(baseY, freq, amp, col, t, speed) {
      // Outer glow
      p.fill(col.r, col.g, col.b, 30);
      p.beginShape();
      p.vertex(0, p.height);
      for (let x = 0; x <= p.width; x += 10) {
        const angle = (x * freq) + (t * speed);
        const y = baseY + p.sin(angle) * amp + p.sin(angle * 2.3) * (amp * 0.3);
        p.vertex(x, y);
      }
      p.vertex(p.width, p.height);
      p.endShape(p.CLOSE);
      
      // Main wave
      p.fill(col.r, col.g, col.b, 120);
      p.beginShape();
      p.vertex(0, p.height);
      for (let x = 0; x <= p.width; x += 8) {
        const angle = (x * freq) + (t * speed);
        const y = baseY + p.sin(angle) * amp + p.sin(angle * 2.3) * (amp * 0.3);
        p.vertex(x, y);
      }
      p.vertex(p.width, p.height);
      p.endShape(p.CLOSE);
      
      // Bright line on top
      p.stroke(col.r + 40, col.g + 40, col.b + 40, 200);
      p.strokeWeight(2);
      p.noFill();
      p.beginShape();
      for (let x = 0; x <= p.width; x += 8) {
        const angle = (x * freq) + (t * speed);
        const y = baseY + p.sin(angle) * amp + p.sin(angle * 2.3) * (amp * 0.3);
        p.vertex(x, y);
      }
      p.endShape();
      p.noStroke();
    }

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
    };
  };

  return new p5(sketch);
}

// Floating orbs background - alternative option
export function createFloatingOrbsBackground(canvasId) {
  const sketch = (p) => {
    let orbs = [];
    const colors = [
      { r: 35, g: 45, b: 63 },
      { r: 0, g: 91, b: 65 },
      { r: 0, g: 129, b: 112 }
    ];

    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      
      // Create orbs
      for (let i = 0; i < 15; i++) {
        orbs.push({
          x: p.random(p.width),
          y: p.random(p.height),
          size: p.random(40, 120),
          speedX: p.random(-0.3, 0.3),
          speedY: p.random(-0.3, 0.3),
          color: colors[Math.floor(p.random(colors.length))],
          pulseOffset: p.random(1000)
        });
      }
    };

    p.draw = function() {
      p.background(10, 10, 15, 30);
      
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
      for (let i = 0; i < orbs.length; i++) {
        const orb = orbs[i];
        
        if (!reduceMotion) {
          // Move orb
          orb.x += orb.speedX;
          orb.y += orb.speedY;
          
          // Wrap around
          if (orb.x < -orb.size) orb.x = p.width + orb.size;
          if (orb.x > p.width + orb.size) orb.x = -orb.size;
          if (orb.y < -orb.size) orb.y = p.height + orb.size;
          if (orb.y > p.height + orb.size) orb.y = -orb.size;
        }
        
        // Pulsing size
        const pulse = reduceMotion ? 1 : p.sin(p.frameCount * 0.02 + orb.pulseOffset) * 0.1 + 1;
        const currentSize = orb.size * pulse;
        
        // Draw orb with glow
        p.noStroke();
        
        // Outer glow
        for (let j = 3; j >= 0; j--) {
          const glowSize = currentSize + (j * 20);
          const alpha = 10 - (j * 2);
          p.fill(orb.color.r, orb.color.g, orb.color.b, alpha);
          p.circle(orb.x, orb.y, glowSize);
        }
        
        // Core
        p.fill(orb.color.r + 30, orb.color.g + 30, orb.color.b + 30, 40);
        p.circle(orb.x, orb.y, currentSize);
      }
    };

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
      
      // Reposition orbs if they're outside
      for (let i = 0; i < orbs.length; i++) {
        if (orbs[i].x > p.width) orbs[i].x = p.width;
        if (orbs[i].y > p.height) orbs[i].y = p.height;
      }
    };
  };

  return new p5(sketch);
}

// Geometric grid background - another alternative
export function createGeometricGridBackground(canvasId) {
  const sketch = (p) => {
    let rotation = 0;
    const colors = [
      { r: 35, g: 45, b: 63 },
      { r: 0, g: 91, b: 65 },
      { r: 0, g: 129, b: 112 }
    ];

    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.rectMode(p.CENTER);
    };

    p.draw = function() {
      p.background(10, 10, 15);
      
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduceMotion) {
        rotation += 0.002;
      }
      
      const gridSize = 80;
      const cols = Math.ceil(p.width / gridSize) + 2;
      const rows = Math.ceil(p.height / gridSize) + 2;
      
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * gridSize;
          const y = j * gridSize;
          
          const dist = p.dist(x, y, p.width / 2, p.height / 2);
          const maxDist = p.dist(0, 0, p.width / 2, p.height / 2);
          const distNorm = dist / maxDist;
          
          const angle = rotation + distNorm * 2;
          const size = 20 + p.sin(angle) * 10;
          
          const colorIndex = Math.floor((i + j) % 3);
          const col = colors[colorIndex];
          
          p.push();
          p.translate(x, y);
          p.rotate(angle);
          
          // Glow
          p.noStroke();
          p.fill(col.r, col.g, col.b, 15);
          p.rect(0, 0, size * 1.5, size * 1.5);
          
          // Main shape
          p.fill(col.r, col.g, col.b, 80);
          p.rect(0, 0, size, size);
          
          // Bright outline
          p.noFill();
          p.stroke(col.r + 40, col.g + 40, col.b + 40, 150);
          p.strokeWeight(1);
          p.rect(0, 0, size, size);
          
          p.pop();
        }
      }
    };

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
    };
  };

  return new p5(sketch);
}

// Experimental additive wave background
export function createExperimentalWavesBackground(canvasId) {
  const sketch = (p) => {
    const colors = [
      [35, 45, 63],    // #232D3F
      [0, 91, 65],     // #005B41
      [0, 129, 112]    // #008170
    ];
    
    let waves = [];
    let time = 0;

    p.setup = () => {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.background(10, 10, 15);
      
      // Create multiple wave layers
      waves.push(new WaveLayer(p.height * 0.3, 0.015, 80, colors[0], 1.2));
      waves.push(new WaveLayer(p.height * 0.4, 0.02, 60, colors[1], 0.8));
      waves.push(new WaveLayer(p.height * 0.5, 0.018, 70, colors[2], 1.0));
      waves.push(new WaveLayer(p.height * 0.6, 0.012, 100, colors[0], 1.5));
      waves.push(new WaveLayer(p.height * 0.7, 0.025, 50, colors[1], 0.6));
    };

    p.draw = () => {
      // Clear background with slight transparency for trail effect
      p.fill(10, 10, 15, 25);
      p.noStroke();
      p.rect(0, 0, p.width, p.height);
      
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
      if (!prefersReducedMotion) {
        time += 0.02;
      }
      
      // Draw all wave layers
      for (let i = 0; i < waves.length; i++) {
        waves[i].draw();
      }
    };

    class WaveLayer {
      constructor(baseY, frequency, amplitude, color, speed) {
        this.baseY = baseY;
        this.frequency = frequency;
        this.amplitude = amplitude;
        this.color = color;
        this.speed = speed;
        this.phase = p.random(p.TWO_PI);
        this.points = 120;
        this.modulation = p.random(0.5, 1.5);
        this.secondaryFreq = p.random(0.005, 0.03);
      }

      draw() {
        p.noFill();
        
        // Draw multiple passes for glow effect
        for (let pass = 0; pass < 3; pass++) {
          let strokeW, alphaMultiplier;
          if (pass === 0) {
            strokeW = 8;
            alphaMultiplier = 0.1;
          } else if (pass === 1) {
            strokeW = 3;
            alphaMultiplier = 0.3;
          } else {
            strokeW = 1;
            alphaMultiplier = 0.9;
          }
          
          p.strokeWeight(strokeW);
          
          p.beginShape();
          for (let i = 0; i <= this.points; i++) {
            const x = p.map(i, 0, this.points, 0, p.width);
            const xNorm = x / p.width;
            
            // Primary wave
            const primaryWave = p.sin(
              (xNorm * p.TWO_PI * this.modulation) + 
              (time * this.speed) + 
              this.phase
            ) * this.amplitude;
            
            // Secondary wave for complexity
            const secondaryWave = p.sin(
              (xNorm * p.TWO_PI * 3 * this.modulation) + 
              (time * this.speed * 1.5) + 
              this.phase
            ) * (this.amplitude * 0.3);
            
            // Noise modulation
            const noiseVal = p.noise(
              xNorm * 2 + time * 0.1,
              this.baseY * 0.001,
              time * 0.05
            );
            const noiseWave = p.map(noiseVal, 0, 1, -20, 20);
            
            // Combine waves
            const y = this.baseY + primaryWave + secondaryWave + noiseWave;
            
            // Dynamic alpha based on position and wave height
            const centerDistance = p.abs(xNorm - 0.5) * 2;
            const edgeFade = 1 - p.pow(centerDistance, 1.5);
            const waveIntensity = p.map(
              p.abs(primaryWave), 
              0, 
              this.amplitude, 
              0.4, 
              1
            );
            const alpha = 255 * alphaMultiplier * edgeFade * waveIntensity;
            
            p.stroke(this.color[0], this.color[1], this.color[2], alpha);
            p.vertex(x, y);
          }
          p.endShape();
        }
        
        // Add particle traces along wave peaks
        if (p.frameCount % 3 === 0) {
          for (let i = 0; i < 3; i++) {
            const x = p.random(p.width);
            const xNorm = x / p.width;
            
            const primaryWave = p.sin(
              (xNorm * p.TWO_PI * this.modulation) + 
              (time * this.speed) + 
              this.phase
            ) * this.amplitude;
            
            const y = this.baseY + primaryWave;
            
            // Draw subtle particle
            p.noStroke();
            const brightR = p.min(255, this.color[0] + 60);
            const brightG = p.min(255, this.color[1] + 60);
            const brightB = p.min(255, this.color[2] + 60);
            p.fill(brightR, brightG, brightB, 80);
            p.circle(x, y, p.random(2, 4));
          }
        }
      }
    }

    p.windowResized = () => {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
      
      // Update wave base positions
      waves[0].baseY = p.height * 0.3;
      waves[1].baseY = p.height * 0.4;
      waves[2].baseY = p.height * 0.5;
      waves[3].baseY = p.height * 0.6;
      waves[4].baseY = p.height * 0.7;
    };
  };

  return new p5(sketch);
}

// Game of Life background visual (soft, ambient cellular animation)
export function createGameOfLifeBackground(canvasId) {
  const sketch = (p) => {
    let cols, rows;
    let grid;
    let next;
    const resolution = 7; // smaller = more cells
    let frameCounter = 0;

    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      initGrid();
      p.noStroke();
    };

    p.draw = function() {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) return;

      p.background(10, 10, 15, 40); // fade trail effect
      drawGrid();
      
      // update every few frames for calmer motion
      if (frameCounter % 3 === 0) updateGrid();
      frameCounter++;
    };

    function initGrid() {
      cols = Math.floor(p.width / resolution);
      rows = Math.floor(p.height / resolution);
      grid = new Array(cols).fill().map(() => new Array(rows).fill(0));
      next = new Array(cols).fill().map(() => new Array(rows).fill(0));

      // random initial state
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          grid[i][j] = p.random() > 0.8 ? 1 : 0;
        }
      }
    }

    function drawGrid() {
      const colorA = p.color(0, 129, 112, 180); // teal
      const colorB = p.color(0, 91, 65, 80);    // dark green
      const colorC = p.color(35, 45, 63, 200);  // deep blue gray
      
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          if (grid[i][j] === 1) {
            // use position-based color variation
            const blend = (p.sin(i * 0.1 + p.frameCount * 0.01) + 1) / 2;
            const col = p.lerpColor(colorA, colorC, blend);
            p.fill(col);
            p.rect(i * resolution, j * resolution, resolution, resolution);
          } else if (p.random() < 0.0002) {
            // small chance to spark new cells occasionally
            grid[i][j] = 1;
          }
        }
      }
    }

    function updateGrid() {
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const neighbors = countNeighbors(i, j);
          const state = grid[i][j];

          if (state === 0 && neighbors === 3) next[i][j] = 1;
          else if (state === 1 && (neighbors < 2 || neighbors > 3)) next[i][j] = 0;
          else next[i][j] = state;
        }
      }

      // swap grids
      [grid, next] = [next, grid];
    }

    function countNeighbors(x, y) {
      let sum = 0;
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const col = (x + i + cols) % cols;
          const row = (y + j + rows) % rows;
          sum += grid[col][row];
        }
      }
      sum -= grid[x][y];
      return sum;
    }

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
      initGrid();
    };
  };

  return new p5(sketch);
}

// Optimized Matrix-style falling text background
export function createMatrixRainBackground(canvasId, settings = {}) {
  // Default settings
  const config = {
    fontSize: settings.fontSize || 16,
    speed: settings.speed || 1,
    fadeMargin: settings.fadeMargin || 150,
    sizeVariation: settings.sizeVariation || 0.3,
    density: settings.density || 0.7,  // Reduced default density
    ...settings
  };

  const sketch = (p) => {
    let columns = [];
    let columnCount;
    const colors = [
      { r: 35, g: 45, b: 63 },
      { r: 0, g: 91, b: 65 },
      { r: 0, g: 129, b: 112 }
    ];
    
    // Reduced character sets for better performance
    const charSets = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШαβγδεζηθικλμνξοπρστυφχψω+-=*<>[]{}|';
    const charLength = charSets.length;
    
    // Pre-calculate size variations
    let sizeCache = [];

    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.textAlign(p.CENTER, p.CENTER);
      p.frameRate(30); // Cap frame rate for performance
      
      // Pre-generate size variations
      for (let i = 0; i < 100; i++) {
        sizeCache.push(getVariedSize(config.fontSize));
      }
      
      initColumns();
    };
    
    function initColumns() {
      columns = [];
      columnCount = Math.floor(p.width / config.fontSize);
      
      for (let i = 0; i < columnCount; i++) {
        if (p.random() > config.density) continue;
        
        const length = Math.floor(p.random(8, 20)); // Reduced trail length
        const chars = new Array(length);
        
        // Pre-generate characters
        for (let j = 0; j < length; j++) {
          chars[j] = {
            char: charSets.charAt(Math.floor(p.random(charLength))),
            size: sizeCache[Math.floor(p.random(100))]
          };
        }
        
        columns.push({
          x: i * config.fontSize,
          y: p.random(-p.height, 0),
          speed: p.random(0.5, 1.5) * config.speed,
          chars: chars,
          length: length,
          color: colors[Math.floor(p.random(colors.length))],
          changeCounter: 0
        });
      }
    }
    
    function getVariedSize(baseSize) {
      if (config.sizeVariation === 0) return baseSize;
      const variation = baseSize * 0.5 * config.sizeVariation;
      return baseSize + p.random(-variation, variation);
    }

    p.draw = function() {
      // More opaque background for cleaner trails
      p.background(10, 10, 15, 80);
      
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fadeStart = p.height - config.fadeMargin;
      
      for (let i = 0; i < columns.length; i++) {
        const col = columns[i];
        
        if (!reduceMotion) {
          col.y += col.speed;
          
          // Reset column
          if (col.y - col.length * config.fontSize > p.height) {
            col.y = p.random(-200, -100);
            col.speed = p.random(0.5, 1.5) * config.speed;
            col.color = colors[Math.floor(p.random(3))];
          }
          
          // Change characters less frequently
          col.changeCounter++;
          if (col.changeCounter > 30) {
            col.changeCounter = 0;
            const randomIndex = Math.floor(p.random(col.length));
            col.chars[randomIndex].char = charSets.charAt(Math.floor(p.random(charLength)));
            col.chars[randomIndex].size = sizeCache[Math.floor(p.random(100))];
          }
        }
        
        // Calculate visible range
        const firstVisible = Math.max(0, Math.floor((0 - col.y) / config.fontSize));
        const lastVisible = Math.min(col.length, Math.ceil((p.height - col.y) / config.fontSize) + 1);
        
        // Only draw visible characters
        for (let j = firstVisible; j < lastVisible; j++) {
          const charY = col.y + (j * config.fontSize);
          const charData = col.chars[j];
          
          // Calculate alpha
          let alpha;
          if (j === 0) {
            alpha = 255;
          } else {
            alpha = 255 - (j * (180 / col.length));
          }
          
          // Apply bottom fade
          if (charY > fadeStart) {
            alpha *= (p.height - charY) / config.fadeMargin;
          }
          
          if (alpha < 10) continue; // Skip nearly invisible characters
          
          // Single draw call per character (no glow layer)
          if (j === 0) {
            // Head character - brighter
            p.fill(
              Math.min(255, col.color.r + 80), 
              Math.min(255, col.color.g + 80), 
              Math.min(255, col.color.b + 80), 
              alpha
            );
          } else {
            p.fill(col.color.r, col.color.g, col.color.b, alpha);
          }
          
          p.textSize(charData.size);
          p.noStroke();
          p.text(charData.char, col.x, charY);
        }
      }
    };

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
      initColumns();
    };
  };

  return new p5(sketch);
}

// Optimized presets
export const matrixPresets = {
  classic: {
    fontSize: 16,
    speed: 1,
    fadeMargin: 150,
    sizeVariation: 0.2,
    density: 0.7
  },
  fast: {
    fontSize: 14,
    speed: 2,
    fadeMargin: 100,
    sizeVariation: 0.3,
    density: 0.6
  },
  slow: {
    fontSize: 18,
    speed: 0.5,
    fadeMargin: 200,
    sizeVariation: 0.1,
    density: 0.5
  },
  chaotic: {
    fontSize: 20,
    speed: 1.5,
    fadeMargin: 120,
    sizeVariation: 0.5,
    density: 0.65
  },
  minimal: {
    fontSize: 20,
    speed: 0.8,
    fadeMargin: 180,
    sizeVariation: 0,
    density: 0.4
  }
  ,
  custom: {
    fontSize: 30,
    speed: 0.8,
    fadeMargin: 180,
    sizeVariation: 0,
    density: 1.98
  }
};

// 3D Grid with rotating boxes and dynamic lighting
export function createMixtureGridBackground(canvasId, settings = {}) {
  const config = {
    boxSize: settings.boxSize || 45,
    spacing: settings.spacing || 70,
    rotationSpeed: settings.rotationSpeed || 0.005,
    autoRotate: settings.autoRotate !== undefined ? settings.autoRotate : true,
    mouseInfluence: settings.mouseInfluence !== undefined ? settings.mouseInfluence : 0.3,
    ...settings
  };

  const sketch = (p) => {
    let rotationX = 0;
    let rotationY = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    
    const colors = [
      { r: 35, g: 45, b: 63 },    // #232D3F
      { r: 0, g: 91, b: 65 },     // #005B41
      { r: 0, g: 129, b: 112 }    // #008170
    ];

    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight, p.WEBGL);
      canvas.parent(canvasId);
      p.noStroke();
      p.frameRate(60);
    };

    p.draw = function() {
      p.background(10, 10, 15);
      
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
      // Setup lighting
      p.ambientLight(20, 20, 25);
      
      // Three colored lights matching our palette
      p.pointLight(
        colors[0].r + 100, 
        colors[0].g + 100, 
        colors[0].b + 100,
        200, -150, 100
      );
      
      p.directionalLight(
        colors[1].r + 50, 
        colors[1].g + 50, 
        colors[1].b + 50,
        -1, 0.5, 0
      );
      
      p.pointLight(
        colors[2].r + 80, 
        colors[2].g + 80, 
        colors[2].b + 80,
        -200, 100, 150
      );
      
      // Update rotation
      if (!reduceMotion) {
        if (config.autoRotate) {
          targetRotX += config.rotationSpeed;
          targetRotY += config.rotationSpeed * 0.7;
        }
        
        // Mouse influence
        if (config.mouseInfluence > 0) {
          const mouseRotX = p.map(p.mouseY, 0, p.height, -p.PI, p.PI) * config.mouseInfluence;
          const mouseRotY = p.map(p.mouseX, 0, p.width, -p.PI, p.PI) * config.mouseInfluence;
          targetRotX = targetRotX * (1 - config.mouseInfluence) + mouseRotX * config.mouseInfluence;
          targetRotY = targetRotY * (1 - config.mouseInfluence) + mouseRotY * config.mouseInfluence;
        }
        
        // Smooth rotation
        rotationX += (targetRotX - rotationX) * 0.1;
        rotationY += (targetRotY - rotationY) * 0.1;
      }
      
      // Calculate grid dimensions
      const cols = Math.ceil(p.width / config.spacing) + 1;
      const rows = Math.ceil(p.height / config.spacing) + 1;
      const startX = -(cols * config.spacing) / 2;
      const startY = -(rows * config.spacing) / 2;
      
      // Draw grid of boxes
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = startX + i * config.spacing;
          const y = startY + j * config.spacing;
          
          // Distance-based color variation
          const dist = p.dist(x, y, 0, 0);
          const maxDist = p.dist(startX, startY, 0, 0);
          const colorIndex = Math.floor((dist / maxDist) * 3);
          const col = colors[Math.min(colorIndex, 2)];
          
          p.push();
          p.translate(x, y, 0);
          
          // Individual box rotation
          const boxRotX = rotationX + (i * 0.1);
          const boxRotY = rotationY + (j * 0.1);
          p.rotateX(boxRotX);
          p.rotateY(boxRotY);
          
          // Set material properties
          p.ambientMaterial(col.r, col.g, col.b);
          p.specularMaterial(col.r + 50, col.g + 50, col.b + 50);
          p.shininess(20);
          
          p.box(config.boxSize);
          p.pop();
        }
      }
    };

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
    };
  };

  return new p5(sketch);
}
// Preset configurations
export const mixtureGridPresets = {
  classic: {
    boxSize: 45,
    spacing: 70,
    rotationSpeed: 0.005,
    autoRotate: true,
    mouseInfluence: 0.3
  },
  fast: {
    boxSize: 40,
    spacing: 65,
    rotationSpeed: 0.015,
    autoRotate: true,
    mouseInfluence: 0.2
  },
  slow: {
    boxSize: 50,
    spacing: 80,
    rotationSpeed: 0.002,
    autoRotate: true,
    mouseInfluence: 0.4
  },
  mouseOnly: {
    boxSize: 45,
    spacing: 70,
    rotationSpeed: 0,
    autoRotate: false,
    mouseInfluence: 1
  },
  dense: {
    boxSize: 35,
    spacing: 55,
    rotationSpeed: 0.008,
    autoRotate: true,
    mouseInfluence: 0.25
  },
  minimal: {
    boxSize: 55,
    spacing: 100,
    rotationSpeed: 0.003,
    autoRotate: true,
    mouseInfluence: 0.5
  }
};

// Dynamic moving web/network with wavy chaotic lines
export function createDynamicWebBackground(canvasId, settings = {}) {
  const config = {
    gridSize: settings.gridSize || 60,        // Distance between nodes
    moveSpeed: settings.moveSpeed || 1,       // Speed of movement
    waveAmount: settings.waveAmount || 50,    // How wavy (0-100)
    chaos: settings.chaos || 0.3,             // Randomness (0-1)
    lineAlpha: settings.lineAlpha || 80,      // Line transparency
    dotSize: settings.dotSize || 3,           // Size of nodes
    centerPull: settings.centerPull !== undefined ? settings.centerPull : true,
    ...settings
  };

  const sketch = (p) => {
    let nodes = [];
    let time = 0;
    const colors = [
      { r: 35, g: 45, b: 63 },    // #232D3F
      { r: 0, g: 91, b: 65 },     // #005B41
      { r: 0, g: 129, b: 112 }    // #008170
    ];

    p.setup = function() {
      const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
      canvas.parent(canvasId);
      p.frameRate(60);
      
      initNodes();
    };
    
    function initNodes() {
      nodes = [];
      const cols = Math.ceil(p.width / config.gridSize) + 2;
      const rows = Math.ceil(p.height / config.gridSize) + 2;
      
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const baseX = i * config.gridSize;
          const baseY = j * config.gridSize;
          
          nodes.push({
            baseX: baseX,
            baseY: baseY,
            x: baseX,
            y: baseY,
            noiseOffsetX: p.random(1000),
            noiseOffsetY: p.random(1000),
            color: colors[Math.floor(p.random(colors.length))],
            chaosOffset: p.random(-config.chaos, config.chaos)
          });
        }
      }
    }

    p.draw = function() {
      p.background(10, 10, 15);
      
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
      if (!reduceMotion) {
        time += 0.01 * config.moveSpeed;
      }
      
      const centerX = p.width / 2;
      const centerY = p.height / 2;
      
      // Update node positions
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        
        if (!reduceMotion) {
          // Wave motion using Perlin noise
          const noiseX = p.noise(node.noiseOffsetX + time) * 2 - 1;
          const noiseY = p.noise(node.noiseOffsetY + time) * 2 - 1;
          
          node.x = node.baseX + (noiseX * config.waveAmount * (1 + node.chaosOffset));
          node.y = node.baseY + (noiseY * config.waveAmount * (1 + node.chaosOffset));
        }
      }
      
      // Draw lines first (behind dots)
      p.stroke(255, 255, 255, config.lineAlpha);
      p.strokeWeight(1);
      
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        
        if (config.centerPull) {
          // Draw line to center
          const dist = p.dist(node.x, node.y, centerX, centerY);
          const maxDist = p.dist(0, 0, centerX, centerY);
          const alpha = p.map(dist, 0, maxDist, config.lineAlpha, config.lineAlpha * 0.3);
          
          p.stroke(node.color.r, node.color.g, node.color.b, alpha);
          p.line(node.x, node.y, centerX, centerY);
        } else {
          // Draw lines to nearby nodes
          for (let j = i + 1; j < nodes.length; j++) {
            const other = nodes[j];
            const dist = p.dist(node.x, node.y, other.x, other.y);
            
            // Only connect nearby nodes
            if (dist < config.gridSize * 1.8) {
              const alpha = p.map(dist, 0, config.gridSize * 1.8, config.lineAlpha, 0);
              p.stroke(node.color.r, node.color.g, node.color.b, alpha);
              p.line(node.x, node.y, other.x, other.y);
            }
          }
        }
      }
      
      // Draw nodes on top
      p.noStroke();
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        
        // Glow
        p.fill(node.color.r, node.color.g, node.color.b, 60);
        p.circle(node.x, node.y, config.dotSize * 2.5);
        
        // Core
        p.fill(node.color.r + 50, node.color.g + 50, node.color.b + 50, 255);
        p.circle(node.x, node.y, config.dotSize);
      }
    };

    p.windowResized = function() {
      p.resizeCanvas(p.windowWidth, p.windowHeight);
      initNodes();
    };
  };

  return new p5(sketch);
}

// Preset configurations
export const dynamicWebPresets = {
  classic: {
    gridSize: 60,
    moveSpeed: 1,
    waveAmount: 50,
    chaos: 0.3,
    lineAlpha: 80,
    dotSize: 3,
    centerPull: true
  },
  wavyWeb: {
    gridSize: 70,
    moveSpeed: 0.3,
    waveAmount: 80,
    chaos: 0.5,
    lineAlpha: 60,
    dotSize: 4,
    centerPull: false
  },
  chaotic: {
    gridSize: 50,
    moveSpeed: 1.5,
    waveAmount: 100,
    chaos: 0.8,
    lineAlpha: 90,
    dotSize: 3,
    centerPull: true
  },
  calm: {
    gridSize: 80,
    moveSpeed: 0.5,
    waveAmount: 30,
    chaos: 0.1,
    lineAlpha: 70,
    dotSize: 2,
    centerPull: true
  },
  mesh: {
    gridSize: 55,
    moveSpeed: 1.2,
    waveAmount: 60,
    chaos: 0.4,
    lineAlpha: 100,
    dotSize: 3,
    centerPull: false
  },
  minimal: {
    gridSize: 100,
    moveSpeed: 0.6,
    waveAmount: 40,
    chaos: 0.2,
    lineAlpha: 50,
    dotSize: 2,
    centerPull: true
  }
};