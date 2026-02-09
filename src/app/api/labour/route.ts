import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"
import { LabourType } from "@prisma/client"

const labourSchema = z.object({
    name: z.string().min(1, "Name is required"),
    type: z.nativeEnum(LabourType),
    dailyWage: z.number().min(0),
    siteId: z.string().optional(),
})

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const siteIdParam = searchParams.get("siteId")

        if (session.user.role === "ADMIN") {
            const whereClause = siteIdParam ? { siteId: siteIdParam } : {}
            const labourList = await prisma.labour.findMany({
                where: whereClause,
                include: { site: { select: { name: true } } },
                orderBy: { name: "asc" },
            })
            return NextResponse.json(labourList)
        } else {
            // Supervisor: Get labourers for their site
            // First find the site managed by supervisor
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })

            if (!managedSite) {
                return NextResponse.json([]) // Supervisor has no site assigned
            }

            const labourList = await prisma.labour.findMany({
                where: { siteId: managedSite.id },
                include: { site: { select: { name: true } } },
                orderBy: { name: "asc" },
            })
            return NextResponse.json(labourList)
        }
    } catch (error) {
        console.error("Error fetching labour:", error)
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
        const result = labourSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const { name, type, dailyWage, siteId } = result.data

        if (session.user.role === "ADMIN") {
            // Admin can assign to any site (or no site)
            const labour = await prisma.labour.create({
                data: { name, type, dailyWage, siteId },
            })
            return NextResponse.json(labour, { status: 201 })
        } else {
            // Supervisor can only add to their own site
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })

            if (!managedSite) {
                return new NextResponse("Supervisor not assigned to any site", { status: 403 })
            }

            // If siteId is provided, it MUST be their own site
            if (siteId && siteId !== managedSite.id) {
                return new NextResponse("Cannot add labour to another site", { status: 403 })
            }

            const labour = await prisma.labour.create({
                data: {
                    name,
                    type,
                    dailyWage,
                    siteId: managedSite.id // Force assignment to their site
                },
            })
            return NextResponse.json(labour, { status: 201 })
        }
    } catch (error) {
        console.error("Error creating labour:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
