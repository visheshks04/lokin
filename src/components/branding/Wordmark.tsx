import { Logo } from "./Logo";
import styles from "./Wordmark.module.css";

export function Wordmark() {
  return (
    <span className={styles.wordmark}>
      <Logo className={styles.logo} />
      <span>lokin</span>
    </span>
  );
}
