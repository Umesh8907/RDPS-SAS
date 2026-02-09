"use client"

import { Button } from "@/components/ui/button"
import { Trash } from "lucide-react"
import { deleteUser } from "@/app/lib/user-actions"
import { useTransition } from "react"

export function DeleteUserButton({ id, disabled }: { id: string, disabled?: boolean }) {
    const [isPending, startTransition] = useTransition()

    return (
        <Button
            variant="destructive"
            size="sm"
            disabled={isPending || disabled}
            onClick={() => {
                if (confirm("Are you sure you want to delete this user?")) {
                    startTransition(() => {
                        deleteUser(id)
                    })
                }
            }}
        >
            <Trash className="h-4 w-4" />
        </Button>
    )
}
