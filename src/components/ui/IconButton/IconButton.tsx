import type { ComponentPropsWithoutRef } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "../Button/Button";
import styles from "./IconButton.module.css";

interface IconButtonProps extends Omit<
  ComponentPropsWithoutRef<"button">,
  "children"
> {
  icon: LucideIcon;
  label: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
}

export function IconButton({
  icon: Icon,
  label,
  variant = "ghost",
  size = "md",
  className,
  ...props
}: IconButtonProps) {
  const classes = [styles.iconButton, styles[size], className]
    .filter(Boolean)
    .join(" ");

  return (
    <Button
      {...props}
      variant={variant}
      size={size}
      className={classes}
      aria-label={label}
      title={label}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
