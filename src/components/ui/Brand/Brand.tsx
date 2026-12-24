import { Link } from "react-router-dom";
import styles from "./Brand.module.css";

export default function Brand() {
  return (
    <Link to="/" className={styles.brand} aria-label="MONOLITH — Home">
      <svg
        className={styles.symbol}
        viewBox="0 0 80 112"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M0 84V22L36 0V62L0 84Z" />
        <path d="M44 0L80 22V84L44 62V0Z" />
        <path d="M0 92L36 70L80 92L44 112L0 92Z" opacity=".22" />
      </svg>

      <span className={styles.wordmark}>MONOLITH</span>
    </Link>
  );
}
