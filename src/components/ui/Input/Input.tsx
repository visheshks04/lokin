import type { ComponentPropsWithoutRef, ReactNode } from "react";

import styles from "./Input.module.css";

interface InputProps extends Omit<
  ComponentPropsWithoutRef<"input">,
  "size" | "prefix"
> {
  size?: "sm" | "md" | "lg";
  prefix?: ReactNode;
  suffix?: ReactNode;
  error?: boolean;
  wrapperClassName?: string;
}

export function Input({
  size = "md",
  prefix,
  suffix,
  error = false,
  disabled = false,
  readOnly = false,
  className,
  wrapperClassName,
  ...props
}: InputProps) {
  const wrapperClasses = [
    styles.wrapper,
    styles[size],
    error && styles.error,
    disabled && styles.disabled,
    readOnly && styles.readOnly,
    wrapperClassName,
  ]
    .filter(Boolean)
    .join(" ");

  const inputClasses = [styles.input, className].filter(Boolean).join(" ");

  return (
    <div className={wrapperClasses}>
      {prefix != null && <span className={styles.adornment}>{prefix}</span>}

      <input
        {...props}
        className={inputClasses}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={error ? true : props["aria-invalid"]}
      />

      {suffix != null && <span className={styles.adornment}>{suffix}</span>}
    </div>
  );
}
