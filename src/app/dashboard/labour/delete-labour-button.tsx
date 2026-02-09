"use client"

import { Button } from "@/components/ui/button"
import { Trash } from "lucide-react"
import { deleteLabour } from "@/app/lib/labour-actions"
import { useTransition } from "react"

export function DeleteLabourButton({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition()

    return (
        <Button
            variant="destructive"
            size="sm"
            disabled={isPending}
            onClick={() => {
                if (confirm("Are you sure you want to delete this labour?")) {
                    startTransition(() => {
                        deleteLabour(id)
                    })
                }
            }}
        >
            <Trash className="h-4 w-4" />
        </Button>
    )
}
