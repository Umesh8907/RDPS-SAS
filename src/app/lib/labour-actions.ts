"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { LabourType } from "@prisma/client"

const labourSchema = z.object({
    name: z.string().min(1, "Name is required"),
    type: z.nativeEnum(LabourType),
    dailyWage: z.coerce.number().min(0), // coerce because formData returns string
    siteId: z.string().optional(),
})

export async function createLabour(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        const rawData = {
            name: formData.get("name"),
            type: formData.get("type"),
            dailyWage: formData.get("dailyWage"),
            siteId: formData.get("siteId") || undefined,
        }

        const result = labourSchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        let targetSiteId = result.data.siteId

        if (session.user.role === "SUPERVISOR") {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id }
            })
            if (!managedSite) return { error: "No site assigned" }
            targetSiteId = managedSite.id
        }

        // Default to null if not provided (Admin only can have unassigned labour?)
        // Labour usually needs a site. 

        await prisma.labour.create({
            data: {
                name: result.data.name,
                type: result.data.type,
                dailyWage: result.data.dailyWage,
                siteId: targetSiteId || null,
            },
        })

        revalidatePath("/dashboard/labour")
        return { success: true }
    } catch (error) {
        console.error("Create Labour Error:", error)
        return { error: "Failed to create labour" }
    }
}

export async function updateLabour(id: string, prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        const rawData = {
            name: formData.get("name"),
            type: formData.get("type"),
            dailyWage: formData.get("dailyWage"),
            siteId: formData.get("siteId") || undefined,
        }

        const result = labourSchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        // Check permission for Supervisor
        if (session.user.role === "SUPERVISOR") {
            const existing = await prisma.labour.findUnique({
                where: { id },
                include: { site: true }
            })
            if (existing?.site?.supervisorId !== session.user.id) {
                return { error: "Unauthorized" }
            }
            // Prevent changing siteId
            // Or force it to stay same
            // Logic handles it by enforcing targetSiteId logic or ignoring calls?
            // Let's enforce session user managed site
        }

        await prisma.labour.update({
            where: { id },
            data: {
                name: result.data.name,
                type: result.data.type,
                dailyWage: result.data.dailyWage,
                // Supervisor can't change site? If they provide siteId it might be ignored or checked.
                // For simplicity, update siteId only if Admin provided, or if Supervisor provided correct siteId.
                // Actually update logic needs to be careful.
                siteId: session.user.role === "ADMIN" ? (result.data.siteId || null) : undefined
            },
        })

        revalidatePath("/dashboard/labour")
        return { success: true }
    } catch (error) {
        return { error: "Failed to update labour" }
    }
}

export async function deleteLabour(id: string) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        if (session.user.role === "SUPERVISOR") {
            const existing = await prisma.labour.findUnique({
                where: { id },
                include: { site: true }
            })
            if (existing?.site?.supervisorId !== session.user.id) {
                return { error: "Unauthorized" }
            }
        }

        await prisma.labour.delete({ where: { id } })
        revalidatePath("/dashboard/labour")
        return { success: true }
    } catch (error) {
        return { error: "Failed to delete labour" }
    }
}
