"use client"

import { Button } from "@/components/ui/button"
import { Trash } from "lucide-react"
import { deleteAdvance } from "@/app/lib/advance-actions"
import { useTransition } from "react"

export function DeleteAdvanceButton({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition()

    return (
        <Button
            variant="destructive"
            size="sm"
            disabled={isPending}
            onClick={() => {
                if (confirm("Are you sure you want to delete this advance?")) {
                    startTransition(() => {
                        deleteAdvance(id)
                    })
                }
            }}
        >
            <Trash className="h-4 w-4" />
        </Button>
    )
}
