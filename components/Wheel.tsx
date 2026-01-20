
import React, { useRef, useEffect, useCallback } from 'react';
import { Segment, SpinSpeed } from '../types';
import { audioService } from '../services/audioService';

interface WheelProps {
  segments: Segment[];
  onSpinEnd: (index: number) => void;
  spinSpeed: SpinSpeed;
  isSpinning: boolean;
  setIsSpinning: (s: boolean) => void;
}

const Wheel: React.FC<WheelProps> = ({ segments, onSpinEnd, spinSpeed, isSpinning, setIsSpinning }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef(0);
  const lastSegmentIndexRef = useRef(-1);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2;
    const totalSegments = segments.length;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (totalSegments === 0) {
      ctx.font = "bold 20px Arial";
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFF";
      ctx.fillText("HẾT DANH SÁCH", centerX, centerY);
      return;
    }

    const arc = (2 * Math.PI) / totalSegments;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((rotationRef.current * Math.PI) / 180);
    ctx.translate(-centerX, -centerY);

    segments.forEach((segment, i) => {
      const angle = i * arc;
      ctx.beginPath();
      ctx.fillStyle = segment.color;
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, angle, angle + arc);
      ctx.lineTo(centerX, centerY);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle + arc / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = segment.textColor;
      // Responsive font size
      const fontSize = totalSegments > 15 ? 12 : 16;
      ctx.font = `bold ${fontSize}px Arial`;
      let displayText = segment.text;
      if (displayText.length > 12) displayText = displayText.substring(0, 10) + "...";
      ctx.fillText(displayText, radius - 15, 6);
      ctx.restore();
    });
    ctx.restore();

    // Border
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius - 2, 0, 2 * Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }, [segments]);

  useEffect(() => {
    draw();
  }, [draw]);

  const spin = () => {
    if (isSpinning || segments.length === 0) return;
    setIsSpinning(true);
    audioService.init();

    const spinAngle = 1800 + Math.random() * 360;
    const startRotation = rotationRef.current;
    const startTime = performance.now();
    const duration = spinSpeed;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4); // Quartic ease out

      rotationRef.current = startRotation + spinAngle * ease;
      draw();

      const degrees = rotationRef.current % 360;
      const segmentAngle = 360 / segments.length;
      const angleAtPointer = (270 - degrees + 360) % 360;
      const currentSegmentIndex = Math.floor(angleAtPointer / segmentAngle);

      if (currentSegmentIndex !== lastSegmentIndexRef.current && lastSegmentIndexRef.current !== -1) {
        audioService.playTick(() => {
          pointerRef.current?.classList.remove('pointer-tick');
          void pointerRef.current?.offsetWidth;
          pointerRef.current?.classList.add('pointer-tick');
        });
      }
      lastSegmentIndexRef.current = currentSegmentIndex;

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        audioService.playWin();
        const winnerIndex = Math.floor(angleAtPointer / segmentAngle) % segments.length;
        onSpinEnd(winnerIndex);
      }
    };
    requestAnimationFrame(animate);
  };

  return (
    <div className="relative w-[85vw] h-[85vw] max-w-[450px] max-h-[450px] mx-auto group aspect-square">
      <div 
        ref={pointerRef}
        className="absolute top-[-25px] left-1/2 -translate-x-1/2 w-8 h-10 md:w-10 md:h-12 z-20 pointer-events-none"
        style={{
          filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))',
          clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
          backgroundColor: '#ff0000'
        }}
      />
      
      <canvas 
        ref={canvasRef} 
        width={500} 
        height={500} 
        className="w-full h-full rounded-full shadow-2xl border-4 border-white/20 bg-black/20"
      />

      <button
        onClick={spin}
        disabled={isSpinning || segments.length === 0}
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 md:w-20 md:h-20 bg-white rounded-full z-10 flex items-center justify-center font-black text-red-600 text-sm md:text-xl shadow-inner border-4 border-gray-100 transition active:scale-90 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-tighter`}
      >
        QUAY
      </button>
    </div>
  );
};

export default Wheel;
