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
import { createMachineryLog } from "@/app/lib/machinery-actions"
import { useState, useTransition, useEffect } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type Site = { id: string, name: string }

export function MachineryDialog({
    children,
    sites
}: {
    children: React.ReactNode
    sites: Site[]
}) {
    const [open, setOpen] = useState(false)
    const [date, setDate] = useState<Date>(new Date())

    // State for calculation
    const [startReading, setStartReading] = useState<string>("")
    const [endReading, setEndReading] = useState<string>("")
    const [rate, setRate] = useState<string>("")
    const [hours, setHours] = useState<number>(0)
    const [amount, setAmount] = useState<number>(0)

    const [isPending, startTransition] = useTransition()
    const router = useRouter()

    // Auto-calculate on change
    useEffect(() => {
        const s = parseFloat(startReading)
        const e = parseFloat(endReading)
        const r = parseFloat(rate)

        if (!isNaN(s) && !isNaN(e) && e >= s) {
            const h = e - s
            setHours(h)
            if (!isNaN(r)) {
                setAmount(h * r)
            } else {
                setAmount(0)
            }
        } else {
            setHours(0)
            setAmount(0)
        }
    }, [startReading, endReading, rate])

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)

        startTransition(async () => {
            const result = await createMachineryLog(null, formData)
            if (result.error) {
                alert(result.error)
            } else {
                setOpen(false)
                router.refresh()
                // Reset form?
                setStartReading("")
                setEndReading("")
                setRate("")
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
                    <DialogTitle>Add Machinery Log</DialogTitle>
                    <DialogDescription>
                        Record daily readings for machines.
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

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="machineName" className="text-right">
                                Machine
                            </Label>
                            <Input
                                id="machineName"
                                name="machineName"
                                placeholder="e.g. JCB 1"
                                className="col-span-3"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="startReading" className="text-right">
                                Start Reading
                            </Label>
                            <Input
                                id="startReading"
                                name="startReading"
                                type="number"
                                min="0"
                                step="0.1"
                                value={startReading}
                                onChange={(e) => setStartReading(e.target.value)}
                                className="col-span-3"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="endReading" className="text-right">
                                End Reading
                            </Label>
                            <Input
                                id="endReading"
                                name="endReading"
                                type="number"
                                min="0"
                                step="0.1"
                                value={endReading}
                                onChange={(e) => setEndReading(e.target.value)}
                                className="col-span-3"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="ratePerHour" className="text-right">
                                Rate/Hr (₹)
                            </Label>
                            <Input
                                id="ratePerHour"
                                name="ratePerHour"
                                type="number"
                                min="0"
                                step="0.01"
                                value={rate}
                                onChange={(e) => setRate(e.target.value)}
                                className="col-span-3"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4 text-sm text-muted-foreground">
                            <div className="col-start-2 col-span-3">
                                Total Hours: {hours.toFixed(1)} <br />
                                Total Amount: ₹{amount.toFixed(2)}
                            </div>
                        </div>

                        {sites.length > 0 && (
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="site" className="text-right">
                                    Site
                                </Label>
                                <div className="col-span-3">
                                    <Select name="siteId" required defaultValue={sites.length === 1 ? sites[0].id : undefined}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select site" />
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
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Saving..." : "Save Log"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
