import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { z } from "zod"
import { LabourType } from "@prisma/client"

const labourUpdateSchema = z.object({
    name: z.string().min(1).optional(),
    type: z.nativeEnum(LabourType).optional(),
    dailyWage: z.number().min(0).optional(),
    siteId: z.string().nullable().optional(),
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
        const labour = await prisma.labour.findUnique({
            where: { id },
            include: {
                site: {
                    select: { id: true, name: true, supervisorId: true },
                },
            },
        })

        if (!labour) {
            return new NextResponse("Labour not found", { status: 404 })
        }

        // Access control:
        // Admin can see any labour
        // Supervisor can only see labour on their site
        if (session.user.role === "SUPERVISOR") {
            if (labour.site?.supervisorId !== session.user.id) {
                return new NextResponse("Forbidden", { status: 403 })
            }
        }

        return NextResponse.json(labour)
    } catch (error) {
        console.error("Error fetching labour:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const body = await req.json()
        const result = labourUpdateSchema.safeParse(body)

        if (!result.success) {
            return NextResponse.json(
                { error: "Invalid input", details: result.error.flatten() },
                { status: 400 }
            )
        }

        // Check permissions
        const existingLabour = await prisma.labour.findUnique({
            where: { id },
            include: { site: true },
        })

        if (!existingLabour) {
            return new NextResponse("Labour not found", { status: 404 })
        }

        if (session.user.role === "SUPERVISOR") {
            // Supervisor can only update labour on their site
            if (existingLabour.site?.supervisorId !== session.user.id) {
                return new NextResponse("Forbidden", { status: 403 })
            }

            // Supervisor CANNOT change siteId to another site (except maybe null?)
            // Use existing logic: verify target siteId if provided
            if (result.data.siteId && result.data.siteId !== existingLabour.siteId) {
                return new NextResponse("Supervisor cannot transfer labour to another site", { status: 403 })
            }
        }

        const labour = await prisma.labour.update({
            where: { id },
            data: result.data,
        })

        return NextResponse.json(labour)
    } catch (error) {
        console.error("Error updating labour:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params

        // Check permissions
        const existingLabour = await prisma.labour.findUnique({
            where: { id },
            include: { site: true },
        })

        if (!existingLabour) {
            return new NextResponse("Labour not found", { status: 404 })
        }

        if (session.user.role === "SUPERVISOR") {
            if (existingLabour.site?.supervisorId !== session.user.id) {
                return new NextResponse("Forbidden", { status: 403 })
            }
        }

        await prisma.labour.delete({
            where: { id },
        })

        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("Error deleting labour:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
