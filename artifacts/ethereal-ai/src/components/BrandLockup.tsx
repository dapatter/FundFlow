import spartanLogo from "@assets/logo_small_1783318552699.png";

type EtherealLogoProps = {
  size?: "nav" | "small" | "large";
  className?: string;
};

export function EtherealLogo({ size = "small", className = "" }: EtherealLogoProps) {
  const crop =
    size === "large"
      ? "h-[40px] w-[280px] [&_img]:-left-[72px] [&_img]:-top-[184px] [&_img]:w-[420px]"
      : size === "nav"
        ? "h-[26px] w-[175px] [&_img]:-left-[46px] [&_img]:-top-[117px] [&_img]:w-[265px]"
        : "h-[32px] w-[218px] [&_img]:-left-[59px] [&_img]:-top-[150px] [&_img]:w-[340px]";

  return (
    <span
      className={`relative block shrink-0 overflow-hidden ${crop} ${className}`}
      aria-label="Ethereal.AI"
    >
      <img
        src={`${import.meta.env.BASE_URL}opengraph.png`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute max-w-none select-none"
      />
    </span>
  );
}

type SpartanLogoProps = {
  compact?: boolean;
  className?: string;
};

export function SpartanLogo({ compact = false, className = "" }: SpartanLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center bg-white ${
        compact ? "px-2 py-1.5" : "px-3 py-2"
      } ${className}`}
    >
      <img
        src={spartanLogo}
        alt="Spartan Capital Management"
        className={compact ? "h-[22px] w-auto" : "h-[30px] w-auto"}
      />
    </span>
  );
}