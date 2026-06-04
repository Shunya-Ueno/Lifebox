import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind クラスを安全に結合する（shadcn 規約）。 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
