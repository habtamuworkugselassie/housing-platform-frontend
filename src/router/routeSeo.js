/**
 * Per-route title and meta description, keyed by route name.
 *
 * Kept in its own module with no imports so the build-time prerenderer
 * (`vite/prerender.js`) can import it directly under Node. The `<title>` baked into a
 * prerendered page and the one the router sets on navigation then come from the same
 * place; when they were separate, a crawler and a visitor could be told two different
 * things about the same URL.
 */
export const defaultSeo = {
  title: 'Ethio Build Connect - Ethiopia Real Estate and Construction Marketplace',
  description:
    'Buy construction materials, hire contractors and architects, follow tenders and find property in one Ethiopia marketplace, with a directory of verified companies.'
}

export const seoByRouteName = {
  // The home page renders the expo landing view, so its title describes the expo. It
  // used to promise "Addis Ababa Real Estate, Betoch and Construction" — a listings
  // page — while the page a searcher landed on was the exhibition, and the two
  // exhibition keywords people actually search ("expo" and "exhibition" are separate
  // queries) sat on /exhibition, a URL that now folds into this one. No brand suffix:
  // the WebSite/Organization markup already names the site and Google appends it for a
  // home page, so the 58 characters go to the keywords instead of repeating it.
  Home: {
    title: 'Ethiopia Real Estate Expo and Construction Exhibition 2027',
    description:
      "Ethiopia's real estate and construction expo: 9-13 January 2027 at the Addis Convention Center, Addis Ababa. See exhibitors, sponsors and property listings."
  },
  EthiopiaRealEstateMarket: {
    title: 'Ethiopia Real Estate Market Overview - Prices, Demand and Outlook',
    description:
      'How the Ethiopian real estate market works: Addis Ababa demand, pricing, financing, construction costs, and who builds and sells. Updated for 2026.'
  },
  RealEstateSearch: {
    title: 'Addis Ababa Real Estate Listings - Ethio Build Connect',
    description:
      'Browse Ethiopia property listings including houses, apartments, and betoch in Addis Ababa.'
  },
  MarketHub: {
    title: 'Ethiopia Construction Marketplace: Products, Services, Real Estate - Ethio Build Connect',
    description:
      'Browse construction materials, equipment and professional services from verified Ethiopian suppliers, contractors and architects, beside the real estate marketplace.'
  },
  MarketProducts: {
    title: 'Construction Materials and Products in Ethiopia - Ethio Build Connect',
    description:
      'Compare cement, steel, tiles, paint, plumbing and electrical products from verified suppliers in Addis Ababa and across Ethiopia. Prices, specifications and delivery areas.'
  },
  TenderBoard: {
    title: 'Construction Tenders in Ethiopia - Ethio Build Connect',
    description:
      'Open tenders from Ethiopian real-estate developers for structural, finishing, MEP and design works. Verified contractors and architects are invited automatically and bid online.'
  },
  MarketServices: {
    title: 'Construction and Design Services in Ethiopia - Ethio Build Connect',
    description:
      'Find contractors, architects, engineers, quantity surveyors and finishing specialists in Ethiopia. Request quotes and compare providers.'
  },
  MarketplaceRealEstate: {
    title: 'Real Estate for Sale and Rent in Ethiopia - Ethio Build Connect Marketplace',
    description:
      'Property listings, developers and agents in the Ethio Build Connect marketplace: apartments, villas and houses for sale or rent across Ethiopia.'
  },
  Directory: {
    title: 'Ethiopia Real Estate and Construction Business Directory - Ethio Build Connect',
    description:
      'Directory of verified developers, banks, insurers, contractors, architects, suppliers and finishing specialists in Ethiopia. Looking to buy or hire? Browse products, services and tenders in the marketplace.'
  },
  DirectoryCategory: {
    title: 'Business Directory - Ethio Build Connect',
    description:
      'Directory of approved companies in Ethiopia by category: developers, banks, insurers, contractors, architects, suppliers and finishing specialists.'
  },
  MarketplaceBanks: {
    title: 'Banks and Financing Partners Directory in Ethiopia - Ethio Build Connect',
    description:
      'Directory of banks and financing partners for property and construction projects in Addis Ababa and across Ethiopia, with company profiles and contacts.'
  },
  MarketplaceInsurance: {
    title: 'Insurance Companies Directory for Property and Construction - Ethio Build Connect',
    description:
      'Directory of insurance providers for real estate and construction cover in Ethiopia, with company profiles and contacts.'
  },
  MarketplaceContractors: {
    title: 'Construction Contractors Directory in Ethiopia - Ethio Build Connect',
    description:
      'Directory of construction contractors for residential and commercial projects in Ethiopia. To request quotes or follow open tenders, use the marketplace.'
  },
  MarketplaceConsultantsArchitects: {
    title: 'Consultants and Architects Directory in Ethiopia - Ethio Build Connect',
    description:
      'Directory of architects, engineers and consultants for design and project delivery in Ethiopia. Design services can be quoted in the marketplace.'
  },
  MarketplaceSuppliers: {
    title: 'Construction Material Suppliers Directory in Ethiopia - Ethio Build Connect',
    description:
      'Directory of construction material suppliers in Addis Ababa and across Ethiopia. Compare their products and prices in the marketplace.'
  },
  MarketplaceFinishingWork: {
    title: 'Finishing and Interior Contractors Directory in Ethiopia - Ethio Build Connect',
    description:
      'Directory of finishing contractors and interior specialists for homes and commercial spaces in Ethiopia.'
  },
  Properties: {
    title: 'Property Listings Ethiopia - Houses, Betoch and Apartments',
    description:
      'Explore verified property listings in Ethiopia, including Addis Ababa houses and apartments.'
  },
  PropertyDetails: {
    title: 'Property Details - Ethio Build Connect',
    description:
      'View complete property information, media, and location insights on Ethio Build Connect.'
  },
  Buildings: {
    title: 'Residential and Commercial Buildings in Ethiopia - Ethio Build Connect',
    description:
      'Browse buildings, developments, and multi-unit projects listed on Ethio Build Connect in Ethiopia.'
  },
  BuildingDetails: {
    title: 'Building Details - Ethio Build Connect',
    description:
      'View building information, units, location, and financing options on Ethio Build Connect.'
  },
  OrganizationDetail: {
    title: 'Organization Profile - Ethio Build Connect',
    description:
      'View company details, contact information, and listings on Ethio Build Connect.'
  },
  // Identical to Home on purpose: this route renders the same component and
  // canonicalises to `/`, so describing it differently would advertise two pages
  // where there is one.
  ExhibitionLanding: {
    title: 'Ethiopia Real Estate Expo and Construction Exhibition 2027',
    description:
      "Ethiopia's real estate and construction expo: 9-13 January 2027 at the Addis Convention Center, Addis Ababa. See exhibitors, sponsors and property listings."
  },
  Register: {
    title: 'Create Account - Ethio Build Connect',
    description: 'Register for Ethio Build Connect to list properties and access the marketplace.'
  },
  ExhibitorDirectory: {
    title: 'Who Is Exhibiting - Ethio Build Connect Expo 2027',
    description:
      'Confirmed exhibitors and sponsors of the Ethio Build Connect Expo 2027 at Addis International Convention Center, 9-13 January 2027: developers, banks, insurers, contractors, consultants, suppliers and finishing trades, with their booths.'
  },
  ReservePackage: {
    title: 'Reserve a Sponsorship Package - Ethio Build Connect Expo 2027',
    description:
      'Reserve an Exclusive, Platinum, Gold, Silver or Special Participant package for the Ethio Build Connect Expo 2027 and receive the agreement and payment details by email.'
  },
  RegisterVisitor: {
    title: 'Register to Visit - Ethio Build Connect Expo 2027',
    description:
      'Free visitor registration for the Ethio Build Connect Expo, 9-13 January 2027 at the Addis International Convention Center. Get your QR entry badge by email.'
  },
  RegisterInterest: {
    title: 'Register Interest - Ethio Build Connect',
    description: 'Register your interest for the Ethiopia Property and Construction Expo.'
  },
  Login: {
    title: 'Sign In - Ethio Build Connect',
    description: 'Sign in to your Ethio Build Connect account.'
  },
  ForgotPassword: {
    title: 'Forgot Password - Ethio Build Connect',
    description: 'Reset your Ethio Build Connect account password.'
  },
  ResetPassword: {
    title: 'Reset Password - Ethio Build Connect',
    description: 'Set a new password for your Ethio Build Connect account.'
  },
  PrivacyPolicy: {
    title: 'Privacy Policy - Ethio Build Connect',
    description:
      'How Ethio Build Connect collects, uses, and protects your information on our website and mobile apps.'
  },
  TermsOfUse: {
    title: 'Terms of Use - Ethio Build Connect',
    description:
      'Terms and conditions for using Ethio Build Connect marketplace, listings, and related services.'
  },
  CookiePolicy: {
    title: 'Cookie Policy - Ethio Build Connect',
    description:
      'What Ethio Build Connect stores in your browser, which third parties set cookies on the site, and how to turn any of it off.'
  },
  LegalHub: {
    title: 'Legal - Ethio Build Connect',
    description: 'Privacy policy and terms of use for Ethio Build Connect.'
  },
  ThankYou: {
    title: 'Thank You - Ethio Build Connect',
    description: 'Your expo registration has been received by Ethio Build Connect.'
  },
  NotFound: {
    title: 'Page Not Found - Ethio Build Connect',
    description:
      'This page could not be found. Browse Ethiopia property listings, the construction marketplace, and the Ethio Build Connect expo.'
  }
}

