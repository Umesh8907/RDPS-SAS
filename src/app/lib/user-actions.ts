"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { Role } from "@prisma/client"

const userSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email"),
    password: z.string().min(6, "Password must be at least 6 characters").optional(), // Optional on update
    role: z.nativeEnum(Role),
})

export async function createUser(prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (session?.user.role !== "ADMIN") return { error: "Unauthorized" }

        const rawData = {
            name: formData.get("name"),
            email: formData.get("email"),
            password: formData.get("password"),
            role: formData.get("role"),
        }

        // Password is mandatory for creation
        if (!rawData.password) return { error: "Password is required" }

        const result = userSchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        const hashedPassword = await bcrypt.hash(result.data.password as string, 10)

        await prisma.user.create({
            data: {
                name: result.data.name,
                email: result.data.email,
                password: hashedPassword,
                role: result.data.role,
            },
        })

        revalidatePath("/dashboard/users")
        return { success: true }
    } catch (error) {
        console.error("Create User Error:", error)
        return { error: "Failed to create user (Email might be taken)" }
    }
}

export async function updateUser(id: string, prevState: any, formData: FormData) {
    try {
        const session = await auth()
        if (session?.user.role !== "ADMIN") return { error: "Unauthorized" }

        const rawData = {
            name: formData.get("name"),
            email: formData.get("email"),
            role: formData.get("role"),
            // Password update logic separate or optional?
            // Let's allow password update if provided
            password: formData.get("password") || undefined,
        }

        const result = userSchema.safeParse(rawData)
        if (!result.success) {
            return { error: "Invalid data" }
        }

        const dataToUpdate: any = {
            name: result.data.name,
            email: result.data.email,
            role: result.data.role,
        }

        if (result.data.password) {
            dataToUpdate.password = await bcrypt.hash(result.data.password, 10)
        }

        await prisma.user.update({
            where: { id },
            data: dataToUpdate,
        })

        revalidatePath("/dashboard/users")
        return { success: true }
    } catch (error) {
        return { error: "Failed to update user" }
    }
}

export async function deleteUser(id: string) {
    try {
        const session = await auth()
        if (session?.user.role !== "ADMIN") return { error: "Unauthorized" }

        // Prevent self-deletion
        if (session.user.id === id) return { error: "Cannot delete yourself" }

        await prisma.user.delete({ where: { id } })
        revalidatePath("/dashboard/users")
        return { success: true }
    } catch (error) {
        return { error: "Failed to delete user" }
    }
}
