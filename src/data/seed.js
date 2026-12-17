// Pure data used to seed the database (also the offline fallback). No browser APIs in this file.
export const defaultSettings = {
  storeName: 'Pintersty', tagline: 'Every gift tells a story', email: 'hello@pintersty.com', phone: '', address: '', whatsapp: '', instagram: '', pinterest: '', youtube: '',
  freeShip: 999, shipFee: 60, codEnabled: true, announcementOn: true,
  promoText: '✨ FREE SHIPPING ON ORDERS OVER ₹999 • COD AVAILABLE • SAME-DAY DISPATCH 🌸', defaultTheme: 'berry', maintenance: false,
}

export const defaultCategories = [
  { slug: 'drinkware-kitchen', name: 'Drinkware & Kitchen', emoji: '🥤', color: '#d6ecff', subs: ['Mugs', 'Tumblers', 'Water Bottles', 'Lunch Boxes', 'Kitchen Cuties'] },
  { slug: 'charms-keychains', name: 'Charms & Keychains', emoji: '🔑', color: '#ffd6e8', subs: ['Keychains', 'Bag Charms', 'Phone Charms'] },
  { slug: 'soft-toys-plushies', name: 'Soft Toys & Plushies', emoji: '🧸', color: '#e4dcff', subs: ['Plushies', 'Cushions', 'Hot Water Bags'] },
  { slug: 'cute-stationery', name: 'Cute Stationery', emoji: '✏️', color: '#ffd9e6', subs: ['Diaries & Journals', 'Stickers', 'Pens', 'Pencils', 'Erasers', 'Highlighters', 'Sticky Notes', 'Pencil Cases'] },
  { slug: 'flowers-pots', name: 'Flowers & Pots', emoji: '🌷', color: '#d9f3e4', subs: ['Artificial Flowers', 'Mini Pots', 'Bouquets'] },
  { slug: 'gifts-surprises', name: 'Gifts & Surprises', emoji: '🎁', color: '#ffe9c7', subs: ['Blind Boxes', 'Gift Sets', 'Piggy Banks'] },
  { slug: 'home-room-decor', name: 'Home & Room Decor', emoji: '🕯️', color: '#fff3bf', subs: ['Lamps', 'Candles', 'Organizers', 'Blankets', 'Jewelry Boxes'] },
  { slug: 'toys-fun', name: 'Toys & Fun', emoji: '🎲', color: '#ffd0d6', subs: ['Squishy', 'Slime', 'Board Games'] },
  { slug: 'beauty-fashion', name: 'Beauty & Fashion', emoji: '💄', color: '#fde2e8', subs: ['Lip Care', 'Face Tools', 'Scrunchies', 'Mirrors', 'Bags & Wallets'] },
  { slug: 'tech-accessories', name: 'Tech Accessories', emoji: '🎧', color: '#d8e8ff', subs: ['Phone Stands', 'Earbud Cases', 'Mini Fans', 'Cable Cuties'] },
]

