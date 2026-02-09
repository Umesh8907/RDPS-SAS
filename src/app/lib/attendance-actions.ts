"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const attendanceRecordSchema = z.object({
    labourId: z.string(),
    hoursWorked: z.coerce.number().min(0).max(24),
    notes: z.string().optional(),
})

const bulkAttendanceSchema = z.object({
    date: z.string().datetime(),
    siteId: z.string(),
    records: z.array(attendanceRecordSchema),
})

export async function markAttendance(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        // FormData parsing is tricky for nested arrays.
        // Better to submit JSON string or handle field naming convention.
        // Or accept a plain object if called from client component with bind?
        // Let's assume the client sends a JSON string in a hidden field or we parse fields carefully.
        // Client component can call this action directly with an object if we separate it from form data?
        // "use server" functions can be called with arguments if imported.
        // So distinct from formData.

        return { error: "Please use markAttendanceJson for bulk data" }
    } catch (error) {
        return { error: "Failed" }
    }
}

// Better approach for bulk data: accept arguments directly
export async function markAttendanceJson(data: {
    date: Date,
    siteId: string,
    records: { labourId: string, hoursWorked: number, notes?: string }[]
}) {
    try {
        const session = await auth()
        if (!session?.user) return { error: "Unauthorized" }

        // Validate site access
        if (session.user.role === "SUPERVISOR") {
            const managedSite = await prisma.site.findFirst({
                where: { supervisorId: session.user.id }
            })
            if (!managedSite || managedSite.id !== data.siteId) {
                return { error: "Unauthorized site access" }
            }
        }

        const upserts = data.records.map((record) => {
            const value = record.hoursWorked / 8.0
            return prisma.attendance.upsert({
                where: {
                    date_labourId: {
                        date: data.date,
                        labourId: record.labourId
                    }
                },
                update: {
                    hoursWorked: record.hoursWorked,
                    value: value,
                    notes: record.notes,
                    siteId: data.siteId,
                    recorderId: session.user.id
                },
                create: {
                    date: data.date,
                    labourId: record.labourId,
                    siteId: data.siteId,
                    hoursWorked: record.hoursWorked,
                    value: value,
                    notes: record.notes,
                    recorderId: session.user.id
                }
            })
        })

        await prisma.$transaction(upserts)
        revalidatePath("/dashboard/attendance")
        return { success: true }
    } catch (error) {
        console.error("Mark Attendance Error:", error)
        return { error: "Failed to save attendance" }
    }
}
