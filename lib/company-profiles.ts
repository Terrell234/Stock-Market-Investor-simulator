export type CompanyProfile = {
  industry: string;
  position: string;
  catalysts: string;
};

export const companyProfiles: Record<string, CompanyProfile> = {
  NVDA: { industry: "Chips & computing", position: "Makes graphics and computing chips used in gaming and in the powerful servers that run many AI services.", catalysts: "Spending on AI data centers, competition, and limits on chip exports" },
  MSFT: { industry: "Software & cloud services", position: "Makes Windows and Microsoft 365 software and rents cloud computing through Azure to businesses and developers.", catalysts: "Cloud customer growth, software subscriptions, and the cost of AI investment" },
  AMZN: { industry: "Online shopping & cloud services", position: "Runs an online store and delivery network, rents computing through AWS, and sells advertising.", catalysts: "Online sales and delivery costs, AWS growth, and advertising revenue" },
  GOOGL: { industry: "Internet services & advertising", position: "Owns Google Search, YouTube, Android, and Google Cloud; advertising is a major part of its business.", catalysts: "Search and YouTube advertising, cloud growth, and competition or regulation" },
  AAPL: { industry: "Consumer devices & services", position: "Sells iPhones, Macs, and other devices, alongside paid services such as app distribution and subscriptions.", catalysts: "Device upgrades, services revenue, and demand in major markets" },
  LLY: { industry: "Medicines & healthcare", position: "Develops and sells prescription medicines, including treatments for diabetes and weight management.", catalysts: "Medicine demand, manufacturing capacity, and results from new drug studies" },
  JPM: { industry: "Banking & financial services", position: "Provides checking and credit cards, loans, business banking, investment banking, and wealth services.", catalysts: "Interest rates, customer loan repayments, and activity in financial markets" },
  AMD: { industry: "Chips & computing", position: "Designs processors and graphics chips for personal computers, game consoles, and data centers.", catalysts: "PC and server demand, competition for chip sales, and AI chip adoption" },
  TSM: { industry: "Chip manufacturing", position: "Manufactures chips for other companies, including chips used in phones, computers, and data centers.", catalysts: "Customer chip orders, factory investment, and supply-chain or geopolitical risks" },
  ASML: { industry: "Chipmaking equipment", position: "Builds specialized machines that chipmakers use to print tiny patterns onto advanced computer chips.", catalysts: "Chipmaker factory spending, equipment orders, and export restrictions" },
  AVGO: { industry: "Chips & business software", position: "Sells chips for networking and communications and software used to manage large company systems.", catalysts: "Networking and AI chip orders, software customer renewals, and debt levels" },
  CEG: { industry: "Electricity generation", position: "Operates power plants, including nuclear stations, and sells electricity to utilities and other customers.", catalysts: "Electricity prices, plant reliability, and long-term power contracts" },
  ETN: { industry: "Electrical equipment", position: "Makes equipment that helps buildings, factories, and data centers distribute and manage electricity.", catalysts: "Orders for electrical equipment, data-center construction, and material costs" },
  NEE: { industry: "Electric utilities & renewable energy", position: "Runs a regulated electric utility and develops wind and solar power projects.", catalysts: "Utility demand, renewable project costs, and borrowing rates" },
  CRWD: { industry: "Cybersecurity software", position: "Sells software that helps organizations detect and respond to threats on computers and cloud systems.", catalysts: "New and renewing customers, security incidents, and company technology spending" },
  PANW: { industry: "Cybersecurity software", position: "Sells tools that help companies protect their computer networks, cloud services, and security operations.", catalysts: "Customer renewals, security budgets, and competition from other providers" },
  ZS: { industry: "Cloud cybersecurity", position: "Helps organizations connect people to apps and the internet while checking access for security risks.", catalysts: "New customer growth, customer renewals, and company security spending" },
  META: { industry: "Social media & advertising", position: "Owns Facebook, Instagram, and WhatsApp; it earns much of its revenue from advertising.", catalysts: "Advertising demand, spending on new technology, and privacy or competition rules" },
  TSLA: { industry: "Electric vehicles & energy", position: "Sells electric vehicles and also makes battery storage and energy products.", catalysts: "Vehicle sales and prices, profit per vehicle, and competition" },
  NFLX: { industry: "Streaming entertainment", position: "Sells subscriptions to films, series, and other entertainment, with advertising in some plans.", catalysts: "Subscriber growth, subscription prices, and the cost and popularity of new content" },
  ORCL: { industry: "Business software & cloud services", position: "Provides databases and business software and rents cloud computing services to organizations.", catalysts: "Cloud customer growth, large contract delivery, and spending on data centers" },
  COST: { industry: "Warehouse retail", position: "Runs membership-based warehouses that sell groceries, household goods, and other products in bulk.", catalysts: "Membership renewals, customer spending, and the low prices that support its model" },
  WMT: { industry: "Retail & grocery", position: "Operates large stores and online shopping for groceries and everyday household products.", catalysts: "Store and online sales, delivery costs, and profit margins" },
  XOM: { industry: "Oil, gas & energy", position: "Produces oil and natural gas and sells fuels, chemicals, and other energy products.", catalysts: "Oil and gas prices, production costs, and energy regulations" },
  UNH: { industry: "Health insurance & services", position: "Provides health insurance and healthcare services, including pharmacy and care-management businesses.", catalysts: "Medical care costs, insurance rules, and changes to government health programs" },
  PFE: { industry: "Medicines & vaccines", position: "Develops and sells prescription medicines and vaccines for a range of health conditions.", catalysts: "Medicine sales, patent expirations, and results from drug research" },
  V: { industry: "Payments network", position: "Runs a network that helps banks, shops, and customers process electronic payments; it generally does not lend the money.", catalysts: "Spending on cards, payment volume across borders, and competition or regulation" },
  MA: { industry: "Payments network", position: "Runs a global network that helps businesses and banks process card and digital payments.", catalysts: "Payment volumes, cross-border travel spending, and competition or regulation" },
  CAT: { industry: "Construction & mining equipment", position: "Makes heavy machinery and engines used in construction, mining, and other industries.", catalysts: "Equipment orders, construction and mining activity, and parts and service demand" },
  KO: { industry: "Beverages", position: "Sells well-known drinks through a global network of bottling, distribution, and retail partners.", catalysts: "Drink sales, ingredient and packaging costs, and customers' ability to accept price changes" },
};

export function getCompanyProfile(symbol: string): CompanyProfile | null {
  return companyProfiles[symbol] ?? null;
}
