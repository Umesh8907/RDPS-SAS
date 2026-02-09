"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const advanceSchema = z.object({
    date: z.string().datetime(),
    labourId: z.string().min(1, "Labour selection is required"),
    amount: z.coerce.number().positive("Amount must be positive"),
    notes: z.string().optional(),
    siteId: z.string().optional(),
})

export async function createAdvance(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        const rawData = {
            date: new Date().toISOString(),
            labourId: formData.get("labourId"),
            amount: formData.get("amount"),
            notes: formData.get("notes"),
            siteId: formData.get("siteId") || undefined,
        }

        const dateInput = formData.get("date")
        if (dateInput) {
            rawData.date = new Date(dateInput as string).toISOString()
        }

        const result = advanceSchema.safeParse(rawData)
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

            // verify labour is on this site
            const labour = await prisma.labour.findUnique({ where: { id: result.data.labourId } })
            if (labour?.siteId !== targetSiteId) {
                // Allow simple check or strict check? 
                // Labour might move sites. Usually Advance is given by current site supervisor.
            }
        }

        if (!targetSiteId) return { error: "Site ID is required" }

        await prisma.advancePayment.create({
            data: {
                date: result.data.date,
                amount: result.data.amount,
                labourId: result.data.labourId,
                notes: result.data.notes,
                siteId: targetSiteId,
            },
        })

        revalidatePath("/dashboard/advances")
        return { success: true }
    } catch (error) {
        console.error("Create Advance Error:", error)
        return { error: "Failed to create advance payment" }
    }
}

export async function deleteAdvance(id: string) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        if (session.user.role === "SUPERVISOR") {
            const existing = await prisma.advancePayment.findUnique({
                where: { id },
                select: { site: { select: { supervisorId: true } } }
            })
            if (existing?.site?.supervisorId !== session.user.id) {
                return { error: "Unauthorized" }
            }
        }

        await prisma.advancePayment.delete({ where: { id } })
        revalidatePath("/dashboard/advances")
        return { success: true }
    } catch (error) {
        return { error: "Failed to delete advance repayment" }
    }
}
