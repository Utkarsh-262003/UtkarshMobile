import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/Layout";
import { Checkout } from "@/components/shop/Checkout";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Four stops to your new lines: details, delivery, payment and review. Sample checkout, no real payment.",
};

export default function CheckoutPage() {
  return (
    <>
      <PageHeader
        station="Shop · Checkout"
        title="Four stops to your new lines."
        lede="Your details, where to send anything that ships, a test card and a final review. Nothing is charged until you place the order, and in this demo nothing is charged at all."
      />
      <Checkout />
    </>
  );
}
