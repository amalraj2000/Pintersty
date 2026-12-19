import heroDeskBanner from '../assets/images/hero_desk_banner_1797594926336.webp'
import heroPlushieBanner from '../assets/images/hero_plushie_banner_1797594926390.webp'
import promoGiftsBanner from '../assets/images/promo_gifts_banner_1797594927941.webp'
import promoCozyBanner from '../assets/images/promo_cozy_banner_1797594928384.webp'
import prodNightLamp from '../assets/images/prod_night_lamp_1797594928176.webp'
import prodBunnyPlushie from '../assets/images/prod_bunny_plushie_1797594928727.webp'
import prodStrawberryPens from '../assets/images/prod_strawberry_pens_1797599488279.webp'
import prodStickerCase from '../assets/images/prod_sticker_case_1797599489314.webp'
import prodPastelTumbler from '../assets/images/prod_pastel_tumbler_1797599487815.webp'
import prodBentoMug from '../assets/images/prod_bento_mug_1797599489321.webp'
import prodPandaBag from '../assets/images/prod_panda_bag_1797599489782.webp'
import prodBeautySet from '../assets/images/prod_beauty_set_1797599511539.webp'
import prodBowCharm from '../assets/images/prod_bow_charm_1797599510357.webp'
import prodBlindBox from '../assets/images/prod_blind_box_1797599510342.webp'
import prodTulipPot from '../assets/images/prod_tulip_pot_1797599513340.webp'
import prodSquishyTech from '../assets/images/prod_squishy_tech_1797599513752.webp'

// Optional drop-in overrides in src/assets/{products,categories,banners}
const load = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.split('/').pop().replace(/\.[^.]+$/, ''), v]))
const P = load(import.meta.glob('../assets/products/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }))
const C = load(import.meta.glob('../assets/categories/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }))
const B = load(import.meta.glob('../assets/banners/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }))

export const BANNER_PRESETS = {
  'hero-desk': heroDeskBanner,
  'hero-plushie': heroPlushieBanner,
  'promo-gifts': promoGiftsBanner,
  'promo-cozy': promoCozyBanner,
  hero: heroDeskBanner,
  too: promoGiftsBanner,
  bite: heroPlushieBanner,
  cool: promoCozyBanner,
}

const PRODUCT_DEFAULTS = {
  'strawberry-milk-gel-pen-set': prodStrawberryPens,
  'micky-ice-cream-pen': prodStrawberryPens,
  'bunny-spiral-diary': prodStrawberryPens,
  'cloud-sticky-notes': prodStickerCase,
  'pastel-highlighter-trio': prodStickerCase,
  'cat-paw-eraser-pack': prodStickerCase,
  'sushi-pencil-case': prodStickerCase,
  'sticker-book-sweet-treats': prodStickerCase,
  'chocolate-bar-desk-organizer': heroDeskBanner,
  'mushroom-night-lamp': prodNightLamp,
  'cat-pen-holder': prodNightLamp,
  'trinket-jewelry-box': promoCozyBanner,
  'vanilla-soy-candle': promoCozyBanner,
  'fluffy-throw-blanket': promoCozyBanner,
  'pudding-phone-stand': prodSquishyTech,
  'mini-desk-fan-duck': prodNightLamp,
  'cat-earbud-case': prodSquishyTech,
  'cute-cable-protector-set': prodSquishyTech,
  'piggy-coin-bank': prodBlindBox,
  'mystery-blind-box-garden-pals': prodBlindBox,
  'folding-hand-fan-sakura': prodBlindBox,
  'panda-backpack': prodPandaBag,
  'cherry-tote-bag': prodPandaBag,
  'cloud-sling-bag': prodPandaBag,
  'bear-card-holder-wallet': prodPandaBag,
  'comb-mirror-set': prodBeautySet,
  'peach-lip-balm-duo': prodBeautySet,
  'satin-scrunchie-trio': prodBeautySet,
  'face-roller-rose-quartz': prodBeautySet,
  'frog-coffee-mug': prodBentoMug,
  'bento-lunch-box-rabbit': prodBentoMug,
  'cat-paw-tumbler': prodPastelTumbler,
  'bubble-tea-water-bottle': prodPastelTumbler,
  'strawberry-plushie': prodBunnyPlushie,
  'bunny-plush-cushion': prodBunnyPlushie,
  'teddy-hot-water-bag': heroPlushieBanner,
  'cuddly-bear-plushie': heroPlushieBanner,
  'squishy-mochi-cat': prodSquishyTech,
  'slime-jar-cotton-candy': promoGiftsBanner,
  'cozy-cafe-board-game': promoGiftsBanner,
  'heart-keychain': prodBowCharm,
  'bow-bag-charm': prodBowCharm,
  'pearl-phone-charm': prodBowCharm,
  'daisy-flower-pot': prodTulipPot,
  'tulip-mini-bouquet': prodTulipPot,
  'cactus-desk-pot': prodTulipPot,
  'sunflower-pen-pot': prodTulipPot,
}

const CATEGORY_DEFAULTS = {
  'cute-stationery': prodStrawberryPens,
  'home-room-decor': prodNightLamp,
  'soft-toys-plushies': prodBunnyPlushie,
  'drinkware-kitchen': prodPastelTumbler,
  'beauty-fashion': prodBeautySet,
  'charms-keychains': prodBowCharm,
  'gifts-surprises': prodBlindBox,
  'flowers-pots': prodTulipPot,
  'toys-fun': prodSquishyTech,
  'tech-accessories': prodSquishyTech,
}

export const productImg = (p = {}) =>
  P[p.handle] ||
  PRODUCT_DEFAULTS[p.handle] ||
  CATEGORY_DEFAULTS[p.category] ||
  prodStrawberryPens

export const categoryImg = (slug) =>
  C[slug] || CATEGORY_DEFAULTS[slug] || prodStrawberryPens

export const bannerImg = (name) => {
  if (!name) return ''
  if (/^(https?:|\/|data:)/.test(name)) return name
  return B[name] || BANNER_PRESETS[name] || ''
}

export const showcasePhotos = {
  pens: prodStrawberryPens,
  stickers: prodStickerCase,
  tumbler: prodPastelTumbler,
  bento: prodBentoMug,
  bag: prodPandaBag,
  beauty: prodBeautySet,
  charm: prodBowCharm,
  blindbox: prodBlindBox,
  tulip: prodTulipPot,
  squishy: prodSquishyTech,
  lamp: prodNightLamp,
  plushie: prodBunnyPlushie,
  desk: heroDeskBanner,
  cozy: promoCozyBanner,
  gifts: promoGiftsBanner,
  ribbon: heroPlushieBanner,
}
