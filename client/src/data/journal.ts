type JournalArticle = {
  slug: string
  title: string
  category: string
  image: string
  imageAlt: string
  excerpt: string
  paragraphs: string[]
}

export const journalArticles: JournalArticle[] = [
  {
    slug: 'building-a-capsule-wardrobe',
    title: 'The Art of Building a Capsule Wardrobe',
    category: 'Wardrobe Notes',
    image: '/images/product-linen-shirt.jpg',
    imageAlt: 'A light-colored shirt displayed on a clothing rack',
    excerpt:
      'A considered wardrobe starts with the pieces you enjoy wearing most.',
    paragraphs: [
      'Begin with what you already reach for. Look at the shirts, trousers, and layers you wear each week, and notice what they have in common. Your wardrobe should reflect your routines, your comfort, and your own sense of style.',
      'Choose a small group of colors that work together. Ivory, charcoal, and sand offer an easy starting point, but a capsule wardrobe does not have to be entirely neutral. A favorite color can be just as useful when it pairs well with the rest of your clothes.',
      'Before adding something new, imagine three outfits you could create with it. Consider the fit, the care it needs, and whether you would enjoy wearing it on an ordinary day. Build gradually, leaving room for your preferences to change.',
    ],
  },
  {
    slug: 'styling-neutral-tones',
    title: 'How to Style Neutral Tones',
    category: 'The Styling Edit',
    image: '/images/brand-story.jpg',
    imageAlt: 'Woman wearing a beige coat beside a softly lit window',
    excerpt:
      'Explore texture, proportion, and contrast within a quiet color palette.',
    paragraphs: [
      'Neutral dressing becomes more interesting when the fabrics do different things. Pair the soft texture of knitwear with smoother trousers, or wear an airy shirt beneath a structured jacket. The variation gives an outfit depth without relying on a strong color contrast.',
      'Try combining two or three shades rather than matching every piece exactly. A white shirt, sand-colored trousers, and a charcoal bag create a clear balance of light and dark. For a softer effect, keep the shades close and let the shapes provide the contrast.',
      'Pay attention to proportion. A relaxed shirt can sit neatly above straight trousers, while a longer outer layer adds another line to the outfit. Start with what feels comfortable, then adjust a sleeve, a hem, or a tuck until the balance feels right.',
    ],
  },
  {
    slug: 'everyday-pieces-endless-possibilities',
    title: 'Everyday Pieces, Endless Possibilities',
    category: 'Everyday Dressing',
    image: '/images/product-trousers.jpg',
    imageAlt: 'White shirt and beige trousers styled together',
    excerpt:
      'Small styling changes can give familiar pieces a fresh perspective.',
    paragraphs: [
      'A familiar outfit can feel different with one thoughtful change. Start with a shirt and trousers you already like together. Wear the shirt loose for an easy silhouette, or tuck it in to give the waist more definition.',
      'Layers offer another way to change the mood. A cardigan softens the outfit, while a blazer adds structure. When choosing an extra layer, consider how the lengths work together and whether you can move comfortably.',
      'Accessories can finish the look without overwhelming it. Choose a bag that suits the day and shoes that support what you will be doing. The goal is a wardrobe that offers useful possibilities, with pieces you can combine naturally and enjoy wearing often.',
    ],
  },
]