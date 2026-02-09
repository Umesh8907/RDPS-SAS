"use client"

import { Button } from "@/components/ui/button"
import { Trash } from "lucide-react"
import { deleteMachineryLog } from "@/app/lib/machinery-actions"
import { useTransition } from "react"

export function DeleteMachineryButton({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition()

    return (
        <Button
            variant="destructive"
            size="sm"
            disabled={isPending}
            onClick={() => {
                if (confirm("Are you sure you want to delete this log?")) {
                    startTransition(() => {
                        deleteMachineryLog(id)
                    })
                }
            }}
        >
            <Trash className="h-4 w-4" />
        </Button>
    )
}
