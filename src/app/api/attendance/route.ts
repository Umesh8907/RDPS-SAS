import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"

const attendanceRecordSchema = z.object({
    labourId: z.string(),
    hoursWorked: z.number().min(0),
    notes: z.string().optional(),
})

const attendanceBulkSchema = z.object({
    date: z.string().datetime(), // ISO string from frontend
    siteId: z.string(),
    records: z.array(attendanceRecordSchema),
})

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const siteId = searchParams.get("siteId")
        const date = searchParams.get("date")
        const from = searchParams.get("from")
        const to = searchParams.get("to")

        // Access control
        if (session.user.role === "SUPERVISOR") {
            // Supervisor can only fetch for their own site
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite) {
                return NextResponse.json([])
            }
            if (siteId && siteId !== managedSite.id) {
                return new NextResponse("Forbidden", { status: 403 })
            }
            // Force siteId to be managed site if not provided (or even if provided)
            // Actually, if they didn't provide siteId, we should return their site's data.
            // Ideally we filter by the managed site ID always.
        }

        const whereClause: any = {}

        // Site filter
        if (session.user.role === "ADMIN") {
            if (siteId) whereClause.siteId = siteId
        } else {
            // Supervisor
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite) return NextResponse.json([])
            whereClause.siteId = managedSite.id
        }

        // Date filter
        if (date) {
            // Full match on date-time or just date part? 
            // Usually attendance is stored with T00:00:00Z.
            // Let's assume exact match for now or range.
            whereClause.date = date
        } else if (from && to) {
            whereClause.date = {
                gte: from,
                lte: to,
            }
        }

        const attendance = await prisma.attendance.findMany({
            where: whereClause,
            include: {
                labour: { select: { name: true, type: true } },
                recorder: { select: { name: true } }
            },
            orderBy: { date: "desc" },
        })

        return NextResponse.json(attendance)
    } catch (error) {
        console.error("Error fetching attendance:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const result = attendanceBulkSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const { date, siteId, records } = result.data

        // Check permissions
        if (session.user.role === "SUPERVISOR") {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite || managedSite.id !== siteId) {
                return new NextResponse("Forbidden: You can only mark attendance for your assigned site", { status: 403 })
            }
        }

        // Bulk upsert is tricky in Prisma standardized way.
        // We can use a transaction with upsert for each record.
        const upserts = records.map((record) => {
            const value = record.hoursWorked / 8.0 // Formula: Work Hours / 8

            return prisma.attendance.upsert({
                where: {
                    date_labourId: {
                        date: date,
                        labourId: record.labourId,
                    },
                },
                update: {
                    hoursWorked: record.hoursWorked,
                    value: value,
                    notes: record.notes,
                    siteId: siteId, // In case labour moved? Attendance stays on recorded site.
                    recorderId: session.user.id,
                },
                create: {
                    date: date,
                    labourId: record.labourId,
                    siteId: siteId,
                    hoursWorked: record.hoursWorked,
                    value: value,
                    notes: record.notes,
                    recorderId: session.user.id,
                },
            })
        })

        await prisma.$transaction(upserts)

        return NextResponse.json({ message: "Attendance marked successfully" }, { status: 201 })
    } catch (error) {
        console.error("Error marking attendance:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
