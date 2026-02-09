"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const expenseSchema = z.object({
    date: z.string().datetime(),
    itemName: z.string().min(1, "Item name is required"),
    description: z.string().optional(),
    amount: z.coerce.number().positive("Amount must be positive"),
    siteId: z.string().optional(),
})

export async function createExpense(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        const rawData = {
            date: new Date().toISOString(), // Default to now if not provided, or handle date input
            itemName: formData.get("itemName"),
            description: formData.get("description"),
            amount: formData.get("amount"),
            siteId: formData.get("siteId") || undefined,
        }

        // If date provided
        const dateInput = formData.get("date")
        if (dateInput) {
            rawData.date = new Date(dateInput as string).toISOString()
        }

        const result = expenseSchema.safeParse(rawData)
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

        if (!targetSiteId) return { error: "Site ID is required" }

        await prisma.expense.create({
            data: {
                date: result.data.date,
                itemName: result.data.itemName,
                description: result.data.description,
                amount: result.data.amount,
                siteId: targetSiteId,
                paidById: session.user.id,
            },
        })

        revalidatePath("/dashboard/expenses")
        return { success: true }
    } catch (error) {
        console.error("Create Expense Error:", error)
        return { error: "Failed to create expense" }
    }
}

export async function deleteExpense(id: string) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        // Check ownership/site logic
        if (session.user.role === "SUPERVISOR") {
            const existing = await prisma.expense.findUnique({
                where: { id },
                select: { site: { select: { supervisorId: true } } }
            })
            if (existing?.site?.supervisorId !== session.user.id) {
                return { error: "Unauthorized" }
            }
        }

        await prisma.expense.delete({ where: { id } })
        revalidatePath("/dashboard/expenses")
        return { success: true }
    } catch (error) {
        return { error: "Failed to delete expense" }
    }
}
