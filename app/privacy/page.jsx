export const metadata = {
  title: "Privacy Policy — J.XSHOES",
  description:
    "How J.XSHOES collects, uses and protects your personal information when you shop at jxshoesbd.com.",
};

const SECTIONS = [
  {
    title: "1. Who we are",
    body: [
      "J.XSHOES Retail Ltd. (\"we\", \"us\") operates jxshoesbd.com. This policy explains what personal information we collect, why we collect it and how we protect it. It applies to the Site, our stores and our customer care channels.",
    ],
  },
  {
    title: "2. What we collect",
    body: [
      "Order information: your name, phone number, email address and delivery address, so we can deliver your order and keep you updated.",
      "Payment information: payments are processed by bKash, Nagad or SSLCommerz. We never see or store your full card number or PIN.",
      "Usage information: basic analytics such as pages visited and products viewed, which helps us improve the store. We also store your recent searches and wishlist locally in your browser.",
      "Account information: if you create a J.X Club account, we store your profile details and purchase history so we can show loyalty points and order status.",
    ],
  },
  {
    title: "3. How we use it",
    body: [
      "We use your information to process and deliver orders, provide customer support, handle returns and warranty claims, prevent fraud, and — only with your consent — send you offers and new-arrival alerts.",
      "We do not sell or rent your personal information to anyone.",
    ],
  },
  {
    title: "4. Who we share it with",
    body: [
      "Delivery partners receive your name, address and phone number so your parcel reaches you.",
      "Payment providers (bKash, Nagad, SSLCommerz) receive the payment details needed to complete your transaction.",
      "We may also disclose information where required by law or to protect our rights.",
    ],
  },
  {
    title: "5. Cookies and local storage",
    body: [
      "The Site uses cookies and browser local storage to keep your cart and wishlist, remember your recent searches and measure traffic. You can clear these at any time from your browser settings; clearing them removes your saved cart and wishlist on this device.",
    ],
  },
  {
    title: "6. How we protect your data",
    body: [
      "Your data is transmitted over HTTPS and stored on access-controlled systems. Only staff who need it to serve you — for example, customer care and delivery coordination — can access order details.",
      "We retain order records for up to 5 years to meet accounting and warranty obligations, then delete or anonymise them.",
    ],
  },
  {
    title: "7. Your rights",
    body: [
      "You can ask us to show, correct or delete the personal information we hold about you, and you can opt out of marketing messages at any time by replying STOP or using the unsubscribe link.",
      "To make a request, email care@jxshoes.com or call 09612-345678 (9am–8pm). We respond within 7 working days.",
    ],
  },
  {
    title: "8. Children's privacy",
    body: [
      "We do not knowingly collect information directly from children under 13. Purchases for children should be made by a parent or guardian.",
    ],
  },
  {
    title: "9. Changes to this policy",
    body: [
      "If we change this policy, the updated version will be published on this page with a new \"last updated\" date.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="pb-6">
      <section className="border-b border-neutral-200/70 bg-neutral-50">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Legal</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-neutral-600">
            What information we collect when you shop at jxshoesbd.com, why we collect it, and the choices
            you have — written in plain language.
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
            This is a demonstration store — the policy above is sample content prepared for presentation purposes.
          </p>
        </div>
      </section>
    </div>
  );
}
