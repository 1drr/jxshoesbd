export const metadata = {
  title: "Terms & Conditions — J.XSHOES",
  description:
    "Terms and conditions for using jxshoesbd.com — orders, payments, delivery, returns, warranty and acceptable use.",
};

const SECTIONS = [
  {
    title: "1. About these terms",
    body: [
      "These Terms & Conditions govern your use of jxshoesbd.com (the \"Site\") and any purchase you make through it. The Site is operated by J.XSHOES Retail Ltd., House 12, Road 5, Dhanmondi, Dhaka 1205, Bangladesh (\"J.XSHOES\", \"we\", \"us\").",
      "By browsing the Site, creating an account or placing an order, you agree to these terms. If you do not agree, please do not use the Site. These terms were last updated on 1 December 2026.",
    ],
  },
  {
    title: "2. Eligibility and accounts",
    body: [
      "You must be at least 18 years old, or purchase under the supervision of a parent or guardian, to place an order on the Site.",
      "You are responsible for keeping your account password confidential and for all activity that happens under your account. Please notify us immediately if you suspect unauthorised use.",
    ],
  },
  {
    title: "3. Orders and acceptance",
    body: [
      "Placing an order on the Site is an offer to purchase. An order is accepted — and a contract is formed — only when we send an order confirmation by email or SMS.",
      "We reserve the right to decline or cancel any order (in whole or in part) if a product is out of stock, a price or description contains an obvious error, or we suspect fraud. If we cancel a paid order, your payment is refunded in full to the original payment method.",
    ],
  },
  {
    title: "4. Pricing and payments",
    body: [
      "All prices are shown in Bangladeshi Taka (Tk) and include VAT where applicable. Delivery charges, where they apply, are shown at checkout before you confirm the order.",
      "We accept bKash, Nagad, SSLCommerz (cards) and cash on delivery inside Dhaka. Payment must be completed in full before an order is dispatched, except for cash-on-delivery orders.",
    ],
  },
  {
    title: "5. Delivery",
    body: [
      "Inside Dhaka, delivery normally takes 1–2 working days; outside Dhaka, 2–5 working days. Delivery timelines are estimates and not guarantees.",
      "Please check the parcel in front of the delivery person. If a product arrives damaged or is the wrong item, contact us within 48 hours and we will arrange a replacement or refund.",
    ],
  },
  {
    title: "6. Returns and exchanges",
    body: [
      "Unworn, unwashed shoes in their original box may be returned or exchanged within 7 days of delivery with the invoice. Shoes that have been worn outdoors, or that show signs of use, cannot be returned.",
      "For size exchanges inside Dhaka, we collect the pair from your address once, free of charge. Outside Dhaka, exchange shipping is shared between you and J.XSHOES.",
    ],
  },
  {
    title: "7. Warranty",
    body: [
      "Most footwear carries a 1-year sole warranty against manufacturing defects. The warranty does not cover normal wear and tear, water damage beyond the product's intended use, or damage caused by misuse.",
      "To make a warranty claim, bring the product and invoice to any J.X store, or contact customer care at 09612-345678.",
    ],
  },
  {
    title: "8. Gift vouchers and EMI",
    body: [
      "Gift vouchers purchased online are redeemable at any J.X store and on the Site. Vouchers cannot be exchanged for cash and are valid for 12 months from purchase.",
      "EMI (equated monthly instalment) plans are available on qualifying card payments of Tk 5,000 and above, subject to your bank's terms.",
    ],
  },
  {
    title: "9. Acceptable use",
    body: [
      "You agree not to misuse the Site: no scraping, no attempts to breach security, no uploading of malicious code, and no use of the Site for unlawful purposes.",
      "All content on the Site — text, images, logos and layout — belongs to J.XSHOES or its licensors and may not be copied for commercial use without written permission.",
    ],
  },
  {
    title: "10. Liability",
    body: [
      "To the extent permitted by law, J.XSHOES is not liable for indirect or consequential losses arising from your use of the Site. Nothing in these terms limits your statutory rights under the Consumer Rights Protection Act, 2009 (Bangladesh).",
    ],
  },
  {
    title: "11. Changes and contact",
    body: [
      "We may update these terms from time to time. The version published on this page applies to your orders.",
      "Questions? Call 09612-345678 (9am–8pm) or email care@jxshoes.com.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="pb-6">
      <section className="border-b border-neutral-200/70 bg-neutral-50">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Legal</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-neutral-600">
            The rules that apply when you shop with J.XSHOES online — orders, payments, delivery, returns,
            warranty and fair use, written in plain language.
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
            Last updated: 1 December 2026
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[900px] px-4 pt-12 sm:px-6">
        <div className="space-y-8">
          {SECTIONS.map((s) => (
            <article key={s.title} className="rounded-xl border border-neutral-200/80 bg-white p-6 sm:p-8">
              <h2 className="text-lg font-extrabold tracking-tight text-neutral-950">{s.title}</h2>
              <div className="mt-3 space-y-3">
                {s.body.map((p, i) => (
                  <p key={i} className="text-[14.5px] leading-relaxed text-neutral-600">{p}</p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 rounded-xl bg-neutral-50 p-6 text-center sm:p-8">
          <p className="text-sm text-neutral-600">
            This is a demonstration store — the terms above are sample content prepared for presentation purposes.
          </p>
        </div>
      </section>
    </div>
  );
}
