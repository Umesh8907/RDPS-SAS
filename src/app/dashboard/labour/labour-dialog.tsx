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
import { createLabour, updateLabour } from "@/app/lib/labour-actions"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"

type Labour = {
    id: string
    name: string
    type: "MISTRI" | "HELPER" | "COOLIE"
    dailyWage: number
    siteId: string | null
}

type Site = {
    id: string
    name: string
}

export function LabourDialog({
    children,
    labour,
    sites
}: {
    children: React.ReactNode
    labour?: Labour
    sites: Site[]
}) {
    const [open, setOpen] = useState(false)
    const [isPending, startTransition] = useTransition()
    const router = useRouter()

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)

        startTransition(async () => {
            if (labour) {
                await updateLabour(labour.id, null, formData)
            } else {
                await createLabour(null, formData)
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
                    <DialogTitle>{labour ? "Edit Labour" : "Add New Labour"}</DialogTitle>
                    <DialogDescription>
                        {labour ? "Update labour details." : "Add a new worker to the system."}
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
                                defaultValue={labour?.name || ""}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="type" className="text-right">
                                Type
                            </Label>
                            <div className="col-span-3">
                                <Select name="type" defaultValue={labour?.type || "HELPER"}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="MISTRI">Mistri</SelectItem>
                                        <SelectItem value="HELPER">Helper</SelectItem>
                                        <SelectItem value="COOLIE">Coolie</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="dailyWage" className="text-right">
                                wage (₹)
                            </Label>
                            <Input
                                id="dailyWage"
                                name="dailyWage"
                                type="number"
                                min="0"
                                step="0.01"
                                defaultValue={labour?.dailyWage}
                                className="col-span-3"
                                required
                            />
                        </div>
                        {sites.length > 0 && (
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="site" className="text-right">
                                    Site
                                </Label>
                                <div className="col-span-3">
                                    <Select name="siteId" defaultValue={labour?.siteId || ""}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Assign site" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="unassigned">Unassigned</SelectItem>
                                            {sites.map(s => (
                                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}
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
