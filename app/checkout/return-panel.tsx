import Link from "next/link";
import { OrderScreen } from "../orders/order-screen";
import styles from "../orders/order.module.css";

interface ReturnPanelProps {
  readonly title: string;
  readonly message: string;
}

export function ReturnPanel({ title, message }: ReturnPanelProps) {
  return (
    <OrderScreen title={title}>
      <p className={styles.intro}>{message}</p>
      <Link className={styles.action} href="/orders">Ver pedidos</Link>
    </OrderScreen>
  );
}
