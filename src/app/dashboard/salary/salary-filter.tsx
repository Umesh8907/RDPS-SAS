"use client"

import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
]

type Site = { id: string, name: string }

export function SalaryFilter({ sites }: { sites: Site[] }) {
    const router = useRouter()
    const searchParams = useSearchParams()

    // Default to current month/year
    const current = new Date()
    const defaultMonth = (current.getMonth() + 1).toString()
    const defaultYear = current.getFullYear().toString()

    const [month, setMonth] = useState(searchParams.get("month") || defaultMonth)
    const [year, setYear] = useState(searchParams.get("year") || defaultYear)
    const [siteId, setSiteId] = useState(searchParams.get("siteId") || (sites.length > 0 ? sites[0].id : ""))

    // Update URL when filters change
    useEffect(() => {
        if (!siteId) return
        const params = new URLSearchParams()
        params.set("month", month)
        params.set("year", year)
        params.set("siteId", siteId)
        router.push(`?${params.toString()}`)
    }, [month, year, siteId, router])

    return (
        <div className="flex gap-4 items-center flex-wrap">
            <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-[100px]">
                    <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2026">2026</SelectItem>
                    <SelectItem value="2027">2027</SelectItem>
                </SelectContent>
            </Select>

            <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                    {MONTHS.map((m, i) => (
                        <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {sites.length > 0 && (
                <Select value={siteId} onValueChange={setSiteId}>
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
    )

}
