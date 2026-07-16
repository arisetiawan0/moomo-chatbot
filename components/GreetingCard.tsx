import styles from "./GreetingCard.module.css";

export function GreetingCard() {
  return (
    <div className={styles.welcome}>
      <div className={styles.avatarWrap}>
        <span className={styles.avatarRing} aria-hidden="true" />
        <div className={styles.avatar} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className={styles.sparkIcon}
          >
            <path d="M12 2a1 1 0 0 0-1 1v3.5a4.5 4.5 0 0 1-4.5 4.5H3a1 1 0 0 0 0 2h3.5a4.5 4.5 0 0 1 4.5 4.5V21a1 1 0 0 0 2 0v-3.5a4.5 4.5 0 0 1 4.5-4.5H21a1 1 0 0 0 0-2h-3.5a4.5 4.5 0 0 1-4.5-4.5V3a1 1 0 0 0-1-1Z" />
          </svg>
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className={styles.sparkIconSmall}
          >
            <path d="M12 2a1 1 0 0 0-1 1v3.5a4.5 4.5 0 0 1-4.5 4.5H3a1 1 0 0 0 0 2h3.5a4.5 4.5 0 0 1 4.5 4.5V21a1 1 0 0 0 2 0v-3.5a4.5 4.5 0 0 1 4.5-4.5H21a1 1 0 0 0 0-2h-3.5a4.5 4.5 0 0 1-4.5-4.5V3a1 1 0 0 0-1-1Z" />
          </svg>
        </div>
      </div>

      <h1 className={styles.title}>
        Halo! Ada yang bisa <span className={styles.titleAccent}>Moomo</span> bantu?
      </h1>
      <p className={styles.subtitle}>
        Tanyakan tentang stok produk kecantikan di outlet terdekat, info harga terbaru, atau dapatkan rekomendasi skincare yang cocok untuk kulitmu.
      </p>
    </div>
  );
}