'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { doc, onSnapshot, deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/client'
import ProtectedRoute from '@/components/auth/protected-route'
import { useAuth } from '@/contexts/auth-context'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Loader2, Sparkles } from 'lucide-react'
import Header from '@/components/layout/header'
import '@/components/site/site.css'
import type { Project } from '@/lib/types'
import { VideoEmbed, parseVideoUrl } from '@/components/projects/video-embed'
import { ProjectTimeline } from '@/components/projects/project-timeline'
import { ProjectBudgetBreakdown } from '@/components/projects/project-budget-breakdown'
import { ProjectGallery } from '@/components/projects/project-gallery'
import { ProjectPartners } from '@/components/projects/project-partners'
import { ContributeDialog } from '@/components/projects/contribute-dialog'

const VISIBLE_STATUSES = new Set(['open', 'fully-funded', 'closed'])

function ProjectDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth()
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [contributeOpen, setContributeOpen] = useState(false)
  const [sponsorMode, setSponsorMode] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'projects', params.id),
      (snap) => {
        if (!snap.exists()) {
          setNotFound(true)
          setLoading(false)
          return
        }
        const data = snap.data()
        if (!VISIBLE_STATUSES.has(data.status)) {
          setNotFound(true)
          setLoading(false)
          return
        }
        setProject({ id: snap.id, ...data } as Project)
        setLoading(false)
      },
      () => {
        setNotFound(true)
        setLoading(false)
      }
    )
    return () => unsubscribe()
  }, [params.id])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (notFound || !project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <Sparkles className="w-10 h-10 text-muted-foreground" />
        <h1 className="text-xl font-bold">Project not found</h1>
        <p className="text-muted-foreground">This project doesn't exist or isn't public yet.</p>
        <Link href="/projects"><Button className="mt-2">Back to Projects</Button></Link>
      </div>
    )
  }

  const share = project.fundingGoal > 0 ? Math.min(100, (project.currentFunding / project.fundingGoal) * 100) : 0
  const hasVideo = !!parseVideoUrl(project.videoUrl), canContribute = project.status === 'open', canDelete = !!user?.uid && (user as any)?.role === 'admin'
  const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`

  const handleConfirmDelete = async () => {
    setIsDeleting(true)
    try {
      await deleteDoc(doc(db, 'projects', project.id))
      router.push('/projects')
    } catch (err) {
      console.error('Failed to delete project:', err)
      setIsDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-editorial-cream">
      <Header title={project.title} subtitle="Project" />
      <main className="zp"><div className="wrap" style={{ paddingBlock: 'clamp(12px,3vw,48px)' }}>
        <Link href="/projects" className="link" style={{ display: 'inline-flex', alignItems: 'center' }}>All projects</Link>
        <div className="proj">
          <div>
            {hasVideo ? <VideoEmbed url={project.videoUrl} className="aspect-video w-full overflow-hidden rounded-[10px]" /> : project.imageUrl && <figure className="shot"><img src={project.imageUrl} alt="" /></figure>}
            <h1>{project.title}</h1>
            {(project.location || project.category || project.ownerOrgName) && <p className="facts" style={{ marginTop: 14 }}>{project.category && <span>{project.category}</span>}{project.location && <span>{project.location}</span>}{project.ownerOrgName && <span>By {project.ownerOrgName}, checked by ZeroUp</span>}</p>}
          </div>
          <aside className="fund">
            <p className="n">{naira(project.currentFunding)}</p><p>{project.fundingGoal > 0 ? `given, of ${naira(project.fundingGoal)}` : 'given'}</p>
            {project.fundingGoal > 0 && <div className="bar" role="img" aria-label={`${Math.round(share)} percent`}><i style={{ width: `${share}%` }} /></div>}
            {canContribute ? <button type="button" className="btn" onClick={() => { setSponsorMode(false); setContributeOpen(true) }}>Stand behind this</button> : <p><span className="pen">{project.status === 'fully-funded' ? 'Fully funded.' : 'Closed.'}</span></p>}
            {project.caseId && canContribute && project.fundingGoal > project.currentFunding && <button type="button" className="btn ink" onClick={() => { setSponsorMode(true); setContributeOpen(true) }}>Pay all of it, {naira(project.fundingGoal - project.currentFunding)}</button>}
          </aside>
        </div>
        <div className="slimmer">
          {project.caseId && <p className="note"><b>We checked this with the school.</b> {project.verificationNote}</p>}
          {project.soloSponsoredBy && <p className="note"><b>{project.soloSponsoredByName || 'One partner'} paid for all of this.</b></p>}
          {project.outcomeNote && <section className="block"><h2>What happened</h2><p className="body">{project.outcomeNote}</p>{!!project.outcomePhotos?.length && <div className="snaps">{project.outcomePhotos.map((p, i) => <img key={i} src={p} alt="" loading="lazy" />)}</div>}</section>}
          <section className="block"><h2>What it is</h2><p className="body">{project.story || project.description}</p></section>
          {project.expectedBeneficiaries && <section className="block"><h2>Who it is for</h2><p className="body">{project.expectedBeneficiaries}</p></section>}
          {project.expectedOutcomes && <section className="block"><h2>What should change</h2><p className="body">{project.expectedOutcomes}</p></section>}
          {!!project.budgetPhases?.length && <section className="block"><h2>What it costs</h2><div className="old"><ProjectBudgetBreakdown phases={project.budgetPhases} fundingGoal={project.fundingGoal} /></div></section>}
          {!!project.timeline?.length && <section className="block"><h2>When</h2><div className="old"><ProjectTimeline items={project.timeline} /></div></section>}
          <ProjectPartners projectId={project.id} />
          {!!project.gallery?.length && <section className="block"><h2>Photos</h2><div className="old"><ProjectGallery images={project.gallery} /></div></section>}
          {canContribute && <p className="block"><button type="button" className="btn wide" onClick={() => { setSponsorMode(false); setContributeOpen(true) }}>Stand behind this</button></p>}
          {canDelete && <p className="block"><button type="button" className="link" onClick={() => setDeleteOpen(true)}>Delete this project</button></p>}
        </div>
      </div></main>

      <ContributeDialog
        project={project}
        open={contributeOpen}
        onOpenChange={(o) => { setContributeOpen(o); if (!o) setSponsorMode(false) }}
        presetAmount={sponsorMode ? Math.max(0, project.fundingGoal - project.currentFunding) : undefined}
        soloSponsor={sponsorMode}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{project.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={isDeleting} className="min-h-[40px]">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={isDeleting} className="min-h-[40px]">
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function ProtectedProjectDetailPage(props: { params: { id: string } }) {
  return (
    <ProtectedRoute>
      <ProjectDetailPage {...props} />
    </ProtectedRoute>
  )
}
