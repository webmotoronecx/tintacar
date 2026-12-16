import type { Section } from "@/types/sections";

const IMG = "/images/articles";

const appBadge = (href: string, src: string, alt: string, height: number) =>
  `<a href="${href}" target="_blank" rel="noopener noreferrer"><img src="${IMG}/${src}" alt="${alt}" width="170" height="${height}"></a>`;

// Articles that live shows as full-width landing pages instead of the article template
export const articleLandings: Record<string, Section[]> = {
  afterpay: [
    {
      type: "heroBanner",
      image: { src: `${IMG}/Afterpay-Banner_.png`, alt: "Afterpay. Shop now. Pay later. Always interest-free.", width: 1920, height: 750 },
    },
    {
      type: "mediaText",
      spacing: "lg",
      title: "==Pay better== with Afterpay.",
      as: "h1",
      size: "lg",
      image: { src: `${IMG}/Afterpay-tile.png`, alt: "", width: 218, height: 300 },
      imagePosition: "right",
      imageSize: "natural",
      html:
        "<hr><p><strong>Tint now. Drive away. Get more time to pay.</strong></p>" +
        "<p>Tint a Car now accepts Afterpay, which means you can split your purchase in 4 instalments over 6 weeks with ZERO interest.</p>" +
        "<p>Get the right look, protection and privacy for your ride sooner using Afterpay!</p>" +
        "<p>Afterpay empowers customers to access the things they want and need, while still allowing them to maintain financial wellness and control, by splitting payments in four. All easily managed through the Afterpay app!</p><hr>",
    },
    {
      type: "iconFeatures",
      background: "navy",
      variant: "stacked",
      columns: 3,
      items: [
        { icon: `${IMG}/icon-smartphone.svg`, title: "Easy to use.", text: "Use the app to checkout\n& manage your purchase." },
        { icon: `${IMG}/icon-history.svg`, title: "Fast approval.", text: "No more waiting around;\napproval is quick & easy!" },
        { icon: `${IMG}/icon-calendar.svg`, title: "Flexible payment plans.", text: "Choose your payment dates &\nmake payments in the app." },
      ],
    },
    {
      type: "richText",
      spacing: "sm",
      html:
        '<h2 class="mt-0 text-[20px] font-bold">What do you need to get started?</h2>' +
        "<p>To create an Afterpay account, you need to be an Australian/New Zealand resident &amp; over 18 years old.</p>" +
        "<p>You’ll also need:</p>" +
        "<ul><li>Email address</li><li>Phone number</li><li>Photo ID</li><li>VISA or MasterCard (credit or debit)</li><li>Upfront cost: 20% of the purchase price</li></ul>",
      htmlColumns: [
        '<h2 class="mt-0 text-[20px] font-bold">How it works.</h2>' +
          "<p>1. Download the Afterpay app &amp; create a new account.</p>" +
          "<p>2. Head into Tint a Car and say that you want to pay for your tint, wrap or paint protection using Afterpay.</p>" +
          "<p>3. During checkout, choose your first payment date and set your schedule on-the-spot. Payments can be made weekly for fortnightly to suit your budget and lifestyle.</p>",
      ],
    },
    {
      type: "heading",
      title: "Download the Afterpay app.",
      size: "sm",
      align: "center",
      divider: false,
      topRule: true,
      html:
        "<p>Browse for shops and services, manage your payment schedule and get exclusive offers from your favourite brands.</p>" +
        '<p class="flex flex-wrap justify-center gap-[30px]">' +
        appBadge("https://apps.apple.com/au/app/afterpay-shop-now-pay-later/id1230286588", "AppStore-Button.png", "Download the Afterpay app on the App Store", 71) +
        appBadge("https://play.google.com/store/apps/details?id=com.afterpaymobile&amp;hl=en_AU", "GooglePlay-Button.png", "Get the Afterpay app on Google Play", 65) +
        "</p>",
    },
  ],
  "zip-pay": [
    {
      type: "heroBanner",
      title: "Zip Pay",
      hideTitle: true,
      minHeight: "strip",
      image: { src: `${IMG}/zip-pay-banner.png`, alt: "Zip. Own it now, pay later.", width: 1920, height: 750 },
    },
    { type: "zipLanding" },
  ],
};
