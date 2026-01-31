import Aurora from './Aurora';

export default function AuroraHero() {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Aurora
        colorStops={['#1E3A8A', '#06B6D4', '#7C3AED']}
        amplitude={1.2}
        blend={0.6}
        speed={0.5}
      />
    </div>
  );
}
