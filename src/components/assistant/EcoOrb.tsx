type TEcoOrbProps = {
  // a Tailwind size, e.g. "h-12 w-12"
  className?: string;
  star?: boolean;
};

// Eco AI's face: a drop of moss-green light whose outline and glow shift slowly.
const EcoOrb = ({ className = "h-12 w-12", star = true }: TEcoOrbProps) => (
  <span aria-hidden="true" className={`eco-orb ${className}`}>
    <span className="eco-orb__light" />
    {star && (
      <svg viewBox="0 0 24 24" className="eco-orb__star">
        <path
          fill="currentColor"
          d="M12 1.5c.9 6.3 4.2 9.6 10.5 10.5-6.3.9-9.6 4.2-10.5 10.5C11.1 16.2 7.8 12.9 1.5 12 7.8 11.1 11.1 7.8 12 1.5Z"
        />
      </svg>
    )}
  </span>
);

export default EcoOrb;