/**
 * Amharic titles and descriptions, for the `/am` tree.
 *
 * Only the routes listed here are indexable in Amharic. The router marks every other
 * `/am` route `noindex`, which is the point: an English title under an Amharic URL is a
 * page claiming to be a translation it is not, and it would be indexed as a duplicate of
 * its English twin. Adding a route here is what makes it eligible, so add one only when
 * the page is genuinely Amharic.
 *
 * Every string below is lifted from `am.json`, where a translator wrote it — the nav
 * labels, the two home headlines, the expo description. Nothing here is newly composed
 * prose. If a page needs wording that does not already exist in the catalogue, it wants a
 * translator, not this file.
 *
 * Deliberately absent, because their bodies are English whatever the interface language:
 * the market guide (English-only by design, see marketOverviewContent.js) and the three
 * legal documents. Also absent: the property, building and organization detail pages,
 * whose content is whatever the listing company typed — the same text under two URLs is a
 * duplicate, not a translation, so Amharic serves them without being indexed.
 */
export const amSeoByRouteName = {
  ExhibitorDirectory: {
    title: 'እነማን ያሳያሉ - ኢትዮ ቢልድ ኮኔክት ኤክስፖ 2027',
    description:
      'በአዲስ ኢንተርናሽናል ኮንቬንሽን ሴንተር ከጥር 1-5 2019 ዓ.ም የሚካሄደው የኢትዮ ቢልድ ኮኔክት ኤክስፖ 2027 የተረጋገጡ አሳታፊዎችና ስፖንሰሮች፣ ከዳሶቻቸው ጋር።'
  },
  RegisterVisitor: {
    title: 'ለመጎብኘት ይመዝገቡ - ኢትዮ ቢልድ ኮኔክት ኤክስፖ 2027',
    description:
      'ለኢትዮ ቢልድ ኮኔክት ኤክስፖ (ጥር 01–05, 2019 ዓ.ም፣ አዲስ ዓለም አቀፍ ኮንቬንሽን ሴንተር) ነፃ የጎብኚ ምዝገባ። የQR መግቢያ ባጅዎን በኢሜይል ያግኙ።'
  },
  Home: {
    title: 'የኢትዮጵያ የሪል እስቴት ኤክስፖ እና የግንባታ ኤግዚቢሽን 2027',
    description:
      '9–13 ጃንዋሪ 2027፣ በአዲስ ኮንቬንሽን ማእከል፣ አዲስ አበባ። የንብረት ኩባንያዎች፣ ተቋራጮች፣ አቅራቢዎች እና ኮንሳልታንቶች ፕሮጀክቶቻቸውን ለገዢዎች፣ ባለሃብቶች እና አጋሮች የሚያሳዩበት መድረክ።'
  },
  ExhibitionLanding: {
    title: 'የኢትዮጵያ የሪል እስቴት ኤክስፖ እና የግንባታ ኤግዚቢሽን 2027',
    description:
      '9–13 ጃንዋሪ 2027፣ በአዲስ ኮንቬንሽን ማእከል፣ አዲስ አበባ። የንብረት ኩባንያዎች፣ ተቋራጮች፣ አቅራቢዎች እና ኮንሳልታንቶች ፕሮጀክቶቻቸውን ለገዢዎች፣ ባለሃብቶች እና አጋሮች የሚያሳዩበት መድረክ።'
  },
  RealEstateSearch: {
    title: 'በኢትዮጵያ ቀጣዩን ቤትዎን ይፈልጉ',
    description:
      'በአዲስ አበባ እና በሌሎች ከተማዎች ፈቃድ ካላቸው የሪል እስቴት ኩባንያዎች፣ ባንኮች እና ግንበኞች የተረጋገጡ ዝርዝሮችን ይፈልጉ።'
  },
  MarketplaceRealEstate: {
    title: 'በኢትዮጵያ ቀጣዩን ቤትዎን ይፈልጉ',
    description:
      'በአዲስ አበባ እና በሌሎች ከተማዎች ፈቃድ ካላቸው የሪል እስቴት ኩባንያዎች፣ ባንኮች እና ግንበኞች የተረጋገጡ ዝርዝሮችን ይፈልጉ።'
  },
  Properties: {
    title: 'ንብረቶች እና ሕንፃዎች',
    description:
      'በአዲስ አበባ እና በሌሎች ከተማዎች ፈቃድ ካላቸው የሪል እስቴት ኩባንያዎች፣ ባንኮች እና ግንበኞች የተረጋገጡ ዝርዝሮችን ይፈልጉ።'
  },
  Buildings: {
    title: 'ሕንፃዎች',
    description: 'በኢትዮጵያ የሚገኙ ሕንፃዎችን እና ፕሮጀክቶችን ይመልከቱ።'
  },
  Directory: {
    title: 'የቢዝነስ ማውጫ',
    description: 'የተረጋገጡ ገንቢዎች፣ ባንኮች፣ ኢንሹራንሶች፣ ኮንትራክተሮች፣ አርኪቴክቶች፣ አቅራቢዎች እና የማጠናቀቂያ ባለሙያዎች ማውጫ። ምርቶችን፣ አገልግሎቶችን እና ጨረታዎችን በገበያው ውስጥ ያግኙ።'
  },
  DirectoryCategory: {
    title: 'የቢዝነስ ማውጫ',
    description: 'በምድብ የጸደቁ ኩባንያዎች ማውጫ።'
  },
  MarketplaceBanks: {
    title: 'የባንኮች ማውጫ',
    description: 'ለንብረት እና ለግንባታ ፕሮጀክቶች የባንኮች እና የፋይናንስ አጋሮች ማውጫ።'
  },
  MarketplaceInsurance: {
    title: 'የኢንሹራንስ ኩባንያዎች ማውጫ',
    description: 'ለንብረት እና ለግንባታ የኢንሹራንስ አገልግሎት ሰጪዎች ማውጫ።'
  },
  MarketplaceContractors: {
    title: 'የኮንትራክተሮች ማውጫ',
    description: 'በኢትዮጵያ የግንባታ ኮንትራክተሮች እና ተቋራጮች ማውጫ።'
  },
  MarketplaceConsultantsArchitects: {
    title: 'የአርኪቴክቶች እና ኮንሳልታንቶች ማውጫ',
    description: 'በኢትዮጵያ የአርኪቴክቶች፣ መሐንዲሶች እና ኮንሳልታንቶች ማውጫ።'
  },
  MarketplaceSuppliers: {
    title: 'የግንባታ ቁሳቁስ አቅራቢዎች ማውጫ',
    description: 'በአዲስ አበባ እና በኢትዮጵያ የግንባታ ቁሳቁስ አቅራቢዎች ማውጫ።'
  },
  MarketplaceFinishingWork: {
    title: 'የማጠናቀቂያ ሥራ ተቋራጮች ማውጫ',
    description: 'በኢትዮጵያ የማጠናቀቂያ ሥራ ተቋራጮች እና የውስጥ ማስዋቢያ ባለሙያዎች ማውጫ።'
  }
}
