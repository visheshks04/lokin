import type { HTMLAttributes } from "react";
import styles from "./Text.module.css";

type TextElement = "span" | "p" | "div" | "small" | "h1" | "h2" | "h3" | "h4";

type TextVariant = "body" | "task" | "caption" | "heading" | "timer";

type TextTone = "default" | "muted" | "subtle" | "accent" | "warning" | "info";

type TextWeight = "regular" | "medium" | "semibold" | "bold";

interface TextProps extends HTMLAttributes<HTMLElement> {
  as?: TextElement;
  variant?: TextVariant;
  tone?: TextTone;
  weight?: TextWeight;
  truncate?: boolean;
}

export function Text({
  as: Component = "span",
  variant = "body",
  tone = "default",
  weight,
  truncate = false,
  className,
  children,
  ...props
}: TextProps) {
  const classes = [
    styles.text,
    styles[variant],
    styles[tone],
    weight && styles[weight],
    truncate && styles.truncate,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
}
