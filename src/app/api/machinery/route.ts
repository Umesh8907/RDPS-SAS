import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"

const machineryLogSchema = z.object({
    date: z.string().datetime(),
    machineName: z.string().min(1, "Machine name is required"),
    startReading: z.number().min(0),
    endReading: z.number().min(0),
    ratePerHour: z.number().positive(),
    siteId: z.string().optional(),
}).refine((data) => data.endReading >= data.startReading, {
    message: "End reading must be greater than or equal to start reading",
    path: ["endReading"],
})

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const siteIdParam = searchParams.get("siteId")
        const date = searchParams.get("date")

        const whereClause: any = {}

        if (session.user.role === "ADMIN") {
            if (siteIdParam) whereClause.siteId = siteIdParam
        } else {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite) return NextResponse.json([])
            whereClause.siteId = managedSite.id
        }

        if (date) {
            whereClause.date = date
        }

        const logs = await prisma.machineryLog.findMany({
            where: whereClause,
            include: {
                site: { select: { name: true } },
            },
            orderBy: { date: "desc" },
        })

        return NextResponse.json(logs)
    } catch (error) {
        console.error("Error fetching machinery logs:", error)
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
        const result = machineryLogSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const { date, machineName, startReading, endReading, ratePerHour, siteId } = result.data

        let targetSiteId = siteId

        if (session.user.role === "SUPERVISOR") {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite) {
                return new NextResponse("Forbidden: Supervisor not assigned to a site", { status: 403 })
            }
            if (siteId && siteId !== managedSite.id) {
                return new NextResponse("Forbidden: Cannot record for another site", { status: 403 })
            }
            targetSiteId = managedSite.id
        }

        if (!targetSiteId) {
            return new NextResponse("Site ID is required", { status: 400 })
        }

        const totalHours = endReading - startReading
        const totalAmount = totalHours * ratePerHour

        const log = await prisma.machineryLog.create({
            data: {
                date,
                machineName,
                startReading,
                endReading,
                totalHours,
                ratePerHour,
                totalAmount,
                siteId: targetSiteId,
            },
        })

        return NextResponse.json(log, { status: 201 })
    } catch (error) {
        console.error("Error logging machinery:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
