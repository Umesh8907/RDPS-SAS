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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { createAdvance } from "@/app/lib/advance-actions"
import { useState, useTransition, useMemo } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type Site = { id: string, name: string }
type Labour = { id: string, name: string, siteId: string | null }

export function AdvanceDialog({
    children,
    sites,
    labourers
}: {
    children: React.ReactNode
    sites: Site[]
    labourers: Labour[] // All active labourers visible to user
}) {
    const [open, setOpen] = useState(false)
    const [date, setDate] = useState<Date>(new Date())
    const [selectedSiteId, setSelectedSiteId] = useState<string>(sites.length === 1 ? sites[0].id : "")

    const [isPending, startTransition] = useTransition()
    const router = useRouter()

    // Filter labourers based on selected site
    const filteredLabourers = useMemo(() => {
        if (!selectedSiteId) return []
        return labourers.filter(l => l.siteId === selectedSiteId)
        // Note: Labour might be unassigned or on other site. 
        // Admin might want to give advance to anyone? 
        // Usually advance is given on site. 
        // If Admin selects site, show relevant labour.
        // If no site selected, show none?
    }, [selectedSiteId, labourers])

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)

        startTransition(async () => {
            const result = await createAdvance(null, formData)
            if (result.error) {
                alert(result.error)
            } else {
                setOpen(false)
                router.refresh()
            }
        })
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Record Advance Payment</DialogTitle>
                    <DialogDescription>
                        Record money given to labour in advance.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={onSubmit}>
                    <div className="grid gap-4 py-4">

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Date</Label>
                            <div className="col-span-3">
                                <input type="hidden" name="date" value={date.toISOString()} />
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !date && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {date ? format(date, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={date}
                                            onSelect={(d) => d && setDate(d)}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>

                        {sites.length > 0 && (
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="site" className="text-right">
                                    Site
                                </Label>
                                <div className="col-span-3">
                                    <Select
                                        name="siteId"
                                        required
                                        value={selectedSiteId}
                                        onValueChange={setSelectedSiteId}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select site first" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sites.map(s => (
                                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="labour" className="text-right">
                                Labour
                            </Label>
                            <div className="col-span-3">
                                <Select name="labourId" required disabled={!selectedSiteId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder={!selectedSiteId ? "Select Site First" : "Select Labour"} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {filteredLabourers.map(l => (
                                            <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                                        ))}
                                        {filteredLabourers.length === 0 && (
                                            <SelectItem value="none" disabled>No labour found on this site</SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="amount" className="text-right">
                                Amount (₹)
                            </Label>
                            <Input
                                id="amount"
                                name="amount"
                                type="number"
                                min="0"
                                step="1"
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="notes" className="text-right">
                                Notes
                            </Label>
                            <Input
                                id="notes"
                                name="notes"
                                className="col-span-3"
                            />
                        </div>

                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Saving..." : "Save Advance"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
