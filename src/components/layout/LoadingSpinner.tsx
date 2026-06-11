interface LoadingSpinnerProps {
  size?: "small" | "medium" | "large";
}

const LoadingSpinner = ({ size = "medium" }: LoadingSpinnerProps) => {
  const sizeClasses = {
    small: "w-6 h-6 border-2",
    medium: "w-12 h-12 border-4",
    large: "w-16 h-16 border-4",
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className={`${sizeClasses[size]} border-tactile-blue border-t-white rounded-full animate-spin shadow-[0_0_15px_rgba(59,130,246,0.5)]`}></div>
      <p className="text-tactile-blue font-mono text-xs tracking-[0.3em] animate-pulse uppercase">Initializing...</p>
    </div>
  );
};

export default LoadingSpinner;
