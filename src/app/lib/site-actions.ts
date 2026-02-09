"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const siteSchema = z.object({
    name: z.string().min(1, "Name is required"),
    address: z.string().optional(),
    supervisorId: z.string().optional(),
})

export async function createSite(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (session?.user.role !== "ADMIN") return { error: "Unauthorized" }

        const rawData = {
            name: formData.get("name"),
            address: formData.get("address"),
            supervisorId: formData.get("supervisorId") || undefined,
        }

        const result = siteSchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        await prisma.site.create({
            data: {
                name: result.data.name,
                address: result.data.address,
                supervisorId: result.data.supervisorId || null,
            },
        })

        revalidatePath("/dashboard/sites")
        return { success: true }
    } catch (error) {
        return { error: "Failed to create site" }
    }
}

export async function updateSite(id: string, prevState: any, formData: FormData) {
    try {
        const session = await auth()
        // Admin update only? Supervisor update own site?
        // For now Admin only for critical details.
        if (session?.user.role !== "ADMIN") return { error: "Unauthorized" }

        const rawData = {
            name: formData.get("name"),
            address: formData.get("address"),
            supervisorId: formData.get("supervisorId") || undefined,
        }

        const result = siteSchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        await prisma.site.update({
            where: { id },
            data: {
                name: result.data.name,
                address: result.data.address,
                supervisorId: result.data.supervisorId || null,
            },
        })

        revalidatePath("/dashboard/sites")
        return { success: true }
    } catch (error) {
        return { error: "Failed to update site" }
    }
}

export async function deleteSite(id: string) {
    try {
        const session = await auth()
        if (session?.user.role !== "ADMIN") return { error: "Unauthorized" }

        await prisma.site.delete({ where: { id } })
        revalidatePath("/dashboard/sites")
        return { success: true }
    } catch (error) {
        return { error: "Failed to delete site" }
    }
}
