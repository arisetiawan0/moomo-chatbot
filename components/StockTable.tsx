import styles from "./StockTable.module.css";

interface Outlet {
  nama: string;
  stok: number;
}

interface Props {
  outlets: Record<string, number>;
}

export function StockTable({ outlets }: Props) {
  const entries: Outlet[] = Object.entries(outlets).map(([nama, stok]) => ({
    nama,
    stok,
  }));

  if (entries.length === 0) {
    return (
      <table className={styles.table}>
        <thead className={styles.header}>
          <tr>
            <th className={styles.headerCell}>Outlet</th>
            <th className={styles.headerCell}>Stok</th>
          </tr>
        </thead>
        <tbody>
          <tr className={styles.emptyRow}>
            <td colSpan={2}>Belum ada data stok untuk produk ini</td>
          </tr>
        </tbody>
      </table>
    );
  }

  return (
    <table className={styles.table}>
      <thead className={styles.header}>
        <tr>
          <th className={styles.headerCell}>Outlet</th>
          <th className={styles.headerCell}>Stok</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((o) => (
          <tr key={o.nama} className={styles.row}>
            <td className={styles.cell}>
              <span className={styles.outletCell}>
                <span
                  className={`${styles.outletDot} ${
                    o.stok === 0 ? styles.outletDotEmpty : ""
                  }`}
                  aria-hidden="true"
                />
                {o.nama}
              </span>
            </td>
            <td className={styles.cell}>
              {o.stok === 0 ? (
                <span className={styles.empty}>Habis</span>
              ) : (
                <span className={styles.stokValue}>{o.stok} pcs</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}