// [name, category, price, mrp, emoji, flags (n=new p=popular g=gift s=soldout)]
const raw = [
  ['Strawberry Milk Gel Pen Set', 'cute-stationery', 99, 149, '🍓', 'np'],
  ['Micky Ice Cream Pen', 'cute-stationery', 49, 99, '🍦', 'p'],
  ['Cloud Sticky Notes', 'cute-stationery', 79, 99, '☁️', 'n'],
  ['Bunny Spiral Diary', 'cute-stationery', 249, 329, '🐰', 'pg'],
  ['Pastel Highlighter Trio', 'cute-stationery', 129, 179, '🖍️', 'n'],
  ['Cat Paw Eraser Pack', 'cute-stationery', 59, 79, '🐾', 'p'],
  ['Sushi Pencil Case', 'cute-stationery', 199, 299, '🍣', 'pg'],
  ['Sticker Book – Sweet Treats', 'cute-stationery', 149, 199, '🧁', 'n'],
  ['Chocolate Bar Desk Organizer', 'home-room-decor', 299, 379, '🍫', 'n'],
  ['Mushroom Night Lamp', 'home-room-decor', 599, 799, '🍄', 'pg'],
  ['Cat Pen Holder', 'home-room-decor', 179, 249, '🐱', 'p'],
  ['Pudding Phone Stand', 'tech-accessories', 149, 199, '🍮', 'n'],
  ['Piggy Coin Bank', 'gifts-surprises', 349, 449, '🐷', 'g'],
  ['Mini Desk Fan – Duck', 'tech-accessories', 399, 549, '🦆', 'np'],
  ['Panda Backpack', 'beauty-fashion', 899, 1199, '🐼', 'pg'],
  ['Cherry Tote Bag', 'beauty-fashion', 349, 499, '🍒', 'n'],
  ['Cloud Sling Bag', 'beauty-fashion', 549, 749, '🌥️', 'p'],
  ['Bear Card Holder Wallet', 'beauty-fashion', 249, 349, '🐻', 'n'],
  ['Frog Coffee Mug', 'drinkware-kitchen', 299, 399, '🐸', 'pg'],
  ['Bento Lunch Box – Rabbit', 'drinkware-kitchen', 449, 599, '🍱', 'p'],
  ['Strawberry Plushie', 'soft-toys-plushies', 349, 500, '🍓', 's'],
  ['Mystery Blind Box – Garden Pals', 'gifts-surprises', 399, 499, '🎁', 'npg'],
  ['Squishy Mochi Cat', 'toys-fun', 129, 199, '🍡', 'p'],
  ['Slime Jar – Cotton Candy', 'toys-fun', 99, 149, '🍭', 'n'],
  ['Cozy Cafe Board Game', 'toys-fun', 699, 899, '🎲', 'g'],
  ['Comb + Mirror Set', 'beauty-fashion', 99, 299, '🪞', 'p'],
  ['Peach Lip Balm Duo', 'beauty-fashion', 149, 199, '🍑', 'n'],
  ['Satin Scrunchie Trio', 'beauty-fashion', 129, 179, '🎀', 'p'],
  ['Face Roller – Rose Quartz', 'beauty-fashion', 499, 699, '🌹', 'g'],
  ['Heart Keychain', 'charms-keychains', 79, 129, '💗', 'p'],
  ['Bow Bag Charm', 'charms-keychains', 149, 219, '🎀', 'n'],
  ['Pearl Phone Charm', 'charms-keychains', 199, 279, '🦪', 'n'],
  ['Trinket Jewelry Box', 'home-room-decor', 399, 549, '💍', 'pg'],
  ['Vanilla Soy Candle', 'home-room-decor', 449, 599, '🕯️', 'g'],
  ['Teddy Hot Water Bag', 'soft-toys-plushies', 599, 799, '🧸', 'pg'],
  ['Folding Hand Fan – Sakura', 'gifts-surprises', 149, 199, '🌸', 'n'],
  ['Fluffy Throw Blanket', 'home-room-decor', 999, 1399, '🛋️', 'g'],
  ['Daisy Flower Pot', 'flowers-pots', 249, 349, '🌼', 'np'],
  ['Tulip Mini Bouquet', 'flowers-pots', 199, 279, '🌷', 'p'],
  ['Cactus Desk Pot', 'flowers-pots', 179, 249, '🌵', 'n'],
  ['Sunflower Pen Pot', 'flowers-pots', 229, 299, '🌻', 'g'],
  ['Cat Paw Tumbler', 'drinkware-kitchen', 399, 549, '🥤', 'np'],
  ['Bubble Tea Water Bottle', 'drinkware-kitchen', 349, 479, '🧋', 'p'],
  ['Bunny Plush Cushion', 'soft-toys-plushies', 449, 599, '🐰', 'pg'],
  ['Cuddly Bear Plushie', 'soft-toys-plushies', 399, 549, '🐻', 'n'],
  ['Cat Earbud Case', 'tech-accessories', 199, 299, '🎧', 'n'],
  ['Cute Cable Protector Set', 'tech-accessories', 99, 149, '🔌', 'p'],
]

const bgs = ['#ffd6e8', '#d9f3e4', '#ffe9c7', '#e4dcff', '#d6ecff', '#fff3bf', '#ffd0d6']
export const defaultProducts = raw.map(([name, category, price, mrp, emoji, f], i) => ({
  id: i + 1,
  handle: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name, category, price, mrp, emoji,
  bg: bgs[i % bgs.length],
  isNew: f.includes('n'), popular: f.includes('p'), gift: f.includes('g'), status: 'active', stock: f.includes('s') ? 0 : 20 + ((i * 13) % 60),
  rating: (4 + ((i * 7) % 10) / 10).toFixed(1),
  reviews: 12 + ((i * 37) % 180),
  description: `${name} — a little piece of joy for your desk, bag or gift stash. Cute, durable and made to be shared.`,
}))


const day = (n) => new Date(Date.now() - n * 864e5).toISOString()
export const seedReviews = [
  { id: 1, productId: 1, name: 'Aarya S.', rating: 5, text: 'The pens are SO cute and arrived beautifully packed!', date: day(2), status: 'approved' },
  { id: 2, productId: 4, name: 'Meera K.', rating: 5, text: 'Bought this diary for my sister, she loved it.', date: day(4), status: 'approved' },
  { id: 3, productId: 10, name: 'Nisha P.', rating: 4, text: 'Lovely glow, wish the cable was a bit longer.', date: day(5), status: 'approved' },
  { id: 4, productId: 2, name: 'Riya D.', rating: 5, text: 'Super cute and smooth to write with.', date: day(1), status: 'pending' },
  { id: 5, productId: 7, name: 'Kavya M.', rating: 3, text: 'Good size but the zip felt a little stiff.', date: day(3), status: 'pending' },
  { id: 6, productId: 15, name: 'Anu T.', rating: 5, text: 'Panda backpack is adorable and roomy!', date: day(6), status: 'approved' },
  { id: 7, productId: 5, name: 'Sana F.', rating: 1, text: 'Not what I expected. Colours were dull.', date: day(8), status: 'rejected' },
  { id: 8, productId: 22, name: 'Divya R.', rating: 5, text: 'The blind box was such a fun surprise.', date: day(0), status: 'pending' },
]
