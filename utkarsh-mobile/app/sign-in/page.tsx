import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/ui/Layout";
import { SignInView } from "@/components/account/SignInView";
import s from "./page.module.css";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <PageHeader
        station="Account · Sign in"
        title="Sign in to your account."
        lede="Check each line's data, change a plan, add data, turn on autopay and download receipts. Accounts in this demo live only in this browser."
      />
      <Section numeral="I." id="sign-in">
        <Suspense fallback={<div className={s.fallback} aria-busy="true" />}>
          <SignInView />
        </Suspense>
      </Section>
    </>
  );
}
