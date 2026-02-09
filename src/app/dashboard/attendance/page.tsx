import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { AttendanceForm } from "./attendance-form"
import { startOfDay } from "date-fns"

export default async function AttendancePage({
    searchParams,
}: {
    searchParams?: Promise<{
        siteId?: string,
        date?: string
    }>
}) {
    const session = await auth()
    const role = session?.user.role
    const userId = session?.user.id

    const params = await searchParams

    // 1. Determine Site ID
    let siteId = params?.siteId
    let sites: { id: string, name: string }[] = []

    if (role === "SUPERVISOR") {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId },
            select: { id: true, name: true }
        })
        if (managedSite) {
            siteId = managedSite.id
            sites = [managedSite]
        } else {
            return <div>You are not assigned to any site.</div>
        }
    } else if (role === "ADMIN") {
        sites = await prisma.site.findMany({
            select: { id: true, name: true }
        })
        // Default to first site if not selected
        if (!siteId && sites.length > 0) {
            siteId = sites[0].id
        }
    }

    if (!siteId) {
        return <div>No sites available.</div>
    }

    // 2. Determine Date
    // Normalize to start of day in UTC or local? 
    // Ideally we use the date string YYYY-MM-DD from param if possible, but ISO string is passed.
    // We want to match the "day".
    const dateParam = params?.date
    const queryDate = dateParam ? new Date(dateParam) : new Date()

    // Normalize to midnight to match creating records
    // We should store attendance at T00:00:00.000Z generally for "Dates"
    // But let's just use the queryDate as is, and ensure we range query or exact match if normalized.
    // In `markAttendanceJson`, we should probably normalize.

    // Let's use startOfDay for querying existing records
    const start = startOfDay(queryDate)
    const nextDay = new Date(start)
    nextDay.setDate(start.getDate() + 1)

    // 3. Fetch Labourers on Site
    const labourers = await prisma.labour.findMany({
        where: { siteId },
        orderBy: { name: "asc" }
    })

    // 4. Fetch Existing Attendance
    const existingAttendance = await prisma.attendance.findMany({
        where: {
            siteId,
            date: {
                gte: start,
                lt: nextDay
            }
        }
    })

    // 5. Merge Data
    const labourData = labourers.map(l => {
        const att = existingAttendance.find(a => a.labourId === l.id)
        return {
            labourId: l.id,
            name: l.name,
            type: l.type,
            hoursWorked: att ? att.hoursWorked : 8, // Default 8 if not marked? Or 0?
            // Proposal: Default to 8 if no record, assuming present. 
            // Or 0. Let's default to 0 if we want explicit marking.
            // User requested "8 hours = Full Day".
            // If fresh day, maybe easier to start with 0 or 8.
            // Let's start with 0 to avoid accidental full attendance.
            // BUT Construction usually assumes people are there.
            // Let's default to 0 (Absent) so supervisor explicitly marks them.
            // UI has "Set All 8h" button.
            notes: att?.notes || "",
            existing: !!att
        }
    })

    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-3xl font-bold tracking-tight">Attendance</h2>
            <AttendanceForm
                sites={sites}
                siteId={siteId}
                initialDate={queryDate}
                labourData={labourData}
            />
        </div>
    )
}
