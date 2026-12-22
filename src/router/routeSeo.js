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

/** The same, for a page of the Amharic site that has no title of its own yet. */
export const amDefaultSeo = {
  title: 'ኢትዮ ቢልድ ኮኔክት - የኢትዮጵያ የሪል እስቴት እና የግንባታ ገበያ',
  description:
    'የግንባታ ዕቃዎችን ይግዙ፣ ተቋራጮችንና አርክቴክቶችን ይቅጠሩ፣ ጨረታዎችን ይከታተሉ እና ንብረት ያግኙ፤ ሁሉም በአንድ የኢትዮጵያ ገበያ፣ ከተረጋገጡ ድርጅቶች ማውጫ ጋር።'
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
      "Ethiopia's real estate and construction expo: {{expo_dates}} at the Addis Convention Center, Addis Ababa. See exhibitors, sponsors and property listings."
  },
  EthiopiaRealEstateMarket: {
    title: 'Ethiopia Real Estate Market Overview - Prices, Demand and Outlook',
    description:
      'How the Ethiopian real estate market works: Addis Ababa demand, pricing, financing, construction costs, and who builds and sells. Updated for 2026.'
  },
  MarketHub: {
    title: 'Ethiopia Real Estate and Construction Marketplace - Ethio Build Connect',
    description:
      'Properties and buildings, construction materials, professional services and open tenders from verified Ethiopian developers, suppliers, contractors and architects.'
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
    title: 'Properties and Buildings for Sale in Ethiopia - Ethio Build Connect',
    description:
      'Apartments, houses, shops and buildings from verified developers in Addis Ababa and across Ethiopia. Prices, floor plans and 360° tours.'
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
  Register: {
    title: 'Create Account - Ethio Build Connect',
    description: 'Register for Ethio Build Connect to list properties and access the marketplace.'
  },
  ReservePackage: {
    title: 'Reserve a Sponsorship Package - Ethio Build Connect Expo 2027',
    description:
      'Reserve an Exclusive, Platinum, Gold, Silver or Special Participant package for the Ethio Build Connect Expo 2027 and receive the agreement and payment details by email.'
  },
  RegisterVisitor: {
    title: 'Register to Visit - Ethio Build Connect Expo 2027',
    description:
      'Free visitor registration for the Ethio Build Connect Expo, {{expo_dates}} at the Addis International Convention Center. Get your QR entry badge by email.'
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
 * The market guide and the three legal documents are in Amharic too (2026-12), so they are here.
 * The property, building and organization detail pages carry `index: false`: the title a visitor
 * sees is Amharic, but the page is not offered to search engines as an Amharic page, because its
 * content is what the listing company typed. Sign-in pages are `noindex` on their routes already.
 */
export const amSeoByRouteName = {
  RegisterVisitor: {
    title: 'ለመጎብኘት ይመዝገቡ - ኢትዮ ቢልድ ኮኔክት ኤክስፖ 2027',
    description:
      'ለኢትዮ ቢልድ ኮኔክት ኤክስፖ ({{expo_ethiopian_dates_am}}፣ አዲስ ዓለም አቀፍ ኮንቬንሽን ሴንተር) ነፃ የጎብኚ ምዝገባ። የQR መግቢያ ባጅዎን በኢሜይል ያግኙ።'
  },
  Home: {
    title: 'የኢትዮጵያ የሪል እስቴት ኤክስፖ እና የግንባታ ኤግዚቢሽን 2027',
    description:
      '{{expo_dates_am}}፣ በአዲስ ኮንቬንሽን ማእከል፣ አዲስ አበባ። የንብረት ኩባንያዎች፣ ተቋራጮች፣ አቅራቢዎች እና ኮንሳልታንቶች ፕሮጀክቶቻቸውን ለገዢዎች፣ ባለሃብቶች እና አጋሮች የሚያሳዩበት መድረክ።'
  },
  MarketHub: {
    title: 'የሪል እስቴት እና የግንባታ ገበያ',
    description:
      'ከተረጋገጡ የኢትዮጵያ አልሚዎች፣ አቅራቢዎች፣ ኮንትራክተሮች እና አርኪቴክቶች ንብረቶችን፣ የግንባታ ቁሳቁሶችን፣ አገልግሎቶችን እና ክፍት ጨረታዎችን ያግኙ።'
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
  },
  MarketProducts: {
    title: 'በኢትዮጵያ የግንባታ ቁሳቁሶች እና ምርቶች - ኢትዮ ቢልድ ኮኔክት',
    description: 'በአዲስ አበባ እና በመላ ኢትዮጵያ ካሉ የተረጋገጡ አቅራቢዎች ሲሚንቶ፣ ብረት፣ ሴራሚክ፣ ቀለም፣ የቧንቧ እና የኤሌክትሪክ ምርቶችን ያወዳድሩ። ዋጋዎች፣ ዝርዝር መግለጫዎች እና የማድረሻ አካባቢዎች።'
  },
  MarketServices: {
    title: 'በኢትዮጵያ የግንባታ እና የዲዛይን አገልግሎቶች - ኢትዮ ቢልድ ኮኔክት',
    description: 'በኢትዮጵያ ኮንትራክተሮችን፣ አርኪቴክቶችን፣ መሐንዲሶችን፣ የሥራ መጠን ገማቾችን እና የማጠናቀቂያ ባለሙያዎችን ያግኙ። የዋጋ ጥያቄ ይላኩ፣ አገልግሎት ሰጪዎችንም ያወዳድሩ።'
  },
  TenderBoard: {
    title: 'በኢትዮጵያ የግንባታ ጨረታዎች - ኢትዮ ቢልድ ኮኔክት',
    description: 'ከኢትዮጵያ የሪል እስቴት አልሚዎች ለስትራክቸር፣ ለማጠናቀቂያ፣ ለኤሌክትሮ-ሜካኒካል እና ለዲዛይን ሥራዎች የወጡ ክፍት ጨረታዎች። የተረጋገጡ ኮንትራክተሮች እና አርኪቴክቶች በራስ-ሰር ይጋበዛሉ፣ በመስመር ላይም ይጫረታሉ።'
  },
  EthiopiaRealEstateMarket: {
    title: 'የኢትዮጵያ ሪል እስቴት ገበያ አጠቃላይ እይታ - ዋጋ፣ ፍላጎት እና አዝማሚያ',
    description: 'የኢትዮጵያ ሪል እስቴት ገበያ እንዴት እንደሚሠራ፦ የአዲስ አበባ ፍላጎት፣ ዋጋ፣ ፋይናንስ፣ የግንባታ ወጪዎች፣ እና ማን እንደሚገነባና እንደሚሸጥ።'
  },
  ReservePackage: {
    title: 'የስፖንሰርሺፕ ጥቅል ያስይዙ - ኢትዮ ቢልድ ኮኔክት ኤክስፖ 2027',
    description: 'ለኢትዮ ቢልድ ኮኔክት ኤክስፖ 2027 የስፖንሰርሺፕ ወይም የልዩ ተሳታፊ ጥቅል ያስይዙ፤ ስምምነቱን እና የክፍያ ዝርዝሮችን በኢሜይል ይቀበሉ።'
  },
  PrivacyPolicy: {
    title: 'የግላዊነት ፖሊሲ - ኢትዮ ቢልድ ኮኔክት',
    description: 'ኢትዮ ቢልድ ኮኔክት በድረ-ገጹ እና በሞባይል መተግበሪያዎቹ መረጃዎን እንዴት እንደሚሰበስብ፣ እንደሚጠቀም እና እንደሚጠብቅ።'
  },
  TermsOfUse: {
    title: 'የአጠቃቀም ውሎች - ኢትዮ ቢልድ ኮኔክት',
    description: 'የኢትዮ ቢልድ ኮኔክት ገበያን፣ ዝርዝሮችን እና ተያያዥ አገልግሎቶችን ለመጠቀም የሚያገለግሉ ውሎች እና ሁኔታዎች።'
  },
  CookiePolicy: {
    title: 'የኩኪ ፖሊሲ - ኢትዮ ቢልድ ኮኔክት',
    description: 'ኢትዮ ቢልድ ኮኔክት በአሳሽዎ ውስጥ ምን እንደሚያስቀምጥ፣ የትኞቹ ሦስተኛ ወገኖች ኩኪ እንደሚያስቀምጡ፣ እና ማንኛውንም እንዴት ማጥፋት እንደሚቻል።'
  },
  LegalHub: {
    title: 'ሕጋዊ - ኢትዮ ቢልድ ኮኔክት',
    description: 'የኢትዮ ቢልድ ኮኔክት የግላዊነት ፖሊሲ እና የአጠቃቀም ውሎች።'
  },
  Login: {
    title: 'ግባ - ኢትዮ ቢልድ ኮኔክት',
    description: 'ወደ ኢትዮ ቢልድ ኮኔክት መለያዎ ይግቡ።'
  },
  Register: {
    title: 'መለያ ይፍጠሩ - ኢትዮ ቢልድ ኮኔክት',
    description: 'ንብረቶችን ለመዘርዘር እና ገበያውን ለመጠቀም በኢትዮ ቢልድ ኮኔክት ይመዝገቡ።'
  },
  ForgotPassword: {
    title: 'የይለፍ ቃል ረሱ - ኢትዮ ቢልድ ኮኔክት',
    description: 'የኢትዮ ቢልድ ኮኔክት መለያዎን የይለፍ ቃል ዳግም ያስጀምሩ።'
  },
  ResetPassword: {
    title: 'የይለፍ ቃል ዳግም ማስጀመር - ኢትዮ ቢልድ ኮኔክት',
    description: 'ለኢትዮ ቢልድ ኮኔክት መለያዎ አዲስ የይለፍ ቃል ያስገቡ።'
  },
  ThankYou: {
    title: 'እናመሰግናለን - ኢትዮ ቢልድ ኮኔክት',
    description: 'የኤክስፖ ምዝገባዎ በኢትዮ ቢልድ ኮኔክት ደርሷል።',
    index: false
  },
  NotFound: {
    title: 'ገጹ አልተገኘም - ኢትዮ ቢልድ ኮኔክት',
    description: 'ይህ ገጽ ሊገኝ አልቻለም። የኢትዮጵያ ንብረት ዝርዝሮችን፣ የግንባታ ገበያውን እና የኢትዮ ቢልድ ኮኔክት ኤክስፖን ይመልከቱ።',
    index: false
  },
  PropertyDetails: {
    title: 'የንብረት ዝርዝር - ኢትዮ ቢልድ ኮኔክት',
    description: 'በኢትዮ ቢልድ ኮኔክት ላይ የንብረቱን ሙሉ መረጃ፣ ምስሎች እና አካባቢ ይመልከቱ።',
    index: false
  },
  BuildingDetails: {
    title: 'የሕንፃ ዝርዝር - ኢትዮ ቢልድ ኮኔክት',
    description: 'በኢትዮ ቢልድ ኮኔክት ላይ የሕንፃውን መረጃ፣ ቤቶች፣ አካባቢ እና የፋይናንስ አማራጮች ይመልከቱ።',
    index: false
  },
  OrganizationDetail: {
    title: 'የድርጅት መገለጫ - ኢትዮ ቢልድ ኮኔክት',
    description: 'በኢትዮ ቢልድ ኮኔክት ላይ የኩባንያውን ዝርዝር፣ የመገናኛ መረጃ እና ዝርዝሮች ይመልከቱ።',
    index: false
  }
}
