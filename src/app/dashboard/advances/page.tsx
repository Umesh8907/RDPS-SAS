import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { Plus } from "lucide-react"
import { AdvanceDialog } from "./advance-dialog"
import { DeleteAdvanceButton } from "./delete-advance-button"
import { format } from "date-fns"

export default async function AdvancesPage() {
    const session = await auth()
    const role = session?.user.role
    const userId = session?.user.id

    let whereClause = {}

    if (role === "SUPERVISOR" && userId) {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId },
            select: { id: true }
        })
        if (managedSite) {
            whereClause = { siteId: managedSite.id }
        } else {
            whereClause = { siteId: "none" }
        }
    }

    const advances = await prisma.advancePayment.findMany({
        where: whereClause,
        include: {
            site: { select: { name: true } },
            labour: { select: { name: true } }
        },
        orderBy: { date: "desc" },
        take: 50
    })

    // Need labour list for the dialog
    // If supervisor, restricted to site. If Admin, all or grouped?
    // Let's passed sites for context, and labour list?
    // Fetching all labour might be too much.
    // The Dialog should probably select Site first (for Admin) then fetch Labour?
    // For MVP, if Admin, load all? 
    // Let's pass a list of *Active* labour.

    const relevantLabourers = await prisma.labour.findMany({
        where: role === "SUPERVISOR" && userId ? {
            site: { supervisorId: userId }
        } : {},
        select: { id: true, name: true, siteId: true },
        orderBy: { name: "asc" }
    })

    const sites = role === "ADMIN" ? await prisma.site.findMany({
        select: { id: true, name: true }
    }) : []

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Advances</h2>
                <AdvanceDialog sites={sites} labourers={relevantLabourers}>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add Advance
                    </Button>
                </AdvanceDialog>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Advances</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Labour Name</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Notes</TableHead>
                                <TableHead>Site</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {advances.map((adv: any) => (
                                <TableRow key={adv.id}>
                                    <TableCell>{format(new Date(adv.date), "PPP")}</TableCell>
                                    <TableCell className="font-medium">{adv.labour.name}</TableCell>
                                    <TableCell>₹{adv.amount}</TableCell>
                                    <TableCell>{adv.notes}</TableCell>
                                    <TableCell>{adv.site?.name}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <DeleteAdvanceButton id={adv.id} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {advances.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                                        No advances recorded.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
