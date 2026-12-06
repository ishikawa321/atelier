import Hero from '../components/home/Hero'
import FeaturedCategories from '../components/home/FeaturedCategories'
import NewArrivals from '../components/home/NewArrivals'
import BrandStory from '../components/home/BrandStory'
import BestSellers from '../components/home/BestSellers'
import SeasonalCampaign from '../components/home/SeasonalCampaign'
import ShopTheLook from '../components/home/ShopTheLook'
import BrandBenefits from '../components/home/BrandBenefits'
import TestimonialCarousel from '../components/home/TestimonialCarousel'
import Journal from '../components/home/Journal'
import Newsletter from '../components/home/Newsletter'

export default function HomePage() {
  return (
    <main>
      <Hero />
      <FeaturedCategories />
      <NewArrivals />
      <BrandStory />
      <BestSellers />
      <SeasonalCampaign />
      <ShopTheLook />
      <BrandBenefits />
      <TestimonialCarousel />
      <Journal />
      <Newsletter />
    </main>
  )
}