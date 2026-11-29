import type { ComponentPropsWithoutRef } from "react";
import styles from "./Divider.module.css";

type DividerProps = ComponentPropsWithoutRef<"hr">;

export function Divider({ className, ...props }: DividerProps) {
  const classes = [styles.divider, className].filter(Boolean).join(" ");

  return <hr className={classes} {...props} />;
}
