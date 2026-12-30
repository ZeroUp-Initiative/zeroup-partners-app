import { Home } from '@/components/site/home'
import { homeData } from '@/lib/server/home'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  return <Home data={await homeData()} />
}
