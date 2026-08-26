function DiagonalLinesBackground() {
  return (
    <div
      className="fixed inset-0 pointer-events-none opacity-[0.06] z-0"
      style={{
        backgroundImage:
          'repeating-linear-gradient(115deg, #f4f4f1 0 1px, transparent 1px 64px)',
      }}
    />
  );
}

export default DiagonalLinesBackground;