// EcoHub's mark: two river stones resting against each other.
const StoneMark = ({ className = "" }: { className?: string }) => (
  <svg
    viewBox="0 0 48 40"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M6.5 25.8C4.1 17.6 9.6 9.4 18.7 8.2c8.4-1.1 15.6 3.6 16.6 10.7 1 7.4-5 13.9-13.9 14.9-7.4.8-13.2-1.8-14.9-8z"
      fill="currentColor"
    />
    <path
      d="M28.6 31.4c-.9-4.9 2.8-9.2 8.6-9.8 5.4-.6 9.9 2.1 10.4 6.2.6 4.4-3.1 8-8.7 8.5-5.1.5-9.6-1.3-10.3-4.9z"
      fill="#d6a943"
    />
  </svg>
);

export default StoneMark;
