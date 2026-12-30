"use client"

import { cloneElement, isValidElement, useEffect, useState, type ReactElement, type ReactNode } from "react"
import { collection, getDocs, query, where } from "firebase/firestore"
import { db } from "@/lib/firebase/client"
import { ContributeDialog, type GiveProject } from "@/components/projects/contribute-dialog"

/** Any button that opens the giving window with a choice of project. */
export function LogContributionModal({ onSuccess, children }: { onSuccess?: () => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false), [projects, setProjects] = useState<GiveProject[]>([])
  useEffect(() => {
    if (open) getDocs(query(collection(db, "projects"), where("status", "==", "open"))).then((s) => setProjects(s.docs.map((d) => ({ id: d.id, title: d.data().title, imageUrl: d.data().imageUrl })))).catch((e) => console.error("Projects did not load:", e))
  }, [open])
  const trigger = isValidElement(children) ? (children as ReactElement<{ onClick?: () => void }>) : <button type="button">Partner now</button>
  return <>{cloneElement(trigger, { onClick: () => setOpen(true) })}<ContributeDialog project={null} choices={projects} open={open} onOpenChange={setOpen} onSuccess={onSuccess} /></>
}
