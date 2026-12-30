import Banner from '../models/Banner.js';
import Cart from '../models/Cart.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import StoreSettings from '../models/StoreSettings.js';
import User from '../models/User.js';
import Wishlist from '../models/Wishlist.js';
import { computeAdminEnvFingerprint } from '../services/adminSyncService.js';

const CATEGORIES = [
  {
    name: 'Home & Ceramics',
    slug: 'home-ceramics',
    description: 'Wheel-thrown stoneware, hand-glazed serveware, and tactile vessels for daily rituals.',
    image: {
      url: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=80',
    },
    isActive: true,
    sortOrder: 1,
  },
  {
    name: 'Organic Apparel',
    slug: 'organic-apparel',
    description: 'Breathable linen and organic cotton essentials tailored in relaxed architectural cuts.',
    image: {
      url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80',
    },
    isActive: true,
    sortOrder: 2,
  },
  {
    name: 'Leather & Bags',
    slug: 'leather-bags',
    description: 'Vegetable-tanned leather totes, canvas weekender bags, and modular everyday carry.',
    image: {
      url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
    },
    isActive: true,
    sortOrder: 3,
  },
  {
    name: 'Desk & Studio',
    slug: 'desk-studio',
    description: 'Solid walnut organizers, brass stationery, and calming desk objects built to age well.',
    image: {
      url: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=900&q=80',
    },
    isActive: true,
    sortOrder: 4,
  },
  {
    name: 'Botanical & Scent',
    slug: 'botanical-scent',
    description: 'Small-batch soy wax candles, essential oil diffusers, and calming apothecary blends.',
    image: {
      url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80',
    },
    isActive: true,
    sortOrder: 5,
  },
];

