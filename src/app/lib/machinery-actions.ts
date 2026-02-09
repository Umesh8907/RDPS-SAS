"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const machinerySchema = z.object({
    date: z.string().datetime(),
    machineName: z.string().min(1, "Machine name is required"),
    startReading: z.coerce.number().min(0),
    endReading: z.coerce.number().min(0),
    ratePerHour: z.coerce.number().min(0),
    siteId: z.string().optional(),
})

export async function createMachineryLog(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        const rawData = {
            date: new Date().toISOString(), // Default
            machineName: formData.get("machineName"),
            startReading: formData.get("startReading"),
            endReading: formData.get("endReading"),
            ratePerHour: formData.get("ratePerHour"),
            siteId: formData.get("siteId") || undefined,
        }

        const dateInput = formData.get("date")
        if (dateInput) {
            rawData.date = new Date(dateInput as string).toISOString()
        }

        const result = machinerySchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        const { startReading, endReading, ratePerHour, date, machineName, siteId } = result.data

        if (endReading < startReading) {
            return { error: "End reading must be greater than start reading" }
        }

        const totalHours = endReading - startReading
        const totalAmount = totalHours * ratePerHour

        let targetSiteId = siteId

        if (session.user.role === "SUPERVISOR") {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id }
            })
            if (!managedSite) return { error: "No site assigned" }
            targetSiteId = managedSite.id
        }

        if (!targetSiteId) return { error: "Site ID is required" }

        await prisma.machineryLog.create({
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

        revalidatePath("/dashboard/machinery")
        return { success: true }
    } catch (error) {
        console.error("Create Machinery Error:", error)
        return { error: "Failed to create machinery log" }
    }
}

export async function deleteMachineryLog(id: string) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        if (session.user.role === "SUPERVISOR") {
            const existing = await prisma.machineryLog.findUnique({
                where: { id },
                select: { site: { select: { supervisorId: true } } }
            })
            if (existing?.site?.supervisorId !== session.user.id) {
                return { error: "Unauthorized" }
            }
        }

        await prisma.machineryLog.delete({ where: { id } })
        revalidatePath("/dashboard/machinery")
        return { success: true }
    } catch (error) {
        return { error: "Failed to delete machinery log" }
    }
}
