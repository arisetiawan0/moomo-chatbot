"use client";

import { useState, useMemo } from "react";
import { IconBrandWhatsapp } from "@tabler/icons-react";
import type { ProductListItem } from "@/lib/types";
import { StockTable } from "./StockTable";
import styles from "./ProductList.module.css";

interface Props {
  items: ProductListItem[];
}

const PER_PAGE = 3;

export function ProductList({ items }: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(0);

  const totalPages = Math.ceil(items.length / PER_PAGE);
  const pageItems = useMemo(
    () => items.slice(page * PER_PAGE, (page + 1) * PER_PAGE),
    [items, page]
  );

  const toggle = (barcode: string) => {
    setExpanded((prev) => ({ ...prev, [barcode]: !prev[barcode] }));
  };

  return (
    <div className={styles.list}>
      {pageItems.map((item, i) => {
        const globalIndex = page * PER_PAGE + i;
        const totalStok = Object.values(item.product.outlets).reduce(
          (a, b) => a + b,
          0
        );
        const isOutOfStock = totalStok === 0;
        const isExpanded = expanded[item.product.barcode];
        return (
          <div key={item.product.barcode} className={styles.item}>
            <div className={styles.header}>
              <div className={styles.headerMain}>
                <div className={styles.nameRow}>
                  <span className={styles.rank}>{globalIndex + 1}</span>
                  <span className={styles.name}>{item.product.nama}</span>
                </div>
                <div className={styles.brandRow}>
                  {item.product.brand && (
                    <span className={styles.brand}>{item.product.brand}</span>
                  )}
                </div>
              </div>
              <div>
                <span className={styles.priceLabel}>Harga</span>
                <div className={styles.price}>Rp {item.product.harga}</div>
              </div>
            </div>

            <div className={styles.reason}>✨ {item.reason}</div>

            {item.usage_note && (
              <div className={styles.usageNote}>💡 {item.usage_note}</div>
            )}

            <div className={styles.stockRow}>
              <span>Total stok</span>
              <span
                className={`${styles.stockValue} ${
                  isOutOfStock ? styles.stockEmpty : ""
                }`}
              >
                {isOutOfStock ? "Habis" : `${totalStok} pcs`}
              </span>
            </div>

            <button
              type="button"
              className={styles.stockToggle}
              onClick={() => toggle(item.product.barcode)}
              aria-expanded={isExpanded}
            >
              {isExpanded ? "Sembunyikan stok outlet" : "Lihat stok per outlet"}
            </button>

            {isExpanded && (
              <div className={styles.stockTableWrap}>
                <StockTable outlets={item.product.outlets} />
              </div>
            )}

            {item.wa_url ? (
              <a
                className={styles.waButton}
                href={item.wa_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconBrandWhatsapp size={15} stroke={2.2} />
                Pesan via WhatsApp
              </a>
            ) : (
              <button
                className={`${styles.waButton} ${styles.waButtonDisabled}`}
                disabled
                type="button"
                title={item.wa_disabled_reason}
              >
                <IconBrandWhatsapp size={15} stroke={2.2} />
                {item.wa_disabled_reason ?? "Pesan via WhatsApp"}
              </button>
            )}
          </div>
        );
      })}

      {totalPages > 1 && (
        <div className={styles.pagination}>
          <button
            type="button"
            className={styles.pageButton}
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Sebelumnya
          </button>
          <span className={styles.pageInfo}>
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            className={styles.pageButton}
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Selanjutnya →
          </button>
        </div>
      )}
    </div>
  );
}