const PRODUCT_DEFINITIONS = [
  // Home & Ceramics (5)
  {
    name: 'Haku Matte Stoneware Mug Set',
    slug: 'haku-matte-stoneware-mug-set',
    sku: 'KNS-CER-001',
    categorySlug: 'home-ceramics',
    shortDescription: 'Pair of hand-finished speckled stoneware mugs with raw clay base.',
    description:
      'Wheel-thrown in small batches from mineral-rich clay and finished with a satin alabaster glaze. Designed to retain warmth longer for slow morning pour-overs and matcha.',
    price: 1890,
    discountPrice: 1490,
    stock: 28,
    images: [
      { url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80', alt: 'Stoneware mug pair' },
      { url: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=900&q=80', alt: 'Ceramic mug detail' },
    ],
    variants: {
      sizes: ['240 ml', '320 ml'],
      colors: [
        { name: 'Oat Speckle', hex: '#EAE3D5' },
        { name: 'Charcoal Ash', hex: '#383633' },
      ],
    },
    highlights: ['Lead-free food-safe glaze', 'Dishwasher & microwave safe', 'Set of 2 mugs'],
    tags: ['ceramic', 'mug', 'kitchen', 'stoneware'],
    isFeatured: true,
    soldCount: 84,
  },
  {
    name: 'Sora Fluted Ceramic Carafe',
    slug: 'sora-fluted-ceramic-carafe',
    sku: 'KNS-CER-002',
    categorySlug: 'home-ceramics',
    shortDescription: 'Sculptural pouring pitcher for cold brew, wine, or bedside water.',
    description:
      'Crafted with subtle vertical fluting for an effortless grip. Looks equally at home on a minimalist dining table or open kitchen shelving.',
    price: 2490,
    discountPrice: 2150,
    stock: 16,
    images: [
      { url: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80', alt: 'Ceramic carafe' },
      { url: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=80', alt: 'Tableware styling' },
    ],
    variants: {
      sizes: ['900 ml'],
      colors: [
        { name: 'Warm Sand', hex: '#D8CCBA' },
        { name: 'Sage Mist', hex: '#98A89B' },
      ],
    },
    highlights: ['Hand-cast porcelain stoneware', 'Non-drip precision spout', 'Gift boxed'],
    tags: ['carafe', 'pitcher', 'dining'],
    isFeatured: true,
    soldCount: 52,
  },
  {
    name: 'Kura Hand-Woven Waffle Throw',
    slug: 'kura-hand-woven-waffle-throw',
    sku: 'KNS-HOM-003',
    categorySlug: 'home-ceramics',
    shortDescription: '100% combed organic cotton honeycomb throw blanket for sofa or bed.',
    description:
      'Deep dimensional waffle weave softens with every wash. Lightweight enough for year-round layering while delivering comforting texture.',
    price: 3490,
    discountPrice: 2890,
    stock: 22,
    images: [
      { url: 'https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=900&q=80', alt: 'Waffle cotton throw' },
      { url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80', alt: 'Linen bedding texture' },
    ],
    variants: {
      sizes: ['130 × 180 cm', '150 × 220 cm'],
      colors: [
        { name: 'Natural Cream', hex: '#F2EDE4' },
        { name: 'Terracotta Clay', hex: '#B4533C' },
      ],
    },
    highlights: ['GOTS certified organic cotton', 'Stone-washed finish', 'Pre-shrunk'],
    tags: ['blanket', 'throw', 'living room'],
    isFeatured: false,
    soldCount: 61,
  },
  {
    name: 'Nori Ribbed Matcha Bowl & Whisk Set',
    slug: 'nori-ribbed-matcha-bowl-whisk-set',
    sku: 'KNS-CER-004',
    categorySlug: 'home-ceramics',
    shortDescription: 'Traditional wide-basin ceramic chawan paired with a 100-prong bamboo chasen.',
    description:
      'Thoughtfully weighted ceramic matcha bowl with pouring spout and matching bamboo whisk crafted for silky micro-foam every morning.',
    price: 2790,
    discountPrice: null,
    stock: 4, // low stock example for admin dashboard
    images: [
      { url: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=900&q=80', alt: 'Matcha ritual bowl' },
      { url: 'https://images.unsplash.com/photo-1563822249366-3efb23b8e0c9?auto=format&fit=crop&w=900&q=80', alt: 'Matcha preparation' },
    ],
    variants: {
      sizes: ['Standard Set'],
      colors: [{ name: 'Moss Glaze', hex: '#556B57' }],
    },
    highlights: ['Includes ceramic bowl + bamboo whisk', 'Precision pouring spout', 'Gift-ready packaging'],
    tags: ['matcha', 'tea', 'ceramic'],
    isFeatured: false,
    soldCount: 39,
  },
  {
    name: 'Mina Travertine Catchall Tray',
    slug: 'mina-travertine-catchall-tray',
    sku: 'KNS-HOM-005',
    categorySlug: 'home-ceramics',
    shortDescription: 'Honed natural stone tray for keys, jewelry, or bathroom apothecary.',
    description:
      'Carved from solid Turkish travertine with softly beveled edges and protective cork backing so surfaces remain scratch-free.',
    price: 1990,
    discountPrice: 1690,
    stock: 19,
    images: [
      { url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80', alt: 'Stone interior decor' },
    ],
    variants: {
      sizes: ['Oval 24 cm'],
      colors: [{ name: 'Raw Limestone', hex: '#DFD7C8' }],
    },
    highlights: ['Natural mineral veining', 'Protective cork underside', 'Hand-honed matte finish'],
    tags: ['stone', 'tray', 'decor'],
    isFeatured: false,
    soldCount: 31,
  },

  // Organic Apparel (5)
  {
    name: 'Aomori Relaxed Linen Overshirt',
    slug: 'aomori-relaxed-linen-overshirt',
    sku: 'KNS-APP-001',
    categorySlug: 'organic-apparel',
    shortDescription: 'Midweight European flax overshirt with corozo nut buttons.',
    description:
      'Tailored in an easy boxy silhouette that bridges studio days and evening layering. Pre-washed for immediate drape and minimal creasing.',
    price: 3890,
    discountPrice: 3290,
    stock: 34,
    images: [
      { url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80', alt: 'Linen overshirt' },
      { url: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80', alt: 'Folded organic shirts' },
    ],
    variants: {
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Undyed Flax', hex: '#D6CCB9' },
        { name: 'Olive Charcoal', hex: '#444B41' },
      ],
    },
    highlights: ['185 GSM pure linen', 'Twin chest utility pockets', 'Plastic-free corozo buttons'],
    tags: ['linen', 'shirt', 'jacket', 'apparel'],
    isFeatured: true,
    soldCount: 95,
  },
  {
    name: 'Yori Heavyweight Organic Tee',
    slug: 'yori-heavyweight-organic-tee',
    sku: 'KNS-APP-002',
    categorySlug: 'organic-apparel',
    shortDescription: '260 GSM Supima & organic cotton jersey tee with structured rib collar.',
    description:
      'Cut for a slightly dropped shoulder and clean drape that holds its shape wash after wash. Dyed using low-impact botanical pigments.',
    price: 1490,
    discountPrice: 1190,
    stock: 50,
    images: [
      { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', alt: 'Heavyweight cotton tee' },
      { url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80', alt: 'Dark tee variant' },
    ],
    variants: {
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Chalk White', hex: '#F7F5F0' },
        { name: 'Espresso Ink', hex: '#262320' },
        { name: 'Sage Leaf', hex: '#6F806E' },
      ],
    },
    highlights: ['260 GSM combed organic cotton', 'Double-stitched collar', 'Zero-shrinkage pre-wash'],
    tags: ['tshirt', 'cotton', 'essential'],
    isFeatured: false,
    soldCount: 140,
  },
  {
    name: 'Kaze Merino Ribbed Crewneck Knit',
    slug: 'kaze-merino-ribbed-crewneck-knit',
    sku: 'KNS-APP-003',
    categorySlug: 'organic-apparel',
    shortDescription: 'Fine-gauge ethical merino wool sweater with raglan sleeves.',
    description:
      'Thermoregulating, featherlight knitwear spun from extra-fine non-mulesed merino wool. Designed for effortless three-season layering.',
    price: 5490,
    discountPrice: 4690,
    stock: 15,
    images: [
      { url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80', alt: 'Merino wool sweater' },
    ],
    variants: {
      sizes: ['S', 'M', 'L'],
      colors: [
        { name: 'Oatmeal Heather', hex: '#D8CFC2' },
        { name: 'Slate Navy', hex: '#2E3A48' },
      ],
    },
    highlights: ['100% RWS extra-fine merino', 'Seamless saddle shoulder', 'Naturally odor-resistant'],
    tags: ['knitwear', 'sweater', 'merino'],
    isFeatured: true,
    soldCount: 47,
  },
  {
    name: 'Sabi Drawstring Linen Lounge Trousers',
    slug: 'sabi-drawstring-linen-lounge-trousers',
    sku: 'KNS-APP-004',
    categorySlug: 'organic-apparel',
    shortDescription: 'Tapered ankle-length linen trousers with concealed internal drawcord.',
    description:
      'Effortless comfort meets refined tailoring. Deep side-seam pockets and a breathable weave ideal for studio work or warm-weather travel.',
    price: 3290,
    discountPrice: 2790,
    stock: 25,
    images: [
      { url: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80', alt: 'Linen trousers' },
    ],
    variants: {
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Stone Grey', hex: '#9A958E' },
        { name: 'Deep Charcoal', hex: '#2C2A29' },
      ],
    },
    highlights: ['Breathable cotton-linen blend', 'Elasticated back waist', 'Deep french pockets'],
    tags: ['trousers', 'pants', 'linen'],
    isFeatured: false,
    soldCount: 58,
  },
  {
    name: 'Tate Organic Canvas Chore Coat',
    slug: 'tate-organic-canvas-chore-coat',
    sku: 'KNS-APP-005',
    categorySlug: 'organic-apparel',
    shortDescription: 'Structured 11oz cotton duck canvas studio jacket with utility pockets.',
    description:
      'Inspired by classic French workwear with clean modern proportions. Features reinforced bar-tack stitching and an interior notebook pocket.',
    price: 4990,
    discountPrice: null,
    stock: 3, // low stock example
    images: [
      { url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80', alt: 'Workwear chore coat' },
    ],
    variants: {
      sizes: ['M', 'L', 'XL'],
      colors: [
        { name: 'Roasted Umber', hex: '#6F4E37' },
        { name: 'Indigo Slate', hex: '#2E3B4E' },
      ],
    },
    highlights: ['11oz brushed cotton canvas', '4 utility patch pockets', 'Contrast horn buttons'],
    tags: ['coat', 'jacket', 'workwear'],
    isFeatured: false,
    soldCount: 33,
  },

  // Leather & Bags (4)
  {
    name: 'Kova Full-Grain Architect Tote',
    slug: 'kova-full-grain-architect-tote',
    sku: 'KNS-BAG-001',
    categorySlug: 'leather-bags',
    shortDescription: 'Structured vegetable-tanned leather tote with padded 16" laptop sleeve.',
    description:
      'Handcrafted from full-grain vegetable-tanned hide that develops a rich caramel patina over years of daily commute. Fits laptops, chargers, and notebooks upright.',
    price: 7990,
    discountPrice: 6790,
    stock: 14,
    images: [
      { url: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80', alt: 'Leather architect tote' },
      { url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80', alt: 'Leather bag detail' },
    ],
    variants: {
      sizes: ['16" Laptop Fit'],
      colors: [
        { name: 'Cognac Tan', hex: '#9E5B32' },
        { name: 'Obsidian Black', hex: '#1E1D1C' },
      ],
    },
    highlights: ['Full-grain veg-tan leather', 'Solid brass hardware', 'Padded 16" laptop divider'],
    tags: ['tote', 'leather', 'laptop bag'],
    isFeatured: true,
    soldCount: 73,
  },
  {
    name: 'Noma Waxed Canvas Weekender Duffel',
    slug: 'noma-waxed-canvas-weekender-duffel',
    sku: 'KNS-BAG-002',
    categorySlug: 'leather-bags',
    shortDescription: 'Water-resistant 18oz waxed twill travel duffel with bridle leather handles.',
    description:
      'Carry-on compliant weekend bag featuring wide YKK brass zip opening, detachable webbing shoulder strap, and dedicated shoe compartment.',
    price: 6490,
    discountPrice: 5490,
    stock: 11,
    images: [
      { url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80', alt: 'Canvas travel duffel' },
    ],
    variants: {
      sizes: ['40L Carry-On'],
      colors: [
        { name: 'Olive Field', hex: '#4F5844' },
        { name: 'Sandstone', hex: '#B9AC96' },
      ],
    },
    highlights: ['Weather-resistant waxed canvas', 'Cabin luggage compliant', 'Bridle leather trim'],
    tags: ['duffel', 'travel', 'weekender'],
    isFeatured: false,
    soldCount: 44,
  },
  {
    name: 'Silo Minimalist Cardholder Wallet',
    slug: 'silo-minimalist-cardholder-wallet',
    sku: 'KNS-BAG-003',
    categorySlug: 'leather-bags',
    shortDescription: 'Slim saddle-stitched leather pocket organizer for 6 cards and folded bills.',
    description:
      'Cut from a single piece of Italian Vachetta leather and hand-burnished along the edges for zero bulk in your front pocket.',
    price: 1690,
    discountPrice: 1390,
    stock: 42,
    images: [
      { url: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80', alt: 'Leather cardholder wallet' },
    ],
    variants: {
      sizes: ['Slim Pocket'],
      colors: [
        { name: 'Chestnut', hex: '#7A4326' },
        { name: 'Midnight', hex: '#212224' },
      ],
    },
    highlights: ['4–6 card capacity + cash slot', 'Hand-waxed linen thread', 'RFID protective lining'],
    tags: ['wallet', 'cardholder', 'leather'],
    isFeatured: false,
    soldCount: 112,
  },
  {
    name: 'Rove Crossbody Tech Sling',
    slug: 'rove-crossbody-tech-sling',
    sku: 'KNS-BAG-004',
    categorySlug: 'leather-bags',
    shortDescription: 'Compact weatherproof recycled nylon sling with quick-release magnetic buckle.',
    description:
      'Engineered for daily transit with dedicated pockets for phone, passport, AirPods, sunglasses, and a power bank without looking bulky.',
    price: 2990,
    discountPrice: 2490,
    stock: 26,
    images: [
      { url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80', alt: 'Minimal crossbody sling' },
    ],
    variants: {
      sizes: ['3.5L'],
      colors: [
        { name: 'Matte Black', hex: '#1B1B1B' },
        { name: 'Ash Taupe', hex: '#8F887E' },
      ],
    },
    highlights: ['Recycled ripstop shell', 'YKK AquaGuard zippers', 'Magnetic Fidlock clasp'],
    tags: ['sling', 'crossbody', 'everyday carry'],
    isFeatured: false,
    soldCount: 68,
  },

  // Desk & Studio (4)
  {
    name: 'Mori Solid Walnut Desk Shelf',
    slug: 'mori-solid-walnut-desk-shelf',
    sku: 'KNS-DSK-001',
    categorySlug: 'desk-studio',
    shortDescription: 'Ergonomic solid wood monitor riser with concealed aluminum tray underneath.',
    description:
      'Elevates your display to eye level while hiding keyboards, audio interfaces, and notebooks neatly beneath. Hand-rubbed with natural tung oil.',
    price: 4990,
    discountPrice: 4290,
    stock: 13,
    images: [
      { url: 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=900&q=80', alt: 'Walnut desk setup' },
      { url: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=900&q=80', alt: 'Minimal workspace' },
    ],
    variants: {
      sizes: ['80 cm', '110 cm'],
      colors: [
        { name: 'American Walnut', hex: '#5C4033' },
        { name: 'White Oak', hex: '#C7A97F' },
      ],
    },
    highlights: ['FSC certified hardwood', 'Anodized matte legs', 'Supports up to 25 kg'],
    tags: ['desk', 'walnut', 'workspace', 'monitor stand'],
    isFeatured: true,
    soldCount: 77,
  },
  {
    name: 'Kino Merino Wool Felt Desk Mat',
    slug: 'kino-merino-wool-felt-desk-mat',
    sku: 'KNS-DSK-002',
    categorySlug: 'desk-studio',
    shortDescription: 'Soft acoustic 3mm German merino felt desk pad for keyboard and mouse.',
    description:
      'Anchors your desk setup visually, dampens mechanical keyboard acoustics, and keeps wrists warm throughout deep focus sessions.',
    price: 1790,
    discountPrice: 1390,
    stock: 38,
    images: [
      { url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80', alt: 'Minimalist studio desk' },
    ],
    variants: {
      sizes: ['80 × 35 cm', '90 × 40 cm'],
      colors: [
        { name: 'Heather Charcoal', hex: '#4B4A48' },
        { name: 'Stone Oatmeal', hex: '#CCC5B9' },
      ],
    },
    highlights: ['100% pure merino felt', 'Anti-fray laser edge', 'Anti-slip silicone backing'],
    tags: ['desk mat', 'felt', 'keyboard'],
    isFeatured: false,
    soldCount: 105,
  },
  {
    name: 'Taku Machined Brass Fountain Pen',
    slug: 'taku-machined-brass-fountain-pen',
    sku: 'KNS-DSK-003',
    categorySlug: 'desk-studio',
    shortDescription: 'Precision CNC-turned solid brass pen with smooth German fine nib.',
    description:
      'Balanced weight settles naturally in your hand without pressure. Uncoated raw brass evolves a bespoke patina unique to your grip.',
    price: 2890,
    discountPrice: 2490,
    stock: 21,
    images: [
      { url: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=900&q=80', alt: 'Brass pen & notebook' },
    ],
    variants: {
      sizes: ['Fine Nib (0.5mm)', 'Medium Nib (0.7mm)'],
      colors: [{ name: 'Raw Brass', hex: '#B59449' }],
    },
    highlights: ['Solid C36000 brass body', 'Includes converter & 2 ink cartridges', 'Lifetime mechanism'],
    tags: ['pen', 'stationery', 'brass'],
    isFeatured: false,
    soldCount: 49,
  },
  {
    name: 'Hibi Lay-Flat Linen Sketchbook Duo',
    slug: 'hibi-lay-flat-linen-sketchbook-duo',
    sku: 'KNS-DSK-004',
    categorySlug: 'desk-studio',
    shortDescription: 'Set of two thread-sewn A5 notebooks with 120 GSM fountain-pen friendly paper.',
    description:
      'Japanese-sourced cream archival paper with zero bleed-through. Opens completely flat at 180 degrees for effortless sketching and journaling.',
    price: 1190,
    discountPrice: 950,
    stock: 64,
    images: [
      { url: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=80', alt: 'Linen bound notebooks' },
    ],
    variants: {
      sizes: ['A5 Dot Grid', 'A5 Blank'],
      colors: [
        { name: 'Sage & Sand Pair', hex: '#8A9A87' },
        { name: 'Charcoal & Cream Pair', hex: '#3B3936' },
      ],
    },
    highlights: ['120 GSM acid-free paper', '180° Swiss lay-flat binding', '192 numbered pages each'],
    tags: ['notebook', 'journal', 'stationery'],
    isFeatured: false,
    soldCount: 128,
  },

  // Botanical & Scent (4)
  {
    name: 'Hinoki & Cedarwood Soy Candle',
    slug: 'hinoki-cedarwood-soy-candle',
    sku: 'KNS-SCN-001',
    categorySlug: 'botanical-scent',
    shortDescription: 'Hand-poured botanical soy wax candle in reusable amber apothecary glass.',
    description:
      'Notes of Japanese cypress, damp moss, warm atlas cedar, and crushed cardamom. Burns cleanly for up to 50 hours with a braided cotton wick.',
    price: 1390,
    discountPrice: 1090,
    stock: 46,
    images: [
      { url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80', alt: 'Amber apothecary candle' },
      { url: 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=900&q=80', alt: 'Botanical soy candle' },
    ],
    variants: {
      sizes: ['220g (50h burn)'],
      colors: [{ name: 'Amber Glass', hex: '#8A4F25' }],
    },
    highlights: ['100% pure soy & coconut wax', 'Phthalate-free essential oils', '50-hour clean burn'],
    tags: ['candle', 'hinoki', 'home fragrance'],
    isFeatured: true,
    soldCount: 162,
  },
  {
    name: 'Yuzu & Vetiver Reed Diffuser',
    slug: 'yuzu-vetiver-reed-diffuser',
    sku: 'KNS-SCN-002',
    categorySlug: 'botanical-scent',
    shortDescription: 'Bright citrus yuzu anchored by earthy wild vetiver in stoneware vessel.',
    description:
      'Continuous flame-free fragrance for entryways and living rooms. Includes 8 natural rattan diffuser reeds that gently scent spaces up to 4 months.',
    price: 1890,
    discountPrice: 1590,
    stock: 30,
    images: [
      { url: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80', alt: 'Botanical oil diffuser' },
    ],
    variants: {
      sizes: ['180 ml'],
      colors: [{ name: 'Matte Ceramic', hex: '#DFDAD0' }],
    },
    highlights: ['Alcohol-free botanical base', 'Lasts 12–16 weeks', 'Refillable ceramic vessel'],
    tags: ['diffuser', 'yuzu', 'scent'],
    isFeatured: false,
    soldCount: 64,
  },
  {
    name: 'Kiso Ceramic Incense Holder & Cones',
    slug: 'kiso-ceramic-incense-holder-cones',
    sku: 'KNS-SCN-003',
    categorySlug: 'botanical-scent',
    shortDescription: 'Sculptural ash-catching dish paired with 30 sandalwood & frankincense cones.',
    description:
      'Minimalist round ceramic incense base crafted with a brass insert. Includes slow-burning natural wood-powder cones for evening wind-down.',
    price: 1290,
    discountPrice: 990,
    stock: 2, // low stock example
    images: [
      { url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80', alt: 'Ceramic incense ritual' },
    ],
    variants: {
      sizes: ['Dish + 30 Cones'],
      colors: [{ name: 'Speckled Clay', hex: '#C7BFB1' }],
    },
    highlights: ['Pure Mysore sandalwood blend', 'Removable solid brass holder', 'Charcoal-free clean smoke'],
    tags: ['incense', 'sandalwood', 'relaxation'],
    isFeatured: false,
    soldCount: 81,
  },
  {
    name: 'Botanical Hand & Body Wash Duo',
    slug: 'botanical-hand-body-wash-duo',
    sku: 'KNS-SCN-004',
    categorySlug: 'botanical-scent',
    shortDescription: 'Gentle sulphate-free bergamot & rosemary cleanser with shea hand balm.',
    description:
      'Enriched with aloe leaf juice, panthenol, and cold-pressed sweet almond oil to cleanse gently without stripping skin moisture.',
    price: 2190,
    discountPrice: 1850,
    stock: 27,
    images: [
      { url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80', alt: 'Apothecary skincare bottles' },
    ],
    variants: {
      sizes: ['2 × 300 ml'],
      colors: [{ name: 'Bergamot & Rosemary', hex: '#5D7052' }],
    },
    highlights: ['Vegan & cruelty-free', 'Zero parabens or sulfates', 'Recyclable UV amber bottles'],
    tags: ['skincare', 'handwash', 'apothecary'],
    isFeatured: false,
    soldCount: 55,
  },
];

export const seedDatabase = async ({ quiet = false } = {}) => {
  const log = (...args) => {
    if (!quiet) console.log(...args);
  };

  log('Clearing existing seed collections...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    Banner.deleteMany({}),
    StoreSettings.deleteMany({}),
    Review.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
  ]);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@kansostudio.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const customerEmail = process.env.SEED_CUSTOMER_EMAIL || 'customer@kansostudio.com';
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'Customer@12345';

  const [adminUser, testCustomer, reviewerTwo, reviewerThree] = await User.create([
    {
      name: 'Aarav Mehta (Founder)',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      phone: '+91 98765 43210',
      adminEnvSyncHash: computeAdminEnvFingerprint(adminEmail, adminPassword),
    },
    {
      name: 'Ananya Sharma',
      email: customerEmail,
      password: customerPassword,
      role: 'customer',
      phone: '+91 98201 55432',
      addresses: [
        {
          label: 'Home',
          fullName: 'Ananya Sharma',
          phone: '+91 98201 55432',
          addressLine1: '14B Rosewood Residency, 12th Main HAL 2nd Stage',
          addressLine2: 'Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
          isDefault: true,
        },
        {
          label: 'Studio',
          fullName: 'Ananya Sharma',
          phone: '+91 98201 55432',
          addressLine1: 'Level 3, Maker Hub, Church Street',
          addressLine2: '',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          country: 'India',
          isDefault: false,
        },
      ],
    },
    {
      name: 'Rohan Kapoor',
      email: 'rohan@example.com',
      password: 'Password@123',
      role: 'customer',
      phone: '+91 98111 22334',
    },
    {
      name: 'Meera Nair',
      email: 'meera@example.com',
      password: 'Password@123',
      role: 'customer',
      phone: '+91 98450 99887',
    },
  ]);

  const createdCategories = await Category.insertMany(CATEGORIES);
  const categoryBySlug = new Map(createdCategories.map((c) => [c.slug, c]));

  const productsPayload = PRODUCT_DEFINITIONS.map((p) => {
    const { categorySlug, ...rest } = p;
    return {
      ...rest,
      category: categoryBySlug.get(categorySlug)._id,
      isPublished: true,
      isArchived: false,
    };
  });

  const createdProducts = await Product.insertMany(productsPayload);
  const productBySlug = new Map(createdProducts.map((p) => [p.slug, p]));

  // Store Settings
  await StoreSettings.create({
    singletonKey: 'default',
    storeName: 'Kanso Studio',
    tagline: 'Thoughtful objects for slow, intentional living',
    logo: { url: '', publicId: '' },
    announcementText:
      'Complimentary shipping above ₹1,999 · Use WELCOME10 for 10% off your first order',
    contactEmail: 'hello@kansostudio.com',
    contactPhone: '+91 98765 43210',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    supportHours: 'Mon – Sat · 10:00 AM – 6:30 PM IST',
    socialLinks: {
      instagram: 'https://instagram.com/kansostudio',
      facebook: 'https://facebook.com/kansostudio',
      twitter: 'https://x.com/kansostudio',
      youtube: 'https://youtube.com/@kansostudio',
      pinterest: 'https://pinterest.com/kansostudio',
    },
    shippingCharge: 99,
    freeShippingThreshold: 1999,
    codEnabled: true,
    currencyCode: 'INR',
    currencySymbol: '₹',
    featuredProductIds: createdProducts.filter((p) => p.isFeatured).map((p) => p._id),
  });

  // Banners
  await Banner.insertMany([
    {
      title: 'Objects Made for Quiet Mornings',
      subtitle:
        'Small-batch stoneware ceramics, breathable organic linen, and solid walnut studio essentials designed to age gracefully.',
      badgeText: 'AUTUMN / WINTER CURATION',
      image: {
        url: 'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1600&q=85',
      },
      ctaText: 'Explore Collection',
      ctaLink: '/shop',
      placement: 'hero',
      sortOrder: 1,
      isActive: true,
    },
    {
      title: 'Crafted Workspace & Daily Carry',
      subtitle:
        'Elevate your studio rhythm with American walnut desk shelves, Italian leather totes, and machined brass tools.',
      badgeText: 'NEW STUDIO ARRIVALS',
      image: {
        url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=85',
      },
      ctaText: 'Shop Desk & Bags',
      ctaLink: '/shop?category=desk-studio',
      placement: 'hero',
      sortOrder: 2,
      isActive: true,
    },
    {
      title: 'Seasonal Archive Sale — Up to 20% Off + Extra 10% with WELCOME10',
      subtitle:
        'Enjoy complimentary express shipping on orders above ₹1,999 across India.',
      badgeText: 'LIMITED TIME OFFER',
      image: {
        url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80',
      },
      ctaText: 'Shop Offers',
      ctaLink: '/shop?onSale=true',
      placement: 'promo',
      sortOrder: 1,
      isActive: true,
    },
  ]);

  // Coupons
  const futureDate = new Date();
  futureDate.setMonth(futureDate.getMonth() + 6);

  await Coupon.insertMany([
    {
      code: 'WELCOME10',
      description: '10% off your order (up to ₹500) on orders ₹999+',
      discountType: 'percentage',
      discountValue: 10,
      minOrderValue: 999,
      maxDiscount: 500,
      expiresAt: futureDate,
      usageLimit: 500,
      usedCount: 12,
      isActive: true,
    },
    {
      code: 'FLAT300',
      description: 'Flat ₹300 off on orders ₹2,499+',
      discountType: 'fixed',
      discountValue: 300,
      minOrderValue: 2499,
      maxDiscount: null,
      expiresAt: futureDate,
      usageLimit: 200,
      usedCount: 4,
      isActive: true,
    },
    {
      code: 'STUDIO15',
      description: '15% off studio curation orders ₹3,999+',
      discountType: 'percentage',
      discountValue: 15,
      minOrderValue: 3999,
      maxDiscount: 1200,
      expiresAt: futureDate,
      usageLimit: 100,
      usedCount: 2,
      isActive: true,
    },
  ]);

  // Seed Verified Reviews & Homepage Testimonials
  const mug = productBySlug.get('haku-matte-stoneware-mug-set');
  const overshirt = productBySlug.get('aomori-relaxed-linen-overshirt');
  const tote = productBySlug.get('kova-full-grain-architect-tote');
  const deskShelf = productBySlug.get('mori-solid-walnut-desk-shelf');
  const candle = productBySlug.get('hinoki-cedarwood-soy-candle');
  const carafe = productBySlug.get('sora-fluted-ceramic-carafe');

  await Review.insertMany([
    {
      product: mug._id,
      user: testCustomer._id,
      rating: 5,
      title: 'Tactile stoneware perfection',
      comment:
        'The glaze feels velvety in hand and keeps my morning filter coffee warm much longer than porcelain mugs. Packaging was completely plastic-free.',
      isVerifiedPurchase: true,
      isFeaturedTestimonial: true,
    },
    {
      product: overshirt._id,
      user: reviewerTwo._id,
      rating: 5,
      title: 'My daily studio uniform now',
      comment:
        'Heavy enough to wear as a light jacket, breathable enough for humid afternoons. The corozo buttons are a gorgeous detail.',
      isVerifiedPurchase: true,
      isFeaturedTestimonial: true,
    },
    {
      product: tote._id,
      user: reviewerThree._id,
      rating: 5,
      title: 'Built like an heirloom piece',
      comment:
        'Easily holds my 16-inch MacBook Pro, charger pouch, and hardcover sketchbook without sagging. The cognac leather smells incredible.',
      isVerifiedPurchase: true,
      isFeaturedTestimonial: true,
    },
    {
      product: deskShelf._id,
      user: testCustomer._id,
      rating: 5,
      title: 'Transformed my home desk',
      comment:
        'Solid American walnut with zero wobble. Having space underneath to slide my keyboard away makes switching to sketching effortless.',
      isVerifiedPurchase: true,
      isFeaturedTestimonial: true,
    },
    {
      product: candle._id,
      user: reviewerTwo._id,
      rating: 4,
      title: 'Grounding cedar & cypress scent',
      comment:
        'Not overpowering like synthetic candles — subtle, woody, and calming during evening reading.',
      isVerifiedPurchase: true,
      isFeaturedTestimonial: true,
    },
    {
      product: carafe._id,
      user: reviewerThree._id,
      rating: 5,
      title: 'Zero-drip spout actually works',
      comment:
        'Looks sculptural on our dining table and pours cleanly every single time.',
      isVerifiedPurchase: true,
      isFeaturedTestimonial: false,
    },
  ]);

  await Promise.all([
    Review.recalculateProductRating(mug._id),
    Review.recalculateProductRating(overshirt._id),
    Review.recalculateProductRating(tote._id),
    Review.recalculateProductRating(deskShelf._id),
    Review.recalculateProductRating(candle._id),
    Review.recalculateProductRating(carafe._id),
  ]);

  // Wishlist for test customer
  await Wishlist.create({
    user: testCustomer._id,
    products: [tote._id, carafe._id],
  });

  // Sample Orders spread over last few months for real Analytics Charts + Customer Order History
  const twoMonthsAgo = new Date();
  twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  const sampleOrders = await Order.create([
    {
      orderNumber: 'KNS-20261015-4102',
      user: testCustomer._id,
      items: [
        {
          product: mug._id,
          name: mug.name,
          slug: mug.slug,
          sku: mug.sku,
          image: mug.images[0].url,
          originalPrice: mug.price,
          unitPrice: mug.discountPrice,
          quantity: 1,
          size: '320 ml',
          color: 'Oat Speckle',
          lineTotal: mug.discountPrice,
        },
        {
          product: candle._id,
          name: candle.name,
          slug: candle.slug,
          sku: candle.sku,
          image: candle.images[0].url,
          originalPrice: candle.price,
          unitPrice: candle.discountPrice,
          quantity: 2,
          size: '220g (50h burn)',
          color: 'Amber Glass',
          lineTotal: candle.discountPrice * 2,
        },
      ],
      shippingAddress: {
        fullName: testCustomer.name,
        email: testCustomer.email,
        phone: testCustomer.phone,
        addressLine1: testCustomer.addresses[0].addressLine1,
        addressLine2: testCustomer.addresses[0].addressLine2,
        city: testCustomer.addresses[0].city,
        state: testCustomer.addresses[0].state,
        postalCode: testCustomer.addresses[0].postalCode,
        country: 'India',
      },
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      orderStatus: 'delivered',
      pricing: {
        itemsOriginalTotal: mug.price + candle.price * 2,
        itemsSubtotal: mug.discountPrice + candle.discountPrice * 2,
        productDiscount: mug.price - mug.discountPrice + (candle.price - candle.discountPrice) * 2,
        couponCode: 'WELCOME10',
        couponDiscount: 367,
        shippingCharge: 0,
        totalAmount: 3303,
      },
      tracking: {
        courier: 'BlueDart Express',
        trackingNumber: 'BD784512093IN',
        shippedAt: twoMonthsAgo,
        deliveredAt: twoMonthsAgo,
      },
      statusHistory: [
        { status: 'confirmed', note: 'Payment captured via Razorpay', changedAt: twoMonthsAgo },
        { status: 'shipped', note: 'Shipped via BlueDart Express', changedAt: twoMonthsAgo },
        { status: 'delivered', note: 'Delivered to customer', changedAt: twoMonthsAgo },
      ],
      createdAt: twoMonthsAgo,
      updatedAt: twoMonthsAgo,
    },
    {
      orderNumber: 'KNS-20261124-7391',
      user: reviewerTwo._id,
      items: [
        {
          product: overshirt._id,
          name: overshirt.name,
          slug: overshirt.slug,
          sku: overshirt.sku,
          image: overshirt.images[0].url,
          originalPrice: overshirt.price,
          unitPrice: overshirt.discountPrice,
          quantity: 1,
          size: 'L',
          color: 'Undyed Flax',
          lineTotal: overshirt.discountPrice,
        },
        {
          product: deskShelf._id,
          name: deskShelf.name,
          slug: deskShelf.slug,
          sku: deskShelf.sku,
          image: deskShelf.images[0].url,
          originalPrice: deskShelf.price,
          unitPrice: deskShelf.discountPrice,
          quantity: 1,
          size: '110 cm',
          color: 'American Walnut',
          lineTotal: deskShelf.discountPrice,
        },
      ],
      shippingAddress: {
        fullName: reviewerTwo.name,
        email: reviewerTwo.email,
        phone: reviewerTwo.phone,
        addressLine1: '88 Vasant Vihar Block C',
        addressLine2: '',
        city: 'New Delhi',
        state: 'Delhi',
        postalCode: '110057',
        country: 'India',
      },
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      orderStatus: 'delivered',
      pricing: {
        itemsOriginalTotal: overshirt.price + deskShelf.price,
        itemsSubtotal: overshirt.discountPrice + deskShelf.discountPrice,
        productDiscount:
          overshirt.price - overshirt.discountPrice + (deskShelf.price - deskShelf.discountPrice),
        couponCode: '',
        couponDiscount: 0,
        shippingCharge: 0,
        totalAmount: overshirt.discountPrice + deskShelf.discountPrice,
      },
      tracking: {
        courier: 'Delhivery Surface',
        trackingNumber: 'DLV441029384',
        shippedAt: oneMonthAgo,
        deliveredAt: oneMonthAgo,
      },
      statusHistory: [
        { status: 'confirmed', note: 'Payment captured via Razorpay', changedAt: oneMonthAgo },
        { status: 'delivered', note: 'Delivered', changedAt: oneMonthAgo },
      ],
      createdAt: oneMonthAgo,
      updatedAt: oneMonthAgo,
    },
    {
      orderNumber: 'KNS-20261228-9184',
      user: testCustomer._id,
      items: [
        {
          product: tote._id,
          name: tote.name,
          slug: tote.slug,
          sku: tote.sku,
          image: tote.images[0].url,
          originalPrice: tote.price,
          unitPrice: tote.discountPrice,
          quantity: 1,
          size: '16" Laptop Fit',
          color: 'Cognac Tan',
          lineTotal: tote.discountPrice,
        },
      ],
      shippingAddress: {
        fullName: testCustomer.name,
        email: testCustomer.email,
        phone: testCustomer.phone,
        addressLine1: testCustomer.addresses[0].addressLine1,
        addressLine2: testCustomer.addresses[0].addressLine2,
        city: testCustomer.addresses[0].city,
        state: testCustomer.addresses[0].state,
        postalCode: testCustomer.addresses[0].postalCode,
        country: 'India',
      },
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'processing',
      pricing: {
        itemsOriginalTotal: tote.price,
        itemsSubtotal: tote.discountPrice,
        productDiscount: tote.price - tote.discountPrice,
        couponCode: '',
        couponDiscount: 0,
        shippingCharge: 0,
        totalAmount: tote.discountPrice,
      },
      statusHistory: [
        { status: 'confirmed', note: 'Order confirmed with Cash on Delivery' },
        { status: 'processing', note: 'Hand-packed at Bengaluru studio' },
      ],
    },
  ]);

  await Payment.insertMany([
    {
      order: sampleOrders[0]._id,
      user: testCustomer._id,
      gateway: 'razorpay',
      razorpayOrderId: 'order_seed_101',
      razorpayPaymentId: 'pay_seed_101',
      amount: sampleOrders[0].pricing.totalAmount,
      currency: 'INR',
      status: 'captured',
      method: 'upi',
    },
    {
      order: sampleOrders[1]._id,
      user: reviewerTwo._id,
      gateway: 'razorpay',
      razorpayOrderId: 'order_seed_102',
      razorpayPaymentId: 'pay_seed_102',
      amount: sampleOrders[1].pricing.totalAmount,
      currency: 'INR',
      status: 'captured',
      method: 'card',
    },
    {
      order: sampleOrders[2]._id,
      user: testCustomer._id,
      gateway: 'cod',
      amount: sampleOrders[2].pricing.totalAmount,
      currency: 'INR',
      status: 'cod_pending',
      method: 'cod',
    },
  ]);

  log(`Seeded: 5 categories, ${createdProducts.length} products, 3 coupons, 3 banners, 6 reviews, 3 sample orders.`);
  log('Admin and customer accounts seeded without exposing credentials in logs.');

  return {
    adminUser,
    testCustomer,
    categories: createdCategories,
    products: createdProducts,
  };
};
