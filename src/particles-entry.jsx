import React from 'react';
import {createRoot} from 'react-dom/client';
import Particles from './Particles.jsx';

const host = document.getElementById('particles-root');
if (host) {
  createRoot(host).render(
    <Particles
      particleColors={['#b719ff', '#c51515', '#ff8b8b']}
      particleCount={200}
      particleSpread={10}
      speed={0.1}
      particleBaseSize={100}
      glow={0.5}
      twinkle={0.3}
      moveParticlesOnHover
      hoverEffect="parallax"
      clickBurst={false}
      opacity={0.65}
    />
  );
}
