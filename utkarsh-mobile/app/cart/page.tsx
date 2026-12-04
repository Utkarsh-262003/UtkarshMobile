import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/Layout";
import { CartView } from "@/components/shop/CartView";

export const metadata: Metadata = {
  title: "Cart",
  description: "Review your lines: plans, SIM type, phones and number transfers, with the total before checkout.",
};

export default function CartPage() {
  return (
    <>
      <PageHeader
        station="Shop · Cart"
        title="Your lines, before checkout."
        lede="Adjust each line until it fits: the plan, eSIM or a SIM card, and whether to keep your number. The summary shows exactly what is due today."
      />
      <CartView />
    </>
  );
}
