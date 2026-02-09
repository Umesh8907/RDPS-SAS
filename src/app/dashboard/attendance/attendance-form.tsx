"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { CalendarIcon, Save } from "lucide-react"
import { useState, useTransition, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { markAttendanceJson } from "@/app/lib/attendance-actions"
import { cn } from "@/lib/utils"

type LabourRow = {
    labourId: string
    name: string
    type: string
    hoursWorked: number
    notes: string
    existing: boolean // if attendance record exists
}

type Site = { id: string, name: string }

export function AttendanceForm({
    sites,
    siteId,
    initialDate,
    labourData
}: {
    sites: Site[]
    siteId: string
    initialDate: Date
    labourData: LabourRow[]
}) {
    const router = useRouter()
    const [date, setDate] = useState<Date>(initialDate)
    const [records, setRecords] = useState<LabourRow[]>(labourData)
    const [isPending, startTransition] = useTransition()

    // Sync records when props change (e.g. date change fetches new data)
    useEffect(() => {
        setRecords(labourData)
    }, [labourData])

    function handleDateSelect(newDate: Date | undefined) {
        if (newDate) {
            setDate(newDate)
            router.push(`?siteId=${siteId}&date=${newDate.toISOString()}`)
        }
    }

    function handleSiteSelect(newSiteId: string) {
        router.push(`?siteId=${newSiteId}&date=${date.toISOString()}`)
    }

    function updateRecord(index: number, field: keyof LabourRow, value: any) {
        const newRecords = [...records]
        newRecords[index] = { ...newRecords[index], [field]: value }
        setRecords(newRecords)
    }

    async function handleSave() {
        startTransition(async () => {
            // Validate inputs? (e.g. hours >= 0)
            const payload = records.map(r => ({
                labourId: r.labourId,
                hoursWorked: Number(r.hoursWorked),
                notes: r.notes
            }))

            const result = await markAttendanceJson({
                date: date,
                siteId: siteId,
                records: payload
            })

            if (result.error) {
                alert(result.error)
            } else {
                alert("Attendance Saved Successfully")
                router.refresh()
            }
        })
    }

    // Helper to quick set hours
    function setAllHours(h: number) {
        const newRecords = records.map(r => ({ ...r, hoursWorked: h }))
        setRecords(newRecords)
    }

    // Don't show form if no site selected (for Admin)
    if (!siteId && sites.length > 0) {
        return <div className="p-4">Please select a site.</div>
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex gap-4 items-center">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                    "w-[240px] justify-start text-left font-normal",
                                    !date && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={handleDateSelect}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>

                    {sites.length > 0 && (
                        <Select value={siteId} onValueChange={handleSiteSelect}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="Select Site" />
                            </SelectTrigger>
                            <SelectContent>
                                {sites.map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setAllHours(8)}>Set All 8h</Button>
                    <Button variant="outline" size="sm" onClick={() => setAllHours(0)}>Set All 0h</Button>
                    <Button onClick={handleSave} disabled={isPending}>
                        <Save className="mr-2 h-4 w-4" />
                        {isPending ? "Saving..." : "Save Attendance"}
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Mark Attendance for {format(date, "MMM do")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Labour Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead className="w-[150px]">Hours Worked</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Notes</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {records.map((row, index) => {
                                const hours = Number(row.hoursWorked)
                                let status = "Absent"
                                let statusColor = "text-red-500"
                                if (hours >= 8) { status = "Full Day"; statusColor = "text-green-600 font-bold" }
                                else if (hours > 0) { status = "Partial"; statusColor = "text-yellow-600" }

                                return (
                                    <TableRow key={row.labourId}>
                                        <TableCell className="font-medium">{row.name}</TableCell>
                                        <TableCell>{row.type}</TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min="0"
                                                max="24"
                                                value={row.hoursWorked}
                                                onChange={(e) => updateRecord(index, "hoursWorked", e.target.value)}
                                                className="w-24"
                                            />
                                        </TableCell>
                                        <TableCell className={statusColor}>
                                            {status} ({hours / 8})
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                value={row.notes || ""}
                                                onChange={(e) => updateRecord(index, "notes", e.target.value)}
                                                placeholder="Remarks"
                                            />
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                            {records.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                                        No labourers assigned to this site.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
