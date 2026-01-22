import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'glitch';
  className?: string;
}

const Button: React.FC<ButtonProps> = ({ children, onClick, variant = 'primary', className = '' }) => {
  const baseStyle = "px-8 py-3 rounded-full font-fredoka font-bold text-xl transition-all transform hover:scale-105 active:scale-95 shadow-md border-2";
  
  let variantStyle = "";
  if (variant === 'primary') {
    variantStyle = "bg-ddlc-hot-pink text-white border-white hover:bg-ddlc-dark-pink";
  } else if (variant === 'secondary') {
    variantStyle = "bg-white text-ddlc-hot-pink border-ddlc-hot-pink hover:bg-ddlc-pink hover:text-white";
  } else if (variant === 'glitch') {
    variantStyle = "bg-black text-white border-red-600 font-mono animate-pulse hover:bg-red-900";
  }

  return (
    <button onClick={onClick} className={`${baseStyle} ${variantStyle} ${className}`}>
      {children}
    </button>
  );
};

export default Button;