import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"

const siteSchema = z.object({
    name: z.string().min(1, "Name is required"),
    address: z.string().optional(),
    supervisorId: z.string().optional(),
})

export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        if (session.user.role === "ADMIN") {
            const sites = await prisma.site.findMany({
                include: {
                    supervisor: {
                        select: { name: true, email: true },
                    },
                },
                orderBy: { createdAt: "desc" },
            })
            return NextResponse.json(sites)
        } else {
            // Supervisor can only see their managed site
            const sites = await prisma.site.findMany({
                where: {
                    supervisorId: session.user.id,
                },
                include: {
                    supervisor: {
                        select: { name: true, email: true },
                    },
                },
            })
            return NextResponse.json(sites)
        }
    } catch (error) {
        console.error("Error fetching sites:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const result = siteSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const { name, address, supervisorId } = result.data

        const site = await prisma.site.create({
            data: {
                name,
                address,
                supervisorId: supervisorId || null,
            },
        })

        return NextResponse.json(site, { status: 201 })
    } catch (error) {
        console.error("Error creating site:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
