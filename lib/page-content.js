/*
 * Default static-page content — the bundled copy for /about, /privacy and /terms.
 * The admin panel (Pages & Menu) can override any of it; overrides live in D1
 * settings (pageAbout / pagePrivacy / pageTerms) and are served publicly by
 * /api/pages/<slug>. Kept in a separate module so only the three page routes
 * and the admin editor pay the bundle cost.
 */

export const DEFAULT_PAGES = {
  about: {
    kicker: "Who we are",
    title: "Shoes for everyone, made to be worn every day",
    intro:
      "J.XSHOES is a Dhaka-based footwear retailer built on a simple idea: a good pair of shoes should carry you through the office, the campus and the playground — without costing a fortune. From boardroom formals to weekend sneakers, we design and curate styles for men, women and kids of every age.",
    stats: [
      { value: "12+", label: "Stores nationwide" },
      { value: "250+", label: "Styles in catalog" },
      { value: "64", label: "Districts we deliver to" },
      { value: "1M+", label: "Happy customers" },
    ],
    storyTitle: "From one shop in Dhanmondi to a nationwide family",
    story: [
      "We started in 2014 with a single storefront in Dhanmondi and a modest collection of formal shoes. Our founder believed that most people in Bangladesh were choosing between shoes that looked good and shoes that lasted — and that they deserved both.",
      "Word travelled. Office-goers came for the Oxfords and stayed for the loafers; parents came for durable school shoes and returned the next year for a bigger size. Today, jxshoesbd.com delivers to all 64 districts while our stores remain the place to try a pair, get measured and say hello.",
      "Everything we add to the catalog still passes the same test as that first shelf: would we buy it, wear it daily and recommend it to family? If the answer is no, it never reaches you.",
    ],
    milestones: [
      { year: "2014", text: "J.XSHOES opens its first outlet in Dhanmondi, Dhaka with a small range of formal shoes." },
      { year: "2017", text: "Kids' and school shoe lines launch ahead of the new academic year — quickly becoming a parent favourite." },
      { year: "2020", text: "jxshoesbd.com goes live, bringing home delivery to all 64 districts of Bangladesh." },
      { year: "2024", text: "The J.X Club loyalty programme launches, rewarding points on every purchase." },
      { year: "2026", text: "12 stores, 250+ styles and a growing community of customers who walk comfortably every day." },
    ],
    valuesTitle: "Four promises behind every pair",
    values: [
      {
        title: "Genuine Product Guarantee",
        body: "Every pair we sell is 100% genuine and passes a multi-point quality check before it reaches our shelves or your doorstep.",
      },
      {
        title: "Comfort First",
        body: "From memory-foam insoles to anti-slip TPR soles, we pick materials that keep you comfortable through long working days and long weekends alike.",
      },
      {
        title: "Fair Everyday Pricing",
        body: "No inflated tags and fake discounts. Our everyday prices are honest, with seasonal sales and club member prices on top.",
      },
      {
        title: "Service You Can Reach",
        body: "Real people on the phone from 9am to 8pm, seven days a week — plus 7-day easy returns on unworn pairs at any J.X store.",
      },
    ],
  },

  privacy: {
    kicker: "Legal",
    title: "Privacy Policy",
    intro:
      "What information we collect when you shop at jxshoesbd.com, why we collect it, and the choices you have — written in plain language.",
    updated: "1 December 2026",
    sections: [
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
    ],
  },

  terms: {
    kicker: "Legal",
    title: "Terms & Conditions",
    intro:
      "The rules that apply when you shop with J.XSHOES online — orders, payments, delivery, returns, warranty and fair use, written in plain language.",
    updated: "1 December 2026",
    sections: [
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
    ],
  },
};
