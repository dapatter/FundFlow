import { DECK_IMG } from "./PitchDeckUI";

export function EtherealMark({ className = "" }: { className?: string }) {
  return <img src={DECK_IMG("logo-mark.png")} alt="" aria-hidden="true" className={`object-contain ${className}`} />;
}
