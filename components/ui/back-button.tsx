"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BackButtonProps {
  /** Route de repli si aucun historique interne n'est disponible */
  fallbackHref?: string;
  /** Texte affiché à côté de l'icône */
  label?: string;
  /** Reste collé sous la NavBar pendant le défilement */
  sticky?: boolean;
  /** Décalage vertical (ex. "top-28 lg:top-20" pour passer sous la NavBar + barre mobile) */
  topClassName?: string;
  className?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
}

export function BackButton({
  fallbackHref = "/",
  label = "Retour",
  sticky = true,
  topClassName = "top-28 lg:top-20",
  className,
  variant = "outline",
  size = "sm",
}: BackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    const sameOriginReferrer =
      typeof document !== "undefined" &&
      document.referrer.startsWith(window.location.origin);

    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      sameOriginReferrer
    ) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleBack}
      className={cn(
        "gap-2 rounded-full w-fit bg-background/95 backdrop-blur shadow-sm",
        sticky && `sticky z-30 ${topClassName}`,
        className
      )}
    >
      <ArrowLeft className="h-4 w-4" />
      <span>{label}</span>
    </Button>
  );
}