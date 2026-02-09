import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"

const expenseSchema = z.object({
    date: z.string().datetime(),
    itemName: z.string().min(1, "Item name is required"),
    description: z.string().optional(),
    amount: z.number().positive("Amount must be positive"),
    siteId: z.string().optional(), // Optional for Supervisor (inferred), required for Admin if not inferred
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

        // Site access control
        if (session.user.role === "ADMIN") {
            if (siteIdParam) whereClause.siteId = siteIdParam
        } else {
            // Supervisor
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite) return NextResponse.json([])
            whereClause.siteId = managedSite.id
        }

        if (date) {
            // Simple day filter - considering timezone might be tricky.
            // For now assuming date is handled on frontend to match storage.
            // OR better: range
            whereClause.date = date
        }

        const expenses = await prisma.expense.findMany({
            where: whereClause,
            include: {
                site: { select: { name: true } },
                paidBy: { select: { name: true } }
            },
            orderBy: { date: "desc" },
        })

        return NextResponse.json(expenses)
    } catch (error) {
        console.error("Error fetching expenses:", error)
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
        const result = expenseSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const { date, itemName, description, amount, siteId } = result.data

        let targetSiteId = siteId

        if (session.user.role === "SUPERVISOR") {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id },
            })
            if (!managedSite) {
                return new NextResponse("Forbidden: Supervisor not assigned to a site", { status: 403 })
            }
            if (siteId && siteId !== managedSite.id) {
                return new NextResponse("Forbidden: Cannot record expense for another site", { status: 403 })
            }
            targetSiteId = managedSite.id
        }

        if (!targetSiteId) {
            return new NextResponse("Site ID is required", { status: 400 })
        }

        const expense = await prisma.expense.create({
            data: {
                date,
                itemName,
                description,
                amount,
                siteId: targetSiteId,
                paidById: session.user.id,
            },
        })

        return NextResponse.json(expense, { status: 201 })
    } catch (error) {
        console.error("Error creating expense:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
