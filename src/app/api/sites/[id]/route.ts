import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"

const siteUpdateSchema = z.object({
    name: z.string().min(1).optional(),
    address: z.string().optional(),
    supervisorId: z.string().nullable().optional(),
})

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const site = await prisma.site.findUnique({
            where: { id },
            include: {
                supervisor: { select: { name: true, email: true } },
            },
        })

        if (!site) {
            return new NextResponse("Site not found", { status: 404 })
        }

        // Access control: Admin can see any site, Supervisor only their own
        if (session.user.role !== "ADMIN" && site.supervisorId !== session.user.id) {
            return new NextResponse("Forbidden", { status: 403 })
        }

        return NextResponse.json(site)
    } catch (error) {
        console.error("Error fetching site:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const body = await req.json()
        const result = siteUpdateSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        const site = await prisma.site.update({
            where: { id },
            data: result.data,
        })

        return NextResponse.json(site)
    } catch (error) {
        console.error("Error updating site:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        await prisma.site.delete({
            where: { id },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("Error deleting site:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
