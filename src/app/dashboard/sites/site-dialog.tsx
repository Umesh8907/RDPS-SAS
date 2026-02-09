"use client"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { createSite, updateSite } from "@/app/lib/site-actions"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"

type Supervisor = {
    id: string
    name: string | null
    email: string | null
}

type Site = {
    id: string
    name: string
    address: string | null
    supervisorId: string | null
}

export function SiteDialog({
    children,
    site,
    supervisors
}: {
    children: React.ReactNode
    site?: Site
    supervisors: Supervisor[]
}) {
    const [open, setOpen] = useState(false)
    const [isPending, startTransition] = useTransition()
    const router = useRouter()

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)

        startTransition(async () => {
            if (site) {
                await updateSite(site.id, null, formData)
            } else {
                await createSite(null, formData)
            }
            setOpen(false)
            router.refresh()
        })
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{site ? "Edit Site" : "Add New Site"}</DialogTitle>
                    <DialogDescription>
                        {site ? "Update site details here." : "Enter details for the new construction site."}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={onSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="name"
                                name="name"
                                defaultValue={site?.name}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="address" className="text-right">
                                Address
                            </Label>
                            <Input
                                id="address"
                                name="address"
                                defaultValue={site?.address || ""}
                                className="col-span-3"
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="supervisor" className="text-right">
                                Supervisor
                            </Label>
                            <div className="col-span-3">
                                <Select name="supervisorId" defaultValue={site?.supervisorId || ""}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a supervisor" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unassigned">Unassigned</SelectItem>
                                        {supervisors.map((s) => (
                                            <SelectItem key={s.id} value={s.id}>
                                                {s.name || s.email}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Saving..." : "Save changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
