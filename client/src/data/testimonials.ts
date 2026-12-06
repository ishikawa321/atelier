type Testimonial = {
  id: string
  name: string
  rating: number
  quote: string
}

// Fictional reviews for the portfolio demonstration.
export const demoTestimonials: Testimonial[] = [
  {
    id: 'review-01',
    name: 'Alex R.',
    rating: 5,
    quote:
      'The relaxed shirt and tailored trousers make getting dressed feel effortless. Simple pieces I would reach for again and again.',
  },
  {
    id: 'review-02',
    name: 'Jamie L.',
    rating: 5,
    quote:
      'I love the understated colors and clean silhouettes. Everything feels easy to combine with the rest of my wardrobe.',
  },
  {
    id: 'review-03',
    name: 'Sam D.',
    rating: 4,
    quote:
      'The tote has the kind of minimal shape I look for in an everyday bag. A lovely finishing touch to a simple outfit.',
  },
  {
    id: 'review-04',
    name: 'Casey M.',
    rating: 5,
    quote:
      'The cardigan is exactly the sort of layer I imagine taking from a slow morning into an evening out.',
  },
  {
    id: 'review-05',
    name: 'Taylor P.',
    rating: 5,
    quote:
      'Thoughtful styling without feeling complicated. The neutral collection makes building a small wardrobe feel achievable.',
  },
  {
    id: 'review-06',
    name: 'Morgan S.',
    rating: 4,
    quote:
      'The blazer gives a casual outfit a little more structure. I especially like the balance between relaxed and polished.',
  },
]