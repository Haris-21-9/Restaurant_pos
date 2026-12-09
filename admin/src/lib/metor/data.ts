export const foods = [
  {
    name: "Italian Burata Pizza",
    price: 12,
    image: "/images/burrata_pizza.jpg",
    category: "Pizza",
    orders: 22,
  },
  {
    name: "Veg Indian Thali",
    price: 14,
    image: "/images/indian_thali.jpg",
    category: "Indian",
    orders: 13,
  },
  {
    name: "Chocolate Lava Cake",
    price: 10,
    image: "/images/lava_cake.jpg",
    category: "Dessert",
    orders: 10,
  },
  {
    name: "Pasta & Spaghetti",
    price: 16,
    image: "/images/pasta.jpg",
    category: "Pasta",
    orders: 18,
  },
  {
    name: "Chinese Platter",
    price: 18,
    image: "/images/burrata_pizza.jpg",
    category: "Chinese",
    orders: 15,
  },
  {
    name: "Tacos & Burritos",
    price: 13,
    image: "/images/indian_thali.jpg",
    category: "Mexican",
    orders: 24,
  },
] as const;
export const outlets = [
  {
    name: "Toronto - Canada",
    rating: "4.2",
    address: "88 Bloor St W, Toronto, ON M5S 1M5",
    phone: "+1 416-555-1122",
  },
  {
    name: "Berlin - Germany",
    rating: "4.6",
    address: "Kurfürstendamm 21, 10719 Berlin",
    phone: "+49 30 5555 3333",
  },
  {
    name: "Dubai - UAE",
    rating: "4.9",
    address: "Sheikh Zayed Rd, Dubai Marina",
    phone: "+971 4 555 7890",
  },
  {
    name: "Mumbai - India",
    rating: "4.5",
    address: "90 Linking Rd, Bandra West, Mumbai",
    phone: "+91 22 5555 1212",
  },
  {
    name: "Tokyo - Japan",
    rating: "4.7",
    address: "1 Chome-1-2 Oshiage, Sumida City, Tokyo",
    phone: "+81 3-5555-6789",
  },
  {
    name: "Paris - France",
    rating: "4.4",
    address: "99 Champs-Élysées, 75008 Paris",
    phone: "+33 1 55 55 5555",
  },
] as const;
export const payments = [
  ["2025-08-06", "Stripe", "Success", "210.00"],
  ["2025-08-05", "UPI", "Pending", "135.50"],
  ["2025-08-04", "PayPal", "Failed", "320.75"],
  ["2025-08-03", "Debit Card", "Success", "89.99"],
  ["2025-08-02", "Bank Transfer", "Success", "150.45"],
  ["2025-08-01", "Credit Card", "Failed", "400.20"],
  ["2025-07-31", "Cash", "Pending", "95.00"],
];
export const revenue = [10, 8, 12, 8.5, 17, 9, 13, 18, 13, 14].map((income, i) => ({
  month: ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i],
  income,
  expense: [6, 4.5, 8, 4.5, 8, 3.5, 7, 10, 6, 8][i],
}));
export const orderData = [37, 43, 40, 51, 45, 23, 54].map((orders, i) => ({
  day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i],
  orders,
}));
export function pageHead(title: string) {
  const name = title === "Dashboard" ? "Admin dashboard" : `${title} — Admin dashboard`;
  const description = `${title} in the restaurant administration dashboard.`;
  return {
    meta: [
      { title: name },
      { name: "description", content: description },
      { property: "og:title", content: name },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
