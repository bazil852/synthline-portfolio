import { useEffect, useRef, useState } from 'react';

export default function TypeWriter({ texts = [], speed = 60, className = '', startDelay = 0 }) {
  const [displayedLines, setDisplayedLines] = useState([]);
  const [currentLine, setCurrentLine] = useState(0);
  const [currentChar, setCurrentChar] = useState(0);
  const [started, setStarted] = useState(false);
  const containerRef = useRef(null);
  const hasStarted = useRef(false);

  // Intersection observer to trigger when visible
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted.current) {
          hasStarted.current = true;
          setTimeout(() => setStarted(true), startDelay);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [startDelay]);

  useEffect(() => {
    if (!started || currentLine >= texts.length) return;

    const text = texts[currentLine];
    if (currentChar <= text.length) {
      const timeout = setTimeout(() => {
        setDisplayedLines(prev => {
          const next = [...prev];
          next[currentLine] = text.slice(0, currentChar);
          return next;
        });
        setCurrentChar(c => c + 1);
      }, speed);
      return () => clearTimeout(timeout);
    } else {
      // Move to next line
      const timeout = setTimeout(() => {
        setCurrentLine(l => l + 1);
        setCurrentChar(0);
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [started, currentLine, currentChar, texts, speed]);

  const isTyping = currentLine < texts.length;

  return (
    <div ref={containerRef} className={className}>
      {texts.map((text, i) => (
        <div key={i} style={{ minHeight: '1.2em' }}>
          {displayedLines[i] || ''}
          {i === currentLine && isTyping && (
            <span className="typewriter-cursor">|</span>
          )}
        </div>
      ))}
    </div>
  );
}
