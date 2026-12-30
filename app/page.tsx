import { Home } from '@/components/site/home'
import { homeData } from '@/lib/server/home'
import { Facts, homeFacts, pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('/', 'ZeroUp Partners | Support a School Project in Africa', 'Support classrooms, books, scholarships and school projects across Africa with ZeroUp Initiative. Choose a project, give any amount and see what it did.')

export default async function HomePage() {
  return <><Facts graph={homeFacts} /><Home data={await homeData()} /></>
}
