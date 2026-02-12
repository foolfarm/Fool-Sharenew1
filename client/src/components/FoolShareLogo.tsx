import { Link } from "wouter";

function LogoMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "w-9 h-9" : size === "md" ? "w-7 h-7" : "w-6 h-6";
  const inner = size === "lg" ? "w-[18px] h-[18px]" : size === "md" ? "w-[14px] h-[14px]" : "w-[12px] h-[12px]";

  return (
    <div className={`${dims} relative flex items-center justify-center`}>
      <svg viewBox="0 0 32 32" fill="none" className={inner} aria-hidden="true">
        <path
          d="M16 2L2 10L16 18L30 10L16 2Z"
          className="fill-primary"
        />
        <path
          d="M2 16L16 24L30 16"
          className="stroke-primary"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M2 22L16 30L30 22"
          className="stroke-primary/60"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </div>
  );
}

interface FoolShareLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  linkTo?: string;
  className?: string;
}

export function FoolShareLogo({
  size = "md",
  showTagline = true,
  linkTo,
  className = "",
}: FoolShareLogoProps) {
  const textSize = size === "lg" ? "text-xl" : size === "md" ? "text-lg" : "text-base";
  const taglineSize = size === "lg" ? "text-[10px]" : "text-[9px]";

  const content = (
    <div className={`flex items-center gap-2 ${className}`} data-testid="logo-foolshare">
      <LogoMark size={size} />
      <div className="flex flex-col">
        <span className={`${textSize} font-semibold tracking-tight leading-tight`}>
          fool<span className="text-primary">share</span>
        </span>
        {showTagline && (
          <span className={`${taglineSize} text-muted-foreground leading-tight tracking-wide`}>
            by Fragmentalis Technology
          </span>
        )}
      </div>
    </div>
  );

  if (linkTo) {
    return (
      <Link href={linkTo} className="hover:opacity-80 transition-opacity" data-testid="link-logo-home">
        {content}
      </Link>
    );
  }

  return content;
}
