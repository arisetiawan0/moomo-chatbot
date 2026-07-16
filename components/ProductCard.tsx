"use client";

import { IconBrandWhatsapp } from "@tabler/icons-react";
import type { ProductDetail } from "@/lib/types";
import { StockTable } from "./StockTable";
import styles from "./ProductCard.module.css";

interface Props {
  product: ProductDetail;
  wa_url?: string;
}

export function ProductCard({ product, wa_url }: Props) {
  const totalStok = Object.values(product.outlets).reduce((a, b) => a + b, 0);
  const isOutOfStock = totalStok === 0;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.headerMain}>
          <div className={styles.name}>{product.nama}</div>
          <div className={styles.brandRow}>
            {product.brand && (
              <span className={styles.brand}>{product.brand}</span>
            )}
            {product.barcode && (
              <span className={styles.barcode}>#{product.barcode}</span>
            )}
          </div>
        </div>
        <div>
          <span className={styles.priceLabel}>Harga</span>
          <div className={styles.price}>Rp {product.harga}</div>
        </div>
      </div>

      <div className={styles.divider} />

      <div className={styles.stockSection}>
        <div className={styles.label}>
          <span className={styles.labelIcon} aria-hidden="true" />
          Stok per outlet
        </div>
        <StockTable outlets={product.outlets} />

        <div className={styles.totalRow}>
          <span className={styles.totalLabel}>Total ketersediaan</span>
          <span
            className={`${styles.totalValue} ${
              isOutOfStock ? styles.totalEmpty : ""
            }`}
          >
            {isOutOfStock ? "Stok habis" : `${totalStok} pcs`}
          </span>
        </div>
      </div>

      <div className={styles.disclaimer}>
        <span className={styles.disclaimerIcon}>i</span>
        <span>
          Stok dapat berubah sewaktu-waktu, konfirmasi ke admin untuk
          kepastian ya kak.
        </span>
      </div>

      {wa_url ? (
        <a
          className={styles.waButton}
          href={wa_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconBrandWhatsapp size={17} stroke={2.2} />
          Pesan via WhatsApp
        </a>
      ) : (
        <button
          className={`${styles.waButton} ${styles.waButtonDisabled}`}
          disabled
          type="button"
          title="Nomor WhatsApp admin belum dikonfigurasi"
        >
          <IconBrandWhatsapp size={17} stroke={2.2} />
          Pesan via WhatsApp (segera hadir)
        </button>
      )}
    </div>
  );
}
